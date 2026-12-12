// MCP Phase 3C（§6.4 的 15 个页面能力）in-process 集成断言（§13）
//
// 每 tool ≥1 条断言，重点验三件事：
// 1. tool 真能跑通到 `@cus/application` 用例（不是空壳声明）；
// 2. 投影层的分页 / 封顶语义生效（limit、total、truncated）；
// 3. 体积与取消闸门按 §6.7 落地（点数预算、字节默认不回传、超限报错码）。
import { MAX_CONTRAST_CELLS, MAX_CONTRAST_COMPENSATIONS } from "@cus/application";
import { MAX_VOLUME_POINTS } from "@cus/application";
import { describe, expect, it } from "vitest";
import { ThemeSessionStore } from "../../apps/mcp/src/session/theme-store.ts";
import { MAX_SAMPLE_RESOLUTION } from "../../apps/mcp/src/tools/gamut-sample.ts";
import { MAX_MATRIX_ENTRIES } from "../../apps/mcp/src/tools/contrast-matrix.ts";
import { artifactCache } from "../../apps/mcp/src/session/artifact-cache.ts";
import { callErr, callOk, paged, rows, storeWithTheme } from "./harness.ts";

describe("apps/mcp · Phase 3C 批次 5a（纯函数）", () => {
  it("cus_color_analyze 给出全空间坐标、域内判定与参考色对比度", () => {
    const [store] = storeWithTheme();
    const s = callOk(store, "cus_color_analyze", { color: "#06c1ae", reference: "#ffffff", spaces: true });
    const color = s.color as Record<string, unknown>;
    expect(color.hex).toMatch(/^#[\da-f]{6}$/i);
    expect((color.gamutStatus as { inSrgb: boolean }).inSrgb).toBeTypeOf("boolean");
    expect(color.contrast).toBeTruthy();
    expect((color.contrast as { ratio: number }).ratio).toBeGreaterThan(1);
    expect(color.spaces).toBeTruthy();
    expect((color.dirtyZone as { status: string }).status).toBeTruthy();
  });

  it("cus_gamut_map 逐色给出 rendered/ΔE2000/clipped 与汇总", () => {
    const [store] = storeWithTheme();
    const s = callOk(store, "cus_gamut_map", {
      colors: [{ name: "brand", hex: "#06c1ae" }, { hex: "#ff0080" }],
      strategy: 2,
    });
    expect(s.source).toBe("colors");
    expect(s.strategy).toBe(2);
    const totals = s.totals as { colors: number; clippedColors: number; meanDeltaE: number };
    expect(totals.colors).toBe(2);
    expect(totals.clippedColors).toBeLessThanOrEqual(totals.colors);
    const list = paged(s.rows);
    expect(list.items).toHaveLength(2);
    for (const row of rows(list.items)) {
      // 行内 `preferred` = 首选策略的评估体（rendered / deltaE(CIEDE2000) / maxC / clipped），
      // 与页面策略表同一字段名，不在 tool 层重命名为 deltaE2000。
      const preferred = row.preferred as Record<string, unknown>;
      expect(preferred).toHaveProperty("rendered");
      expect(preferred).toHaveProperty("deltaE");
      expect(preferred).toHaveProperty("clipped");
      expect(preferred.strategy).toBe(2);
      expect(rows(row.evaluations).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("cus_gamut_coverage 按主题统计覆盖率并分页越界 token", () => {
    const [store, themeId] = storeWithTheme();
    const s = callOk(store, "cus_gamut_coverage", { themeId, limit: 5 });
    expect(s.mode).toBe("light");
    expect(s.inP3Ratio).toBeGreaterThanOrEqual(0);
    expect(s.inP3Ratio).toBeLessThanOrEqual(1);
    const clipped = paged(s.clippedTokens);
    expect(clipped.items.length).toBeLessThanOrEqual(5);
    expect(clipped.total).toBeGreaterThanOrEqual(clipped.items.length);
  });

  it("cus_gamut_slice 对 L 轴给面积与极值，其余轴不编造面积", () => {
    const [store] = storeWithTheme();
    const axisL = callOk(store, "cus_gamut_slice", { axis: "L", value: 0.6, resolution: 8, limit: 10 });
    expect(axisL.axis).toBe("L");
    expect(typeof axisL.area).toBe("number");
    expect((axisL.extrema as { maxChroma: number }).maxChroma).toBeGreaterThanOrEqual(0);
    expect(paged(axisL.polyline).items.length).toBeLessThanOrEqual(10);
    const axisA = callOk(store, "cus_gamut_slice", { axis: "a", value: 0, resolution: 8 });
    expect(axisA.area).toBeNull();
  });

  it("cus_gamut_boundary 每色相给出最大彩度并算出闭合面积", () => {
    const [store] = storeWithTheme();
    const s = callOk(store, "cus_gamut_boundary", { l: 0.6, hueSteps: 24, limit: 10 });
    expect(s.gamut).toBe("srgb");
    const samples = paged(s.samples);
    // 闭合环：hueSteps=24 会多回一个 360° 重复点，因此 total ≥ hueSteps。
    expect(samples.total).toBeGreaterThanOrEqual(24);
    expect(samples.items).toHaveLength(10);
    expect(samples.truncated).toBe(true);
    for (const item of rows(samples.items)) {
      expect(item).toHaveProperty("hue");
      expect(item).toHaveProperty("maxC");
    }
    expect(s.area).toBeGreaterThan(0);
    expect(s.peak).toBeGreaterThan(0);
  });

  it("cus_contrast_matrix 把主题 Token 等距抽样进格数预算并分页", () => {
    const [store, themeId] = storeWithTheme();
    const s = callOk(store, "cus_contrast_matrix", { themeId, limit: 12, targetRatio: 4.5 });
    expect(s.targetRatio).toBe(4.5);
    expect(s.autoLimited).toBe(true);
    expect(Number(s.entryTotal)).toBeGreaterThan(MAX_MATRIX_ENTRIES);
    expect(rows(s.entries).length).toBeLessThanOrEqual(MAX_MATRIX_ENTRIES);
    const cells = paged(s.cells);
    expect(cells.total).toBeLessThanOrEqual(MAX_CONTRAST_CELLS);
    expect(cells.items.length).toBeLessThanOrEqual(12);
    expect(rows(s.compensations).length).toBeLessThanOrEqual(MAX_CONTRAST_COMPENSATIONS);
    expect(s.stats).toBeTruthy();
    // 显式 colors 不走抽样：超预算时必须报错而不是静默丢数据。
    const big = callErr(store, "cus_contrast_matrix", {
      colors: Array.from({ length: 60 }, (_, i) => ({ hex: `#${(i * 2121).toString(16).padStart(6, "0")}` })),
    });
    expect(big.code).toBeTruthy();
  });

  it("cus_cvd_simulate 覆盖 6 值枚举，lowlight 显式标 simulated=false", () => {
    const [store] = storeWithTheme();
    const colors = [{ hex: "#06c1ae" }, { hex: "#ff5500" }];
    for (const type of ["normal", "protanopia", "deuteranopia", "tritanopia", "achromatopsia", "lowlight"]) {
      const s = callOk(store, "cus_cvd_simulate", { colors, type });
      expect(s.type).toBe(type);
      expect(paged(s.colors).items).toHaveLength(2);
      if (type === "lowlight") {
        expect(s.simulated).toBe(false);
        expect(s.cssFilter).toContain("brightness");
      } else {
        // 矩阵路径（含 normal 的恒等矩阵）都标 simulated=true；normal 不得改变颜色。
        expect(s.simulated).toBe(true);
        if (type === "normal") {
          expect(rows(paged(s.colors).items).map((item) => String(item.hex).toLowerCase())).toEqual(["#06c1ae", "#ff5500"]);
        }
      }
    }
  });

  it("cus_semantic_palette 按角色派生颜色并回报被拒项", () => {
    const [store, themeId] = storeWithTheme();
    const s = callOk(store, "cus_semantic_palette", { themeId, limit: 5 });
    expect(s.brandHex).toMatch(/^#/i);
    expect(s.strategy).toBe("harmonious");
    const list = paged(s.colors);
    expect(list.items.length).toBeLessThanOrEqual(5);
    expect(list.total).toBeGreaterThan(0);
    expect(rows(s.rejected).length).toBeLessThanOrEqual(list.total);
    expect(s.roleCounts).toBeTruthy();
  });

  it("cus_config_parse 解析 JSON 文本与 base64 两路，非法输入按错误码返回", () => {
    const [store] = storeWithTheme();
    const config = JSON.stringify({ version: "2.5", brand: "#06c1ae", modes: ["light", "dark"] });
    const s = callOk(store, "cus_config_parse", { text: config });
    expect(String(s.brand).toLowerCase()).toBe("#06c1ae");
    expect(s.modes).toEqual(["light", "dark"]);
    expect(s.bytes).toBe(Buffer.byteLength(config, "utf8"));
    const viaBase64 = callOk(store, "cus_config_parse", { base64: Buffer.from(config, "utf8").toString("base64") });
    expect(viaBase64.options).toEqual(s.options);
    // 两路都缺 → MCP 层入参错误；非法 JSON → 领域错误码，均不得抛异常。
    expect(callErr(store, "cus_config_parse", {}).code).toBe("CUS.mcp.invalid-input");
    expect(callErr(store, "cus_config_parse", { text: "{not json" }).code).toBeTruthy();
  });
});

describe("apps/mcp · Phase 3C 批次 5b（采样与预设库）", () => {
  it("cus_gamut_sample 默认只回摘要 + 分页点，不含原始缓冲", () => {
    const [store] = storeWithTheme();
    const s = callOk(store, "cus_gamut_sample", { resolution: 9, limit: 20 });
    expect(s.resolution).toBe(9);
    expect(Number(s.estimatedPoints)).toBeGreaterThanOrEqual(9 ** 3);
    expect(s.adaptiveDegraded).toBe(false);
    expect(paged(s.points).items.length).toBeLessThanOrEqual(20);
    expect(s.arrays).toBeUndefined();
    expect(s.bounds).toBeTruthy();
    expect(s.extrema).toBeTruthy();
  });

  it("cus_gamut_sample 超过点数预算时先降档自适应细化", () => {
    const [store] = storeWithTheme();
    const s = callOk(store, "cus_gamut_sample", { resolution: MAX_SAMPLE_RESOLUTION, limit: 1 });
    expect(s.adaptiveDegraded).toBe(true);
    expect(Number(s.estimatedPoints)).toBeLessThanOrEqual(MAX_VOLUME_POINTS);
  });

  it("cus_gamut_sample 拒绝超出硬上限的分辨率", () => {
    const [store] = storeWithTheme();
    const def = callErr(store, "cus_gamut_sample", { resolution: MAX_SAMPLE_RESOLUTION + 8, limit: 1 });
    expect(def.code).toBe("CUS.mcp.response-too-large");
  });

  it("cus_library_search 分页且绝不一次回 1920 色", () => {
    const [store] = storeWithTheme();
    const s = callOk(store, "cus_library_search", { limit: 10 });
    // `matched` 是预算前的命中总数，`returned` 才是本帧条数——两者必须区分开。
    expect(s.matched).toBe(1920);
    expect(s.returned).toBe(10);
    expect(s.truncated).toBe(true);
    expect(paged(s.items).items).toHaveLength(10);
    expect(paged(s.items).total).toBe(1920);
    expect(Number(s.groupTotal)).toBeGreaterThan(1);
    expect(s.familyCounts).toBeTruthy();
    const filtered = callOk(store, "cus_library_search", { query: "春", family: "green", dedupe: true, limit: 5 });
    expect(filtered.filters).toMatchObject({ query: "春", family: "green", dedupe: true });
    expect(paged(filtered.items).items.length).toBeLessThanOrEqual(5);
  });

  it("cus_library_export 默认只回摘要，includeText 才回正文", () => {
    const [store] = storeWithTheme();
    const summary = callOk(store, "cus_library_export", { family: "red" });
    expect(summary.format).toBe("css");
    expect(summary.fileName).toContain(".css");
    expect(summary.text).toBeUndefined();
    expect(summary.bytes).toBeGreaterThan(0);
    const full = callOk(store, "cus_library_export", { family: "red", format: "json", includeText: true, colorLimit: 40 });
    expect(full.format).toBe("json");
    expect(typeof full.text).toBe("string");
    const parsed = JSON.parse(String(full.text)) as { colors: unknown[]; count: number };
    expect(parsed.colors.length).toBeGreaterThan(0);
    expect(parsed.colors.length).toBe(Number(full.colorTotal));
    expect(full.truncatedText ?? false).toBe(false);
  });
});

describe("apps/mcp · Phase 3C 批次 5c（工件 / 校验 / CI）", () => {
  it("cus_artifact_build 默认不回字节，includeBytes 才带回", () => {
    const [store] = storeWithTheme();
    artifactCache.clear();
    const summary = callOk(store, "cus_artifact_build", { kind: "cube", resolution: 4 });
    expect(String(summary.fileName)).toMatch(/^cus-.+\.cube$/);
    expect(summary.size).toBeGreaterThan(0);
    expect(summary.cached).toBe(false);
    expect(summary.text).toBeUndefined();
    expect(summary.base64).toBeUndefined();

    // 同入参第二次命中缓存，且不重复带字节。
    const again = callOk(store, "cus_artifact_build", { kind: "cube", resolution: 4 });
    expect(again.cached).toBe(true);
    expect(again.text).toBeUndefined();

    const withText = callOk(store, "cus_artifact_build", { kind: "svg", sliceL: 0.5, includeBytes: true });
    expect(String(withText.text)).toContain("<svg");
    const icc = callOk(store, "cus_artifact_build", { kind: "icc", createdAt: "2026-01-01T00:00:00.000Z", includeBytes: true });
    expect(typeof icc.base64).toBe("string");
    expect(Buffer.from(String(icc.base64), "base64").subarray(36, 40).toString("latin1")).toBe("acsp");
    void store;
  });

  it("cus_artifact_validate 对同源工件判有效，对被破坏的字节报问题", () => {
    const [store] = storeWithTheme();
    // 字节只在首次构建时回传（命中缓存不重复带字节），因此先清空再取样本。
    artifactCache.clear();
    const built = callOk(store, "cus_artifact_build", { kind: "cube", resolution: 3, includeBytes: true });
    const ok = callOk(store, "cus_artifact_validate", { kind: "cube", text: String(built.text) });
    expect(ok.ok).toBe(true);
    expect(rows(ok.issues)).toHaveLength(0);
    expect(ok.bytes).toBe(Buffer.byteLength(String(built.text), "utf8"));

    const broken = callOk(store, "cus_artifact_validate", { kind: "cube", text: "LUT_3D_SIZE 2\n0.5 0.5\n" });
    expect(broken.ok).toBe(false);
    expect(rows(broken.issues).length).toBeGreaterThan(0);

    // ICC 工件在上一用例里构过 → 命中缓存不再带字节，故先清空再取样本。
    artifactCache.clear();
    const icc = callOk(store, "cus_artifact_build", { kind: "icc", createdAt: "2026-01-01T00:00:00.000Z", includeBytes: true });
    const iccCheck = callOk(store, "cus_artifact_validate", { kind: "icc", base64: String(icc.base64) });
    expect(iccCheck.ok).toBe(true);

    expect(callErr(store, "cus_artifact_validate", { kind: "svg" }).code).toBe("CUS.mcp.invalid-input");
  });

  it("cus_ci_generate 产出流水线套件并反查受影响包闭包", () => {
    const [store, themeId] = storeWithTheme();
    const s = callOk(store, "cus_ci_generate", {
      themeId,
      targets: ["github"],
      checks: ["color-integrity"],
      changedPackages: ["@cus/color"],
      generatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(s.targets).toEqual(["github"]);
    const files = rows(s.files);
    expect(files.map((file) => file.path)).toEqual(
      expect.arrayContaining([".github/workflows/tokens.yml", "theme-snapshot.json", "README.md"]),
    );
    for (const file of files) expect(file.bytes).toBeGreaterThan(0);
    const snapshot = s.snapshot as Record<string, unknown>;
    expect(snapshot.generated).toBe("2026-01-01T00:00:00.000Z");
    expect(snapshot.brand).toBe("#06C1AE");
    expect(rows(s.packagesAffected)).toContain("@cus/color");
    expect(rows(s.packagesAffected).length).toBeGreaterThan(1);
  });

  it("cus_ci_generate 拒绝未校验的快速预览作为快照来源", () => {
    // `previewTheme` 跳过内建校验 → 条目没有 ValidationReport，不能编造快照计数。
    const store = new ThemeSessionStore();
    const previewed = callOk(store, "cus_theme_preview", { brand: "#06c1ae" });
    const themeId = String(previewed.themeId);
    expect(previewed.validated).toBe(false);
    expect(callErr(store, "cus_ci_generate", { themeId, targets: ["github"] }).code).toBe("CUS.mcp.invalid-input");
  });
});
