// Phase 3B 用例 `analyzeColor`：单色解析（零算法，全部转调 @cus/color）。
//
// 页面侧「颜色检查器」展示的 hex/rgb/oklch/亮度/域内/脏区/对比度均取自这些既有
// 引擎函数，MCP 的 `cus_color_analyze` 走同一入口，避免在 apps/mcp 复刻判定。
//
// @experimental CUS-08-01 §7.4
import {
  approxApcaLc,
  contrastRatio,
  contrastStatus,
  createBrandProfile,
  deltaE2000,
  deltaE76,
  deltaE94,
  evaluateDirtyZone,
  hexToOklch,
  isInGamut,
  oklchToRgb,
  parseHex,
  relativeLuminance,
  rgbToHex,
} from "@cus/color";
import type { ContrastStatus, DeltaE94Application } from "@cus/color";
import { DELTA_E94_APPLICATIONS } from "@cus/color";
import type { Lab, LCh, Oklab, RGB, XYZ } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface ColorContrastDTO {
  /** 背景色（原样回显入参）。 */
  against: string;
  /** 渲染后背景 hex（用于对齐页面显示口径）。 */
  backgroundHex: string;
  ratio: number;
  status: ContrastStatus;
  /** APCA Lc 近似值（工程近似，非 APCA 1.0 完整实现）。 */
  apcaLc: number;
  /** 与参考色的 CIEDE2000 / CIE76 / CIE94（§6.7 要求的 `deltaE2000`）。 */
  deltaE2000: number;
  deltaE76: number;
  deltaE94: number;
  /** ΔE94 所用的补偿参数（不对称度量，需显式回显口径）。 */
  deltaE94Application: DeltaE94Application;
}

/** 全空间坐标（§6.7 `spaces`）：由 `createBrandProfile` 一次性给出，不在调用侧换算。 */
export interface ColorSpacesDTO {
  lab: Lab;
  lch: LCh;
  xyz: XYZ;
  oklab: Oklab;
  /** 原始输入的空间标识。 */
  source: string;
}

export interface AnalyzedColorDTO {
  /** 归一化后的 `#rrggbb`。 */
  hex: string;
  /** 设计值（OKLCH），h 在 achromatic 时为 null。 */
  oklch: { l: number; c: number; h: number | null };
  /** 归一化后的 sRGB 分量（0–1）。 */
  rgb: RGB;
  /** 255 量纲整数分量，便于宿主直接消费。 */
  rgb255: { r: number; g: number; b: number };
  alpha: number;
  /** WCAG 相对亮度（0–1）。 */
  luminance: number;
  inSrgb: boolean;
  inDisplayP3: boolean;
  dirtyZone: {
    status: ReturnType<typeof evaluateDirtyZone>["status"];
    risk: number;
    reasons: ReturnType<typeof evaluateDirtyZone>["reasons"];
  };
  /** 传入 `against` 时给出的对比度指标。 */
  contrast?: ColorContrastDTO;
  /** `withSpaces: true` 时附带的 Lab/LCh/XYZ/OKLab 坐标。 */
  spaces?: ColorSpacesDTO;
}

/** 入参开关（与执行契约 `UseCaseRunOptions` 合并传递）。 */
export interface AnalyzeColorOptions {
  /** 是否附带全空间坐标（§6.7 `spaces`）。 */
  withSpaces?: boolean;
  /** ΔE94 补偿参数，默认 `graphic-arts`（页面显示口径）。 */
  deltaE94Application?: DeltaE94Application;
}

/**
 * 解析单个颜色。
 *
 * `against` 允许为空；非法 hex 由 `parseHex` 抛 `ColorError`，经 `runGuarded`
 * 归一化为 `CUS.color.*`，不跨包边界抛裸异常。
 */
export function analyzeColor(
  hex: string,
  against?: string,
  options: AnalyzeColorOptions & UseCaseRunOptions = {},
): Result<AnalyzedColorDTO, CUSError> {
  return runGuarded(
    "color",
    () => {
      const rgba = parseHex(hex);
      const oklch = hexToOklch(hex);
      const rgb = oklchToRgb(oklch, "srgb");
      const dto: AnalyzedColorDTO = {
        hex: rgbToHex({ r: rgba.r, g: rgba.g, b: rgba.b }),
        oklch,
        rgb,
        rgb255: {
          r: Math.round(rgba.r),
          g: Math.round(rgba.g),
          b: Math.round(rgba.b),
        },
        alpha: rgba.alpha ?? 1,
        luminance: relativeLuminance(rgb),
        inSrgb: isInGamut(rgb),
        inDisplayP3: isInGamut(oklchToRgb(oklch, "display-p3")),
        dirtyZone: evaluateDirtyZone({ l: oklch.l, c: oklch.c, h: oklch.h ?? 0 }),
      };
      if (against !== undefined) {
        const bg = parseHex(against);
        const bgHex = rgbToHex({ r: bg.r, g: bg.g, b: bg.b });
        const ratio = contrastRatio(dto.hex, bgHex);
        const self = createBrandProfile(dto.hex);
        const ref = createBrandProfile(bgHex);
        const deltaE94Application = options.deltaE94Application ?? DELTA_E94_APPLICATIONS[0];
        dto.contrast = {
          against,
          backgroundHex: bgHex,
          ratio,
          status: contrastStatus(ratio),
          apcaLc: approxApcaLc(oklch.l, hexToOklch(bgHex).l),
          deltaE2000: deltaE2000(self.lab, ref.lab),
          deltaE76: deltaE76(self.lab, ref.lab),
          deltaE94: deltaE94(self.lab, ref.lab, deltaE94Application),
          deltaE94Application,
        };
      }
      if (options.withSpaces) {
        const profile = createBrandProfile(dto.hex);
        dto.spaces = {
          lab: { ...profile.lab },
          lch: { ...profile.lch },
          xyz: { ...profile.xyz },
          oklab: { ...profile.oklab },
          source: profile.source,
        };
      }
      return dto;
    },
    options,
  );
}
