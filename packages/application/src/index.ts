// @cus/application —— 唯一 Application 入口（CUS-00-03 §16 阶段四 / CUS-08-02 §4.2）。
//
// 定位：位于引擎层之上、UI 层之下。apps/* 除 DTO 类型外**只被允许调用此入口**，
// 不得直接 import `@cus/color|theme|validation`（Phase 4 验收：designer 内直接依赖归零）。
// 本层零算法：仅编排既有引擎、桥接 Phase 1 执行契约、规范化跨包错误为 Result。
//
// @experimental CUS-08-01 §7.4
export { analyzeBrand } from "./analyze-brand";
export { generateTheme } from "./generate-theme";
export { previewTheme } from "./preview-theme";
export { evaluateTheme } from "./evaluate-theme";
export { exportTheme } from "./export-theme";

// 执行契约桥接类型（供调用方注入取消信号）。
export type { Cancellation, UseCaseRunOptions } from "./use-case";
export { toCusError } from "./use-case";

// 透出的数据契约（apps 侧仅被允许从本入口取用 DTO / Result / 错误类型）。
export type {
  CUSError,
  CusErrorDomain,
  CusSeverity,
  Result,
  ColorDTO,
  ThemeDTO,
  ThemeModeDTO,
  TonalProfileDTO,
  RelationshipGraphDTO,
  SchemaMetadata,
} from "@cus/theme-schema";
export { cusErrorCode, isErr, isOk, ok, err } from "@cus/theme-schema";

// 透出的领域输入/输出类型（仅类型，不含实现），供用例签名消费。
export type {
  BrandInput,
  BrandProfile,
  GeneratedTheme,
  ThemeResult,
  ThemeOptions,
  ValidationOptions,
  ValidationReport,
} from "@cus/core";
export type { ExportFormat, ExportOptions } from "@cus/export";
