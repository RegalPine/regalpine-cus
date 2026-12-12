/**
 * CUS-06-03 Accessibility：CVD (Color Vision Deficiency) 模拟——Machado 2009 线性变换矩阵。
 *
 * 由 apps/designer/lib/cvd-sim 沉淀至领域层（CUS-04/06 引擎职责重整），供评价与
 * Studio 复用；无 UI/框架依赖。
 *
 * 基于 Jorge Machado 硕士论文 "Colour Blindness: A Method for Simulation"，
 * 在 linear RGB 空间对颜色施加锥体细胞减损矩阵，产生色觉障碍视觉效果。
 *
 * References:
 *   - Machado, J. (2009). Colour Blindness: A Method for Simulation.
 *   - Brettel, H., Viénot, F. and Mollon, J.D. (1997).
 */

export type CVDType = "normal" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

/** CVD 类型运行时取值（供外部面构造 schema，禁止另写字面量）。 */
export const CVD_TYPES = ["normal", "protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const satisfies readonly CVDType[];

/** 3×3 矩阵，行优先排列。 */
export type Matrix3x3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

const IDENTITY: Matrix3x3 = [
  1, 0, 0,
  0, 1, 0,
  0, 0, 1,
];

/** Protanopia — L 锥体缺失 */
const PROTANOPIA: Matrix3x3 = [
  0.152280, 1.052583, -0.204863,
  0.114503, 0.786281, 0.099216,
  -0.003882, -0.048116, 1.051998,
];

/** Deuteranopia — M 锥体缺失 */
const DEUTERANOPIA: Matrix3x3 = [
  0.367322, 0.860646, -0.227968,
  0.280085, 0.672501, 0.047413,
  -0.011820, 0.042940, 0.968881,
];

/** Tritanopia — S 锥体缺失 */
const TRITANOPIA: Matrix3x3 = [
  1.255528, -0.076749, -0.178779,
  -0.078411, 0.930809, 0.147602,
  0.004733, 0.691367, 0.303900,
];

/** 按 severity (0–1) 在 identity 与 full 矩阵间线性插值。 */
function lerpMatrix(identity: Matrix3x3, full: Matrix3x3, amount: number): Matrix3x3 {
  const t = Math.max(0, Math.min(1, amount));
  return identity.map((v, i) => v + (full[i] - v) * t) as Matrix3x3;
}

/** 将 Matrix3x3 转为 SVG feColorMatrix 的 20 值空格分隔字符串。 */
export function matrixToFeColorMatrix(m: Matrix3x3): string {
  return [
    m[0], m[1], m[2], 0, 0,
    m[3], m[4], m[5], 0, 0,
    m[6], m[7], m[8], 0, 0,
  ].map((v) => (v === 0 ? "0" : v.toFixed(6))).join(" ");
}

/**
 * 获取指定 CVD 类型的 feColorMatrix 属性值。
 * @param type 色觉缺陷类型
 * @param severity 严重程度 0–1，默认 1（全缺失）
 */
export function cvdFeColorMatrix(type: CVDType, severity = 1): string {
  if (type === "normal" || severity === 0) {
    return matrixToFeColorMatrix(IDENTITY);
  }
  if (type === "achromatopsia") {
    return [
      0.2126, 0.7152, 0.0722, 0, 0,
      0.2126, 0.7152, 0.0722, 0, 0,
      0.2126, 0.7152, 0.0722, 0, 0,
    ].map((v) => v.toFixed(6)).join(" ");
  }

  const full = type === "protanopia" ? PROTANOPIA
    : type === "deuteranopia" ? DEUTERANOPIA
    : TRITANOPIA;

  return matrixToFeColorMatrix(lerpMatrix(IDENTITY, full, severity));
}

/**
 * 获取可直接用于 CSS `filter` 属性的 SVG 滤镜 data-URI。
 */
export function cvdFilterCSS(type: CVDType, severity = 1): string {
  if (type === "normal" || severity === 0) return "none";
  const values = cvdFeColorMatrix(type, severity);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><filter id="cvd"><feColorMatrix type="matrix" values="${values}" /></filter></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}#cvd")`;
}

/**
 * `lowlight` 模式的 CSS 滤镜（源 `ContrastMatrixView` 内联常量）。
 *
 * 它不是标准色视障碍，无对应 Machado 矩阵，因此只能以 CSS 近似模拟低环环境；
 * 调用方须标 `simulated: false` 以免被当成矩阵模拟结果引用。
 */
export const LOWLIGHT_CSS_FILTER = "brightness(0.6) contrast(1.3)";

/** 页面 CVD 模拟器全量可选模式（5 个标准 CVD + lowlight）。 */
export type CvdSimulationMode = CVDType | "lowlight";

/** 枚举单一来源：designer 下拉与 MCP `cus_cvd_simulate` 共用。 */
export const CVD_SIMULATION_MODES = [
  ...CVD_TYPES,
  "lowlight",
] as const satisfies readonly CvdSimulationMode[];

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hexToRgb01(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.substring(0, 2), 16) / 255,
    parseInt(h.substring(2, 4), 16) / 255,
    parseInt(h.substring(4, 6), 16) / 255,
  ];
}

function rgb01ToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * 对单个 sRGB hex 颜色做 CVD 模拟，返回模拟后的 hex 颜色。
 * 流程：hex → sRGB [0,1] → linear RGB → 矩阵变换 → clamp → sRGB → hex。
 */
export function simulateCVDColor(hex: string, type: CVDType, severity = 1): string {
  if (type === "normal" || severity === 0) return hex;

  const [r, g, b] = hexToRgb01(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  if (type === "achromatopsia") {
    const y = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    const sy = linearToSrgb(y);
    return rgb01ToHex(sy, sy, sy);
  }

  const full = type === "protanopia" ? PROTANOPIA
    : type === "deuteranopia" ? DEUTERANOPIA
    : TRITANOPIA;
  const m = lerpMatrix(IDENTITY, full, severity);

  const outR = clamp01(m[0] * lr + m[1] * lg + m[2] * lb);
  const outG = clamp01(m[3] * lr + m[4] * lg + m[5] * lb);
  const outB = clamp01(m[6] * lr + m[7] * lg + m[8] * lb);

  return rgb01ToHex(linearToSrgb(outR), linearToSrgb(outG), linearToSrgb(outB));
}
