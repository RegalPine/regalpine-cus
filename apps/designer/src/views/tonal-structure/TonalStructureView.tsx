/**
 * TonalStructureView — 色调结构分析（CUS-07-02 §5）。
 *
 * 严格分离三个独立维度：Tonal Range（跨度）/ Tonal Distribution（分布）/
 * Tonal Proportion（面积比例），**不合并为单一明度直方图**（§5.2）；
 * 另给出 Tonal Hierarchy，层级由语义角色分组优先、组内按明度排序得出（§5.6）。
 *
 * 布局：8col Range 连续明度轴 + 4col Distribution；下方 Proportion 与 Hierarchy 并列。
 */
import { useMemo, useState } from "react";
import type { ThemeMode } from "@cus/core";
import { analyzeTonalProfile, isErr } from "@cus/application";
import { useBrandStore } from "../../stores/brand-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { useGamutSupport } from "../../hooks/useGamutSupport";
import { usePersistence } from "../../hooks/usePersistence";
import { PanelCard } from "../../shared/layout/PanelCard";
import { SectionHeading } from "../../shared/layout/SectionHeading";
import { MaterialIcon } from "../../shared/icons/MaterialIcon";
import { useT, type TranslationKey } from "../../i18n";
import { fmt, oklchCss, tokenCss } from "../../lib/analysis-utils";

/** 层级分组展示名（与 application 的分组口径一一对应，不新造分类）。 */
const GROUP_LABEL_KEYS: Record<string, TranslationKey> = {
  surface: "tonal.group.surface",
  border: "tonal.group.border",
  text: "tonal.group.text",
  action: "tonal.group.action",
  feedback: "tonal.group.feedback",
  other: "tonal.group.other",
};

/** 明度轴几何（线性 L 轴，§5.3「建议使用连续明度轴」）。 */
const RW = 720;
const RH = 150;
const PAD_X = 44;
const PAD_Y = 26;
const AXIS_W = RW - PAD_X * 2;

export default function TonalStructureView() {
  usePersistence();
  const t = useT();
  const brand = useBrandStore((s) => s.brand);
  const designOptions = useBrandStore((s) => s.designOptions);
  const { effectiveSpace } = useGamutSupport(useBrandStore((s) => s.space));
  const { result } = useThemeEngine(brand, designOptions);

  const [mode, setMode] = useState<ThemeMode>(result.theme.light ? "light" : "dark");
  const [entryId, setEntryId] = useState<string | null>(null);
  const [selection, setSelection] = useState<[number, number] | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const outcome = useMemo(
    () => analyzeTonalProfile(result, { mode }),
    [result, mode],
  );
  const failure = isErr(outcome) ? outcome.error : null;
  const view = isErr(outcome) ? null : outcome.value;
  const entries = view?.entries ?? [];
  const active = entries.find((e) => e.id === entryId) ?? entries[0];
  const hierarchy = view?.hierarchy ?? [];

  const lToX = (l: number) => PAD_X + l * AXIS_W;
  const members = active?.structure.members ?? [];
  const inSelection = (l: number) =>
    !selection || (l >= selection[0] && l <= selection[1]);
  const selected = members.filter((m) => inSelection(m.oklch.l));

  /* ── Range 视图 ── */
  const range = active?.analysis.range;
  const bands = useMemo(() => {
    if (!range) return [];
    const sorted = [...members].sort((a, b) => a.oklch.l - b.oklch.l);
    // 「关键层次边界」= 相邻成员明度间隙 ≥ 最大间隙的一半（数据驱动，非人为分档）。
    const gaps = sorted.slice(1).map((m, i) => m.oklch.l - sorted[i].oklch.l);
    const threshold = gaps.length ? Math.max(...gaps) * 0.5 : 0;
    const out: { from: number; to: number; key: string }[] = [];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].oklch.l - sorted[i - 1].oklch.l >= threshold) {
        out.push({
          from: sorted[i - 1].oklch.l,
          to: sorted[i].oklch.l,
          key: `${sorted[i - 1].id}|${sorted[i].id}`,
        });
      }
    }
    return out;
  }, [members, range]);

  /* ── Distribution 视图 ── */
  const distribution = active?.analysis.distribution;
  const maxCount = distribution ? Math.max(1, ...distribution.counts) : 1;

  /* ── Proportion 视图 ── */
  const ratios = useMemo(() => {
    const source = active?.analysis.proportion.ratios ?? {};
    return Object.entries(source).sort((a, b) => b[1] - a[1]);
  }, [active]);
  const ratioTotal = ratios.reduce((sum, [, v]) => sum + v, 0);

  /* ── Hierarchy 分组 ── */
  const grouped = useMemo(() => {
    const map = new Map<string, typeof hierarchy>();
    for (const item of hierarchy) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [hierarchy]);

  if (failure) {
    return (
      <PanelCard level="low" className="w-full">
        <SectionHeading eyebrow="TONAL" title={t("tonal.errorTitle")} />
        <p className="font-code-value text-code-value text-[12px] text-error">
          {failure.code} · {failure.message}
        </p>
      </PanelCard>
    );
  }

  if (!active || !range || !distribution) {
    return (
      <PanelCard level="low" className="w-full">
        <SectionHeading eyebrow="TONAL" title={t("tonal.emptyTitle")} />
        <p className="text-[12px] text-on-surface-variant">{t("tonal.emptyHint")}</p>
      </PanelCard>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg w-full items-start">
      {/* ── Tonal Range ── */}
      <PanelCard level="low" className="lg:col-span-8">
        <SectionHeading
          eyebrow="TONAL RANGE"
          title={t("tonal.rangeTitle")}
          badge={`L ${fmt(range.minLightness, 3)} → ${fmt(range.maxLightness, 3)} · ${t("tonal.span")} ${fmt(range.span, 3)}`}
          actions={
            <div className="flex items-center gap-1">
              {(["light", "dark"] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setSelection(null);
                  }}
                  disabled={m === "dark" && !result.theme.dark}
                  className={`px-2 py-0.5 rounded font-label-sm text-label-sm transition-colors ${
                    mode === m
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:bg-surface-container-high"
                  } disabled:opacity-40`}
                >
                  {t(m === "light" ? "tonal.modeLight" : "tonal.modeDark")}
                </button>
              ))}
            </div>
          }
        />

        <select
          value={active.id}
          onChange={(e) => {
            setEntryId(e.target.value);
            setSelection(null);
          }}
          aria-label={t("tonal.ariaObject")}
          className="bg-surface-container-lowest border border-outline-variant/40 rounded px-2 py-1 font-code-value text-code-value text-[11px] text-on-surface w-full max-w-[320px]"
        >
          {entries.map((e) => (
            <option key={e.id} value={e.id}>
              {e.role} · {e.mode ?? mode} · {e.structure.members.length}{" "}
              {t("tonal.members")}
            </option>
          ))}
        </select>

        <svg
          viewBox={`0 0 ${RW} ${RH}`}
          className="w-full"
          role="img"
          aria-label={t("tonal.ariaRange", {
            min: fmt(range.minLightness, 2),
            max: fmt(range.maxLightness, 2),
            count: members.length,
          })}
        >
          {/* 连续明度轴底色：0→1 线性灰阶，提供「轴与单位」 */}
          <defs>
            <linearGradient id="tonal-axis" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000" />
              <stop offset="100%" stopColor="#fff" />
            </linearGradient>
          </defs>
          <rect
            x={PAD_X}
            y={RH - PAD_Y - 14}
            width={AXIS_W}
            height={14}
            fill="url(#tonal-axis)"
            opacity={0.55}
          />
          {/* 主明度范围（min→max）覆盖带 */}
          <rect
            x={lToX(range.minLightness)}
            y={RH - PAD_Y - 14}
            width={Math.max(1, lToX(range.maxLightness) - lToX(range.minLightness))}
            height={14}
            fill="none"
            stroke="var(--color-primary, #7aa2ff)"
            strokeWidth={1.5}
          />
          {/* 关键层次边界（数据驱动的间隙） */}
          {bands.map((b) => (
            <g key={b.key}>
              <line
                x1={lToX((b.from + b.to) / 2)}
                y1={18}
                x2={lToX((b.from + b.to) / 2)}
                y2={RH - PAD_Y - 14}
                stroke="currentColor"
                strokeOpacity={0.25}
                strokeDasharray="3 3"
              />
            </g>
          ))}
          {/* 选区 */}
          {selection && (
            <rect
              x={lToX(selection[0])}
              y={12}
              width={Math.max(1, lToX(selection[1]) - lToX(selection[0]))}
              height={RH - PAD_Y - 26}
              fill="var(--color-primary, #7aa2ff)"
              opacity={0.16}
            />
          )}
          {/* 成员刻度：形状 + 文本标签，不单靠颜色区分（§11.2） */}
          {members.map((m) => (
            <g
              key={m.id}
              onMouseEnter={() => setHovered(m.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setSelection([Math.max(0, m.oklch.l - 0.08), Math.min(1, m.oklch.l + 0.08)])}
              className="cursor-pointer"
            >
              <rect
                x={lToX(m.oklch.l) - 6}
                y={RH - PAD_Y - 34}
                width={12}
                height={12}
                rx={2}
                fill={tokenCss(result, mode, m.id, effectiveSpace, m.oklch)}
                stroke={hovered === m.id ? "#fff" : "rgba(255,255,255,0.35)"}
                strokeWidth={hovered === m.id ? 2 : 1}
                opacity={inSelection(m.oklch.l) ? 1 : 0.35}
              />
              <text
                x={lToX(m.oklch.l)}
                y={RH - PAD_Y - 40}
                textAnchor="middle"
                className="font-code-value"
                fontSize={9}
                fill="currentColor"
                fillOpacity={0.7}
              >
                {m.step ?? m.id.split(".").pop()}
              </text>
            </g>
          ))}
          {/* 轴刻度 */}
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
            <g key={tick}>
              <line
                x1={lToX(tick)}
                y1={RH - PAD_Y}
                x2={lToX(tick)}
                y2={RH - PAD_Y + 4}
                stroke="currentColor"
                strokeOpacity={0.5}
              />
              <text
                x={lToX(tick)}
                y={RH - 8}
                textAnchor="middle"
                fontSize={9}
                className="font-code-value"
                fill="currentColor"
                fillOpacity={0.65}
              >
                {tick.toFixed(2)}
              </text>
            </g>
          ))}
        </svg>

        <div className="flex flex-wrap items-center gap-space-md text-[11px] text-on-surface-variant">
          <span className="font-label-sm text-label-sm">
            {t("tonal.axisUnit")}
          </span>
          <button
            onClick={() => setSelection(null)}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-high hover:bg-surface-container-highest transition-colors"
          >
            <MaterialIcon name="filter_alt_off" size={14} />
            {t("tonal.clearSelection")}
          </button>
          <span className="font-code-value text-code-value">
            {selection
              ? t("tonal.selectionInfo", {
                  from: fmt(selection[0], 2),
                  to: fmt(selection[1], 2),
                  count: selected.length,
                })
              : t("tonal.selectionNone")}
          </span>
        </div>

        <p className="text-[11px] text-outline">{t("tonal.rangeSource")}</p>
      </PanelCard>

      {/* ── Tonal Distribution ── */}
      <PanelCard level="low" className="lg:col-span-4">
        <SectionHeading
          eyebrow="TONAL DISTRIBUTION"
          title={t("tonal.distTitle")}
          badge={`${active.analysis.memberCount} ${t("tonal.samples")}`}
        />
        <svg
          viewBox="0 0 320 170"
          className="w-full"
          role="img"
          aria-label={t("tonal.ariaDistribution", {
            counts: distribution.counts.join(", "),
          })}
        >
          {distribution.counts.map((count, i) => {
            const w = 300 / distribution.counts.length;
            const h = (count / maxCount) * 110;
            return (
              <g key={i}>
                <rect
                  x={10 + i * w + 2}
                  y={130 - h}
                  width={w - 4}
                  height={h}
                  rx={3}
                  fill="var(--color-primary, #7aa2ff)"
                  opacity={0.35 + 0.5 * (count / maxCount)}
                />
                <text
                  x={10 + i * w + w / 2}
                  y={124 - h}
                  textAnchor="middle"
                  fontSize={10}
                  className="font-code-value"
                  fill="currentColor"
                >
                  {count}
                </text>
                <text
                  x={10 + i * w + w / 2}
                  y={143}
                  textAnchor="middle"
                  fontSize={8}
                  className="font-code-value"
                  fill="currentColor"
                  fillOpacity={0.6}
                >
                  {fmt(distribution.buckets[i], 1)}–{fmt(distribution.buckets[i + 1], 1)}
                </text>
              </g>
            );
          })}
          {/* 密度折线：与柱状同口径，提供第二种可读表达 */}
          <polyline
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.55}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            points={distribution.counts
              .map(
                (count, i) =>
                  `${10 + (300 / distribution.counts.length) * (i + 0.5)},${130 - (count / maxCount) * 110}`,
              )
              .join(" ")}
          />
        </svg>
        <div className="flex items-center gap-space-md text-[11px] text-on-surface-variant">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-primary/60" />
            {t("tonal.legendBars")}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 bg-current opacity-60" />
            {t("tonal.legendDensity")}
          </span>
        </div>
        {/* §5.4：不同图表必须标注统计口径 */}
        <p className="text-[11px] text-outline">{t("tonal.distBasis")}</p>
      </PanelCard>

      {/* ── Tonal Proportion ── */}
      <PanelCard level="low" className="lg:col-span-6">
        <SectionHeading
          eyebrow="TONAL PROPORTION"
          title={t("tonal.propTitle")}
          badge={active.analysis.proportion ? t("tonal.normalized") : t("tonal.raw")}
        />
        <div
          className="flex w-full h-8 rounded overflow-hidden border border-outline-variant/30"
          role="img"
          aria-label={t("tonal.ariaProportion", {
            top: ratios
              .slice(0, 3)
              .map(([id, v]) => `${id} ${(v * 100).toFixed(1)}%`)
              .join(", "),
          })}
        >
          {ratios.map(([id, value]) => (
            <div
              key={id}
              title={`${id} · ${((value / ratioTotal) * 100).toFixed(1)}%`}
              className="h-full first:border-l-0 border-l border-surface/40"
              style={{
                width: `${(value / Math.max(ratioTotal, 1e-6)) * 100}%`,
                background: tokenCss(result, mode, id, effectiveSpace),
              }}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-space-md gap-y-1 max-h-[180px] overflow-auto">
          {ratios.slice(0, 12).map(([id, value]) => (
            <div key={id} className="flex items-center gap-2 text-[11px]">
              <span
                className="w-3 h-3 rounded-sm shrink-0 border border-outline-variant/40"
                style={{ background: tokenCss(result, mode, id, effectiveSpace) }}
              />
              <span className="font-code-value text-code-value text-on-surface truncate">
                {id}
              </span>
              <span className="ml-auto font-code-value text-code-value text-on-surface-variant">
                {((value / Math.max(ratioTotal, 1e-6)) * 100).toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-outline">{t("tonal.propBasis")}</p>
      </PanelCard>

      {/* ── Tonal Hierarchy ── */}
      <PanelCard level="low" className="lg:col-span-6">
        <SectionHeading
          eyebrow="TONAL HIERARCHY"
          title={t("tonal.hierTitle")}
          badge={`${hierarchy.length} ${t("tonal.tokens")}`}
        />
        <div className="flex flex-col gap-space-md max-h-[320px] overflow-auto">
          {grouped.map(([group, items]) => (
            <div key={group}>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-label-sm text-label-sm text-primary">
                  {t(GROUP_LABEL_KEYS[group] ?? "tonal.group.other")}
                </span>
                <span className="font-code-value text-code-value text-[10px] text-outline">
                  {items.length}
                </span>
              </div>
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => (
                  <li
                    key={item.tokenId}
                    className="flex items-center gap-2 text-[11px] pl-3 border-l border-outline-variant/30"
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0 border border-outline-variant/40"
                      style={{ background: oklchCss(item.oklch) }}
                    />
                    <span className="font-code-value text-code-value text-on-surface truncate">
                      {item.tokenId}
                    </span>
                    <span className="font-code-value text-code-value text-[10px] text-outline">
                      L {fmt(item.lightness, 2)}
                    </span>
                    <span className="ml-auto font-code-value text-code-value text-[10px] text-on-surface-variant">
                      #{item.rank}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-outline">{t("tonal.hierBasis")}</p>
      </PanelCard>
    </div>
  );
}
