// @cus/mcp-server —— 导出相关 schema（§8）
//
// 取值一律 import 自 `@cus/application`（`EXPORT_FORMATS` / `NAMING_CONVENTIONS` /
// `GAMUT_POLICIES` / `THEME_MODES`），字段名逐字对齐领域 `ExportOptions`。
import { EXPORT_FORMATS, GAMUT_POLICIES, NAMING_CONVENTIONS, THEME_MODES } from "@cus/application";
import { z } from "zod";

/** 输出色域开关（对应 `OutputOptions`）。 */
export const outputOptionsSchema = z.object({
  srgb: z.boolean(),
  displayP3: z.boolean(),
});

/** 导出选项（对应 `ExportOptions`）。 */
export const exportOptionsSchema = z.object({
  modes: z.array(z.enum(THEME_MODES)).min(1).max(2).optional(),
  output: outputOptionsSchema.optional(),
  namingConvention: z.enum(NAMING_CONVENTIONS).optional(),
  gamutPolicy: z.enum(GAMUT_POLICIES).optional(),
  treeShaking: z.boolean().optional(),
  schemaValidation: z.boolean().optional(),
});

/** 导出格式。 */
export const exportFormatSchema = z.enum(EXPORT_FORMATS);
