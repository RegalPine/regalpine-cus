/**
 * 兼容 shim：色域边界与映射策略实现已下沉至 `@cus/color/gamut-map`（CUS / Phase 3A）。
 * 保留此入口以维持既有 designer / tests 的 import 路径与断言不变；新代码请直接使用 @cus/color。
 *
 * 唯一受控改造：`realMaxChroma` 等的模块级缓存改为可注入 / 可清空（见包内注释），
 * 默认行为与下沉前逐字一致。
 */
export {
  applyMappingStrategy,
  clearMaxChromaCache,
  createMaxChromaCache,
  deltaE2000Oklch,
  gamutMaxC,
  isColorInGamut,
  isOklchInGamut,
  measureGamutCoverage,
  realMaxChroma,
  renderedOklch,
  sampleGamutBoundary,
  strategyDeltaE,
  BOUNDARY_HUE_STEP,
  MAPPING_STRATEGIES,
  MAX_CHROMA_CACHE_LIMIT,
  type GamutBoundarySample,
  type GamutCoverageStats,
  type GamutKey,
  type MappingStrategy,
  type MaxChromaCache,
} from "@cus/color";
