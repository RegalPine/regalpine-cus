/**
 * 兼容 shim：传统色预设库已下沉至 `@cus/palette/presets`（Phase 3A）。
 *
 * 独立入口而非主 barrel，是为了让不需要色库的调用方不吞下这 100 KB+ 数据。
 * 保留此文件以维持既有 designer import 路径不变；新代码请直接使用 @cus/palette/presets。
 */
export {
  ASE_ALL_HEX,
  ASE_PRESET_GROUPS,
  classifyFamily,
  dedupePresets,
  flattenPresets,
  presetFamilyCounts,
  presetsToCss,
  presetsToJson,
  presetVarName,
  PRESET_FAMILIES,
  PRESET_FAMILY_FILTERS,
  searchPresets,
  type AsePresetColor,
  type AsePresetGroup,
  type PresetColor,
  type PresetExportOptions,
  type PresetFamily,
  type PresetFamilyFilter,
  type PresetSearchOptions,
  type PresetSearchResult,
} from "@cus/palette/presets";
