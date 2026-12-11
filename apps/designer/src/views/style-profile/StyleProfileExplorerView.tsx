/**
 * StyleProfileExplorerView — 风格画像探索（CUS-07-03 §7）。
 *
 * 画像本体是 features，descriptiveLabels 只作辅助解释（§7.3）；支持四种画像角色
 * current / target / reference / candidate（§7.4）。可视化覆盖 §7.5 要求的
 * Feature Summary / Distribution / Tonal Profile / Relationship Profile /
 * Profile Comparison / Evidence View 六种表达——**雷达图仅为辅助**，
 * 且缺失项不画成零值、每条轴标注自身归一量程。
 */
import { useMemo, useState } from "react";
import type { ThemeMode } from "@cus/core";
import {
  compareStyles,
  deriveStyle,
  isErr,
  type StyleFeatureDTO,
  type StyleProfileDTO,
  type StyleProfileRole,
} from "@cus/application";
import { useBrandStore } from "../../stores/brand-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { useGamutSupport } from "../../hooks/useGamutSupport";
import { usePersistence } from "../../hooks/usePersistence";
import { PanelCard } from "../../shared/layout/PanelCard";
import { SectionHeading } from "../../shared/layout/SectionHeading";
import { MaterialIcon } from "../../shared/icons/MaterialIcon";
import { useT, type TranslationKey } from "../../i18n";
import { fmt, oklchCss } from "../../lib/analysis-utils";

const ROLES: { id: StyleProfileRole; key: TranslationKey; hint: TranslationKey }[] = [
  { id: "current", key: "style.roleCurrent", hint: "style.roleCurrentHint" },
  { id: "target", key: "style.roleTarget", hint: "style.roleTargetHint" },
  { id: "reference", key: "style.roleReference", hint: "style.roleReferenceHint" },
  { id: "candidate", key: "style.roleCandidate", hint: "style.roleCandidateHint" },
];

const STATUS_KEYS: Record<string, TranslationKey> = {
  available: "style.statusAvailable",
  unknown: "style.statusUnknown",
  inconclusive: "style.statusInconclusive",
  "not-applicable": "style.statusNotApplicable",
};

const STATUS_TONE: Record<string, string> = {
  available: "bg-primary/20 text-primary",
  unknown: "bg-surface-container-highest text-on-surface-variant",
  inconclusive: "bg-tertiary-container/30 text-tertiary",
  "not-applicable": "bg-error-container/40 text-on-error-container",
};

/** 离散策略取向展示名（与 StyleProfileDTO.strategies 字段一一对应）。 */
const STRATEGY_KEYS: Record<string, TranslationKey> = {
  harmony: "style.strategyHarmony",
  contrast: "style.strategyContrast",
  neutral: "style.strategyNeutral",
  distribution: "style.strategyDistribution",
  semantic: "style.strategySemantic",
  chromaBias: "style.strategyChromaBias",
  tonalSpanClass: "style.strategyTonalSpan",
};

const CATEGORY_KEYS: Record<string, TranslationKey> = {
  hue: "style.categoryHue",
  chroma: "style.categoryChroma",
  lightness: "style.categoryLightness",
  tonal: "style.categoryTonal",
  temperature: "style.categoryTemperature",
  relationship: "style.categoryRelationship",
  density: "style.categoryDensity",
  brand: "style.categoryBrand",
  context: "style.categoryContext",
};

const RADAR = { cx: 190, cy: 175, r: 108 };

/** 特征值展示：非 available 一律显示占位符，绝不把缺失渲染成 0（§7.5）。 */
function featureValue(feature: StyleFeatureDTO): string {
  if (feature.status !== "available" || feature.value === undefined) return "—";
  if (typeof feature.value === "number") return fmt(feature.value, 3);
  if (Array.isArray(feature.value)) return feature.value.map((v) => fmt(v, 2)).join(" / ");
  return feature.value;
}

export default function StyleProfileExplorerView() {
  usePersistence();
  const t = useT();
  const brand = useBrandStore((s) => s.brand);
  const designOptions = useBrandStore((s) => s.designOptions);
  const { effectiveSpace } = useGamutSupport(useBrandStore((s) => s.space));
  const { result } = useThemeEngine(brand, designOptions);

  const [mode, setMode] = useState<ThemeMode>(result.theme.light ? "light" : "dark");
  const [role, setRole] = useState<StyleProfileRole>("current");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pinned, setPinned] = useState<StyleProfileDTO | null>(null);
  const [baseline, setBaseline] = useState<"none" | "other-mode" | "pinned">("none");

  const outcome = useMemo(
    () => deriveStyle(result, { mode, role }),
    [result, mode, role],
  );
  const failure = isErr(outcome) ? outcome.error : null;
  const current = isErr(outcome) ? null : outcome.value;

  /** 对照画像：反向模式（reference 语义）或用户钉选的快照（candidate 语义）。 */
  const counterpart = useMemo(() => {
    if (baseline === "none") return null;
    if (baseline === "pinned") return pinned;
    const otherMode: ThemeMode = mode === "light" ? "dark" : "light";
    if (!result.theme[otherMode]) return null;
    const r = deriveStyle(result, { mode: otherMode, role: "reference" });
    return isErr(r) ? null : r.value;
  }, [baseline, pinned, result, mode]);

  const comparison = useMemo(() => {
    if (!current || !counterpart) return null;
    const r = compareStyles(current, counterpart);
    return isErr(r) ? null : r.value;
  }, [current, counterpart]);

  const features = current?.features ?? [];
  const proportion = current?.proportion;
  const radarAxes = features.filter(
    (f) => f.status === "available" && typeof f.value === "number" && f.range?.max,
  );
  const radarMissing = features.length - radarAxes.length;

  if (failure) {
    return (
      <PanelCard level="low" className="w-full">
        <SectionHeading eyebrow="STYLE" title={t("style.errorTitle")} />
        <p className="font-code-value text-code-value text-[12px] text-error">
          {failure.code} · {failure.message}
        </p>
      </PanelCard>
    );
  }

  if (!current) {
    return (
      <PanelCard level="low" className="w-full">
        <SectionHeading eyebrow="STYLE" title={t("style.emptyTitle")} />
        <p className="text-[12px] text-on-surface-variant">{t("style.emptyHint")}</p>
      </PanelCard>
    );
  }

  const polar = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, radarAxes.length);
    // 几何不夹断：>1 的比例用于外圈标签位，数据比例在调用点自行夹断（缺失项不参与）。
    const radius = RADAR.r * Math.max(0, ratio);
    return {
      x: Number((RADAR.cx + Math.cos(angle) * radius).toFixed(1)),
      y: Number((RADAR.cy + Math.sin(angle) * radius).toFixed(1)),
    };
  };
  const toPoints = (values: number[]) =>
    values.map((ratio, i) => {
      const { x, y } = polar(i, ratio);
      return `${x},${y}`;
    });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg w-full items-start">
      {/* ── 控制条 ── */}
      <PanelCard level="lowest" className="lg:col-span-12">
        <div className="flex flex-wrap items-center gap-space-md">
          <div className="flex items-center gap-2 min-w-[220px]">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.profile")}
            </span>
            <span className="font-ui text-[14px] font-semibold text-on-surface">
              {current.name}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-surface-container-high font-code-value text-code-value text-[10px] text-on-surface-variant">
              v{current.version}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-surface-container-high font-code-value text-code-value text-[10px] text-on-surface-variant">
              {t("style.confidence")} {current.confidence !== undefined ? fmt(current.confidence, 4) : "—"}
            </span>
          </div>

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
                {t(m === "light" ? "style.modeLight" : "style.modeDark")}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.role")}
            </span>
            {ROLES.map((item) => (
              <button
                key={item.id}
                onClick={() => setRole(item.id)}
                title={t(item.hint)}
                className={`px-2 py-0.5 rounded font-label-sm text-label-sm transition-colors ${
                  role === item.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t(item.key)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 ml-auto">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.baseline")}
            </span>
            <select
              value={baseline}
              onChange={(e) => setBaseline(e.target.value as typeof baseline)}
              aria-label={t("style.baseline")}
              className="bg-surface-container-lowest border border-outline-variant/40 rounded px-2 py-1 font-code-value text-code-value text-[11px]"
            >
              <option value="none">{t("style.baselineNone")}</option>
              <option value="other-mode">{t("style.baselineOtherMode")}</option>
              <option value="pinned" disabled={!pinned}>
                {pinned ? `${t("style.baselinePinned")} · ${pinned.name}` : t("style.baselineNoPin")}
              </option>
            </select>
            <button
              onClick={() => setPinned({ ...current, id: `${current.id}#pinned`, role: "candidate" })}
              className="flex items-center gap-1 px-2 py-1 rounded bg-surface-container-high text-[11px] hover:bg-surface-container-highest"
            >
              <MaterialIcon name="push_pin" size={14} />
              {t("style.pin")}
            </button>
            {pinned && (
              <button
                onClick={() => {
                  setPinned(null);
                  if (baseline === "pinned") setBaseline("none");
                }}
                className="px-2 py-1 rounded text-[11px] text-on-surface-variant hover:text-on-surface"
              >
                {t("style.unpin")}
              </button>
            )}
          </div>
        </div>

        {/* §7.3：标签是辅助解释，不替代特征数据 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-label-sm text-label-sm text-on-surface-variant">
            {t("style.labels")}
          </span>
          {current.descriptiveLabels.map((label) => (
            <span
              key={label}
              className="px-1.5 py-0.5 rounded-full bg-surface-container-high text-[11px] text-on-surface"
            >
              {label}
            </span>
          ))}
          <span className="text-[11px] text-outline">{t("style.labelsNote")}</span>
        </div>
      </PanelCard>

      {/* ── Feature Summary + Evidence（§7.6 展开） ── */}
      <PanelCard level="low" className="lg:col-span-7">
        <SectionHeading
          eyebrow="FEATURE SUMMARY"
          title={t("style.featureTitle")}
          badge={`${features.filter((f) => f.status === "available").length}/${features.length} ${t("style.available")}`}
        />
        <ul className="flex flex-col divide-y divide-outline-variant/20">
          {features.map((feature) => (
            <li key={feature.id} className="py-1.5">
              <button
                onClick={() => setExpanded(expanded === feature.id ? null : feature.id)}
                className="w-full flex items-center gap-2 text-left"
                aria-expanded={expanded === feature.id}
              >
                <span
                  className={`px-1.5 py-0.5 rounded font-label-sm text-label-sm shrink-0 ${STATUS_TONE[feature.status] ?? ""}`}
                >
                  {t(STATUS_KEYS[feature.status] ?? "style.statusUnknown")}
                </span>
                <span className="font-ui text-[13px] text-on-surface">{feature.name}</span>
                <span className="font-code-value text-code-value text-[11px] text-outline">
                  {t(CATEGORY_KEYS[feature.category] ?? "style.categoryContext")}
                </span>
                <span className="ml-auto font-code-value text-code-value text-[12px] text-on-surface">
                  {featureValue(feature)}
                  {feature.unit ? ` ${feature.unit}` : ""}
                </span>
                <MaterialIcon
                  name={expanded === feature.id ? "expand_less" : "expand_more"}
                  size={16}
                  className="text-on-surface-variant"
                />
              </button>
              {expanded === feature.id && (
                <div className="mt-1.5 mb-1 pl-2 border-l-2 border-primary/40 flex flex-col gap-1 text-[11px]">
                  <Field label={t("style.fieldDefinition")} value={feature.definition} />
                  <Field label={t("style.fieldMethod")} value={feature.calculationMethod ?? "—"} />
                  <Field label={t("style.fieldContext")} value={feature.context ?? "—"} />
                  <Field
                    label={t("style.fieldRange")}
                    value={
                      feature.range
                        ? `${feature.range.min ?? "—"} ~ ${feature.range.max ?? "—"}`
                        : t("style.rangeUnbounded")
                    }
                  />
                  <Field
                    label={t("style.fieldConfidence")}
                    value={feature.confidence !== undefined ? fmt(feature.confidence, 4) : "—"}
                  />
                  <Field
                    label={t("style.fieldEvidence")}
                    value={feature.evidenceReferences.join(", ")}
                  />
                  {feature.relatedFindingIds?.length ? (
                    <Field
                      label={t("style.fieldFindings")}
                      value={feature.relatedFindingIds.join(", ")}
                    />
                  ) : (
                    <Field label={t("style.fieldFindings")} value={t("style.noFindings")} />
                  )}
                  {/* 数值特征的刻度条：给出区间位置，替代纯文本 */}
                  {typeof feature.value === "number" && feature.range?.max !== undefined && (
                    <div className="mt-1 h-1.5 rounded bg-surface-container-highest overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{
                          width: `${Math.min(100, Math.max(0, (feature.value / feature.range.max) * 100))}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-outline">{t("style.featureSource")}</p>
      </PanelCard>

      {/* ── 雷达（辅助）+ 离散策略 ── */}
      <PanelCard level="low" className="lg:col-span-5">
        <SectionHeading eyebrow="RADAR (AUXILIARY)" title={t("style.radarTitle")} />
        <svg
          viewBox="0 0 380 330"
          className="w-full"
          role="img"
          aria-label={t("style.ariaRadar", {
            axes: radarAxes.map((f) => `${f.name} ${featureValue(f)}`).join(", "),
          })}
        >
          {[0.25, 0.5, 0.75, 1].map((ring) => (
            <polygon
              key={ring}
              points={toPoints(radarAxes.map(() => ring)).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.14}
            />
          ))}
          {toPoints(radarAxes.map(() => 1)).map((coord, i) => {
            const [x, y] = coord.split(",");
            return (
              <line
                key={`axis-${radarAxes[i].id}`}
                x1={RADAR.cx}
                y1={RADAR.cy}
                x2={Number(x)}
                y2={Number(y)}
                stroke="currentColor"
                strokeOpacity={0.18}
              />
            );
          })}
          <polygon
            points={toPoints(
              radarAxes.map((f) =>
                Math.min(1, Math.max(0, (f.value as number) / (f.range?.max as number))),
              ),
            ).join(" ")}
            fill="var(--color-primary)"
            fillOpacity={0.22}
            stroke="var(--color-primary)"
            strokeWidth={1.6}
          />
          {toPoints(radarAxes.map(() => 1.16)).map((coord, i) => {
            const [x, y] = coord.split(",");
            return (
              <text
                key={`label-${radarAxes[i].id}`}
                x={Number(x)}
                y={Number(y)}
                textAnchor="middle"
                fontSize={9}
                className="font-code-value"
                fill="currentColor"
                fillOpacity={0.75}
              >
                {radarAxes[i].name}
              </text>
            );
          })}
        </svg>
        <p className="text-[11px] text-outline">
          {t("style.radarNormalization", { count: radarAxes.length })}
        </p>
        {radarMissing > 0 && (
          <p className="text-[11px] text-tertiary">
            {t("style.radarMissing", { count: radarMissing })}
          </p>
        )}

        {/* 离散取向：非数值表达（§7.5 雷达不得唯一） */}
        <div className="grid grid-cols-2 gap-x-space-md gap-y-1 text-[11px]">
          {Object.entries(current.strategies ?? {}).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between gap-2">
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {t(STRATEGY_KEYS[key] ?? "style.strategyHarmony")}
              </span>
              <span className="font-code-value text-code-value text-on-surface truncate">
                {String(value ?? "—")}
              </span>
            </div>
          ))}
        </div>

        {/* 面积比例（proportion 四元组） */}
        {proportion && (
          <div className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.proportion")}
            </span>
            <div className="flex h-6 rounded overflow-hidden border border-outline-variant/30">
              {(
                [
                  ["surface", "style.proportionSurface", "var(--color-surface-container-highest)"],
                  ["text", "style.proportionText", "var(--color-primary)"],
                  ["accent", "style.proportionAccent", "var(--color-tertiary)"],
                  ["semantic", "style.proportionSemantic", "var(--color-secondary)"],
                ] as [keyof NonNullable<StyleProfileDTO["proportion"]>, TranslationKey, string][]
              ).map(([key, label, color]) => {
                const ratio = proportion[key] ?? 0;
                return (
                  <div
                    key={key}
                    title={`${t(label)} ${(ratio * 100).toFixed(1)}%`}
                    className="h-full border-r border-surface/40 last:border-r-0 flex items-center justify-center text-[9px] text-on-surface overflow-hidden"
                    style={{
                      width: `${Math.max(2, ratio * 100)}%`,
                      background: color,
                    }}
                  >
                    {(ratio * 100).toFixed(0)}%
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </PanelCard>

      {/* ── Profile Comparison ── */}
      <PanelCard level="low" className="lg:col-span-6">
        <SectionHeading
          eyebrow="PROFILE COMPARISON"
          title={t("style.compareTitle")}
          badge={
            comparison?.similarity !== undefined
              ? `${t("style.similarity")} ${fmt(comparison.similarity, 4)}`
              : t("style.notComparable")
          }
        />
        {!counterpart && (
          <p className="text-[12px] text-on-surface-variant">{t("style.compareIdle")}</p>
        )}
        {counterpart && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-[11px] font-code-value text-code-value">
              <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary">
                {t("style.roleCurrent")}
              </span>
              <span className="truncate">{current.contextId}</span>
              <MaterialIcon name="arrow_forward" size={13} className="text-on-surface-variant" />
              <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant">
                {t(ROLES.find((r) => r.id === counterpart.role)?.key ?? "style.roleCandidate")}
              </span>
              <span className="truncate">{counterpart.contextId}</span>
            </div>
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-left text-on-surface-variant font-label-sm text-label-sm">
                  <th className="py-1 font-medium">{t("style.colFeature")}</th>
                  <th className="py-1 font-medium text-right">{t("style.colBase")}</th>
                  <th className="py-1 font-medium text-right">{t("style.colTarget")}</th>
                  <th className="py-1 font-medium text-right">{t("style.colDelta")}</th>
                </tr>
              </thead>
              <tbody>
                {(comparison?.diffs ?? []).map((diff) => (
                  <tr key={diff.featureId} className="border-t border-outline-variant/20">
                    <td className="py-1 pr-2 text-on-surface">
                      {features.find((f) => f.id === diff.featureId)?.name ?? diff.featureId}
                      {!diff.comparable && (
                        <span className="ml-1 text-tertiary">{t("style.diffUncomparable")}</span>
                      )}
                    </td>
                    <td className="py-1 text-right font-code-value text-code-value">
                      {typeof diff.baseValue === "number" ? fmt(diff.baseValue, 3) : String(diff.baseValue ?? "—")}
                    </td>
                    <td className="py-1 text-right font-code-value text-code-value">
                      {typeof diff.targetValue === "number" ? fmt(diff.targetValue, 3) : String(diff.targetValue ?? "—")}
                    </td>
                    <td className="py-1 text-right font-code-value text-code-value text-primary">
                      {diff.delta !== undefined ? `${diff.delta > 0 ? "+" : ""}${fmt(diff.delta, 3)}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {comparison?.similarity === undefined && (
              <p className="text-[11px] text-tertiary">{t("style.compareSparse")}</p>
            )}
            <p className="text-[11px] text-outline">{t("style.compareNote")}</p>
          </div>
        )}
      </PanelCard>

      {/* ── Tonal Profile（Range / Distribution / Proportion 分开） ── */}
      <PanelCard level="low" className="lg:col-span-6">
        <SectionHeading
          eyebrow="TONAL PROFILE"
          title={t("style.tonalTitle")}
          badge={`${current.tonal.members.length} ${t("style.tonalMembers")}`}
        />
        <div className="flex flex-col gap-2">
          <div>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.tonalRange")}
            </span>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 h-6 rounded overflow-hidden bg-gradient-to-r from-black to-white">
                <div
                  className="absolute top-0 bottom-0 border-x-2 border-primary/80 bg-primary/15"
                  style={{
                    left: `${current.tonal.range.minLightness * 100}%`,
                    width: `${Math.max(1, current.tonal.range.span * 100)}%`,
                  }}
                />
              </div>
              <span className="font-code-value text-code-value text-[11px] w-[110px]">
                {fmt(current.tonal.range.minLightness, 2)} → {fmt(current.tonal.range.maxLightness, 2)}
              </span>
            </div>
          </div>

          <div>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.tonalDistribution")}
            </span>
            <div className="flex items-end gap-1 h-16">
              {current.tonal.distribution.counts.map((count, i) => {
                const max = Math.max(1, ...current.tonal.distribution.counts);
                return (
                  <div key={i} className="flex flex-col items-center gap-0.5 flex-1">
                    <span className="font-code-value text-code-value text-[10px]">{count}</span>
                    <div
                      className="w-full rounded-t bg-primary/60"
                      style={{ height: `${(count / max) * 40}px` }}
                    />
                    <span className="font-code-value text-code-value text-[9px] text-outline">
                      {fmt(current.tonal.distribution.buckets[i], 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {current.tonal.members.slice(0, 11).map((member) => (
              <span key={member.id} className="flex flex-col items-center gap-0.5">
                <span
                  className="w-6 h-6 rounded-sm border border-outline-variant/40"
                  style={{ background: oklchCss(member.color.oklch) }}
                />
                <span className="font-code-value text-code-value text-[9px] text-outline">
                  {member.step ?? member.id}
                </span>
              </span>
            ))}
          </div>
          <p className="text-[11px] text-outline">
            {t("style.tonalNote", { space: effectiveSpace })}
          </p>
        </div>
      </PanelCard>

      {/* ── Relationship Profile + Evidence View ── */}
      <PanelCard level="low" className="lg:col-span-12">
        <SectionHeading eyebrow="EVIDENCE VIEW" title={t("style.evidenceTitle")} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
          <div className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.evidenceRefs")}
            </span>
            <div className="flex flex-wrap gap-1">
              {current.evidenceReferences.map((ref) => (
                <span
                  key={ref}
                  className="px-1.5 py-0.5 rounded bg-surface-container-high font-code-value text-code-value text-[10px] text-on-surface-variant"
                >
                  {ref}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("style.evidenceContext")}
            </span>
            <p className="font-code-value text-code-value text-[11px] text-on-surface">
              {current.contextId} · {t("style.evidenceMode", { mode: t(mode === "light" ? "style.modeLight" : "style.modeDark") })}
            </p>
            <p className="text-[11px] text-outline">{t("style.evidenceNote")}</p>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="font-label-sm text-label-sm text-on-surface-variant shrink-0 w-[92px]">
        {label}
      </span>
      <span className="font-code-value text-code-value text-on-surface break-words">{value}</span>
    </div>
  );
}
