// cus_theme_style —— 设计风格画像（Phase 2）
//
// 对应页面「风格画像」视图。`deriveStyle` 返回 `StyleProfileView`（extends StyleProfileDTO，
// 额外保证 tonal 非空），features 可达数十条、每条含定义/计算方法/证据引用。
// 画像结果按 (代次 + mode + role) 缓存在会话条目上，供 cus_style_compare 直接复用 ——
// 领域比较要求传入的正是 `StyleProfileDTO`，视图本身即满足该形状。
import {
  STYLE_FEATURE_CATEGORIES,
  STYLE_FEATURE_STATUSES,
  STYLE_PROFILE_ROLES,
  deriveStyle,
  ok,
  type CUSError,
  type Result,
  type StyleProfileRole,
  type StyleProfileView,
  type ThemeMode,
  THEME_MODES,
} from "@cus/application";
import { z } from "zod";
import { paginate, truncateText } from "../adapters/projections.ts";
import type { ThemeEntry } from "../session/theme-store.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema, themeIdField } from "./define-tool.ts";

/** 取（或算）某个主题条目的风格画像，按 (代次 + mode + role) 缓存。 */
export function cachedStyle(
  entry: ThemeEntry,
  mode: ThemeMode | undefined,
  role: StyleProfileRole | undefined,
  run: Parameters<typeof deriveStyle>[2],
): Result<StyleProfileView, CUSError> {
  const key = `style:${entry.generation}:${mode ?? "auto"}:${role ?? "current"}`;
  const cached = entry.derived.get(key) as StyleProfileView | undefined;
  if (cached) return ok(cached);
  const result = deriveStyle(entry.theme, { ...(mode ? { mode } : {}), ...(role ? { role } : {}) }, run);
  if (!result.ok) return result;
  entry.derived.set(key, result.value);
  return result;
}

const featureSchema = z.object({
  id: z.string(),
  category: z.enum(STYLE_FEATURE_CATEGORIES),
  name: z.string(),
  value: z.union([z.number(), z.string(), z.array(z.number())]).nullable(),
  range: recordSchema.nullable(),
  unit: z.string().nullable(),
  definition: z.string(),
  definitionTruncated: z.boolean(),
  calculationMethod: z.string().nullable(),
  context: z.string().nullable(),
  confidence: z.number().nullable(),
  status: z.enum(STYLE_FEATURE_STATUSES),
  evidenceReferences: z.array(z.string()),
  relatedFindingIds: z.array(z.string()).optional(),
});

export const themeStyleTool = defineTool({
  name: "cus_theme_style",
  title: "设计风格画像",
  description:
    "从会话主题派生风格画像：数值特征（含定义/计算方法/上下文/置信度/证据引用）、离散策略取向、面积比例与色调层次。特征分页返回；未 available 的特征 value 显式为 null 而非 0。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    mode: z.enum(THEME_MODES).optional().describe("画像基于哪套模式派生；省略即用主题主模式"),
    role: z.enum(STYLE_PROFILE_ROLES).optional().describe("画像在比较语境中的角色，默认 current"),
    category: z.enum(STYLE_FEATURE_CATEGORIES).optional().describe("只返回指定分组的特征"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    themeId: z.string(),
    profileId: z.string(),
    role: z.enum(STYLE_PROFILE_ROLES),
    name: z.string(),
    contextId: z.string(),
    version: z.string(),
    confidence: z.number().nullable(),
    strategies: recordSchema.nullable(),
    proportion: recordSchema.nullable(),
    descriptiveLabels: z.array(z.string()),
    tonal: recordSchema,
    features: pagedSchema(featureSchema),
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const result = cachedStyle(
      entry,
      typeof args.mode === "string" ? (args.mode as ThemeMode) : undefined,
      typeof args.role === "string" ? (args.role as StyleProfileRole) : undefined,
      ctx.runOptions,
    );
    if (!result.ok) return result;
    const view = result.value;
    const wanted = typeof args.category === "string" ? (args.category as StyleProfileView["features"][number]["category"]) : undefined;
    const features = paginate(
      view.features
        .filter((feature) => !wanted || feature.category === wanted)
        .map((feature) => {
          const definition = truncateText(feature.definition, 400);
          return {
            id: feature.id,
            category: feature.category,
            name: feature.name,
            value: feature.value ?? null,
            range: feature.range ? { ...feature.range } : null,
            unit: feature.unit ?? null,
            definition: definition.text,
            definitionTruncated: definition.truncated,
            calculationMethod: feature.calculationMethod ?? null,
            context: feature.context ?? null,
            confidence: feature.confidence ?? null,
            status: feature.status,
            evidenceReferences: feature.evidenceReferences.slice(0, 20),
            ...(feature.relatedFindingIds ? { relatedFindingIds: feature.relatedFindingIds.slice(0, 20) } : {}),
          };
        }),
      args.limit as number | undefined,
      args.offset as number | undefined,
    );
    return {
      structured: {
        themeId: entry.id,
        profileId: view.id,
        role: view.role,
        name: view.name,
        contextId: view.contextId,
        version: view.version,
        confidence: view.confidence ?? null,
        strategies: view.strategies ? { ...view.strategies } : null,
        proportion: view.proportion ? { ...view.proportion } : null,
        descriptiveLabels: view.descriptiveLabels.slice(0, 30),
        tonal: {
          range: view.tonal.range,
          distribution: { buckets: view.tonal.distribution.buckets, counts: view.tonal.distribution.counts },
          proportion: { ratios: view.tonal.proportion.ratios, normalized: view.tonal.proportion.normalized },
          memberCount: view.tonal.members.length,
        },
        features,
      },
      summary: `主题 ${entry.id} 风格画像「${view.name}」：特征 ${features.items.length}/${features.total}，版本 ${view.version}`,
    };
  },
});
