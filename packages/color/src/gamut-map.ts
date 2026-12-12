/**
 * 色域边界与色域映射策略（Phase 3A 下沉，源 `apps/designer/src/lib/gamut-utils.ts`）。
 *
 * sRGB / Display P3 使用本包 `maxChroma`（基于真实 in-gamut 判定二分搜索）；
 * Rec.2020 无对应渲染空间，保持解析近似并在调用处标注。
 *
 * 下沉时的唯一受控改造（记入 ADR-003）：模块级缓存改为可注入 / 可清空。
 * 原实现的 `maxChromaCache` 是跨调用全局可变态，会让「同入参逐字相等」的等价断言
 * 依赖缓存冷启动状态；现在默认仍走同一份进程内缓存（页面行为与耗时不变），
 * 但 MCP 侧可按主题代次传入独立缓存或显式清空。
 */
import { colorOutput, maxChroma } from "./okgamut";
import { oklabToXyz, oklchToOklab, oklchToRgb, rgbToOklch } from "./oklab";
import { xyzToLab } from "./lab";
import { deltaE2000 } from "./metrics";
import type { OKLCH, RGBSpace, V2Color } from "@cus/core";

/** 可比较的色域键（Rec.2020 为近似示意）。 */
export type GamutKey = "srgb" | "display-p3" | "rec2020";

/** 枚举单一来源：MCP schema 与页面选择器共用（避开重写字面量）。 */
export const GAMUT_KEYS = [
  "srgb",
  "display-p3",
  "rec2020",
] as const satisfies readonly GamutKey[];

/** Rec.2020 近似边界：仓库无 Rec.2020 渲染空间，仅用于示意性对比。 */
function approxRec2020MaxC(l: number, h: number): number {
  const maxLimit = 0.42;
  const lFactor = Math.max(0, 1 - Math.pow((l - 0.5) * 2.2, 2));
  const hFactor = 1 + 0.15 * Math.sin(((h - 120) * Math.PI) / 180);
  return maxLimit * lFactor * hFactor;
}

/** 默认缓存条目上限（超出即整体清空，与原实现一致）。 */
export const MAX_CHROMA_CACHE_LIMIT = 20000;

/** 最大色度缓存的可替换接口（键必须含 space / L / H 指纹）。 */
export interface MaxChromaCache {
  get(key: string): number | undefined;
  set(key: string, value: number): void;
  clear(): void;
}

/** 构造一个带容量上限的缓存。 */
export function createMaxChromaCache(limit: number = MAX_CHROMA_CACHE_LIMIT): MaxChromaCache {
  const store = new Map<string, number>();
  return {
    get: (key) => store.get(key),
    set: (key, value) => {
      if (store.size >= limit) store.clear();
      store.set(key, value);
    },
    clear: () => store.clear(),
  };
}

/** 进程内默认缓存：页面沿用，行为与下沉前逐字一致。 */
export const defaultMaxChromaCache: MaxChromaCache = createMaxChromaCache();

/** 清空默认缓存（确定性测试与主题代次切换用）。 */
export function clearMaxChromaCache(): void {
  defaultMaxChromaCache.clear();
}

/** 缓存键：三要素缺一即会串味。 */
function maxChromaKey(l: number, h: number | null, space: RGBSpace): string {
  return `${space}|${l.toFixed(3)}|${h === null ? "n" : h.toFixed(1)}`;
}

/** 真实最大色度（带缓存，滑杆连续拖动时避免重复二分搜索）。 */
export function realMaxChroma(
  l: number,
  h: number | null,
  space: RGBSpace,
  cache: MaxChromaCache = defaultMaxChromaCache,
): number {
  const key = maxChromaKey(l, h, space);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  let value = 0;
  try {
    value = maxChroma(l, h, space);
  } catch {
    value = 0;
  }
  cache.set(key, value);
  return value;
}

/**
 * 固定色相 h 下，明度 L 对应的最大色度 C。
 * sRGB / Display P3 为真实计算；Rec.2020 为近似。
 */
export function gamutMaxC(l: number, h: number, gamut: GamutKey, cache?: MaxChromaCache): number {
  if (gamut === "rec2020") return approxRec2020MaxC(l, h);
  return realMaxChroma(l, h, gamut, cache);
}

/** 设计坐标是否落在目标色域内（基于真实 maxChroma）。 */
export function isOklchInGamut(oklch: OKLCH, space: RGBSpace, cache?: MaxChromaCache): boolean {
  if (oklch.c <= 1e-6) return true;
  return oklch.c <= realMaxChroma(oklch.l, oklch.h, space, cache) + 1e-4;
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

/** 映射策略全集（供边界层 schema 直接 import，不在消费侧重写字面量）。 */
export const MAPPING_STRATEGIES = [0, 1, 2] as const satisfies readonly MappingStrategy[];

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
  cache?: MaxChromaCache,
): OKLCH {
  if (strategy === 2) return design;
  const maxTarget = realMaxChroma(design.l, design.h, space, cache);
  if (design.c <= maxTarget) return design;
  if (strategy === 1) {
    const maxP3 = realMaxChroma(design.l, design.h, "display-p3", cache);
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
export function renderedOklch(
  design: OKLCH,
  strategy: MappingStrategy,
  space: RGBSpace = "srgb",
  cache?: MaxChromaCache,
): OKLCH {
  if (strategy !== 2) return applyMappingStrategy(design, strategy, space, cache);
  try {
    const rgb = oklchToRgb(design, space);
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    return rgbToOklch({ ...rgb, r: clamp01(rgb.r), g: clamp01(rgb.g), b: clamp01(rgb.b) }, space);
  } catch {
    return design;
  }
}

/** 设计坐标与实际渲染颜色之间的 CIEDE2000。 */
export function strategyDeltaE(
  design: OKLCH,
  strategy: MappingStrategy,
  space: RGBSpace = "srgb",
  cache?: MaxChromaCache,
): number {
  return deltaE2000Oklch(design, renderedOklch(design, strategy, space, cache));
}

/**
 * 色域覆盖统计（Phase 3A 下沉，源 `ExportCenterView` 内联 `gamutStats`）。
 *
 * 口径与页面完全一致：逐 Token 用真实 `maxChroma` 判定是否落在 sRGB / Display P3 内，
 * 覆盖率取 `Math.round((in / total) * 100)`；空集合返回全零而非 NaN。
 */
export interface GamutCoverageStats {
  total: number;
  inSrgb: number;
  inP3: number;
  srgbCoverage: number;
  p3Coverage: number;
  outOfSrgb: number;
}

export function measureGamutCoverage(colors: readonly V2Color[]): GamutCoverageStats {
  const total = colors.length;
  if (total === 0) {
    return { total: 0, inSrgb: 0, inP3: 0, srgbCoverage: 0, p3Coverage: 0, outOfSrgb: 0 };
  }
  let inSrgb = 0;
  let inP3 = 0;
  for (const color of colors) {
    if (isColorInGamut(color, "srgb")) inSrgb++;
    if (isColorInGamut(color, "display-p3")) inP3++;
  }
  return {
    total,
    inSrgb,
    inP3,
    srgbCoverage: Math.round((inSrgb / total) * 100),
    p3Coverage: Math.round((inP3 / total) * 100),
    outOfSrgb: total - inSrgb,
  };
}

/** 2D 边界切片的默认 hue 采样步长（页面 `GamutVolumeView` 原值 5°）。 */
export const BOUNDARY_HUE_STEP = 5;

export interface GamutBoundarySample {
  /** 色相（度）。 */
  hue: number;
  /** 该 L/h 下的最大色度。 */
  maxC: number;
}

/**
 * 逐固定步长采样色域边界（源 `GamutVolumeView` 的 2D Boundary Cut 取点循环）。
 *
 * 闭区间 `[0, 360]`——页面拼接 SVG 时同样取到 360，以保证折线回到起点右侧。
 */
export function sampleGamutBoundary(
  l: number,
  gamut: GamutKey,
  options: { hueStep?: number; cache?: MaxChromaCache } = {},
): GamutBoundarySample[] {
  const step = options.hueStep ?? BOUNDARY_HUE_STEP;
  const pts: GamutBoundarySample[] = [];
  for (let h = 0; h <= 360; h += step) {
    pts.push({ hue: h, maxC: gamutMaxC(l, h, gamut, options.cache) });
  }
  return pts;
}
