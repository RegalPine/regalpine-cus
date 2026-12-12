// Phase 3B 用例 `gamutBoundary`：固定 L 切面上的色域边界曲线。
//
// 取点循环已下沉到 `@cus/color/gamut-map` 的 `sampleGamutBoundary`（页面
// `GamutVolumeView` 的 2D Boundary Cut 已改为消费同一函数），本层只做护栏与 DTO。
//
// @experimental CUS-08-01 §7.4
import { gamutMaxC, sampleGamutBoundary, BOUNDARY_HUE_STEP } from "@cus/color";
import type { GamutBoundarySample, GamutKey, MaxChromaCache } from "@cus/color";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 边界采样最小步长：低于 1° 无视觉意义且会把响应放大 5 倍。 */
export const MIN_BOUNDARY_HUE_STEP = 1;

export interface GamutBoundaryResult {
  l: number;
  gamut: GamutKey;
  hueStep: number;
  samples: GamutBoundarySample[];
  /** 曲线上的最大色度，便于宿主做归一化而无需二次遍历。 */
  peak: number;
}

/** 逐固定步长采样某张 L 切面的边界。 */
export function gamutBoundary(
  l: number,
  gamut: GamutKey,
  options: { hueStep?: number; cache?: MaxChromaCache } = {},
  runOptions: UseCaseRunOptions = {},
): Result<GamutBoundaryResult, CUSError> {
  return runGuarded(
    "gamut",
    () => {
      const hueStep = options.hueStep ?? BOUNDARY_HUE_STEP;
      if (hueStep < MIN_BOUNDARY_HUE_STEP) {
        throw new RangeError(`hueStep 不得小于 ${MIN_BOUNDARY_HUE_STEP}°`);
      }
      const samples = sampleGamutBoundary(l, gamut, { hueStep, cache: options.cache });
      let peak = 0;
      for (const s of samples) if (s.maxC > peak) peak = s.maxC;
      return { l, gamut, hueStep, samples, peak };
    },
    runOptions,
  );
}

/** 单点查询：给定 L/h/色域的最大可容纳色度（页面 Token 裁切标记同源）。 */
export function boundaryMaxChroma(
  l: number,
  hue: number,
  gamut: GamutKey,
  cache?: MaxChromaCache,
  runOptions: UseCaseRunOptions = {},
): Result<number, CUSError> {
  return runGuarded("gamut", () => gamutMaxC(l, hue, gamut, cache), runOptions);
}

/**
 * 边界折线在 OKLab a-b 平面围成的面积（鞋带公式）。
 *
 * 不是新的色彩算法：只对 `sampleGamutBoundary` 已给出的 `(hue, maxC)` 极坐标点做几何
 * 求和。`sampleGamutBoundary` 取闭区间 `[0, 360]`，首尾点重合即自然闭合，无需补点。
 * 用于 §6.7 `cus_gamut_slice` 的 `area`（L 切面的色域截面大小）。
 */
export function boundaryArea(samples: readonly GamutBoundarySample[]): number {
  if (samples.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i]!;
    const b = samples[i + 1]!;
    const ax = a.maxC * Math.cos((a.hue * Math.PI) / 180);
    const ay = a.maxC * Math.sin((a.hue * Math.PI) / 180);
    const bx = b.maxC * Math.cos((b.hue * Math.PI) / 180);
    const by = b.maxC * Math.sin((b.hue * Math.PI) / 180);
    sum += ax * by - bx * ay;
  }
  return Math.abs(sum) / 2;
}

/** 直接给出某张 L 切面的边界面积（复用 `gamutBoundary` 的护栏与缓存）。 */
export function boundaryAreaAtL(
  l: number,
  gamut: GamutKey,
  options: { hueStep?: number; cache?: MaxChromaCache } = {},
  runOptions: UseCaseRunOptions = {},
): Result<{ l: number; gamut: GamutKey; area: number; peak: number }, CUSError> {
  const boundary = gamutBoundary(l, gamut, options, runOptions);
  if (!boundary.ok) return boundary;
  return runGuarded(
    "gamut",
    () => ({ l, gamut, area: boundaryArea(boundary.value.samples), peak: boundary.value.peak }),
    runOptions,
  );
}
