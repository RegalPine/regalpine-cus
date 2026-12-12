export * from "./conversion";
export * from "./gamut";
export * from "./metrics";
export * from "./oklab";
export * from "./okgamut";
export * from "./dirty-zone";
// Phase 3A 下沉：色域边界与映射策略（原 apps/designer/src/lib/gamut-utils.ts）。
export * from "./gamut-map";
// Phase 3A 下沉：Volume 采样依赖工厂（原 ColorSpaceView 内联）与对比度矩阵/亮度补偿（原 ContrastMatrixView 内联）。
export * from "./volume-deps";
export * from "./contrast-matrix";
export * from "./converter-facade";
export { ColorConverter } from "./converter";
export { ColorEngine, gamutEngine } from "./engine";
