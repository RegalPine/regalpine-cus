/**
 * GamutVolumeView — 3D 色域体积浏览器。
 *
 * 布局：8col 3D WebGL 视口 + 4col 右侧面板（Mapping Strategies / Chroma Envelopes / Export）。
 * 下方嵌入 2D Gamut Boundary Cut（h vs C 曲线图）。
 *
 * 融合适配：
 * - 使用精简版 GamutVolume3D 组件（移除候选色提交流程、Family 选择器等冗余控件）
 * - 移除 GamutViewTabs（与应用级导航重复）
 * - 移除 View Mode Segments（旧 SVG 视图控制，与 3D 组件内置控制重复）
 */
import { useState, useMemo, useCallback } from "react";
import type { V2Color, RGBSpace } from "@cus/core";
import { colorDesign, renderColor } from "@cus/color";
import { useBrandStore } from "../../stores/brand-store";
import { useUIStore } from "../../stores/ui-store";
import { useThemeEngine } from "../../hooks/useThemeEngine";
import { useGamutSupport } from "../../hooks/useGamutSupport";
import { usePersistence } from "../../hooks/usePersistence";
import { useTokenList } from "../../hooks/useTokenList";
import { PanelCard } from "../../shared/layout/PanelCard";
import { SectionHeading } from "../../shared/layout/SectionHeading";
import { GamutViewTabs } from "../../shell/GamutViewTabs";
import { GamutVolume3D } from "../../components/GamutVolume3D";
import { useT, type TranslationKey } from "../../i18n";
import { gamutMaxC, strategyDeltaE, type MappingStrategy } from "../../lib/gamut-utils";
import {
  buildCubeLut,
  buildGamutGltf,
  buildGamutMesh,
  buildIccProfile,
  validateIccProfile,
} from "../../lib/color-artifacts";
import { saveAs } from "file-saver";

/** 导出构件中使用的策略技术名（写进文件名 / LUT 标题，不进 UI 文案）。 */
const STRATEGY_SLUG = ["ray-trace", "perceptual", "clamp"] as const;

/** 色度包络切片定义。 */
const ENVELOPE_DEFS: { labelKey: TranslationKey; l: number }[] = [
  { labelKey: "gamutVolume.highKey", l: 0.9 },
  { labelKey: "gamutVolume.pastelMid", l: 0.7 },
  { labelKey: "gamutVolume.maxChromaPeak", l: 0.5 },
  { labelKey: "gamutVolume.deepShadow", l: 0.3 },
];

/** 2D Gamut Boundary Cut：h vs C 曲线 */
function GamutBoundaryCut2D({
  sliceL,
  tokens,
  effectiveSpace,
}: {
  sliceL: number;
  tokens: { name: string; color: V2Color; oklch: ReturnType<typeof colorDesign> }[];
  effectiveSpace: RGBSpace;
}) {
  const t = useT();
  const W = 700;
  const H = 160;
  const padL = 50;
  const padR = 40;
  const padT = 20;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const hToX = (h: number) => padL + (h / 360) * plotW;
  const cToY = (c: number) => padT + plotH - (c / 0.45) * plotH;

  const gamutCurve = (gamut: "srgb" | "display-p3" | "rec2020") => {
    const pts: string[] = [];
    for (let h = 0; h <= 360; h += 5) {
      const maxC = gamutMaxC(sliceL, h, gamut);
      pts.push(`${hToX(h).toFixed(1)},${cToY(maxC).toFixed(1)}`);
    }
    return `M ${pts.join(" L ")}`;
  };

  return (
    <div className="bg-surface-container-low p-space-md rounded-xl shadow-sm flex flex-col gap-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-sm">
          <span className="text-primary text-[20px]">◎</span>
          <span className="font-ui text-[16px] text-on-surface font-semibold">
            {t("gamutVolume.boundary2dTitle", { l: sliceL.toFixed(2) })}
          </span>
        </div>
        <div className="flex items-center gap-space-sm font-code-value text-[11px]">
          <span className="flex items-center gap-1"><span className="w-2.5 h-1 bg-primary rounded-full" />{t("gamutVolume.displayP3")}</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-1 bg-outline rounded-full" />{t("gamutVolume.srgb")}</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-1 bg-secondary rounded-full" />{t("gamutVolume.rec2020")}</span>
        </div>
      </div>
      <div className="relative w-full h-48 bg-surface-container-lowest rounded-lg p-space-sm overflow-hidden">
        <svg className="w-full h-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
          {/* Grid */}
          {[0, 90, 180, 270, 360].map((h) => (
            <g key={h}>
              <line x1={hToX(h)} y1={padT} x2={hToX(h)} y2={padT + plotH} stroke="#1c2028" strokeWidth={1} />
              <text x={hToX(h)} y={H - 5} fill="#908fa0" fontSize={10} textAnchor="middle" fontFamily="JetBrains Mono">
                {h}°
              </text>
            </g>
          ))}
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#31353e" strokeWidth={1} />

          {/* Gamut curves */}
          <path d={gamutCurve("rec2020")} fill="none" stroke="#4edea3" strokeDasharray="3 3" strokeWidth={1} opacity={0.6} />
          <path d={gamutCurve("display-p3")} fill="none" stroke="#8083ff" strokeWidth={2} />
          <path d={gamutCurve("srgb")} fill="none" stroke="#908fa0" strokeWidth={1.8} />

          {/* Token points */}
          {tokens
            .filter((tok) => tok.oklch.h !== null && Math.abs(tok.oklch.l - sliceL) < 0.08)
            .map((tok) => {
              const x = hToX(tok.oklch.h!);
              const y = cToY(tok.oklch.c);
              const srgbC = gamutMaxC(sliceL, tok.oklch.h!, "srgb");
              const isClipped = tok.oklch.c > srgbC;
              return (
                <g key={tok.name}>
                  <circle cx={x} cy={y} r={isClipped ? 5 : 4} fill={renderColor(tok.color, effectiveSpace)} stroke={isClipped ? "#ffb4ab" : "#fff"} strokeWidth={isClipped ? 1.5 : 1} />
                  {isClipped && (
                    <text x={x + 6} y={y - 4} fill="#ffb4ab" fontSize={10} fontFamily="JetBrains Mono">
                      {tok.name.split(".")[1]} {t("gamutVolume.clippedLabel")}
                    </text>
                  )}
                </g>
              );
            })}

          {/* Y-axis label */}
          <text x={12} y={padT + plotH / 2} fill="#908fa0" fontSize={10} textAnchor="middle" fontFamily="Inter" transform={`rotate(-90, 12, ${padT + plotH / 2})`}>
            {t("gamutVolume.maxChromaY")}
          </text>
        </svg>
      </div>
    </div>
  );
}

export default function GamutVolumeView() {
  usePersistence();
  const t = useT();
  const brand = useBrandStore((s) => s.brand);
  const designOptions = useBrandStore((s) => s.designOptions);
  const { effectiveSpace: _effectiveSpace } = useGamutSupport(useBrandStore((s) => s.space));
  const effectiveSpace = _effectiveSpace as RGBSpace;
  const { result } = useThemeEngine(brand, designOptions);

  const [sliceL, setSliceL] = useState(0.65);
  const [activeStrategy, setActiveStrategy] = useState<MappingStrategy>(0);

  // Token 数据
  const tokens = useTokenList(result, "primary-neutral");

  // Out-of-gamut tokens
  const clippedTokens = tokens.filter((tok) => {
    if (tok.oklch.h === null) return false;
    const srgbC = gamutMaxC(tok.oklch.l, tok.oklch.h!, "srgb");
    return tok.oklch.c > srgbC;
  });

  // 色度包络：按品牌色相（而非固定 0°）取真实边界，并以最大 P3 色度归一化条形。
  const { envelopeRows, envelopeScale, brandHue } = useMemo(() => {
    const hue = result.brand.oklch.h ?? 0;
    const rows = ENVELOPE_DEFS.map(({ labelKey, l }) => ({
      labelKey,
      l,
      srgbMax: gamutMaxC(l, hue, "srgb"),
      p3Max: gamutMaxC(l, hue, "display-p3"),
    }));
    return {
      envelopeRows: rows,
      envelopeScale: Math.max(...rows.map((r) => r.p3Max), 0.01),
      brandHue: hue,
    };
  }, [result]);

  // 导出处理函数
  const notify = useCallback(
    (format: string) => useUIStore.getState().setToast(t("gamutVolume.exportSuccess", { format })),
    [t],
  );

  /** 真实 .cube 三维查找表：当前显示空间 → sRGB，按所选策略映射。 */
  const handleExportLUT = useCallback(() => {
    const size = 17;
    const text = buildCubeLut({
      source: effectiveSpace,
      target: "srgb",
      strategy: activeStrategy,
      title: `CUS ${result.brand.hex} ${effectiveSpace} to sRGB (${STRATEGY_SLUG[activeStrategy]})`,
      size,
    });
    saveAs(new Blob([text], { type: "text/plain;charset=utf-8" }), `cus-${effectiveSpace}-to-srgb-${STRATEGY_SLUG[activeStrategy]}.cube`);
    notify(t("gamutVolume.fmtLut", { size, kb: Math.round(text.length / 1024) }));
  }, [activeStrategy, effectiveSpace, notify, result.brand.hex, t]);

  /** 真实 ICC v2 矩阵型 profile（导出前先做结构自检）。 */
  const handleExportICC = useCallback(() => {
    const bytes = buildIccProfile(effectiveSpace, `CUS ${effectiveSpace.toUpperCase()} (generated by CUS Designer)`);
    const check = validateIccProfile(bytes);
    if (!check.ok) {
      useUIStore.getState().setToast(t("gamutVolume.iccInvalid", { issues: check.issues[0] }));
      return;
    }
    saveAs(new Blob([bytes as unknown as BlobPart], { type: "application/octet-stream" }), `cus-${effectiveSpace}.icc`);
    notify(t("gamutVolume.fmtIcc", { bytes: bytes.byteLength }));
  }, [effectiveSpace, notify, t]);

  /** 带内嵌 buffer 与索引的 glTF 2.0 色域包络网格。 */
  const handleExportGLTF = useCallback(() => {
    const mesh = buildGamutMesh(effectiveSpace);
    const json = buildGamutGltf(mesh, effectiveSpace);
    saveAs(new Blob([json], { type: "model/gltf+json;charset=utf-8" }), `gamut-volume-${effectiveSpace}.gltf`);
    notify(t("gamutVolume.fmtGltf", { verts: mesh.vertexCount, tris: mesh.indices.length / 3 }));
  }, [effectiveSpace, notify, t]);

  const handleExportSVG = useCallback(() => {
    const W = 600, H = 300, pad = 30;
    const plotW = W - 2 * pad, plotH = H - 2 * pad;
    const xOf = (h: number) => pad + (h / 360) * plotW;
    const yOf = (c: number) => pad + plotH - (c / 0.4) * plotH;
    const paths = ["srgb", "display-p3"].map((space) => {
      const pts = Array.from({ length: 37 }, (_, i) => {
        const h = i * 10;
        const mc = gamutMaxC(sliceL, h, space as RGBSpace);
        return `${xOf(h)},${yOf(mc)}`;
      });
      const color = space === "srgb" ? "#6C63FF" : "#00BFA5";
      return `<polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2"/>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#1a1a2e"/>${paths.join("")}<text x="${W / 2}" y="${H - 5}" fill="#908fa0" font-size="11" text-anchor="middle">Hue (0°–360°) @ L=${sliceL.toFixed(2)}</text></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    saveAs(blob, `gamut-boundary-l${sliceL.toFixed(2)}.svg`);
    notify(t("gamutVolume.fmtSvg", { l: sliceL.toFixed(2) }));
  }, [notify, sliceL, t]);

  const exportHandlers = [handleExportLUT, handleExportICC, handleExportGLTF, handleExportSVG];

  return (
    <div className="flex flex-col w-full">
      {/* 页面标题栏 — 视图导航 + P3 pass 状态 */}
      <section className="flex flex-wrap items-center justify-between gap-space-md py-space-sm mb-space-md bg-surface-container-low px-space-md rounded-lg shadow-sm">
        <GamutViewTabs />
        <div className="flex items-center gap-space-xs bg-surface-container-lowest px-space-sm py-1 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
          <span className="font-code-value text-[11px] text-on-surface-variant">{t("gamutVolume.passCount", { count: result.validation.counts.PASS })}</span>
        </div>
      </section>

      {/* 3D Studio Core */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-md mb-space-md">
        {/* 3D WebGL Viewport (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-space-md">
          <GamutVolume3D
            result={result}
            strategy={activeStrategy}
            sliceL={sliceL}
            onSliceLChange={setSliceL}
          />

          {/* 2D Gamut Boundary Cut */}
          <GamutBoundaryCut2D sliceL={sliceL} tokens={tokens} effectiveSpace={effectiveSpace} />
        </div>

        {/* Right Panels (4 cols) */}
        <div className="xl:col-span-4 flex flex-col gap-space-md">
          {/* Mapping Strategies */}
          <PanelCard level="low">
            <SectionHeading eyebrow={t("gamutVolume.mappingEyebrow")} title={t("gamutVolume.mappingTitle")} badge={t("gamutVolume.mappingBadge")} />
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-sm">
              {t("gamutVolume.mappingDesc")}
            </p>
            <div className="flex flex-col gap-1.5">
              {[
                { value: 0 as MappingStrategy, label: t("gamutVolume.strategyRay"), desc: t("gamutVolume.strategyRayDesc") },
                { value: 1 as MappingStrategy, label: t("gamutVolume.strategyCompress"), desc: t("gamutVolume.strategyCompressDesc") },
                { value: 2 as MappingStrategy, label: t("gamutVolume.strategyClip"), desc: t("gamutVolume.strategyClipDesc") },
              ].map(({ value, label, desc }) => (
                <label key={label} className={`flex items-start gap-space-sm p-space-sm rounded-lg transition-colors cursor-pointer ${value === activeStrategy ? "bg-surface-container-lowest ring-1 ring-secondary/30" : "bg-surface-container-lowest hover:bg-surface-container-high"}`}>
                  <input type="radio" name="gamut-strategy" checked={value === activeStrategy} onChange={() => setActiveStrategy(value)} className="mt-1 accent-primary cursor-pointer" />
                  <div className="flex flex-col">
                    <span className="font-label-md text-label-md text-on-surface font-semibold">{label}</span>
                    <span className="font-body-sm text-[11px] text-on-surface-variant">{desc}</span>
                  </div>
                </label>
              ))}
            </div>
            {/* Token Delta-E Metrics */}
            {clippedTokens.length > 0 && (
              <div className="mt-space-xs flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-label-sm text-label-sm uppercase tracking-wider text-outline px-1">
                  <span>{t("gamutVolume.clippedTokens")}</span>
                  <span>{t("gamutVolume.deltaE2000")}</span>
                </div>
                {clippedTokens.slice(0, 3).map((tok) => {
                  // 真实 CIEDE2000：设计坐标 vs 当前策略下实际渲染颜色的坐标。
                  const deltaE = strategyDeltaE(tok.oklch, activeStrategy);
                  return (
                    <div key={tok.name} className="p-2 rounded bg-surface-container-lowest flex items-center justify-between font-code-value text-code-value">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded shadow-xs" style={{ background: renderColor(tok.color, effectiveSpace) }} />
                        <div className="flex flex-col">
                          <span className="text-on-surface font-semibold text-[11px]">{tok.name}</span>
                          <span className="text-outline text-[10px]">
                            OKLCH {(tok.oklch.l * 100).toFixed(0)}% {tok.oklch.c.toFixed(2)} {tok.oklch.h?.toFixed(0) ?? "—"}°
                          </span>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-secondary text-[11px] font-bold">
                        {deltaE.toFixed(1)} ΔE00
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </PanelCard>

          {/* Chroma Envelopes */}
          <PanelCard level="low">
            <SectionHeading eyebrow={t("gamutVolume.envelopesEyebrow")} title={t("gamutVolume.envelopesTitle")} badge={t("gamutVolume.envelopesHueBadge", { hue: brandHue.toFixed(0) })} />
            <div className="flex flex-col gap-2">
              {envelopeRows.map(({ labelKey, l, srgbMax, p3Max }) => {
                const brandC = result.brand.oklch.c;
                const utilization = Math.min(100, (brandC / Math.max(p3Max, 0.001)) * 100);
                return (
                  <div key={labelKey} className="p-space-sm bg-surface-container-lowest rounded-lg flex flex-col gap-1">
                    <div className="flex items-center justify-between font-code-value text-[11px]">
                      <span className="text-on-surface font-semibold">{t(labelKey)}</span>
                      <span className={Math.abs(sliceL - l) < 0.1 ? "text-secondary font-bold" : "text-outline"}>
                        Max C: {p3Max.toFixed(2)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden flex">
                      <div className="h-full bg-primary" style={{ width: `${(srgbMax / envelopeScale) * 100}%` }} />
                      <div className="h-full bg-secondary" style={{ width: `${((p3Max - srgbMax) / envelopeScale) * 100}%` }} />
                    </div>
                    <div className="flex justify-between font-code-value text-[9px] text-on-surface-variant">
                      <span>sRGB: {srgbMax.toFixed(3)}</span>
                      <span>P3: {p3Max.toFixed(3)}</span>
                      <span className={Math.abs(sliceL - l) < 0.1 ? "text-primary font-semibold" : ""}>{t("gamutVolume.percentUsed", { pct: utilization.toFixed(0) })}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </PanelCard>

          {/* Export 3D Mesh / LUT */}
          <PanelCard level="low">
            <SectionHeading eyebrow={t("gamutVolume.exportMeshEyebrow")} title={t("gamutVolume.exportMeshTitle")} />
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-sm">
              {t("gamutVolume.exportMeshDesc")}
            </p>
            <div className="grid grid-cols-2 gap-space-sm">
              {[
                { label: t("gamutVolume.lutLabel"), desc: t("gamutVolume.lutDesc") },
                { label: t("gamutVolume.iccLabel"), desc: t("gamutVolume.iccDesc") },
                { label: t("gamutVolume.gltfLabel"), desc: t("gamutVolume.gltfDesc") },
                { label: t("gamutVolume.svgLabel"), desc: t("gamutVolume.svgDesc") },
              ].map(({ label, desc }, idx) => (
                <button
                  key={label}
                  className="px-space-md py-2 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md flex flex-col items-start gap-0.5 transition-colors"
                  onClick={exportHandlers[idx]}
                >
                  <span className="font-semibold text-[12px]">{label}</span>
                  <span className="font-code-value text-[10px] text-outline">{desc}</span>
                </button>
              ))}
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
