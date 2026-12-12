// Phase 3B 用例 `searchPresetColors`：传统色彩库检索。
//
// 归类 / 展平 / 去重 / 计数在 Phase 3A 已从 `ColorLibrary.tsx` 抽为
// `@cus/palette/presets` 的纯函数（页面改为 import 同一份），本层只做编排。
// 走 `@cus/palette/presets` 独立入口而非主 barrel，避免 100 KB+ 数据被无条件吃进
// 设计器首屏与 MCP bundle。
//
// @experimental CUS-08-01 §7.4
import {
  presetFamilyCounts,
  searchPresets,
} from "@cus/palette/presets";
import type { PresetSearchOptions, PresetSearchResult } from "@cus/palette/presets";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface PresetSearchResultDTO extends PresetSearchResult {
  /** 全库家族计数（等价 oracle：全部 1920 / 红 102 / 橙 445 / …）。 */
  familyCounts: ReturnType<typeof presetFamilyCounts>;
}

/**
 * 检索预设色。
 *
 * `limit` 类参数由 `PresetSearchOptions.groupLimit / colorLimit` 承载，
 * **默认不返回全量 1920 色**（全量响应 ≈115 KB）；调用方需显式放宽。
 */
export function searchPresetColors(
  options: PresetSearchOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<PresetSearchResultDTO, CUSError> {
  return runGuarded("color", () => {
    const result = searchPresets(options);
    return { ...result, familyCounts: presetFamilyCounts() };
  }, runOptions);
}
