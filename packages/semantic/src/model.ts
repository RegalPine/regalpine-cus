// CUS-05-03 Semantic 数据模型：语义色的构造原语与调色板锚点提取（不含角色策略）。
// 纯数据塑形，无 UI/引擎依赖（CUS-00-03 §13/§17.1）。
// @experimental CUS-08-01 §7.4
import type { SemanticColor, SemanticRole, OklchColor, V2Palette } from "@cus/core";

export function toSemanticColor(
  token: string,
  color: OklchColor,
  source: string,
  role: string,
): SemanticColor {
  return { token, color, source, role: role as SemanticRole };
}

export function paletteAnchor(palette: V2Palette): OklchColor {
  // 从 primary.500 提取锚点
  const mid = palette.primary[500];
  if (mid?.design) {
    return { l: mid.design.l, c: mid.design.c, h: mid.design.h ?? 0 };
  }
  return { l: 0.5, c: 0.1, h: 250 };
}
