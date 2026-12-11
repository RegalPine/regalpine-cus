// CUS-05-04 Theme 模式构建：light/dark 主题生成与 Token 解析的公共 API。
// 编排 mapping（makeTheme）与 palette/color 依赖；不含 UI 层职责（CUS-00-03 §13）。
// @experimental CUS-08-01 §7.4
import {
  parseThemeOptions,
  createCalculationContext,
  ColorError,
  type BrandInput,
  type SemanticToken,
  type BrandProfile,
  type V2Color,
  type V2Palette,
  type V2Theme,
  type ThemeMode,
  type ThemeOptions,
  type ThemeResult,
  type ThemeTokens,
  type ComponentProfile,
  type V2SemanticProfile,
  type SemanticPalette,
  type ColorToken,
} from "@cus/core";
import { createBrandProfile } from "@cus/color";
import { generateOklchPalette, deriveOklchBrandDNA } from "@cus/palette";
import { COMPONENT_REFERENCES } from "./model";
import { makeTheme } from "./mapping";

export const generateLightTheme = (
  brand: BrandProfile,
  palette: V2Palette,
  options: ThemeOptions = {},
): ThemeTokens =>
  makeTheme(
    brand,
    palette.primary[500].design
      ? palette
      : generateOklchPalette(brand, "light", options),
    "light",
    options,
  );
export const generateDarkTheme = (
  brand: BrandProfile,
  _palette: V2Palette,
  options: ThemeOptions = {},
): ThemeTokens =>
  makeTheme(
    brand,
    generateOklchPalette(brand, "dark", options),
    "dark",
    options,
  );
export function generateTheme(
  brand: BrandProfile,
  palette: V2Palette,
  options: ThemeOptions = {},
): V2Theme {
  options = parseThemeOptions(options);
  return {
    light:
      options.lightMode === false
        ? null
        : generateLightTheme(brand, palette, options),
    dark:
      options.darkMode === false
        ? null
        : generateDarkTheme(brand, palette, options),
  };
}
export function createTheme(
  source: BrandInput,
  options: ThemeOptions = {},
): ThemeResult {
  options = parseThemeOptions(options);
  const brand = createBrandProfile(source);
  const palette = generateOklchPalette(brand, "light", options);
  const dark =
    options.darkMode === false
      ? null
      : generateOklchPalette(brand, "dark", options);
  return {
    designSpace: "oklch",
    palettes: { light: options.lightMode === false ? null : palette, dark },
    context: createCalculationContext({ sourceSpace: "oklch" }),
    brand,
    brandDNA: deriveOklchBrandDNA(brand.oklch),
    palette,
    theme: {
      light:
        options.lightMode === false
          ? null
          : makeTheme(brand, palette, "light", options),
      dark: dark ? makeTheme(brand, dark, "dark", options) : null,
    },
    ...(Object.keys(options).length ? { options } : {}),
  };
}
export function resolveToken(
  tokens: ThemeTokens,
  key: string,
  layer: "semantic" | "component" = "semantic",
): V2Color {
  const semanticKey = layer === "component" ? tokens.component[key]?.ref : key;
  const primitiveKey = semanticKey && tokens.semantic[semanticKey]?.ref;
  if (!primitiveKey || !Object.hasOwn(tokens.primitive, primitiveKey))
    throw new ColorError(
      "VALIDATION_ERROR",
      `无效的 ${layer} Token 引用：${key}`,
    );
  return tokens.primitive[primitiveKey];
}
export function resolvedTokens(
  tokens: ThemeTokens,
  layer: "semantic" | "component" = "semantic",
): Record<string, string> {
  return Object.fromEntries(
    Object.keys(tokens[layer]).map((key) => [
      key,
      resolveToken(tokens, key, layer).hex,
    ]),
  );
}
// V2.4 §24：独立语义 Token 生成 API。
export function generateSemanticTokens(
  brand: BrandProfile,
  palette: V2Palette,
  mode: ThemeMode = "light",
  options: ThemeOptions = {},
): Record<string, SemanticToken> {
  const tokens = makeTheme(brand, palette, mode, options);
  return tokens.semantic;
}
// CUS-THEME-01 §52：Semantic Mapping API。
export function map(
  palette: V2Palette,
  _profile: V2SemanticProfile,
): SemanticPalette {
  return palette.semantic;
}
// CUS-THEME-01 §53：Component Token API。
export function resolveComponents(
  _semanticTheme: ThemeTokens,
  profile: ComponentProfile = {},
): Record<string, ColorToken> {
  const refs = profile.components
    ? Object.fromEntries(
        Object.entries(COMPONENT_REFERENCES).filter(([key]) =>
          profile.components!.some((prefix) => key.startsWith(prefix)),
        ),
      )
    : { ...COMPONENT_REFERENCES };
  return Object.fromEntries(
    Object.entries(refs).map(([key, ref]) => [key, { ref }]),
  );
}
