// CUS-03-01 色彩关系领域模型（Domain · 图结构 + 引用完整性，不含推导算法）。
// 注意：与 core 的 `ColorRelationship`（令牌对比/用途约束）是不同概念，故此处不复用该名。
// @experimental CUS-08-01 §7.4
import type { OklchColor } from "@cus/core";

/** 关系类型（CUS-03-01）。 */
export type RelationshipKind =
  | "harmony"
  | "contrast"
  | "distinction"
  | "brand-alignment"
  | "semantic-alignment";

/** 边方向。 */
export type RelationshipDirection = "directed" | "undirected";

/** 关系节点：绑定一个颜色与其语义角色。 */
export interface RelationshipNode {
  readonly id: string;
  readonly oklch: OklchColor;
  readonly role?: string;
  readonly label?: string;
}

/** 关系边：连接 2+ 节点（>2 为超边，表达多色组合关系）。 */
export interface RelationshipEdge {
  readonly id: string;
  readonly kind: RelationshipKind;
  readonly endpoints: readonly string[];
  readonly direction: RelationshipDirection;
  /**
   * 关系强度/评价值，含义随 kind 而定（harmony=色相跨度、contrast=对比度、
   * distinction/semantic-alignment=ΔE00）。必须由领域计算写入，
   * 不得凭空赋值为「主观重要程度」（CUS-07-03 §5.4）。
   */
  readonly value?: number;
  /** 度量版本，供缓存键与可比性判定使用（CUS-04-04 §17.3）。 */
  readonly metricVersion?: string;
}

/** 影响关系判定的上下文。 */
export interface RelationshipContext {
  readonly mode?: "light" | "dark";
  readonly usage?: string;
  readonly surfaceNodeId?: string;
}

/** 关系图对象。 */
export interface RelationshipGraph {
  readonly nodes: readonly RelationshipNode[];
  readonly edges: readonly RelationshipEdge[];
  readonly context?: RelationshipContext;
}

/** 所有边端点均指向已存在节点（引用完整性）。 */
export function hasReferentialIntegrity(g: RelationshipGraph): boolean {
  const ids = new Set(g.nodes.map((n) => n.id));
  return g.edges.every((e) => e.endpoints.length >= 2 && e.endpoints.every((id) => ids.has(id)));
}

/** 节点 id 唯一、端点引用完整、每条边端点数 >=2。 */
export function isValidRelationshipGraph(g: RelationshipGraph): boolean {
  const ids = new Set<string>();
  for (const n of g.nodes) {
    if (ids.has(n.id)) return false;
    ids.add(n.id);
  }
  return hasReferentialIntegrity(g);
}

/** 构造关系图（构造期校验引用完整性，不推导关系值——算法在 Phase 3）。 */
export function createRelationshipGraph(input: {
  nodes: readonly RelationshipNode[];
  edges: readonly RelationshipEdge[];
  context?: RelationshipContext;
}): RelationshipGraph {
  const graph: RelationshipGraph = {
    nodes: Object.freeze([...input.nodes]),
    edges: Object.freeze([...input.edges]),
    context: input.context,
  };
  if (!isValidRelationshipGraph(graph)) {
    throw new Error("RelationshipGraph 引用完整性校验失败（重复节点 id 或悬空端点）");
  }
  return graph;
}

/** 取某节点参与的全部边（纯查询）。 */
export function edgesOf(graph: RelationshipGraph, nodeId: string): RelationshipEdge[] {
  return graph.edges.filter((e) => e.endpoints.includes(nodeId));
}
