// CUS-02-02/03/04 · Phase 3.1 色调分析引擎（Analysis）。
// 依据 CUS-00-04 §2.3：Tonal Analysis 是「过程」，对 TonalStructure（对象）求
// 跨度（Range）/ 分布（Distribution）/ 比例（Proportion）——纯函数、确定性、无副作用。
// 与「生成 / 优化 / 评价」职责分离（CUS-04-04 §17.3）。
// @experimental CUS-08-01 §7.4
import type { TonalDistribution, TonalProportion, TonalRange, TonalStructure } from "../../tonal/model";

/** 默认明度分桶边界（0~1，五等分六桶）。 */
export const DEFAULT_LIGHTNESS_BUCKETS: readonly number[] = [0, 0.2, 0.4, 0.6, 0.8, 1];

/**
 * CUS-02-02 跨度分析：明度极值与跨度。空成员集合返回零跨度（不抛，供上层判空）。
 */
export function analyzeTonalRange(structure: TonalStructure): TonalRange {
  if (structure.members.length === 0)
    return { minLightness: 0, maxLightness: 0, span: 0 };
  let min = Infinity;
  let max = -Infinity;
  for (const m of structure.members) {
    if (m.oklch.l < min) min = m.oklch.l;
    if (m.oklch.l > max) max = m.oklch.l;
  }
  return { minLightness: min, maxLightness: max, span: max - min };
}

/**
 * CUS-02-03 分布分析：按明度分桶统计成员数。
 * @param buckets 升序边界（至少两个）。成员落在 [b[i], b[i+1]) 计入第 i 桶；
 *                等于最后边界的成员计入最后一桶（闭区间右端）。
 */
export function analyzeTonalDistribution(
  structure: TonalStructure,
  buckets: readonly number[] = DEFAULT_LIGHTNESS_BUCKETS,
): TonalDistribution {
  const edges = [...buckets].sort((a, b) => a - b);
  const counts = new Array(Math.max(0, edges.length - 1)).fill(0) as number[];
  for (const m of structure.members) {
    const l = m.oklch.l;
    // 线性查找桶（成员数小；避免额外依赖）。
    let idx = counts.length - 1;
    for (let i = 0; i < counts.length; i++) {
      if (l < edges[i + 1]) {
        idx = i;
        break;
      }
    }
    if (counts.length) counts[idx] += 1;
  }
  return { buckets: edges, counts };
}

/**
 * CUS-02-04 比例分析：成员面积权重占比（归一到和为 1）。
 * @param weights 成员 id → 原始权重（如使用面积）。缺省时按成员等权。
 * 确定性：相同输入 → 相同 ratios（浮点按 6 位量化）。
 */
export function analyzeTonalProportion(
  structure: TonalStructure,
  weights?: Readonly<Record<string, number>>,
): TonalProportion {
  const ratios: Record<string, number> = {};
  let total = 0;
  for (const m of structure.members) {
    const w = weights?.[m.id];
    const v = w !== undefined && w > 0 ? w : 1;
    ratios[m.id] = v;
    total += v;
  }
  if (total <= 0) total = structure.members.length || 1;
  for (const id of Object.keys(ratios)) {
    ratios[id] = Math.round((ratios[id] / total) * 1e6) / 1e6;
  }
  return { ratios };
}

/** 一次求全三项 + 成员数（分析结果可解释，携带所用分桶配置）。 */
export interface TonalAnalysisResult {
  readonly range: TonalRange;
  readonly distribution: TonalDistribution;
  readonly proportion: TonalProportion;
  readonly memberCount: number;
  readonly buckets: readonly number[];
}

export function analyzeTonalStructure(
  structure: TonalStructure,
  options: { buckets?: readonly number[]; weights?: Readonly<Record<string, number>> } = {},
): TonalAnalysisResult {
  const buckets = options.buckets ?? DEFAULT_LIGHTNESS_BUCKETS;
  return {
    range: analyzeTonalRange(structure),
    distribution: analyzeTonalDistribution(structure, buckets),
    proportion: analyzeTonalProportion(structure, options.weights),
    memberCount: structure.members.length,
    buckets,
  };
}
