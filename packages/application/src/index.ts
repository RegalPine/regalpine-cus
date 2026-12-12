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
// CUS-07-02/03 · CUS-06-01：Studio 呈现层所需的分析/探索/画像/评价用例（Phase 2 领域模型出口）。
export {
  analyzeTonalProfile,
  buildTonalHierarchy,
  toTonalProfileDTO,
  type TonalAnalysisEntry,
  type TonalHierarchyEntry,
  type TonalProfileView,
} from "./analyze-tonal";
export {
  exploreRelationships,
  neighborhood,
  projectRelationshipScope,
  toRelationshipGraphDTO,
  RELATIONSHIP_SCOPES,
  type RelationshipExploreOptions,
  type RelationshipExplorerView,
  type RelationshipScope,
} from "./explore-relationships";
export {
  STYLE_PROFILE_VERSION,
  compareStyles,
  deriveStyle,
  toStyleFeatureDTO,
  toStyleProfileDTO,
  type StyleProfileView,
} from "./derive-style";
export {
  compareQualityResults,
  evaluateQuality,
} from "./evaluate-quality";

// Phase 3B：页面能力全覆盖所需的 15 个用例（零算法，仅编排既有包函数）。
export {
  analyzeColor,
  type AnalyzedColorDTO,
  type AnalyzeColorOptions,
  type ColorContrastDTO,
  type ColorSpacesDTO,
} from "./analyze-color";
export {
  MAX_VOLUME_POINTS,
  estimateVolumePoints,
  sampleGamut,
  type GamutSampleResult,
} from "./sample-gamut";
export { sliceGamut, pickSlicePoint } from "./slice-gamut";
export {
  mapStrategy,
  mapColorsStrategy,
  MAX_STRATEGY_COLORS,
  type GamutStrategyMapResult,
  type MapStrategyOptions,
  type MapColorsStrategyOptions,
  type MapColorsStrategyResult,
  type StrategyColorInput,
  type StrategyColorRow,
  type StrategyEvaluationDTO,
} from "./map-strategy";
export {
  gamutBoundary,
  boundaryMaxChroma,
  boundaryArea,
  boundaryAreaAtL,
  MIN_BOUNDARY_HUE_STEP,
  type GamutBoundaryResult,
} from "./gamut-boundary";
export {
  measureCoverage,
  type CoverageEntry,
  type GamutCoverageResult,
} from "./measure-coverage";
export {
  buildColorArtifact,
  CUBE_HARD_MAX_SIZE,
  CUBE_RECOMMENDED_MAX_SIZE,
  type BuildColorArtifactInput,
  type ColorArtifactDTO,
} from "./build-artifact";
export {
  validateArtifact,
  type ArtifactValidationResult,
  type ValidateArtifactInput,
} from "./validate-artifact";
export {
  buildContrastMatrix,
  contrastEntries,
  MAX_CONTRAST_CELLS,
  MAX_CONTRAST_COMPENSATIONS,
  type BuildContrastMatrixOptions,
  type ContrastCompensation,
  type ContrastHexInput,
  type ContrastMatrixCell,
  type ContrastMatrixEntry,
  type ContrastMatrixResult,
  type ContrastMatrixStats,
} from "./contrast-matrix";
export {
  simulateCvd,
  simulateCvdBatch,
  MAX_CVD_PAIRS,
  type CvdBatchDTO,
  type CvdColorInput,
  type CvdPairLoss,
  type CvdSimulationDTO,
} from "./simulate-cvd";
export {
  buildSemanticPaletteRequest,
  deriveSemanticPalette,
  deriveSemanticPaletteForBrand,
  type DeriveSemanticPaletteOptions,
  type SemanticColorDTO,
  type SemanticPaletteDTO,
} from "./semantic-palette";
export { searchPresetColors, type PresetSearchResultDTO } from "./search-presets";
export {
  exportPresetColors,
  PRESET_EXPORT_FORMATS,
  type ExportPresetOptions,
  type PresetExportDTO,
  type PresetExportFormat,
} from "./export-presets";
export {
  parseThemeConfigUseCase,
  type ConfigParseWarning,
  type ParsedThemeConfigDTO,
} from "./parse-config";
export { generateCicdConfig, type CicdGenerateResult, type GenerateCicdOptions } from "./gen-cicd";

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
  StyleProfileDTO,
  StyleFeatureDTO,
  StyleFeatureStatus,
  StyleProfileComparisonDTO,
  StyleProfileRole,
  RelationshipKind,
  SchemaMetadata,
} from "@cus/theme-schema";
export {
  cusErrorCode,
  isErr,
  isOk,
  ok,
  err,
  RELATIONSHIP_KINDS,
  RELATIONSHIP_DIRECTIONS,
  STYLE_PROFILE_ROLES,
  STYLE_FEATURE_STATUSES,
  STYLE_FEATURE_CATEGORIES,
} from "@cus/theme-schema";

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
export type { GamutPolicy, NamingConvention } from "@cus/export";
export { EXPORT_FORMATS, GAMUT_POLICIES, NAMING_CONVENTIONS } from "@cus/export";
// 配置体积上限（§6.7：tool 层对齐领域值，不另设更小上限）。
export { CONFIG_MAX_BYTES } from "@cus/export";
export type {
  CalculationContext,
  ColorToken,
  CusDesignerState,
  OutputOptions,
  SemanticRole,
  SemanticToken,
  SliceDefinition,
  ThemeMode,
  ThemeTokens,
  ValidationStatus,
  V2Color,
  V2Theme,
  ValidationResult,
} from "@cus/core";
export {
  CHROMA_PREFERENCES,
  CONTRAST_PREFERENCES,
  NEUTRAL_PREFERENCES,
  SEMANTIC_PREFERENCES,
  SEMANTIC_ROLES,
  THEME_MODES,
  VALIDATION_STATUSES,
} from "@cus/core";
export type { CVDType } from "@cus/validation";
export { CVD_TYPES } from "@cus/validation";
// Phase 3B 补透出（§8：枚举必须单一来源，apps/mcp 不得重写字面量）。
export type {
  CvdSimulationMode,
} from "@cus/validation";
export {
  CVD_SIMULATION_MODES,
  LOWLIGHT_CSS_FILTER,
} from "@cus/validation";
export type {
  ContrastStatus,
  DeltaE94Application,
  GamutBoundarySample,
  GamutCoverageStats,
  GamutKey,
  MappingStrategy,
  MaxChromaCache,
  ForegroundCompensation,
  ForegroundCompensationInput,
} from "@cus/color";
export {
  BOUNDARY_HUE_STEP,
  CONTRAST_STATUSES,
  DELTA_E94_APPLICATIONS,
  GAMUT_KEYS,
  MAPPING_STRATEGIES,
  WCAG_AA_RATIO,
} from "@cus/color";
export type {
  ArtifactKind,
  ArtifactValidation,
  BoundarySvgOptions,
  CubeLutOptions,
  GamutMesh,
  IccProfileOptions,
} from "@cus/export";
export { ARTIFACT_KINDS } from "@cus/export";
export type {
  CicdFile,
  CicdGenerateOptions,
  CicdSnapshotInput,
  CicdTarget,
} from "@cus/export/cicd";
export { CICD_TARGETS, CICD_FILE_PATHS, affectedPackages, MONOREPO_PACKAGES, packageDeps, packageVersion } from "@cus/export/cicd";
export type { MonorepoPackage } from "@cus/export/cicd";
export type {
  PresetColor,
  PresetFamily,
  PresetFamilyFilter,
  PresetSearchOptions,
  PresetSearchResult,
} from "@cus/palette/presets";
export {
  PRESET_FAMILIES,
  PRESET_FAMILY_FILTERS,
} from "@cus/palette/presets";
export type {
  ColorVolumeData,
  ColorVolumePoint,
  Oklab,
  PaletteOptions,
  Ray3,
  RGB,
  RGBSpace,
  SliceData,
  SlicePlane,
  ThemeContext,
  V2SemanticProfile,
  VolumeSampleConfig,
  VolumeSamplerDeps,
} from "@cus/core";
export {
  OKLAB_BOUNDS,
  RGB_SPACES,
  SEMANTIC_PROFILE_STRATEGIES,
  SLICE_AXES,
  slicePointAt,
  slicePointCount,
  volumePointAt,
  volumePointCount,
} from "@cus/core";
// 质量评价结果类型（CUS-06-01 §11）：apps 侧经本入口取用，不直连 @cus/validation。
export type {
  FindingSeverity,
  QualityComparisonResult,
  QualityComparisonVerdict,
  QualityDimension,
  QualityEvaluationOptions,
  QualityEvaluationResult,
  QualityFinding,
  QualityStatus,
} from "@cus/validation";
export {
  FINDING_SEVERITIES,
  QUALITY_COMPARISON_VERDICTS,
  QUALITY_DIMENSIONS,
  QUALITY_STATUSES,
} from "@cus/validation";
