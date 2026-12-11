// CUS-07-03 §7/§16.2/§16.3：风格画像用例（Application 编排，零算法）。
//
// 特征值与计算方法来自 @cus/palette 的派生层；本层只补齐**展示语义**：
// 展示名、可比区间、可用性状态、置信度、证据与关联 Finding（§7.6 六要素）。
// 缺失值一律以 status ≠ available + value 缺省表达，绝不折算成 0（§7.5）。
//
// @experimental CUS-08-01 §7.4
import type { GeneratedTheme, ThemeMode, V2Color } from "@cus/core";
import {
  analyzeTonalStructure,
  createTonalStructureFromScale,
  deriveStyleProfile,
  type StyleFeatureDatum,
  type StyleProfile,
} from "@cus/palette";
import {
  STYLE_COMPARABILITY_RATIO,
  aggregateStyleConfidence,
  type StyleFeatureDTO,
  type StyleFeatureDiffDTO,
  type StyleProfileComparisonDTO,
  type StyleProfileDTO,
  type StyleProfileRole,
  type CUSError,
  type Result,
} from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";
import { toTonalProfileDTO } from "./analyze-tonal";

/** 画像派生版本（与 palette 推导层同步，保证比较可复现，§7.1）。 */
export const STYLE_PROFILE_VERSION = "1.0.0";

/** 展示名与可比区间（区间来自判定阈值，非人为美化值）。 */
const FEATURE_PRESENTATION: Record<
  string,
  { name: string; range?: { min?: number; max?: number } }
> = {
  "hue.center": { name: "色相中心", range: { min: 0, max: 360 } },
  "hue.spread": { name: "色相跨度", range: { min: 0, max: 180 } },
  "chroma.mean": { name: "平均彩度", range: { min: 0, max: 0.4 } },
  "chroma.max-neutral": { name: "中性色彩度上界", range: { min: 0, max: 0.1 } },
  "lightness.span": { name: "明度跨度", range: { min: 0, max: 1 } },
  "tonal.distribution": { name: "层次分布形态" },
  "tonal.proportion": { name: "背景面积占比", range: { min: 0, max: 1 } },
  "relationship.contrast": { name: "最弱核心对比度", range: { min: 1, max: 21 } },
  "brand.delta-e": { name: "品牌偏离度", range: { min: 0, max: 40 } },
  "density.families": { name: "表达色数量", range: { min: 0, max: 12 } },
};

/** 特征 → 相关质量指标 Finding（§7.6「关联 Finding」，让画像能回指评价结论）。 */
const FEATURE_FINDINGS: Record<string, string[]> = {
  "hue.spread": ["finding:rel.hue-spread"],
  "lightness.span": ["finding:tonal.primary-span"],
  "tonal.distribution": ["finding:tonal.distribution-balance"],
  "relationship.contrast": ["finding:acc.min-contrast"],
  "brand.delta-e": ["finding:brand.anchor-distance"],
};

/** 置信度：样本不足以下调，不得默认满值（CUS-06-01 §10.2 同源原则）。 */
const confidenceOf = (samples: number): number =>
  Math.round(Math.min(1, samples / 3) * 1e4) / 1e4;

/** 领域特征 → 视图特征（含状态判定）。 */
export function toStyleFeatureDTO(
  datum: StyleFeatureDatum,
  context: string,
): StyleFeatureDTO {
  const presentation = FEATURE_PRESENTATION[datum.id] ?? { name: datum.id };
  const findings = FEATURE_FINDINGS[datum.id] ?? [];
  const base = {
    id: datum.id,
    category: datum.category,
    name: presentation.name,
    ...(presentation.range ? { range: presentation.range } : {}),
    ...(datum.unit ? { unit: datum.unit } : {}),
    definition: datum.definition,
    calculationMethod: datum.method,
    context,
    evidenceReferences: [`${datum.id}:derivation`],
    ...(findings.length ? { relatedFindingIds: findings } : {}),
  };
  if (datum.value === null || datum.samples === 0) {
    // 无数据 ≠ 质量缺陷：显式标注不可判定（§7.6 / CUS-06-01 §10.4）。
    return { ...base, status: "unknown", confidence: 0 };
  }
  const confidence = confidenceOf(datum.samples);
  // 单样本不足以支撑分布层面的结论（如色相跨度），标为不可判定而非可用。
  if (datum.samples < 2) {
    return { ...base, value: datum.value, status: "inconclusive", confidence };
  }
  return { ...base, value: datum.value, status: "available", confidence };
}

/** 领域画像 + 特征清单 → StyleProfileDTO（CUS-07-03 §16.2）。 */
export function toStyleProfileDTO(
  profile: StyleProfile,
  features: readonly StyleFeatureDatum[],
  labels: readonly string[],
  options: { role?: StyleProfileRole; contextId: string; version?: string },
): StyleProfileDTO {
  const context = options.contextId;
  const dtoFeatures = features.map((f) => toStyleFeatureDTO(f, context));
  const confidence = aggregateStyleConfidence(dtoFeatures);
  return {
    id: profile.id,
    role: options.role ?? "current",
    name: profile.name,
    contextId: context,
    features: dtoFeatures,
    descriptiveLabels: [...labels],
    evidenceReferences: dtoFeatures.flatMap((f) => f.evidenceReferences),
    ...(confidence === undefined ? {} : { confidence }),
    version: options.version ?? STYLE_PROFILE_VERSION,
    strategies: {
      harmony: profile.harmony,
      contrast: profile.contrast,
      neutral: profile.neutral,
      distribution: profile.distribution,
      semantic: profile.semantic,
      chromaBias: profile.hueChroma.chromaBias,
      tonalSpanClass: profile.tonalSpan.class,
    },
    proportion: { ...profile.proportion },
  };
}

export interface StyleProfileView extends StyleProfileDTO {
  /** 关联的色调层次画像（Range/Distribution/Proportion 分开，CUS-07-02 §5）。 */
  tonal: NonNullable<StyleProfileDTO["tonal"]>;
}

/** 从主题派生风格画像视图。 */
export function deriveStyle(
  input: GeneratedTheme,
  options: { mode?: ThemeMode; role?: StyleProfileRole } = {},
  run: UseCaseRunOptions = {},
): Result<StyleProfileView, CUSError> {
  return runGuarded("style", () => {
    const mode: ThemeMode = options.mode ?? (input.theme.light ? "light" : "dark");
    const palette = input.palette;
    // 画像需要一个可计算的颜色实体，因此只接受主题的原始品牌锚点
    //（primary.brand 逐值复现输入色），BrandProfile 不含 V2Color 的 Lab/策略字段。
    const brand = input.theme[mode]?.primitive["primary.brand"];
    if (!palette) throw new Error("主题缺少 palette，无法派生风格画像");
    if (!brand) throw new Error("主题缺少 primary.brand 锚点色，无法派生风格画像");
    const structure = createTonalStructureFromScale({
      id: `tonal.primary.${mode}`,
      role: "primary",
      mode,
      scale: palette.primary as unknown as Record<number, V2Color>,
    });
    const analysis = analyzeTonalStructure(structure);
    const derived = deriveStyleProfile({
      palette,
      analysis,
      brand,
      mode,
      ...(input.options ? { options: input.options } : {}),
    });
    const dto = toStyleProfileDTO(derived.profile, derived.features, derived.labels, {
      ...(options.role ? { role: options.role } : {}),
      contextId: `theme:${input.brand?.hex ?? "unknown"}:${mode}`,
    });
    return { ...dto, tonal: toTonalProfileDTO(structure, analysis) };
  }, run);
}

const isNumeric = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

/**
 * 画像比较（CUS-07-03 §17.2）：逐特征给出差异，可比特征不足半数时不给总体相似度，
 * 避免用稀疏数据外推「风格相近」的结论。
 */
export function compareStyles(
  base: StyleProfileDTO,
  target: StyleProfileDTO,
  run: UseCaseRunOptions = {},
): Result<StyleProfileComparisonDTO, CUSError> {
  return runGuarded("style", () => {
    const targetById = new Map(target.features.map((f) => [f.id, f]));
    const diffs: StyleFeatureDiffDTO[] = [];
    for (const feature of base.features) {
      const other = targetById.get(feature.id);
      if (!other) {
        diffs.push({
          featureId: feature.id,
          category: feature.category,
          comparable: false,
          baseValue: feature.value,
          note: "对照画像缺少该特征",
        });
        continue;
      }
      const comparable =
        feature.status === "available" && other.status === "available";
      const delta =
        comparable && isNumeric(feature.value) && isNumeric(other.value)
          ? Math.round((other.value - feature.value) * 1e4) / 1e4
          : undefined;
      diffs.push({
        featureId: feature.id,
        category: feature.category,
        comparable,
        baseValue: feature.value,
        targetValue: other.value,
        ...(delta !== undefined ? { delta } : {}),
        ...(comparable
          ? {}
          : { note: "存在不可用或不可判定的特征值，差异不参与总体计算" }),
      });
    }
    // 总体相似度只在「有可比数值差且覆盖过半特征」时给出，且按各特征自身量程归一，
    // 避免量纲混合（deg 与 ratio）后由大量程项主导。
    const rangeMax = new Map(
      base.features
        .filter((f) => f.range?.max !== undefined)
        .map((f) => [f.id, f.range!.max as number]),
    );
    const distances = diffs
      .filter((d) => d.comparable && d.delta !== undefined)
      .map((d) => {
        const ceiling = rangeMax.get(d.featureId);
        return ceiling && ceiling > 0
          ? Math.min(1, Math.abs(d.delta as number) / ceiling)
          : null;
      })
      .filter((v): v is number => v !== null);
    const similarity =
      distances.length / Math.max(1, diffs.length) >= STYLE_COMPARABILITY_RATIO
        ? Math.round(
            (1 - distances.reduce((a, b) => a + b, 0) / distances.length) *
              1e4,
          ) / 1e4
        : undefined;
    return {
      baseProfileId: base.id,
      targetProfileId: target.id,
      diffs,
      ...(similarity === undefined ? {} : { similarity }),
      evidenceReferences: [
        ...base.evidenceReferences,
        ...target.evidenceReferences,
      ],
    };
  }, run);
}
