// @cus/mcp-server —— `cus_ci_generate`（§6.4-32 / §6.7）
//
// 对应页面能力：导出中心的 CI/CD 套件下载（GitHub Actions / GitLab CI + 快照 + README）。
// 模板在 Phase 3A 从 `ExportCenterView` 内联实现下沉到 `@cus/export/cicd`，页面 ZIP
// 与本 tool 同源；`generatedAt` 注入以保证「同入参逐字相等」（AC-13）。
import {
  CICD_TARGETS,
  EXPORT_FORMATS,
  generateCicdConfig,
  QUALITY_DIMENSIONS,
  type CicdSnapshotInput,
  type CicdTarget,
  type ExportFormat,
  type GenerateCicdOptions,
  type QualityDimension,
} from "@cus/application";
import { z } from "zod";
import { truncateText } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { cicdTargetSchema } from "../schemas/gamut.ts";
import { exportFormatSchema, exportOptionsSchema } from "../schemas/export.ts";
import { defineTool, recordSchema, resolveThemeEntry, themeIdField } from "./define-tool.ts";

/** §6.7：单个产物文件上限 64 KB（超出截断并标记，避免整响应被 512 KB 硬闸拒掉）。 */
export const CI_FILE_SOFT_BYTES = 64 * 1024;

export const ciGenerateTool = defineTool({
  name: "cus_ci_generate",
  title: "生成 CI/CD 配置",
  description:
    "由会话主题的校验快照生成流水线套件：GitHub Actions / GitLab CI 工作流、theme-snapshot.json 与 README。校验状态与计数取自真实 ValidationReport，不编造；可指定目标平台、导出格式、启用的质量维度与变更包列表（返回受影响闭包）。",
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    brandHex: z.string().regex(/^#[\da-f]{3,8}$/i).optional().describe("覆盖快照品牌色，默认取主题 brand.hex"),
    targets: z.array(cicdTargetSchema).min(1).max(CICD_TARGETS.length).optional().describe(`目标平台，默认全部（${CICD_TARGETS.join("/")}）`),
    formats: z.array(exportFormatSchema).max(EXPORT_FORMATS.length).optional().describe("写入快照的导出格式集合"),
    checks: z.array(z.enum(QUALITY_DIMENSIONS)).max(QUALITY_DIMENSIONS.length).optional().describe("流水线启用的质量维度"),
    exportOptions: exportOptionsSchema.optional().describe("写入快照的导出选项"),
    changedPackages: z.array(z.string().min(1).max(64)).max(40).optional().describe("变更包名，用于反查需要重跑的下游闭包"),
    generatedAt: z.string().datetime().optional().describe("注入时钟（ISO 8601）以保证产物确定性"),
  }),
  output: z.object({
    brandHex: z.string(),
    targets: z.array(z.string()),
    bytes: z.number().int(),
    packagesAffected: z.array(z.string()),
    files: z.array(
      z.object({
        path: z.string(),
        bytes: z.number().int(),
        content: z.string(),
        truncated: z.boolean(),
      }),
    ),
    snapshot: recordSchema.nullable(),
  }),
  run: (ctx, args) => {
    const picked = resolveThemeEntry(ctx, args);
    if (!picked.ok) return { ok: false, error: picked.error };
    const entry = picked.entry;
    const report = entry.theme.validation;
    if (!report) {
      // 页面导出中心同样要求「先校验再导出」；快速预览条目没有校验结论，不能编造快照。
      return {
        ok: false,
        error: mcpError("invalid-input", `主题 ${entry.id} 未经校验（cus_theme_preview 的结果不可用于 CI 快照），请先跑 cus_theme_validate`, {
          themeId: entry.id,
          generation: entry.generation,
        }),
      };
    }

    const exportOptions: Record<string, unknown> = {
      ...(typeof args.exportOptions === "object" && args.exportOptions ? (args.exportOptions as Record<string, unknown>) : {}),
      ...(Array.isArray(args.formats) ? { formats: args.formats as ExportFormat[] } : {}),
      ...(Array.isArray(args.checks) ? { checks: args.checks as QualityDimension[] } : {}),
    };
    const snapshot: CicdSnapshotInput = {
      brandHex: typeof args.brandHex === "string" ? args.brandHex : entry.theme.brand.hex,
      exportOptions,
      validation: {
        status: report.status,
        counts: report.counts,
        ...(report.gamut ? { gamut: report.gamut } : {}),
      },
    };
    const options: GenerateCicdOptions = {
      ...(Array.isArray(args.targets) ? { targets: args.targets as CicdTarget[] } : {}),
      ...(Array.isArray(args.changedPackages) ? { changedPackages: args.changedPackages as string[] } : {}),
      ...(typeof args.generatedAt === "string" ? { generatedAt: new Date(args.generatedAt) } : {}),
    };

    const result = generateCicdConfig(snapshot, options, ctx.runOptions);
    if (!result.ok) return result;
    const g = result.value;
    // 快照文件单独解析回结构化对象，宿主无需再从 content 里 JSON.parse。
    const snapshotFile = g.files.find((file) => file.path.endsWith(".json"));
    let parsed: Record<string, unknown> | null = null;
    if (snapshotFile) {
      try {
        parsed = JSON.parse(snapshotFile.content) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }
    const files = g.files.map((file) => {
      const bytes = Buffer.byteLength(file.content, "utf8");
      const over = bytes > CI_FILE_SOFT_BYTES;
      return {
        path: file.path,
        bytes,
        content: over ? truncateText(file.content, CI_FILE_SOFT_BYTES).text : file.content,
        truncated: over,
      };
    });
    return {
      structured: {
        brandHex: snapshot.brandHex,
        targets: g.targets,
        bytes: g.bytes,
        packagesAffected: g.packagesAffected,
        files,
        snapshot: parsed,
      },
      summary: `${g.targets.join("+")} 流水线套件：${g.files.length} 个文件 / ${g.bytes} B${g.packagesAffected.length > 0 ? `，受影响包 ${g.packagesAffected.length} 个` : ""}`,
    };
  },
});
