// cus_brand_analyze —— 品牌色画像解析（Phase 1，纯计算无副作用）
//
// 对应页面能力：品牌色输入框 → 画像摘要。零算法，直接转发 `analyzeBrand`。
import { analyzeBrand, type BrandInput } from "@cus/application";
import { z } from "zod";
import { brandInputSchema } from "../schemas/brand.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

const brandProfileSchema = z.object({
  hex: z.string(),
  source: z.string(),
  alpha: z.number(),
  rgb: recordSchema,
  oklch: recordSchema,
  lab: recordSchema,
  lch: recordSchema,
});

export const brandAnalyzeTool = defineTool({
  name: "cus_brand_analyze",
  title: "解析品牌色",
  description:
    "把 CSS 颜色字符串（hex/rgb/hsl/颜色名）或 lch/oklch 坐标解析为标准化品牌画像：十六进制、RGB、Lab、LCh、OKLCH 与不透明度。只做解析与换算，不生成主题。",
  readOnly: true,
  input: z.object({
    brand: brandInputSchema.describe("品牌色输入：CSS 颜色串，或 { lch: {...} } / { oklch: {...} } 坐标"),
  }),
  output: z.object({ brand: brandProfileSchema }),
  run: (ctx, args) => {
    const result = analyzeBrand(args.brand as BrandInput, ctx.runOptions);
    if (!result.ok) return result;
    const p = result.value;
    return {
      structured: {
        brand: {
          hex: p.hex,
          source: p.source,
          alpha: p.alpha,
          rgb: { ...p.rgb },
          oklch: { ...p.oklch },
          lab: { ...p.lab },
          lch: { ...p.lch },
        },
      },
      summary: `品牌色 ${p.hex}（source=${p.source}, alpha=${p.alpha}）`,
    };
  },
});
