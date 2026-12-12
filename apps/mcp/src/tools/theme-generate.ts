// cus_theme_generate —— 生成主题并写入会话（Phase 1）
//
// 页面里「生成主题」是一次有状态操作（结果落在 zustand store）；MCP 侧对应
// `ThemeSessionStore`：返回 themeId 供后续 tool 引用，同时只回摘要而不回整份主题，
// 避免把上百 KB 的 token 灌进模型上下文。
import { generateTheme, type BrandInput, type ThemeOptions, type ValidationOptions } from "@cus/application";
import { z } from "zod";
import { brandInputSchema } from "../schemas/brand.ts";
import { generateOptionsSchema } from "../schemas/theme-options.ts";
import { themeSummary } from "../adapters/projections.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

export const themeGenerateTool = defineTool({
  name: "cus_theme_generate",
  title: "生成主题",
  description:
    "从品牌色生成完整主题（含 light/dark 两套 token）并附带内建质量验证报告，结果存入当前会话并返回 themeId。后续 tool 用 themeId 引用，无需回传主题本体。",
  input: z.object({
    brand: brandInputSchema.describe("品牌色输入：CSS 颜色串，或 { lch: {...} } / { oklch: {...} } 坐标"),
    options: generateOptionsSchema.optional().describe("主题偏好与校验阈值；全部可省略"),
    themeId: z
      .string()
      .min(1)
      .max(64)
      .optional()
      .describe("指定会话槽位 id；同 id 覆盖会使代次递增并清空该主题的派生缓存"),
  }),
  output: z.object({
    themeId: z.string(),
    generation: z.number().int(),
    summary: recordSchema,
  }),
  run: (ctx, args) => {
    const options = (args.options ?? {}) as ThemeOptions & ValidationOptions;
    const result = generateTheme(args.brand as BrandInput, options, ctx.runOptions);
    if (!result.ok) return result;
    const requestedId = typeof args.themeId === "string" ? args.themeId : undefined;
    const entry = ctx.themes.put(result.value, requestedId);
    const summary = themeSummary(entry.theme);
    const status = summary.validationStatus;
    return {
      structured: {
        themeId: entry.id,
        generation: entry.generation,
        summary,
      },
      summary: `主题 ${entry.id}（第 ${entry.generation} 代）生成完成，验证 ${status}`,
    };
  },
});
