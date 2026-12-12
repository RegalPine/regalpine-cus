// @cus/mcp-server —— 品牌输入 schema（§8）
//
// 形状严格对齐领域类型 `BrandInput`（packages/core/src/index.ts）：
// `string | { lch: LCh; alpha?: number } | { oklch: OKLCH; alpha?: number }`，
// 其中 `LCh` / `OKLCH` 的 `h` 允许 `null`（无彩色）。此处只做入参校验，不做换算。
import { z } from "zod";

/** CIELCh 坐标：l∈[0,100]，c/h 为大尺度值（h 可为 null 表示无彩）。 */
const lchSchema = z.object({
  l: z.number().min(0).max(100),
  c: z.number(),
  h: z.number().nullable(),
});

/** OKLCH 坐标：l∈[0,100]（与领域定义同尺度），c/h 为 OKLCH 量纲。 */
const oklchSchema = z.object({
  l: z.number().min(0).max(100),
  c: z.number(),
  h: z.number().nullable(),
});

const alpha = z.number().min(0).max(1);

/** CSS 颜色字符串：hex / rgb() / hsl() / 颜色名，交由领域解析器判定有效性。 */
export const cssColorSchema = z.string().min(1).max(64);

/** 品牌输入（对应 `BrandInput`）。 */
export const brandInputSchema = z.union([
  cssColorSchema,
  z.object({ lch: lchSchema, alpha: alpha.optional() }),
  z.object({ oklch: oklchSchema, alpha: alpha.optional() }),
]);
