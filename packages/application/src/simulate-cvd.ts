// Phase 3B 用例 `simulateCvd`：色觉障碍模拟。
//
// `apps/designer/src/lib/cvd-sim.ts` 早就是 13 行 re-export shim，实现唯一在
// `@cus/validation/accessibility/cvd.ts`——本用例只做转发（不做「合并去双套」）。
// `lowlight` 不是标准 CVD，无 Machado 矩阵，故显式返回 `simulated: false`（D-7）。
//
// @experimental CUS-08-01 §7.4
import { contrastRatio } from "@cus/color";
import {
  cvdFeColorMatrix,
  cvdFilterCSS,
  LOWLIGHT_CSS_FILTER,
  simulateCVDColor,
} from "@cus/validation";
import type { CvdSimulationMode } from "@cus/validation";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface CvdSimulationDTO {
  mode: CvdSimulationMode;
  /** 是否由颜色矩阵得出（lowlight 为 false，仅给出 CSS 近似）。 */
  simulated: boolean;
  /** 模拟后的 hex；`normal` 与页面一致返回原色。 */
  hex: string;
  /** feColorMatrix 的 values 串；lowlight 无对应矩阵故省略。 */
  feColorMatrix?: string;
  /** 可直接赋给 CSS `filter` 的取值。 */
  cssFilter: string;
}

/**
 * 按模式模拟颜色。
 *
 * `severity ∈ [0,1]` 由 `@cus/validation` 校验，越界抛错后归一化为 `CUS.validation.*`。
 */
export function simulateCvd(
  hex: string,
  mode: CvdSimulationMode,
  severity = 1,
  options: UseCaseRunOptions = {},
): Result<CvdSimulationDTO, CUSError> {
  return runGuarded("validation", () => {
    if (mode === "lowlight") {
      return {
        mode,
        simulated: false,
        hex,
        cssFilter: LOWLIGHT_CSS_FILTER,
      };
    }
    return {
      mode,
      simulated: true,
      hex: simulateCVDColor(hex, mode, severity),
      feColorMatrix: cvdFeColorMatrix(mode, severity),
      cssFilter: cvdFilterCSS(mode, severity),
    };
  }, options);
}

/** 成对区分度默认上限（200 色的全笛卡尔积会顶穿响应上限）。 */
export const MAX_CVD_PAIRS = 50;

export interface CvdColorInput {
  name?: string;
  hex: string;
}

export interface CvdPairLoss {
  a: string;
  b: string;
  ratioBefore: number;
  ratioAfter: number;
  /** 负值 = 模拟后两色变得更难区分。 */
  loss: number;
}

export interface CvdBatchDTO {
  mode: CvdSimulationMode;
  severity: number;
  colors: (CvdSimulationDTO & { name: string; originalHex: string })[];
  /**
   * 按输入顺序相邻色对计算的区分度损失（上限于 `MAX_CVD_PAIRS`）。
   *
   * 取相邻而非全对：页面对比度矩阵是 token×背景，而本 tool 的调用方只交一个有序
   * 颜色集；全笛卡尔积在 200 色下达 2 万对，会顶穿 512 KB 上限。
   */
  pairLoss: CvdPairLoss[];
  suppressedPairs: number;
}

/** 批量模拟 + 相邻色对区分度损失（`cus_cvd_simulate` 的颜色数上限 200）。 */
export function simulateCvdBatch(
  colors: readonly CvdColorInput[],
  mode: CvdSimulationMode,
  severity = 1,
  options: { maxColors?: number; maxPairs?: number } & UseCaseRunOptions = {},
): Result<CvdBatchDTO, CUSError> {
  const maxColors = options.maxColors ?? 200;
  const maxPairs = options.maxPairs ?? MAX_CVD_PAIRS;
  return runGuarded<CvdBatchDTO>("validation", (): CvdBatchDTO => {
    if (colors.length === 0) throw new RangeError("colors 不能为空");
    if (colors.length > maxColors) {
      throw new RangeError(`colors 数量 ${colors.length} 超上限 ${maxColors}`);
    }
    const simulated: CvdBatchDTO["colors"] = [];
    for (const [index, input] of colors.entries()) {
      if (options.cancellation?.aborted) throw new Error("cancelled");
      const dto = simulateCvd(input.hex, mode, severity, options);
      if (!dto.ok) throw new Error(dto.error.message);
      simulated.push({ ...dto.value, name: input.name ?? `#${index + 1}`, originalHex: input.hex });
    }
    const pairLoss: CvdPairLoss[] = [];
    for (let i = 0; i + 1 < simulated.length && pairLoss.length < maxPairs; i++) {
      const a = simulated[i];
      const b = simulated[i + 1];
      const before = contrastRatio(a.originalHex, b.originalHex);
      const after = contrastRatio(a.hex, b.hex);
      pairLoss.push({ a: a.name, b: b.name, ratioBefore: before, ratioAfter: after, loss: before - after });
    }
    return {
      mode,
      severity,
      colors: simulated,
      pairLoss,
      suppressedPairs: Math.max(0, simulated.length - 1 - pairLoss.length),
    };
  }, options);
}
