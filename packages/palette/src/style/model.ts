// CUS-03-04 设计风格画像领域模型（Domain · 可复现的风格特征表达，不含生成算法）。
// 依据 CUS-00-01 §5.4：色彩倾向 / 层次跨度 / 层次分布 / 面积比例 / 协调策略 / 对比策略 / 中性色策略 / 语义色策略。
// @experimental CUS-08-01 §7.4

/** 明度跨度档位。 */
export type TonalSpanClass = "narrow" | "medium" | "wide";
/** 层次分布形态。 */
export type DistributionShape = "uniform" | "compressed-highlights" | "compressed-shadows" | "bimodal";
/** 协调策略（CUS-03-02）。 */
export type HarmonyStrategy = "analogous" | "complementary" | "triadic" | "split-complementary" | "monochromatic";
/** 中性色策略。 */
export type NeutralStrategy = "pure-gray" | "brand-tinted" | "temperature-matched";
/** 对比强度取向。 */
export type ContrastStrategy = "subtle" | "balanced" | "strong";

/** 层次跨度画像。 */
export interface TonalSpanProfile {
  class: TonalSpanClass;
  /** 期望明度跨度（0~1），class 的量化补充。 */
  targetSpan: number;
}

/** 面积比例画像：各类角色的目标视觉占比（和应≈1）。 */
export interface ProportionProfile {
  surface: number;
  text: number;
  accent: number;
  semantic: number;
}

/** 色彩倾向（色相分布与彩度取向）。 */
export interface HueChromaProfile {
  hueCenter?: number;
  hueSpread?: number;
  chromaBias: "muted" | "vivid" | "neutral";
}

/** 设计风格画像：跨主题模式保持一致性的可复现规则集合。 */
export interface StyleProfile {
  readonly id: string;
  readonly name: string;
  readonly hueChroma: HueChromaProfile;
  readonly tonalSpan: TonalSpanProfile;
  readonly distribution: DistributionShape;
  readonly proportion: ProportionProfile;
  readonly harmony: HarmonyStrategy;
  readonly contrast: ContrastStrategy;
  readonly neutral: NeutralStrategy;
  /** 语义色策略说明（数据化字段可按需扩展）。 */
  readonly semantic: "consistent-hue" | "fixed-hue" | "adaptive";
}

/** 面积比例四元组之和是否≈1（容差 1e-6）。 */
export function isNormalizedProportion(p: ProportionProfile, eps = 1e-6): boolean {
  const sum = p.surface + p.text + p.accent + p.semantic;
  return Math.abs(sum - 1) <= eps;
}

/** 构造风格画像（构造期不变量：比例归一、targetSpan ∈ [0,1]）。 */
export function createStyleProfile(input: StyleProfile): StyleProfile {
  if (!isNormalizedProportion(input.proportion)) {
    throw new Error("StyleProfile.proportion 面积占比之和必须≈1");
  }
  if (input.tonalSpan.targetSpan < 0 || input.tonalSpan.targetSpan > 1) {
    throw new Error("StyleProfile.tonalSpan.targetSpan 必须落在 [0,1]");
  }
  return { ...input };
}
