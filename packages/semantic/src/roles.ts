// CUS-05-03 Semantic 角色派生策略：按 7 类语义角色（brand/neutral/functional/text/
// surface/border/focus）从 Palette + Profile + Context 生成 SemanticColor[]。
// 领域派生逻辑，不含 UI（CUS-00-03 §13）。
// @experimental CUS-08-01 §7.4
import type {
  SemanticColor,
  V2SemanticProfile,
  OklchColor,
  V2Palette,
  ThemeContext,
} from "@cus/core";
import { SEMANTIC_ROLES } from "@cus/core";
import { toSemanticColor, paletteAnchor } from "./model";

export function generateBrandColors(
  palette: V2Palette,
  profile: V2SemanticProfile,
  _ctx: ThemeContext,
): SemanticColor[] {
  const anchor = paletteAnchor(palette);
  const strategy = profile.strategy;
  const hueShift = strategy === "distinct" ? 30 : 0;

  return [
    toSemanticColor(
      "color.brand.primary",
      anchor,
      "palette.primary.500",
      "primary",
    ),
    toSemanticColor(
      "color.brand.secondary",
      { l: anchor.l, c: anchor.c * 0.8, h: (anchor.h + hueShift) % 360 },
      "palette.secondary.500",
      "secondary",
    ),
    toSemanticColor(
      "color.brand.accent",
      {
        l: anchor.l,
        c: anchor.c * 0.9,
        h: (anchor.h + 180) % 360,
      },
      "palette.accent.500",
      "accent",
    ),
  ];
}

export function generateNeutralColors(
  palette: V2Palette,
  _profile: V2SemanticProfile,
  _ctx: ThemeContext,
): SemanticColor[] {
  const chromaLimit = 0.04; // 默认中性色度上限
  const neutral500 = palette.neutral[500];
  const base: OklchColor = neutral500?.design
    ? {
        l: neutral500.design.l,
        c: Math.min(neutral500.design.c, chromaLimit),
        h: neutral500.design.h ?? 0,
      }
    : { l: 0.5, c: 0, h: 0 };

  return [
    toSemanticColor("color.neutral.base", base, "palette.neutral.500", "neutral"),
    toSemanticColor(
      "color.neutral.muted",
      { l: base.l + 0.15, c: base.c * 0.5, h: base.h },
      "palette.neutral.300",
      "neutral",
    ),
    toSemanticColor(
      "color.neutral.strong",
      { l: base.l - 0.2, c: base.c * 0.5, h: base.h },
      "palette.neutral.700",
      "neutral",
    ),
  ];
}

export function generateFunctionalColors(
  palette: V2Palette,
  _profile: V2SemanticProfile,
  _ctx: ThemeContext,
): SemanticColor[] {
  const results: SemanticColor[] = [];

  for (const role of SEMANTIC_ROLES) {
    const feedbackScale = palette.feedback?.[role];
    if (!feedbackScale) continue;
    const mid = feedbackScale[500];
    // 直接使用 feedback 色阶的 500 阶色相，保持与 palette 一致
    const color: OklchColor = mid?.design
      ? {
          l: mid.design.l,
          c: mid.design.c,
          h: mid.design.h ?? 0,
        }
      : { l: 0.5, c: 0.1, h: 0 };

    results.push(
      toSemanticColor(`color.functional.${role}`, color, `palette.feedback.${role}.500`, role),
    );
  }

  return results;
}

export function generateTextColors(
  _palette: V2Palette,
  _profile: V2SemanticProfile,
  ctx: ThemeContext,
): SemanticColor[] {
  const minContrast = 4.5; // 默认 WCAG AA
  const isDark = ctx.mode === "dark";
  // 文字色：深色主题用浅色文字，反之亦然
  const textColor: OklchColor = isDark
    ? { l: 0.95, c: 0, h: 0 }
    : { l: 0.15, c: 0, h: 0 };

  return [
    toSemanticColor(
      "color.text.primary",
      textColor,
      isDark ? "neutral.50" : "neutral.950",
      "text",
    ),
    toSemanticColor(
      "color.text.secondary",
      { l: isDark ? 0.75 : 0.35, c: 0, h: 0 },
      isDark ? "neutral.300" : "neutral.700",
      "text",
    ),
    toSemanticColor(
      "color.text.minContrast",
      { l: isDark ? 0.9 : 0.2, c: 0, h: 0 },
      `minContrast:${minContrast}`,
      "text",
    ),
  ];
}

export function generateSurfaceColors(
  _palette: V2Palette,
  _profile: V2SemanticProfile,
  ctx: ThemeContext,
): SemanticColor[] {
  const offset = 0;
  const isDark = ctx.mode === "dark";

  return [
    toSemanticColor(
      "color.surface.default",
      { l: isDark ? 0.15 + offset : 0.98 - offset, c: 0, h: 0 },
      "neutral",
      "surface",
    ),
    toSemanticColor(
      "color.surface.raised",
      { l: isDark ? 0.2 + offset : 0.99 - offset, c: 0, h: 0 },
      "neutral",
      "surface",
    ),
    toSemanticColor(
      "color.surface.sunken",
      { l: isDark ? 0.1 + offset : 0.95 - offset, c: 0, h: 0 },
      "neutral",
      "surface",
    ),
  ];
}

export function generateBorderColors(
  _palette: V2Palette,
  _profile: V2SemanticProfile,
  ctx: ThemeContext,
): SemanticColor[] {
  const scale = 1;
  const isDark = ctx.mode === "dark";

  return [
    toSemanticColor(
      "color.border.default",
      { l: isDark ? 0.35 : 0.7, c: 0.01 * scale, h: 0 },
      "neutral",
      "border",
    ),
    toSemanticColor(
      "color.border.strong",
      { l: isDark ? 0.5 : 0.5, c: 0.02 * scale, h: 0 },
      "neutral",
      "border",
    ),
  ];
}

export function generateFocusColors(
  _palette: V2Palette,
  _profile: V2SemanticProfile,
  ctx: ThemeContext,
): SemanticColor[] {
  const ringWidth = 3;
  const contrast = 3;
  const isDark = ctx.mode === "dark";

  return [
    toSemanticColor(
      "color.focus.ring",
      { l: isDark ? 0.7 : 0.5, c: 0.12, h: 250 },
      `ringWidth:${ringWidth},contrast:${contrast}`,
      "focus",
    ),
  ];
}
