// @cus/mcp-server —— `cus_color_analyze`（§6.4-13 / §6.7）
//
// 对应页面能力：颜色检查器（单色 → 全空间坐标 + 域内 + 脏区 + 对比度）。
// 零算法：直接转发 `analyzeColor`，`spaces` 由 `withSpaces` 开关控制体积。
import { analyzeColor } from "@cus/application";
import { z } from "zod";
import { colorInputSchema } from "../schemas/gamut.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

export const colorAnalyzeTool = defineTool({
  name: "cus_color_analyze",
  title: "分析单个颜色",
  description:
    "把一个 CSS 颜色解析为完整画像：归一化 hex、OKLCH/RGB 分量、相对亮度、sRGB/P3 域内判定、脏区评估；传 against 时追加对比度、APCA 近似与 ΔE2000/76/94。单对象返回，无分页。",
  readOnly: true,
  input: z.object({
    color: colorInputSchema.describe("待分析颜色"),
    reference: colorInputSchema.optional().describe("参考/背景色；省略则不计算对比度与 ΔE"),
    spaces: z.boolean().optional().describe("是否附带 Lab/LCh/XYZ/OKLab 全空间坐标（默认 false）"),
  }),
  output: z.object({
    color: z.object({
      hex: z.string(),
      oklch: recordSchema,
      rgb: recordSchema,
      rgb255: recordSchema,
      alpha: z.number(),
      luminance: z.number(),
      gamutStatus: z.object({ inSrgb: z.boolean(), inDisplayP3: z.boolean() }),
      dirtyZone: recordSchema,
      contrast: recordSchema.optional(),
      spaces: recordSchema.optional(),
    }),
  }),
  run: (ctx, args) => {
    const result = analyzeColor(
      String(args.color),
      typeof args.reference === "string" ? args.reference : undefined,
      { withSpaces: args.spaces === true, ...ctx.runOptions },
    );
    if (!result.ok) return result;
    const d = result.value;
    const structured = {
      color: {
        hex: d.hex,
        oklch: { ...d.oklch },
        rgb: { ...d.rgb },
        rgb255: { ...d.rgb255 },
        alpha: d.alpha,
        luminance: d.luminance,
        gamutStatus: { inSrgb: d.inSrgb, inDisplayP3: d.inDisplayP3 },
        dirtyZone: { ...d.dirtyZone },
        ...(d.contrast ? { contrast: { ...d.contrast } } : {}),
        ...(d.spaces ? { spaces: { ...d.spaces } } : {}),
      },
    };
    const contrast = d.contrast ? ` vs ${d.contrast.against}=${d.contrast.ratio.toFixed(2)}(${d.contrast.status})` : "";
    return {
      structured,
      summary: `${d.hex} L=${d.oklch.l.toFixed(3)} C=${d.oklch.c.toFixed(3)}${contrast} 脏区=${d.dirtyZone.status}`,
    };
  },
});
