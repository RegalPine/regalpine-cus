// CUS-06-01 §3/§8/§11/§13：质量评价引擎（评价流程编排 + 多维度聚合 + 证据链）。
//
// 与生成引擎严格分离（CUS-ADR-139）：本文件只**消费** ThemeResult / ValidationReport /
// Palette 分析结果，不参与任何颜色生成决策，也不得被 palette/theme 反向依赖。
// 关键设计：
//  - 结果与评分分离（§11.3）：始终输出维度/指标/约束/证据/置信度/局限，而非单一 score。
//  - 非补偿性（§8.5 / CUS-ADR-144）：硬约束失败或关键维度低于门槛时，总分照实输出但状态被阻断。
//  - 确定性：默认不写入时间戳，evaluationId 由输入与指标值哈希得出，历史结果可复现（§17.4）。
// @experimental CUS-08-01 §7.4
import {
  SEMANTIC_ROLES,
  type GeneratedTheme,
  type ThemeMode,
  type V2Color,
} from "@cus/core";
import {
  colorDesign,
  contrastRatio,
  deltaE2000,
  deltaEOK,
  hueDistance,
  oklchToOklab,
} from "@cus/color";
import {
  analyzeTonalStructure,
  collectTonalWeights,
  createTonalStructureFromScale,
  deriveRelationshipGraph,
  deriveStyleProfile,
  type TonalAnalysisResult,
} from "@cus/palette";
import {
  ACCESSIBILITY_FIRST_PROFILE,
  BRAND_EXPRESSION_PROFILE,
  DARK_THEME_PROFILE,
  GENERAL_UI_PROFILE,
  QUALITY_ALGORITHM_VERSION,
  QUALITY_METRIC_VERSION,
  clamp01,
  listQualityMetrics,
  normalizeMetric,
  percentile,
  resolveQualityProfile,
  scoreToStatus,
  type QualityProfile,
  type ThemeSnapshot,
} from "./evaluate-profile";
import { paletteDiscontinuity } from "./quality";
import {
  toQualityFinding,
  type ConfidenceAssessment,
  type DimensionEvaluationResult,
  type EvaluationContext,
  type EvaluationTarget,
  type FindingRelation,
  type QualityDimension,
  type QualityEvaluationResult,
  type QualityFinding,
  type QualityMetricResult,
  type QualityStatus,
  type ConstraintEvaluationResult,
} from "./evaluation";

export * from "./evaluate-profile";

/** 硬约束标识（独立于评分判定，CUS-ADR-143）。 */
export type HardConstraintId =
  | "wcag.aa.text"
  | "wcag.aa.non-text"
  | "cus.gamut.srgb"
  | "cus.theme.required-tokens"
  | "cus.brand.reproduction"
  | "cus.theme.mode-coverage";

const STATE_SUFFIXES = [
  "hover",
  "active",
  "disabled",
  "focus",
  "loading",
  "selected",
] as const;

export interface QualityEvaluationOptions {
  /** Profile id 或引用；未知 id 回退 general-ui 并记入 limitations。 */
  profile?: string | { id: string; version?: string };
  target?: Partial<EvaluationTarget>;
  context?: EvaluationContext;
  /** 写入 generatedAt（默认关闭以保证结果可复现与可比）。 */
  includeTimestamp?: boolean;
  /** 维度权重覆盖（探索比较用；覆盖后仍重新归一化）。 */
  weightOverrides?: Partial<Record<QualityDimension, number>>;
}

// ─── 快照构建 ───────────────────────────────────────────────────────────────
const emptyBucket = () => ({ total: 0, pass: 0, minRatio: null as number | null });

const note = (bucket: ReturnType<typeof emptyBucket>, ratio: number, ok: boolean) => {
  bucket.total += 1;
  if (ok) bucket.pass += 1;
  bucket.minRatio = bucket.minRatio === null ? ratio : Math.min(bucket.minRatio, ratio);
};

function collectContrast(
  theme: GeneratedTheme,
  mode: ThemeMode,
) {
  const tokens = theme.theme[mode];
  const text = { ...emptyBucket() };
  const nonText = { ...emptyBucket() };
  if (!tokens) return { text, nonText, results: [] };
  // 关系的 token 是**语义键**（如 "surface.raised"），需先解析到其 ref 指向的原语；
  // 直接 primitive[key] 查找会静默漏掉全部文本关系（CUS-05-01 §令牌关系模型）。
  const colorOf = (key: string): V2Color | undefined => {
    const semantic = tokens.semantic[key];
    return semantic ? tokens.primitive[semantic.ref] : tokens.primitive[key];
  };
  for (const [key, token] of Object.entries(tokens.semantic)) {
    const fg = colorOf(key);
    if (!fg) continue;
    for (const rel of token.relationships ?? []) {
      const threshold = rel.minContrast;
      // 未声明门槛或门槛为 0 的关系属于视觉层级提示，不构成可访问性要求。
      if (threshold === undefined || threshold <= 0) continue;
      // decorative 关系不参与 WCAG 计数（既不属文本也不属非文本对比要求）。
      if (rel.usage === "decorative") continue;
      const bg = colorOf(rel.token);
      if (!bg) continue;
      const canvas = rel.canvas ? colorOf(rel.canvas) : undefined;
      let ratio: number;
      try {
        ratio = contrastRatio(fg.hex, bg.hex, canvas?.hex);
      } catch {
        continue;
      }
      note(rel.usage === "text" ? text : nonText, ratio, ratio >= threshold);
    }
  }
  return {
    text,
    nonText,
    results: theme.validation.results.filter(
      (r) => r.category === "Contrast" && r.id.startsWith(`${mode}.`),
    ),
  };
}

function tonalAnalysis(
  scale: Record<number, V2Color> | undefined,
  role: string,
  mode: ThemeMode | undefined,
): { analysis: TonalAnalysisResult | null; discontinuities: number } {
  if (!scale) return { analysis: null, discontinuities: 0 };
  const structure = createTonalStructureFromScale({
    id: `tonal.${role}`,
    role,
    mode,
    scale,
  });
  const analysis = analyzeTonalStructure(structure, {
    weights: collectTonalWeights([structure]),
  });
  const ladder = structure.members;
  const designs = ladder.map((m) => m.oklch);
  const distances: number[] = [];
  for (let i = 1; i < ladder.length; i++) {
    distances.push(
      deltaEOK(
        oklchToOklab(designs[i - 1]),
        oklchToOklab(designs[i]),
      ),
    );
  }
  return { analysis, discontinuities: paletteDiscontinuity(designs, distances).length };
}

/** 构建一次评价的可度量快照（同一快照被全部指标复用，避免重复计算与不一致）。 */
export function buildThemeSnapshot(input: GeneratedTheme): ThemeSnapshot {
  const modes = (["light", "dark"] as const).filter((m) => input.theme[m]);
  const requestedModes: ThemeMode[] = input.options?.darkMode === false
    ? ["light"]
    : ["light", "dark"];
  const primaryMode = modes[0] ?? "light";
  const tokens = input.theme[primaryMode];
  const palette = input.palette;

  const primitivesByMode: Partial<Record<ThemeMode, Record<string, V2Color>>> = {};
  const contrast: Record<
    ThemeMode,
    { text: { total: number; pass: number; minRatio: number | null }; nonText: { total: number; pass: number; minRatio: number | null }; results: ReturnType<typeof collectContrast>["results"] }
  > = {
    light: { text: emptyBucket(), nonText: emptyBucket(), results: [] },
    dark: { text: emptyBucket(), nonText: emptyBucket(), results: [] },
  };
  for (const mode of modes) {
    primitivesByMode[mode] = input.theme[mode]!.primitive;
    const collected = collectContrast(input, mode);
    contrast[mode] = collected;
  }

  const primary = tonalAnalysis(
    palette?.primary as unknown as Record<number, V2Color>,
    "primary",
    primaryMode,
  );
  const neutral = tonalAnalysis(
    palette?.neutral as unknown as Record<number, V2Color>,
    "neutral",
    primaryMode,
  );

  const semanticResults = modes.flatMap((mode) =>
    input.validation.results.filter(
      (r) => r.category === "Semantic" && r.id.startsWith(`${mode}.`),
    ),
  );
  const pairDeltas = semanticResults
    .filter((r) => !r.id.includes("brand/"))
    .map((r) => r.metrics?.deltaE)
    .filter((v): v is number => v !== undefined);
  const brandDeltas = semanticResults
    .filter((r) => r.id.includes("brand/"))
    .map((r) => r.metrics?.deltaE)
    .filter((v): v is number => v !== undefined);

  const brand = input.brand;
  const brandHue = brand?.oklch?.h ?? null;
  const drifts: number[] = [];
  for (const color of Object.values(palette?.primary ?? {})) {
    const h = colorDesign(color).h;
    const d = hueDistance(h, brandHue);
    if (d !== null) drifts.push(d);
  }
  const primary500 = palette?.primary?.[500];
  const brandToken = tokens?.primitive["primary.brand"];

  const resolveRef = (key: string): V2Color | undefined =>
    tokens?.semantic[key] ? tokens.primitive[tokens.semantic[key]!.ref] : undefined;
  const surfaceL = (key: string) => {
    const color = resolveRef(key);
    return color ? colorDesign(color).l : null;
  };
  const raised = surfaceL("surface.raised");
  const surface = surfaceL("surface.default");
  const sunken = surfaceL("surface.sunken");
  const textPrimary = surfaceL("text.primary");
  const textSecondary = surfaceL("text.secondary");
  const actionColor = resolveRef("action.primary");
  const emphasis =
    actionColor && surface !== null
      ? (() => {
          try {
            return contrastRatio(actionColor.hex, tokens!.primitive[
              tokens!.semantic["surface.default"]!.ref
            ]!.hex);
          } catch {
            return null;
          }
        })()
      : null;

  const semanticKeys = Object.keys(tokens?.semantic ?? {});
  const states = {
    total: STATE_SUFFIXES.length,
    present: STATE_SUFFIXES.filter((s) =>
      semanticKeys.some((k) => k.endsWith(`.${s}`)),
    ).length,
  };

  const gamutSamples: V2Color[] = [];
  for (const mode of modes) {
    gamutSamples.push(...Object.values(primitivesByMode[mode]!));
  }
  // UIColor 在创建时写入显式色域摘要（okgamut §V2.4），但 V2Color 接口未声明该字段，
  // 故先取 outputs（已声明），再回退到运行期实际存在的 gamut 摘要。
  const gamutFlag = (c: V2Color, space: "srgb" | "displayP3"): boolean | undefined => {
    const fromOutputs =
      space === "srgb" ? c.outputs?.srgb.inGamut : c.outputs?.displayP3.inGamut;
    if (fromOutputs !== undefined) return fromOutputs;
    const summary = (c as { gamut?: Record<"srgb" | "displayP3", { inGamut: boolean }> })
      .gamut;
    return summary?.[space]?.inGamut;
  };
  const srgbFlags = gamutSamples.map((c) => gamutFlag(c, "srgb"));
  const p3Flags = gamutSamples.map((c) => gamutFlag(c, "displayP3"));
  const reductions = gamutSamples
    .map((c) => c.chromaReduction)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

  const expressiveHues = [
    palette?.primary?.[500],
    palette?.secondary?.[500],
    palette?.accent?.[500],
    ...SEMANTIC_ROLES.map((role) => palette?.feedback?.[role]?.[500]),
  ]
    .filter((c): c is V2Color => Boolean(c))
    .map((c) => colorDesign(c).h)
    .filter((h): h is number => h !== null);

  let relationships = null;
  let style = null;
  try {
    if (tokens) {
      relationships = deriveRelationshipGraph(tokens, {
        mode: primaryMode,
        ...(brandToken ? { brand: brandToken } : {}),
      });
    }
    if (palette && primary.analysis && brandToken) {
      style = deriveStyleProfile({
        palette,
        analysis: primary.analysis,
        brand: brandToken,
        mode: primaryMode,
        ...(input.options ? { options: input.options } : {}),
      }).profile;
    }
  } catch {
    // 领域模型不变量不满足时降级为「不可测量」，由 limitations/confidence 表达（§10.4）。
  }

  return {
    modes,
    requestedModes: requestedModes.filter((m) => m === "light" || m === "dark"),
    primitivesByMode,
    contrast,
    tonal: {
      primary: primary.analysis,
      neutral: neutral.analysis,
      discontinuities: primary.discontinuities + neutral.discontinuities,
    },
    semantic: {
      minDeltaE: pairDeltas.length ? Math.min(...pairDeltas) : null,
      feedbackVsBrandMinDeltaE: brandDeltas.length ? Math.min(...brandDeltas) : null,
      collisions: semanticResults.filter((r) => r.status !== "PASS").length,
      total: semanticResults.length,
      rolesPresent: SEMANTIC_ROLES.filter(
        (role) => tokens?.primitive[`feedback.${role}.base`],
      ).length,
      rolesExpected: SEMANTIC_ROLES.length,
    },
    brand: {
      hue: brandHue,
      driftMax: drifts.length ? Math.max(...drifts) : null,
      deltaEToPrimary500:
        brand && primary500 ? deltaE2000(brand.lab, primary500.lab) : null,
      reproductionDeltaE:
        brand && brandToken ? deltaE2000(brand.lab, brandToken.lab) : null,
    },
    hierarchy: {
      surfaceOrderOk:
        raised !== null && surface !== null && sunken !== null
          ? raised > surface && surface > sunken
          : null,
      textDeltaL:
        textPrimary !== null && textSecondary !== null
          ? Math.abs(textPrimary - textSecondary)
          : null,
      emphasisContrast: emphasis,
    },
    states,
    gamut: {
      srgbRate: srgbFlags.some((f) => f !== undefined)
        ? srgbFlags.filter((f) => f !== false).length / srgbFlags.length
        : null,
      displayP3Rate: p3Flags.some((f) => f !== undefined)
        ? p3Flags.filter((f) => f !== false).length / p3Flags.length
        : null,
      chromaReductionP90: percentile(reductions, 90),
      maxChromaReduction: reductions.length ? Math.max(...reductions) : null,
    },
    expressiveHues,
    relationships,
    style,
    linkResolvesToPrimary: tokens?.semantic["text.link"]
      ? tokens.semantic["text.link"].ref.startsWith("primary.")
      : null,
  };
}

// ─── 聚合与判定 ─────────────────────────────────────────────────────────────
const round6 = (v: number) => Math.round(v * 1e6) / 1e6;

/** FNV-1a 32bit 稳定哈希（evaluationId 可复现，不含时间）。 */
function stableHash(seed: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function effectiveProfile(options: QualityEvaluationOptions): {
  profile: QualityProfile;
  fellBack: boolean;
} {
  const resolved = resolveQualityProfile(options.profile ?? GENERAL_UI_PROFILE.id);
  if (!options.weightOverrides) return resolved;
  const weights = { ...resolved.profile.weights, ...options.weightOverrides };
  const sum = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  return {
    profile: {
      ...resolved.profile,
      weights: Object.fromEntries(
        Object.entries(weights).map(([k, v]) => [k, (v as number) / sum]),
      ) as QualityProfile["weights"],
    },
    fellBack: resolved.fellBack,
  };
}

const SEVERITY_BY_GAP: Array<[number, QualityFinding["severity"]]> = [
  [0.25, "high"],
  [0.45, "high"],
  [0.65, "medium"],
  [1.01, "low"],
];

const severityForScore = (score: number): QualityFinding["severity"] =>
  SEVERITY_BY_GAP.find(([ceiling]) => score < ceiling)?.[1] ?? "info";

const DIMENSION_LABEL: Record<QualityDimension, string> = {
  "color-integrity": "色彩完整性",
  "tonal-structure": "色调结构",
  "color-relationships": "色彩关系",
  "visual-hierarchy": "视觉层级",
  "semantic-expression": "语义表达",
  "brand-consistency": "品牌一致性",
  accessibility: "可访问性",
  "contextual-fitness": "上下文适配",
};

/** 状态严格度排序（用于「只降不升」的严重度闸门）。 */
const RANK: Record<QualityStatus, number> = {
  excellent: 0,
  good: 1,
  acceptable: 2,
  "needs-improvement": 3,
  unacceptable: 4,
  inconclusive: -1,
};

interface HardCheck {
  id: HardConstraintId;
  name: string;
  dimension: QualityDimension;
  passed: boolean;
  required: string;
  actual: string;
  affected: string[];
}

function collectHardConstraints(
  input: GeneratedTheme,
  snapshot: ThemeSnapshot,
): HardCheck[] {
  const results = input.validation.results;
  const textFail = snapshot.modes.flatMap((mode) =>
    results
      .filter(
        (r) =>
          r.category === "Contrast" &&
          r.status === "FAIL" &&
          r.id.startsWith(`${mode}.`) &&
          (r.requiredConstraint?.includes("4.5") || r.id.includes("text.")),
      )
      .map((r) => r.id),
  );
  const nonTextFail = results
    .filter(
      (r) =>
        r.category === "Contrast" &&
        r.status === "FAIL" &&
        !r.id.includes("text.") &&
        !(r.requiredConstraint?.includes("4.5") ?? false),
    )
    .map((r) => r.id);
  const missingTokens = results
    .filter((r) => r.code === "MISSING_REFERENCE" || (r.category === "Theme" && r.status === "FAIL"))
    .map((r) => r.id);
  const reproduction = snapshot.brand.reproductionDeltaE;
  const uncovered = snapshot.requestedModes.filter(
    (m) => !snapshot.modes.includes(m),
  );

  return [
    {
      id: "wcag.aa.text",
      name: "文本对比度达到配置的 AA 门槛",
      dimension: "accessibility",
      passed: textFail.length === 0,
      required: "全部文本关系 ≥ minContrast",
      actual: textFail.length ? `${textFail.length} 项未达标` : "全部达标",
      affected: textFail,
    },
    {
      id: "wcag.aa.non-text",
      name: "非文本元素对比度 ≥ 3:1",
      dimension: "accessibility",
      passed: nonTextFail.length === 0,
      required: "≥3:1",
      actual: nonTextFail.length ? `${nonTextFail.length} 项未达标` : "全部达标",
      affected: nonTextFail,
    },
    {
      id: "cus.gamut.srgb",
      name: "全部设计色可被 sRGB 表示",
      dimension: "color-integrity",
      passed: input.validation.gamut ? input.validation.gamut.srgb : true,
      required: "inGamut(srgb) = true",
      actual: input.validation.gamut?.srgb === false ? "存在色域外颜色" : "通过",
      affected: results
        .filter((r) => r.category === "Gamut" && r.status === "FAIL")
        .map((r) => r.id),
    },
    {
      id: "cus.theme.required-tokens",
      name: "主题必需 Token 与引用完整",
      dimension: "semantic-expression",
      passed: missingTokens.length === 0,
      required: "无 MISSING_REFERENCE / Theme 必需项失败",
      actual: missingTokens.length ? `${missingTokens.length} 项缺失` : "通过",
      affected: missingTokens,
    },
    {
      id: "cus.brand.reproduction",
      name: "品牌输入色逐值复现",
      dimension: "brand-consistency",
      passed: reproduction === null || reproduction <= 2,
      required: "ΔE00 ≤ 2",
      actual: reproduction === null ? "不可测量" : `ΔE00 ${round6(reproduction)}`,
      affected: reproduction !== null && reproduction > 2 ? ["primary.brand"] : [],
    },
    {
      id: "cus.theme.mode-coverage",
      name: "请求的主题模式全部产出",
      dimension: "contextual-fitness",
      passed: uncovered.length === 0,
      required: snapshot.requestedModes.join(" + "),
      actual: uncovered.length ? `缺失 ${uncovered.join("、")}` : "通过",
      affected: uncovered,
    },
  ];
}

// ─── 主入口 ─────────────────────────────────────────────────────────────────
/**
 * 对一个已生成的主题执行多维度质量评价，产出完整 QualityEvaluationResult。
 * 与 `validate()` 互补：validate 给约束判定，本函数给可解释、可比较的质量画像。
 */
export function evaluateThemeQuality(
  input: GeneratedTheme,
  options: QualityEvaluationOptions = {},
): QualityEvaluationResult {
  const snapshot = buildThemeSnapshot(input);
  const { profile, fellBack } = effectiveProfile(options);
  const requestedProfile =
    typeof options.profile === "string" ? options.profile : options.profile?.id;
  const allowed = new Set(profile.metricIds ?? undefined);
  const metrics = listQualityMetrics().filter(
    (m) =>
      profile.dimensions.includes(m.dimension) &&
      (!profile.metricIds || allowed.has(m.id)),
  );

  const metricResults: QualityMetricResult[] = [];
  const findings: QualityFinding[] = [];
  const dimensionScores = new Map<QualityDimension, { sum: number; weight: number }>();
  const unmeasurable: string[] = [];
  const inactiveDimensions = profile.dimensions.filter(
    (d) => (profile.weights[d] ?? 0) === 0,
  );

  for (const metric of metrics) {
    if (!metric.applicable(snapshot)) continue;
    const raw = metric.measure(snapshot);
    if (raw === null || !Number.isFinite(raw)) {
      unmeasurable.push(metric.id);
      metricResults.push({
        metricId: metric.id,
        dimension: metric.dimension,
        value: null,
        ...(metric.unit ? { unit: metric.unit } : {}),
        direction: metric.direction,
        status: "inconclusive",
      });
      continue;
    }
    const normalized = clamp01(normalizeMetric(metric, raw));
    metricResults.push({
      metricId: metric.id,
      dimension: metric.dimension,
      value: round6(raw),
      unit: metric.unit,
      direction: metric.direction,
      status: scoreToStatus(normalized, {
        excellent: 0.9,
        good: 0.8,
        acceptable: 0.7,
        needsImprovement: 0.6,
      }),
    });
    const bucket = dimensionScores.get(metric.dimension) ?? { sum: 0, weight: 0 };
    bucket.sum += metric.weight * normalized;
    bucket.weight += metric.weight;
    dimensionScores.set(metric.dimension, bucket);

    if (normalized < 0.6) {
      findings.push(metricFinding(metric.id, metric.dimension, raw, normalized, metric, profile));
    }
  }

  const hardChecks = collectHardConstraints(input, snapshot);
  const constraintResults: ConstraintEvaluationResult[] = hardChecks.map((check) => ({
    constraintId: check.id,
    kind: "hard",
    dimension: check.dimension,
    passed: check.passed,
    required: check.required,
    actual: check.actual,
    ...(check.affected.length ? { affectedElements: check.affected } : {}),
  }));
  // 软偏好：语义区分度与色阶连续性（不阻断，仅提示）。
  constraintResults.push({
    constraintId: "cus.prefer.semantic-separation",
    kind: "soft",
    dimension: "color-relationships",
    passed: snapshot.semantic.minDeltaE === null || snapshot.semantic.minDeltaE >= 12,
    required: "ΔE00 ≥ 12（偏好）",
    actual:
      snapshot.semantic.minDeltaE === null
        ? "不可测量"
        : `ΔE00 ${round6(snapshot.semantic.minDeltaE)}`,
  });

  // 失败的硬约束必须同时产出 Finding：约束判定给出「是否阻断」，Finding 给出「定位与证据」
  // （CUS-06-01 §12.1 结论可追溯）。若只写 constraintResults，root-cause 关联将无锚点，
  // 消费方也无法在 UI 中定位阻断项。
  for (const check of hardChecks) {
    if (check.passed) continue;
    findings.push(constraintFinding(check));
  }

  // 既有 Validation 的 FAIL/WARN 直接汇入 Finding（保留证据），避免两套结论。
  const validationFindings = input.validation.results
    .filter(
      (r) =>
        r.status !== "PASS" &&
        snapshot.modes.some((m) => r.id.startsWith(`${m}.`)),
    )
    .map((r) => toQualityFinding(r, categoryToDimension(r.category)))
    .filter((f) => !findings.some((existing) => existing.id === f.id));
  findings.push(...validationFindings);

  // 先去重再聚合：dimensionResults.findingIds 必须全部指向最终输出的 Finding，
  // 否则引用悬空、UI 无法跳转（CUS-06-01 §12.3 / §13 可追溯性）。
  const finalFindings = dedupeFindings(findings);

  // 维度聚合（§8.3）
  const dimensionResults: DimensionEvaluationResult[] = profile.dimensions.map((dimension) => {
    const bucket = dimensionScores.get(dimension);
    const related = finalFindings.filter((f) => f.dimension === dimension);
    if (!bucket || bucket.weight === 0) {
      return {
        dimension,
        status: inactiveDimensions.includes(dimension) ? "acceptable" : "inconclusive",
        findingIds: related.map((f) => f.id),
        weight: profile.weights[dimension] ?? 0,
        note: inactiveDimensions.includes(dimension)
          ? "该维度在当前 profile 权重为 0，不参与聚合"
          : "无可测量的适用指标，结论悬置而非判负（CUS-06-01 §10.4）",
      };
    }
    const score = clamp01(bucket.sum / bucket.weight);
    return {
      dimension,
      status: scoreToStatus(score, profile.statusBands),
      score: round6(score),
      weight: profile.weights[dimension] ?? 0,
      findingIds: related.map((f) => f.id),
      note: `${DIMENSION_LABEL[dimension]}：${related.length} 项发现`,
    };
  });

  // 总体评分（§8.4，参与维度权重重新归一）+ 非补偿性判定（§8.5）
  const participating = dimensionResults.filter(
    (d) => d.score !== undefined && (profile.weights[d.dimension] ?? 0) > 0,
  );
  const weightSum = participating.reduce((a, d) => a + (d.weight ?? 0), 0);
  const overallScore = weightSum
    ? round6(
        participating.reduce(
          (a, d) => a + (d.weight ?? 0) * (d.score ?? 0),
          0,
        ) / weightSum,
      )
    : undefined;

  const blockingHard = constraintResults.filter((c) => c.kind === "hard" && !c.passed);
  const thresholdBreaches = Object.entries(
    profile.minimumDimensionScores ?? {},
  ).filter(([dimension, minimum]) => {
    const result = dimensionResults.find((d) => d.dimension === dimension);
    return result?.score !== undefined && (result.score ?? 0) < (minimum as number);
  });

  // 严重度闸门（§8.5 非补偿性 + §11.2）：高分不得掩盖 high/critical 级发现。
  const hasCritical = finalFindings.some((f) => f.severity === "critical");
  const hasHigh = finalFindings.some((f) => f.severity === "high");
  const bandStatus = scoreToStatus(overallScore ?? 0, profile.statusBands);
  const gate = (ceiling: QualityStatus): QualityStatus =>
    // 只降不升：bandStatus 优于闸门上限时取上限（RANK 越小越乐观）。
    RANK[bandStatus] < RANK[ceiling] ? ceiling : bandStatus;

  // 关键维度：profile 显式设了门槛，或权重 ≥0.10。仅这些维度的失败具备非补偿能力——
  // 低权重维度拖累总分本就有限，若也触发全局降级会与加权得分自相矛盾（§8.5）。
  const isKeyDimension = (dimension: QualityDimension): boolean =>
    (profile.minimumDimensionScores?.[dimension] !== undefined) ||
    (profile.weights[dimension] ?? 0) >= 0.1;
  const keyDimensionBreaches = dimensionResults.filter(
    (d) =>
      isKeyDimension(d.dimension) &&
      (d.status === "unacceptable" || d.status === "needs-improvement"),
  );

  let overallStatus: QualityStatus;
  if (!participating.length) {
    overallStatus = "inconclusive";
  } else if (blockingHard.length || hasCritical) {
    // 硬约束失败不可被高分维度抵消（CUS-ADR-144）。
    overallStatus = "unacceptable";
  } else if (thresholdBreaches.length || keyDimensionBreaches.length) {
    // 关键维度低于 profile 门槛或判为不合格 → 非补偿性判定（§8.5）。
    overallStatus = "needs-improvement";
  } else if (hasHigh) {
    overallStatus = gate("acceptable");
  } else {
    overallStatus = bandStatus;
  }

  // 置信度（§10，与质量分数分离 CUS-ADR-148）
  const measurable = metricResults.filter((m) => m.value !== null).length;
  const coverage = round6(
    participating.length / Math.max(1, profile.dimensions.length),
  );
  const confidence: ConfidenceAssessment = {
    level: coverage >= 0.8 && unmeasurable.length === 0 ? "high" : coverage >= 0.5 ? "medium" : "low",
    coverage,
    reasons: [
      `参与聚合的维度 ${participating.length}/${profile.dimensions.length}`,
      ...(unmeasurable.length ? [`${unmeasurable.length} 项指标不可测量`] : []),
      ...(fellBack ? [`未知 profile「${requestedProfile ?? "未指定"}」，已回退 ${GENERAL_UI_PROFILE.id}`] : []),
    ],
    dataConfidence: round6(clamp01(measurable / Math.max(1, metricResults.length))),
    measurementConfidence: 1,
    contextConfidence: round6(
      clamp01(snapshot.modes.length / Math.max(1, snapshot.requestedModes.length)),
    ),
    modelConfidence: 0.85,
    evidenceCoverage: round6(
      finalFindings.length
        ? finalFindings.filter((f) => f.evidence.length > 0).length /
            finalFindings.length
        : 1,
    ),
    limitations: [],
  };

  const limitations = [
    "面积比例基于具名默认权重假设，非真实渲染像素统计",
    "未包含色觉缺陷（CVD）模拟与感知偏好的主观评价",
    "对比度结论基于设计色渲染色值，未考虑实际合成背景之外的介质差异",
    ...(fellBack
      ? [
          `请求的 quality profile「${requestedProfile ?? "未指定"}」未注册，回退 ${GENERAL_UI_PROFILE.id}@${GENERAL_UI_PROFILE.version}`,
        ]
      : []),
    ...(unmeasurable.length ? [`以下指标本次不可测量：${unmeasurable.join("、")}`] : []),
    ...(inactiveDimensions.length ? [`profile 中权重为 0 的维度：${inactiveDimensions.join("、")}`] : []),
  ];
  confidence.limitations = limitations;

  const target: EvaluationTarget = {
    type: options.target?.type ?? "theme",
    id:
      options.target?.id ??
      (input.brand?.hex ? `theme:${input.brand.hex}` : "theme:unknown"),
    elements: options.target?.elements ?? input.validation.results.map((r) => r.id),
  };
  const canonical = [
    target.type,
    target.id,
    `${profile.id}@${profile.version}`,
    ...metricResults
      .filter((m) => m.value !== null)
      .map((m) => `${m.metricId}=${m.value}`)
      .sort(),
  ].join("|");

  const provenanceInputs: Record<string, unknown> = {
    brand: input.brand?.hex ?? null,
    modes: snapshot.modes,
    designSpace: input.designSpace ?? "oklch",
    validationStatus: input.validation.status,
    profileWeights: profile.weights,
    weightSource: "CUS-06-01 §8.3 工程初始权重（general-ui/accessibility-first/brand-expression/dark-theme v" + QUALITY_METRIC_VERSION + "）",
    missingMetricHandling: "excluded-and-renormalized",
  };

  return {
    evaluationId: `qe-${stableHash(canonical)}`,
    target,
    context: {
      mode: snapshot.modes.length === 1 ? snapshot.modes[0] : "both",
      ...options.context,
    },
    profile: {
      id: profile.id,
      version: profile.version,
      dimensions: profile.dimensions,
    },
    dimensionResults,
    metricResults,
    constraintResults,
    ...(overallScore === undefined ? {} : { overallScore }),
    overallStatus,
    findings: finalFindings,
    confidence,
    limitations,
    provenance: {
      algorithm: "cus-quality-evaluate",
      algorithmVersion: QUALITY_ALGORITHM_VERSION,
      metricVersion: QUALITY_METRIC_VERSION,
      inputs: provenanceInputs,
      ...(options.includeTimestamp ? { generatedAt: new Date().toISOString() } : {}),
    },
  };
}

function categoryToDimension(
  category: string,
): QualityDimension {
  switch (category) {
    case "Contrast":
      return "accessibility";
    case "Gamut":
      return "color-integrity";
    case "Semantic":
      return "semantic-expression";
    case "Palette":
    case "Hue":
      return "brand-consistency";
    case "Theme":
      return "visual-hierarchy";
    case "Component":
      return "contextual-fitness";
    default:
      return "tonal-structure";
  }
}

function metricFinding(
  metricId: string,
  dimension: QualityDimension,
  raw: number,
  normalized: number,
  metric: { name: string; unit?: string; rationale: string; version: string },
  profile: QualityProfile,
): QualityFinding {
  const severity = severityForScore(normalized);
  return {
    id: `finding:${metricId}`,
    dimension,
    category: metricId,
    severity,
    status: "confirmed",
    title: `${DIMENSION_LABEL[dimension]} · ${metric.name}偏低`,
    description: `${metric.name} 实测 ${round6(raw)}${metric.unit ? ` ${metric.unit}` : ""}，标准化得分 ${round6(normalized)}（低于 0.6 门槛）。判据来源：${metric.rationale}`,
    evidence: [
      {
        id: `${metricId}:measurement`,
        type: "measurement",
        summary: `${metric.name} 原始值与标准化值`,
        data: {
          raw: round6(raw),
          normalized: round6(normalized),
          unit: metric.unit ?? null,
          metricVersion: metric.version,
          profile: `${profile.id}@${profile.version}`,
        },
      },
    ],
    affectedElements: [metricId],
    recommendation: {
      id: `${metricId}:improve`,
      title: `改善 ${metric.name}`,
      description: `沿 ${metric.rationale} 调整对应色彩/层级配置后重新评价；评分与状态分开复判，不得以其他维度高分抵消（CUS-06-01 §8.5）。`,
      findingIds: [`finding:${metricId}`],
    },
  };
}

/** 硬约束失败 → critical Finding（critical 仅保留给约束类，指标型不得自行升级）。 */
function constraintFinding(check: HardCheck): QualityFinding {
  return {
    id: `constraint:${check.id}`,
    dimension: check.dimension,
    category: check.id,
    severity: "critical",
    status: "confirmed",
    title: `${DIMENSION_LABEL[check.dimension]} · 硬约束未满足`,
    description: `${check.name}：要求 ${check.required}，实测 ${check.actual}。硬约束独立于评分判定（CUS-ADR-143），其他维度得分不得抵消其失败。`,
    evidence: [
      {
        id: `${check.id}:constraint-check`,
        type: "constraint-check",
        summary: `${check.name} 的约束要求与实测结论`,
        data: {
          constraintId: check.id,
          kind: "hard",
          required: check.required,
          actual: check.actual,
          passed: false,
        },
      },
    ],
    affectedElements: check.affected.length ? check.affected : [check.id],
    recommendation: {
      id: `${check.id}:resolve`,
      title: `解除阻断：${check.name}`,
      description: "先修复该硬约束再复评；阻断项解除前总体状态保持 unacceptable，不按分数归档（CUS-06-01 §8.5）。",
      findingIds: [`constraint:${check.id}`],
    },
  };
}

/** Finding 去重与关联（§12.3：避免同一根因拆成大量重复问题）。 */
function dedupeFindings(findings: QualityFinding[]): QualityFinding[] {
  const byKey = new Map<string, QualityFinding>();
  for (const finding of findings) {
    const signature = `${finding.dimension}|${finding.category}|${[...finding.affectedElements].sort().join(",")}`;
    const existing = byKey.get(signature);
    if (!existing) {
      byKey.set(signature, finding);
      continue;
    }
    // 保留更严重者，并把被合并项记为 duplicate 关联。
    const order: QualityFinding["severity"][] = ["critical", "high", "medium", "low", "info"];
    const keepCritical = order.indexOf(finding.severity) < order.indexOf(existing.severity);
    const keeper = keepCritical ? finding : existing;
    const dropped = keepCritical ? existing : finding;
    keeper.relations = [
      ...(keeper.relations ?? []),
      { type: "duplicate" as FindingRelation, findingId: dropped.id },
    ];
    byKey.set(signature, keeper);
  }
  // 根因关联：硬约束 Finding 是同一维度度量型 Finding 的 root cause（§12.3）。
  const hardRoots = [...byKey.values()].filter((f) => f.id.startsWith("constraint:"));
  for (const root of hardRoots) {
    for (const f of byKey.values()) {
      if (f === root || f.dimension !== root.dimension) continue;
      f.relations = [...(f.relations ?? []), { type: "root-cause", findingId: root.id }];
    }
  }
  return [...byKey.values()];
}

// ─── 对比评价与回归识别（§14）───────────────────────────────────────────────
/** 两次评价对比的总体判定（§14.4）。 */
export type QualityComparisonVerdict = "improved" | "regressed" | "neutral" | "incomparable";

/** 判定全集（供边界层 schema 直接 import，不在消费侧重写字面量）。 */
export const QUALITY_COMPARISON_VERDICTS = [
  "improved",
  "regressed",
  "neutral",
  "incomparable",
] as const satisfies readonly QualityComparisonVerdict[];

export interface QualityComparisonResult {
  comparable: boolean;
  reasons: string[];
  overallDelta: number | null;
  dimensionDeltas: Array<{
    dimension: QualityDimension;
    baseline?: number;
    candidate?: number;
    delta?: number;
    regressed: boolean;
  }>;
  regressions: QualityDimension[];
  improvements: QualityDimension[];
  newFindings: string[];
  resolvedFindings: string[];
  verdict: QualityComparisonVerdict;
}

/**
 * 两次评价的可比性判定与差异追踪（CUS-06-01 §14.2/§14.4）。
 * Profile 或指标集合不一致时不给出优劣结论，只给不可比原因。
 */
export function compareQuality(
  baseline: QualityEvaluationResult,
  candidate: QualityEvaluationResult,
  tolerance = 0.02,
): QualityComparisonResult {
  const reasons: string[] = [];
  if (baseline.profile.id !== candidate.profile.id)
    reasons.push(`profile 不一致：${baseline.profile.id} vs ${candidate.profile.id}`);
  if (baseline.profile.version !== candidate.profile.version)
    reasons.push(`profile 版本不一致：${baseline.profile.version} vs ${candidate.profile.version}`);
  if (baseline.provenance.metricVersion !== candidate.provenance.metricVersion)
    reasons.push(`指标版本不一致：${baseline.provenance.metricVersion} vs ${candidate.provenance.metricVersion}`);
  if (baseline.target.type !== candidate.target.type)
    reasons.push(`评价对象类型不一致：${baseline.target.type} vs ${candidate.target.type}`);
  const baselineMetrics = baseline.metricResults.map((m) => m.metricId).sort().join(",");
  const candidateMetrics = candidate.metricResults.map((m) => m.metricId).sort().join(",");
  if (baselineMetrics !== candidateMetrics)
    reasons.push("指标集合不一致，逐维度得分不可直接对照");

  const dimensionDeltas = baseline.dimensionResults.map((base) => {
    const cand = candidate.dimensionResults.find((d) => d.dimension === base.dimension);
    const delta =
      base.score !== undefined && cand?.score !== undefined
        ? round6((cand.score ?? 0) - (base.score ?? 0))
        : undefined;
    return {
      dimension: base.dimension,
      ...(base.score === undefined ? {} : { baseline: base.score }),
      ...(cand?.score === undefined ? {} : { candidate: cand.score }),
      ...(delta === undefined ? {} : { delta }),
      regressed: delta !== undefined && delta < -tolerance,
    };
  });
  const regressions = dimensionDeltas.filter((d) => d.regressed).map((d) => d.dimension);
  const improvements = dimensionDeltas
    .filter((d) => d.delta !== undefined && d.delta > tolerance)
    .map((d) => d.dimension);
  const baselineIds = new Set(baseline.findings.map((f) => f.id));
  const candidateIds = new Set(candidate.findings.map((f) => f.id));

  const overallDelta =
    baseline.overallScore !== undefined && candidate.overallScore !== undefined
      ? round6(candidate.overallScore - baseline.overallScore)
      : null;

  const blocking =
    candidate.constraintResults.some((c) => c.kind === "hard" && !c.passed) &&
    !baseline.constraintResults.some((c) => c.kind === "hard" && !c.passed);

  return {
    comparable: reasons.length === 0,
    reasons,
    overallDelta,
    dimensionDeltas,
    regressions,
    improvements,
    newFindings: [...candidateIds].filter((id) => !baselineIds.has(id)),
    resolvedFindings: [...baselineIds].filter((id) => !candidateIds.has(id)),
    verdict: reasons.length
      ? "incomparable"
      : blocking || regressions.length
        ? "regressed"
        : overallDelta !== null && overallDelta > tolerance && !regressions.length
          ? "improved"
          : "neutral",
  };
}

export const QUALITY_PROFILES = [
  GENERAL_UI_PROFILE,
  ACCESSIBILITY_FIRST_PROFILE,
  BRAND_EXPRESSION_PROFILE,
  DARK_THEME_PROFILE,
] as const;
