// Phase 3B 用例 `sampleGamut` / `sliceGamut`：OKLab 体积与切片采样。
//
// 采样主循环在 `@cus/core`（`sampleColorVolume` / `sampleSlice`），引擎能力由
// `@cus/color` 的 `createVolumeSamplerDeps` 注入——与 designer 3D 视图同一份实现。
// 本层只加**点数预算护栏**：MCP 单进程同步执行，没有页面的 Worker + RAF 卸载，
// 因此必须在进入长循环前封顶点数（ADR-003 记录的降级方案）。
//
// @experimental CUS-08-01 §7.4
import { createVolumeSamplerDeps } from "@cus/color";
import { sampleColorVolume, volumePointCount } from "@cus/core";
import type {
  ColorVolumeData,
  VolumeSampleConfig,
} from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/**
 * 单次采样的点数上限（25³ = 15625 落在预算内，33³ ≈ 35937 会被拒绝）。
 *
 * 依据 Step 1.4 实测：真实 `displayOf` 带 64 次二分，25³ 约 200–300 ms；
 * 再高会逼近 1 s 并与响应字节上限冲突。
 */
export const MAX_VOLUME_POINTS = 20000;

/** 预估规则网格点数（含自适应细化上限，用于前置拒绝）。 */
export function estimateVolumePoints(config: VolumeSampleConfig = {}): number {
  const resolution = Math.max(2, Math.floor(config.resolution ?? 64));
  const base = resolution ** 3;
  // 自适应细化每点最多追加 refinementLevels 个邻域点（core 内已 break 限一次）。
  const levels = config.adaptive === false ? 0 : (config.refinementLevels ?? 1);
  return base * (1 + levels);
}

export interface GamutSampleResult {
  data: ColorVolumeData;
  pointCount: number;
  /** 预估点数，供调用方判断是否被摘要化。 */
  estimatedPoints: number;
}

/**
 * 把执行契约的取消位接成引擎的逐点钩子。
 *
 * `runGuarded` 只会在进/出时各检查一次，而 25³ 采样的 p95 实测超 300 ms，
 * 因此必须把 `aborted` 交给主循环轮询（ADR-003 §取消桥接升级为必做的依据）。
 */
function withCancellation(
  config: VolumeSampleConfig,
  options: UseCaseRunOptions,
): VolumeSampleConfig {
  const cancellation = options.cancellation;
  if (!cancellation) return config;
  return { ...config, shouldAbort: () => cancellation.aborted };
}

/** OKLab 体积采样。点数超预算直接返回 `CUS.gamut.*` 错误而非静默截断。 */
export function sampleGamut(
  config: VolumeSampleConfig = {},
  options: UseCaseRunOptions = {},
): Result<GamutSampleResult, CUSError> {
  return runGuarded(
    "gamut",
    () => {
      const estimatedPoints = estimateVolumePoints(config);
      if (estimatedPoints > MAX_VOLUME_POINTS) {
        throw new RangeError(
          `采样点数 ${estimatedPoints} 超上限 ${MAX_VOLUME_POINTS}，请降低 resolution 或关闭 adaptive`,
        );
      }
      const data = sampleColorVolume(createVolumeSamplerDeps(), withCancellation(config, options));
      return { data, pointCount: volumePointCount(data), estimatedPoints };
    },
    options,
  );
}
