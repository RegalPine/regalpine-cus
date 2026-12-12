// cus_theme_export —— 主题导出文本（Phase 1）
//
// 对应页面「导出中心 / Studio 导出预览」的六格式产物。领域 `exportTheme` 返回完整源码串，
// 一次可能是几十 KB；因此本 tool 显式区分「全文」与「截断预览」，并用 `truncated` 说明。
import {
  EXPORT_FORMATS,
  exportTheme,
  type ExportFormat,
  type ExportOptions,
} from "@cus/application";
import { z } from "zod";
import { defineTool, recordSchema, themeIdField } from "./define-tool.ts";
import { exportOptionsSchema, exportFormatSchema } from "../schemas/export.ts";

/** 默认回传的字符上限（约 800 KB UTF-8 上限前的一道软闸，避免顶到 512 KB 响应闸门）。 */
const DEFAULT_TEXT_LIMIT = 100_000;

export const themeExportTool = defineTool({
  name: "cus_theme_export",
  title: "导出主题",
  description:
    "把会话内主题导出为 css / json / ts / tailwind / dtcg / figma 六种格式之一的源码文本。默认返回全文；超限时截断并以 truncated 标注（可用 includeText=false 只取体积）。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    format: exportFormatSchema.describe("导出格式；取值集合与领域 `ExportFormat` 一致"),
    options: exportOptionsSchema.optional().describe("导出选项（模式、命名约定、色域策略等）；省略即用领域默认值"),
    includeText: z.boolean().optional().describe("是否回传源码正文，默认 true；false 时只回体积与摘要"),
    textLimit: z
      .number()
      .int()
      .min(0)
      .max(400_000)
      .optional()
      .describe(`正文字符上限（默认 ${DEFAULT_TEXT_LIMIT}）；超出即截断并置 truncated`),
  }),
  output: z.object({
    themeId: z.string(),
    format: z.enum(EXPORT_FORMATS),
    chars: z.number().int(),
    bytes: z.number().int(),
    text: z.string(),
    textChars: z.number().int(),
    truncated: z.boolean(),
    options: recordSchema,
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const options = (args.options ?? {}) as ExportOptions;
    const result = exportTheme(entry.theme, args.format as ExportFormat, options, ctx.runOptions);
    if (!result.ok) return result;
    const text = result.value;
    const limit = typeof args.textLimit === "number" ? args.textLimit : DEFAULT_TEXT_LIMIT;
    const wantText = args.includeText !== false;
    const returned = wantText ? text.slice(0, limit) : "";
    return {
      structured: {
        themeId: entry.id,
        format: args.format as ExportFormat,
        chars: text.length,
        bytes: Buffer.byteLength(text, "utf8"),
        text: returned,
        textChars: returned.length,
        truncated: wantText ? text.length > limit : text.length > 0,
        options: JSON.parse(JSON.stringify(options)) as Record<string, unknown>,
      },
      summary: `主题 ${entry.id} 导出 ${args.format}：${text.length} 字符 / ${Buffer.byteLength(text, "utf8")} B${
        text.length > returned.length ? `（已回前 ${returned.length} 字符）` : ""
      }`,
    };
  },
});
