// CUS-00-03 §16 阶段四 / CUS-08-02 §4.2：用例 `exportTheme`。
// 编排 `@cus/export` 的多格式序列化，零算法，返回 Result。
//
// @experimental CUS-08-01 §7.4
import type { GeneratedTheme } from "@cus/core";
import { exportTheme as serialize, type ExportFormat, type ExportOptions } from "@cus/export";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 把主题导出为指定格式（css/json/ts/tailwind/dtcg/figma）的文本。 */
export function exportTheme(
  result: GeneratedTheme,
  format: ExportFormat,
  options: ExportOptions = {},
  run: UseCaseRunOptions = {},
): Result<string, CUSError> {
  return runGuarded("export", () => serialize(result, format, options), run);
}
