// CUS-06-01 §6/§9/§15.2–§15.3：质量指标定义、Metric Registry 与 Quality Profile。
//
// 本文件只声明「如何度量与如何加权」，不做流程编排（编排在 evaluate.ts）。
// 指标一律区分原始值与标准化值（CUS-ADR-142），并携带适用性判定（§6.5 指标可比性）：
// 不可测量的指标返回 null，引擎据此降低置信度而不是记成缺陷（§10.4）。
// @experimental CUS-08-01 §7.4
import type { ThemeMode, V2Color, ValidationResult } from "@cus/core";
import type { RelationshipGraph, StyleProfile } from "@cus/palette";
import type { TonalAnalysisResult } from "@cus/palette";
import type {
  EvaluationTargetType,
  QualityDimension,
  QualityStatus,
} from "./evaluation";

/** 指标版本：修改公式或阈值时必须递增（CUS-ADR-147/151）。 */
export const QUALITY_METRIC_VERSION = "1.0.0";
/** 评价算法版本（与 validation 引擎绑定）。 */
export const QUALITY_ALGORITHM_VERSION = "2.5.0";

export type MetricDirection =
  | "higher-is-better"
  | "lower-is-better"
  | "target-range"
  | "categorical";

/** 一次评价的可度量快照（由 evaluate.ts 预计算，指标只读取）。 */
export interface ThemeSnapshot {
  modes: ThemeMode[];
  requestedModes: ThemeMode[];
  primitivesByMode: Partial<Record<ThemeMode, Record<string, V2Color>>>;
  contrast: Record<
    ThemeMode,
    {
      text: { total: number; pass: number; minRatio: number | null };
      nonText: { total: number; pass: number; minRatio: number | null };
      results: ValidationResult[];
    }
  >;
  tonal: {
    primary: TonalAnalysisResult | null;
    neutral: TonalAnalysisResult | null;
    discontinuities: number;
  };
  semantic: {
    minDeltaE: number | null;
    /** 品牌色与最近的功能色距离（CUS-03-03 语义误用风险）。 */
    feedbackVsBrandMinDeltaE: number | null;
    collisions: number;
    total: number;
    rolesPresent: number;
    rolesExpected: number;
  };
  brand: {
    hue: number | null;
    driftMax: number | null;
    deltaEToPrimary500: number | null;
    reproductionDeltaE: number | null;
  };
  hierarchy: {
    surfaceOrderOk: boolean | null;
    textDeltaL: number | null;
    emphasisContrast: number | null;
  };
  states: { present: number; total: number };
  gamut: {
    srgbRate: number | null;
    displayP3Rate: number | null;
    /** 典型色域压缩幅度（p90，抗离群）。 */
    chromaReductionP90: number | null;
    /** 最坏单色压缩幅度，用于识别个别被色域抹平的颜色。 */
    maxChromaReduction: number | null;
  };
  expressiveHues: number[];
  relationships: RelationshipGraph | null;
  style: StyleProfile | null;
  linkResolvesToPrimary: boolean | null;
}

/** 指标定义（CUS-06-01 §6.2）。 */
export interface QualityMetricDefinition {
  id: string;
  dimension: QualityDimension;
  name: string;
  unit?: string;
  direction: MetricDirection;
  /** 归一化区间；target-range 额外给出理想带。 */
  bounds: { min: number; max: number; target?: [number, number] };
  weight: number;
  version: string;
  /** 权重与阈值来源说明（§8.3「必须记录权重来源」）。 */
  rationale: string;
  /** 适用性判定（Phase 2 Metric Applicability）。 */
  applicable: (snapshot: ThemeSnapshot) => boolean;
  /** 原始值；null = 不可测量（不得当作缺陷亦不得当作合格）。 */
  measure: (snapshot: ThemeSnapshot) => number | null;
}

/** 指标权重与阈值来源（统一记录，供 provenance 引用）。 */
export const METRIC_WEIGHT_SOURCE =
  "CUS-06-01 §5/§8 工程初始权重（general-ui profile v1.0.0）";

const always = () => true;
const rate = (bucket: { total: number; pass: number }): number | null =>
  bucket.total > 0 ? bucket.pass / bucket.total : null;

/** 内置指标集（覆盖八个一级维度，全部来自真实主题数据的计算）。 */
export const BUILTIN_QUALITY_METRICS: readonly QualityMetricDefinition[] = [
  // ── QD-07 Accessibility（硬门槛维度）────────────────────────────────────
  {
    id: "acc.text-contrast-rate",
    dimension: "accessibility",
    name: "文本对比度达标率",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.5,
    version: QUALITY_METRIC_VERSION,
    rationale: "WCAG AA 文本对比为阻断级约束，占可访问性维度半数权重。",
    applicable: (s) => s.modes.some((m) => s.contrast[m].text.total > 0),
    measure: (s) => {
      const buckets = s.modes.map((m) => s.contrast[m].text);
      const total = buckets.reduce((a, b) => a + b.total, 0);
      return total ? buckets.reduce((a, b) => a + b.pass, 0) / total : null;
    },
  },
  {
    id: "acc.min-contrast",
    dimension: "accessibility",
    name: "最差文本对比度",
    unit: ":1",
    direction: "higher-is-better",
    bounds: { min: 1, max: 7 },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale: "短板决定实际可读性，7:1 为 AAA 上界，超出不再加分。",
    applicable: (s) =>
      s.modes.some((m) => s.contrast[m].text.minRatio !== null),
    measure: (s) => {
      const values = s.modes
        .map((m) => s.contrast[m].text.minRatio)
        .filter((v): v is number => v !== null);
      return values.length ? Math.min(...values) : null;
    },
  },
  {
    id: "acc.non-text-contrast-rate",
    dimension: "accessibility",
    name: "非文本元素对比达标率",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.2,
    version: QUALITY_METRIC_VERSION,
    rationale: "1.4.11 非文本对比（3:1）影响边界与图标可辨，权重低于正文。",
    applicable: (s) => s.modes.some((m) => s.contrast[m].nonText.total > 0),
    measure: (s) => {
      const total = s.modes.reduce((a, m) => a + s.contrast[m].nonText.total, 0);
      return total
        ? s.modes.reduce((a, m) => a + s.contrast[m].nonText.pass, 0) / total
        : null;
    },
  },

  // ── QD-01 Color Integrity ───────────────────────────────────────────────
  {
    id: "integrity.srgb-rate",
    dimension: "color-integrity",
    name: "sRGB 可表示率",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.35,
    version: QUALITY_METRIC_VERSION,
    rationale: "设计色落在 sRGB 内意味着跨设备一致呈现（CUS-01-04）。",
    applicable: (s) => s.gamut.srgbRate !== null,
    measure: (s) => s.gamut.srgbRate,
  },
  {
    id: "integrity.display-p3-rate",
    dimension: "color-integrity",
    name: "Display P3 可表示率",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.15,
    version: QUALITY_METRIC_VERSION,
    rationale: "宽色域输出健康度；失败仅影响增强层，故权重低于 sRGB。",
    applicable: (s) => s.gamut.displayP3Rate !== null,
    measure: (s) => s.gamut.displayP3Rate,
  },
  {
    id: "integrity.chroma-reduction-typical",
    dimension: "color-integrity",
    name: "典型色域压缩幅度（P90）",
    unit: "ratio",
    direction: "lower-is-better",
    bounds: { min: 0, max: 0.5 },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale:
      "以 P90 而非最大值衡量整体色度损失，避免个别离群色主导结论；0.5 与 Validation 的 GAMUT WARN 门槛一致（okvalidation §V2.2）。",
    applicable: (s) => s.gamut.chromaReductionP90 !== null,
    measure: (s) => s.gamut.chromaReductionP90,
  },
  {
    id: "integrity.chroma-reduction-worst",
    dimension: "color-integrity",
    name: "最坏单色色域压缩幅度",
    unit: "ratio",
    direction: "lower-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.2,
    version: QUALITY_METRIC_VERSION,
    rationale: "映射后彩度损失接近 100% 意味着该颜色的设计意图已被色域抹平；满量程归一使 Validation 的 0.5 WARN 线对应半分而非零分。",
    applicable: (s) => s.gamut.maxChromaReduction !== null,
    measure: (s) => s.gamut.maxChromaReduction,
  },

  // ── QD-02 Tonal Structure ───────────────────────────────────────────────
  {
    id: "tonal.primary-span",
    dimension: "tonal-structure",
    name: "主色阶明度跨度",
    unit: "OKLCH L",
    direction: "target-range",
    bounds: { min: 0, max: 1, target: [0.75, 1] },
    weight: 0.35,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-02-02：UI 主阶需覆盖从近白到近黑的完整层级，过窄无法承载层级。",
    applicable: (s) => s.tonal.primary !== null,
    measure: (s) => s.tonal.primary?.range.span ?? null,
  },
  {
    id: "tonal.neutral-span",
    dimension: "tonal-structure",
    name: "中性阶明度跨度",
    unit: "OKLCH L",
    direction: "target-range",
    bounds: { min: 0, max: 1, target: [0.85, 1] },
    weight: 0.25,
    version: QUALITY_METRIC_VERSION,
    rationale: "中性家族是背景/文本骨架，跨度要求高于品牌阶。",
    applicable: (s) => s.tonal.neutral !== null,
    measure: (s) => s.tonal.neutral?.range.span ?? null,
  },
  {
    id: "tonal.distribution-balance",
    dimension: "tonal-structure",
    name: "层次分布均衡度",
    unit: "entropy",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.25,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-02-03：以归一化香农熵衡量明度分桶密度，避免层次堆积在两端。",
    applicable: (s) => s.tonal.primary !== null,
    measure: (s) => s.tonal.primary ? distributionEntropy(s.tonal.primary.distribution.counts) : null,
  },
  {
    id: "tonal.discontinuity",
    dimension: "tonal-structure",
    name: "色阶不连续段数",
    unit: "count",
    direction: "lower-is-better",
    bounds: { min: 0, max: 5 },
    weight: 0.15,
    version: QUALITY_METRIC_VERSION,
    rationale: "V2.5 §44–§45：ΔP 显著偏离中位数的段落数，定位跳变而非简单判 invalid。",
    applicable: always,
    measure: (s) => s.tonal.discontinuities,
  },

  // ── QD-03 Color Relationships ───────────────────────────────────────────
  {
    id: "rel.semantic-separation-min",
    dimension: "color-relationships",
    name: "语义家族最小区分度",
    unit: "ΔE00",
    direction: "higher-is-better",
    bounds: { min: 0, max: 30 },
    weight: 0.5,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-03-02：功能色必须可辨；20+ ΔE00 视为充分区分。",
    applicable: (s) => s.semantic.minDeltaE !== null,
    measure: (s) => s.semantic.minDeltaE,
  },
  {
    id: "rel.collision-rate",
    dimension: "color-relationships",
    name: "语义撞色率",
    unit: "ratio",
    direction: "lower-is-better",
    bounds: { min: 0, max: 0.5 },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale: "Validation 语义类别中 WARN/FAIL 占比（SEMANTIC_COLOR_COLLISION）。",
    applicable: (s) => s.semantic.total > 0,
    measure: (s) => (s.semantic.total ? s.semantic.collisions / s.semantic.total : null),
  },
  {
    id: "rel.hue-spread",
    dimension: "color-relationships",
    name: "表达色色相跨度",
    unit: "deg",
    direction: "target-range",
    bounds: { min: 0, max: 360, target: [20, 140] },
    weight: 0.2,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-03-02：过小单调、过大失序；20°–140° 为常见 UI 协调带。",
    applicable: (s) => s.expressiveHues.length >= 2,
    measure: (s) => {
      // 优先取风格画像的色相跨度（由 CUS-07-03 特征法计算，含圆统计）；
      // 画像缺失时回退到关系图中 harmony 边的最大色相距离。
      const fromStyle = s.style?.hueChroma.hueSpread;
      if (fromStyle !== undefined && Number.isFinite(fromStyle)) return fromStyle;
      const harmony = s.relationships?.edges.filter(
        (e) => e.kind === "harmony" && e.value !== undefined,
      );
      return harmony?.length ? Math.max(...harmony.map((e) => e.value!)) : null;
    },
  },

  // ── QD-04 Visual Hierarchy ──────────────────────────────────────────────
  {
    id: "hier.surface-order",
    dimension: "visual-hierarchy",
    name: "背景层级有序性",
    unit: "boolean",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.4,
    version: QUALITY_METRIC_VERSION,
    rationale: "raised > default > sunken 是深度语义的前提（CUS-02-05）。",
    applicable: (s) => s.hierarchy.surfaceOrderOk !== null,
    measure: (s) => (s.hierarchy.surfaceOrderOk === null ? null : s.hierarchy.surfaceOrderOk ? 1 : 0),
  },
  {
    id: "hier.text-delta-l",
    dimension: "visual-hierarchy",
    name: "文本层级明度差",
    unit: "OKLCH ΔL",
    direction: "target-range",
    bounds: { min: 0, max: 0.6, target: [0.06, 0.35] },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale: "主/次文本需可辨层级但不应断裂（CUS-02-05 视觉层级）。",
    applicable: (s) => s.hierarchy.textDeltaL !== null,
    measure: (s) => s.hierarchy.textDeltaL,
  },
  {
    id: "hier.emphasis-contrast",
    dimension: "visual-hierarchy",
    name: "主操作强调度",
    unit: ":1",
    direction: "target-range",
    bounds: { min: 0, max: 14, target: [3.5, 9] },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale: "焦点元素需显著但不过曝；区间外分别意味着层级不足或视觉噪声。",
    applicable: (s) => s.hierarchy.emphasisContrast !== null,
    measure: (s) => s.hierarchy.emphasisContrast,
  },

  // ── QD-05 Semantic Expression ───────────────────────────────────────────
  {
    id: "sem.role-coverage",
    dimension: "semantic-expression",
    name: "语义角色覆盖度",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.4,
    version: QUALITY_METRIC_VERSION,
    rationale: "success/warning/danger/info 四角色齐备才可表达完整反馈语义（CUS-05-03）。",
    applicable: (s) => s.semantic.rolesExpected > 0,
    measure: (s) =>
      s.semantic.rolesExpected
        ? s.semantic.rolesPresent / s.semantic.rolesExpected
        : null,
  },
  {
    id: "sem.feedback-vs-brand",
    dimension: "semantic-expression",
    name: "功能色与品牌色最小距离",
    unit: "ΔE00",
    direction: "higher-is-better",
    bounds: { min: 0, max: 25 },
    weight: 0.35,
    version: QUALITY_METRIC_VERSION,
    rationale: "功能色若与品牌色混淆将破坏语义可读性（CUS-03-03）。",
    applicable: (s) => s.semantic.feedbackVsBrandMinDeltaE !== null,
    measure: (s) => s.semantic.feedbackVsBrandMinDeltaE,
  },
  {
    id: "sem.link-integrity",
    dimension: "semantic-expression",
    name: "链接语义归属正确性",
    unit: "boolean",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.25,
    version: QUALITY_METRIC_VERSION,
    rationale: "text.link 必须归属主色家族，否则链接与品牌表达割裂（CUS-05-03 §链接）。",
    applicable: (s) => s.linkResolvesToPrimary !== null,
    measure: (s) => (s.linkResolvesToPrimary === null ? null : s.linkResolvesToPrimary ? 1 : 0),
  },

  // ── QD-06 Brand Consistency ─────────────────────────────────────────────
  {
    id: "brand.hue-drift",
    dimension: "brand-consistency",
    name: "主色阶色相漂移",
    unit: "deg",
    direction: "lower-is-better",
    bounds: { min: 0, max: 30 },
    weight: 0.4,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-03-03：明度阶梯不应改变品牌色相，>15° 即 perceptible drift。",
    applicable: (s) => s.brand.driftMax !== null,
    measure: (s) => s.brand.driftMax,
  },
  {
    id: "brand.anchor-distance",
    dimension: "brand-consistency",
    name: "品牌锚点与主色距离",
    unit: "ΔE00",
    direction: "lower-is-better",
    bounds: { min: 0, max: 40 },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale:
      "primary.500 允许为满足对比度做明度偏移，故 ΔE00 容差宽于品牌复现；逐值复现由硬约束 cus.brand.reproduction 在 primary.brand 上保证（CUS-05-01 §11 / V2.4 §18）。",
    applicable: (s) => s.brand.deltaEToPrimary500 !== null,
    measure: (s) => s.brand.deltaEToPrimary500,
  },
  {
    id: "brand.reproduction",
    dimension: "brand-consistency",
    name: "品牌色复现误差",
    unit: "ΔE00",
    direction: "lower-is-better",
    bounds: { min: 0, max: 2 },
    weight: 0.3,
    version: QUALITY_METRIC_VERSION,
    rationale: "primary.brand 必须逐字符复现输入色（CUS-05-01 §11 / TCK）。",
    applicable: (s) => s.brand.reproductionDeltaE !== null,
    measure: (s) => s.brand.reproductionDeltaE,
  },

  // ── QD-08 Contextual Fitness ────────────────────────────────────────────
  {
    id: "ctx.mode-coverage",
    dimension: "contextual-fitness",
    name: "主题模式覆盖度",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.4,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-05-04：请求的模式必须全部产出，缺失即上下文不适配。",
    applicable: (s) => s.requestedModes.length > 0,
    measure: (s) =>
      s.requestedModes.length
        ? s.requestedModes.filter((m) => s.modes.includes(m)).length /
          s.requestedModes.length
        : null,
  },
  {
    id: "ctx.state-coverage",
    dimension: "contextual-fitness",
    name: "交互状态覆盖度",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.35,
    version: QUALITY_METRIC_VERSION,
    rationale: "hover/active/disabled/focus/loading/selected 是交互上下文的最小闭包。",
    applicable: (s) => s.states.total > 0,
    measure: (s) => (s.states.total ? s.states.present / s.states.total : null),
  },
  {
    id: "ctx.mode-parity",
    dimension: "contextual-fitness",
    name: "双模式可访问性一致性",
    unit: "ratio",
    direction: "higher-is-better",
    bounds: { min: 0, max: 1 },
    weight: 0.25,
    version: QUALITY_METRIC_VERSION,
    rationale: "CUS-05-04：暗色不得成为可访问性二等公民，取两模式达标率的较小值。",
    applicable: (s) => s.modes.length >= 2,
    measure: (s) => {
      const rates = s.modes
        .map((m) => rate(s.contrast[m].text))
        .filter((v): v is number => v !== null);
      return rates.length >= 2 ? Math.min(...rates) : null;
    },
  },
];

/** 最近秩分位数（抗离群统计用；p 为 0~100 的百分数，空集合返回 null）。 */
export function percentile(values: readonly number[], p: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return sorted[index];
}

/** 明度分桶密度的归一化香农熵（0~1，空集合返回 null）。 */
export function distributionEntropy(counts: readonly number[]): number | null {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total <= 0 || counts.length < 2) return null;
  let h = 0;
  for (const c of counts) {
    if (c <= 0) continue;
    const p = c / total;
    h -= p * Math.log(p);
  }
  return h / Math.log(counts.length);
}

// ─── Metric Registry（CUS-06-01 §15.2）─────────────────────────────────────
const metricRegistry = new Map<string, QualityMetricDefinition>();
for (const metric of BUILTIN_QUALITY_METRICS) metricRegistry.set(metric.id, metric);

export function registerQualityMetric(definition: QualityMetricDefinition): void {
  metricRegistry.set(definition.id, definition);
}
export function getQualityMetric(id: string): QualityMetricDefinition | undefined {
  return metricRegistry.get(id);
}
export function listQualityMetrics(
  dimension?: QualityDimension,
): QualityMetricDefinition[] {
  const all = [...metricRegistry.values()];
  return dimension ? all.filter((m) => m.dimension === dimension) : all;
}
export function clearQualityMetrics(): void {
  metricRegistry.clear();
  for (const metric of BUILTIN_QUALITY_METRICS) metricRegistry.set(metric.id, metric);
}

// ─── Quality Profile（CUS-06-01 §9，必须版本化 CUS-ADR-147）─────────────────
export interface QualityProfile {
  id: string;
  name: string;
  version: string;
  targetTypes: EvaluationTargetType[];
  dimensions: QualityDimension[];
  /** 维度权重，Σ=1（§8.4）。 */
  weights: Record<QualityDimension, number>;
  /** 状态映射带（§11.2 由 profile 配置，非全局固定区间）。 */
  statusBands: {
    excellent: number;
    good: number;
    acceptable: number;
    needsImprovement: number;
  };
  /** 关键维度最低门槛（§8.5 非补偿性）。 */
  minimumDimensionScores?: Partial<Record<QualityDimension, number>>;
  /** 参与聚合的指标白名单；缺省使用该维度全部已注册指标。 */
  metricIds?: string[];
}

const ALL_DIMENSIONS: readonly QualityDimension[] = [
  "color-integrity",
  "tonal-structure",
  "color-relationships",
  "visual-hierarchy",
  "semantic-expression",
  "brand-consistency",
  "accessibility",
  "contextual-fitness",
];

export const GENERAL_UI_PROFILE: QualityProfile = {
  id: "general-ui",
  name: "General UI Quality Profile",
  version: QUALITY_METRIC_VERSION,
  targetTypes: ["theme", "palette", "system"],
  dimensions: [...ALL_DIMENSIONS],
  weights: {
    accessibility: 0.28,
    "tonal-structure": 0.14,
    "color-relationships": 0.12,
    "visual-hierarchy": 0.12,
    "brand-consistency": 0.12,
    "semantic-expression": 0.1,
    "color-integrity": 0.07,
    "contextual-fitness": 0.05,
  },
  statusBands: { excellent: 0.95, good: 0.84, acceptable: 0.75, needsImprovement: 0.6 },
  minimumDimensionScores: { accessibility: 0.6, "color-integrity": 0.4 },
};

export const ACCESSIBILITY_FIRST_PROFILE: QualityProfile = {
  ...GENERAL_UI_PROFILE,
  id: "accessibility-first",
  name: "Accessibility-focused Profile",
  weights: {
    accessibility: 0.5,
    "visual-hierarchy": 0.14,
    "color-relationships": 0.1,
    "tonal-structure": 0.08,
    "brand-consistency": 0.08,
    "semantic-expression": 0.05,
    "color-integrity": 0.05,
    "contextual-fitness": 0,
  },
  statusBands: { excellent: 0.95, good: 0.9, acceptable: 0.82, needsImprovement: 0.7 },
  minimumDimensionScores: { accessibility: 0.8 },
};

export const BRAND_EXPRESSION_PROFILE: QualityProfile = {
  ...GENERAL_UI_PROFILE,
  id: "brand-expression",
  name: "Brand Color Quality Profile",
  targetTypes: ["color", "palette"],
  weights: {
    "brand-consistency": 0.34,
    "color-relationships": 0.2,
    "tonal-structure": 0.18,
    accessibility: 0.14,
    "semantic-expression": 0.08,
    "color-integrity": 0.06,
    "visual-hierarchy": 0,
    "contextual-fitness": 0,
  },
  minimumDimensionScores: { accessibility: 0.5 },
};

export const DARK_THEME_PROFILE: QualityProfile = {
  ...GENERAL_UI_PROFILE,
  id: "dark-theme",
  name: "Dark Theme Quality Profile",
  weights: {
    accessibility: 0.32,
    "visual-hierarchy": 0.16,
    "tonal-structure": 0.14,
    "color-relationships": 0.12,
    "brand-consistency": 0.1,
    "contextual-fitness": 0.08,
    "semantic-expression": 0.05,
    "color-integrity": 0.03,
  },
  minimumDimensionScores: { accessibility: 0.65 },
};

export const BUILTIN_QUALITY_PROFILES: readonly QualityProfile[] = [
  GENERAL_UI_PROFILE,
  ACCESSIBILITY_FIRST_PROFILE,
  BRAND_EXPRESSION_PROFILE,
  DARK_THEME_PROFILE,
];
export const DEFAULT_QUALITY_PROFILE_ID = GENERAL_UI_PROFILE.id;

const profileRegistry = new Map<string, QualityProfile>();
for (const profile of BUILTIN_QUALITY_PROFILES) {
  profileRegistry.set(`${profile.id}@${profile.version}`, profile);
  profileRegistry.set(profile.id, profile);
}

export function registerQualityProfile(profile: QualityProfile): void {
  profileRegistry.set(`${profile.id}@${profile.version}`, profile);
  profileRegistry.set(profile.id, profile);
}

export function getQualityProfile(
  id: string,
  version?: string,
): QualityProfile | undefined {
  return (
    (version ? profileRegistry.get(`${id}@${version}`) : undefined) ??
    profileRegistry.get(id)
  );
}

/** 解析 Profile 引用；未知 id 回退默认档位（不静默失败，由调用方读 limitations）。 */
export function resolveQualityProfile(
  reference: { id: string; version?: string } | string,
): { profile: QualityProfile; fellBack: boolean } {
  const id = typeof reference === "string" ? reference : reference.id;
  const version = typeof reference === "string" ? undefined : reference.version;
  const profile = getQualityProfile(id, version);
  if (profile) return { profile, fellBack: false };
  return { profile: GENERAL_UI_PROFILE, fellBack: true };
}

/** 状态映射（§11.2：区间由 profile 决定）。 */
export function scoreToStatus(
  score: number,
  bands: QualityProfile["statusBands"],
): QualityStatus {
  if (score >= bands.excellent) return "excellent";
  if (score >= bands.good) return "good";
  if (score >= bands.acceptable) return "acceptable";
  if (score >= bands.needsImprovement) return "needs-improvement";
  return "unacceptable";
}

/**
 * 原始值 → 标准化得分（CUS-06-01 §8.2）。
 * 处理上下限相等、超出区间、缺失数据、target-range 分段衰减。
 */
export function normalizeMetric(
  definition: QualityMetricDefinition,
  raw: number,
): number {
  const { min, max, target } = definition.bounds;
  if (definition.direction === "target-range" && target) {
    const [lo, hi] = target;
    if (raw >= lo && raw <= hi) return 1;
    const halfWidth = Math.max((hi - lo) / 2, 1e-9);
    const distance = raw < lo ? lo - raw : raw - hi;
    // 在 3 个半宽的邻域内线性衰减到 0。
    return clamp01(1 - distance / (3 * halfWidth));
  }
  if (max === min) return raw === min ? 1 : 0;
  const linear = (raw - min) / (max - min);
  return clamp01(
    definition.direction === "lower-is-better" ? 1 - linear : linear,
  );
}

export const clamp01 = (v: number): number =>
  Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
