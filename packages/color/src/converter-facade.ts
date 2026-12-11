/**
 * CUS-IMPLEMENTATION-01 §14：ColorConverter 多态转换接口。
 *
 * 提供规范定义的多态颜色转换 facade：接收 `Color { space, coordinates }`，
 * 根据 `space` 字段分发到对应的底层转换函数。
 */
import type {
  Color,
  ColorSpace,
  OklchColor,
  XYZ,
  Lab,
  LCh,
  Oklab,
  OKLCH,
  RGB,
} from "@cus/core";
import { rgbToXyz, xyzToRgb } from "./xyz";
import { xyzToLab, labToXyz } from "./lab";
import { labToLch, lchToLab } from "./lch";
import {
  xyzToOklab,
  oklabToXyz,
  oklabToOklch,
  oklchToOklab,
  oklchToRgb,
} from "./oklab";

/**
 * 规范 §14 多态转换接口。
 * 每个方法接收规范 Color 类型并按 space 字段分发。
 */
export interface ColorConverterFacade {
  toXYZ(color: Color): XYZ;
  toLab(color: Color): Lab;
  toLch(color: Color): LCh;
  toOklab(color: Color): Oklab;
  toOklch(color: Color): OKLCH;
  fromOklch(color: OklchColor, target: ColorSpace): Color;
}

// ─── 内部辅助：从 Color 提取各空间坐标 ──────────────────────────────────────

function colorToRgb(color: Color): RGB {
  switch (color.space) {
    case "srgb":
    case "display-p3":
      return { r: color.coordinates[0], g: color.coordinates[1], b: color.coordinates[2] };
    case "xyz-d65":
      return xyzToRgb({ x: color.coordinates[0], y: color.coordinates[1], z: color.coordinates[2] });
    case "lab": {
      const xyz = labToXyz({ l: color.coordinates[0], a: color.coordinates[1], b: color.coordinates[2] });
      return xyzToRgb(xyz);
    }
    case "lch": {
      const lab = lchToLab({ l: color.coordinates[0], c: color.coordinates[1], h: color.coordinates[2] });
      return xyzToRgb(labToXyz(lab));
    }
    case "oklab": {
      const xyz = oklabToXyz({ l: color.coordinates[0], a: color.coordinates[1], b: color.coordinates[2] });
      return xyzToRgb(xyz);
    }
    case "oklch": {
      const rgb = oklchToRgb({ l: color.coordinates[0], c: color.coordinates[1], h: color.coordinates[2] });
      return rgb;
    }
    default:
      throw new Error(`Unsupported color space: ${color.space}`);
  }
}

function colorToXyz(color: Color): XYZ {
  const rgb = colorToRgb(color);
  return rgbToXyz(rgb);
}

function colorToLab(color: Color): Lab {
  return xyzToLab(colorToXyz(color));
}

function colorToLch(color: Color): LCh {
  return labToLch(colorToLab(color));
}

function colorToOklab(color: Color): Oklab {
  return xyzToOklab(colorToXyz(color));
}

function colorToOklch(color: Color): OKLCH {
  return oklabToOklch(colorToOklab(color));
}

// ─── fromOklch：从 OklchColor 转换到目标空间 ────────────────────────────────

function fromOklch(color: OklchColor, target: ColorSpace): Color {
  const oklch: OKLCH = { l: color.l, c: color.c, h: color.h };
  switch (target) {
    case "oklch":
      return { space: "oklch", coordinates: [oklch.l, oklch.c, oklch.h ?? 0] };
    case "oklab": {
      const oklab = oklchToOklab(oklch);
      return { space: "oklab", coordinates: [oklab.l, oklab.a, oklab.b] };
    }
    case "xyz-d65": {
      const xyz = oklabToXyz(oklchToOklab(oklch));
      return { space: "xyz-d65", coordinates: [xyz.x, xyz.y, xyz.z] };
    }
    case "lab": {
      const lab = xyzToLab(oklabToXyz(oklchToOklab(oklch)));
      return { space: "lab", coordinates: [lab.l, lab.a, lab.b] };
    }
    case "lch": {
      const lch = labToLch(xyzToLab(oklabToXyz(oklchToOklab(oklch))));
      return { space: "lch", coordinates: [lch.l, lch.c, lch.h ?? 0] };
    }
    case "srgb":
    case "display-p3": {
      const rgb = oklchToRgb(oklch, target);
      return { space: target, coordinates: [rgb.r, rgb.g, rgb.b] };
    }
    default:
      throw new Error(`Unsupported target space: ${target}`);
  }
}

// ─── 工厂函数 ────────────────────────────────────────────────────────────────

/**
 * 创建规范 §14 定义的多态颜色转换器。
 */
export function createColorConverter(): ColorConverterFacade {
  return {
    toXYZ: colorToXyz,
    toLab: colorToLab,
    toLch: colorToLch,
    toOklab: colorToOklab,
    toOklch: colorToOklch,
    fromOklch,
  };
}

// ─── 版本化记忆化转换（Phase 3.3：转换结果 LRU；clone-on-hit 防别名污染）────────

/**
 * 转换算法版本：数学定义变更时递增，作为缓存键的算法维度（CUS-04-04 §17.3）。
 */
export const COLOR_CONVERTER_VERSION = "1.0.0";

function rgbKey(prefix: string, color: Color | OklchColor): string {
  if ("space" in color) return `${prefix}|${color.space}|${color.coordinates.join(",")}`;
  return `${prefix}|oklch|${color.l},${color.c},${color.h ?? 0}`;
}

/**
 * 创建带 LRU 记忆化的转换器。纯数学转换 → 相同输入恒等输出；
 * 命中时返回结构化克隆，避免调用方修改结果污染缓存（别名安全）。
 * 不改变默认 createColorConverter 的行为，属 opt-in 加速（无基线不强启）。
 */
export function createMemoizedColorConverter(
  capacity = 512,
  version = COLOR_CONVERTER_VERSION,
): ColorConverterFacade {
  const base = createColorConverter();
  const cache = new Map<string, unknown>();
  const touch = <T>(key: string, compute: () => T): T => {
    if (cache.has(key)) {
      const hit = cache.get(key) as T;
      cache.delete(key);
      cache.set(key, hit);
      return structuredClone(hit);
    }
    const value = compute();
    cache.set(key, value);
    if (cache.size > capacity) {
      const oldest = cache.keys().next().value as string;
      cache.delete(oldest);
    }
    return structuredClone(value);
  };
  const memo =
    (prefix: string, fn: (c: Color) => unknown) =>
    (c: Color) =>
      touch(`v:${version}|${prefix}|${rgbKey("c", c)}`, () => fn(c));
  return {
    toXYZ: memo("xyz", base.toXYZ) as ColorConverterFacade["toXYZ"],
    toLab: memo("lab", base.toLab) as ColorConverterFacade["toLab"],
    toLch: memo("lch", base.toLch) as ColorConverterFacade["toLch"],
    toOklab: memo("oklab", base.toOklab) as ColorConverterFacade["toOklab"],
    toOklch: memo("oklch", base.toOklch) as ColorConverterFacade["toOklch"],
    fromOklch: (color, target) =>
      touch(
        `v:${version}|from|${target}|${color.l},${color.c},${color.h ?? 0}`,
        () => base.fromOklch(color, target),
      ),
  };
}
