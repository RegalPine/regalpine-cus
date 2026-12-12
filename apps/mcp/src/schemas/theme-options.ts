// @cus/mcp-server —— 主题选项 / 校验选项 schema（§8）
//
// 枚举取值一律 import 自 `@cus/application`，不得在此重写字面量：
// 一旦领域加了取值（例如新增导出格式），本文件应只改 import，不改数组。
import {
  CHROMA_PREFERENCES,
  CONTRAST_PREFERENCES,
  NEUTRAL_PREFERENCES,
  SEMANTIC_PREFERENCES,
  type ThemeOptions,
  type ValidationOptions,
} from "@cus/application";
import { z } from "zod";

/** 主题生成选项（对应 `ThemeOptions`，不含阈值类校验选项）。 */
export const themeOptionsSchema = z.object({
  chroma: z.enum(CHROMA_PREFERENCES).optional(),
  contrast: z.enum(CONTRAST_PREFERENCES).optional(),
  neutral: z.enum(NEUTRAL_PREFERENCES).optional(),
  semantic: z.enum(SEMANTIC_PREFERENCES).optional(),
  darkMode: z.boolean().optional(),
  lightMode: z.boolean().optional(),
  output: z.object({ srgb: z.boolean(), displayP3: z.boolean() }).optional(),
});

/** 校验阈值选项（对应 `ValidationOptions`，全部可选，缺省走领域默认值）。 */
export const validationOptionsSchema = z.object({
  adjacentOKMin: z.number().optional(),
  stateOKMin: z.number().optional(),
  semanticOKFail: z.number().optional(),
  semanticOKWarn: z.number().optional(),
  semanticHueFail: z.number().optional(),
  semanticHueWarn: z.number().optional(),
  semanticCollisionThreshold: z.number().optional(),
  semanticWarningThreshold: z.number().optional(),
});

/** 生成 + 校验合并入参（`generateTheme` 的第二参正是这个交叉类型）。 */
export const generateOptionsSchema = themeOptionsSchema.merge(validationOptionsSchema);

export type ThemeOptionsInput = ThemeOptions;
export type ValidationOptionsInput = ValidationOptions;
