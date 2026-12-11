/**
 * 分析视图共享工具 — 令牌标识 → 可渲染颜色。
 *
 * 关系图节点与色调成员的 id 既可能是语义键（`surface.raised`），也可能是原语键
 * （`primary.500`）。必须按 semantic → ref → primitive 两级解析，否则查不到色值
 * （与 @cus/validation 的取证口径一致）。
 */
import type { GeneratedTheme, OklchColor, ThemeMode, V2Color } from "@cus/core";
import { renderColor } from "@cus/color";

/** 按语义优先顺序解析令牌 id 对应的颜色实体。 */
export function resolveTokenColor(
  result: GeneratedTheme,
  mode: ThemeMode,
  id: string,
): V2Color | undefined {
  const tokens = result.theme[mode];
  if (!tokens) return undefined;
  const semantic = tokens.semantic[id];
  if (semantic) {
    const referenced = tokens.primitive[semantic.ref];
    if (referenced) return referenced;
  }
  return tokens.primitive[id] ?? tokens.component[id];
}

/** OKLCH → CSS `oklch()`（缺少颜色实体时的兜底表达）。 */
export const oklchCss = ({ l, c, h }: OklchColor): string =>
  `oklch(${(l * 100).toFixed(2)}% ${c.toFixed(4)} ${h.toFixed(2)})`;

/** 令牌 id 的 CSS 颜色；解析不到实体时回退到给定的 OKLCH 表示。 */
export function tokenCss(
  result: GeneratedTheme,
  mode: ThemeMode,
  id: string,
  space: "srgb" | "display-p3" = "srgb",
  fallback?: OklchColor,
): string {
  const color = resolveTokenColor(result, mode, id);
  if (color) return renderColor(color, space);
  return fallback ? oklchCss(fallback) : "transparent";
}

/**
 * 语义键前缀 → 展示分区（与 application 层级分组同集合，不新造分类）。
 *
 * 分区粒度直接决定关系图的可读性：把 focus/link/selection/overlay 等状态层与
 * brand.* 品牌梯度留在 action/other 里，会让单一分区吞掉三分之一的节点。
 */
export function tokenGroup(id: string): string {
  const prefix = id.split(".")[0];
  if (prefix === "surface" || prefix === "background" || prefix === "neutral") return "surface";
  if (prefix === "text") return "text";
  if (prefix === "border") return "border";
  if (prefix === "brand") return "brand";
  if (["focus", "link", "selection", "navigation", "overlay"].includes(prefix)) {
    return "interaction";
  }
  if (
    prefix === "action" ||
    prefix === "primary" ||
    prefix === "secondary" ||
    prefix === "accent" ||
    prefix === "ghost"
  ) {
    return "action";
  }
  if (["feedback", "success", "warning", "danger", "info"].includes(prefix)) return "feedback";
  return "other";
}

/** 数值安全格式化：非有限值返回占位符，避免把缺失渲染成 0。 */
export const fmt = (value: number | undefined | null, digits = 2): string =>
  value !== undefined && value !== null && Number.isFinite(value)
    ? value.toFixed(digits)
    : "—";
