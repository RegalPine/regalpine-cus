// CUS-07-03 §5.2/§5.6/§16.1：关系图探索用例（Application 编排，零算法）。
//
// 关系数据只由 @cus/palette 的领域推导产生（复用 CUS-03-01 关系类型，不新造分类）。
// global / local / focused 三种视角**只裁剪展示范围，不修改图数据**（§5.6）：
// 上层切回 global 时无需重算，且任何统计口径都以完整图为分母。
//
// @experimental CUS-08-01 §7.4
import type { GeneratedTheme, ThemeMode } from "@cus/core";
import {
  RELATIONSHIP_PRESENTATION_NAME,
  deriveRelationshipGraph,
  edgesOf,
  type RelationshipEdge,
  type RelationshipGraph,
  type RelationshipKind,
} from "@cus/palette";
import {
  type CUSError,
  type RelationshipGraphDTO,
  type Result,
} from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 展示范围（CUS-07-03 §5.6）。 */
export type RelationshipScope = "global" | "local" | "focused";

/** 视角全集（供边界层 schema 直接 import，不在消费侧重写字面量）。 */
export const RELATIONSHIP_SCOPES = ["global", "local", "focused"] as const satisfies readonly RelationshipScope[];

export interface RelationshipExploreOptions {
  mode?: ThemeMode;
  scope?: RelationshipScope;
  /** local / focused 视角的中心节点（语义令牌键或 brand 锚点）。 */
  focusNodeId?: string;
  /** local 视角的跳数，默认 1（直接相邻）。 */
  hops?: number;
  /** 只看某些关系类型（展示过滤，不影响 graph 本体）。 */
  kinds?: readonly RelationshipKind[];
}

export interface RelationshipExplorerView {
  mode: ThemeMode;
  /** 完整领域图：所有统计与检查器的唯一数据源（§5.6）。 */
  graph: RelationshipGraph;
  dto: RelationshipGraphDTO;
  scope: RelationshipScope;
  focusNodeId?: string;
  /** 当前视角应渲染的节点/边；global 时等于全集。 */
  visibleNodeIds: string[];
  visibleEdges: RelationshipEdge[];
  /** 度数与端点索引，供节点视觉编码（大小/描边）使用，不含主观权重。 */
  degree: Record<string, number>;
  /** 各关系类型的边数（以完整图为统计口径）。 */
  kindCounts: Record<string, number>;
  /** 展示名映射（CUS-07-03 §5.2：展示名不构成新类型）。 */
  presentation: Record<string, string>;
}

/** 领域图 → 跨包 DTO（节点色值已由推导层给出）。 */
export function toRelationshipGraphDTO(graph: RelationshipGraph): RelationshipGraphDTO {
  return {
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      color: { oklch: n.oklch, sourceSpace: "oklch" },
      ...(n.role !== undefined ? { role: n.role } : {}),
      ...(n.label !== undefined ? { label: n.label } : {}),
    })),
    edges: graph.edges.map((e) => ({
      id: e.id,
      kind: e.kind,
      endpoints: [...e.endpoints],
      direction: e.direction,
      ...(e.value !== undefined ? { value: e.value } : {}),
      ...(e.metricVersion !== undefined ? { metricVersion: e.metricVersion } : {}),
    })),
    ...(graph.context
      ? {
          context: {
            ...(graph.context.mode !== undefined ? { mode: graph.context.mode } : {}),
            ...(graph.context.usage !== undefined ? { usage: graph.context.usage } : {}),
            ...(graph.context.surfaceNodeId !== undefined
              ? { surfaceNodeId: graph.context.surfaceNodeId }
              : {}),
          },
        }
      : {}),
  };
}

/** 从中心节点做 N 跳邻居扩展（有向/无向一律按邻接处理，超边整条计入）。 */
export function neighborhood(
  graph: RelationshipGraph,
  startNodeId: string,
  hops = 1,
): Set<string> {
  const visited = new Set<string>([startNodeId]);
  let frontier = [startNodeId];
  for (let hop = 0; hop < hops; hop++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const edge of edgesOf(graph, id)) {
        for (const endpoint of edge.endpoints) {
          if (!visited.has(endpoint)) {
            visited.add(endpoint);
            next.push(endpoint);
          }
        }
      }
    }
    frontier = next;
    if (!frontier.length) break;
  }
  return visited;
}

/**
 * 按视角裁剪展示集合（纯函数，返回引用而非克隆，确保「只改展示范围不改数据」）。
 */
export function projectRelationshipScope(
  graph: RelationshipGraph,
  scope: RelationshipScope,
  focusNodeId?: string,
  hops = 1,
): { nodeIds: string[]; edges: RelationshipEdge[] } {
  if (scope === "global" || !focusNodeId) {
    return { nodeIds: graph.nodes.map((n) => n.id), edges: [...graph.edges] };
  }
  const keep =
    scope === "focused"
      ? new Set<string>([focusNodeId])
      : neighborhood(graph, focusNodeId, hops);
  const edges = graph.edges.filter(
    scope === "focused"
      ? (e) => e.endpoints.includes(focusNodeId)
      : (e) => e.endpoints.every((id) => keep.has(id)),
  );
  // focused 视角仍需绘制对端节点，否则边会指向不存在的端点。
  for (const edge of edges) for (const id of edge.endpoints) keep.add(id);
  return {
    nodeIds: graph.nodes.filter((n) => keep.has(n.id)).map((n) => n.id),
    edges,
  };
}

/** 探索主题的色彩关系图（派生 + 视角裁剪 + 度数统计）。 */
export function exploreRelationships(
  input: GeneratedTheme,
  options: RelationshipExploreOptions = {},
  run: UseCaseRunOptions = {},
): Result<RelationshipExplorerView, CUSError> {
  return runGuarded("relationship", () => {
    const mode: ThemeMode = options.mode ?? (input.theme.light ? "light" : "dark");
    const tokens = input.theme[mode];
    if (!tokens) throw new Error(`主题缺少 ${mode} 模式令牌，无法推导关系图`);
    const brand = tokens.primitive["primary.brand"];
    const graph = deriveRelationshipGraph(tokens, {
      mode,
      ...(brand ? { brand } : {}),
    });
    if (!graph.nodes.length) throw new Error("关系图无节点，推导输入不完整");
    const scope = options.scope ?? "global";
    const projected = projectRelationshipScope(
      graph,
      scope,
      options.focusNodeId,
      options.hops ?? 1,
    );
    const visible = options.kinds?.length
      ? projected.edges.filter((e) => options.kinds!.includes(e.kind))
      : projected.edges;
    // 类型过滤后可能留下无人连接的节点，展示集合需与之同步收缩。
    const touched = new Set(visible.flatMap((e) => [...e.endpoints]));
    const visibleNodeIds =
      scope === "global" && !options.kinds?.length
        ? projected.nodeIds
        : projected.nodeIds.filter((id) => touched.has(id));
    const degree: Record<string, number> = {};
    const kindCounts: Record<string, number> = {};
    for (const edge of graph.edges) {
      kindCounts[edge.kind] = (kindCounts[edge.kind] ?? 0) + 1;
      for (const id of edge.endpoints) degree[id] = (degree[id] ?? 0) + 1;
    }
    return {
      mode,
      graph,
      dto: toRelationshipGraphDTO(graph),
      scope,
      ...(options.focusNodeId ? { focusNodeId: options.focusNodeId } : {}),
      visibleNodeIds,
      visibleEdges: visible,
      degree,
      kindCounts,
      presentation: { ...RELATIONSHIP_PRESENTATION_NAME },
    };
  }, run);
}
