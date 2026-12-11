// CUS-06-01 §11–§13：色彩质量评价结果契约（QualityEvaluationResult / QualityFinding）。
// 现有 ValidationResult 作为其子集保留兼容（见 toQualityFinding 桥接）。
// @experimental CUS-08-01 §7.4
import type { ValidationResult } from "@cus/core";

/** CUS-06-01 §5.1：八个一级评价维度。 */
export type QualityDimension =
  | "color-integrity"
  | "tonal-structure"
  | "color-relationships"
  | "visual-hierarchy"
  | "semantic-expression"
  | "brand-consistency"
  | "accessibility"
  | "contextual-fitness";

/** CUS-06-01 §11.2：质量状态（映射由 QualityProfile 配置，非全局固定分数区间）。 */
export type QualityStatus =
  | "excellent"
  | "good"
  | "acceptable"
  | "needs-improvement"
  | "unacceptable"
  | "inconclusive";

/** CUS-06-01 §11.1：评价目标类型。 */
export type EvaluationTargetType =
  | "color"
  | "palette"
  | "tonal"
  | "relationship"
  | "theme"
  | "component"
  | "system";

export interface EvaluationTarget {
  type: EvaluationTargetType;
  id: string;
  /** 参与评价的元素标识（Token id / 颜色 id 等）。 */
  elements?: string[];
}

/** 评价上下文（CUS-04-01 §15 执行契约的最小复用面）。 */
export interface EvaluationContext {
  mode?: "light" | "dark" | "both";
  useCase?: string;
  locale?: string;
  /** 关联的执行预算 / 确定性等级（Phase 1 ExecutionContext 的引用键）。 */
  executionRef?: string;
  [key: string]: unknown;
}

/** QualityProfile 引用（评价场景所采用的维度/指标/约束/权重配置）。 */
export interface QualityProfileReference {
  id: string;
  version: string;
  dimensions?: QualityDimension[];
}

/** CUS-06-01 §13.1：证据引用（评价证据体系的可追溯锚点）。 */
export interface EvidenceReference {
  id: string;
  type:
    | "measurement"
    | "comparison"
    | "constraint-check"
    | "model-output"
    | "human-judgment"
    | "reference";
  summary: string;
  /** 结构化度量载荷（对比度 / ΔE / ΔL 等）。 */
  data?: Record<string, number | string | boolean | null>;
}

/** CUS-06-01 §12.2：改进建议引用（与 Finding 严格分离，不反向修改原始证据）。 */
export interface RecommendationReference {
  id: string;
  title: string;
  description: string;
  /** 建议关联的 Finding id（多对多）。 */
  findingIds?: string[];
}

/** Finding 关联类型（CUS-06-01 §12.3）。 */
export type FindingRelation =
  | "root-cause"
  | "related"
  | "duplicate"
  | "cascading-impact"
  | "conflicting";

/** CUS-06-01 §11.1 子结果：单维度评价。 */
export interface DimensionEvaluationResult {
  dimension: QualityDimension;
  status: QualityStatus;
  score?: number;
  weight?: number;
  findingIds: string[];
  note?: string;
}

/** CUS-06-01 §6：指标结果。 */
export interface QualityMetricResult {
  metricId: string;
  dimension: QualityDimension;
  value: number | string | boolean | null;
  unit?: string;
  direction?:
    | "higher-is-better"
    | "lower-is-better"
    | "target-range"
    | "categorical";
  status?: QualityStatus;
}

/** 约束判定结果（硬约束 / 软偏好分离，CUS-06-01 §7）。 */
export interface ConstraintEvaluationResult {
  constraintId: string;
  kind: "hard" | "soft";
  dimension: QualityDimension;
  passed: boolean;
  required?: string;
  actual?: string;
  affectedElements?: string[];
}

/** 置信度评估（CUS-06-01 §11：数据缺失不得当作缺陷，亦不得当作合格）。 */
export interface ConfidenceAssessment {
  level: "high" | "medium" | "low";
  coverage: number;
  reasons?: string[];
}

/** 溯源信息（Phase 3.4：结果可解释）。 */
export interface Provenance {
  algorithm: string;
  algorithmVersion: string;
  metricVersion?: string;
  datasetVersion?: string;
  generatedAt?: string;
  seed?: number;
  inputs?: Record<string, unknown>;
}

/** CUS-06-01 §12.1：Finding 模型。 */
export interface QualityFinding {
  id: string;
  dimension: QualityDimension;
  category: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  status: "confirmed" | "suspected" | "inconclusive";
  title: string;
  description: string;
  evidence: EvidenceReference[];
  affectedElements: string[];
  recommendation?: RecommendationReference;
  relations?: Array<{ type: FindingRelation; findingId: string }>;
}

/** CUS-06-01 §11.1：完整评价结果（结果与评分分离，不允许只返回单一 score）。 */
export interface QualityEvaluationResult {
  evaluationId: string;
  target: EvaluationTarget;
  context: EvaluationContext;
  profile: QualityProfileReference;
  dimensionResults: DimensionEvaluationResult[];
  metricResults: QualityMetricResult[];
  constraintResults: ConstraintEvaluationResult[];
  overallScore?: number;
  overallStatus: QualityStatus;
  findings: QualityFinding[];
  confidence: ConfidenceAssessment;
  limitations: string[];
  provenance: Provenance;
}

const SEVERITY_BY_STATUS: Record<ValidationResult["status"], QualityFinding["severity"]> = {
  FAIL: "high",
  WARN: "medium",
  PASS: "info",
};

/**
 * 兼容性桥接：把既有 ValidationResult 视为 QualityFinding 的子集映射，
 * 使旧 `validate()` 结果无需重写即可汇入新的评价契约（CUS-06-01 §11.3）。
 */
export function toQualityFinding(
  result: ValidationResult,
  dimension: QualityDimension = "accessibility",
): QualityFinding {
  return {
    id: result.id,
    dimension,
    category: result.category,
    severity: SEVERITY_BY_STATUS[result.status],
    status: result.status === "PASS" ? "confirmed" : "suspected",
    title: result.message,
    description: result.message,
    evidence: result.metrics
      ? [
          {
            id: `${result.id}:metrics`,
            type: "measurement",
            summary: "由 Validation 度量的对比度 / ΔE / ΔL 证据",
            data: result.metrics as unknown as Record<string, number | string | boolean | null>,
          },
        ]
      : [],
    affectedElements: result.colorIds ?? [],
    ...(result.requiredConstraint
      ? {
          recommendation: {
            id: `${result.id}:fix`,
            title: "满足必需约束",
            description: result.candidateResolution ?? result.requiredConstraint,
            findingIds: [result.id],
          },
        }
      : {}),
  };
}
