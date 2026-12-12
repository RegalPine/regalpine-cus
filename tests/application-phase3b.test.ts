// Phase 3B 用例层单测：15 个用例各 ≥1 条断言。
//
// 重点是「用例只编排、不复刻」：断言全部落在既有包函数的可观察结果上，
// 并覆盖点数预算、格数预算、枚举单一来源、lowlight 不假装模拟等护栏。
import { describe, expect, it } from "vitest";
import {
  ARTIFACT_KINDS,
  analyzeColor,
  buildColorArtifact,
  buildContrastMatrix,
  CONTRAST_STATUSES,
  CUBE_HARD_MAX_SIZE,
  deriveSemanticPalette,
  estimateVolumePoints,
  exportPresetColors,
  gamutBoundary,
  generateCicdConfig,
  LOWLIGHT_CSS_FILTER,
  mapStrategy,
  MAPPING_STRATEGIES,
  MAX_CONTRAST_CELLS,
  MAX_VOLUME_POINTS,
  measureCoverage,
  parseThemeConfigUseCase,
  pickSlicePoint,
  sampleGamut,
  searchPresetColors,
  simulateCvd,
  sliceGamut,
  validateArtifact,
  WCAG_AA_RATIO,
  type CoverageEntry,
} from "@cus/application";
import { createOklchColor, hexToOklch } from "@cus/color";
import type { V2Color } from "@cus/core";

const BRAND = "#6C63FF";

/** 造一个领域 V2Color（带 design/outputs），避免用例里 `colorDesign` 取不到字段。 */
function v2(hex: string): V2Color {
  return createOklchColor(hexToOklch(hex), 1);
}

/** Result 断言小工具：失败时把错误码一并抛出，便于定位。 */
function unwrap<T>(r: { ok: boolean; value?: T; error?: { code: string; message: string } }): T {
  if (!r.ok) throw new Error(`用例返回错误：${r.error?.code} ${r.error?.message}`);
  return r.value as T;
}

describe("analyzeColor", () => {
  it("解析 hex 并给出 oklch / 亮度 / 域内 / 脏区", () => {
    const dto = unwrap(analyzeColor(BRAND));
    expect(dto.hex.toLowerCase()).toBe("#6c63ff");
    expect(dto.oklch.l).toBeGreaterThan(0);
    expect(dto.oklch.l).toBeLessThan(1);
    expect(Number.isFinite(dto.luminance)).toBe(true);
    expect(typeof dto.inSrgb).toBe("boolean");
    expect(dto.dirtyZone.status).toBeTruthy();
  });

  it("带 against 时返回对比度并按 WCAG 分档", () => {
    const dto = unwrap(analyzeColor("#111111", "#FFFFFF"));
    expect(dto.contrast!.ratio).toBeGreaterThanOrEqual(7);
    expect(dto.contrast!.status).toBe("aaa");
    expect(CONTRAST_STATUSES).toContain(dto.contrast!.status);
  });

  it("非法输入归一化为 CUS.color.* 而非抛裸异常", () => {
    const r = analyzeColor("not-a-color");
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error.code.startsWith("CUS.color.")).toBe(true);
  });
});

describe("sampleGamut / sliceGamut", () => {
  it("点数预算前置估算：25³ 通过、30³ 拒绝", () => {
    expect(estimateVolumePoints({ resolution: 25, adaptive: false })).toBe(15625);
    expect(estimateVolumePoints({ resolution: 30, adaptive: false })).toBeGreaterThan(
      MAX_VOLUME_POINTS,
    );
    expect(sampleGamut({ resolution: 30, adaptive: false }).ok).toBe(false);
  });

  it("小分辨率采样返回 64 点 typed array", () => {
    const r = unwrap(sampleGamut({ resolution: 4, adaptive: false }));
    expect(r.pointCount).toBe(64);
    expect(r.data.points.length).toBe(64 * 3);
    expect(r.data.gamut.length).toBe(64 * 2);
  });

  it("切片采样按 resolution² 成点，射线求交返回连续坐标", () => {
    const slice = { axis: "L" as const, value: 0.5 };
    const data = unwrap(sliceGamut(slice, 8));
    expect(data.points.length).toBe(64 * 3);
    const hit = unwrap(pickSlicePoint({ origin: [0, 0, 0], direction: [0, 1, 0] }, slice));
    expect(hit).not.toBeNull();
    expect(hit!.l).toBeCloseTo(0.5, 5);
  });
});

describe("mapStrategy / gamutBoundary / measureCoverage", () => {
  it("逐策略评估覆盖 MAPPING_STRATEGIES 全量", () => {
    // 高色度品牌紫在 L=0.6/h=264 上超出 sRGB 上限，用于验证 clipped 有真实区分度。
    const r = unwrap(mapStrategy({ l: 0.6, c: 0.3, h: 264 }));
    expect(r.evaluations.length).toBe(MAPPING_STRATEGIES.length);
    expect(r.evaluations.map((e) => e.strategy)).toEqual([...MAPPING_STRATEGIES]);
    expect(r.preferred.deltaE).toBeGreaterThanOrEqual(0);
    expect(r.evaluations.every((e) => Number.isFinite(e.maxC))).toBe(true);
  });

  it("边界按 5° 闭区间取点，共 73 个样本", () => {
    const r = unwrap(gamutBoundary(0.65, "srgb"));
    expect(r.samples.length).toBe(73);
    expect(r.samples[0].hue).toBe(0);
    expect(r.samples[72].hue).toBe(360);
    expect(r.peak).toBeGreaterThan(0);
  });

  it("覆盖率与手工判定同口径，空集合返回全零", () => {
    const entries: CoverageEntry[] = [
      { name: "near-black", color: v2("#0A0A0A") },
      { name: "near-white", color: v2("#F5F5F5") },
    ];
    const r = unwrap(measureCoverage(entries));
    expect(r.total).toBe(2);
    expect(r.srgbCoverage).toBe(100);
    expect(r.outOfSrgb).toBe(0);
    expect(r.outOfSrgbNames).toEqual([]);
    expect(unwrap(measureCoverage([]))).toMatchObject({
      total: 0,
      srgbCoverage: 0,
      p3Coverage: 0,
    });
  });
});

describe("buildColorArtifact / validateArtifact", () => {
  it("四类工件均可构建并带摘要", () => {
    for (const kind of ARTIFACT_KINDS) {
      const dto = unwrap(buildColorArtifact({ kind } as never));
      expect(dto.kind).toBe(kind);
      expect(dto.size).toBeGreaterThan(0);
      expect(dto.fileName.endsWith(`.${kind}`)).toBe(true);
      expect(dto.encoding).toBe(kind === "icc" ? "base64" : "utf8");
    }
  });

  it(".cube 超硬上限直接拒绝，不静默截断", () => {
    expect(buildColorArtifact({ kind: "cube", size: CUBE_HARD_MAX_SIZE + 8 }).ok).toBe(false);
  });

  it("构建产物可被同包校验器接受（AC-13 前置）", () => {
    const cube = unwrap(buildColorArtifact({ kind: "cube", size: 2 }));
    expect(unwrap(validateArtifact({ kind: "cube", text: cube.text })).ok).toBe(true);
    const svg = unwrap(buildColorArtifact({ kind: "svg", sliceL: 0.5 }));
    expect(unwrap(validateArtifact({ kind: "svg", text: svg.text })).ok).toBe(true);
  });

  it("注入同一时钟时 ICC 字节逐字相等", () => {
    const createdAt = new Date("2026-01-02T03:04:05.000Z");
    const a = unwrap(buildColorArtifact({ kind: "icc", createdAt }));
    const b = unwrap(buildColorArtifact({ kind: "icc", createdAt }));
    expect(a.bytes).toEqual(b.bytes);
    expect(a.summary.deterministic).toBe(true);
  });

  it("validateArtifact 要求 text / base64 二选一", () => {
    expect(validateArtifact({ kind: "cube" } as never).ok).toBe(false);
  });
});

describe("buildContrastMatrix / simulateCvd", () => {
  const entries: CoverageEntry[] = [
    { name: "10", color: v2("#0A0A0A") },
    { name: "50", color: v2("#6C63FF") },
    { name: "99", color: v2("#FAFAFA") },
  ];

  it("3×3 矩阵、分档统计与补偿建议齐备", () => {
    const r = unwrap(buildContrastMatrix(entries));
    expect(r.cells.length).toBe(3);
    expect(r.cells[0].length).toBe(3);
    expect(r.stats.total).toBe(9);
    expect(r.stats.aaa + r.stats.aa + r.stats.large + r.stats.fail).toBe(9);
    expect(r.targetRatio).toBe(WCAG_AA_RATIO);
    for (const c of r.compensations) expect(c.iterations).toBeLessThanOrEqual(20);
  });

  it("格数超预算拒绝而非截断", () => {
    const tooMany = Array.from({ length: 21 }, (_, i) => entries[i % 3]);
    expect(buildContrastMatrix(tooMany).ok).toBe(false);
    expect(MAX_CONTRAST_CELLS).toBe(400);
  });

  it("lowlight 返回 CSS 近似且明确 simulated:false（D-7）", () => {
    const r = unwrap(simulateCvd("#FF0000", "lowlight"));
    expect(r.simulated).toBe(false);
    expect(r.cssFilter).toBe(LOWLIGHT_CSS_FILTER);
    expect(r.hex).toBe("#FF0000");
    expect(r.feColorMatrix).toBeUndefined();
  });

  it("标准 CVD 走矩阵模拟并给出 feColorMatrix", () => {
    const r = unwrap(simulateCvd("#FF0000", "protanopia"));
    expect(r.simulated).toBe(true);
    expect(r.feColorMatrix).toBeTruthy();
    expect(r.hex).not.toBe("#FF0000");
  });
});

describe("semantic / presets / config / cicd", () => {
  it("语义用例遵守执行契约：取消即 CUS.execution.cancelled", () => {
    const r = deriveSemanticPalette({} as never, {
      cancellation: { aborted: true, reason: "host-cancel" },
    });
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error.code).toBe("CUS.execution.cancelled");
  });

  it("预设检索按预算截断，家族计数与页面 oracle 一致", () => {
    const r = unwrap(searchPresetColors({ family: "red", colorLimit: 20 }));
    expect(r.groups.length).toBeGreaterThan(0);
    const returned = r.groups.reduce((sum, g) => sum + g.colors.length, 0);
    expect(returned).toBeLessThanOrEqual(20);
    expect(r.truncated).toBe(true);
    expect(r.familyCounts.all).toBe(1920);
    expect(r.familyCounts.red).toBe(102);
  });

  it("预设导出支持 css / json 且注入时钟后确定", () => {
    const generatedAt = new Date("2026-01-02T03:04:05.000Z");
    const css = unwrap(exportPresetColors({ format: "css", family: "pink", generatedAt }));
    expect(css.content).toContain("--ase-");
    expect(css.content).toContain("2026-01-02");
    const json = unwrap(exportPresetColors({ format: "json", family: "pink", generatedAt }));
    const parsed = JSON.parse(json.content) as { count: number; colors: unknown[] };
    expect(parsed.colors).toHaveLength(parsed.count);
    expect(parsed.count).toBe(json.colorTotal);
    const again = unwrap(exportPresetColors({ format: "json", family: "pink", generatedAt }));
    expect(again.content).toBe(json.content);
  });

  it("配置解析返回 CusDesignerState（D-6），非法 JSON 归一化为 CUS.schema.*", () => {
    const r = unwrap(parseThemeConfigUseCase(JSON.stringify({ brand: BRAND })));
    expect(r.state.brand).toBe(BRAND);
    expect(r.state.generateLight || r.state.generateDark).toBe(true);
    expect(Array.isArray(r.warnings)).toBe(true);
    expect(r.warnings.every((w) => w.code && w.message)).toBe(true);
    expect(r.bytes).toBeGreaterThan(0);
    const bad = parseThemeConfigUseCase("{not json");
    expect(bad.ok).toBe(false);
    expect(bad.ok === false && bad.error.code.startsWith("CUS.schema.")).toBe(true);
  });

  it("CI 配置产出多文件并带总字节数", () => {
    const r = unwrap(
      generateCicdConfig(
        {
          brandHex: BRAND,
          exportOptions: {},
          validation: { status: "pass", counts: { pass: 12, warn: 0, fail: 0 } },
          gamutCoverage: {
            total: 12,
            inSrgb: 12,
            inP3: 12,
            srgbCoverage: 100,
            p3Coverage: 100,
            outOfSrgb: 0,
          },
        },
        { generatedAt: new Date("2026-01-02T03:04:05.000Z") },
      ),
    );
    expect(r.files.length).toBeGreaterThanOrEqual(2);
    expect(r.targets).toContain("github");
    expect(r.bytes).toBeGreaterThan(0);
  });
});
