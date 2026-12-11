// CUS-05-03 语义 Token 关系推导：把语义键映射为带角色/状态/对比关系的 SemanticToken。
// 纯领域推导，不含 UI/算法引擎依赖（CUS-00-03 §13/§17.1）。
// @experimental CUS-08-01 §7.4
import {
  OK_VALIDATION_DEFAULTS,
  type SemanticToken,
  type ColorRelationship,
  type ThemeMode,
} from "@cus/core";
import { SURFACES } from "./model";

export function semanticToken(
  key: string,
  ref: string,
  mode: ThemeMode,
): SemanticToken {
  const state: SemanticToken["state"] = key.includes("disabled")
    ? "disabled"
    : key === "action.hover" ||
        key === "action.secondary.hover" ||
        key === "link.hover" ||
        // Reference Theme V1.0 §34/§35/§21：行/导航项/幽灵按钮的悬停背景。
        key === "table.hover" ||
        key === "navigation.hover" ||
        key === "ghost.hoverBackground"
      ? "hover"
      : key === "action.active" ||
          key === "action.secondary.active" ||
          key === "link.active" ||
          key === "ghost.activeBackground"
        ? "active"
        : key === "action.loading"
          ? "loading"
          : key === "navigation.active" || key.startsWith("selection.")
            ? "selected"
            : key.startsWith("focus.")
              ? "focus"
              : "default";
  const role: SemanticToken["role"] =
    key === "overlay.scrim" || key === "surface.overlay"
      ? "overlay"
      : key.includes("border")
        ? "border"
        : key.startsWith("text.") ||
            key.startsWith("icon.") ||
            key.startsWith("link.") ||
            key.endsWith("foreground")
          ? "foreground"
          : "background";
  const relationship = (
    token: string,
    usage: ColorRelationship["usage"],
  ): ColorRelationship => ({
    token,
    usage,
    ...(usage === "text"
      ? { textSize: 14, fontWeight: 400, minContrast: 4.5 }
      : {}),
    ...(usage === "non-text" ? { minContrast: 3 } : {}),
    minDeltaL: 0,
    minDeltaE: 0,
  });
  let relationships = [
    relationship(
      "surface.default",
      state === "disabled" ? "disabled" : "decorative",
    ),
  ];
  if (
    [
      "text.primary",
      "text.secondary",
      "text.muted",
      "text.link",
      // V1.5 §24：Link 状态色同样受正文对比约束。
      "link.hover",
      "link.active",
      "link.visited",
    ].includes(key)
  )
    relationships = SURFACES.map((s) => relationship(s, "text"));
  else if (
    [
      "action.primary",
      "action.secondary",
      "accent.solid",
      "focus.ring",
      "focus.border",
      "icon.primary",
      "icon.secondary",
      "border.strong",
      "border.danger",
    ].includes(key)
  )
    relationships = SURFACES.map((s) => relationship(s, "non-text"));
  else if (key === "action.foreground")
    relationships = [
      "action.primary",
      "action.hover",
      "action.active",
      "action.loading",
    ].map((s) => relationship(s, "text"));
  else if (key === "action.secondary.foreground")
    relationships = [
      "action.secondary",
      "action.secondary.hover",
      "action.secondary.active",
    ].map((s) => relationship(s, "text"));
  else if (key === "accent.foreground")
    relationships = [relationship("accent.solid", "text")];
  else if (key === "text.inverse")
    relationships = ["action.primary", "surface.inverse"].map((s) =>
      relationship(s, "text"),
    );
  else if (key === "selection.foreground")
    relationships = [relationship("selection.background", "text")];
  else if (key.startsWith("feedback.") && key.endsWith(".foreground"))
    relationships = [relationship(key.replace(/foreground$/, "soft"), "text")];
  // V1.5 §25：alert 的 icon（语义主色）落在 alert 背景（soft）上，按 WCAG
  // 1.4.11 需 non-text ≥3；border 为装饰性强调，维持 decorative 不做硬约束。
  else if (/^feedback\.[a-z]+\.base$/.test(key))
    relationships = [relationship(key.replace(/\.base$/, ".soft"), "non-text")];
  // CUS-THEME-01 §25/§26：On-Color 键（feedback.{role}.on 对 feedback.{role}.base）。
  else if (/^feedback\.[a-z]+\.on$/.test(key))
    relationships = [relationship(key.replace(/\.on$/, ".base"), "text")];
  // CUS-THEME-01 §23：Disabled 配对对比（text.disabled × action.disabled）。
  else if (key === "text.disabled")
    relationships = [
      relationship("surface.default", "disabled"),
      relationship("action.disabled", "disabled"),
    ];
  else if (key === "action.disabled")
    relationships = [
      relationship("surface.default", "disabled"),
      relationship("text.disabled", "disabled"),
    ];
  else if (key === "surface.default")
    relationships = [relationship("surface.raised", "decorative")];
  const transitionFrom =
    key === "table.hover" ||
    key === "navigation.hover" ||
    key === "ghost.hoverBackground"
      ? // Reference Theme V1.0 §34/§35/§21：品牌连续性悬停底在灰阶品牌下与
        // 组件默认底同色（ΔE=0），不设强制可区分检查。
        null
      : state === "hover"
        ? key.startsWith("action.secondary")
          ? "action.secondary"
          : key === "link.hover"
            ? "text.link"
            : "action.primary"
        : state === "active"
          ? key.startsWith("action.secondary")
            ? "action.secondary.hover"
            : key === "link.active"
              ? "link.hover"
              : key === "ghost.activeBackground"
                ? "ghost.hoverBackground"
                : "action.hover"
          : null;
  return {
    ref,
    role,
    state,
    theme: mode,
    relationships,
    ...(transitionFrom
      ? {
          transition: {
            from: transitionFrom,
            minDeltaE: 0,
            minDeltaEOK: OK_VALIDATION_DEFAULTS.state,
          },
        }
      : {}),
  };
}
