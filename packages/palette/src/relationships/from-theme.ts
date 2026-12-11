// CUS-03-01 §关系模型 · CUS-07-03 §5.2：从 Theme 令牌推导 RelationshipGraph。
//
// G = (V, E, H)：V 取自 semantic 层令牌（含 brand 锚点），E 复用两类既有领域事实——
//   1) 令牌自带的 ColorRelationship（对比/区分约束，minContrast / minDeltaE / minDeltaL）；
//   2) 家族间色相关系（harmony / brand-alignment / semantic-alignment）。
// 关系类型严格使用 CUS-03-01 领域词汇，Studio 展示名（Similarity/Contrast/…）只做映射，
// 不得新定义分类（CUS-07-03 §5.2）。强度值一律来自领域计算（CUS-07-03 §5.4）。
// @experimental CUS-08-01 §7.4
import {
  SEMANTIC_ROLES,
  type SemanticToken,
  type ThemeMode,
  type ThemeTokens,
  type V2Color,
} from "@cus/core";
import { colorDesign, contrastRatio, deltaE2000, hueDistance } from "@cus/color";
import {
  createRelationshipGraph,
  type RelationshipEdge,
  type RelationshipGraph,
  type RelationshipNode,
} from "../relationships/model";

/** 关系推导度量版本（写入每条边，供缓存键与可比性判定，CUS-04-04 §17.3）。 */
export const RELATIONSHIP_METRIC_VERSION = "1.0.0";

/** 关系推导阈值（工程初始值，可由上层覆盖）。 */
export interface RelationshipDerivationOptions {
  /** 色相跨度 ≤ 该值判为 analogous 协调。 */
  harmonyAnalogous?: number;
  /** 色相跨度落在 [complementary±band] 判为互补协调。 */
  harmonyComplementaryCenter?: number;
  harmonyComplementaryBand?: number;
  /** brand 与 primary 的 ΔE00 ≤ 该值才建立 brand-alignment 边。 */
  brandAlignmentMaxDeltaE?: number;
  /** 语义家族之间的最小 ΔE00（低于则仍建边但 value 反映撞色风险）。 */
  semanticAlignmentMinDeltaE?: number;
  /** 是否包含 decorative 用途关系（默认包含）。 */
  includeDecorative?: boolean;
}

/** 展示层映射：领域关系类型 → CUS-07-03 §5.2 的展示名。 */
export const RELATIONSHIP_PRESENTATION_NAME: Record<string, string> = {
  harmony: "Harmony",
  contrast: "Contrast",
  distinction: "Differentiation",
  "brand-alignment": "Semantic Association",
  "semantic-alignment": "Contextual Dependency",
};

const resolve = (tokens: ThemeTokens, ref: string): V2Color | undefined =>
  tokens.primitive[ref] ??
  (tokens.semantic[ref] ? tokens.primitive[tokens.semantic[ref]!.ref] : undefined);

/** 去掉家族前缀得到可读节点名（primary.700 → 700 · primary）。 */
const nodeLabel = (key: string): string => {
  const parts = key.split(".");
  return parts.length > 1 ? `${parts.slice(0, -1).join(".")} · ${parts.at(-1)}` : key;
};

/**
 * 从主题令牌构造关系图。节点 id 使用令牌键（semantic 层），保证可回指检查器与 Finding。
 * 抛错交由上层（Application）以 Result 表达。
 */
export function deriveRelationshipGraph(
  tokens: ThemeTokens,
  options: RelationshipDerivationOptions & { mode?: ThemeMode; brand?: V2Color } = {},
): RelationshipGraph {
  const {
    harmonyAnalogous = 45,
    harmonyComplementaryCenter = 180,
    harmonyComplementaryBand = 30,
    brandAlignmentMaxDeltaE = 12,
    includeDecorative = true,
  } = options;

  const nodeMap = new Map<string, RelationshipNode>();
  const addNode = (key: string, color: V2Color | undefined, role?: string) => {
    if (!color || nodeMap.has(key)) return;
    // colorDesign：优先 OKLCH 设计坐标，回退 LCh(target)→OKLCH，保证节点坐标同尺度。
    const design = colorDesign(color);
    nodeMap.set(key, {
      id: key,
      oklch: { l: design.l, c: design.c ?? 0, h: design.h ?? 0 },
      ...(role ? { role } : {}),
      label: nodeLabel(key),
    });
  };

  if (options.brand) addNode("brand", options.brand, "brand");
  for (const [key, token] of Object.entries(tokens.semantic)) {
    addNode(key, resolve(tokens, token.ref), token.role);
  }
  for (const step of ["500", "600", "700"]) {
    const color = (tokens.primitive as Record<string, V2Color | undefined>)[
      `primary.${step}`
    ];
    if (color) addNode(`primary.${step}`, color, "primary");
  }
  const neutralRef = tokens.primitive["neutral.100"]
    ? "neutral.100"
    : tokens.primitive["neutral.900"]
      ? "neutral.900"
      : undefined;
  if (neutralRef) addNode(neutralRef, tokens.primitive[neutralRef], "neutral");

  const edges: RelationshipEdge[] = [];
  const seen = new Set<string>();
  const push = (
    id: string,
    kind: RelationshipEdge["kind"],
    endpoints: string[],
    value?: number,
  ) => {
    if (endpoints.some((e) => !nodeMap.has(e))) return;
    const signature = `${kind}:${[...endpoints].sort().join("|")}`;
    if (seen.has(signature)) return;
    seen.add(signature);
    edges.push({
      id,
      kind,
      endpoints,
      direction: kind === "contrast" || kind === "distinction" ? "directed" : "undirected",
      metricVersion: RELATIONSHIP_METRIC_VERSION,
      ...(value === undefined || !Number.isFinite(value) ? {} : { value: Math.round(value * 1e4) / 1e4 }),
    });
  };

  // ── 1) 令牌自带约束 → contrast / distinction 边 ─────────────────────────
  for (const [key, token] of Object.entries(tokens.semantic) as [
    string,
    SemanticToken,
  ][]) {
    for (const relation of token.relationships ?? []) {
      if (relation.usage === "decorative" && !includeDecorative) continue;
      if (!nodeMap.has(relation.token)) {
        addNode(relation.token, resolve(tokens, relation.token));
      }
      const a = resolve(tokens, token.ref);
      // relation.token 可能是语义键（如 "surface.raised"），必须经 resolve 下钻到原语，
      // 否则全部约束边会被静默丢弃。
      const b = resolve(tokens, relation.token);
      if (!a || !b) continue;
      const canvas = relation.canvas ? resolve(tokens, relation.canvas) : undefined;
      if (relation.minContrast !== undefined) {
        const contrast = contrastRatio(a.hex, b.hex, canvas?.hex);
        push(
          `rel:${key}->${relation.token}`,
          "contrast",
          [key, relation.token],
          contrast,
        );
      }
      if (
        relation.minDeltaE !== undefined ||
        relation.minDeltaL !== undefined ||
        relation.usage === "disabled"
      ) {
        push(
          `dist:${key}->${relation.token}`,
          "distinction",
          [key, relation.token],
          deltaE2000(a.lab, b.lab),
        );
      }
    }
  }

  // ── 2) 家族色相关系 → harmony 边（值 = 色相跨度，非主观强度）─────────────
  const familyBase = (family: string) =>
    tokens.primitive[`${family}.500`] ? `${family}.500` : undefined;
  const hueOf = (key: string | undefined): number | null => {
    const color = key ? tokens.primitive[key] : undefined;
    return color ? colorDesign(color).h ?? null : null;
  };
  const primaryBase = familyBase("primary");
  const primaryHue = hueOf(primaryBase);
  // 家族基色需先登记为节点：否则 harmony 边的端点不存在，会被引用完整性检查静默丢弃。
  if (primaryBase) addNode(primaryBase, tokens.primitive[primaryBase], "primary");
  for (const family of ["secondary", "accent"] as const) {
    const base = familyBase(family);
    if (base) addNode(base, tokens.primitive[base], family);
  }
  for (const family of ["secondary", "accent"] as const) {
    const base = familyBase(family);
    const h = hueOf(base);
    if (!base || !primaryBase || h === null || primaryHue === null) continue;
    const d = hueDistance(primaryHue, h);
    if (d === null) continue;
    const analogous = d <= harmonyAnalogous;
    const complementary =
      Math.abs(d - harmonyComplementaryCenter) <= harmonyComplementaryBand;
    if (analogous || complementary) push(`harmony:primary.${family}`, "harmony", [
      primaryBase,
      base,
    ], d);
  }

  // ── 3) brand-alignment：品牌锚点与主色家族的感知接近度 ───────────────────
  if (options.brand) {
    for (const step of ["500", "600", "700"]) {
      const key = `primary.${step}`;
      const color = tokens.primitive[key];
      if (!color) continue;
      const d = deltaE2000(options.brand.lab, color.lab);
      if (d <= brandAlignmentMaxDeltaE) push(`brand:${key}`, "brand-alignment", ["brand", key], d);
    }
  }

  // ── 4) semantic-alignment：功能色家族 base 之间的区分关系 ────────────────
  for (let i = 0; i < SEMANTIC_ROLES.length; i++) {
    const a = `feedback.${SEMANTIC_ROLES[i]}.base`;
    if (!nodeMap.has(a)) {
      addNode(a, resolve(tokens, a), "semantic");
    }
    for (const bRole of SEMANTIC_ROLES.slice(i + 1)) {
      const b = `feedback.${bRole}.base`;
      if (!nodeMap.has(b)) addNode(b, resolve(tokens, b), "semantic");
      const ca = tokens.primitive[a];
      const cb = tokens.primitive[b];
      if (!ca || !cb) continue;
      push(`semantic:${SEMANTIC_ROLES[i]}/${bRole}`, "semantic-alignment", [a, b], deltaE2000(ca.lab, cb.lab));
    }
  }

  return createRelationshipGraph({
    nodes: [...nodeMap.values()],
    edges,
    context: {
      ...(options.mode ? { mode: options.mode } : {}),
      usage: "theme-studio",
      ...(neutralRef ? { surfaceNodeId: neutralRef } : {}),
    },
  });
}
