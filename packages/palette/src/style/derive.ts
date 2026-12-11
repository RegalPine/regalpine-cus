// CUS-03-04 §风格画像 · CUS-07-03 §7：从真实色彩数据推导 StyleProfile（可复现、多维、非标签）。
//
// 原则（CUS-07-03 §7.3）：特征值来自计算，描述性标签只是辅助解释；因此本文件同时返回
// 结构化特征来源（features）供上层生成带定义/证据的画像视图，而不是只给一个风格名。
// @experimental CUS-08-01 §7.4
import {
  SEMANTIC_ROLES,
  type ThemeOptions,
  type V2Color,
  type V2Palette,
} from "@cus/core";
import { colorDesign, contrastRatio, deltaE2000, hueDistance } from "@cus/color";
import type { TonalAnalysisResult } from "../algorithms/analysis/model";
import {
  collectTonalWeights,
  createTonalStructuresFromPalette,
} from "../tonal/from-scale";
import {
  createStyleProfile,
  type ContrastStrategy,
  type DistributionShape,
  type HarmonyStrategy,
  type NeutralStrategy,
  type StyleProfile,
  type TonalSpanClass,
} from "../style/model";

/** 单条派生特征：值 + 计算定义 + 参与样本，供画像解释与证据链使用。 */
export interface StyleFeatureDatum {
  id: string;
  category:
    | "hue"
    | "chroma"
    | "lightness"
    | "tonal"
    | "temperature"
    | "relationship"
    | "density"
    | "brand"
    | "context";
  value: number | string | null;
  unit?: string;
  /** 计算定义（CUS-07-03 §7.6「计算方法」）。 */
  method: string;
  /** 特征含义（CUS-07-03 §7.6「定义」：不得只给数值让用户自行解读）。 */
  definition: string;
  samples: number;
}

export interface DerivedStyleProfile {
  profile: StyleProfile;
  features: StyleFeatureDatum[];
  /** CUS-07-03 §7.3 描述性标签（辅助解释，不替代特征数据）。 */
  labels: string[];
}

const CHROMA_MUTED = 0.05;
const CHROMA_VIVID = 0.12;
const NEUTRAL_PURE_EPSILON = 1e-3;
const GRAY_TEMPERATURE_BAND = 24;

const circularMean = (hues: readonly number[]): number | null => {
  if (!hues.length) return null;
  let x = 0;
  let y = 0;
  for (const h of hues) {
    const rad = (h * Math.PI) / 180;
    x += Math.cos(rad);
    y += Math.sin(rad);
  }
  if (x === 0 && y === 0) return null;
  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return (deg + 360) % 360;
};

const circularSpread = (hues: readonly number[]): number | null => {
  if (hues.length < 2) return null;
  const mean = circularMean(hues);
  if (mean === null) return null;
  return Math.max(...hues.map((h) => hueDistance(h, mean) ?? 0));
};

const classifySpan = (span: number): TonalSpanClass =>
  span < 0.6 ? "narrow" : span < 0.85 ? "medium" : "wide";

/** CUS-02-03 分布形态判定：比较两端桶与中部桶的相对密度。 */
const classifyDistribution = (counts: readonly number[]): DistributionShape => {
  if (counts.length < 3) return "uniform";
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return "uniform";
  const head = counts[0];
  const tail = counts[counts.length - 1];
  const middle = counts.slice(1, -1).reduce((a, b) => a + b, 0) / (counts.length - 2);
  const peaks = counts.filter((c, i) => {
    const left = i > 0 ? counts[i - 1] : -1;
    const right = i < counts.length - 1 ? counts[i + 1] : -1;
    return c > left && c > right && c > middle * 0.6;
  }).length;
  const ratio = (v: number) => v / (middle || 1);
  if (peaks >= 2) return "bimodal";
  // 桶按明度升序：末桶为高亮端，首桶为暗端。
  if (ratio(tail) < 0.45) return "compressed-highlights";
  if (ratio(head) < 0.45) return "compressed-shadows";
  return "uniform";
};

/** CUS-03-02 协调策略：由色相跨度与主色相簇距离反推（值来自计算，非人工贴标签）。 */
const classifyHarmony = (
  spread: number | null,
  pairwise: readonly number[],
): HarmonyStrategy => {
  if (spread === null) return "monochromatic";
  if (spread <= 15) return "monochromatic";
  if (spread <= 45) return "analogous";
  const hasComplement = pairwise.some((d) => Math.abs(d - 180) <= 30);
  const hasTriad = [120, 240].some((target) =>
    pairwise.some((d) => Math.abs(d - target) <= 25),
  );
  if (hasTriad && !hasComplement) return "triadic";
  if (hasComplement) return "split-complementary";
  return "analogous";
};

const classifyContrast = (minRatio: number, maxRatio: number): ContrastStrategy => {
  if (minRatio >= 7) return "strong";
  if (maxRatio <= 4.5) return "subtle";
  return "balanced";
};

const round = (v: number, digits = 4): number => {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
};

/**
 * 推导风格画像。
 * @param input.palette 目标模式的调色板
 * @param input.analysis 主色阶的色调分析结果（跨度/分布/比例）
 * @param input.brand 品牌色（原始输入色）
 */
export function deriveStyleProfile(input: {
  id?: string;
  palette: V2Palette;
  analysis: TonalAnalysisResult;
  brand: V2Color;
  mode?: "light" | "dark";
  options?: ThemeOptions;
}): DerivedStyleProfile {
  const { palette, analysis, brand, mode, options } = input;
  const brandDesign = colorDesign(brand);

  // 表达色样本（primary/secondary/accent 基色 + 语义家族 base）
  const expressive: V2Color[] = [];
  for (const family of ["primary", "secondary", "accent"] as const) {
    const base = palette[family]?.[500];
    if (base) expressive.push(base);
  }
  for (const role of SEMANTIC_ROLES) {
    const base =
      palette.semantic?.[role]?.base ?? (palette.feedback[role]?.[500] as V2Color | undefined);
    if (base) expressive.push(base);
  }
  const hues = expressive
    .map((c) => colorDesign(c).h)
    .filter((h): h is number => h !== null && h !== undefined);
  const chromas = expressive.map((c) => colorDesign(c).c ?? 0);
  const hueCenter = circularMean(hues);
  const hueSpread = circularSpread(hues);
  const meanChroma = chromas.length
    ? chromas.reduce((a, b) => a + b, 0) / chromas.length
    : 0;
  const chromaBias =
    meanChroma < CHROMA_MUTED ? "muted" : meanChroma > CHROMA_VIVID ? "vivid" : "neutral";

  const pairwise: number[] = [];
  for (let i = 0; i < hues.length; i++) {
    for (const h of hues.slice(i + 1)) {
      const d = hueDistance(hues[i], h);
      if (d !== null) pairwise.push(d);
    }
  }
  const harmony = classifyHarmony(hueSpread, pairwise);

  // 比例：按角色族聚合面积权重（CUS-02-04 的 ratios 归一到四类）。
  // 必须覆盖全家族（neutral/primary/secondary/accent/feedback）：只取单一色阶会把
  // 四元组压成 accent=1 的退化值，掩盖中性家族主导的真实面积分布。
  const buckets = { surface: 0, text: 0, accent: 0, semantic: 0 };
  const weighted: Array<[string, number]> = Object.entries(
    collectTonalWeights(createTonalStructuresFromPalette(palette, mode)),
  );
  if (!weighted.length) {
    for (const [id, ratio] of Object.entries(analysis.proportion.ratios)) {
      weighted.push([id, ratio]);
    }
  }
  // 中性家族里哪一端充当文本取决于模式：亮色模式文本取暗端，暗色模式取亮端。
  const isNeutralText = (step: number) =>
    mode === "dark" ? step <= 400 : step >= 600;
  for (const [id, weight] of weighted) {
    const family = id.split(".")[0];
    const step = Number(id.split(".").at(-1));
    if (family === "neutral") {
      if (isNeutralText(step)) buckets.text += weight;
      else buckets.surface += weight;
    } else if (family === "feedback") {
      buckets.semantic += weight;
    } else {
      buckets.accent += weight;
    }
  }
  const rawTotal =
    buckets.surface + buckets.text + buckets.accent + buckets.semantic;
  const scale = rawTotal || 1;
  const proportion = {
    surface: round(buckets.surface / scale, 6),
    text: round(buckets.text / scale, 6),
    accent: round(buckets.accent / scale, 6),
    semantic: round(buckets.semantic / scale, 6),
  };
  // 逐项 6 位取整的累积误差补到最大项，确保构造不变量（四元组之和 ≈1，容差 1e-6）成立。
  if (rawTotal > 0) {
    const keys = ["surface", "text", "accent", "semantic"] as const;
    const largest = keys.reduce((a, b) => (proportion[a] >= proportion[b] ? a : b));
    const drift = round(
      1 - keys.reduce((sum, key) => sum + proportion[key], 0),
      6,
    );
    proportion[largest] = round(proportion[largest] + drift, 6);
  }

  // 中性色策略
  const neutralChromas = Object.values(palette.neutral).map(
    (c) => colorDesign(c as V2Color).c ?? 0,
  );
  const maxNeutralChroma = neutralChromas.length ? Math.max(...neutralChromas) : 0;
  const neutralHues = Object.values(palette.neutral)
    .map((c) => colorDesign(c as V2Color).h)
    .filter((h): h is number => h !== null && h !== undefined);
  const neutralHue = circularMean(neutralHues);
  const neutralTintDelta =
    neutralHue === null ? null : hueDistance(neutralHue, brandDesign.h ?? null);
  const neutral: NeutralStrategy =
    maxNeutralChroma < NEUTRAL_PURE_EPSILON
      ? "pure-gray"
      : neutralTintDelta !== null && neutralTintDelta <= GRAY_TEMPERATURE_BAND
        ? "temperature-matched"
        : "brand-tinted";

  // 对比策略：主文本/主背景与强调/背景的实际对比区间
  const bg = palette.neutral[mode === "dark" ? "900" : "100"] as V2Color | undefined;
  const fg = palette.neutral[mode === "dark" ? "100" : "900"] as V2Color | undefined;
  const accent = palette.accent?.[mode === "dark" ? "400" : "700"] as V2Color | undefined;
  const ratios: number[] = [];
  if (bg && fg) ratios.push(contrastRatio(fg.hex, bg.hex));
  if (bg && accent) ratios.push(contrastRatio(accent.hex, bg.hex));
  const contrast = ratios.length
    ? classifyContrast(Math.min(...ratios), Math.max(...ratios))
    : "balanced";

  // 语义色策略：harmonious（同族色相）/ distinct（锚定色相）来自生成偏好回读
  const semantic: StyleProfile["semantic"] =
    options?.semantic === "distinct"
      ? "fixed-hue"
      : hueSpread !== null && hueSpread <= 60
        ? "consistent-hue"
        : "adaptive";

  const tonalSpanClass = classifySpan(analysis.range.span);
  const distribution = classifyDistribution(analysis.distribution.counts);
  const span = round(analysis.range.span);

  const profile = createStyleProfile({
    id: input.id ?? `style${mode ? `.${mode}` : ""}`,
    name: `${harmony} · ${tonalSpanClass} · ${chromaBias}`,
    hueChroma: {
      ...(hueCenter === null ? {} : { hueCenter: round(hueCenter, 2) }),
      ...(hueSpread === null ? {} : { hueSpread: round(hueSpread, 2) }),
      chromaBias,
    },
    tonalSpan: { class: tonalSpanClass, targetSpan: span },
    distribution,
    proportion,
    harmony,
    contrast,
    neutral,
    semantic,
  });

  const features: StyleFeatureDatum[] = [
    {
      id: "hue.center",
      category: "hue",
      value: hueCenter === null ? null : round(hueCenter, 2),
      unit: "deg",
      method: "表达色 OKLCH 色相的向量圆均值（primary/secondary/accent.500 + feedback.base）",
      definition: "调色板整体色相朝向，决定主题给人的冷暖与家族印象",
      samples: hues.length,
    },
    {
      id: "hue.spread",
      category: "hue",
      value: hueSpread === null ? null : round(hueSpread, 2),
      unit: "deg",
      method: "各色相到圆均值的最小圆周距离之最大值",
      definition: "色相分散程度；小说明配色克制统一，大说明表达面广",
      samples: hues.length,
    },
    {
      id: "chroma.mean",
      category: "chroma",
      value: round(meanChroma),
      method: "表达色 OKLCH 彩度算术均值；阈值 muted<0.05、vivid>0.12",
      definition: "配色鲜艳度取向，影响视觉能量与干扰程度",
      samples: chromas.length,
    },
    {
      id: "chroma.max-neutral",
      category: "chroma",
      value: round(maxNeutralChroma),
      method: "中性家族彩度上界，用于判定 pure-gray / brand-tinted / temperature-matched",
      definition: "中性色带色程度；越大越倾向品牌染色灰",
      samples: neutralChromas.length,
    },
    {
      id: "lightness.span",
      category: "tonal",
      value: span,
      method: "主色阶 OKLCH 明度极差（CUS-02-02 Tonal Range）",
      definition: "明度可用层级范围，决定主题能承载多少层信息对比",
      samples: analysis.memberCount,
    },
    {
      id: "tonal.distribution",
      category: "tonal",
      value: distribution,
      method: "明度分桶密度形态判定（两端/中部相对比 + 峰值计数，CUS-02-03）",
      definition: "色阶成员在明度轴上的聚集形态，反映层次是否均衡",
      samples: analysis.distribution.counts.reduce((a, b) => a + b, 0),
    },
    {
      id: "tonal.proportion",
      category: "tonal",
      value: proportion.surface,
      unit: "share",
      method:
        "全家族具名默认面积权重按角色族聚合后归一（CUS-02-04）；此处记录 surface 份额，四元组见 profile.proportion",
      definition: "背景类色彩的目标视觉占比，占比越高界面越中性安静",
      samples: weighted.length,
    },
    {
      id: "relationship.contrast",
      category: "relationship",
      value: ratios.length ? round(Math.min(...ratios), 2) : null,
      unit: ":1",
      method: "前景/背景与强调/背景的最小 WCAG 对比度（含中性 0~1000 端点）",
      definition: "核心文本与强调元素的最小对比强度（CUS-03-04 对比策略）",
      samples: ratios.length,
    },
    {
      id: "brand.delta-e",
      category: "brand",
      value: palette.primary?.[500]
        ? round(
            deltaE2000(brand.lab, (palette.primary[500] as V2Color).lab),
            2,
          )
        : null,
      unit: "ΔE00",
      method: "品牌输入色与 primary.500 的 CIEDE2000 距离（品牌表达稳定性）",
      definition: "主色对品牌色的偏离幅度；越大说明算法调整越激进",
      samples: palette.primary?.[500] ? 2 : 0,
    },
    {
      id: "density.families",
      category: "density",
      value: expressive.length,
      unit: "colors",
      method: "参与画像的独立色彩个体数（色彩密度）",
      definition: "表达色数量，衡量配色信息密度与可区分空间",
      samples: expressive.length,
    },
  ];

  const labels: string[] = [];
  if (chromaBias === "muted") labels.push("Muted");
  if (chromaBias === "vivid") labels.push("Vivid");
  if (contrast === "strong") labels.push("High Contrast");
  if (tonalSpanClass === "wide") labels.push("Broad Tonal Range");
  if (proportion.surface + proportion.text > 0.7) labels.push("Neutral Dominant");
  if (hueCenter !== null && hueCenter >= 180 && hueCenter <= 330) labels.push("Cool Tendency");
  if (hueCenter !== null && (hueCenter < 100 || hueCenter > 330)) labels.push("Warm Tendency");
  if (maxNeutralChroma < CHROMA_MUTED) labels.push("Low Chroma");

  return { profile, features, labels };
}
