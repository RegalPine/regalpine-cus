// Phase 3B 用例 `parseThemeConfig`：解析外部主题配置。
//
// 决策 D-6：架构文档 §6.7 写的「返回 ThemeOptions + warnings」与实现不符——
// `@cus/export:432` 的 `parseThemeConfig` 实际返回 `CusDesignerState` 且以
// `throw ColorError` 表达失败，因此本层必须 `runGuarded` 包裹；warnings 属
// application DTO 层的派生信息（不是包内产出），命名与来源在此说明以免误读。
//
// @experimental CUS-08-01 §7.4
import { parseThemeConfig } from "@cus/export";
import type { CusDesignerState } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface ConfigParseWarning {
  code: "no-mode-selected" | "brand-missing" | "output-defaulted";
  message: string;
  path?: string;
}

export interface ParsedThemeConfigDTO {
  /** 领域返回值原样透出（含 brand / colorSpace / generateLight|Dark / options）。 */
  state: CusDesignerState;
  /** 由 application 层派生的非阻断提示；`parseThemeConfig` 本身不产 warnings。 */
  warnings: ConfigParseWarning[];
  bytes: number;
}

/** 解析配置文本。超 `CONFIG_MAX_BYTES`（10 MB）或结构非法 → `CUS.schema.*`。 */
export function parseThemeConfigUseCase(
  text: string,
  options: UseCaseRunOptions = {},
): Result<ParsedThemeConfigDTO, CUSError> {
  return runGuarded("schema", () => {
    const state = parseThemeConfig(text);
    const warnings: ConfigParseWarning[] = [];
    if (!state.generateLight && !state.generateDark) {
      warnings.push({
        code: "no-mode-selected",
        message: "generateLight 与 generateDark 均为 false，导出结果不含任何色板模式",
        path: "generateLight",
      });
    }
    if (typeof state.brand !== "string" || state.brand.length === 0) {
      warnings.push({
        code: "brand-missing",
        message: "配置未提供品牌色",
        path: "brand",
      });
    }
    if (state.output === undefined) {
      warnings.push({
        code: "output-defaulted",
        message: "配置未声明 output，导出空间将由下游取默认值",
        path: "output",
      });
    }
    return { state, warnings, bytes: new TextEncoder().encode(text).byteLength };
  }, options);
}
