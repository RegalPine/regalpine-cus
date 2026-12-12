// @cus/mcp-server —— `cus_cvd_simulate`（§6.4-21 / §6.7）
//
// 对应页面能力：Accessibility 面板的 CVD 模拟 + 低视力（lowlight）。
// 模拟矩阵在 `@cus/validation`（页面 cvd-sim.ts 早已是 re-export shim，无第二份实现）。
// `lowlight` 不是标准 CVD，领域侧显式返回 `simulated: false` + CSS filter，本层原样透出。
import {
  LOWLIGHT_CSS_FILTER,
  simulateCvd,
  simulateCvdBatch,
  type CvdColorInput,
  type CvdSimulationMode,
} from "@cus/application";
import { z } from "zod";
import { paginate, themeHexes } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { colorListField, cvdModeSchema, themeModeSchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, recordSchema, resolveThemeEntry, themeIdField } from "./define-tool.ts";

const simulatedColorSchema = z.object({
  name: z.string(),
  originalHex: z.string(),
  hex: z.string(),
  simulated: z.boolean(),
  feColorMatrix: z.string().optional(),
  cssFilter: z.string(),
});

export const cvdSimulateTool = defineTool({
  name: "cus_cvd_simulate",
  title: "色觉障碍模拟",
  description:
    "按色觉类型（含低视力 lowlight）与严重度模拟一组颜色的呈现结果，并给出相邻色对的区分度损失。来源二选一：colors（≤200）或 themeId（取主题 Token）；只传单个 color 时走单色路径。lowlight 不做矩阵模拟，只回 CSS filter 且 simulated=false。",
  readOnly: true,
  input: z.object({
    colors: colorListField(200),
    color: z.string().min(1).max(64).optional().describe("单色模拟（与 colors 互斥）"),
    themeId: themeIdField,
    mode: themeModeSchema.optional().describe("取主题 Token 的模式，默认 light"),
    type: cvdModeSchema.describe("色觉类型；取值含 normal/protanopia/deuteranopia/tritanopia/achromatopsia/lowlight"),
    severity: z.number().min(0).max(1).optional().describe("严重度 0–1，默认 1"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    type: z.string(),
    severity: z.number(),
    simulated: z.boolean(),
    cssFilter: z.string(),
    colors: z.object({
      items: z.array(simulatedColorSchema),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
    pairLoss: z.array(recordSchema),
    suppressedPairs: z.number().int(),
    single: recordSchema.optional(),
  }),
  run: (ctx, args) => {
    const type = args.type as CvdSimulationMode;
    const severity = typeof args.severity === "number" ? args.severity : 1;

    // 单色路径：直接转发 simulateCvd，不回 pairLoss。
    if (typeof args.color === "string" && !args.colors) {
      const single = simulateCvd(args.color, type, severity, ctx.runOptions);
      if (!single.ok) return single;
      const d = single.value;
      return {
        structured: {
          type,
          severity,
          simulated: d.simulated,
          cssFilter: d.cssFilter,
          colors: { items: [], total: 0, truncated: false, offset: 0, nextOffset: null },
          pairLoss: [],
          suppressedPairs: 0,
          single: { ...d } as unknown as Record<string, unknown>,
        },
        summary: `${args.color} → ${d.hex}（${type}, simulated=${d.simulated}）`,
      };
    }

    let colors: CvdColorInput[];
    if (Array.isArray(args.colors) && args.colors.length > 0) {
      colors = args.colors as CvdColorInput[];
    } else {
      const picked = resolveThemeEntry(ctx, args);
      if (!picked.ok) return { ok: false, error: picked.error };
      const mode = args.mode === "dark" ? "dark" : "light";
      colors = themeHexes(picked.entry.theme, mode);
      if (colors.length === 0) {
        return { ok: false, error: mcpError("invalid-input", `主题 ${mode} 模式下没有可模拟的 Token`) };
      }
    }

    const result = simulateCvdBatch(colors, type, severity, ctx.runOptions);
    if (!result.ok) return result;
    const batch = result.value;
    const items = paginate(batch.colors, args.limit as number | undefined, args.offset as number | undefined);
    return {
      structured: {
        type: batch.mode,
        severity: batch.severity,
        simulated: batch.colors.every((c) => c.simulated),
        cssFilter: batch.colors[0]?.cssFilter ?? (batch.mode === "lowlight" ? LOWLIGHT_CSS_FILTER : ""),
        colors: items as never,
        pairLoss: batch.pairLoss as unknown as Record<string, unknown>[],
        suppressedPairs: batch.suppressedPairs,
      },
      summary: `${batch.mode}（severity=${batch.severity}）：${batch.colors.length} 色已模拟，${batch.pairLoss.length} 对给出区分度损失`,
    };
  },
});
