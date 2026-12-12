// cus_theme_validate —— 对会话主题重跑验证（Phase 1）
//
// 对应页面「验证报告」面板。`evaluateTheme` 返回裸领域对象 `ValidationReport`（非 DTO），
// 因此必须经投影层分页，否则一次可能回上百条 finding。
import { evaluateTheme, VALIDATION_STATUSES, type ValidationOptions } from "@cus/application";
import { z } from "zod";
import { filterFindings } from "../adapters/projections.ts";
import { validationOptionsSchema } from "../schemas/theme-options.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema, themeIdField } from "./define-tool.ts";

const findingSchema = z.object({
  id: z.string(),
  category: z.string(),
  status: z.string(),
  message: z.string(),
  messageTruncated: z.boolean(),
  code: z.string().optional(),
  value: z.number().optional(),
  threshold: z.number().optional(),
  targetSpace: z.string().optional(),
  metrics: recordSchema.optional(),
  colorIds: z.array(z.string()).optional(),
  requiredConstraint: z.string().optional(),
  candidateResolution: z.string().optional(),
});

export const themeValidateTool = defineTool({
  name: "cus_theme_validate",
  title: "验证主题",
  description:
    "对会话内主题重跑完整验证（对比度、色域、语义分离、色调跨度等），返回总体状态、按状态计数与分页后的问题条目。可用 status/category 过滤，默认只回前 50 条。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    options: validationOptionsSchema.optional().describe("校验阈值覆盖；省略即用领域默认值"),
    status: z.enum(VALIDATION_STATUSES).optional().describe("只返回指定状态的条目"),
    category: z.string().min(1).max(40).optional().describe("只返回指定类别（如 Contrast / Semantic）"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    themeId: z.string(),
    status: z.string(),
    counts: recordSchema,
    gamut: recordSchema.nullable(),
    matched: z.number().int(),
    findings: pagedSchema(findingSchema),
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const result = evaluateTheme(entry.theme, (args.options ?? {}) as ValidationOptions, ctx.runOptions);
    if (!result.ok) return result;
    const report = result.value;
    const findings = filterFindings(report.results, {
      status: args.status as (typeof VALIDATION_STATUSES)[number] | undefined,
      category: typeof args.category === "string" ? args.category : undefined,
      limit: typeof args.limit === "number" ? args.limit : undefined,
      offset: typeof args.offset === "number" ? args.offset : undefined,
    });
    return {
      structured: {
        themeId: entry.id,
        status: report.status,
        counts: { ...report.counts },
        gamut: report.gamut ? { ...report.gamut } : null,
        matched: findings.total,
        findings,
      },
      summary: `主题 ${entry.id} 验证 ${report.status}（PASS ${report.counts.PASS} / WARN ${report.counts.WARN} / FAIL ${report.counts.FAIL}），返回 ${findings.items.length}/${findings.total} 条`,
    };
  },
});
