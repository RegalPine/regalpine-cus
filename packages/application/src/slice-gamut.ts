// Phase 3B 用例 `sliceGamut`：单张 OKLab 切面采样与射线拾取。
//
// 与 `sample-gamut.ts` 分开成文件以对齐 §6.6 的用例清单；两者共用同一份
// `createVolumeSamplerDeps` 与点数预算常量，避免第二套护栏。
//
// @experimental CUS-08-01 §7.4
import { createVolumeSamplerDeps } from "@cus/color";
import { raySliceIntersect, sampleSlice, sliceToPlane } from "@cus/core";
import type { Oklab, Ray3, SliceData, SliceDefinition } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";
import { MAX_VOLUME_POINTS } from "./sample-gamut";

/** 切片预算按 `resolution²`，沿用体积采样的点数上限。 */
export function sliceGamut(
  slice: SliceDefinition,
  resolution = 64,
  options: UseCaseRunOptions = {},
): Result<SliceData, CUSError> {
  return runGuarded(
    "gamut",
    () => {
      const n = Math.max(2, Math.floor(resolution));
      if (n * n > MAX_VOLUME_POINTS) {
        throw new RangeError(`切片点数 ${n * n} 超上限 ${MAX_VOLUME_POINTS}`);
      }
      // 与体积采样同理：n² 循环的取消检查必须下沉到引擎逐行轮询。
      const cancellation = options.cancellation;
      return sampleSlice(
        createVolumeSamplerDeps(),
        slice,
        n,
        cancellation ? () => cancellation.aborted : undefined,
      );
    },
    options,
  );
}

/**
 * UX-02 §18–§19：射线与切片平面求交（连续坐标拾取）。
 *
 * 规范禁止「最近采样点」式近似——那会让结果依赖分辨率。返回 null 表示不相交。
 */
export function pickSlicePoint(
  ray: Ray3,
  slice: SliceDefinition,
  options: UseCaseRunOptions = {},
): Result<Oklab | null, CUSError> {
  return runGuarded("gamut", () => raySliceIntersect(ray, sliceToPlane(slice)), options);
}
