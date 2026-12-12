// cus_style_compare —— 风格画像对比（Phase 2）
//
// 对应页面「风格画像对比」。两次 `deriveStyle` 的画像已在各自会话条目上缓存
// （见 theme-style.ts 的 cachedStyle），`compareStyles` 要求的正是 `StyleProfileDTO`，
// 而 `StyleProfileView extends StyleProfileDTO`，因此视图可直接喂给比较用例。
import { STYLE_FEATURE_CATEGORIES, THEME_MODES, compareStyles, type ThemeMode } from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { defineTool, limitField, offsetField, pagedSchema, pickTheme } from "./define-tool.ts";
import { cachedStyle } from "./theme-style.ts";

export const styleCompareTool = defineTool({
  name: "cus_style_compare",
  title: "风格画像对比",
  description:
    "对比会话内两个主题的设计风格画像：逐特征给出基线值/候选值/数值差与可比性（任一侧特征非 available 时该差异判为不可判定），并在可比特征不足半数时拒绝给出总体相似度。",
  readOnly: true,
  input: z.object({
    baselineThemeId: z.string().min(1).max(64).describe("基线主题槽位 id"),
    candidateThemeId: z.string().min(1).max(64).describe("候选主题槽位 id"),
    mode: z.enum(THEME_MODES).optional().describe("两侧统一采用哪套模式派生画像；省略即用各自主模式"),
    category: z.enum(STYLE_FEATURE_CATEGORIES).optional().describe("只返回指定特征分组的差异"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    baselineThemeId: z.string(),
    candidateThemeId: z.string(),
    baseProfileId: z.string(),
    targetProfileId: z.string(),
    similarity: z.number().nullable(),
    diffCount: z.number().int(),
    comparableDiffs: z.number().int(),
    diffs: pagedSchema(
      z.object({
        featureId: z.string(),
        category: z.enum(STYLE_FEATURE_CATEGORIES),
        comparable: z.boolean(),
        baseValue: z.union([z.number(), z.string(), z.array(z.number())]).nullable(),
        targetValue: z.union([z.number(), z.string(), z.array(z.number())]).nullable(),
        delta: z.number().nullable(),
        note: z.string().nullable(),
      }),
    ),
    evidenceReferences: z.array(z.string()),
  }),
  run: (ctx, args) => {
    const baseline = pickTheme(ctx, String(args.baselineThemeId), "baselineThemeId");
    if (!baseline.ok) return { ok: false, error: baseline.error };
    const candidate = pickTheme(ctx, String(args.candidateThemeId), "candidateThemeId");
    if (!candidate.ok) return { ok: false, error: candidate.error };
    const mode = typeof args.mode === "string" ? (args.mode as ThemeMode) : undefined;
    const base = cachedStyle(baseline.entry, mode, "current", ctx.runOptions);
    if (!base.ok) return base;
    const target = cachedStyle(candidate.entry, mode, "target", ctx.runOptions);
    if (!target.ok) return target;
    const result = compareStyles(base.value, target.value, ctx.runOptions);
    if (!result.ok) return result;
    const comparison = result.value;
    const wanted = typeof args.category === "string" ? args.category : undefined;
    const diffs = paginate(
      comparison.diffs
        .filter((diff) => !wanted || diff.category === wanted)
        .map((diff) => ({
          featureId: diff.featureId,
          category: diff.category,
          comparable: diff.comparable,
          baseValue: diff.baseValue ?? null,
          targetValue: diff.targetValue ?? null,
          delta: diff.delta ?? null,
          note: diff.note?.slice(0, 300) ?? null,
        })),
      args.limit as number | undefined,
      args.offset as number | undefined,
    );
    return {
      structured: {
        baselineThemeId: baseline.entry.id,
        candidateThemeId: candidate.entry.id,
        baseProfileId: comparison.baseProfileId,
        targetProfileId: comparison.targetProfileId,
        similarity: comparison.similarity ?? null,
        diffCount: comparison.diffs.length,
        comparableDiffs: comparison.diffs.filter((diff) => diff.comparable).length,
        diffs,
        evidenceReferences: comparison.evidenceReferences.slice(0, 50),
      },
      summary: `风格对比 ${baseline.entry.id} → ${candidate.entry.id}：差异 ${comparison.diffs.length} 条${
        comparison.similarity !== undefined ? `，相似度 ${comparison.similarity.toFixed(3)}` : "，相似度不可给出（可比特征不足）"
      }`,
    };
  },
});
