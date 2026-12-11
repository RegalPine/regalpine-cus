// CUS-04-04 §17.3：感知优化引擎（与「生成」「分析」「评价」职责分离）。
// 显式目标 + 权重，禁止把多维目标压缩成不可解释的单一评分：结果保留逐目标 breakdown。
// 结果可解释（Phase 3.4）：携带 context / strategy / provenance / warnings。
// @experimental CUS-08-01 §7.4

export type ObjectiveDirection = "maximize" | "minimize" | "target";

export interface OptimizationObjective {
  id: string;
  /** 目标所依据的指标键（对应 Candidate.metrics 的字段）。 */
  metric: string;
  direction: ObjectiveDirection;
  /** 权重（非负）；仅用于排序，不掩盖逐目标得分。 */
  weight: number;
  /** direction="target" 时的期望值。 */
  target?: number;
}

export interface OptimizationCandidate {
  id: string;
  metrics: Record<string, number>;
  data?: unknown;
}

/** 硬约束：不可违反（如对比度 <4.5 直接淘汰）。 */
export interface HardConstraint {
  id: string;
  description: string;
  predicate: (candidate: OptimizationCandidate) => boolean;
}

export interface OptimizationContext {
  strategy: string;
  algorithmVersion: string;
  seed?: number;
  [key: string]: unknown;
}

export interface RankedCandidate {
  candidate: OptimizationCandidate;
  /** 加权聚合分（仅用于排序）。 */
  score: number;
  /** 逐目标归一得分（可解释，禁止只暴露聚合分）。 */
  breakdown: Record<string, number>;
  failedConstraints: string[];
}

export interface OptimizationProvenance {
  algorithm: "weighted-dominant-selection";
  algorithmVersion: string;
  candidateCount: number;
  seed?: number;
  inputs: { objectives: string[]; constraints: string[] };
}

export interface OptimizationResult {
  selected: OptimizationCandidate | null;
  ranked: RankedCandidate[];
  feasible: boolean;
  context: OptimizationContext;
  provenance: OptimizationProvenance;
  warnings: string[];
}

/** 归一单目标得分到 [0,1]（越大越优）。 */
function normalizeObjective(
  objective: OptimizationObjective,
  value: number,
  min: number,
  max: number,
): number {
  const span = max - min;
  if (objective.direction === "maximize")
    return span === 0 ? 1 : (value - min) / span;
  if (objective.direction === "minimize")
    return span === 0 ? 1 : (max - value) / span;
  // target：偏离期望越远得分越低，用候选值域做尺度归一。
  const t = objective.target ?? value;
  const denom = Math.max(span, Math.abs(max - t), Math.abs(t - min), 1e-9);
  return 1 - Math.abs(value - t) / denom;
}

/**
 * 确定性加权多目标选择：
 * 1) 依硬约束划分可行/不可行；
 * 2) 对可行集合逐目标 min-max 归一后加权求和排序；
 * 3) 平票按 candidate.id 字典序稳定打破（保证可复现）。
 * 无可行解时返回 feasible=false 且保留 warnings，selected=null（不假装合格）。
 */
export function optimizeCandidates(
  candidates: OptimizationCandidate[],
  objectives: OptimizationObjective[],
  constraints: HardConstraint[],
  context: OptimizationContext,
): OptimizationResult {
  const warnings: string[] = [];
  if (candidates.length === 0) warnings.push("empty-candidate-set");
  if (objectives.length === 0) warnings.push("no-objectives");
  // 目标权重和归一校验（不静默修正，只告警）。
  const weightSum = objectives.reduce((a, o) => a + o.weight, 0);
  if (objectives.length && Math.abs(weightSum - 1) > 1e-6)
    warnings.push(`weights-not-normalized(sum=${weightSum.toFixed(4)})`);

  const passes = (c: OptimizationCandidate) =>
    constraints.filter((k) => !k.predicate(c)).map((k) => k.id);

  const feasible = candidates.filter((c) => passes(c).length === 0);
  const infeasibleCount = candidates.length - feasible.length;
  if (infeasibleCount > 0)
    warnings.push(`infeasible-dropped(${infeasibleCount})`);

  // 逐目标值域（仅基于可行集合）。
  const ranges = new Map<string, { min: number; max: number }>();
  for (const o of objectives) {
    const vals = feasible.map((c) => c.metrics[o.metric] ?? 0);
    ranges.set(o.metric, {
      min: vals.length ? Math.min(...vals) : 0,
      max: vals.length ? Math.max(...vals) : 0,
    });
  }

  const ranked: RankedCandidate[] = (feasible.length ? feasible : candidates)
    .map((candidate) => {
      const breakdown: Record<string, number> = {};
      let score = 0;
      for (const o of objectives) {
        const r = ranges.get(o.metric)!;
        const s = normalizeObjective(o, candidate.metrics[o.metric] ?? 0, r.min, r.max);
        breakdown[o.id] = Math.round(s * 10000) / 10000;
        score += o.weight * s;
      }
      return {
        candidate,
        score: Math.round(score * 10000) / 10000,
        breakdown,
        failedConstraints: passes(candidate),
      };
    })
    .sort((a, b) => b.score - a.score || a.candidate.id.localeCompare(b.candidate.id));

  const selected = feasible.length ? ranked[0]?.candidate ?? null : null;
  return {
    selected,
    ranked,
    feasible: feasible.length > 0,
    context,
    provenance: {
      algorithm: "weighted-dominant-selection",
      algorithmVersion: context.algorithmVersion,
      candidateCount: candidates.length,
      seed: context.seed,
      inputs: {
        objectives: objectives.map((o) => o.id),
        constraints: constraints.map((c) => c.id),
      },
    },
    warnings,
  };
}
