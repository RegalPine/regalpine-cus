// CUS-06-01 §15 / CUS-08-02 §4.2：质量评价用例（Application 编排，零算法）。
//
// 评价流程与指标都在 `@cus/validation` 内实现；本层只负责取消检查与错误规范化，
// 让 apps/* 通过唯一入口取得 QualityEvaluationResult，而不是直连引擎。
//
// @experimental CUS-08-01 §7.4
import type { GeneratedTheme } from "@cus/core";
import {
  compareQuality,
  evaluateThemeQuality,
  type QualityComparisonResult,
  type QualityEvaluationOptions,
  type QualityEvaluationResult,
} from "@cus/validation";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 对已生成主题执行多维度质量评价（不修改输入，不触发重新生成）。 */
export function evaluateQuality(
  input: GeneratedTheme,
  options: QualityEvaluationOptions = {},
  run: UseCaseRunOptions = {},
): Result<QualityEvaluationResult, CUSError> {
  return runGuarded("validation", () => evaluateThemeQuality(input, options), run);
}

/** 比较两次评价结果（基线 vs 候选），给出回归/改善与不可比原因。 */
export function compareQualityResults(
  baseline: QualityEvaluationResult,
  candidate: QualityEvaluationResult,
  tolerance = 0.02,
  run: UseCaseRunOptions = {},
): Result<QualityComparisonResult, CUSError> {
  return runGuarded(
    "validation",
    () => compareQuality(baseline, candidate, tolerance),
    run,
  );
}
