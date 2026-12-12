// @cus/mcp-server —— `cus_gamut_map`（§6.4-16 / §6.7）
//
// 对应页面能力：色域映射策略对比（射线 / 感知压缩 / 朴素裁剪）。
// 三种输入择一：`colors`（显式集合）、会话主题（themeId + mode）、单个 `design` 坐标。
// 逐策略评估的口径全在 `@cus/application`，本层只做入参择路、分页与摘要。
import { mapColorsStrategy, mapStrategy, MAX_STRATEGY_COLORS, type MappingStrategy, type RGBSpace, type StrategyColorInput } from "@cus/application";
import { z } from "zod";
import { mcpError } from "../adapters/result.ts";
import { paginate, themeHexes } from "../adapters/projections.ts";
import {
  colorListField,
  designOklchSchema,
  mappingStrategySchema,
  rgbSpaceSchema,
  themeModeSchema,
} from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, recordSchema, resolveThemeEntry, themeIdField } from "./define-tool.ts";

const rowSchema = z.object({
  name: z.string(),
  hex: z.string(),
  design: recordSchema,
  preferred: recordSchema,
  evaluations: z.array(recordSchema),
});

export const gamutMapTool = defineTool({
  name: "cus_gamut_map",
  title: "色域映射策略评估",
  description:
    `对一组颜色逐策略评估映射后的 OKLCH、ΔE2000 与该 L/h 下的最大可容纳色度，给出会被裁切的项数与平均偏差。输入三选一：colors（上限 ${MAX_STRATEGY_COLORS}）、themeId（取会话主题 Token 集合）、design（单点 OKLCH）。`,
  readOnly: true,
  input: z.object({
    colors: colorListField(MAX_STRATEGY_COLORS),
    themeId: themeIdField,
    mode: themeModeSchema.optional().describe("取主题 Token 的模式，默认 light"),
    design: designOklchSchema.optional().describe("单个设计值 OKLCH（l 为 0–1 归一化亮度）"),
    strategy: mappingStrategySchema.optional().describe("首选策略，默认 0"),
    space: rgbSpaceSchema.optional().describe("目标 RGB 空间，默认 srgb"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    source: z.enum(["colors", "theme", "design"]),
    space: z.string(),
    strategy: z.number().int(),
    totals: z.object({ colors: z.number().int(), clippedColors: z.number().int(), meanDeltaE: z.number() }),
    rows: z.object({
      items: z.array(rowSchema),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
    design: z
      .object({ l: z.number(), c: z.number(), h: z.number().nullable() })
      .optional()
      .describe("仅 source=design 时回显的单点设计值"),
    evaluations: z.array(recordSchema).optional(),
  }),
  run: (ctx, args) => {
    const space = typeof args.space === "string" ? (args.space as RGBSpace) : undefined;
    const strategy = typeof args.strategy === "number" ? (args.strategy as MappingStrategy) : undefined;
    const options = { ...(space ? { space } : {}), ...(strategy !== undefined ? { strategy } : {}) };

    // 路径 1：单点 OKLCH —— 只回逐策略评估，不回 rows。
    if (args.design && !args.colors) {
      const single = mapStrategy(args.design as { l: number; c: number; h: number | null }, options, ctx.runOptions);
      if (!single.ok) return single;
      const preferred = single.value.preferred;
      return {
        structured: {
          source: "design",
          space: single.value.space,
          strategy: preferred.strategy,
          totals: { colors: 1, clippedColors: preferred.clipped ? 1 : 0, meanDeltaE: preferred.deltaE },
          rows: { items: [], total: 0, truncated: false, offset: 0, nextOffset: null },
          design: { ...single.value.design },
          evaluations: single.value.evaluations.map((e) => ({ ...e }) as unknown as Record<string, unknown>),
        },
        summary: `ΔE2000=${preferred.deltaE.toFixed(3)} clipped=${preferred.clipped}（策略 ${preferred.strategy}）`,
      };
    }

    // 路径 2/3：显式颜色集合，或从会话主题取 Token 集合。
    let colors: StrategyColorInput[];
    let source: "colors" | "theme";
    if (Array.isArray(args.colors) && args.colors.length > 0) {
      colors = args.colors as StrategyColorInput[];
      source = "colors";
    } else {
      const picked = resolveThemeEntry(ctx, args);
      if (!picked.ok) return { ok: false, error: picked.error };
      const mode = args.mode === "dark" ? "dark" : "light";
      colors = themeHexes(picked.entry.theme, mode);
      source = "theme";
      if (colors.length === 0) {
        return { ok: false, error: mcpError("invalid-input", `主题 ${mode} 模式下没有可评估的 Token`) };
      }
    }

    const result = mapColorsStrategy(colors, options, ctx.runOptions);
    if (!result.ok) return result;
    const r = result.value;
    const rows = paginate(r.rows, args.limit as number | undefined, args.offset as number | undefined);
    return {
      structured: {
        source,
        space: r.space,
        strategy: r.strategy,
        totals: { colors: r.rows.length, clippedColors: r.clippedColors, meanDeltaE: r.meanDeltaE },
        rows: { ...rows } as never,
      },
      summary: `${source === "theme" ? "主题" : "颜色集"} ${r.rows.length} 项：会被裁切 ${r.clippedColors}，首选策略平均 ΔE2000=${r.meanDeltaE.toFixed(3)}`,
    };
  },
});
