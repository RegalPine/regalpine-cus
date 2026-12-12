// CUS-07-03 §16.2/§16.3：设计风格画像的视图模型契约（Studio 呈现层与 Application 之间的边界）。
//
// 契约要点（不得在实现层弱化）：
//  - §7.3 描述性标签（descriptiveLabels）只是辅助解释，特征数据（features）才是画像本体；
//  - §7.6 每条特征必须携带定义、计算方法、上下文、置信度与证据引用，不可靠时给出
//    status = unknown / inconclusive / not-applicable，禁止把缺失值伪装成 0；
//  - §7.4 画像角色四值（current/target/reference/candidate）决定比较语义；
//  - §7.5 雷达图不得成为唯一表达，故视图模型同时保留数值与离散形态字段。
// @experimental CUS-08-01 §7.4
import type { TonalProfileDTO } from "./tonal-dto";

/** CUS-07-03 §7.4：画像在比较语境中的角色。 */
export type StyleProfileRole = "current" | "target" | "reference" | "candidate";

/** CUS-07-03 §16.3：特征可用状态（缺失与不可判定必须显式区分）。 */
export type StyleFeatureStatus =
  | "available"
  | "unknown"
  | "inconclusive"
  | "not-applicable";

/** 特征分组（CUS-07-03 §7.2 九类特征组的最小可呈现集合）。 */
export type StyleFeatureCategory =
  | "hue"
  | "chroma"
  | "lightness"
  | "tonal"
  | "temperature"
  | "relationship"
  | "density"
  | "brand"
  | "context";

// 运行时枚举全集：供边界层（如 MCP tool schema）直接 import，避免在消费侧重写
// 字面量造成与契约漂移（CUS-08-02 §8.2 契约单一来源）。
/** 画像角色全集（§7.4）。 */
export const STYLE_PROFILE_ROLES = ["current", "target", "reference", "candidate"] as const satisfies readonly StyleProfileRole[];

/** 特征可用状态全集（§16.3）。 */
export const STYLE_FEATURE_STATUSES = [
  "available",
  "unknown",
  "inconclusive",
  "not-applicable",
] as const satisfies readonly StyleFeatureStatus[];

/** 特征分组全集（§7.2 九类）。 */
export const STYLE_FEATURE_CATEGORIES = [
  "hue",
  "chroma",
  "lightness",
  "tonal",
  "temperature",
  "relationship",
  "density",
  "brand",
  "context",
] as const satisfies readonly StyleFeatureCategory[];

/** 单条风格特征视图（CUS-07-03 §16.3）。 */
export interface StyleFeatureDTO {
  id: string;
  category: StyleFeatureCategory;
  /** 展示名（人类可读，不作为新分类定义）。 */
  name: string;
  /** 当前值；status ≠ available 时应为 undefined 而非 0。 */
  value?: number | string | number[];
  /** 该特征的可比区间（用于刻度与归一展示）。 */
  range?: { min?: number; max?: number };
  unit?: string;
  /** 特征含义（§7.6「定义」）。 */
  definition: string;
  /** 计算方法说明（§7.6「计算方法」）。 */
  calculationMethod?: string;
  /** 评价上下文（模式 / 用途 / 样本范围，§7.6「上下文」）。 */
  context?: string;
  /** 0~1；样本不足或方法不确定时必须下调（§7.6「置信度」）。 */
  confidence?: number;
  status: StyleFeatureStatus;
  /** 证据引用 id（指向分析快照或质量 Finding，§7.6「来源」）。 */
  evidenceReferences: string[];
  /** 关联的质量发现 id（§7.6「关联 Finding」）。 */
  relatedFindingIds?: string[];
}

/** 风格画像视图模型（CUS-07-03 §16.2）。 */
export interface StyleProfileDTO {
  id: string;
  role: StyleProfileRole;
  name: string;
  /** 所属上下文（主题/方案/模式）标识。 */
  contextId: string;
  features: StyleFeatureDTO[];
  /** 辅助标签，不得替代 features（§7.3）。 */
  descriptiveLabels: string[];
  evidenceReferences: string[];
  confidence?: number;
  /** 画像派生逻辑版本，保证可复现比较（§7.1）。 */
  version: string;
  /** 离散策略取向（协调/对比/中性/分布），供非雷达图表达使用（§7.5）。 */
  strategies?: {
    harmony?: string;
    contrast?: string;
    neutral?: string;
    distribution?: string;
    semantic?: string;
    chromaBias?: string;
    tonalSpanClass?: string;
  };
  /** 面积比例四元组（和≈1），与 TonalProfileDTO.proportion 同语义。 */
  proportion?: { surface: number; text: number; accent: number; semantic: number };
  /** 关联的色调层次画像（Range/Distribution/Proportion 不得合并，CUS-07-02 §5）。 */
  tonal?: TonalProfileDTO;
}

/** 画像两两比较的特征级差异（CUS-07-03 §17.2 compareProfiles）。 */
export interface StyleFeatureDiffDTO {
  featureId: string;
  category: StyleFeatureCategory;
  /** 任一侧特征状态非 available 时该差异不可判定。 */
  comparable: boolean;
  baseValue?: number | string | number[];
  targetValue?: number | string | number[];
  /** 数值差（target - base）；非数值特征为 undefined。 */
  delta?: number;
  /** 差异显著性说明（由上层给出文案，契约只承载结果）。 */
  note?: string;
}

/** 画像比较结果视图模型。 */
export interface StyleProfileComparisonDTO {
  baseProfileId: string;
  targetProfileId: string;
  diffs: StyleFeatureDiffDTO[];
  /** 总体相似度 0~1（仅当可比特征 ≥ 半数时给出）。 */
  similarity?: number;
  evidenceReferences: string[];
}

/** 画像比较的最小可比性要求（低于此比例不得输出总体相似度）。 */
export const STYLE_COMPARABILITY_RATIO = 0.5;

/** 由特征置信度聚合出画像级置信度：低样本特征不得被高样本特征平均掉。 */
export function aggregateStyleConfidence(
  features: readonly StyleFeatureDTO[],
): number | undefined {
  const scored = features
    .filter((f) => f.status === "available" && f.confidence !== undefined)
    .map((f) => f.confidence as number);
  if (!scored.length) return undefined;
  return Math.min(...scored);
}
