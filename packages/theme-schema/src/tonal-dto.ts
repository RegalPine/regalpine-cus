// CUS-08-02 §6.4：色调层次数据契约（对应 CUS-02 系列分析目标对象）。
// @experimental CUS-08-01 §7.4
import type { ColorDTO } from "./color-dto";

/** 层次跨度（Range，CUS-02-02）。 */
export interface TonalRangeDTO {
  minLightness: number;
  maxLightness: number;
  /** max - min。 */
  span: number;
}

/** 层次分布（Distribution，CUS-02-03）：明度分区内的成员数量。 */
export interface TonalDistributionDTO {
  /** 分桶边界（升序，0~1）。 */
  buckets: number[];
  /** 每桶计数，长度 = buckets.length - 1。 */
  counts: number[];
}

/** 面积比例（Proportion，CUS-02-04）：各层次占据的视觉面积权重。 */
export interface TonalProportionDTO {
  /** 键为层次标识（如 step 或 band 名）。 */
  ratios: Record<string, number>;
  /** ratios 值之和应≈1（容差内）。 */
  normalized: boolean;
}

/** 单个色调层次成员。 */
export interface TonalMemberDTO {
  id: string;
  role?: string;
  step?: number;
  color: ColorDTO;
}

/** 色调层次画像 DTO：跨度 + 分布 + 比例 + 成员（三者缺一不可，CUS-00-01 §3.2）。 */
export interface TonalProfileDTO {
  members: TonalMemberDTO[];
  range: TonalRangeDTO;
  distribution: TonalDistributionDTO;
  proportion: TonalProportionDTO;
}
