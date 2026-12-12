/**
 * 兼容 shim：CVD 模拟实现已沉淀至 @cus/validation/accessibility（CUS-06-03 / Phase 3）。
 * 保留此入口以维持既有 designer import 路径不变；新代码请直接使用 @cus/validation。
 */
export {
  cvdFeColorMatrix,
  cvdFilterCSS,
  simulateCVDColor,
  matrixToFeColorMatrix,
  CVD_TYPES,
  CVD_SIMULATION_MODES,
  LOWLIGHT_CSS_FILTER,
  type CVDType,
  type CvdSimulationMode,
  type Matrix3x3,
} from "@cus/validation";
