// CUS-08-02 §6.5：色彩关系图数据契约（对应 CUS-03 关系模型）。
// @experimental CUS-08-01 §7.4
import type { ColorDTO } from "./color-dto";

/** 关系类型（CUS-03-01）。 */
export type RelationshipKind =
  | "harmony"
  | "contrast"
  | "distinction"
  | "brand-alignment"
  | "semantic-alignment";

/** 图边方向。 */
export type RelationshipDirection = "directed" | "undirected";

// 运行时枚举全集：供边界层（如 MCP tool schema）直接 import，避免在消费侧重写
// 字面量造成与契约漂移（CUS-08-02 §8.2 契约单一来源）。
/** 关系类型全集。 */
export const RELATIONSHIP_KINDS = [
  "harmony",
  "contrast",
  "distinction",
  "brand-alignment",
  "semantic-alignment",
] as const satisfies readonly RelationshipKind[];

/** 图边方向全集。 */
export const RELATIONSHIP_DIRECTIONS = ["directed", "undirected"] as const satisfies readonly RelationshipDirection[];

/** 关系节点：绑定一个颜色及其语义角色。 */
export interface RelationshipNodeDTO {
  id: string;
  color: ColorDTO;
  role?: string;
  label?: string;
}

/** 关系边：量化两节点（或超边多节点）之间的关系。 */
export interface RelationshipEdgeDTO {
  id: string;
  kind: RelationshipKind;
  /** 端点节点 id；>2 表示超边（多色组合关系）。 */
  endpoints: string[];
  direction: RelationshipDirection;
  /** 关系强度/评价值（含义随 kind 而定，禁止压缩为单一总分）。 */
  value?: number;
  /** 度量版本（供缓存键使用，CUS-04-04 §17.3）。 */
  metricVersion?: string;
}

/** 关系上下文：影响关系判定的场景信息。 */
export interface RelationshipContextDTO {
  mode?: "light" | "dark";
  usage?: string;
  surfaceNodeId?: string;
}

/** 关系图 DTO。 */
export interface RelationshipGraphDTO {
  nodes: RelationshipNodeDTO[];
  edges: RelationshipEdgeDTO[];
  context?: RelationshipContextDTO;
}
