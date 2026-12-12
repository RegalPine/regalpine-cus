/**
 * ColorLibrary — 传统色彩库（ASE 预设）浏览面板。
 *
 * 能力：搜索、色系筛选（按 OKLCH 色相/彩度实时判定，非静态标签）、收藏（localStorage 持久化）、
 * 同名/同值去重、增量渲染（IntersectionObserver 触底加载）、设为品牌色、复制 hex、
 * 复制为 CSS 变量、导出 JSON。
 *
 * variant="compact" 用于主题工作室右栏；"full" 用于独立页面 `/studio/library`。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseHex, rgbToOklch } from "@cus/color";
import { saveAs } from "file-saver";
import { ASE_PRESET_GROUPS, type AsePresetGroup } from "../data/ase-preset-colors";
import { useBrandInput } from "../hooks/useBrandInput";
import { useUIStore } from "../stores/ui-store";
import { useLibraryStore } from "../stores/library-store";
import { useT, type TranslationKey } from "../i18n";

type Family =
  | "all"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "cyan"
  | "blue"
  | "purple"
  | "pink"
  | "neutral";

interface LibraryColor {
  name: string;
  hex: string;
  group: string;
  l: number;
  c: number;
  h: number;
  family: Family;
}

const FAMILY_DEFS: { key: Family; labelKey: TranslationKey }[] = [
  { key: "all", labelKey: "library.familyAll" },
  { key: "red", labelKey: "library.familyRed" },
  { key: "orange", labelKey: "library.familyOrange" },
  { key: "yellow", labelKey: "library.familyYellow" },
  { key: "green", labelKey: "library.familyGreen" },
  { key: "cyan", labelKey: "library.familyCyan" },
  { key: "blue", labelKey: "library.familyBlue" },
  { key: "purple", labelKey: "library.familyPurple" },
  { key: "pink", labelKey: "library.familyPink" },
  { key: "neutral", labelKey: "library.familyNeutral" },
];

/** 由 OKLCH 实时判定色系：低彩度归入中性色，其余按色相区间分桶。 */
function classify(l: number, c: number, h: number): Family {
  if (c < 0.02 || l < 0.06 || l > 0.985) return "neutral";
  const hue = ((h % 360) + 360) % 360;
  if (hue < 15 || hue >= 345) return "red";
  if (hue < 45) return "orange";
  if (hue < 78) return "yellow";
  if (hue < 165) return "green";
  if (hue < 200) return "cyan";
  if (hue < 258) return "blue";
  if (hue < 300) return "purple";
  return "pink";
}

/** 展开为扁平色表（hex 解析失败的颜色被剔除）。 */
function flatten(groups: AsePresetGroup[]): LibraryColor[] {
  const out: LibraryColor[] = [];
  for (const g of groups) {
    for (const color of g.colors) {
      try {
        const oklch = rgbToOklch(parseHex(color.hex));
        const h = oklch.h ?? 0;
        out.push({
          name: color.name,
          hex: color.hex.toUpperCase(),
          group: g.label,
          l: oklch.l,
          c: oklch.c,
          h,
          family: classify(oklch.l, oklch.c, h),
        });
      } catch {
        /* 非法 hex 不参与索引 */
      }
    }
  }
  return out;
}

const toVarName = (hex: string) => `--ase-${hex.replace("#", "").toLowerCase()}`;

export function ColorLibrary({
  variant = "compact",
  selectedHex,
  alpha = 1,
}: {
  variant?: "compact" | "full";
  selectedHex?: string;
  alpha?: number;
}) {
  const t = useT();
  const notify = useUIStore((s) => s.setToast);
  const actions = useBrandInput(alpha);
  const favorites = useLibraryStore((s) => s.favorites);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const clearFavorites = useLibraryStore((s) => s.clearFavorites);

  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<Family>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [dedupe, setDedupe] = useState(false);
  const pageSize = variant === "full" ? 24 : 8;
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const allColors = useMemo(() => flatten(ASE_PRESET_GROUPS), []);
  /** 组标签 → 该组色项，避免过滤时反复扫描全量色表。 */
  const colorsByGroup = useMemo(() => {
    const map = new Map<string, LibraryColor[]>();
    for (const c of allColors) {
      const list = map.get(c.group);
      if (list) list.push(c);
      else map.set(c.group, [c]);
    }
    return map;
  }, [allColors]);
  const favoriteSet = useMemo(() => new Set(favorites.map((h) => h.toUpperCase())), [favorites]);

  const familyCounts = useMemo(() => {
    const counts: Record<Family, number> = {
      all: allColors.length,
      red: 0,
      orange: 0,
      yellow: 0,
      green: 0,
      cyan: 0,
      blue: 0,
      purple: 0,
      pink: 0,
      neutral: 0,
    };
    for (const c of allColors) counts[c.family] += 1;
    return counts;
  }, [allColors]);

  /** 过滤 + 分组：色系/收藏/搜索先作用于色，再回填到仍有色可显示的组。 */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    const groups: { id: string; label: string; colors: LibraryColor[] }[] = [];
    let colorTotal = 0;

    for (const g of ASE_PRESET_GROUPS) {
      const colors = (colorsByGroup.get(g.label) ?? [])
        .filter((c) => (family === "all" ? true : c.family === family))
        .filter((c) => (onlyFavorites ? favoriteSet.has(c.hex) : true))
        .filter((c) => {
          if (!q) return true;
          return (
            c.name.toLowerCase().includes(q) ||
            c.hex.toLowerCase().includes(q) ||
            c.group.toLowerCase().includes(q)
          );
        })
        .filter((c) => {
          if (!dedupe) return true;
          if (seen.has(c.hex)) return false;
          seen.add(c.hex);
          return true;
        });
      if (colors.length === 0) continue;
      colorTotal += colors.length;
      groups.push({ id: g.id, label: g.label, colors });
    }
    return { groups, colorTotal };
  }, [colorsByGroup, dedupe, family, favoriteSet, onlyFavorites, query]);

  // 过滤条件变化时回到首屏，避免残留上一次的增量深度。
  useEffect(() => setVisibleCount(pageSize), [pageSize, query, family, onlyFavorites, dedupe]);

  const visibleGroups = filtered.groups.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.groups.length;

  // 触底增量渲染：仅当哨兵进入滚动容器可视区时才追加渲染批次。
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((n) => Math.min(n + pageSize, filtered.groups.length));
        }
      },
      { root: scrollRef.current, rootMargin: "160px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filtered.groups.length, hasMore, pageSize, visibleCount]);

  const copyText = useCallback(
    async (text: string, okMessage: string) => {
      try {
        await navigator.clipboard.writeText(text);
        notify(okMessage);
      } catch {
        notify(t("library.copyFail"));
      }
    },
    [notify, t],
  );

  const handleSetBrand = useCallback(
    (color: LibraryColor) => {
      actions.updateBrand(color.hex);
      notify(t("library.brandSet", { name: color.name, hex: color.hex }));
    },
    [actions, notify, t],
  );

  /** 当前筛选结果 → CSS 自定义属性文本。 */
  const buildCss = useCallback(() => {
    const lines = visibleGroups.flatMap((g) =>
      g.colors.map((c) => `  ${toVarName(c.hex)}: ${c.hex}; /* ${c.name} · ${g.label} */`),
    );
    return `:root {\n  /* CUS 传统色 · ${new Date().toISOString().slice(0, 10)} · ${lines.length} 色 */\n${lines.join("\n")}\n}\n`;
  }, [visibleGroups]);

  const buildJson = useCallback(
    () =>
      JSON.stringify(
        {
          generated: new Date().toISOString(),
          source: "ASE_PRESET_GROUPS",
          filters: { query, family, onlyFavorites, dedupe },
          count: filtered.colorTotal,
          colors: filtered.groups.flatMap((g) =>
            g.colors.map((c) => ({
              name: c.name,
              hex: c.hex,
              group: g.label,
              oklch: { l: +c.l.toFixed(4), c: +c.c.toFixed(4), h: +c.h.toFixed(2) },
              family: c.family,
            })),
          ),
        },
        null,
        2,
      ),
    [dedupe, family, filtered, onlyFavorites, query],
  );

  return (
    <div className="flex flex-col gap-2.5">
      {/* 标题 + 命中统计 */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-2 min-w-0">
          <span className="text-primary text-[16px] shrink-0">🏮</span>
          <span className="truncate">{t("brand.aseLibraryTitle")}</span>
        </h2>
        <span className="px-1.5 py-0.5 rounded bg-surface-container-high font-code-value text-body-sm text-secondary shrink-0">
          {t("library.stats", { colors: filtered.colorTotal, groups: filtered.groups.length })}
        </span>
      </div>
      <p className="font-body-sm text-body-sm text-secondary">
        {t("brand.aseLibraryDesc", { n: ASE_PRESET_GROUPS.length })}
      </p>

      {/* 搜索 */}
      <div className="relative">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-outline text-[14px]">🔍</span>
        <input
          className="w-full pl-8 pr-3 py-2 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm text-body-sm placeholder:text-outline/60 focus:outline-none focus:ring-1 focus:ring-primary/40"
          placeholder={t("brand.aseSearchPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* 色系筛选 */}
      <div className="flex flex-wrap gap-1">
        {FAMILY_DEFS.map(({ key, labelKey }) => {
          const active = family === key;
          const count = familyCounts[key];
          return (
            <button
              key={key}
              disabled={key !== "all" && count === 0}
              className={`px-2 py-0.5 rounded font-label-sm text-[11px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                active
                  ? "bg-primary-container text-on-primary-container font-semibold"
                  : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high"
              }`}
              onClick={() => setFamily(key)}
            >
              {t(labelKey)}
              <span className="ml-1 font-code-value text-[10px] opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {/* 开关：仅收藏 / 去重 / 清空收藏 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-code-value text-[11px] text-on-surface-variant">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyFavorites}
            onChange={(e) => setOnlyFavorites(e.target.checked)}
            className="accent-secondary w-3 h-3"
          />
          {t("library.onlyFavorites")}
          <span className="text-outline">({favorites.length})</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={dedupe}
            onChange={(e) => setDedupe(e.target.checked)}
            className="accent-primary w-3 h-3"
          />
          {t("library.dedupe")}
        </label>
        {favorites.length > 0 && (
          <button
            className="ml-auto px-2 py-0.5 rounded bg-surface-container-lowest hover:bg-surface-container-high transition-colors"
            onClick={() => {
              clearFavorites();
              notify(t("library.favCleared"));
            }}
          >
            {t("library.clearFav")}
          </button>
        )}
      </div>

      {/* 色组列表（增量渲染） */}
      <div
        ref={scrollRef}
        className={`flex flex-col gap-2.5 overflow-y-auto pr-1 ase-library-scroll ${
          variant === "full" ? "max-h-[calc(100vh-320px)]" : "max-h-[480px]"
        }`}
      >
        {visibleGroups.map((group) => (
          <div key={group.id} className="bg-surface-container-lowest rounded-lg p-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-sm text-label-sm text-on-surface font-medium">{group.label}</span>
              <span className="font-code-value text-[10px] text-outline">
                {t("brand.aseColorCount", { n: group.colors.length })}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {group.colors.map((color) => {
                const isSelected = selectedHex?.toUpperCase() === color.hex;
                const isFav = favoriteSet.has(color.hex);
                return (
                  <div
                    key={`${group.id}-${color.hex}-${color.name}`}
                    className={`relative group/swatch rounded-md overflow-hidden transition-all aspect-square ${
                      isSelected ? "ring-2 ring-primary shadow-md" : "hover:shadow-md"
                    }`}
                    style={{ background: color.hex }}
                    title={`${color.name}\n${color.hex}\nOKLCH ${color.l.toFixed(3)} / ${color.c.toFixed(3)} / ${color.h.toFixed(0)}°`}
                  >
                    <button
                      className="absolute inset-0 flex flex-col items-center justify-end p-1 cursor-pointer"
                      onClick={() => handleSetBrand(color)}
                      aria-label={t("library.setBrand", { name: color.name })}
                    >
                      <span
                        className="font-code-value text-[9px] leading-tight text-center w-full truncate px-0.5 py-0.5 rounded backdrop-blur-sm"
                        style={{
                          color: isSelected ? "var(--color-primary)" : "rgba(255,255,255,0.92)",
                          background: isSelected ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.35)",
                          textShadow: isSelected ? "none" : "0 1px 2px rgba(0,0,0,0.5)",
                        }}
                      >
                        {color.name}
                      </span>
                    </button>

                    {/* 角标操作：收藏 / 复制 */}
                    <div className="absolute top-0.5 right-0.5 flex items-center gap-0.5 opacity-0 group-hover/swatch:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        className="w-4 h-4 flex items-center justify-center rounded bg-black/45 text-[9px] leading-none"
                        onClick={() => toggleFavorite(color.hex)}
                        title={isFav ? t("library.favRemove") : t("library.favAdd")}
                        aria-label={isFav ? t("library.favRemove") : t("library.favAdd")}
                      >
                        <span className={isFav ? "text-secondary" : "text-white/85"}>{isFav ? "★" : "☆"}</span>
                      </button>
                      <button
                        className="w-4 h-4 flex items-center justify-center rounded bg-black/45 text-[9px] leading-none text-white/85"
                        onClick={() => void copyText(color.hex, t("library.copied", { hex: color.hex }))}
                        title={t("library.copyHex")}
                        aria-label={t("library.copyHex")}
                      >
                        ⧉
                      </button>
                    </div>

                    {(isSelected || isFav) && (
                      <span
                        className={`absolute top-0.5 left-0.5 text-[9px] rounded-full w-3.5 h-3.5 flex items-center justify-center font-bold ${
                          isSelected ? "text-primary bg-white/90" : "text-secondary bg-black/45"
                        }`}
                      >
                        {isSelected ? "✓" : "★"}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {filtered.groups.length === 0 && (
          <p className="text-center text-outline font-body-sm text-body-sm py-6">{t("library.empty")}</p>
        )}

        {/* 增量渲染哨兵 + 手动加载兜底 */}
        {hasMore && (
          <div ref={sentinelRef} className="flex justify-center py-2">
            <button
              className="px-4 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high font-label-sm text-label-sm text-on-surface transition-colors"
              onClick={() => setVisibleCount((n) => Math.min(n + pageSize, filtered.groups.length))}
            >
              {t("library.loadMore", { n: Math.min(pageSize, filtered.groups.length - visibleCount) })}
            </button>
          </div>
        )}
      </div>

      {/* 底部：进度 + 导出动作 */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-outline/10">
        <span className="font-code-value text-[10px] text-outline">
          {t("library.shown", { shown: visibleGroups.length, total: filtered.groups.length })}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            className="px-2.5 py-1 rounded bg-surface-container-lowest hover:bg-surface-container-high font-label-sm text-[11px] text-on-surface transition-colors"
            onClick={() => void copyText(buildCss(), t("library.cssCopied", { n: filtered.colorTotal }))}
          >
            {t("library.copyCss")}
          </button>
          <button
            className="px-2.5 py-1 rounded bg-primary/15 hover:bg-primary/25 text-primary font-label-sm text-[11px] transition-colors"
            onClick={() => {
              saveAs(new Blob([buildJson()], { type: "application/json;charset=utf-8" }), "cus-traditional-colors.json");
              notify(t("library.exported", { n: filtered.colorTotal }));
            }}
          >
            {t("library.exportJson")}
          </button>
        </div>
      </div>
    </div>
  );
}
