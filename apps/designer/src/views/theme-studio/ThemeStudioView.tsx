/**
 * ThemeStudioView — OKLCH 主题工作室（三栏布局）。
 * 与原型 cus_designer_oklch_theme_studio 对齐。
 *
 * 布局：左（品牌色控制 3col）+ 中（工作台 6col）+ 右（WCAG + 导出 3col）
 */
import { useRef, useCallback, useState, useMemo } from "react";
import type { GeneratedTheme, ThemeMode } from "@cus/core";
import { exportTheme, parseThemeConfig, CONFIG_MAX_BYTES, type ExportFormat } from "@cus/export";
import { contrastRatio, renderColor } from "@cus/color";
import { PreviewSpace } from "../../components/PreviewSpace";
import { Modal } from "../../components/Modal";
import { ColorInspector } from "../../components/ColorInspector";
import { ExportPanel } from "../../panels/Panels";
import { useBrandStore } from "../../stores/brand-store";
import { useViewStore } from "../../stores/view-store";
import { useUIStore } from "../../stores/ui-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { useBrandInput } from "../../hooks/useBrandInput";
import { useGamutSupport } from "../../hooks/useGamutSupport";
import { usePersistence } from "../../hooks/usePersistence";
import { useThemeExport } from "../../hooks/useThemeExport";
import { BrandSidebar } from "./BrandSidebar";
import { WorkspaceCenter } from "./WorkspaceCenter";
import { PanelCard } from "../../shared/layout/PanelCard";
import { useT } from "../../i18n";
import { getStatus } from "../contrast-matrix/ContrastMatrixView";
import { ColorLibrary } from "../../components/ColorLibrary";
import { MONOREPO_PACKAGES } from "../../data/monorepo-packages";

/** 预览标签：与导出中心的格式一一对应。 */
const PREVIEW_FORMATS: [ExportFormat, Parameters<ReturnType<typeof useT>>[0]][] = [
  ["css", "studio.cssVarTab"],
  ["tailwind", "studio.tailwindTab"],
  ["figma", "studio.figmaTab"],
  ["json", "studio.jsonTab"],
];

export default function ThemeStudioView() {
  // ── Store selectors ──
  const brand = useBrandStore();
  const inspected = useUIStore((s) => s.inspected);
  const setInspected = useUIStore((s) => s.setInspected);
  const toast = useUIStore((s) => s.toast);
  const setToast = useUIStore((s) => s.setToast);
  const exporting = useUIStore((s) => s.exporting);
  const setExporting = useUIStore((s) => s.setExporting);
  const t = useT();

  // ─ Hooks ──
  const gamut = useGamutSupport(brand.space);
  const interactiveInput = brand.canonicalInput ?? brand.brand;
  const { result } = useThemeEngine(interactiveInput, brand.designOptions);
  const actions = useBrandInput(result.brand.alpha);
  usePersistence();

  // ── Toast 自动消失 ──
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3500);
  }, [setToast]);

  // ── 文件导入 ──
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <PreviewSpace.Provider value={gamut.effectiveSpace}>
      <div data-preview-space={gamut.effectiveSpace}>
        {/* ── 隐藏文件输入 ─ */}
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="visually-hidden"
          aria-label={t("studio.importLabel")}
          onChange={async (e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (!file) return;
            try {
              if (file.size > CONFIG_MAX_BYTES)
                throw new Error(t("studio.importErrorSize"));
              const config = parseThemeConfig(await file.text());
              actions.updateBrand(config.brand);
              if (config.brandInput) {
                brand.setCanonicalInput(config.brandInput);
              }
              brand.setDesignOptions(config.options ?? {});
              useViewStore.getState().setMode(
                config.generateLight && config.generateDark
                  ? "split"
                  : config.generateLight ? "light" : "dark",
              );
              notify(t("studio.importSuccess"));
            } catch (err) {
              notify(err instanceof Error ? err.message : t("studio.importFail"));
            }
          }}
        />

        {/* ── Section Title ── */}
        <div className="flex items-center gap-space-md mb-space-lg">
          <div className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse shrink-0" />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-headline-sm text-[16px] text-on-surface font-semibold tracking-tight">
                {t("studio.mainTitle")}
              </span>
              <span className="px-space-xs py-0.5 rounded bg-primary-container/20 text-primary font-code-value text-body-sm font-medium">
                {t("studio.luminanceBadge")}
              </span>
            </div>
            <p className="font-label-sm text-label-sm text-on-surface-variant truncate">
              {t("studio.subtitle")}
            </p>
          </div>
        </div>

        {/* ─ 三栏主体 ── */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
          {/* 左栏：品牌色控制 */}
          <div className="xl:col-span-3">
            <BrandSidebar result={result} />
          </div>

          {/* 中栏：色板阶梯 */}
          <div className="xl:col-span-6">
            <WorkspaceCenter result={result} />
          </div>

          {/* 右栏：WCAG 验证 + 导出预览 */}
          <div className="xl:col-span-3">
            <RightPanel result={result} />
          </div>
        </div>

        {/* ── 导出 Modal ── */}
        {exporting && (
          <ExportPanel
            result={result}
            onClose={() => setExporting(false)}
            notify={notify}
            onOutputChange={(output) =>
              brand.setDesignOptions({ ...brand.designOptions, output })
            }
          />
        )}

        {/* ── 颜色检查器 Modal ─ */}
        {inspected && (
          <Modal title={inspected.name} onClose={() => setInspected(null)} className="modal-wide">
            <ColorInspector color={inspected.color} result={result} />
            <div className="inspected-hex">
              <code>{inspected.color.hex}</code>
              <button
                className="outline-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(inspected.color.hex);
                    notify(t("studio.hexCopied"));
                  } catch { notify(t("studio.clipboardFail")); }
                }}
              >{t("studio.copyHex")}</button>
            </div>
          </Modal>
        )}

        {/* ─ Toast ── */}
        <div className={`toast ${toast ? "visible" : ""}`} role="status" aria-live="polite">
          {toast}
        </div>
      </div>
    </PreviewSpace.Provider>
  );
}

/** 右侧面板：WCAG 验证 + 多格式导出预览 + Monorepo 信息（与原型对齐） */
function RightPanel({ result }: { result: GeneratedTheme }) {
  const [exportTab, setExportTab] = useState("css");
  const [pushingToFE, setPushingToFE] = useState(false);
  const t = useT();
  const { downloadFullPackage, pushToFrontend } = useThemeExport(result, t);

  const passRate = result.validation.counts.PASS + result.validation.counts.WARN;
  const totalChecks = passRate + result.validation.counts.FAIL;
  const passPct = totalChecks > 0 ? (result.validation.counts.PASS / totalChecks) * 100 : 100;

  // 动态计算 WCAG 对比度数据（正文 / 大字号 / UI 图形三组色对）
  const wcagChecks = useMemo(() => {
    const darkPalette = result.palettes?.dark;
    const primary500 = darkPalette?.primary["500"] ?? result.palette.primary["500"];
    const primary600 = darkPalette?.primary["600"] ?? result.palette.primary["600"] ?? primary500;
    const surface200 = darkPalette?.neutral["200"] ?? result.palette.neutral["200"];
    const surface900 = darkPalette?.neutral["900"] ?? result.palette.neutral["900"];

    if (!primary500 || !surface200) return [];

    const primaryHex = renderColor(primary500, "srgb");
    const primaryDeepHex = renderColor(primary600, "srgb");
    const surfaceHex = renderColor(surface200, "srgb");
    const elevatedHex = surface900 ? renderColor(surface900, "srgb") : "#1c2028";

    const normalTextRatio = contrastRatio(primaryHex, surfaceHex);
    const largeTextRatio = contrastRatio(primaryHex, elevatedHex);
    const uiGraphicsRatio = contrastRatio(primaryDeepHex, surfaceHex);

    return [
      {
        label: t("studio.wcagNormalText"),
        detail: "16px Regular / 400",
        ratio: normalTextRatio,
        status: getStatus(normalTextRatio),
      },
      {
        label: t("studio.wcagLargeText"),
        detail: "20px Bold / 600",
        ratio: largeTextRatio,
        status: largeTextRatio >= 3 ? "aa" : "fail",
      },
      {
        label: t("studio.wcagUIGraphics"),
        detail: "Form fields & Focus Rings",
        ratio: uiGraphicsRatio,
        status: uiGraphicsRatio >= 3 ? "aa" : "fail",
      },
    ] as const;
  }, [result, t]);

  /** 整体等级 = 三项中的最低等级。 */
  const overallGrade = useMemo(() => {
    if (wcagChecks.length === 0) return "—";
    const order = ["fail", "large", "aa", "aaa"] as const;
    let worst = 3;
    for (const row of wcagChecks) {
      const idx = order.indexOf(row.status as (typeof order)[number]);
      if (idx >= 0 && idx < worst) worst = idx;
    }
    return order[worst].toUpperCase();
  }, [wcagChecks]);

  // 推送至前端工程（包装 hook 函数以管理本地状态）
  const handlePush = useCallback(async () => {
    setPushingToFE(true);
    await pushToFrontend();
    setPushingToFE(false);
  }, [pushToFrontend]);

  // 真实导出源码（与导出中心同一 exportTheme 入口）
  const exportSources = useMemo(() => {
    const modes = (["light", "dark"] as const).filter((m): m is ThemeMode => !!result.theme[m]);
    const output = result.options?.output ?? { srgb: true, displayP3: true };
    const sources: Record<string, string> = {};
    for (const [format] of PREVIEW_FORMATS) {
      try {
        sources[format] = exportTheme(result, format, { modes, output });
      } catch {
        sources[format] = `/* ${t("studio.exportPreviewFail")} */`;
      }
    }
    return sources;
  }, [result, t]);

  return (
    <div className="flex flex-col gap-space-md">
      {/* ── Accessibility Compliance Card (WCAG 2.2) ── */}
      <PanelCard level="low">
        <div className="flex items-center justify-between mb-space-md">
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-2">
            <span className="text-secondary text-[18px]">🛡</span>
            {t("studio.wcagTitle")}
          </h2>
          <span className="font-code-value text-body-sm text-secondary font-bold">{passPct.toFixed(0)}% Pass</span>
        </div>
        {/* Circular Gauge + Status */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl flex items-center gap-space-md mb-space-md">
          <div className="relative w-14 h-14 shrink-0">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <circle cx={18} cy={18} r={14} fill="none" stroke="#262a33" strokeWidth={3} />
              <circle
                cx={18} cy={18} r={14} fill="none"
                stroke={passPct >= 90 ? "#4edea3" : passPct >= 70 ? "#ffb783" : "#ffb4ab"}
                strokeWidth={3}
                strokeDasharray={`${(passPct / 100) * 88} 88`}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-code-value text-body-sm font-bold text-secondary">{overallGrade}</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label-md text-label-md text-on-surface font-semibold">{t("studio.wcagPass")}</span>
            <span className="font-body-sm text-body-sm text-outline">{t("studio.wcagDesc")}</span>
          </div>
        </div>
        {/* Contrast Matrix Rows */}
        <div className="flex flex-col gap-2">
          {wcagChecks.map((row) => (
            <div key={row.label} className="flex items-center justify-between p-2 rounded-lg bg-surface-container">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface">{row.label}</span>
                <span className="font-code-value text-[10px] text-outline">{row.detail}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-code-value text-body-sm text-on-surface font-bold">{row.ratio.toFixed(1)}:1</span>
                <span className={`px-1.5 py-0.5 rounded font-code-value text-[10px] font-semibold ${
                  row.status === "aaa" ? "bg-secondary-container/20 text-secondary" :
                  row.status === "aa" ? "bg-primary-container/20 text-primary" :
                  row.status === "large" ? "bg-warning/20 text-warning" :
                  "bg-error-container/20 text-error"
                }`}>{row.status.toUpperCase()}</span>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* ── 传统色彩库（共享组件） ── */}
      <PanelCard level="low">
        <ColorLibrary variant="compact" selectedHex={result.brand.hex} alpha={result.brand.alpha} />
      </PanelCard>

      {/* ── Multi-Format Export Preview Card ── */}
      <PanelCard level="low">
        <div className="flex items-center justify-between mb-space-md">
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-2">
            <span className="text-primary text-[18px]">⌘</span>
            {t("studio.exportTitle")}
          </h2>
          <span className="font-code-value text-body-sm text-outline">{t("studio.liveSync")}</span>
        </div>
        {/* Format Tabs */}
        <div className="flex items-center gap-1 p-0.5 bg-surface-container-lowest rounded-lg font-label-sm text-body-sm shrink-0 mb-space-md">
          {PREVIEW_FORMATS.map(([key, labelKey]) => (
            <button
              key={key}
              className={`px-2 py-1 rounded transition-colors ${
                exportTab === key ? "bg-surface-container-high text-on-surface font-semibold" : "text-on-surface-variant hover:text-on-surface"
              }`}
              onClick={() => setExportTab(key)}
            >{t(labelKey)}</button>
          ))}
        </div>
        {/* Code Block */}
        <div className="relative bg-surface-container-lowest rounded-xl p-space-md font-code-value text-code-value text-on-surface-variant overflow-x-auto shadow-inner mb-space-md">
          <button
            className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-surface-container hover:bg-surface-bright text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-colors shadow-sm"
            onClick={async () => {
              try { await navigator.clipboard.writeText(exportSources[exportTab] ?? ""); } catch { /* ignore */ }
            }}
          > {t("studio.copy")}</button>
          <pre className="leading-relaxed whitespace-pre-wrap text-[11px]">{exportSources[exportTab]}</pre>
        </div>
        {/* Export Action Buttons */}
        <div className="flex flex-col gap-2">
          <button 
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-primary hover:bg-primary-fixed-dim text-on-primary font-label-md text-label-md font-semibold transition-all shadow-sm"
            onClick={downloadFullPackage}
          >
            <span className="text-[18px]">↓</span> {t("studio.downloadFull")}
          </button>
          <button 
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handlePush}
            disabled={pushingToFE}
          >
            {pushingToFE ? (
              <>
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <span>{t("studio.pushing")}</span>
              </>
            ) : (
              <>
                <span className="text-outline text-[18px]">⌘</span> {t("studio.pushToFE")}
              </>
            )}
          </button>
        </div>
      </PanelCard>

      {/* ── Monorepo Packages Info（读取子包 package.json 真实版本） ── */}
      <PanelCard level="low">
        <div className="flex items-center justify-between text-outline mb-2">
          <span className="font-label-sm text-label-sm">{t("studio.monorepoTitle")}</span>
          <span className="text-secondary font-code-value">
            {MONOREPO_PACKAGES.length} {t("studio.monorepoPackages")}
          </span>
        </div>
        <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1 ase-library-scroll">
          {MONOREPO_PACKAGES.map((pkg) => (
            <div key={pkg.name} className="flex items-center justify-between gap-2" title={pkg.description}>
              <span className="font-label-sm text-label-sm text-on-surface-variant truncate">{pkg.name}</span>
              <span className={`font-code-value text-body-sm shrink-0 ${pkg.name === "@cus/validation" ? "text-secondary" : "text-on-surface"}`}>
                v{pkg.version}
              </span>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
