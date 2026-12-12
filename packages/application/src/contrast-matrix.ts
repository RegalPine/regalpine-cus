// Phase 3B 用例 `buildContrastMatrix`：N×N 交叉对比度矩阵 + 智能补偿建议。
//
// 分档阈值、APCA 近似、亮度二分补偿均在 `@cus/color/contrast-matrix`
// （原 ContrastMatrixView 内联），本层只做笛卡尔积编排与响应体积护栏。
//
// @experimental CUS-08-01 §7.4
import {
  approxApcaLc,
  compensateForegroundL,
  contrastRatio,
  contrastStatus,
  createOklchColor,
  hexToOklch,
  renderColor,
  WCAG_AA_RATIO,
  type ContrastStatus,
} from "@cus/color";
import type { RGBSpace, V2Color } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 单次响应的格子预算：20×20 = 400 已是页面 11×11 的两倍余量。 */
export const MAX_CONTRAST_CELLS = 400;
/** 补偿条目上限：每条含 20 次二分， unlimited 会放大耗时与体积。 */
export const MAX_CONTRAST_COMPENSATIONS = 20;

export interface ContrastMatrixEntry {
  name: string;
  color: V2Color;
}

export interface ContrastMatrixCell {
  bgName: string;
  fgName: string;
  bgHex: string;
  fgHex: string;
  ratio: number;
  status: ContrastStatus;
  /** APCA Lc 近似（工程近似）。 */
  apcaLc: number;
}

export interface ContrastMatrixStats {
  total: number;
  aaa: number;
  aa: number;
  large: number;
  fail: number;
  /** AAA + AA 占比（页面 `stats.aaaRate` 同口径，0–100）。 */
  passRate: number;
}

export interface ContrastCompensation {
  bgName: string;
  fgName: string;
  /** 达标后的前景亮度（无解时为原始 L）。 */
  optimalL: number;
  ratio: number;
  achieved: boolean;
  iterations: number;
}

export interface ContrastMatrixResult {
  space: RGBSpace;
  targetRatio: number;
  entries: { name: string; hex: string }[];
  cells: ContrastMatrixCell[][];
  stats: ContrastMatrixStats;
  /** 仅对未达标且被预算容纳的配对给出补偿建议。 */
  compensations: ContrastCompensation[];
  /** 因 `maxCompensations` 被截断的补偿条目数。 */
  suppressedCompensations: number;
}

export interface BuildContrastMatrixOptions {
  space?: RGBSpace;
  targetRatio?: number;
  maxCells?: number;
  maxCompensations?: number;
  /** 只取指定名称作前景行（§6.7 `foreground`）；缺省取全量。 */
  foreground?: readonly string[];
  /** 只取指定名称作背景列（§6.7 `background`）；缺省取全量。 */
  background?: readonly string[];
}

/** 构建对比度矩阵（前景行 × 背景列；不传筛选时为 N×N）。格数超 `maxCells` 直接拒绝，不静默截断。 */
export function buildContrastMatrix(
  entries: readonly ContrastMatrixEntry[],
  options: BuildContrastMatrixOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<ContrastMatrixResult, CUSError> {
  return runGuarded(
    "validation",
    () => {
      const space = options.space ?? "srgb";
      const targetRatio = options.targetRatio ?? WCAG_AA_RATIO;
      const maxCells = options.maxCells ?? MAX_CONTRAST_CELLS;
      const maxCompensations = options.maxCompensations ?? MAX_CONTRAST_COMPENSATIONS;
      const pick = (names: readonly string[] | undefined): number[] => {
        if (!names || names.length === 0) return entries.map((_, index) => index);
        const wanted = new Set(names);
        return entries
          .map((entry, index) => (wanted.has(entry.name) ? index : -1))
          .filter((index) => index >= 0);
      };
      const fgIdx = pick(options.foreground);
      const bgIdx = pick(options.background);
      if (fgIdx.length === 0 || bgIdx.length === 0) {
        throw new RangeError("foreground / background 筛选后为空，请核对 Token 名称");
      }
      const cellCount = fgIdx.length * bgIdx.length;
      if (cellCount > maxCells) {
        throw new RangeError(
          `对比度矩阵 ${fgIdx.length}×${bgIdx.length} = ${cellCount} 格超上限 ${maxCells}，请缩减 Token 集合`,
        );
      }
      const rendered = entries.map((e) => ({ name: e.name, hex: renderColor(e.color, space) }));
      const cells: ContrastMatrixCell[][] = [];
      let aaa = 0;
      let aa = 0;
      let large = 0;
      let fail = 0;
      const pending: ContrastCompensation[] = [];

      for (const bi of bgIdx) {
        const row: ContrastMatrixCell[] = [];
        const bg = rendered[bi];
        const bgL = hexToOklch(bg.hex).l;
        for (const fi of fgIdx) {
          const fg = rendered[fi];
          // 页面同款兜底：非法/不可解析组合按 1:1 计，不让单格失败拖垮整张矩阵。
          let ratio = 1;
          try {
            ratio = contrastRatio(fg.hex, bg.hex);
          } catch {
            ratio = 1;
          }
          const status = contrastStatus(ratio);
          if (status === "aaa") aaa++;
          else if (status === "aa") aa++;
          else if (status === "large") large++;
          else fail++;
          row.push({
            bgName: bg.name,
            fgName: fg.name,
            bgHex: bg.hex,
            fgHex: fg.hex,
            ratio,
            status,
            apcaLc: approxApcaLc(hexToOklch(fg.hex).l, bgL),
          });
          if (ratio < targetRatio && pending.length < maxCompensations) {
            const c = compensateForegroundL({
              fg: hexToOklch(fg.hex),
              bgHex: bg.hex,
              bgL,
              targetRatio,
            });
            pending.push({
              bgName: bg.name,
              fgName: fg.name,
              optimalL: c.optimalL,
              ratio: c.ratio,
              achieved: c.achieved,
              iterations: c.iterations,
            });
          }
        }
        cells.push(row);
      }

      const total = cellCount;
      return {
        space,
        targetRatio,
        entries: rendered,
        cells,
        stats: {
          total,
          aaa,
          aa,
          large,
          fail,
          passRate: total > 0 ? ((aaa + aa) / total) * 100 : 0,
        },
        compensations: pending,
        suppressedCompensations: Math.max(0, countBelow(cells, targetRatio) - pending.length),
      };
    },
    runOptions,
  );
}

/** 未达标配对总数（用于报告被预算压掉的条目数）。 */
function countBelow(cells: readonly ContrastMatrixCell[][], targetRatio: number): number {
  let count = 0;
  for (const row of cells) for (const cell of row) if (cell.ratio < targetRatio) count++;
  return count;
}

export interface ContrastHexInput {
  name?: string;
  hex: string;
}

/**
 * 把 hex 集合转为矩阵入参项。
 *
 * 走 `@cus/color` 的 `createOklchColor`（与设计器创建路径同一口径），
 * 不在调用侧手拼 V2Color。
 */
export function contrastEntries(colors: readonly ContrastHexInput[]): ContrastMatrixEntry[] {
  return colors.map((input, index) => ({
    name: input.name ?? `#${index + 1}`,
    color: createOklchColor(hexToOklch(input.hex), 1),
  }));
}
