// CUS-00-03 §16 阶段四 / CUS-08-02 §4.2：用例 `evaluateTheme`。
// 编排 `@cus/validation` 的质量评价，零算法，返回 Result。
//
// @experimental CUS-08-01 §7.4
import type { ThemeResult, ValidationOptions, ValidationReport } from "@cus/core";
import { validate } from "@cus/validation";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 对已生成的主题执行质量约束校验，产出验证报告（硬约束 + 软提示）。 */
export function evaluateTheme(
  input: ThemeResult,
  options: ValidationOptions = {},
  run: UseCaseRunOptions = {},
): Result<ValidationReport, CUSError> {
  return runGuarded("validation", () => validate(input, options), run);
}
