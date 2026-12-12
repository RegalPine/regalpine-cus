// cus_theme_relationships —— 色彩关系探索（Phase 2）
//
// 对应页面「色彩关系」视图。`exploreRelationships` 返回的 `RelationshipExplorerView`
// 含完整图（节点可达数百、边上千），因此节点/边一律分页，统计口径取完整图而非当前视角。
import {
  RELATIONSHIP_KINDS,
  RELATIONSHIP_SCOPES,
  exploreRelationships,
  type RelationshipExploreOptions,
  type RelationshipScope,
  THEME_MODES,
  type ThemeMode,
} from "@cus/application";
import { z } from "zod";
import { paginate } from "../adapters/projections.ts";
import { defineTool, limitField, offsetField, pagedSchema, recordSchema, themeIdField } from "./define-tool.ts";

export const themeRelationshipsTool = defineTool({
  name: "cus_theme_relationships",
  title: "色彩关系探索",
  description:
    "探索会话主题内色彩之间的关系图（和谐、对比、区分度、品牌对齐、语义对齐）。可切 global / local / focused 视角并指定中心节点与跳数；节点与边分页返回，统计始终按完整图给出。",
  needsTheme: true,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    mode: z.enum(THEME_MODES).optional().describe("分析哪一套模式"),
    scope: z.enum(RELATIONSHIP_SCOPES).optional().describe("展示范围：global 全集 / local 邻域 / focused 焦点子图"),
    focusNodeId: z.string().max(120).optional().describe("local / focused 视角的中心节点 id（语义令牌键或 brand 锚点）"),
    hops: z.number().int().min(1).max(4).optional().describe("local 视角的跳数，默认 1"),
    kinds: z.array(z.enum(RELATIONSHIP_KINDS)).min(1).optional().describe("只看某些关系类型（展示过滤，不改变图本体）"),
    limit: limitField,
    offset: offsetField,
  }),
  output: z.object({
    themeId: z.string(),
    mode: z.enum(THEME_MODES),
    scope: z.enum(RELATIONSHIP_SCOPES),
    focusNodeId: z.string().nullable(),
    nodeCount: z.number().int(),
    edgeCount: z.number().int(),
    visibleNodeCount: z.number().int(),
    visibleEdgeCount: z.number().int(),
    kindCounts: recordSchema,
    presentation: recordSchema,
    nodes: pagedSchema(recordSchema),
    edges: pagedSchema(recordSchema),
  }),
  run: (ctx, args) => {
    const entry = ctx.theme!;
    const options: RelationshipExploreOptions = {};
    if (typeof args.mode === "string") options.mode = args.mode as ThemeMode;
    if (typeof args.scope === "string") options.scope = args.scope as RelationshipScope;
    if (typeof args.focusNodeId === "string") options.focusNodeId = args.focusNodeId;
    if (typeof args.hops === "number") options.hops = args.hops;
    if (Array.isArray(args.kinds)) options.kinds = args.kinds as RelationshipExploreOptions["kinds"];
    const result = exploreRelationships(entry.theme, options, ctx.runOptions);
    if (!result.ok) return result;
    const view = result.value;
    const nodes = paginate(
      view.dto.nodes.map((node) => ({
        id: node.id,
        oklch: node.color.oklch,
        role: node.role ?? null,
        label: node.label ?? null,
        degree: view.degree[node.id] ?? 0,
      })),
      args.limit as number | undefined,
      args.offset as number | undefined,
    );
    const visible = new Set(view.visibleEdges.map((edge) => edge.id));
    const edges = paginate(
      view.dto.edges
        .filter((edge) => visible.has(edge.id))
        .map((edge) => ({
          id: edge.id,
          kind: edge.kind,
          endpoints: edge.endpoints,
          direction: edge.direction,
          value: edge.value ?? null,
        })),
      args.limit as number | undefined,
      args.offset as number | undefined,
    );
    return {
      structured: {
        themeId: entry.id,
        mode: view.mode,
        scope: view.scope,
        focusNodeId: view.focusNodeId ?? null,
        nodeCount: view.dto.nodes.length,
        edgeCount: view.dto.edges.length,
        visibleNodeCount: view.visibleNodeIds.length,
        visibleEdgeCount: view.visibleEdges.length,
        kindCounts: { ...view.kindCounts },
        presentation: { ...view.presentation },
        nodes,
        edges,
      },
      summary: `主题 ${entry.id} 关系图（${view.scope}）：节点 ${view.dto.nodes.length}（可见 ${view.visibleNodeIds.length}），边 ${view.dto.edges.length}（可见 ${view.visibleEdges.length}）`,
    };
  },
});
