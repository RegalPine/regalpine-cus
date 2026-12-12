// cus_theme_preview —— 拖动即时预览（Phase 2）
//
// 对应页面「拖动品牌色时的即时刷新」：走 `previewTheme`（createTheme），跳过内建校验，
// 因此比 cus_theme_generate 快一个量级，适合 Agent 反复试色。
// D14 硬约束：返回体必须显式标 `validated: false`，持久化时也标 false，
// 后续 tool 不得把它的结论当作已校验结果引用。
import { previewTheme, type BrandInput, type ThemeOptions } from "@cus/application";
import { z } from "zod";
import { themeSummary } from "../adapters/projections.ts";
import { brandInputSchema } from "../schemas/brand.ts";
import { themeOptionsSchema } from "../schemas/theme-options.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

export const themePreviewTool = defineTool({
  name: "cus_theme_preview",
  title: "即时预览主题",
  description:
    "从品牌色快速预览主题（跳过校验，只跑生成链路），用于连续调参。返回 validated=false 与各层 token 计数，不回 token 全量。默认按 themeId 持久化到会话以便后续 tool 复用；该结果不可当作已校验结论引用。",
  input: z.object({
    brand: brandInputSchema.describe("品牌色输入：CSS 颜色串，或 { lch: {...} } / { oklch: {...} } 坐标"),
    options: themeOptionsSchema.optional().describe("主题偏好（色度/对比度/中性/语义等档）；不含校验阈值"),
    persist: z.boolean().optional().describe("是否写入会话，默认 true"),
    themeId: z.string().min(1).max(64).optional().describe("指定会话槽位 id；同 id 覆盖会使代次递增并清空派生缓存"),
  }),
  output: z.object({
    themeId: z.string().nullable(),
    generation: z.number().int().nullable(),
    validated: z.literal(false),
    summary: recordSchema,
  }),
  run: (ctx, args) => {
    const options = (args.options ?? {}) as ThemeOptions;
    const result = previewTheme(args.brand as BrandInput, options, ctx.runOptions);
    if (!result.ok) return result;
    const persist = args.persist !== false;
    const requestedId = typeof args.themeId === "string" ? args.themeId : undefined;
    // 校验被跳过 → 结果没有 validation 字段，入库时必须标 validated=false（D14）。
    const entry = persist ? ctx.themes.put(result.value, requestedId, false) : undefined;
    const summary = themeSummary(entry ? entry.theme : result.value);
    return {
      structured: {
        themeId: entry?.id ?? null,
        generation: entry?.generation ?? null,
        validated: false as const,
        summary,
      },
      summary: `预览${entry ? `主题 ${entry.id}（第 ${entry.generation} 代）` : ""}完成：未校验（validated=false）`,
    };
  },
});
