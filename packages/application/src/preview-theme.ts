// CUS-07-01 §13 / CUS-00-03 §16 阶段四：用例 `previewTheme`（交互式即时路径）。
// 编排 `@cus/theme` 的即时生成——**不做全量验证**，用于拖拽/输入即时预览，
// 由调用方（Designer hook）以「双层策略」配合 `generateTheme` 的全量验证使用。
// 零算法：仅转调既有引擎并规范化错误。
//
// @experimental CUS-08-01 §7.4
import type { BrandInput, GeneratedTheme, ThemeOptions, ThemeResult } from "@cus/core";
import { createTheme } from "@cus/theme";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/**
 * 即时主题预览：走 createTheme 快速路径，validation 由调用方注入上次结果。
 * 返回未附带 validation 的 ThemeResult；调用方以最近一次全量验证报告补全 GeneratedTheme。
 */
export function previewTheme(
  source: BrandInput,
  themeOptions: ThemeOptions = {},
  options: UseCaseRunOptions = {},
): Result<ThemeResult, CUSError> {
  return runGuarded("theme", () => createTheme(source, themeOptions), options);
}

export type { GeneratedTheme };
