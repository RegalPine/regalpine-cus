// cus_quality_compare —— 两次质量评价对比（Phase 2）
//
// 对应页面「质量对比 / 回归追踪」。评价结果已在各自会话条目上按代次缓存
// （见 theme-quality.ts 的 cachedQuality），本 tool 只做取用 + 领域比较，不重算。
// 两侧必须使用同一份选项，否则领域层会因 profile / 指标版本不一致判为不可比。
import {
  QUALITY_COMPARISON_VERDICTS,
  QUALITY_DIMENSIONS,
  QUALITY_STATUSES,
  compareQualityResults,
} from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { buildQualityOptions, qualityOptionsShape } from "../schemas/quality.ts";
import { defineTool, limitField, offsetField, pagedSchema, pickTheme, recordSchema } from "./define-tool.ts";
import { cachedQuality } from "./theme-quality.ts";

export const qualityCompareTool = defineTool({
  name: "cus_quality_compare",
  title: "质量评价对比",
  description:
    "对比会话内两个主题（或同一主题的两代槽位）的质量评价：给出总体判定 improved/regressed/neutral/incomparable、加权总分差、逐维差值、回退与改进维度清单，以及新增/已消解的发现 id。两侧使用同一份评价选项以保证可比。",
  readOnly: true,
  input: z.object({
    baselineThemeId: z.string().min(1).max(64).describe("基线主题槽位 id"),
    candidateThemeId: z.string().min(1).max(64).describe("候选主题槽位 id"),
    tolerance: z.number().min(0).max(1).optional().describe("判定回退/改进的容差，默认 0.02"),
    ...qualityOptionsShape,
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    baselineThemeId: z.string(),
    candidateThemeId: z.string(),
    tolerance: z.number(),
    comparable: z.boolean(),
    reasons: z.array(z.string()),
    verdict: z.enum(QUALITY_COMPARISON_VERDICTS),
    overallDelta: z.number().nullable(),
    dimensionDeltas: pagedSchema(recordSchema),
    regressions: z.array(z.enum(QUALITY_DIMENSIONS)),
    improvements: z.array(z.enum(QUALITY_DIMENSIONS)),
    newFindings: pagedSchema(z.string()),
    resolvedFindings: pagedSchema(z.string()),
    baselineStatus: z.enum(QUALITY_STATUSES),
    candidateStatus: z.enum(QUALITY_STATUSES),
  }),
  run: (ctx, args) => {
    const baseline = pickTheme(ctx, String(args.baselineThemeId), "baselineThemeId");
    if (!baseline.ok) return { ok: false, error: baseline.error };
    const candidate = pickTheme(ctx, String(args.candidateThemeId), "candidateThemeId");
    if (!candidate.ok) return { ok: false, error: candidate.error };
    const options = buildQualityOptions(args);
    const baseEval = cachedQuality(baseline.entry, options, ctx.runOptions);
    if (!baseEval.ok) return baseEval;
    const candEval = cachedQuality(candidate.entry, options, ctx.runOptions);
    if (!candEval.ok) return candEval;
    const tolerance = typeof args.tolerance === "number" ? args.tolerance : 0.02;
    const result = compareQualityResults(baseEval.value, candEval.value, tolerance, ctx.runOptions);
    if (!result.ok) return result;
    const comparison = result.value;
    return {
      structured: {
        baselineThemeId: baseline.entry.id,
        candidateThemeId: candidate.entry.id,
        tolerance,
        comparable: comparison.comparable,
        reasons: comparison.reasons.map((text) => text.slice(0, 300)),
        verdict: comparison.verdict,
        overallDelta: comparison.overallDelta,
        dimensionDeltas: paginate(
          comparison.dimensionDeltas.map((item) => ({ ...item })),
          args.limit as number | undefined,
          args.offset as number | undefined,
        ),
        regressions: comparison.regressions,
        improvements: comparison.improvements,
        newFindings: paginate(comparison.newFindings, args.limit as number | undefined, args.offset as number | undefined),
        resolvedFindings: paginate(
          comparison.resolvedFindings,
          args.limit as number | undefined,
          args.offset as number | undefined,
        ),
        baselineStatus: baseEval.value.overallStatus,
        candidateStatus: candEval.value.overallStatus,
      },
      summary: `质量对比 ${baseline.entry.id} → ${candidate.entry.id}：${comparison.verdict}${
        comparison.overallDelta !== null ? `（总分差 ${comparison.overallDelta.toFixed(2)}）` : ""
      }${comparison.comparable ? "" : `；不可比：${comparison.reasons[0] ?? "原因未给出"}`}`,
    };
  },
});
