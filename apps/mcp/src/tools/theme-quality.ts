// cus_theme_quality —— 质量评价（Phase 2）
//
// 对应页面「质量评价」视图。`evaluateQuality` 返回 `QualityEvaluationResult`，
// 其中 findings / dimensionResults / metricResults 都是可能上百条的数组，一律分页。
// 结果按 (代次 + 选项指纹) 缓存到会话条目上，供 cus_quality_compare 直接复用。
import {
  FINDING_SEVERITIES,
  evaluateQuality,
  ok,
  type CUSError,
  type QualityEvaluationOptions,
  type QualityEvaluationResult,
  type Result,
} from "@cus/application";
import { z } from "zod";
import { paginate, truncateText } from "../adapters/projections.ts";
import { buildQualityOptions, qualityOptionsShape } from "../schemas/quality.ts";
import type { ThemeEntry } from "../session/theme-store.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema, themeIdField } from "./define-tool.ts";

/**
 * 取（或算）某个主题条目的质量评价结果，按 (代次 + 选项指纹) 缓存在条目上。
 *
 * `cus_theme_quality` 与 `cus_quality_compare` 共用同一缓存，避免比较时重算两次。
 */
export function cachedQuality(
  entry: ThemeEntry,
  options: QualityEvaluationOptions,
  run: Parameters<typeof evaluateQuality>[2],
): Result<QualityEvaluationResult, CUSError> {
  const key = `quality:${entry.generation}:${JSON.stringify(options)}`;
  const cached = entry.derived.get(key) as QualityEvaluationResult | undefined;
  if (cached) return ok(cached);
  const result = evaluateQuality(entry.theme, options, run);
  if (!result.ok) return result;
  entry.derived.set(key, result.value);
  return result;
}

const findingSchema = z.object({
  id: z.string(),
  dimension: z.string(),
  category: z.string(),
  severity: z.string(),
  status: z.string(),
  title: z.string(),
  description: z.string(),
  descriptionTruncated: z.boolean(),
  affectedElements: z.array(z.string()),
});

export const themeQualityTool = defineTool({
  name: "cus_theme_quality",
  title: "质量评价",
  description:
    "对会话内主题做多维质量评价（对比度、色域、色调跨度、语义可用度等），返回总体状态/得分、按严重度计数与分页后的发现清单。结果按主题代次缓存，重复调用不重算。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    ...qualityOptionsShape,
    severity: z.enum(FINDING_SEVERITIES).optional().describe("只返回指定严重度的发现"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    themeId: z.string(),
    evaluationId: z.string(),
    overallStatus: z.string(),
    overallScore: z.number().nullable(),
    severityCounts: recordSchema,
    dimensions: pagedSchema(recordSchema),
    findings: pagedSchema(findingSchema),
    limitations: z.array(z.string()),
    confidence: recordSchema,
    provenance: recordSchema,
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const options = buildQualityOptions(args);
    const evaluated = cachedQuality(entry, options, ctx.runOptions);
    if (!evaluated.ok) return evaluated;
    const value = evaluated.value;
    const severityCounts: Record<string, number> = {};
    for (const finding of value.findings) {
      severityCounts[finding.severity] = (severityCounts[finding.severity] ?? 0) + 1;
    }
    const wanted = typeof args.severity === "string" ? args.severity : undefined;
    const findings = paginate(
      value.findings
        .filter((finding) => !wanted || finding.severity === wanted)
        .map((finding) => {
          const description = truncateText(finding.description, 600);
          return {
            id: finding.id,
            dimension: finding.dimension,
            category: finding.category,
            severity: finding.severity,
            status: finding.status,
            title: finding.title,
            description: description.text,
            descriptionTruncated: description.truncated,
            affectedElements: finding.affectedElements.slice(0, 50),
          };
        }),
      typeof args.limit === "number" ? args.limit : undefined,
      typeof args.offset === "number" ? args.offset : undefined,
    );
    const dimensions = paginate(value.dimensionResults, 50);
    return {
      structured: {
        themeId: entry.id,
        evaluationId: value.evaluationId,
        overallStatus: value.overallStatus,
        overallScore: value.overallScore ?? null,
        severityCounts,
        dimensions,
        findings,
        limitations: value.limitations.slice(0, 50).map((text) => truncateText(text, 300).text),
        confidence: JSON.parse(JSON.stringify(value.confidence)) as Record<string, unknown>,
        provenance: JSON.parse(JSON.stringify(value.provenance)) as Record<string, unknown>,
      },
      summary: `主题 ${entry.id} 质量 ${value.overallStatus}${value.overallScore !== undefined ? `（得分 ${value.overallScore.toFixed(1)}）` : ""}，发现 ${findings.items.length}/${findings.total} 条`,
    };
  },
});
