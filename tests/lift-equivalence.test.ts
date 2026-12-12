/**
 * Phase 3A 下沉等价闸门（AC-12 / AC-14）
 *
 * 断言三件事：
 * 1. designer 的 shim 与包内实现是**同一个函数对象**（`export {} from` 转发，不存在第二份算法体）；
 * 2. 从组件抽出的纯函数（色系归类 / 家族计数）复现上批实测的家族计数 oracle；
 * 3. 从 GamutVolumeView 抽出的 `buildBoundarySvg` 与原内联拼接逐字相等；
 *    `buildIccProfile` 注入时钟后逐字确定，不注入时仍按 `new Date()` 走（页面行为不变）。
 */
import { describe, expect, it } from "vitest";
import * as colorArtifacts from "@cus/export";
import * as color from "@cus/color";
import * as palettePresets from "@cus/palette/presets";
import * as artifactsShim from "../apps/designer/src/lib/color-artifacts";
import * as gamutShim from "../apps/designer/src/lib/gamut-utils";
import * as aseShim from "../apps/designer/src/data/ase-preset-colors";
import * as monorepoShim from "../apps/designer/src/data/monorepo-packages";

describe("下沉 shim 与包内实现同源", () => {
  it("color-artifacts shim 转发的是 @cus/export 的同一批函数", () => {
    expect(artifactsShim.buildCubeLut).toBe(colorArtifacts.buildCubeLut);
    expect(artifactsShim.buildGamutMesh).toBe(colorArtifacts.buildGamutMesh);
    expect(artifactsShim.buildGamutGltf).toBe(colorArtifacts.buildGamutGltf);
    expect(artifactsShim.buildIccProfile).toBe(colorArtifacts.buildIccProfile);
    expect(artifactsShim.validateIccProfile).toBe(colorArtifacts.validateIccProfile);
    expect(artifactsShim.profileMatrix).toBe(colorArtifacts.profileMatrix);
  });

  it("gamut-utils shim 转发的是 @cus/color 的同一批函数", () => {
    expect(gamutShim.applyMappingStrategy).toBe(color.applyMappingStrategy);
    expect(gamutShim.realMaxChroma).toBe(color.realMaxChroma);
    expect(gamutShim.gamutMaxC).toBe(color.gamutMaxC);
    expect(gamutShim.renderedOklch).toBe(color.renderedOklch);
    expect(gamutShim.strategyDeltaE).toBe(color.strategyDeltaE);
    expect(gamutShim.MAPPING_STRATEGIES).toBe(color.MAPPING_STRATEGIES);
  });

  it("ase-preset-colors / monorepo-packages shim 同样指向包实现", () => {
    expect(aseShim.ASE_PRESET_GROUPS).toBe(palettePresets.ASE_PRESET_GROUPS);
    expect(aseShim.classifyFamily).toBe(palettePresets.classifyFamily);
    expect(aseShim.searchPresets).toBe(palettePresets.searchPresets);
    expect(aseShim.ASE_ALL_HEX).toBe(palettePresets.ASE_ALL_HEX);
    expect(monorepoShim.MONOREPO_PACKAGES).toBe(colorArtifacts.MONOREPO_PACKAGES);
    expect(monorepoShim.packageVersion).toBe(colorArtifacts.packageVersion);
  });
});

describe("从 ColorLibrary 抽取的纯函数", () => {
  const colors = palettePresets.flattenPresets();

  it("复现上批实测的家族计数 oracle（和 = 1920）", () => {
    const counts = palettePresets.presetFamilyCounts(colors);
    expect(counts).toEqual({
      all: 1920,
      red: 102,
      orange: 445,
      yellow: 485,
      green: 390,
      cyan: 107,
      blue: 152,
      purple: 31,
      pink: 18,
      neutral: 190,
    });
    const sum = palettePresets.PRESET_FAMILIES.reduce((acc, f) => acc + counts[f], 0);
    expect(sum).toBe(counts.all);
  });

  it("dedupe 只按 hex 首现保留，且不超过全量", () => {
    const deduped = palettePresets.dedupePresets(colors);
    expect(deduped.length).toBeLessThan(colors.length);
    expect(new Set(deduped.map((c) => c.hex)).size).toBe(deduped.length);
    // 首现优先：去重结果必须是原序列的子序列
    let cursor = 0;
    for (const c of deduped) {
      cursor = colors.indexOf(c, cursor);
      expect(cursor).toBeGreaterThanOrEqual(0);
      cursor += 1;
    }
  });

  it("searchPresets 的色系筛选与家族计数一致", () => {
    for (const family of palettePresets.PRESET_FAMILIES) {
      const result = palettePresets.searchPresets({ family });
      expect(result.colorTotal).toBe(palettePresets.presetFamilyCounts(colors)[family]);
    }
  });

  it("colorLimit 截断后标记 truncated", () => {
    const result = palettePresets.searchPresets({ colorLimit: 10 });
    expect(result.colorTotal).toBe(10);
    expect(result.truncated).toBe(true);
  });

  it("CSS / JSON 导出注入时钟后逐字确定", () => {
    const at = new Date("2026-01-02T03:04:05.000Z");
    const result = palettePresets.searchPresets({ family: "pink" });
    const css = palettePresets.presetsToCss(result, { generatedAt: at });
    const json = palettePresets.presetsToJson(result, { generatedAt: at });
    expect(css).toContain("CUS 传统色 · 2026-01-02 · 18 色");
    expect(JSON.parse(json).generated).toBe("2026-01-02T03:04:05.000Z");
    expect(palettePresets.presetsToCss(result, { generatedAt: at })).toBe(css);
  });
});

describe("从 GamutVolumeView 抽取的 buildBoundarySvg", () => {
  /** 下沉前 `handleExportSVG` 的内联实现，逐字照抄作等价 oracle。 */
  function legacyInlineSvg(sliceL: number): string {
    const W = 600, H = 300, pad = 30;
    const plotW = W - 2 * pad, plotH = H - 2 * pad;
    const xOf = (h: number) => pad + (h / 360) * plotW;
    const yOf = (c: number) => pad + plotH - (c / 0.4) * plotH;
    const paths = ["srgb", "display-p3"].map((space) => {
      const pts = Array.from({ length: 37 }, (_, i) => {
        const h = i * 10;
        const mc = color.gamutMaxC(sliceL, h, space as color.GamutKey);
        return `${xOf(h)},${yOf(mc)}`;
      });
      const stroke = space === "srgb" ? "#6C63FF" : "#00BFA5";
      return `<polyline points="${pts.join(" ")}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#1a1a2e"/>${paths.join("")}<text x="${W / 2}" y="${H - 5}" fill="#908fa0" font-size="11" text-anchor="middle">Hue (0°–360°) @ L=${sliceL.toFixed(2)}</text></svg>`;
  }

  it("与页面原内联拼接逐字相等", () => {
    for (const sliceL of [0.65, 0.2, 0.9]) {
      expect(colorArtifacts.buildBoundarySvg(sliceL)).toBe(legacyInlineSvg(sliceL));
    }
  });

  it("产物通过自身 validator", () => {
    expect(colorArtifacts.validateSvg(colorArtifacts.buildBoundarySvg(0.65)).ok).toBe(true);
  });
});

describe("buildIccProfile 的时钟注入", () => {
  it("注入同一时刻 → 逐字相等", () => {
    const at = new Date("2026-01-02T03:04:05.000Z");
    const a = colorArtifacts.buildIccProfile("srgb", "CUS sRGB Test", { createdAt: at });
    const b = colorArtifacts.buildIccProfile("srgb", "CUS sRGB Test", { createdAt: at });
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const view = new DataView(a.buffer, a.byteOffset, a.byteLength);
    expect(view.getUint16(24)).toBe(2026);
    expect(view.getUint16(26)).toBe(1);
    expect(view.getUint16(28)).toBe(2);
  });

  it("不注入时仍产出合法 profile（页面行为不变）", () => {
    const bytes = colorArtifacts.buildIccProfile("display-p3", "CUS P3 Test");
    expect(colorArtifacts.validateIccProfile(bytes).ok).toBe(true);
  });
});

describe("validateColorArtifact 分派", () => {
  it("四类工件各走对应 validator", () => {
    expect(colorArtifacts.validateColorArtifact("icc", colorArtifacts.buildIccProfile("srgb", "t", { createdAt: new Date("2026-01-01T00:00:00Z") })).ok).toBe(true);
    expect(colorArtifacts.validateColorArtifact("cube", colorArtifacts.buildCubeLut({ source: "srgb", target: "srgb", strategy: 0, title: "t", size: 3 })).ok).toBe(true);
    expect(colorArtifacts.validateColorArtifact("gltf", colorArtifacts.buildGamutGltf(colorArtifacts.buildGamutMesh("srgb", 24, 6), "srgb")).ok).toBe(true);
    expect(colorArtifacts.validateColorArtifact("svg", colorArtifacts.buildBoundarySvg(0.5)).ok).toBe(true);
  });

  it("被篡改的 .cube 会被拒", () => {
    const text = colorArtifacts.buildCubeLut({ source: "srgb", target: "srgb", strategy: 0, title: "t", size: 3 });
    expect(colorArtifacts.validateCubeLut(text.replace("LUT_3D_SIZE 3", "LUT_3D_SIZE 4")).ok).toBe(false);
    expect(colorArtifacts.validateCubeLut("TITLE \"x\"").ok).toBe(false);
  });
});
