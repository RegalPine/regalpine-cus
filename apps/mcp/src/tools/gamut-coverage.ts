// @cus/mcp-server —— `cus_gamut_coverage`（§6.4-19 / §6.7）
//
// 对应页面能力：Gamut 面板的 sRGB/P3 覆盖率与越界 Token 列表。
// 覆盖率口径来自 `@cus/color` 的 `measureGamutCoverage`（经 `measureCoverage` 用例），
// 「均偏差」不另立算法：对越界集合复用 `mapColorsStrategy` 的首选策略结果。
import { mapColorsStrategy, measureCoverage, type CoverageEntry, type GamutCoverageResult, type MappingStrategy } from "@cus/application";
import { z } from "zod";
import { paginate, themeColorEntries, themeHexes } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { themeModeSchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, recordSchema, resolveThemeEntry, themeIdField } from "./define-tool.ts";

/** 越界 Token 列表的默认返回条数（§6.7：clippedTokens 默认前 20）。 */
export const DEFAULT_CLIPPED_LIMIT = 20;

export const gamutCoverageTool = defineTool({
  name: "cus_gamut_coverage",
  title: "色域覆盖率",
  description:
    "统计会话主题某一模式下全部 Token 的 sRGB / Display-P3 域内比例、越界数量与越界名称，并对越界项给出首选映射策略的平均 ΔE2000。派生结果按主题代次缓存。",
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    mode: themeModeSchema.optional().describe("统计的模式，默认 light"),
    strategy: z.number().int().optional().describe("计算均偏差所用的映射策略，默认 0"),
    limit: limitField.optional().describe(`越界 Token 返回条数（默认 ${DEFAULT_CLIPPED_LIMIT}）`),
    offset: offsetField,
  }),
  output: z.object({
    mode: z.string(),
    coverage: recordSchema,
    inP3Ratio: z.number(),
    inSrgbRatio: z.number(),
    meanDeltaE: z.number().nullable(),
    clippedTokens: z.object({
      items: z.array(z.object({ name: z.string(), hex: z.string() })),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
  }),
  run: (ctx, args) => {
    const picked = resolveThemeEntry(ctx, args);
    if (!picked.ok) return { ok: false, error: picked.error };
    const entry = picked.entry;
    const mode = args.mode === "dark" ? "dark" : "light";
    const strategy = typeof args.strategy === "number" ? (args.strategy as MappingStrategy) : 0;

    // 缓存键必须含影响结果的全部参数指纹；主题被覆盖时 generation 递增并清空派生缓存。
    const cacheKey = `coverage:${entry.generation}:${mode}:${strategy}`;
    const cached = entry.derived.get(cacheKey) as CoverageMemo | undefined;
    let memo = cached;
    if (!memo) {
      const colorEntries: CoverageEntry[] = themeColorEntries(entry.theme, mode);
      if (colorEntries.length === 0) {
        return { ok: false, error: mcpError("invalid-input", `主题 ${mode} 模式下没有可统计的 Token`) };
      }
      const coverage = measureCoverage(colorEntries, ctx.runOptions);
      if (!coverage.ok) return coverage;
      const hexByName = new Map(themeHexes(entry.theme, mode).map((item) => [item.name, item.hex]));
      const clipped = coverage.value.outOfSrgbNames.map((name) => ({ name, hex: hexByName.get(name) ?? "" })).filter((item) => item.hex);
      let meanDeltaE: number | null = null;
      if (clipped.length > 0) {
        const mapped = mapColorsStrategy(clipped, { strategy }, ctx.runOptions);
        if (!mapped.ok) return mapped;
        meanDeltaE = mapped.value.meanDeltaE;
      }
      memo = { coverage: coverage.value, clipped, meanDeltaE };
      ctx.themes.derive(entry, cacheKey, () => memo as CoverageMemo);
    }

    const rows = paginate(memo.clipped, typeof args.limit === "number" ? args.limit : DEFAULT_CLIPPED_LIMIT, args.offset as number | undefined);
    // 域层计数是 0–100 的整数百分（`Math.round(ratio*100)`）；§6.7 承诺的字段名是 Ratio，
    // 故这里只做单位换算（÷100），不改判定口径。
    const inP3Ratio = memo.coverage.p3Coverage / 100;
    const inSrgbRatio = memo.coverage.srgbCoverage / 100;
    return {
      structured: {
        mode,
        coverage: { ...memo.coverage } as unknown as Record<string, unknown>,
        inP3Ratio,
        inSrgbRatio,
        meanDeltaE: memo.meanDeltaE,
        clippedTokens: rows,
      },
      summary: `${mode}：${memo.coverage.total} 个 Token，sRGB 域内 ${(inSrgbRatio * 100).toFixed(1)}% / P3 域内 ${(inP3Ratio * 100).toFixed(1)}%（越 sRGB ${memo.coverage.outOfSrgb}${memo.meanDeltaE === null ? "" : `，均 ΔE2000 ${memo.meanDeltaE.toFixed(3)}`}）`,
    };
  },
});

interface CoverageMemo {
  coverage: GamutCoverageResult;
  clipped: { name: string; hex: string }[];
  meanDeltaE: number | null;
}
