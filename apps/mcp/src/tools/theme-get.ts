// cus_theme_get —— 读取会话主题的投影（Phase 1）
//
// 页面的主题总览同时显示摘要与三组 token。MCP 侧默认只回摘要，
// token 需要显式 `includeTokens`，且必过投影层的分页（§9：不允许一次回全量）。
import { THEME_MODES, type ThemeMode } from "@cus/application";
import { z } from "zod";
import { projectTokens, themeSummary, type TokensProjection } from "../adapters/projections.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema, themeIdField } from "./define-tool.ts";

const primitiveSchema = z.object({
  name: z.string(),
  hex: z.string(),
  rgb: recordSchema,
  oklch: recordSchema.nullable(),
  lch: recordSchema,
  chromaReduction: z.number(),
  outputs: recordSchema,
});

const semanticSchema = z.object({
  name: z.string(),
  ref: z.string(),
  role: z.string(),
  state: z.string(),
  intent: z.string().optional(),
});

const componentSchema = z.object({ name: z.string(), ref: z.string() });

/** 三组 token 的分页投影（其他 tool 复用同一形状）。 */
export const tokensProjectionSchema = z.object({
  primitive: pagedSchema(primitiveSchema),
  semantic: pagedSchema(semanticSchema),
  component: pagedSchema(componentSchema),
});

function asProjection(value: TokensProjection | null): Record<string, unknown> | null {
  return value as unknown as Record<string, unknown> | null;
}

export const themeGetTool = defineTool({
  name: "cus_theme_get",
  title: "读取主题",
  description:
    "读取会话内已生成主题的摘要（品牌色、验证状态、各模式 token 计数）；设置 includeTokens 可按模式返回分页后的 primitive/semantic/component token 投影。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    mode: z.enum(THEME_MODES).optional().describe("要读取 token 的模式；省略则不回 token"),
    includeTokens: z.boolean().optional().describe("是否返回 token 投影（需同时指定 mode）"),
    prefix: z.string().min(1).max(40).optional().describe("按 token 名前缀过滤，如 brand / neutral"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    themeId: z.string(),
    generation: z.number().int(),
    summary: recordSchema,
    mode: z.string().nullable(),
    tokens: tokensProjectionSchema.nullable(),
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const mode = typeof args.mode === "string" ? (args.mode as ThemeMode) : undefined;
    const wantTokens = args.includeTokens === true && mode !== undefined;
    const tokens = wantTokens
      ? asProjection(
          projectTokens(entry.theme.theme[mode!], {
            limit: typeof args.limit === "number" ? args.limit : undefined,
            offset: typeof args.offset === "number" ? args.offset : undefined,
            prefix: typeof args.prefix === "string" ? args.prefix : undefined,
          }),
        )
      : null;
    const summary = themeSummary(entry.theme);
    return {
      structured: {
        themeId: entry.id,
        generation: entry.generation,
        summary,
        mode: mode ?? null,
        tokens,
      },
      summary: `主题 ${entry.id}（第 ${entry.generation} 代）：验证 ${summary.validationStatus}${mode ? `，${mode} token ${tokens ? "已投影" : "未请求"}` : ""}`,
    };
  },
});
