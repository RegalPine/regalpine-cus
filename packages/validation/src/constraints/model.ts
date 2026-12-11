// CUS-06-01/02/03 · Phase 3.1 约束引擎（Constraints）。
// 「硬约束 / 软偏好 / 指标」三分（CUS-06-01 §7）：
//  - Hard Constraint：不可违反，违反即判 fail（如对比度 < 4.5）。
//  - Soft Preference：可违反，按权重扣分/告警，不阻断（如色相尽量贴近家族中心）。
//  - Metric：只测量、不判定（如 ΔEOK 数值），供上层聚合。
// 本模块是声明式规则模型 + 求值器，产出 evaluation.ts 已定义的
// ConstraintEvaluationResult / QualityMetricResult（不重复定义结果契约）。
// @experimental CUS-08-01 §7.4
import type {
  ConstraintEvaluationResult,
  QualityDimension,
  QualityMetricResult,
} from "../evaluation";

export type ComparisonOp = "lt" | "lte" | "gt" | "gte" | "eq";

/** 求值输入：一组已测得的指标值（键与 rule.metric 对应）。 */
export interface RuleSubject {
  readonly metrics: Readonly<Record<string, number>>;
  /** 受影响元素标识（Token id / 颜色 id）。 */
  readonly elements?: readonly string[];
}

interface RuleBase {
  id: string;
  dimension: QualityDimension;
  metric: string;
  title: string;
}

/** 硬约束：threshold 为必须满足的界。 */
export interface HardConstraintRule extends RuleBase {
  kind: "hard";
  op: ComparisonOp;
  threshold: number;
}

/** 软偏好：违反按 weight 计惩罚，不判 fail。 */
export interface SoftPreferenceRule extends RuleBase {
  kind: "soft";
  op: ComparisonOp;
  threshold: number;
  /** 惩罚权重（非负），仅用于聚合排序。 */
  weight: number;
}

/** 指标：纯测量，无判定阈值。 */
export interface MetricRule extends RuleBase {
  kind: "metric";
  unit?: string;
  direction?: QualityMetricResult["direction"];
}

export type Rule = HardConstraintRule | SoftPreferenceRule | MetricRule;

const SATISFIED: Record<ComparisonOp, (a: number, b: number) => boolean> = {
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
  eq: (a, b) => Math.abs(a - b) < 1e-9,
};

export interface RuleEvaluationOutcome {
  constraintResults: ConstraintEvaluationResult[];
  metricResults: QualityMetricResult[];
  /** 违反的硬约束 id（非空即整体不合格）。 */
  hardViolations: string[];
  /** 违反的软偏好及其惩罚权重合计（可解释，不阻断）。 */
  softViolations: Array<{ id: string; weight: number }>;
  penalty: number;
}

/**
 * 对一组规则求值。缺失指标（subject.metrics 无该键）不视为违反，
 * 而是记为 inconclusive：硬约束 passed=false 但计入 hardViolations 前会区分——
 * 此处遵循「数据缺失不得当作缺陷亦不得当作合格」（CUS-06-01 §11），
 * 缺失时硬约束记 passed=false 且 reason 标注 missing，交由上层置信度处理。
 */
export function evaluateRules(rules: readonly Rule[], subject: RuleSubject): RuleEvaluationOutcome {
  const constraintResults: ConstraintEvaluationResult[] = [];
  const metricResults: QualityMetricResult[] = [];
  const hardViolations: string[] = [];
  const softViolations: Array<{ id: string; weight: number }> = [];
  let penalty = 0;

  for (const rule of rules) {
    const raw = subject.metrics[rule.metric];
    const missing = raw === undefined || !Number.isFinite(raw);
    const value = missing ? NaN : raw;

    if (rule.kind === "metric") {
      metricResults.push({
        metricId: rule.metric,
        dimension: rule.dimension,
        value: missing ? null : value,
        unit: rule.unit,
        direction: rule.direction,
      });
      continue;
    }

    const ok = !missing && SATISFIED[rule.op](value, rule.threshold);
    constraintResults.push({
      constraintId: rule.id,
      kind: rule.kind,
      dimension: rule.dimension,
      passed: ok,
      required: `${rule.op} ${rule.threshold}`,
      actual: missing ? "missing" : String(value),
      ...(subject.elements ? { affectedElements: [...subject.elements] } : {}),
    });
    if (!ok) {
      if (rule.kind === "hard") hardViolations.push(rule.id);
      else {
        softViolations.push({ id: rule.id, weight: rule.weight });
        penalty += rule.weight;
      }
    }
  }

  return { constraintResults, metricResults, hardViolations, softViolations, penalty };
}
