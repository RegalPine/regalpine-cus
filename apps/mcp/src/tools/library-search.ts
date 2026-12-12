// @cus/mcp-server —— `cus_library_search`（§6.4-23 / §6.7）
//
// 对应页面能力：色彩库（1920 色预设）的搜索 / 色系筛选 / 去重 / 分组。
// 分组与家族计数全在 `@cus/palette/presets` 的既有实现里（页面 ColorLibrary 同源），
// 本层只负责「绝不一次回全量」：色项走 limit（默认 50 / 上限 200），组走分页。
import { searchPresetColors, type PresetSearchOptions } from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { presetSearchShape } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, recordSchema } from "./define-tool.ts";

const colorSchema = z.object({
  name: z.string(),
  hex: z.string(),
  group: z.string(),
  family: z.string(),
  l: z.number(),
  c: z.number(),
  h: z.number(),
});

export const librarySearchTool = defineTool({
  name: "cus_library_search",
  title: "搜索预设色彩库",
  description:
    "在内置预设库（1920 色 / 105 组）中按名称、hex、组标签与色系检索，可去重与只看收藏。返回命中总数（预算前）、按组结构（分页）与全库家族计数；色项走 limit（默认 50、上限 200）+ offset 续读，不会一次返回全量色。",
  readOnly: true,
  input: z
    .object({
      ...presetSearchShape,
      favorites: z.array(z.string().length(7)).max(200).optional().describe("只看收藏（大写 hex 集合）"),
      limit: limitField,
      offset: offsetField,
    })
    // `colorLimit` 是导出侧的预算口径；检索侧统一走 limit，不在同一 tool 里给两个重叠开关。
    .omit({ colorLimit: true }),
  output: z.object({
    filters: recordSchema,
    /** 命中总数（预算前），与全库 1920 色区分开。 */
    matched: z.number().int(),
    /** 本帧实际回传的色项数（≤ limit）。 */
    returned: z.number().int(),
    groupTotal: z.number().int(),
    truncated: z.boolean(),
    items: z.object({
      items: z.array(colorSchema),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
    groups: z.object({
      items: z.array(z.object({ id: z.string(), label: z.string(), colorCount: z.number().int() })),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
    familyCounts: recordSchema,
  }),
  run: (ctx, args) => {
    const take = typeof args.limit === "number" ? Math.min(Math.trunc(args.limit), 200) : 50;
    // 域侧不带 colorLimit：先拿「命中总数」再在本层分页。预算只作用于响应体，
    // 不能让 `matched` 反影截断后的条数（否则调用方无法知道还要续读多少）。
    const options: PresetSearchOptions = {
      ...(typeof args.query === "string" ? { query: args.query } : {}),
      ...(typeof args.family === "string" ? { family: args.family as PresetSearchOptions["family"] } : {}),
      ...(Array.isArray(args.favorites) ? { favorites: args.favorites as string[] } : {}),
      ...(typeof args.dedupe === "boolean" ? { dedupe: args.dedupe } : {}),
      ...(typeof args.groupLimit === "number" ? { groupLimit: args.groupLimit } : {}),
    };
    const result = searchPresetColors(options, ctx.runOptions);
    if (!result.ok) return result;
    const r = result.value;
    const flat = r.groups.flatMap((group) => group.colors);
    const items = paginate(flat, take, args.offset as number | undefined);
    const groups = paginate(
      r.groups.map((group) => ({ id: group.id, label: group.label, colorCount: group.colors.length })),
      take,
      0,
    );
    return {
      structured: {
        filters: { ...options, limit: take } as unknown as Record<string, unknown>,
        matched: flat.length,
        returned: items.items.length,
        groupTotal: r.groupTotal,
        truncated: flat.length > items.items.length,
        items: items as never,
        groups: groups as never,
        familyCounts: r.familyCounts as unknown as Record<string, unknown>,
      },
      summary: `命中 ${flat.length} 色 / ${r.groups.length} 组，本帧回 ${items.items.length} 色${flat.length > items.items.length ? "（可传 offset 续读）" : ""}`,
    };
  },
});
