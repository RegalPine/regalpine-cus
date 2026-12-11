// CUS-05-01 Theme 领域模型：主题常量与基础数据（不含构建算法）。
// @experimental CUS-08-01 §7.4

/** 组件 Token → 语义 Token 的静态引用表（Reference Theme V1.0 §21–§35 / CUS-THEME-01 §34）。 */
export const COMPONENT_REFERENCES: Readonly<Record<string, string>> = Object.freeze({
  "button.primary.background": "action.primary",
  "button.primary.foreground": "action.foreground",
  // V1.5 §22：primary 按钮列举七项含 border（实心按钮边框与背景同色）。
  "button.primary.border": "action.primary",
  "button.primary.hover": "action.hover",
  "button.primary.active": "action.active",
  "button.primary.focus": "focus.ring",
  "button.primary.disabled": "action.disabled",
  "button.primary.disabledText": "text.disabled",
  "button.primary.selected": "selection.background",
  "button.primary.loading": "action.loading",
  "button.secondary.background": "action.secondary",
  "button.secondary.foreground": "action.secondary.foreground",
  "button.secondary.hover": "action.secondary.hover",
  "button.secondary.active": "action.secondary.active",
  "button.secondary.focus": "focus.ring",
  "button.secondary.disabled": "action.disabled",
  "button.secondary.disabledText": "text.disabled",
  "button.secondary.selected": "selection.background",
  "button.secondary.loading": "action.loading",
  "button.secondary.border": "border.default",
  // Reference Theme V1.0 §21：Ghost 按钮（前景可交互文本语义；静止透明）。
  "button.ghost.background": "ghost.background",
  "button.ghost.foreground": "text.link",
  "button.ghost.hoverBackground": "ghost.hoverBackground",
  "button.ghost.activeBackground": "ghost.activeBackground",
  "button.accent.background": "accent.solid",
  "button.accent.foreground": "accent.foreground",
  "input.background": "surface.raised",
  "input.foreground": "text.primary",
  "input.placeholder": "text.muted",
  "input.border": "border.strong",
  // V1.5 §23：Input 八项（border.focus 命名对齐；danger 引用语义 danger 家族）。
  "input.border.hover": "border.hover",
  "input.border.focus": "focus.border",
  "input.border.danger": "border.danger",
  "input.disabled": "action.disabled",
  // Reference Theme V1.0 §22：Input 十项含浅光环（与 border.focus 组合）。
  "input.focusRing": "focus.ringSoft",
  // V1.5 §24：Link 五状态（default 复用 text.link 语义）。
  "link.default": "text.link",
  "link.hover": "link.hover",
  "link.active": "link.active",
  "link.visited": "link.visited",
  "link.disabled": "link.disabled",
  "card.background": "surface.raised",
  "card.foreground": "text.primary",
  "card.border": "border.default",
  "table.background": "surface.raised",
  "table.header": "surface.sunken",
  "table.foreground": "text.secondary",
  "table.border": "border.default",
  // Reference Theme V1.0 §34：行 hover 保持品牌连续性。
  "table.hover": "table.hover",
  "navigation.background": "surface.raised",
  "navigation.foreground": "text.secondary",
  // Reference Theme V1.0 §35：Active 背景/前景改引 §35 指定阶（primary.50|950
  // 与 text.link=primary.700|300），不再复用 selection 语义。
  "navigation.hover": "navigation.hover",
  "navigation.selected": "navigation.active",
  "navigation.selectedText": "text.link",
  "dialog.background": "surface.raised",
  "dialog.foreground": "text.primary",
  "dialog.overlay": "overlay.scrim",
  // CUS-THEME-01 §34：六类组件 Token（select/checkbox/radio/switch/tabs/tag）。
  "select.background": "surface.raised",
  "select.foreground": "text.primary",
  "select.border": "border.strong",
  "select.border.focus": "focus.border",
  "select.disabled": "action.disabled",
  "checkbox.background": "surface.raised",
  "checkbox.border": "border.strong",
  "checkbox.border.checked": "action.primary",
  "checkbox.foreground": "action.foreground",
  "checkbox.disabled": "action.disabled",
  "radio.background": "surface.raised",
  "radio.border": "border.strong",
  "radio.border.checked": "action.primary",
  "radio.foreground": "action.foreground",
  "radio.disabled": "action.disabled",
  "switch.background": "surface.raised",
  "switch.border": "border.strong",
  "switch.foreground": "text.primary",
  "switch.disabled": "action.disabled",
  "tabs.background": "surface.raised",
  "tabs.foreground": "text.secondary",
  "tabs.active": "action.primary",
  "tabs.hover": "navigation.hover",
  "tabs.border": "border.default",
  "tag.background": "surface.brand",
  "tag.foreground": "text.primary",
  "tag.border": "border.default",
});

// V1.3 §28：Overlay 的期望亮度削减比例（desired luminance reduction）。
export const OVERLAY_REDUCTION = { light: 0.45, dark: 0.72 } as const;

// 文本/非文本关系所对照的表面集合（语义关系约束基准）。内部共享，不作为公共 API 暴露。
export const SURFACES = ["surface.default", "surface.raised", "surface.sunken"];
