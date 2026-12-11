// CUS-02-01 色调领域模型（Domain · 纯数据 + 不变量，不含分析算法）。
// 依据 CUS-00-04 §2.3：Tonal Structure（对象）≠ Tonal Analysis（过程）≠ Tonal Structure Engine（执行者）。
// 本文件只定义「层次结构对象」及其值对象词汇；跨度/分布/比例的**计算**在 Phase 3 引擎中完成。
// @experimental CUS-08-01 §7.4
import type { OklchColor } from "@cus/core";

/** 单个色调层次成员（一个明度层级上的颜色）。 */
export interface TonalMember {
  /** 结构内唯一 id。 */
  readonly id: string;
  /** 可选层级标识（如 500）。 */
  readonly step?: number;
  /** 可选角色（primary/neutral/…）。 */
  readonly role?: string;
  /** 感知表示。 */
  readonly oklch: OklchColor;
}

/** 层次跨度（Range，CUS-02-02）：明度极值与跨度，值对象。 */
export interface TonalRange {
  readonly minLightness: number;
  readonly maxLightness: number;
  readonly span: number;
}

/** 层次分布（Distribution，CUS-02-03）：明度分区成员数，值对象。 */
export interface TonalDistribution {
  /** 升序分桶边界（0~1）。 */
  readonly buckets: readonly number[];
  /** 每桶计数，长度 = buckets.length - 1。 */
  readonly counts: readonly number[];
}

/** 层次面积比例（Proportion，CUS-02-04），值对象。 */
export interface TonalProportion {
  /** 成员/层标识 → 面积权重。 */
  readonly ratios: Readonly<Record<string, number>>;
}

/** 色调层次结构对象：有序成员集合 + 元信息。 */
export interface TonalStructure {
  readonly id: string;
  readonly mode?: "light" | "dark";
  readonly members: readonly TonalMember[];
}

/** 成员合法性：id 非空、明度 [0,1]、彩度 >=0。 */
export function isValidTonalMember(m: TonalMember): boolean {
  return (
    m.id.length > 0 &&
    Number.isFinite(m.oklch.l) &&
    m.oklch.l >= 0 &&
    m.oklch.l <= 1 &&
    Number.isFinite(m.oklch.c) &&
    m.oklch.c >= 0
  );
}

/** id 是否全局唯一。 */
export function hasUniqueMemberIds(members: readonly TonalMember[]): boolean {
  const seen = new Set<string>();
  for (const m of members) {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
  }
  return true;
}

/**
 * 构造色调层次结构（构造期不变量：成员非空、id 唯一、成员合法）。
 * 不排序、不计算分析量——这些属于 Phase 3 引擎。违反不变量抛错。
 */
export function createTonalStructure(input: {
  id: string;
  mode?: "light" | "dark";
  members: readonly TonalMember[];
}): TonalStructure {
  if (input.members.length === 0) {
    throw new Error("TonalStructure 至少需要一个成员");
  }
  if (!hasUniqueMemberIds(input.members)) {
    throw new Error("TonalStructure 成员 id 必须唯一");
  }
  for (const m of input.members) {
    if (!isValidTonalMember(m)) throw new Error(`非法 TonalMember: ${m.id}`);
  }
  return { id: input.id, mode: input.mode, members: Object.freeze([...input.members]) };
}
