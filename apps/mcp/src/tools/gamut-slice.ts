// @cus/mcp-server —— `cus_gamut_slice`（§6.4-15 / §6.7）
//
// 对应页面能力：Gamut 体积的 L/a/b 切面浏览。
// 点集解码一律走 `@cus/core` 的 `slicePointAt`（经 `projectVolumeResult`），
// 本层不解析 TypedArray；`area` / `maxChromaAtL` 复用边界用例的既有采样结果。
import { boundaryAreaAtL, sliceGamut, type GamutKey, type SliceDefinition } from "@cus/application";
import { z } from "zod";
import { projectVolumeResult } from "../adapters/projections.ts";
import { gamutKeySchema, sliceAxisSchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema } from "./define-tool.ts";

/** 切面分辨率上限：`resolution²` 即点数，64² = 4096 与页面同一量级。 */
export const MAX_SLICE_RESOLUTION = 64;
/** §6.7：折线默认返回 256 点，高于通用 limit 上限，故本 tool 单独放宽。 */
export const SLICE_POLYLINE_LIMIT = 256;

const pointSchema = z.object({
  index: z.number().int(),
  lab: recordSchema,
  oklch: recordSchema,
  displayColor: recordSchema,
  gamut: recordSchema,
  dirtyZone: z.string(),
});

export const gamutSliceTool = defineTool({
  name: "cus_gamut_slice",
  title: "色域切面采样",
  description:
    `在 OKLab 空间沿 L / a / b 任一轴取一张切面并采样，返回域内与脏区计数、切面极值（maxChroma 即该 L 上的最大色度）与折线点集分页。L 切面额外给出边界折线围成面积。resolution 上限 ${MAX_SLICE_RESOLUTION}。`,
  readOnly: true,
  input: z.object({
    axis: sliceAxisSchema.describe("切片轴"),
    value: z.number().min(-1).max(1).describe("切片位置（OKLab 归一化坐标）"),
    resolution: z.number().int().min(2).max(MAX_SLICE_RESOLUTION).optional().describe(`网格边长，默认 32，上限 ${MAX_SLICE_RESOLUTION}`),
    space: gamutKeySchema.optional().describe("计算面积/极值所用的目标色域，默认 srgb"),
    limit: limitField.describe(`折线点数（默认 ${SLICE_POLYLINE_LIMIT}，上限 200 由通用 limit 封顶）`),
    offset: offsetField,
  }),
  output: z.object({
    axis: z.string(),
    value: z.number(),
    resolution: z.number().int(),
    pointCount: z.number().int(),
    counts: z.object({ gamut: recordSchema, dirtyZone: recordSchema }),
    extrema: z.object({ maxChroma: z.number(), maxL: z.number(), minL: z.number() }),
    maxChromaAtL: z.number().nullable(),
    area: z.number().nullable(),
    polyline: pagedSchema(pointSchema),
  }),
  run: (ctx, args) => {
    const axis = args.axis as SliceDefinition["axis"];
    const value = Number(args.value);
    const resolution = typeof args.resolution === "number" ? args.resolution : 32;
    const slice: SliceDefinition = { axis, value };

    const result = sliceGamut(slice, resolution, ctx.runOptions);
    if (!result.ok) return result;
    const projected = projectVolumeResult(result.value, "slice", {
      limit: typeof args.limit === "number" ? args.limit : SLICE_POLYLINE_LIMIT,
      maxLimit: SLICE_POLYLINE_LIMIT,
      ...(typeof args.offset === "number" ? { offset: args.offset } : {}),
    });

    // 只有 L 切面对应页面那张「色相-色度」边界折线，面积对其余两轴无意义。
    let area: number | null = null;
    if (axis === "L") {
      const boundary = boundaryAreaAtL(value, (args.space as GamutKey | undefined) ?? "srgb", {}, ctx.runOptions);
      if (!boundary.ok) return boundary;
      area = boundary.value.area;
    }
    return {
      structured: {
        axis,
        value,
        resolution,
        pointCount: projected.pointCount,
        counts: projected.counts,
        extrema: projected.extrema,
        maxChromaAtL: axis === "L" ? projected.extrema.maxChroma : null,
        area,
        polyline: projected.points as never,
      },
      summary: `${axis}=${value.toFixed(3)} 切面 ${projected.pointCount} 点，maxChroma=${projected.extrema.maxChroma.toFixed(4)}${area === null ? "" : `，面积=${area.toFixed(4)}`}`,
    };
  },
});
