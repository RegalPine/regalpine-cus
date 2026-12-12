// @cus/mcp-server —— `cus_gamut_sample`（§6.4-14 / §6.7）
//
// 对应页面能力：Gamut 体积视图的三维采样（页面靠 Worker + RAF 扛，MCP 单进程）。
// 替代机制（§Step5）：① 点数预算前置估算 + 分辨率硬上限 25；② 取消信号透传；
// ③ 默认只回摘要 + 前 N 点，TypedArray 走 base64 且需显式 includeArrays。
import {
  estimateVolumePoints,
  MAX_VOLUME_POINTS,
  OKLAB_BOUNDS,
  sampleGamut,
  type VolumeSampleConfig,
} from "@cus/application";
import { z } from "zod";
import { projectVolumeResult } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { gamutKeySchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema } from "./define-tool.ts";

/** §6.7 / 计划结论：分辨率硬上限 25（33³ 逼近 1 s 且 948 KB 顶穿响应上限）。 */
export const MAX_SAMPLE_RESOLUTION = 25;
/** 默认分辨率，与页面 `.cube` 导出的 17 同源。 */
export const DEFAULT_SAMPLE_RESOLUTION = 17;

const pointSchema = z.object({
  index: z.number().int(),
  lab: recordSchema,
  oklch: recordSchema,
  displayColor: recordSchema,
  gamut: recordSchema,
  dirtyZone: z.string(),
});

export const gamutSampleTool = defineTool({
  name: "cus_gamut_sample",
  title: "色域体积采样",
  description:
    `在 OKLab 空间按分辨率采样色域体积，返回边界框、域内/脏区计数、极值与点集分页。分辨率 ${DEFAULT_SAMPLE_RESOLUTION} 为默认（与 .cube 导出同值），硬上限 ${MAX_SAMPLE_RESOLUTION}；预估点数超过 ${MAX_VOLUME_POINTS} 直接拒绝并提示降档。原始 TypedArray 需显式 includeArrays（base64）。`,
  readOnly: true,
  input: z.object({
    resolution: z.number().int().min(2).max(MAX_SAMPLE_RESOLUTION).optional().describe(`各轴采样数，默认 ${DEFAULT_SAMPLE_RESOLUTION}`),
    space: gamutKeySchema.optional().describe("边界判定目标色域；省略则 srgb + display-p3 都判"),
    adaptive: z.boolean().optional().describe("边界附近自适应细化，默认 true"),
    refinementLevels: z.number().int().min(0).max(2).optional().describe("细化层数，默认 1"),
    limit: limitField,
    offset: offsetField,
    includeArrays: z.boolean().optional().describe("是否附带 base64 编码的原始缓冲（默认 false，体积大）"),
  }),
  output: z.object({
    bounds: recordSchema,
    resolution: z.number().int(),
    estimatedPoints: z.number().int(),
    pointCount: z.number().int(),
    counts: z.object({ gamut: recordSchema, dirtyZone: recordSchema }),
    extrema: recordSchema,
    points: pagedSchema(pointSchema),
    adaptiveDegraded: z.boolean(),
    arrays: recordSchema.optional(),
    arrayBytes: z.number().int().optional(),
  }),
  run: (ctx, args) => {
    const resolution = typeof args.resolution === "number" ? args.resolution : DEFAULT_SAMPLE_RESOLUTION;
    const levels = typeof args.refinementLevels === "number" ? args.refinementLevels : 1;
    const config: VolumeSampleConfig = {
      resolution,
      ...(typeof args.adaptive === "boolean" ? { adaptive: args.adaptive } : {}),
      ...(typeof args.refinementLevels === "number" ? { refinementLevels: args.refinementLevels } : {}),
      ...(typeof args.space === "string" ? { gamut: [args.space] as VolumeSampleConfig["gamut"] } : {}),
    };
    // 预算前置：先估算再计算，避免把 stdio 进程阻塞到宿主超时。
    let estimated = estimateVolumePoints(config);
    // 点数预算优先于自适应细化：细化会把点数翻倍，超预算时先关细化而不是直接拒请求，
    // 这样 `resolution=25`（15625 点）仍然可用，与 §Step5 的硬上限一致。
    let degraded = false;
    if (estimated > MAX_VOLUME_POINTS && (args.adaptive !== false || levels > 0)) {
      config.adaptive = false;
      delete config.refinementLevels;
      estimated = estimateVolumePoints(config);
      degraded = true;
    }
    if (estimated > MAX_VOLUME_POINTS) {
      const suggestion = Math.floor(Math.cbrt(MAX_VOLUME_POINTS));
      return {
        ok: false,
        error: mcpError("response-too-large", `预估点数 ${estimated} 超预算上限 ${MAX_VOLUME_POINTS}；请把 resolution 降到 ${Math.max(2, Math.min(suggestion, MAX_SAMPLE_RESOLUTION))} 以下`, {
          estimated,
          budget: MAX_VOLUME_POINTS,
          maxResolution: MAX_SAMPLE_RESOLUTION,
        }),
      };
    }

    const result = sampleGamut(config, ctx.runOptions);
    if (!result.ok) return result;
    const projected = projectVolumeResult(result.value.data, "volume", {
      ...(typeof args.limit === "number" ? { limit: args.limit } : {}),
      ...(typeof args.offset === "number" ? { offset: args.offset } : {}),
      ...(args.includeArrays === true ? { includeArrays: true } : {}),
    });
    return {
      structured: {
        bounds: { ...OKLAB_BOUNDS } as unknown as Record<string, unknown>,
        resolution,
        estimatedPoints: result.value.estimatedPoints,
        pointCount: projected.pointCount,
        counts: projected.counts,
        extrema: { ...projected.extrema } as unknown as Record<string, unknown>,
        points: projected.points as never,
        adaptiveDegraded: degraded,
        ...(projected.arrays ? { arrays: projected.arrays, arrayBytes: projected.arrayBytes ?? 0 } : {}),
      },
      summary: `resolution=${config.resolution} → ${projected.pointCount} 点（预估 ${result.value.estimatedPoints}${degraded ? "，已关闭自适应细化以守预算" : ""}）：${Object.entries(projected.counts.gamut).map(([k, v]) => `${k}=${v}`).join(" ")}`,
    };
  },
});
