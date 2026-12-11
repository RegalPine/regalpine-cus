/**
 * CUS-IMPLEMENTATION-01 §24–§25：Semantic Engine 独立包（公共入口 barrel）。
 *
 * 提供 `generateSemanticPalette`：接收 SemanticPaletteRequest（含 Palette +
 * SemanticProfile + ThemeContext），按 7 个子 Profile 生成语义色。
 *
 * 实现按 model / roles / derivation 拆分（CUS-05-03），此处仅显式再导出稳定公共 API。
 *
 * 本包复用 @cus/palette 的色板生成能力与 @cus/color 的转换/脏区评估，
 * 输出规范 §25 定义的 SemanticColor[] 格式。
 */
export {
  generateSemanticPalette,
  evaluateSemanticColorDirtyZone,
  createSemanticPalette,
} from "./derivation";
