// cus_theme_tonal —— 色调层次分析（Phase 2）
//
// 对应页面「色调层次」视图。`analyzeTonalProfile` 返回 `TonalProfileView`
// （entries / profiles / hierarchy），其中 profiles 以分析对象 id 为键、
// 每个都含全部成员色，直接回传会超预算 —— 因此默认只回 Range/Distribution/Proportion
// 三元组，成员清单需显式 includeMembers 并按 limit 分页。
import { analyzeTonalProfile, THEME_MODES, type ThemeMode } from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema, themeIdField } from "./define-tool.ts";

export const themeTonalTool = defineTool({
  name: "cus_theme_tonal",
  title: "色调层次分析",
  description:
    "分析会话主题的色调层次结构：每个分析对象给出明度跨度（Range）、明度分布（Distribution）、面积比例（Proportion），另给出按语义角色分组排序的层次阶梯（hierarchy）。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    mode: z.enum(THEME_MODES).optional().describe("分析哪一套模式；省略即用主题的主模式"),
    weights: z
      .record(z.string(), z.number().min(0).max(1))
      .optional()
      .describe("按层次标识覆盖成员面积权重（键为层次 id，值为 0~1）"),
    includeMembers: z.boolean().optional().describe("是否回传成员色清单，默认 false（清单可达上百项）"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    themeId: z.string(),
    mode: z.enum(THEME_MODES),
    entryCount: z.number().int(),
    profiles: pagedSchema(
      z.object({
        id: z.string(),
        role: z.string(),
        mode: z.enum(THEME_MODES).nullable(),
        memberCount: z.number().int(),
        range: recordSchema,
        distribution: recordSchema,
        proportion: recordSchema,
        members: z.array(recordSchema),
      }),
    ),
    hierarchy: pagedSchema(
      z.object({
        tokenId: z.string(),
        role: z.string(),
        group: z.string(),
        lightness: z.number(),
        rank: z.number().int(),
      }),
    ),
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const options: { mode?: ThemeMode; weights?: Readonly<Record<string, number>> } = {};
    if (typeof args.mode === "string") options.mode = args.mode as ThemeMode;
    if (args.weights && typeof args.weights === "object") {
      options.weights = args.weights as Readonly<Record<string, number>>;
    }
    const result = analyzeTonalProfile(entry.theme, options, ctx.runOptions);
    if (!result.ok) return result;
    const view = result.value;
    const includeMembers = args.includeMembers === true;
    const rows = view.entries.map((item) => {
      const dto = view.profiles[item.id];
      return {
        id: item.id,
        role: item.role,
        mode: item.mode ?? null,
        memberCount: dto?.members.length ?? 0,
        range: dto ? { ...dto.range } : {},
        distribution: dto
          ? { buckets: dto.distribution.buckets, counts: dto.distribution.counts }
          : {},
        proportion: dto ? { ratios: dto.proportion.ratios, normalized: dto.proportion.normalized } : {},
        members:
          includeMembers && dto
            ? dto.members.slice(0, 50).map((member) => ({
                id: member.id,
                ...(member.role !== undefined ? { role: member.role } : {}),
                ...(member.step !== undefined ? { step: member.step } : {}),
                oklch: member.color.oklch,
              }))
            : [],
      };
    });
    return {
      structured: {
        themeId: entry.id,
        mode: view.mode,
        entryCount: view.entries.length,
        profiles: paginate(rows, args.limit as number | undefined, args.offset as number | undefined),
        hierarchy: paginate(
          view.hierarchy.map((item) => ({
            tokenId: item.tokenId,
            role: item.role,
            group: item.group,
            lightness: item.lightness,
            rank: item.rank,
          })),
          args.limit as number | undefined,
          args.offset as number | undefined,
        ),
      },
      summary: `主题 ${entry.id}（${view.mode}）色调分析：${view.entries.length} 个分析对象，层次 ${view.hierarchy.length} 级`,
    };
  },
});
