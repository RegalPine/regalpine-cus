// Phase 3B 用例 `exportPresetColors`：预设库导出（CSS 变量 / JSON）。
//
// 序列化实现同样在 `@cus/palette/presets`（原 ColorLibrary 的 buildCss / buildJson）。
// 页面只提供这两类下载，`.ase` 二进制写出从未存在，故此处不凭空承诺第三种格式。
//
// @experimental CUS-08-01 §7.4
import {
  presetsToCss,
  presetsToJson,
  searchPresets,
} from "@cus/palette/presets";
import type { PresetSearchOptions } from "@cus/palette/presets";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export const PRESET_EXPORT_FORMATS = ["css", "json"] as const;
export type PresetExportFormat = (typeof PRESET_EXPORT_FORMATS)[number];

export interface PresetExportDTO {
  format: PresetExportFormat;
  fileName: string;
  mimeType: string;
  content: string;
  /** 本次实际导出的色数与组数（受检索预算约束）。 */
  colorTotal: number;
  groupTotal: number;
  truncated: boolean;
}

/** 注入时钟以获得可断言的确定性输出；缺省 `new Date()` 与页面一致。 */
export interface ExportPresetOptions extends PresetSearchOptions {
  format?: PresetExportFormat;
  generatedAt?: Date;
}

/** 按当前筛选条件导出预设库。 */
export function exportPresetColors(
  options: ExportPresetOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<PresetExportDTO, CUSError> {
  return runGuarded("export", () => {
    const format = options.format ?? "css";
    const { generatedAt, ...search } = options;
    const result = searchPresets(search);
    if (format === "json") {
      return {
        format,
        fileName: "cus-preset-colors.json",
        mimeType: "application/json",
        content: presetsToJson(result, { generatedAt, filters: search }),
        colorTotal: result.colorTotal,
        groupTotal: result.groupTotal,
        truncated: result.truncated,
      };
    }
    return {
      format,
      fileName: "cus-preset-colors.css",
      mimeType: "text/css; charset=utf-8",
      content: presetsToCss(result, { generatedAt }),
      colorTotal: result.colorTotal,
      groupTotal: result.groupTotal,
      truncated: result.truncated,
    };
  }, runOptions);
}
