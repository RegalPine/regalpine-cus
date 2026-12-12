/**
 * 色域边界与色差工具。
 *
 * sRGB / Display P3 使用 @cus/color 的 maxChroma（基于真实 in-gamut 判定二分搜索）；
 * Rec.2020 无对应渲染空间，保持解析近似并在调用处标注。
 */
import {
  maxChroma,
  oklchToOklab,
  oklabToXyz,
  xyzToLab,
  deltaE2000,
  colorOutput,
  oklchToRgb,
  rgbToOklch,
} from "@cus/color";
import type { OKLCH, RGBSpace, V2Color } from "@cus/core";

export type GamutKey = "srgb" | "display-p3" | "rec2020";

/** Rec.2020 近似边界：仓库无 Rec.2020 渲染空间，仅用于示意性对比。 */
function approxRec2020MaxC(l: number, h: number): number {
  const maxLimit = 0.42;
  const lFactor = Math.max(0, 1 - Math.pow((l - 0.5) * 2.2, 2));
  const hFactor = 1 + 0.15 * Math.sin(((h - 120) * Math.PI) / 180);
  return maxLimit * lFactor * hFactor;
}

const CACHE_LIMIT = 20000;
const maxChromaCache = new Map<string, number>();

/** 真实最大色度（带缓存，滑杆连续拖动时避免重复二分搜索）。 */
export function realMaxChroma(l: number, h: number | null, space: RGBSpace): number {
  const key = `${space}|${l.toFixed(3)}|${h === null ? "n" : h.toFixed(1)}`;
  const cached = maxChromaCache.get(key);
  if (cached !== undefined) return cached;
  let value = 0;
  try {
    value = maxChroma(l, h, space);
  } catch {
    value = 0;
  }
  if (maxChromaCache.size >= CACHE_LIMIT) maxChromaCache.clear();
  maxChromaCache.set(key, value);
  return value;
}

/**
 * 固定色相 h 下，明度 L 对应的最大色度 C。
 * sRGB / Display P3 为真实计算；Rec.2020 为近似。
 */
export function gamutMaxC(l: number, h: number, gamut: GamutKey): number {
  if (gamut === "rec2020") return approxRec2020MaxC(l, h);
  return realMaxChroma(l, h, gamut);
}

/** 设计坐标是否落在目标色域内（基于真实 maxChroma）。 */
export function isOklchInGamut(oklch: OKLCH, space: RGBSpace): boolean {
  if (oklch.c <= 1e-6) return true;
  return oklch.c <= realMaxChroma(oklch.l, oklch.h, space) + 1e-4;
}

/** V2Color 在目标色域内是否可渲染（使用包内 colorOutput 的 inGamut）。 */
export function isColorInGamut(color: V2Color, space: RGBSpace): boolean {
  try {
    return colorOutput(color, space).inGamut;
  } catch {
    return true;
  }
}

/** OKLCH → CIELAB（D65）。 */
function oklchToLab(oklch: OKLCH) {
  return xyzToLab(oklabToXyz(oklchToOklab(oklch)));
}

/** 两个 OKLCH 颜色之间的 CIEDE2000 色差。 */
export function deltaE2000Oklch(a: OKLCH, b: OKLCH): number {
  try {
    return deltaE2000(oklchToLab(a), oklchToLab(b));
  } catch {
    return 0;
  }
}

/** 色域映射策略：0 射线减彩度 / 1 感知压缩 / 2 朴素裁剪。 */
export type MappingStrategy = 0 | 1 | 2;

/**
 * 按策略把设计坐标映射到目标色域。
 * - 0 射线（Ray-trace）：保持 L 与 h，二分求最大可用彩度（mapOklchToGamut 语义）。
 * - 1 感知压缩（Perceptual）：按 sRGB/P3 边界比例整体压缩彩度，保留相对关系。
 * - 2 朴素裁剪（Naive Clamp）：坐标不变，由渲染层直接裁剪 RGB 通道。
 */
export function applyMappingStrategy(
  design: OKLCH,
  strategy: MappingStrategy,
  space: RGBSpace = "srgb",
): OKLCH {
  if (strategy === 2) return design;
  const maxTarget = realMaxChroma(design.l, design.h, space);
  if (design.c <= maxTarget) return design;
  if (strategy === 1) {
    const maxP3 = realMaxChroma(design.l, design.h, "display-p3");
    const ratio = maxP3 > 1e-6 ? Math.min(1, maxTarget / maxP3) : 0;
    return { ...design, c: Math.min(design.c * ratio, maxTarget) };
  }
  return { ...design, c: maxTarget };
}

/**
 * 渲染层实际呈现的 OKLCH 坐标。
 * 策略 2（朴素裁剪）保持设计坐标不变，改由 RGB 通道裁剪出界，
 * 因此其真实色差必须按裁剪后的颜色回算，否则恒为 0。
 */
export function renderedOklch(design: OKLCH, strategy: MappingStrategy, space: RGBSpace = "srgb"): OKLCH {
  if (strategy !== 2) return applyMappingStrategy(design, strategy, space);
  try {
    const rgb = oklchToRgb(design, space);
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    return rgbToOklch({ ...rgb, r: clamp01(rgb.r), g: clamp01(rgb.g), b: clamp01(rgb.b) }, space);
  } catch {
    return design;
  }
}

/** 设计坐标与实际渲染颜色之间的 CIEDE2000。 */
export function strategyDeltaE(design: OKLCH, strategy: MappingStrategy, space: RGBSpace = "srgb"): number {
  return deltaE2000Oklch(design, renderedOklch(design, strategy, space));
}