/**
 * ExportCenterView — 多端多格式导出工件中心。
 * 左栏：格式选择器 + 色域策略 + Monorepo 流向图 + CI/CD 面板
 * 右栏：多文件 Tab 代码检查器
 * 底部：CI/CD 校验 + 实时导出日志终端
 */
import { useMemo, useState, useCallback } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import type { ThemeMode } from "@cus/core";
import { exportTheme, type ExportFormat, type ExportOptions } from "@cus/export";
import { useBrandStore } from "../../stores/brand-store";
import { useUIStore } from "../../stores/ui-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { usePersistence } from "../../hooks/usePersistence";
import { useThemeExport } from "../../hooks/useThemeExport";
import { useTokenList } from "../../hooks/useTokenList";
import { isColorInGamut } from "../../lib/gamut-utils";
import { packageVersion } from "../../data/monorepo-packages";
import { MaterialIcon } from "../../shared/icons/MaterialIcon";
import { useT } from "../../i18n";
import { PanelCard } from "../../shared/layout/PanelCard";
import { FormatSelector, ALL_FORMATS } from "./FormatSelector";
import { ArtifactInspector } from "./ArtifactInspector";
import { GamutStrategyPanel, type GamutPolicy, type NamingConvention } from "./GamutStrategyPanel";
import { MonorepoFlow } from "./MonorepoFlow";
import { CICDPanel } from "./CICDPanel";
import { ExportConsole } from "./ExportConsole";

const FILE_NAMES: Record<string, string> = {
  css: "tokens.css",
  tailwind: "theme.tailwind.css",
  dtcg: "design-tokens.json",
  figma: "figma-tokens.json",
  ts: "theme.d.ts",
};

/** 推送目标：仓库内真实存在的包目录（浏览器无法写盘，产物为同构目录树 ZIP）。 */
const MONOREPO_TARGETS: { name: string; path: string }[] = [
  { name: "@cus/palette-engine", path: "packages/palette-engine" },
  { name: "@cus/theme-schema", path: "packages/theme-schema" },
  { name: "@cus/validation", path: "packages/validation" },
  { name: "@cus/export", path: "packages/export" },
];

export default function ExportCenterView() {
  const t = useT();
  const brand = useBrandStore();
  const interactiveInput = brand.canonicalInput ?? brand.brand;
  const { result } = useThemeEngine(interactiveInput, brand.designOptions);
  usePersistence();

  const [format, setFormat] = useState<string>("css");
  const [modes] = useState<ThemeMode[]>(
    (["light", "dark"] as const).filter((m) => !!result.theme[m]),
  );
  const output = result.options?.output ?? { srgb: true, displayP3: true };

  // Gamut strategy state
  const [gamutPolicy, setGamutPolicy] = useState<GamutPolicy>("dual-p3-srgb");
  const [namingConvention, setNamingConvention] = useState<NamingConvention>("kebab-case");
  const [treeShaking, setTreeShaking] = useState(true);
  const [schemaValidation, setSchemaValidation] = useState(true);

  const { downloadFullPackage } = useThemeExport(result, t, namingConvention, gamutPolicy, treeShaking, schemaValidation);

  /** 统一的导出选项，保证预览 / 下载 / 推送 / CI 产物使用同一套策略。 */
  const exportOptions = useMemo<ExportOptions>(
    () => ({ modes, output, namingConvention, gamutPolicy, treeShaking, schemaValidation }),
    [modes, output, namingConvention, gamutPolicy, treeShaking, schemaValidation],
  );

  // Monorepo push state
  const [pushingMonorepo, setPushingMonorepo] = useState(false);
  const [pushProgress, setPushProgress] = useState<{ current: number; total: number; package: string } | null>(null);

  // 色域覆盖：逐 Token 用真实 maxChroma 判定是否落在 sRGB / Display P3 内
  const allTokens = useTokenList(result, "all");
  const gamutStats = useMemo(() => {
    const total = allTokens.length;
    if (total === 0) return { total: 0, inSrgb: 0, inP3: 0, srgbCoverage: 0, p3Coverage: 0, outOfSrgb: 0 };
    let inSrgb = 0;
    let inP3 = 0;
    for (const tok of allTokens) {
      if (isColorInGamut(tok.color, "srgb")) inSrgb++;
      if (isColorInGamut(tok.color, "display-p3")) inP3++;
    }
    return {
      total,
      inSrgb,
      inP3,
      srgbCoverage: Math.round((inSrgb / total) * 100),
      p3Coverage: Math.round((inP3 / total) * 100),
      outOfSrgb: total - inSrgb,
    };
  }, [allTokens]);

  const p3Coverage = gamutStats.p3Coverage;
  const p3HuesCalibrated = useMemo(
    () => t("exportCenter.p3Tokens", { inGamut: gamutStats.inP3, total: gamutStats.total }),
    [gamutStats, t],
  );

  // Generate all format sources for the inspector tabs
  const allSources = useMemo(() => {
    const sources: Record<string, string> = {};
    for (const f of ALL_FORMATS) {
      try {
        sources[f.value] = exportTheme(result, f.value as ExportFormat, exportOptions);
      } catch {
        sources[f.value] = `/* ${t("exportCenter.exportFail")} */`;
      }
    }
    return sources;
  }, [result, exportOptions, t]);

  // Build artifact files for the inspector
  const artifactFiles = useMemo(
    () =>
      ALL_FORMATS.map((f) => ({
        name: FILE_NAMES[f.value] ?? `output.${f.ext}`,
        format: f.value as ExportFormat,
        source: allSources[f.value] ?? "",
      })),
    [allSources],
  );

  const download = useCallback(
    (fmt?: string) => {
      const target = fmt ?? format;
      const source = allSources[target];
      if (!source) return;
      const ext = target === "css" || target === "tailwind" ? "css" : target === "json" || target === "dtcg" || target === "figma" ? "json" : "ts";
      const mime = ext === "json" ? "application/json" : "text/plain;charset=utf-8";
      const blob = new Blob([source], { type: mime });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = FILE_NAMES[target] ?? `output.${ext}`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      useUIStore.getState().setToast(`${t("exportCenter.downloaded")} ${target.toUpperCase()}`);
    },
    [format, allSources, t],
  );

  const downloadAll = downloadFullPackage;

  const pushMonorepo = useCallback(async () => {
    setPushingMonorepo(true);
    const zip = new JSZip();
    const total = MONOREPO_TARGETS.length;
    let done = 0;
    let failed = 0;

    for (let i = 0; i < total; i++) {
      const pkg = MONOREPO_TARGETS[i];
      setPushProgress({ current: i + 1, total, package: pkg.name });
      try {
        // 写入各包目录下的 theme/ 子目录，避免覆盖包自身的 package.json
        zip.file(`${pkg.path}/theme/tokens.css`, exportTheme(result, "css", exportOptions));
        zip.file(`${pkg.path}/theme/theme.json`, exportTheme(result, "json", exportOptions));
        zip.file(
          `${pkg.path}/theme/tokens.meta.json`,
          JSON.stringify(
            {
              name: pkg.name,
              version: packageVersion(pkg.name),
              generated: new Date().toISOString(),
              brand: result.brand.hex,
              options: exportOptions,
            },
            null,
            2,
          ),
        );
        done++;
      } catch {
        failed++;
      }
    }

    if (done === 0) {
      setPushingMonorepo(false);
      setPushProgress(null);
      useUIStore.getState().setToast(t("exportCenter.pushNone"));
      return;
    }

    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, `cus-monorepo-push-${result.brand.hex.replace("#", "")}.zip`);

    setPushingMonorepo(false);
    setPushProgress(null);
    useUIStore.getState().setToast(
      failed > 0
        ? t("exportCenter.pushPartial", { done, failed, total })
        : t("exportCenter.pushSuccess", { count: done }),
    );
  }, [result, exportOptions, t]);

  const generateCICD = useCallback(async () => {
    const zip = new JSZip();
    
    // 生成 GitHub Actions 工作流配置
    const githubWorkflow = `name: Theme Token Pipeline

on:
  push:
    branches: [main, develop]
    paths:
      - 'packages/theme/**'
      - 'apps/designer/src/styles/**'
  pull_request:
    branches: [main]

jobs:
  validate-and-build:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Typecheck
        run: pnpm typecheck
      
      - name: Unit & Golden Tests
        run: pnpm test
      
      - name: Build Packages
        run: pnpm build:packages
      
      - name: Build Designer
        run: pnpm build
      
      - name: Upload Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: theme-tokens
          path: |
            dist/
            packages/theme/
          retention-days: 30
`;
    
    // 生成 GitLab CI 配置
    const gitlabCI = `stages:
  - validate
  - build

validate-theme:
  stage: validate
  script:
    - pnpm install --frozen-lockfile
    - pnpm typecheck
    - pnpm test
  only:
    changes:
      - packages/theme/**/*

build-tokens:
  stage: build
  script:
    - pnpm build:packages
    - pnpm build
  artifacts:
    paths:
      - dist/
    expire_in: 30 days
`;
    
    // 主题快照：写入真实校验计数与导出参数，供 CI 断言比对
    const snapshot = {
      generated: new Date().toISOString(),
      brand: result.brand.hex,
      exportOptions,
      validation: {
        status: result.validation.status,
        counts: result.validation.counts,
        gamut: result.validation.gamut,
      },
      gamutCoverage: gamutStats,
    };
    
    zip.file(".github/workflows/tokens.yml", githubWorkflow);
    zip.file(".gitlab-ci.yml", gitlabCI);
    zip.file("theme-snapshot.json", JSON.stringify(snapshot, null, 2));
    zip.file("README.md", `# CI/CD Configuration\n\nGenerated: ${new Date().toISOString()}\nBrand: ${result.brand.hex}\n\n## Files Included\n- \`.github/workflows/tokens.yml\`: GitHub Actions workflow\n- \`.gitlab-ci.yml\`: GitLab CI configuration\n- \`theme-snapshot.json\`: validation counts + export options for this theme\n\n## Pipeline Steps (real repo scripts)\n1. \`pnpm install --frozen-lockfile\`\n2. \`pnpm typecheck\`\n3. \`pnpm test\`\n4. \`pnpm build:packages\`\n5. \`pnpm build\`\n\n## Usage\n1. Copy workflow files to your repository\n2. Compare \`theme-snapshot.json\` against CI output to detect drift\n3. Push to trigger the automated pipeline\n`);
    
    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, `cus-cicd-config-${result.brand.hex.replace("#", "")}.zip`);
    useUIStore.getState().setToast(t("exportCenter.cicdSuccess"));
  }, [result, exportOptions, gamutStats, t]);

  return (
    <div className="flex flex-col w-full">
      {/* ── Gradient Ambient Backdrop ─ */}
      <div className="relative w-full py-space-md mb-space-md">
        <div className="absolute -top-10 left-1/4 w-96 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-1/4 w-80 h-36 bg-secondary/10 rounded-full blur-2xl pointer-events-none" />

        {/* ── Header Section ── */}
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-space-lg bg-surface-container-low p-space-lg rounded-xl shadow-md">
          <div className="flex flex-col gap-space-xs">
            {/* Title + Pipeline badge */}
            <div className="flex items-center gap-space-md">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                {t("exportCenter.title")}
              </h1>
              <span className="hidden md:inline px-space-xs py-0.5 rounded bg-surface-container-highest text-secondary font-code-value text-body-sm">
                @cus/export v{packageVersion("@cus/export")}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-space-sm py-0.5 rounded bg-surface-container-high text-on-surface-variant font-code-value text-code-value">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    result.validation.status === "FAIL" ? "bg-error" : result.validation.status === "WARN" ? "bg-primary" : "bg-secondary animate-pulse"
                  }`}
                />
                {result.validation.status === "PASS"
                  ? t("exportCenter.pipelineReady")
                  : result.validation.status === "WARN"
                    ? t("exportCenter.pipelineWarn")
                    : t("exportCenter.pipelineBlocked")}
              </span>
            </div>
            {/* Info badges */}
            <div className="flex flex-wrap items-center gap-space-sm pt-space-xs">
              <div className="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded bg-surface-container text-on-surface font-label-sm text-label-sm shadow-sm">
                <MaterialIcon name="sync_alt" size={14} className="text-primary" />
                <span>{t("exportCenter.multiFormatSync", { count: ALL_FORMATS.length })}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded bg-surface-container text-secondary font-label-sm text-label-sm shadow-sm">
                <MaterialIcon name="display_settings" size={14} />
                <span>
                  {t("exportCenter.colorSpaceBadge", {
                    spaces: [output.srgb && "sRGB", output.displayP3 && "Display P3"].filter(Boolean).join(" + ") || t("exportCenter.colorSpaceNone"),
                  })}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded bg-surface-container text-primary font-label-sm text-label-sm shadow-sm">
                <MaterialIcon name="verified" size={14} />
                <span>
                  {t("exportCenter.validationBadge", {
                    schema: schemaValidation ? t("exportCenter.validationStrict") : t("exportCenter.validationOff"),
                    pass: result.validation.counts.PASS,
                    total: result.validation.results.length,
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-space-sm shrink-0">
            <button
              className="flex items-center gap-1.5 px-space-md py-1.5 rounded bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-fixed-dim transition-all shadow-sm active:scale-95"
              onClick={downloadAll}
            >
              <MaterialIcon name="folder_zip" size={16} />
              <span>{t("exportCenter.allDownload")}</span>
            </button>
            <button
              className="flex items-center gap-1.5 px-space-md py-1.5 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-md text-label-md transition-all shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={pushMonorepo}
              disabled={pushingMonorepo}
            >
              {pushingMonorepo ? (
                <>
                  <span className="w-4 h-4 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
                  <span>{pushProgress ? `${pushProgress.current}/${pushProgress.total}` : t("exportCenter.pushing")}</span>
                </>
              ) : (
                <>
                  <MaterialIcon name="alt_route" size={16} className="text-secondary" />
                  <span>{t("exportCenter.pushMonorepo")}</span>
                </>
              )}
            </button>
            <button
              className="flex items-center gap-1.5 px-space-sm py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-all shadow-sm"
              onClick={generateCICD}
            >
              <MaterialIcon name="terminal" size={16} />
              <span>{t("exportCenter.genCICD")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Grid Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop mb-space-xl">
        {/* ── LEFT COLUMN ── */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-space-lg">
          {/* Panel 1: Format Selector */}
          <PanelCard level="low">
            <div className="flex items-center justify-between pb-space-xs">
              <div className="flex items-center gap-2">
                <MaterialIcon name="tune" size={18} className="text-primary" />
                <h2 className="font-headline-sm text-headline-sm text-on-surface">{t("exportCenter.targetTitle")}</h2>
              </div>
              <span className="font-code-value text-code-value px-space-xs py-0.5 rounded bg-surface-container text-on-surface-variant">
                @cus/export
              </span>
            </div>
            <FormatSelector selected={format} onSelect={setFormat} />
          </PanelCard>

          {/* Panel 2: Gamut Strategy & Token Parameters */}
          <PanelCard level="low">
            <GamutStrategyPanel
              gamutPolicy={gamutPolicy}
              onGamutPolicyChange={setGamutPolicy}
              namingConvention={namingConvention}
              onNamingConventionChange={setNamingConvention}
              treeShaking={treeShaking}
              onTreeShakingChange={setTreeShaking}
              schemaValidation={schemaValidation}
              onSchemaValidationChange={setSchemaValidation}
              p3Coverage={p3Coverage}
              p3HuesCalibrated={p3HuesCalibrated}
              srgbCoverage={gamutStats.srgbCoverage}
              outOfSrgb={gamutStats.outOfSrgb}
              p3Active={!!output.displayP3}
            />
          </PanelCard>
        </div>

        {/* ─ RIGHT COLUMN: Artifact Inspector ── */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-space-md">
          <PanelCard level="lowest" className="min-h-[500px]">
            <ArtifactInspector
              files={artifactFiles}
              activeFormat={format}
              onFormatChange={setFormat}
              onDownload={download}
            />
          </PanelCard>
        </div>
      </div>

      {/* ── Monorepo Architecture Visual Flow ── */}
      <div className="w-full bg-surface-container-low rounded-xl p-space-lg shadow-md mb-space-xl flex flex-col gap-space-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-xs">
          <div className="flex items-center gap-2">
            <MaterialIcon name="account_tree" size={20} className="text-primary" />
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                {t("exportCenter.monorepoTitle")}
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {t("exportCenter.monorepoDesc")}
              </p>
            </div>
          </div>
        </div>
        <MonorepoFlow />
      </div>

      {/* ── Bottom Section: CI/CD + Terminal ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop mb-space-lg">
        {/* CI/CD Panel */}
        <div className="lg:col-span-5 bg-surface-container-low rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MaterialIcon name="verified_user" size={18} className="text-secondary" />
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{t("exportCenter.cicdTitle")}</h3>
            </div>
            <span className="font-code-value text-code-value text-secondary px-2 py-0.5 rounded bg-surface-container">
              GitHub Actions
            </span>
          </div>
          <CICDPanel result={result} />
        </div>

        {/* Export Console：实时产物日志 */}
        <div className="lg:col-span-7">
          <ExportConsole result={result} files={artifactFiles} options={exportOptions} gamut={gamutStats} />
        </div>
      </div>
    </div>
  );
}
