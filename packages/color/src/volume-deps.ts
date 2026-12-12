/**
 * Volume 采样依赖工厂（Phase 3A 下沉，源 `apps/designer/src/components/ColorSpaceView.tsx` 内联 `volumeSamplerDeps`）。
 *
 * `@cus/core` 的 `sampleColorVolume` / `sampleSlice` 通过 `VolumeSamplerDeps`
 * 反向接收引擎能力（避免 core→color 依赖倒置）。此前该依赖对只内联在 3D 视图里，
 * 导致 `sampleGamut` / `sliceGamut` 用例只能复刻一份算法——违反「无双副本」。
 * 现集中为单一工厂，页面与 MCP 共用同一实现。
 *
 * 语义与页面内联版本逐字等价：三态判定走「廉价 isInGamut + 一次色度探针」，
 * 不调用 `gamutStatus`（后者对域外点做二分搜索，Volume 采样需对数千点调用）。
 */
import type { Oklab, VolumeSamplerDeps } from "@cus/core";
import { evaluateDirtyZone } from "./dirty-zone";
import { isInGamut } from "./gamut";
import { mapOklchToGamut } from "./okgamut";
import { oklabToOklch, oklchToRgb } from "./oklab";

/** 探针步长下限：避免极低色度点在边界处永远判定为 IN_GAMUT。 */
const PROBE_MIN_STEP = 0.005;
/** 探针相对步长：按当前色度成比例放大。 */
const PROBE_RELATIVE_STEP = 0.02;
/** 色度视为 achromatic 的阈值（与 oklabToOklch 的 h=null 判定一致）。 */
const ACHROMATIC_EPSILON = 1e-7;
/** displayOf 抛错时的中性回退色（页面原值）。 */
const FALLBACK_RGB = { r: 0.5, g: 0.5, b: 0.5 } as const;

/**
 * UX-02 §11：Volume 点的 Gamut 三态判定（廉价路径）。
 *
 * 黑/白/ achromatic 轴上恒在域内 → 直接 IN_GAMUT；
 * 域内点再向前探一步以区分 NEAR_BOUNDARY。
 */
export function volumeGamutStatus(
  lab: Oklab,
  target: "srgb" | "display-p3",
): "IN_GAMUT" | "NEAR_BOUNDARY" | "OUT_OF_GAMUT" {
  const ok = oklabToOklch(lab);
  if (ok.l <= 0 || ok.l >= 1 || ok.c < ACHROMATIC_EPSILON) return "IN_GAMUT";
  if (!isInGamut(oklchToRgb(ok, target))) return "OUT_OF_GAMUT";
  const probe = oklchToRgb(
    { l: ok.l, c: ok.c + Math.max(PROBE_MIN_STEP, ok.c * PROBE_RELATIVE_STEP), h: ok.h },
    target,
  );
  return isInGamut(probe) ? "IN_GAMUT" : "NEAR_BOUNDARY";
}

/** §12：Volume 点的 Dirty Zone 三态判定（不可转换点回退 CLEAR）。 */
export function volumeDirtyStatus(lab: Oklab): "CLEAR" | "WARNING" | "DIRTY" {
  try {
    const ok = oklabToOklch(lab);
    return evaluateDirtyZone({ l: ok.l, c: ok.c, h: ok.h ?? 0 }).status;
  } catch {
    return "CLEAR";
  }
}

/** CUS-IMPLEMENTATION-04 §5/§12：OKLab → 可显示的 sRGB（域外先做映射，失败回退中性灰）。 */
export function volumeDisplayRgb(lab: Oklab): { r: number; g: number; b: number } {
  try {
    const ok = oklabToOklch(lab);
    const mapped = mapOklchToGamut({ l: ok.l, c: ok.c, h: ok.h }, "srgb");
    return oklchToRgb(mapped, "srgb");
  } catch {
    return { ...FALLBACK_RGB };
  }
}

/** 构造 `sampleColorVolume` / `sampleSlice` 所需的引擎依赖集合。 */
export function createVolumeSamplerDeps(): VolumeSamplerDeps {
  return {
    toOklch: (lab: Oklab) => oklabToOklch(lab),
    gamutOf: (lab: Oklab, target: "srgb" | "display-p3") => volumeGamutStatus(lab, target),
    dirtyOf: (lab: Oklab) => volumeDirtyStatus(lab),
    displayOf: (lab: Oklab) => volumeDisplayRgb(lab),
  };
}

/** 无状态单例：deps 全部为纯函数，页面与用例可共享同一引用。 */
export const DEFAULT_VOLUME_SAMPLER_DEPS: VolumeSamplerDeps = createVolumeSamplerDeps();
