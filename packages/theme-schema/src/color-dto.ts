// CUS-08-02 §6.1–§6.3：色彩数据契约（DTO）。
// @experimental CUS-08-01 §7.4
import type { ColorSpace, OklchColor, RGBSpace } from "@cus/core";
import type { CUSError } from "./result";

/** 色彩空间标识（对齐 core 的 ColorSpace 集合）。 */
export type ColorSpaceId = ColorSpace;

/** 可传输色彩对象：以 OKLCH 为设计主表示，附带源空间与色域信息。 */
export interface ColorDTO {
  /** 设计空间表示（感知主空间）。 */
  oklch: OklchColor;
  /** 归一化 sRGB（0~1）。 */
  rgb?: { r: number; g: number; b: number; alpha?: number };
  /** 源空间标识。 */
  sourceSpace: ColorSpaceId;
  /** 可选 HEX（sRGB 8-bit）。 */
  hex?: string;
  /** 色域可表示性。 */
  gamut?: "in-gamut" | "out-of-gamut" | "near-boundary";
  /** 命中的输出目标色域。 */
  targetGamut?: RGBSpace;
}

/** 单次转换的输入/输出对照，携带色域映射信息。 */
export interface ColorConversionResult {
  from: ColorSpaceId;
  to: ColorSpaceId;
  input: ColorDTO;
  output: ColorDTO;
  /** 是否发生色域裁剪/映射。 */
  gamutMapped: boolean;
}

/** 转换接口契约（可被 color-engine 实现，CUS-08-02 §8.2）。 */
export interface ColorConverterContract {
  convert(color: ColorDTO, to: ColorSpaceId): ColorConversionResult;
  /** 失败以 Result 表达，不抛裸异常。 */
  safeConvert?(color: ColorDTO, to: ColorSpaceId): { ok: true; value: ColorConversionResult } | { ok: false; error: CUSError };
}
