// @cus/mcp-server —— `cus_library_export`（§6.4-25 / §6.7）
//
// 对应页面能力：色彩库的 CSS 变量 / JSON 导出（页面走下载，MCP 走文本回传）。
// 序列化在 `exportPresetColors` 内（与页面同一 searchPresets 预算口径）；
// 本层加 256 KB 软闸：超限截断并显式标记，而不是让 512 KB 硬闸直接拒绝整次调用。
import { exportPresetColors, type ExportPresetOptions } from "@cus/application";
import { z } from "zod";
import { presetExportFormatSchema, presetSearchShape } from "../schemas/gamut.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

/** 单次导出的文本软上限（超出则截断并置 `truncatedText`）。 */
export const LIBRARY_EXPORT_SOFT_BYTES = 256 * 1024;

export const libraryExportTool = defineTool({
  name: "cus_library_export",
  title: "导出预设色彩库",
  description:
    "把检索命中的预设色序列化为 CSS 变量或 JSON 文本。默认只回计数与文件名（includeText=false）；显式要求文本时受 256 KB 软上限，超出会截断并标记。全量 1920 色约 115 KB，请勿一次请求全部后再要求文本。",
  readOnly: true,
  input: z.object({
    ...presetSearchShape,
    favorites: z.array(z.string().length(7)).max(200).optional().describe("只看收藏（大写 hex 集合）"),
    format: presetExportFormatSchema.optional().describe("导出格式，默认 css"),
    includeText: z.boolean().optional().describe("是否回传文本内容（默认 false，只回摘要）"),
  }),
  output: z.object({
    format: z.string(),
    fileName: z.string(),
    mimeType: z.string(),
    colorTotal: z.number().int(),
    groupTotal: z.number().int(),
    truncated: z.boolean(),
    bytes: z.number().int(),
    filters: recordSchema,
    text: z.string().optional(),
    truncatedText: z.boolean().optional(),
  }),
  run: (ctx, args) => {
    const options: ExportPresetOptions = {
      ...(typeof args.query === "string" ? { query: args.query } : {}),
      ...(typeof args.family === "string" ? { family: args.family as ExportPresetOptions["family"] } : {}),
      ...(Array.isArray(args.favorites) ? { favorites: args.favorites as string[] } : {}),
      ...(typeof args.dedupe === "boolean" ? { dedupe: args.dedupe } : {}),
      ...(typeof args.groupLimit === "number" ? { groupLimit: args.groupLimit } : {}),
      ...(typeof args.colorLimit === "number" ? { colorLimit: args.colorLimit } : {}),
      ...(typeof args.format === "string" ? { format: args.format as ExportPresetOptions["format"] } : {}),
    };
    const result = exportPresetColors(options, ctx.runOptions);
    if (!result.ok) return result;
    const e = result.value;
    const bytes = Buffer.byteLength(e.content, "utf8");
    const wantText = args.includeText === true;
    const clipped = wantText && bytes > LIBRARY_EXPORT_SOFT_BYTES;
    return {
      structured: {
        format: e.format,
        fileName: e.fileName,
        mimeType: e.mimeType,
        colorTotal: e.colorTotal,
        groupTotal: e.groupTotal,
        truncated: e.truncated,
        bytes,
        filters: { ...options } as unknown as Record<string, unknown>,
        ...(wantText
          ? {
              text: clipped ? `${e.content.slice(0, LIBRARY_EXPORT_SOFT_BYTES)}\n/* 已截断 */\n` : e.content,
              truncatedText: clipped,
            }
          : {}),
      },
      summary: `${e.fileName}：${e.colorTotal} 色 / ${e.groupTotal} 组，${bytes} B${wantText ? (clipped ? "（文本已截断）" : "（含文本）") : "（未含文本）"}`,
    };
  },
});
