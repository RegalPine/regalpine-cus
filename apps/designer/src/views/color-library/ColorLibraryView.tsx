/**
 * ColorLibraryView — 传统色彩库独立页面（/studio/library）。
 *
 * 复用 ColorLibrary 组件（full 变体：更大的增量批次与视口高度），
 * 右侧附加收藏面板，收藏数据来自 useLibraryStore（localStorage 持久化）。
 */
import { useMemo } from "react";
import { useBrandStore } from "../../stores/brand-store";
import { useLibraryStore } from "../../stores/library-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { usePersistence } from "../../hooks/usePersistence";
import { useUIStore } from "../../stores/ui-store";
import { useBrandInput } from "../../hooks/useBrandInput";
import { PanelCard } from "../../shared/layout/PanelCard";
import { ColorLibrary } from "../../components/ColorLibrary";
import { ASE_PRESET_GROUPS } from "../../data/ase-preset-colors";
import { useT } from "../../i18n";
import { parseHex, rgbToOklch, contrastRatio } from "@cus/color";

/** 收藏面板：按对比度（对白底）排序展示已收藏的颜色，可直接应用或取消。 */
function FavoritesPanel() {
  const t = useT();
  const favorites = useLibraryStore((s) => s.favorites);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const notify = useUIStore((s) => s.setToast);
  const actions = useBrandInput(1);

  // 收藏 hex → 库中原始名称（同名多组时取首个命中）。
  const named = useMemo(() => {
    const index = new Map<string, { name: string; group: string }>();
    for (const g of ASE_PRESET_GROUPS) {
      for (const c of g.colors) {
        const key = c.hex.toUpperCase();
        if (!index.has(key)) index.set(key, { name: c.name, group: g.label });
      }
    }
    return index;
  }, []);

  const rows = useMemo(
    () =>
      favorites
        .map((raw) => {
          const hex = raw.toUpperCase();
          const meta = named.get(hex);
          let ratio = 1;
          try {
            ratio = contrastRatio(hex, "#FFFFFF");
          } catch {
            /* 非法 hex 保持默认对比度 */
          }
          let l = 0;
          try {
            l = rgbToOklch(parseHex(hex)).l;
          } catch {
            /* 忽略 */
          }
          return { hex, name: meta?.name ?? hex, group: meta?.group ?? "—", ratio, l };
        })
        .sort((a, b) => b.ratio - a.ratio),
    [favorites, named],
  );

  return (
    <PanelCard level="low">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-2">
          <span className="text-secondary text-[16px]">★</span>
          {t("library.favTitle")}
        </h2>
        <span className="font-code-value text-body-sm text-outline">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="font-body-sm text-body-sm text-outline py-4 text-center">{t("library.favEmpty")}</p>
      ) : (
        <div className="flex flex-col gap-1.5 max-h-[420px] overflow-y-auto pr-1 ase-library-scroll">
          {rows.map((row) => (
            <div
              key={row.hex}
              className="flex items-center gap-2 p-1.5 rounded-lg bg-surface-container-lowest"
            >
              <span className="w-6 h-6 rounded shrink-0 shadow-xs" style={{ background: row.hex }} />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-label-sm text-label-sm text-on-surface truncate">{row.name}</span>
                <span className="font-code-value text-[10px] text-outline truncate">
                  {row.hex} · {row.group} · L {row.l.toFixed(2)}
                </span>
              </div>
              <span
                className={`font-code-value text-[10px] font-bold ${
                  row.ratio >= 4.5 ? "text-secondary" : row.ratio >= 3 ? "text-warning" : "text-error"
                }`}
                title={t("library.ratioOnWhite")}
              >
                {row.ratio.toFixed(1)}:1
              </span>
              <button
                className="px-1.5 py-0.5 rounded bg-surface-container hover:bg-surface-container-high font-code-value text-[10px] text-on-surface transition-colors"
                onClick={() => {
                  actions.updateBrand(row.hex);
                  notify(t("library.brandSet", { name: row.name, hex: row.hex }));
                }}
              >
                {t("library.apply")}
              </button>
              <button
                className="w-5 h-5 flex items-center justify-center rounded text-outline hover:text-error transition-colors"
                onClick={() => toggleFavorite(row.hex)}
                title={t("library.favRemove")}
                aria-label={t("library.favRemove")}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="font-code-value text-[10px] text-outline mt-2">{t("library.favHint")}</p>
    </PanelCard>
  );
}

export default function ColorLibraryView() {
  usePersistence();
  const t = useT();
  const brand = useBrandStore((s) => s.brand);
  const designOptions = useBrandStore((s) => s.designOptions);
  const { result } = useThemeEngine(brand, designOptions);

  return (
    <div className="flex flex-col w-full gap-space-md">
      <section className="flex flex-wrap items-center justify-between gap-space-md py-space-sm bg-surface-container-low px-space-md rounded-lg shadow-sm">
        <div className="flex flex-col min-w-0">
          <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
            {t("library.pageTitle")}
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            {t("library.pageSubtitle", { groups: ASE_PRESET_GROUPS.length })}
          </span>
        </div>
        <div className="flex items-center gap-space-xs bg-surface-container-lowest px-space-sm py-1 rounded">
          <span className="w-4 h-4 rounded" style={{ background: result.brand.hex }} />
          <span className="font-code-value text-[11px] text-on-surface-variant">
            {t("library.currentBrand")} {result.brand.hex}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-md items-start">
        <div className="xl:col-span-8">
          <PanelCard level="low">
            <ColorLibrary
              variant="full"
              selectedHex={result.brand.hex}
              alpha={result.brand.alpha}
            />
          </PanelCard>
        </div>
        <div className="xl:col-span-4">
          <FavoritesPanel />
        </div>
      </div>
    </div>
  );
}
