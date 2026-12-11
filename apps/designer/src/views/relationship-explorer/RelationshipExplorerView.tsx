/**
 * RelationshipExplorerView — 色彩关系图探索（CUS-07-03 §5）。
 *
 * 图为 G=(V,E,H)：>2 端点的边按超边处理（§5.2），关系类型直接复用 CUS-03-01 领域词汇，
 * 展示名不构成新类型。global / local / focused 三种视角**只改变展示范围**，
 * 统计口径始终以完整图为分母（§5.6）。
 *
 * 节点用「色块 + 名称 + 分组」三重编码，颜色不作为唯一识别（§5.3）；
 * 线宽只在有明确定义的 kind 上表达强度，否则退化为统一宽度（§5.4）。
 *
 * 降载策略（本视图的可读性契约，均只影响渲染、不改领域数据）：
 * 分区扇区按节点数加权，枢纽入内环；标签默认只给枢纽与当前关联集合；
 * 「区分」边属弱信号，默认不勾选（可用类型筛选显式打开）。
 */
import { useMemo, useState } from "react";
import type { ThemeMode } from "@cus/core";
import { exploreRelationships, isErr, type RelationshipScope } from "@cus/application";
import type { RelationshipKind } from "@cus/theme-schema";
import { useBrandStore } from "../../stores/brand-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { useGamutSupport } from "../../hooks/useGamutSupport";
import { usePersistence } from "../../hooks/usePersistence";
import { PanelCard } from "../../shared/layout/PanelCard";
import { SectionHeading } from "../../shared/layout/SectionHeading";
import { MaterialIcon } from "../../shared/icons/MaterialIcon";
import { useT, type TranslationKey } from "../../i18n";
import { fmt, oklchCss, tokenCss, tokenGroup } from "../../lib/analysis-utils";

const W = 900;
const H = 660;
const CX = W / 2;
const CY = 322;
/** 纵向压缩比：把圆扇区适配到接近 4:3 的画布，同时保持角度关系可读。 */
const Y_SQUASH = 0.76;
/** 环半径阶梯：枢纽占内环（边更短、层次更清楚），叶子顺延到外环。 */
const R_MIN = 150;
const R_STEP = 62;
const R_MAX = 362;
/**
 * 同环两节点中心的最小弧长（px）。必须大于「最大节点直径 + 标签余量」，
 * 否则内环的枢纽（r≈16）会互相压成一片 —— 这正是首版布局的粘连原因。
 */
const MIN_ARC = 52;
/** 分区标签环半径（落在最外环节点之外）。 */
const LABEL_RING = 406;
/** 枢纽阈值：菱形标记与默认标签共用同一口径，避免两套「重要性」定义。 */
const HUB_DEGREE = 8;

type Point = { x: number; y: number };

/** 分区扇区（用于绘制分隔线与分区标题）。 */
type Sector = {
  group: string;
  start: number;
  span: number;
  count: number;
  label: Point;
};

/** 极坐标 → 画布坐标。 */
const polar = (angle: number, radius: number): Point => ({
  x: CX + Math.cos(angle) * radius,
  y: CY + Math.sin(angle) * radius * Y_SQUASH,
});

/**
 * 两端点用二次贝塞尔轻微起拱：近乎共线的边不再完全重合，枢纽的入射边形成可读的束；
 * 超边（>2 端点）仍按折线贯通，保留「一条关系连接多方」的语义。
 */
function edgePath(pts: Point[]): string {
  if (pts.length < 2) return "";
  if (pts.length > 2) {
    return `M ${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ")}`;
  }
  const [a, b] = pts;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const bow = Math.min(30, dist * 0.13);
  const mx = (a.x + b.x) / 2 - (dy / dist) * bow;
  const my = (a.y + b.y) / 2 + (dx / dist) * bow;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/** 标签去掉分区前缀（分区名已标在扇区外侧），缩短文本以降低重叠。 */
const shortLabel = (id: string): string => {
  const dot = id.indexOf(".");
  return dot > 0 ? id.slice(dot + 1) : id;
};

/**
 * 节点半径：随度数增长但设上限，避免超级枢纽（度数 80+）吞掉整张图；
 * 被裁掉的节点退化为小点（标签通道不会为其绘制文本）。
 */
const nodeRadius = (degree: number, shown = true): number =>
  shown ? 4 + Math.min(12, Math.sqrt(degree) * 1.9) : 2.5;

/** 关系类型 → 展示名键（复用领域枚举，不新造分类）。 */
const KIND_ORDER: RelationshipKind[] = [
  "harmony",
  "contrast",
  "distinction",
  "brand-alignment",
  "semantic-alignment",
];

const KIND_KEYS: Record<string, TranslationKey> = {
  harmony: "rel.kind.harmony",
  contrast: "rel.kind.contrast",
  distinction: "rel.kind.distinction",
  "brand-alignment": "rel.kind.brandAlignment",
  "semantic-alignment": "rel.kind.semanticAlignment",
};

/** 关系类型的线型（§5.4 线型区分类别）。 */
const KIND_DASH: Record<string, string | undefined> = {
  harmony: undefined,
  contrast: "7 4",
  distinction: "2 4",
  "brand-alignment": "10 3 2 3",
  "semantic-alignment": "4 4",
};

/**
 * 强度定义（§5.4）：每种 kind 的 value 量纲不同，必须分别归一，
 * 不得把未定义量纲的 value 直接当线宽解释。
 */
const STRENGTH_DEF: Record<string, { normalize: (v: number) => number; label: TranslationKey }> = {
  harmony: { normalize: (v) => Math.min(1, v / 180), label: "rel.unit.deg" },
  contrast: { normalize: (v) => Math.min(1, (v - 1) / 20), label: "rel.unit.ratio" },
  distinction: { normalize: (v) => Math.min(1, v / 60), label: "rel.unit.deltaE" },
  "brand-alignment": { normalize: (v) => Math.min(1, v / 60), label: "rel.unit.deltaE" },
  "semantic-alignment": { normalize: (v) => Math.min(1, v / 60), label: "rel.unit.deltaE" },
};

/** 关系类型 → 关联质量 Finding（§5.7「相关 Finding」，可回指评价结论）。 */
const KIND_FINDINGS: Record<string, string[]> = {
  contrast: ["finding:acc.min-contrast", "constraint:wcag.aa.text"],
  harmony: ["finding:rel.hue-spread"],
  distinction: ["finding:rel.distinction"],
  "brand-alignment": ["finding:brand.anchor-distance"],
  "semantic-alignment": [],
};

const SCOPES: { id: RelationshipScope; key: TranslationKey; hint: TranslationKey }[] = [
  { id: "global", key: "rel.scopeGlobal", hint: "rel.scopeGlobalHint" },
  { id: "local", key: "rel.scopeLocal", hint: "rel.scopeLocalHint" },
  { id: "focused", key: "rel.scopeFocused", hint: "rel.scopeFocusedHint" },
];

/**
 * 分区扇区顺序（沿顺时针）：按语义层次从「承载面」到「状态层」，
 * 相邻分区间的主要关系边（文本↔背景、描边↔背景）因此落在相邻扇区，跨图长边大幅减少。
 */
const GROUP_ORDER = [
  "surface",
  "text",
  "border",
  "action",
  "feedback",
  "brand",
  "interaction",
  "other",
];

const orderOf = (group: string): number => {
  const index = GROUP_ORDER.indexOf(group);
  return index < 0 ? GROUP_ORDER.length : index;
};

/**
 * 默认关系类型集合：「区分」边（ΔE 阈值边）在真实主题里占比过半且信息量低
 * —— 几乎任意两色都满足，是毛线球的主因。默认不勾选，仍可用筛选芯片显式打开。
 */
const DEFAULT_KINDS: RelationshipKind[] = KIND_ORDER.filter(
  (kind) => kind !== "distinction",
);

export default function RelationshipExplorerView() {
  usePersistence();
  const t = useT();
  const brand = useBrandStore((s) => s.brand);
  const designOptions = useBrandStore((s) => s.designOptions);
  const { effectiveSpace } = useGamutSupport(useBrandStore((s) => s.space));
  const { result } = useThemeEngine(brand, designOptions);

  const [mode, setMode] = useState<ThemeMode>(result.theme.light ? "light" : "dark");
  const [scope, setScope] = useState<RelationshipScope>("global");
  const [hops, setHops] = useState(1);
  const [focusNodeId, setFocusNodeId] = useState<string | undefined>();
  const [kinds, setKinds] = useState<RelationshipKind[]>(DEFAULT_KINDS);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [hoverEdge, setHoverEdge] = useState<string | null>(null);
  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [allLabels, setAllLabels] = useState(false);

  const outcome = useMemo(
    () =>
      exploreRelationships(result, {
        mode,
        scope,
        ...(focusNodeId ? { focusNodeId } : {}),
        hops,
        ...(kinds.length ? { kinds } : {}),
      }),
    [result, mode, scope, focusNodeId, hops, kinds],
  );
  const failure = isErr(outcome) ? outcome.error : null;
  const view = isErr(outcome) ? null : outcome.value;

  const graph = view?.graph;
  const focus = focusNodeId ?? selectedNode ?? undefined;

  /** 视角集合：裁剪只影响渲染，不改 graph 本体（§5.6）。 */
  const visibleIds = useMemo(
    () => (view ? new Set(view.visibleNodeIds) : new Set<string>()),
    [view],
  );

  /**
   * 确定性分区布局（无力量导向，故可复现、无抖动）：
   * 1) 扇区角度按分区节点数加权 —— 等分会让 24 节点的组挤成一坨、5 节点的组空转；
   * 2) 组内按度数降序（同度数按 id）填环，枢纽落内环，使其长边变短并向心成束；
   * 3) 每环容量由该半径处的可用弧长反推，保证节点中心间距不低于 MIN_ARC；
   * 4) 相邻环错相半格，避免上下环节点共线被误读成同一层级。
   */
  const layout = useMemo(() => {
    const positions = new Map<string, Point>();
    const sectors: Sector[] = [];
    if (!graph) return { positions, sectors };

    const degreeOf = (id: string) => view?.degree[id] ?? 0;
    const byGroup = new Map<string, string[]>();
    for (const node of graph.nodes) {
      const group = tokenGroup(node.id);
      const list = byGroup.get(group) ?? [];
      list.push(node.id);
      byGroup.set(group, list);
    }
    for (const ids of byGroup.values()) {
      ids.sort((a, b) => degreeOf(b) - degreeOf(a) || a.localeCompare(b));
    }
    const groups = [...byGroup.keys()].sort((a, b) => orderOf(a) - orderOf(b));
    const total = graph.nodes.length || 1;
    let cursor = -Math.PI / 2;

    for (const group of groups) {
      const ids = byGroup.get(group) ?? [];
      const span = (Math.PI * 2 * ids.length) / total;
      const usable = span * 0.86; // 组间留白：相邻分区不视觉粘连
      const start = cursor + (span - usable) / 2;

      // 逐环分配：容量随半径增大（可用弧长变长），度数高的枢纽因此自然落进
      // 节点更少的内环；环数由容量决定而非固定阶梯，小分区不会被迫堆在同一射线上。
      let offset = 0;
      let ring = 0;
      while (offset < ids.length) {
        const radius = Math.min(R_MIN + ring * R_STEP, R_MAX);
        const capacity = Math.max(
          1,
          Math.floor((radius * Y_SQUASH * usable) / MIN_ARC),
        );
        const slice = ids.slice(offset, offset + capacity);
        offset += slice.length;
        const per = Math.max(1, slice.length);
        slice.forEach((id, slot) => {
          // 均匀铺满本分区；相邻环错相半格并环绕回本分区，避免与邻组视觉粘连。
          const frac = ((slot + 0.5) / per + (ring % 2 ? 0.5 / per : 0)) % 1;
          positions.set(id, polar(start + usable * frac, radius));
        });
        ring += 1;
      }

      sectors.push({
        group,
        start: cursor,
        span,
        count: ids.length,
        label: polar(cursor + span / 2, LABEL_RING),
      });
      cursor += span;
    }
    return { positions, sectors };
  }, [graph, view]);

  const nodeById = useMemo(
    () => new Map((graph?.nodes ?? []).map((n) => [n.id, n])),
    [graph],
  );
  /** 邻接索引：悬停/选中时把相邻节点一并抬升为可读集合（超边按全端点计入）。 */
  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const edge of graph?.edges ?? []) {
      for (const id of edge.endpoints) {
        const peers = map.get(id) ?? new Set<string>();
        for (const peer of edge.endpoints) if (peer !== id) peers.add(peer);
        map.set(id, peers);
      }
    }
    return map;
  }, [graph]);
  const selectedNodeData = selectedNode ? nodeById.get(selectedNode) : undefined;
  const selectedEdgeData = selectedEdge
    ? graph?.edges.find((e) => e.id === selectedEdge)
    : undefined;

  /** 高亮锚点：悬停即时生效，无需先点选（§5.5 悬停高亮相邻）。 */
  const anchor = hoverNode ?? selectedNode ?? focusNodeId ?? undefined;

  /** 锚点的关联边（用于聚焦淡化，§5.5）。 */
  const relatedEdges = useMemo(() => {
    if (!graph || !anchor) return new Set<string>();
    return new Set(
      graph.edges.filter((e) => e.endpoints.includes(anchor)).map((e) => e.id),
    );
  }, [graph, anchor]);

  /**
   * 标签集合（可读性关键）：默认只给枢纽节点 + 当前锚点及其相邻节点；
   * 锚点本身高度数时（如表面枢纽 80+ 条边）不再铺开邻居标签，否则又回到满屏文字。
   */
  const labelIds = useMemo(() => {
    const set = new Set<string>();
    if (!graph) return set;
    const degreeOf = (id: string) => view?.degree[id] ?? 0;
    for (const node of graph.nodes) {
      if (!visibleIds.has(node.id)) continue;
      if (allLabels || degreeOf(node.id) >= HUB_DEGREE) set.add(node.id);
    }
    if (anchor) {
      set.add(anchor);
      if (degreeOf(anchor) <= 24) {
        for (const id of adjacency.get(anchor) ?? []) set.add(id);
      }
    }
    return set;
  }, [graph, view, visibleIds, allLabels, anchor]);

  if (failure) {
    return (
      <PanelCard level="low" className="w-full">
        <SectionHeading eyebrow="RELATIONSHIPS" title={t("rel.errorTitle")} />
        <p className="font-code-value text-code-value text-[12px] text-error">
          {failure.code} · {failure.message}
        </p>
      </PanelCard>
    );
  }

  if (!graph || !graph.nodes.length) {
    return (
      <PanelCard level="low" className="w-full">
        <SectionHeading eyebrow="RELATIONSHIPS" title={t("rel.emptyTitle")} />
        <p className="text-[12px] text-on-surface-variant">{t("rel.emptyHint")}</p>
      </PanelCard>
    );
  }

  const edgesToRender = view?.visibleEdges ?? [];
  const totalEdges = graph.edges.length;

  /** 聚焦候选按度数降序：枢纽（关系最多的节点）排在列表最前，便于定位。 */
  const degreeOf = (id: string) => view?.degree[id] ?? 0;
  const focusOptions = [...graph.nodes].sort(
    (a, b) => degreeOf(b.id) - degreeOf(a.id) || a.id.localeCompare(b.id),
  );

  /** 回到默认口径：全局视角 + 默认类型集合 + 清空选择与标签展开。 */
  const resetView = () => {
    setScope("global");
    setKinds(DEFAULT_KINDS);
    setHops(1);
    setFocusNodeId(undefined);
    setSelectedNode(null);
    setSelectedEdge(null);
    setHoverEdge(null);
    setHoverNode(null);
    setAllLabels(false);
  };

  /** 分区在当前锚点所属组时高亮其标题（帮助定位「我在看哪一片」）。 */
  const anchorGroup = anchor ? tokenGroup(anchor) : undefined;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg w-full items-start">
      {/* ── 图主视图 ── */}
      <PanelCard level="low" className="lg:col-span-8">
        <SectionHeading
          eyebrow="RELATIONSHIP EXPLORER"
          title={t("rel.graphTitle")}
          badge={`${graph.nodes.length} ${t("rel.nodes")} · ${edgesToRender.length}/${totalEdges} ${t("rel.edges")}`}
          actions={
            <div className="flex items-center gap-1">
              {(["light", "dark"] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  disabled={m === "dark" && !result.theme.dark}
                  className={`px-2 py-0.5 rounded font-label-sm text-label-sm transition-colors ${
                    mode === m
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:bg-surface-container-high"
                  } disabled:opacity-40`}
                >
                  {t(m === "light" ? "rel.modeLight" : "rel.modeDark")}
                </button>
              ))}
            </div>
          }
        />

        {/* 视角切换（§5.6：只改展示范围） */}
        <div className="flex flex-wrap items-center gap-space-sm">
          {SCOPES.map((item) => {
            const disabled = item.id !== "global" && !focus;
            return (
              <button
                key={item.id}
                onClick={() => setScope(item.id)}
                disabled={disabled}
                title={t(item.hint)}
                className={`px-2 py-1 rounded font-label-sm text-label-sm transition-colors ${
                  scope === item.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                } disabled:opacity-40`}
              >
                {t(item.key)}
              </button>
            );
          })}
          <select
            value={focus ?? ""}
            onChange={(e) => setFocusNodeId(e.target.value || undefined)}
            aria-label={t("rel.ariaFocus")}
            className="bg-surface-container-lowest border border-outline-variant/40 rounded px-2 py-1 font-code-value text-code-value text-[11px] max-w-[220px]"
          >
            <option value="">{t("rel.focusPlaceholder")}</option>
            {focusOptions.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id}
              </option>
            ))}
          </select>
          {scope === "local" && (
            <label className="flex items-center gap-1 text-[11px] text-on-surface-variant">
              {t("rel.hops")}
              <input
                type="number"
                min={1}
                max={3}
                value={hops}
                onChange={(e) => setHops(Math.min(3, Math.max(1, Number(e.target.value))))}
                className="w-12 bg-surface-container-lowest border border-outline-variant/40 rounded px-1 py-0.5 font-code-value text-code-value"
              />
            </label>
          )}
          {/* 密度控制：标签默认只给枢纽，按需展开；重置回默认口径 */}
          <button
            onClick={() => setAllLabels((prev) => !prev)}
            title={t(allLabels ? "rel.labelsHubHint" : "rel.labelsAllHint")}
            className={`flex items-center gap-1 px-2 py-1 rounded font-label-sm text-label-sm transition-colors ${
              allLabels
                ? "bg-primary text-on-primary"
                : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <MaterialIcon name={allLabels ? "label" : "label_off"} size={13} />
            {t(allLabels ? "rel.labelsAll" : "rel.labelsHub")}
          </button>
          <button
            onClick={resetView}
            title={t("rel.resetHint")}
            className="flex items-center gap-1 px-2 py-1 rounded font-label-sm text-label-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <MaterialIcon name="restart_alt" size={13} />
            {t("rel.reset")}
          </button>
        </div>

        {/* 关系类型筛选 */}
        <div className="flex flex-wrap items-center gap-1">
          {KIND_ORDER.map((kind) => {
            const on = kinds.includes(kind);
            return (
              <button
                key={kind}
                onClick={() =>
                  setKinds((prev) =>
                    prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind],
                  )
                }
                className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] transition-colors"
                style={{
                  borderColor: on ? "var(--color-primary)" : "rgba(255,255,255,0.14)",
                  color: on ? "var(--color-primary)" : undefined,
                }}
              >
                <svg width="18" height="6" aria-hidden>
                  <line
                    x1="0"
                    y1="3"
                    x2="18"
                    y2="3"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeDasharray={KIND_DASH[kind]}
                  />
                </svg>
                {t(KIND_KEYS[kind])}
                <span className="font-code-value text-code-value text-[10px] opacity-70">
                  {view?.kindCounts[kind] ?? 0}
                </span>
              </button>
            );
          })}
          {kinds.length > 0 && (
            <button
              onClick={() => setKinds([])}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-on-surface-variant hover:text-on-surface"
            >
              <MaterialIcon name="filter_alt_off" size={13} />
              {t("rel.clearFilters")}
            </button>
          )}
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full bg-surface-container-lowest rounded-lg"
          role="img"
          aria-label={t("rel.ariaGraph", {
            nodes: graph.nodes.length,
            edges: edgesToRender.length,
            scope: t(SCOPES.find((s) => s.id === scope)?.key ?? "rel.scopeGlobal"),
          })}
        >
          <defs>
            <marker
              id="rel-arrow"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <path d="M0,0 L7,3.5 L0,7 z" fill="currentColor" opacity="0.5" />
            </marker>
          </defs>

          {/* 空白处单击清除选择：否则误点后需要绕道检查器才能恢复视图 */}
          <rect
            x="0"
            y="0"
            width={W}
            height={H}
            fill="transparent"
            onClick={() => {
              setSelectedNode(null);
              setSelectedEdge(null);
            }}
          />

          {/* 分区骨架：虚线分隔 + 组名，把「毛线球」读成「片区图」 */}
          {layout.sectors.map((sector) => {
            const from = polar(sector.start, R_MIN - 28);
            const to = polar(sector.start, LABEL_RING + 8);
            const active = anchorGroup === sector.group;
            return (
              <g key={`sector-${sector.group}`}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="currentColor"
                  strokeOpacity={0.12}
                  strokeWidth={1}
                  strokeDasharray="2 5"
                />
                <text
                  x={sector.label.x}
                  y={sector.label.y}
                  textAnchor="middle"
                  fontSize={10.5}
                  letterSpacing="0.08em"
                  className="font-label-sm"
                  fill="currentColor"
                  fillOpacity={active ? 0.95 : 0.5}
                >
                  {t(REL_GROUP_KEYS[sector.group] ?? "rel.group.other")}
                  <tspan fillOpacity={0.6} fontSize={9.5}>
                    {` ${sector.count}`}
                  </tspan>
                </text>
              </g>
            );
          })}

          {(() => {
            /** 无关边先画、相关边后画：SVG 同层无 z-index，绘制顺序即叠放顺序。 */
            const isDim = (edgeId: string) =>
              Boolean(anchor) && !relatedEdges.has(edgeId) && edgeId !== selectedEdge;
            const ordered = [...edgesToRender].sort(
              (a, b) => Number(isDim(a.id)) - Number(isDim(b.id)),
            );
            return ordered.map((edge) => {
              const pts = edge.endpoints
                .map((id) => layout.positions.get(id))
                .filter((p): p is Point => Boolean(p));
              if (pts.length < 2) return null;
              const strength = STRENGTH_DEF[edge.kind];
              const width =
                edge.value !== undefined && strength
                  ? 0.8 + strength.normalize(edge.value) * 2.2
                  : 1.1;
              const dim = isDim(edge.id);
              const focusEdge = hoverEdge === edge.id || edge.id === selectedEdge;
              return (
                <path
                  key={edge.id}
                  d={edgePath(pts)}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={dim ? 0.05 : focusEdge ? 1 : 0.6}
                  strokeWidth={focusEdge ? width + 1.4 : dim ? width * 0.8 : width}
                  strokeDasharray={KIND_DASH[edge.kind]}
                  markerEnd={
                    edge.direction === "directed" && !dim ? "url(#rel-arrow)" : undefined
                  }
                  onMouseEnter={() => setHoverEdge(edge.id)}
                  onMouseLeave={() => setHoverEdge(null)}
                  onClick={() => setSelectedEdge(edge.id)}
                  className="cursor-pointer"
                >
                  <title>{`${edge.id} · ${t(KIND_KEYS[edge.kind])}`}</title>
                </path>
              );
            });
          })()}

          {/* 节点通道：只画圆与枢纽标记（透明命中圆放大可点区域）。 */}
          {graph.nodes.map((node) => {
            const pos = layout.positions.get(node.id);
            if (!pos) return null;
            const shown = visibleIds.has(node.id);
            const isSelected = selectedNode === node.id;
            const isHovered = hoverNode === node.id;
            const degree = degreeOf(node.id);
            const isHub = degree >= HUB_DEGREE;
            // 被裁掉的节点退化为无标签小点：保留上下文但不再参与视觉竞争。
            const r = nodeRadius(degree, shown);
            return (
              <g
                key={node.id}
                opacity={shown ? 1 : 0.16}
                onMouseEnter={() => shown && setHoverNode(node.id)}
                onMouseLeave={() => setHoverNode(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedNode(node.id);
                  setSelectedEdge(null);
                }}
                onDoubleClick={() => {
                  setFocusNodeId(node.id);
                  setScope("local");
                }}
                className="cursor-pointer"
              >
                <title>{`${node.id} · ${degree} ${t("rel.degreeUnit")}`}</title>
                {shown && (
                  <circle cx={pos.x} cy={pos.y} r={r + 6} fill="transparent" />
                )}
                {(isSelected || isHovered) && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r + 5}
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeOpacity={isSelected ? 0.9 : 0.5}
                    strokeWidth={1.4}
                  />
                )}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r}
                  fill={tokenCss(result, mode, node.id, effectiveSpace, node.oklch)}
                  stroke={isSelected ? "#fff" : "rgba(255,255,255,0.28)"}
                  strokeWidth={isSelected ? 2.2 : 1}
                />
                {/* 非颜色标识：枢纽节点加菱形标记，普通节点为圆（§5.3） */}
                {shown && isHub && (
                  <rect
                    x={pos.x + r - 1}
                    y={pos.y - r - 3}
                    width={5}
                    height={5}
                    transform={`rotate(45 ${pos.x + r + 1.5} ${pos.y - r - 0.5})`}
                    fill="var(--color-primary)"
                  />
                )}
              </g>
            );
          })}

          {/* 标签单独成通道：SVG 无 z-index，若与节点同通道，后画的节点圆会压断先画的文本。 */}
          {graph.nodes.map((node) => {
            if (!visibleIds.has(node.id) || !labelIds.has(node.id)) return null;
            const pos = layout.positions.get(node.id);
            if (!pos) return null;
            const isSelected = selectedNode === node.id;
            const isHovered = hoverNode === node.id;
            const r = nodeRadius(degreeOf(node.id), true);
            return (
              <text
                key={`label-${node.id}`}
                x={pos.x}
                y={pos.y + r + 12}
                textAnchor="middle"
                fontSize={10}
                className="font-code-value"
                pointerEvents="none"
                fill="currentColor"
                fillOpacity={
                  isSelected || isHovered || degreeOf(node.id) >= HUB_DEGREE ? 0.92 : 0.62
                }
                stroke="var(--color-surface-container-lowest)"
                strokeWidth={3}
                paintOrder="stroke"
              >
                {shortLabel(node.id)}
              </text>
            );
          })}
        </svg>

        {/* 图例：线型/宽度/标记均有文字说明（§11.2 图表不得仅靠颜色传达信息） */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-space-md gap-y-1 text-[11px] text-on-surface-variant">
          {KIND_ORDER.map((kind) => {
            const hidden = kinds.length > 0 && !kinds.includes(kind);
            return (
              <span
                key={kind}
                className="flex items-center gap-1.5"
                style={{ opacity: hidden ? 0.45 : 1 }}
              >
                <svg width="20" height="6" aria-hidden>
                  <line
                    x1="0"
                    y1="3"
                    x2="20"
                    y2="3"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeDasharray={KIND_DASH[kind]}
                  />
                </svg>
                {t(KIND_KEYS[kind])}
                {hidden && <span className="text-[10px] text-outline">{t("rel.legendHidden")}</span>}
              </span>
            );
          })}
          <span className="flex items-center gap-1.5">
            <svg width="10" height="10" aria-hidden>
              <rect x="2" y="2" width="6" height="6" transform="rotate(45 5 5)" fill="var(--color-primary)" />
            </svg>
            {t("rel.legendHub")}
          </span>
          <span className="flex items-center gap-1.5">
            <svg width="20" height="8" aria-hidden>
              <line x1="0" y1="4" x2="16" y2="4" stroke="currentColor" strokeWidth="1.2" />
              <path d="M16,1 L20,4 L16,7 z" fill="currentColor" />
            </svg>
            {t("rel.legendDirected")}
          </span>
        </div>
        <p className="text-[11px] text-outline">{t("rel.strengthNote")}</p>
        <p className="text-[11px] text-outline">{t("rel.readNote")}</p>
      </PanelCard>

      {/* ── 检查器 ── */}
      <PanelCard level="low" className="lg:col-span-4">
        <SectionHeading
          eyebrow="INSPECTOR"
          title={selectedEdgeData ? t("rel.edgeInspector") : t("rel.nodeInspector")}
        />
        {selectedEdgeData ? (
          <div className="flex flex-col gap-2 text-[12px]">
            <Row label={t("rel.fieldKind")} value={t(KIND_KEYS[selectedEdgeData.kind])} />
            <Row
              label={t("rel.fieldParticipants")}
              value={selectedEdgeData.endpoints.join(" → ")}
            />
            <Row
              label={t("rel.fieldDirection")}
              value={
                selectedEdgeData.direction === "directed"
                  ? t("rel.directed")
                  : t("rel.undirected")
              }
            />
            <Row
              label={t("rel.fieldStrength")}
              value={
                selectedEdgeData.value === undefined
                  ? t("rel.valueUnknown")
                  : `${fmt(selectedEdgeData.value, 3)} ${
                      STRENGTH_DEF[selectedEdgeData.kind]
                        ? t(STRENGTH_DEF[selectedEdgeData.kind].label)
                        : ""
                    }`
              }
            />
            <Row label={t("rel.fieldMetric")} value={selectedEdgeData.metricVersion ?? "—"} />
            <Row
              label={t("rel.fieldHyper")}
              value={
                selectedEdgeData.endpoints.length > 2 ? t("rel.yes") : t("rel.no")
              }
            />
            <Row
              label={t("rel.fieldContext")}
              value={`${graph.context?.mode ?? mode} · ${graph.context?.usage ?? t("rel.usageUnspecified")}`}
            />
            {(KIND_FINDINGS[selectedEdgeData.kind] ?? []).length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {t("rel.fieldFindings")}
                </span>
                {(KIND_FINDINGS[selectedEdgeData.kind] ?? []).map((f) => (
                  <span
                    key={f}
                    className="font-code-value text-code-value text-[11px] text-on-surface-variant"
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
            <p className="text-[11px] text-outline">{t("rel.edgeTraceNote")}</p>
            <button
              onClick={() => setSelectedEdge(null)}
              className="self-start px-2 py-1 rounded bg-surface-container-high text-[11px] hover:bg-surface-container-highest"
            >
              {t("rel.backToNode")}
            </button>
          </div>
        ) : selectedNodeData ? (
          <div className="flex flex-col gap-2 text-[12px]">
            <Row label={t("rel.fieldIdentity")} value={selectedNodeData.id} />
            <Row
              label={t("rel.fieldGroup")}
              value={t(REL_GROUP_KEYS[tokenGroup(selectedNodeData.id)] ?? "rel.group.other")}
            />
            <Row
              label={t("rel.fieldRole")}
              value={selectedNodeData.role ?? t("rel.valueUnknown")}
            />
            <div className="grid grid-cols-3 gap-2 font-code-value text-code-value text-[11px]">
              <Swatch
                css={tokenCss(result, mode, selectedNodeData.id, effectiveSpace, selectedNodeData.oklch)}
              />
              <span>L {fmt(selectedNodeData.oklch.l, 3)}</span>
              <span>C {fmt(selectedNodeData.oklch.c, 4)}</span>
            </div>
            <Row
              label={t("rel.fieldOklch")}
              value={oklchCss(selectedNodeData.oklch)}
            />
            <Row
              label={t("rel.fieldDegree")}
              value={String(view?.degree[selectedNodeData.id] ?? 0)}
            />
            <div className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {t("rel.fieldRelations")}
              </span>
              {(view?.visibleEdges ?? [])
                .filter((e) => e.endpoints.includes(selectedNodeData.id))
                .slice(0, 12)
                .map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      setSelectedEdge(e.id);
                      setSelectedNode(null);
                    }}
                    className="flex items-center gap-1.5 text-[11px] text-left hover:text-primary"
                  >
                    <svg width="16" height="6" aria-hidden>
                      <line
                        x1="0"
                        y1="3"
                        x2="16"
                        y2="3"
                        stroke="currentColor"
                        strokeDasharray={KIND_DASH[e.kind]}
                      />
                    </svg>
                    <span>{t(KIND_KEYS[e.kind])}</span>
                    <span className="font-code-value text-code-value opacity-70">
                      {e.endpoints.find((p) => p !== selectedNodeData.id) ?? e.endpoints.join(",")}
                    </span>
                    {e.value !== undefined && (
                      <span className="ml-auto font-code-value text-code-value">
                        {fmt(e.value, 2)}
                      </span>
                    )}
                  </button>
                ))}
            </div>
            <p className="text-[11px] text-outline">{t("rel.nodeEvidenceNote")}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-[12px] text-on-surface-variant">{t("rel.inspectorIdle")}</p>
            <div className="flex flex-col gap-1 text-[11px] font-code-value text-code-value">
              {KIND_ORDER.map((kind) => (
                <div key={kind} className="flex items-center justify-between">
                  <span>{t(KIND_KEYS[kind])}</span>
                  <span className="text-on-surface-variant">
                    {view?.kindCounts[kind] ?? 0} / {totalEdges}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </PanelCard>
    </div>
  );
}

/** 分组展示名（与 application 层级分组同集合，不新造分类）。 */
const REL_GROUP_KEYS: Record<string, TranslationKey> = {
  surface: "rel.group.surface",
  border: "rel.group.border",
  text: "rel.group.text",
  action: "rel.group.action",
  feedback: "rel.group.feedback",
  brand: "rel.group.brand",
  interaction: "rel.group.interaction",
  other: "rel.group.other",
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="font-label-sm text-label-sm text-on-surface-variant">{label}</span>
      <span className="font-code-value text-code-value text-[11px] text-right break-all">
        {value}
      </span>
    </div>
  );
}

function Swatch({ css }: { css: string }) {
  return (
    <span
      className="inline-block w-full h-4 rounded-sm border border-outline-variant/40"
      style={{ background: css }}
    />
  );
}
