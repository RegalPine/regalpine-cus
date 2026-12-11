// CUS-05 Theme 包公共入口（barrel）。
// 拆分为 model / semantic / mapping / modes（CUS-05-02/03/04），此处仅显式再导出
// 稳定的公共 API，保持既有消费者签名不变（CUS-08-04 §3.2）。
// @experimental CUS-08-01 §7.4
export { COMPONENT_REFERENCES, OVERLAY_REDUCTION } from "./model";
export {
  generateLightTheme,
  generateDarkTheme,
  generateTheme,
  createTheme,
  resolveToken,
  resolvedTokens,
  generateSemanticTokens,
  map,
  resolveComponents,
} from "./modes";
