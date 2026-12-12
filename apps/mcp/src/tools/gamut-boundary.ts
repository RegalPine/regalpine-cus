// @cus/mcp-server —— `cus_gamut_boundary`（§6.4-17 / §6.7）
//
// 对应页面能力：Gamut 面板的 2D Boundary Cut（逐色相最大色度折线）。
// 取点循环已下沉到 `@cus/color` 的 `sampleGamutBoundary`，本层只做步长换算与分页。
import { boundaryArea, gamutBoundary, MIN_BOUNDARY_HUE_STEP, type GamutKey } from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { gamutKeySchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, pagedSchema } from "./define-tool.ts";

/** §6.7：hueSteps 上限 720（0.5° 一步，再细无视觉意义且体积翻倍）。 */
export const MAX_BOUNDARY_HUE_STEPS = 720;

const sampleSchema = z.object({ hue: z.number(), maxC: z.number() });

export const gamutBoundaryTool = defineTool({
  name: "cus_gamut_boundary",
  title: "色域边界曲线",
  description:
    `在给定亮度 L 上逐色相采样目标色域可容纳的最大色度，返回折线点集（分页）、峰值与折线围成面积。hueSteps 上限 ${MAX_BOUNDARY_HUE_STEPS}，对应步长不小于 ${MIN_BOUNDARY_HUE_STEP}°。`,
  readOnly: true,
  input: z.object({
    l: z.number().min(0).max(1).describe("亮度 L（0–1 归一化）"),
    space: gamutKeySchema.optional().describe("目标色域，默认 srgb"),
    hueSteps: z.number().int().min(2).max(MAX_BOUNDARY_HUE_STEPS).optional().describe("色相采样数，默认 72（5° 一步，与页面一致）"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    l: z.number(),
    gamut: z.string(),
    hueStep: z.number(),
    peak: z.number(),
    area: z.number(),
    samples: pagedSchema(sampleSchema),
  }),
  run: (ctx, args) => {
    const hueSteps = typeof args.hueSteps === "number" ? args.hueSteps : Math.round(360 / 5);
    // 由「采样数」反推步长，并保证不小于领域侧认可的最小步长（避免 720 步以上顶穿响应上限）。
    const hueStep = Math.max(360 / hueSteps, MIN_BOUNDARY_HUE_STEP);
    const result = gamutBoundary(Number(args.l), (args.space as GamutKey | undefined) ?? "srgb", { hueStep }, ctx.runOptions);
    if (!result.ok) return result;
    const b = result.value;
    return {
      structured: {
        l: b.l,
        gamut: b.gamut,
        hueStep: b.hueStep,
        peak: b.peak,
        area: boundaryArea(b.samples),
        samples: paginate(b.samples, args.limit as number | undefined, args.offset as number | undefined) as never,
      },
      summary: `${b.gamut} @ L=${b.l.toFixed(3)}：${b.samples.length} 点（步长 ${b.hueStep.toFixed(2)}°），峰值 C=${b.peak.toFixed(4)}`,
    };
  },
});
