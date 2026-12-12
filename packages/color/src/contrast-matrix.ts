/**
 * 对比度矩阵与亮度补偿（Phase 3A 下沉，源 `apps/designer/src/views/contrast-matrix/ContrastMatrixView.tsx`）。
 *
 * 页面内联了三段可复用算法：WCAG 分档阈值、APCA Lc 近似、以及「二分查找达标前景亮度」。
 * MCP 的 `cus_contrast_matrix` 需要同一口径，若各写一份必然与页面显示的分档/建议漂移
 * （与已修复的策略 2 恒零问题同类），故集中为单一实现，页面改为消费本模块。
 */
import { contrastRatio } from "./metrics";
import { createOklchColor } from "./okgamut";
import type { OKLCH } from "@cus/core";

/** WCAG 分档（页面原口径：7 / 4.5 / 3）。 */
export type ContrastStatus = "aaa" | "aa" | "large" | "fail";

/** 枚举单一来源：MCP schema 与页面共用。 */
export const CONTRAST_STATUSES = ["aaa", "aa", "large", "fail"] as const satisfies readonly ContrastStatus[];

/** 比值 → 分档。 */
export function contrastStatus(ratio: number): ContrastStatus {
  if (ratio >= 7) return "aaa";
  if (ratio >= 4.5) return "aa";
  if (ratio >= 3) return "large";
  return "fail";
}

/**
 * APCA Lc 近似（基于 OKLCH L 差值）。
 *
 * 与页面原实现逐字等价：`sign × (|ΔL|^0.65 × 105)`，钳制到 ±108。
 * 这是工程近似而非 APCA 1.0 的完整 sRGB 分解，输出须按近似值引用。
 */
export const APCA_LC_LIMIT = 108;
export const APCA_LC_EXPONENT = 0.65;
export const APCA_LC_SCALE = 105;

export function approxApcaLc(fgL: number, bgL: number): number {
  const delta = fgL - bgL;
  const polarity = delta >= 0 ? 1 : -1;
  const lc = Math.round(polarity * (Math.pow(Math.abs(delta), APCA_LC_EXPONENT) * APCA_LC_SCALE));
  return Math.max(-APCA_LC_LIMIT, Math.min(APCA_LC_LIMIT, lc));
}

/** WCAG AA 正文阈值（页面补偿按钮使用的目标比值）。 */
export const WCAG_AA_RATIO = 4.5;

/** 补偿二分的亮度搜索区间与步数（页面原值）。 */
export const COMPENSATION_MIN_L = 0.1;
export const COMPENSATION_MAX_L = 0.95;
export const COMPENSATION_ITERATIONS = 20;

export interface ForegroundCompensationInput {
  /** 前景设计值（仅 L 被调整，c/h 保持不变）。 */
  fg: OKLCH;
  /** 背景的渲染后 hex（已按 effectiveSpace 解析）。 */
  bgHex: string;
  /** 背景 OKLCH L，用于判定浅/深背景（<0.5 视为深底 → 提高前景亮度）。 */
  bgL: number;
  /** 目标对比度，默认 WCAG AA 4.5:1。 */
  targetRatio?: number;
  /** 亮度下界。 */
  minL?: number;
  /** 亮度上界。 */
  maxL?: number;
  /** 二分批次数。 */
  iterations?: number;
}

export interface ForegroundCompensation {
  /** 达标的前景亮度；全程无解时保持入参 `fg.l`。 */
  optimalL: number;
  /** 采纳 `optimalL` 后的实际对比度。 */
  ratio: number;
  /** 是否达到 `targetRatio`。 */
  achieved: boolean;
  /** 实际执行的二分迭代次数（异常提前中断时小于请求值）。 */
  iterations: number;
}

/**
 * 二分查找满足目标对比度的前景亮度（页面「应用感知亮度补偿」的算法内核）。
 *
 * 与页面等价：无解时 `optimalL` 回退为原始 L；`contrastRatio` 抛错即中断并返回当前结果。
 */
export function compensateForegroundL(
  input: ForegroundCompensationInput,
): ForegroundCompensation {
  const targetRatio = input.targetRatio ?? WCAG_AA_RATIO;
  const isDarkBg = input.bgL < 0.5;
  let minL = input.minL ?? COMPENSATION_MIN_L;
  let maxL = input.maxL ?? COMPENSATION_MAX_L;
  let optimalL = input.fg.l;
  let iterations = 0;

  const total = input.iterations ?? COMPENSATION_ITERATIONS;
  for (let i = 0; i < total; i++) {
    iterations = i + 1;
    const testL = (minL + maxL) / 2;
    const testHex = createOklchColor({ ...input.fg, l: testL }, 1).hex;
    let ratio: number;
    try {
      ratio = contrastRatio(testHex, input.bgHex);
    } catch {
      break;
    }
    if (ratio >= targetRatio) {
      optimalL = testL;
      // 继续向边界收敛：深底求更暗的达标值，浅底求更亮的达标值。
      if (isDarkBg) maxL = testL;
      else minL = testL;
    } else if (isDarkBg) {
      minL = testL;
    } else {
      maxL = testL;
    }
  }

  let ratio = 1;
  try {
    ratio = contrastRatio(createOklchColor({ ...input.fg, l: optimalL }, 1).hex, input.bgHex);
  } catch {
    ratio = 1;
  }
  return { optimalL, ratio, achieved: ratio >= targetRatio, iterations };
}
