// @cus/mcp-server —— Phase 3C 共享 schema（§8）
//
// 取值一律 `import` 自 `@cus/application`（枚举单一来源，见 D-4）：本文件只做
// zod 包装，绝不新增字面量。数值型枚举（MappingStrategy = 0|1|2）的区间由
// `MAPPING_STRATEGIES` 推导，同样不写死上下界。
import {
  ARTIFACT_KINDS,
  CICD_TARGETS,
  CONTRAST_STATUSES,
  CVD_SIMULATION_MODES,
  GAMUT_KEYS,
  MAPPING_STRATEGIES,
  PRESET_EXPORT_FORMATS,
  PRESET_FAMILY_FILTERS,
  RGB_SPACES,
  SEMANTIC_PROFILE_STRATEGIES,
  SEMANTIC_ROLES,
  SLICE_AXES,
  THEME_MODES,
} from "@cus/application";
import { z } from "zod";

/** 色域键（`srgb` / `display-p3` / `rec2020`）。 */
export const gamutKeySchema = z.enum(GAMUT_KEYS);
/** RGB 工作空间（体积采样与工件构建的目标空间）。 */
export const rgbSpaceSchema = z.enum(RGB_SPACES);
/** 主题模式。 */
export const themeModeSchema = z.enum(THEME_MODES);
/** 切片轴。 */
export const sliceAxisSchema = z.enum(SLICE_AXES);
/** CVD 模拟模式（含页面 `lowlight`，D-7）。 */
export const cvdModeSchema = z.enum(CVD_SIMULATION_MODES);
/** WCAG 对比度分档。 */
export const contrastStatusSchema = z.enum(CONTRAST_STATUSES);
/** 色彩工件类型。 */
export const artifactKindSchema = z.enum(ARTIFACT_KINDS);
/** CI 目标平台。 */
export const cicdTargetSchema = z.enum(CICD_TARGETS);
/** 预设色系筛选（含 `all`）。 */
export const presetFamilyFilterSchema = z.enum(PRESET_FAMILY_FILTERS);
/** 预设导出格式。 */
export const presetExportFormatSchema = z.enum(PRESET_EXPORT_FORMATS);
/** 语义角色。 */
export const semanticRoleSchema = z.enum(SEMANTIC_ROLES);
/** 语义配色策略。 */
export const semanticStrategySchema = z.enum(SEMANTIC_PROFILE_STRATEGIES);

/** 色域映射策略（数值枚举，区间取自 `MAPPING_STRATEGIES`）。 */
export const mappingStrategySchema = z
  .number()
  .int()
  .min(Math.min(...MAPPING_STRATEGIES))
  .max(Math.max(...MAPPING_STRATEGIES))
  .describe(`色域映射策略；取值 ${MAPPING_STRATEGIES.join("/")}（0 射线、1 感知压缩、2 朴素裁剪）`);

/** OKLCH 设计坐标（`l` 为 0–1 归一化亮度，与 `@cus/color` 的 hexToOklch 同口径）。 */
export const designOklchSchema = z.object({
  l: z.number().min(0).max(1),
  c: z.number().min(0),
  h: z.number().min(0).max(360).nullable(),
});

/**
 * 颜色输入：领域一律走 `parseHex`（仅接受 `#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`），
 * 其它 CSS 形式会报错，因此描述不承诺 `rgb()` / 关键字。
 */
export const colorInputSchema = z.string().min(1).max(64).describe("HEX 颜色串（#rgb / #rgba / #rrggbb / #rrggbbaa）");

/** 带名称的颜色项（矩阵 / 批量模拟 / 覆盖率都用这一形状）。 */
export const namedColorSchema = z.object({
  name: z.string().min(1).max(64).optional().describe("展示名；省略则按序号命名"),
  hex: colorInputSchema.describe("颜色：HEX 串"),
});

/**
 * 颜色集合入参（多个 Phase 3C tool 共用）。
 *
 * 上限直接交给 zod：超限时 SDK 回 -32602，而不是进领域后静默截断（§6.7）。
 */
export function colorListField(max: number) {
  return z
    .array(namedColorSchema)
    .min(1)
    .max(max)
    .optional()
    .describe(`显式颜色集合（上限 ${max}，超出直接报错）`);
}

/** 预设检索过滤条件（`cus_library_search` 与 `cus_library_export` 共用）。 */
export const presetSearchShape = {
  query: z.string().max(64).optional().describe("名称 / hex / 组标签子串匹配（大小写不敏感）"),
  family: presetFamilyFilterSchema.optional().describe("色系筛选；`all` 表示不筛"),
  dedupe: z.boolean().optional().describe("同 hex 仅保留首现项"),
  groupLimit: z.number().int().min(1).max(200).optional().describe("组上限；缺省不截断"),
  colorLimit: z.number().int().min(1).max(2000).optional().describe("导出侧的色项预算（仅 cus_library_export 生效；缺省不截断）"),
};
