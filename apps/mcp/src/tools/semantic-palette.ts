// @cus/mcp-server —— `cus_semantic_palette`（§6.4-22 / §6.7）
//
// 对应页面能力：Semantic 面板的角色色板（success/warning/danger/info）。
// 派生链 createBrandProfile → generatePalette → generateSemanticPalette 全在
// `deriveSemanticPaletteForBrand` 内编排；rejected 由脏区评估给出，不凭空判定。
import {
  deriveSemanticPaletteForBrand,
  type BrandInput,
  type DeriveSemanticPaletteOptions,
  type SemanticRole,
} from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { brandInputSchema } from "../schemas/brand.ts";
import { semanticRoleSchema, semanticStrategySchema, themeModeSchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, recordSchema, resolveThemeEntry, themeIdField } from "./define-tool.ts";

const colorSchema = z.object({
  token: z.string(),
  role: semanticRoleSchema,
  source: z.string(),
  oklch: recordSchema,
  dirtyZone: recordSchema,
});

export const semanticPaletteTool = defineTool({
  name: "cus_semantic_palette",
  title: "语义色板派生",
  description:
    "由品牌色（或会话主题的品牌色）派生语义角色色板，返回角色→颜色映射、逐色脏区评估与被淘汰的候选。默认返回全部角色（≤24 项）。可只取指定 roles 子集，或切换 harmonious/distinct 策略。",
  readOnly: true,
  input: z.object({
    brand: brandInputSchema.optional().describe("品牌色输入；省略则取会话主题的 brand.hex"),
    themeId: themeIdField,
    roles: z.array(semanticRoleSchema).min(1).max(24).optional().describe("只派生指定角色，默认全部"),
    strategy: semanticStrategySchema.optional().describe("配色策略，默认 harmonious"),
    mode: themeModeSchema.optional().describe("主题模式，默认 light"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    brandHex: z.string(),
    mode: z.string(),
    strategy: z.string(),
    colors: z.object({
      items: z.array(colorSchema),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
    rejected: z.array(recordSchema),
    roleCounts: recordSchema,
  }),
  run: (ctx, args) => {
    // 品牌来源：显式 brand 优先，否则回落到会话主题（保持与页面同一品牌画像口径）。
    let brand: BrandInput;
    if (args.brand !== undefined) {
      brand = args.brand as BrandInput;
    } else {
      const picked = resolveThemeEntry(ctx, args);
      if (!picked.ok) return { ok: false, error: picked.error };
      brand = picked.entry.theme.brand.hex;
    }

    const options: DeriveSemanticPaletteOptions = {
      ...(typeof args.strategy === "string" ? { strategy: args.strategy as DeriveSemanticPaletteOptions["strategy"] } : {}),
      ...(typeof args.mode === "string" ? { mode: args.mode as DeriveSemanticPaletteOptions["mode"] } : {}),
      ...(Array.isArray(args.roles) ? { roles: args.roles as SemanticRole[] } : {}),
    };
    const result = deriveSemanticPaletteForBrand(brand, options, ctx.runOptions);
    if (!result.ok) return result;
    const p = result.value;
    return {
      structured: {
        brandHex: p.brandHex,
        mode: p.mode,
        strategy: p.strategy,
        colors: paginate(p.colors, args.limit as number | undefined, args.offset as number | undefined) as never,
        rejected: p.rejected as unknown as Record<string, unknown>[],
        roleCounts: p.roleCounts,
      },
      summary: `${p.brandHex}（${p.mode}/${p.strategy}）→ ${p.colors.length} 个语义色，淘汰 ${p.rejected.length}${p.rejected.length > 0 ? `（脏区: ${[...new Set(p.rejected.map((r) => r.role))].join(",")}）` : ""}`,
    };
  },
});
