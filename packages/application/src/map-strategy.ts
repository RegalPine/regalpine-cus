// Phase 3B 用例 `mapStrategy`：色域映射策略对比。
//
// 三条策略的渲染结果与 ΔE 全部取自 `@cus/color/gamut-map`（原 designer
// `lib/gamut-utils.ts`），页面 Gamut 视图与 MCP `cus_gamut_map` 共用同一口径。
//
// @experimental CUS-08-01 §7.4
import {
  gamutMaxC,
  hexToOklch,
  renderedOklch,
  strategyDeltaE,
  MAPPING_STRATEGIES,
} from "@cus/color";
import type { GamutKey, MappingStrategy, MaxChromaCache } from "@cus/color";
import type { OKLCH, RGBSpace } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface StrategyEvaluationDTO {
  strategy: MappingStrategy;
  /** 该策略下实际渲染出的 OKLCH。 */
  rendered: OKLCH;
  /** 设计值与渲染值之间的 CIEDE2000。 */
  deltaE: number;
  /** 目标色域在该 L/h 上的最大色度。 */
  maxC: number;
  /** 设计色度是否超出可容纳上限（即会被裁切）。 */
  clipped: boolean;
}

export interface GamutStrategyMapResult {
  design: OKLCH;
  space: RGBSpace;
  /** 全量策略评估，顺序恒为 `MAPPING_STRATEGIES`。 */
  evaluations: StrategyEvaluationDTO[];
  /** 调用方指定的首选策略评估结果。 */
  preferred: StrategyEvaluationDTO;
}

export interface MapStrategyOptions {
  /** 目标 RGB 空间，默认 srgb。 */
  space?: RGBSpace;
  /** 首选策略，默认 0。 */
  strategy?: MappingStrategy;
  /** 传入主题代次独立缓存；缺省走进程内共享缓存（页面行为）。 */
  cache?: MaxChromaCache;
}

/**
 * 逐策略评估的单一实现（`mapStrategy` 与 `mapColorsStrategy` 共用，避免两份口径）。
 * 未知策略值由 `renderedOklch` 抛错后由调用侧 `runGuarded` 归一化。
 */
function evaluateDesign(
  design: OKLCH,
  options: MapStrategyOptions,
): GamutStrategyMapResult {
  const space = options.space ?? "srgb";
  const preferredStrategy = options.strategy ?? 0;
  const key: GamutKey = space === "display-p3" ? "display-p3" : "srgb";
  const evaluations = MAPPING_STRATEGIES.map((strategy) => ({
    strategy,
    rendered: renderedOklch(design, strategy, space, options.cache),
    deltaE: strategyDeltaE(design, strategy, space, options.cache),
    maxC: gamutMaxC(design.l, design.h ?? 0, key, options.cache),
    clipped: design.c > gamutMaxC(design.l, design.h ?? 0, key, options.cache),
  }));
  const preferred =
    evaluations.find((e) => e.strategy === preferredStrategy) ?? evaluations[0];
  if (!preferred) {
    throw new RangeError(`策略 ${preferredStrategy} 不在 MAPPING_STRATEGIES 中`);
  }
  return { design, space, evaluations, preferred };
}

/** 逐策略评估并返回对比表。未知策略值由 `renderedOklch` 抛错后归一化。 */
export function mapStrategy(
  design: OKLCH,
  options: MapStrategyOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<GamutStrategyMapResult, CUSError> {
  return runGuarded(
    "gamut",
    (): GamutStrategyMapResult => evaluateDesign(design, options),
    runOptions,
  );
}

/** 单次请求的颜色上限（§6.7：超出直接 `isError`，不静默截断）。 */
export const MAX_STRATEGY_COLORS = 200;

export interface StrategyColorInput {
  /** 展示名；缺省用下标。 */
  name?: string;
  hex: string;
}

export interface StrategyColorRow {
  name: string;
  hex: string;
  design: OKLCH;
  evaluations: StrategyEvaluationDTO[];
  preferred: StrategyEvaluationDTO;
}

export interface MapColorsStrategyResult {
  space: RGBSpace;
  strategy: MappingStrategy;
  rows: StrategyColorRow[];
  /** 在设计色度上会被裁切的项数。 */
  clippedColors: number;
  /** 首选策略的平均 ΔE2000。 */
  meanDeltaE: number;
}

export interface MapColorsStrategyOptions extends MapStrategyOptions {
  maxColors?: number;
}

/**
 * 批量编排：把 hex 集合逐色跑全策略对比（`cus_gamut_map` 的 `colors` 入参口径）。
 *
 * 本层只负责 hex→OKLCH 转调与汇总，策略与 ΔE 仍走 `evaluateDesign` 同一实现。
 */
export function mapColorsStrategy(
  colors: readonly StrategyColorInput[],
  options: MapColorsStrategyOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<MapColorsStrategyResult, CUSError> {
  return runGuarded<MapColorsStrategyResult>("gamut", (): MapColorsStrategyResult => {
    const max = options.maxColors ?? MAX_STRATEGY_COLORS;
    if (colors.length === 0) throw new RangeError("colors 不能为空");
    if (colors.length > max) {
      throw new RangeError(`colors 数量 ${colors.length} 超上限 ${max}`);
    }
    const space = options.space ?? "srgb";
    const strategy = options.strategy ?? 0;
    let clippedColors = 0;
    let deltaESum = 0;
    const rows: StrategyColorRow[] = [];
    for (const [index, input] of colors.entries()) {
      // 协作式取消：逐色边界检查，runGuarded 会把抛出的异常回报为 cancelled。
      if (runOptions.cancellation?.aborted) throw new Error("cancelled");
      const design = hexToOklch(input.hex);
      const mapped = evaluateDesign(design, { ...options, space, strategy });
      const preferred = mapped.preferred;
      if (preferred.clipped) clippedColors += 1;
      deltaESum += preferred.deltaE;
      rows.push({
        name: input.name ?? `#${index + 1}`,
        hex: input.hex,
        design,
        evaluations: mapped.evaluations,
        preferred,
      });
    }
    return {
      space,
      strategy,
      rows,
      clippedColors,
      meanDeltaE: rows.length ? deltaESum / rows.length : 0,
    };
  }, runOptions);
}
