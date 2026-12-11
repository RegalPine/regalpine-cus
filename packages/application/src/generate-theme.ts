// CUS-00-03 §16 阶段四 / CUS-08-02 §4.2：用例 `generateTheme`。
// 编排 theme 生成 + 内建验证（`generateValidatedTheme`），零算法，返回 Result。
//
// @experimental CUS-08-01 §7.4
import type { BrandInput, GeneratedTheme, ThemeOptions, ValidationOptions } from "@cus/core";
import { generateValidatedTheme } from "@cus/validation";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 生成主题并附带质量验证报告（生成与评价在引擎内部分离，此处仅编排）。 */
export function generateTheme(
  source: BrandInput,
  themeOptions: ThemeOptions & ValidationOptions = {},
  options: UseCaseRunOptions = {},
): Result<GeneratedTheme, CUSError> {
  return runGuarded("theme", () => generateValidatedTheme(source, themeOptions), options);
}
