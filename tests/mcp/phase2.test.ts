// MCP Phase 2（分析 / 比较 / 预览）in-process 集成断言（§13）
//
// 与 phase1.test.ts 的分工：那边跨真实 stdio 进程证明「协议可用 + 产物可运行」，
// 这里直接在进程内调用 tool 的 `run`，逐 tool 断言投影语义（分页、标注、缓存复用）。
// 走的是同一份 `defineTool` 声明与同一份 `@cus/application` 用例，不存在第二套实现。
import { describe, expect, it } from "vitest";
import { toToolResult, type ToolOutcome } from "../../apps/mcp/src/adapters/result.ts";
import { ThemeSessionStore } from "../../apps/mcp/src/session/theme-store.ts";
import { TOOLS, type ToolDef, type ToolRunContext } from "../../apps/mcp/src/tools/index.ts";

const PHASE2_TOOLS = [
  "cus_theme_validate",
  "cus_theme_quality",
  "cus_theme_export",
  "cus_theme_tonal",
  "cus_theme_relationships",
  "cus_theme_style",
  "cus_quality_compare",
  "cus_style_compare",
  "cus_theme_preview",
];

function toolDef(name: string): ToolDef {
  const def = TOOLS.find((tool) => tool.name === name);
  if (!def) throw new Error(`tool 未注册：${name}`);
  return def;
}

/** 复刻 defineTool 工厂的会话解析，然后取成功分支的结构化结果。 */
function call(store: ThemeSessionStore, name: string, args: Record<string, unknown>): Record<string, unknown> {
  const def = toolDef(name);
  let ctx: ToolRunContext = { themes: store, runOptions: {} };
  if (def.needsTheme) {
    const id = typeof args.themeId === "string" && args.themeId.length > 0 ? args.themeId : undefined;
    const entry = id ? store.get(id) : store.latest();
    if (!entry) throw new Error(`会话内无主题可用：${name}`);
    ctx = { themes: store, runOptions: {}, theme: entry };
  }
  const outcome = def.run(ctx, args) as ToolOutcome;
  if (typeof outcome === "object" && "then" in outcome) throw new Error(`${name} 在本用例中不应是异步的`);
  const result = toToolResult(outcome);
  if (result.isError) {
    throw new Error(`${name} 失败：${JSON.stringify(result.content)}`);
  }
  return result.structuredContent as Record<string, unknown>;
}

function paged(value: unknown): { items: unknown[]; total: number; truncated: boolean } {
  return value as { items: unknown[]; total: number; truncated: boolean };
}

describe("apps/mcp · Phase 2 in-process 集成", () => {
  it("注册清单含 Phase 1+2 的 12 个 tool 且名称唯一", () => {
    const names = TOOLS.map((tool) => tool.name);
    // 全集 27 项由 tests/mcp/coverage.test.ts 守；这里只守 Phase 1+2 的 12 项不退缩。
    const phase12 = ["cus_brand_analyze", "cus_theme_generate", "cus_theme_get", ...PHASE2_TOOLS];
    expect(phase12).toHaveLength(12);
    for (const name of phase12) expect(names, `Phase 1+2 tool 丢失：${name}`).toContain(name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("cus_theme_validate 返回状态计数并分页问题条目", () => {
    const store = new ThemeSessionStore();
    call(store, "cus_theme_generate", { brand: "#06c1ae" });
    const structured = call(store, "cus_theme_validate", { status: "FAIL", limit: 3 });
    expect(["PASS", "WARN", "FAIL"]).toContain(structured.status);
    expect(structured.matched).toBeTypeOf("number");
    const findings = paged(structured.findings);
    expect(findings.items.length).toBeLessThanOrEqual(3);
    for (const item of findings.items as Array<Record<string, unknown>>) {
      expect(item.status).toBe("FAIL");
    }
  });

  it("cus_theme_quality 给出严重度计数与 provenance（默认不写时间戳）", () => {
    const store = new ThemeSessionStore();
    call(store, "cus_theme_generate", { brand: "#06c1ae" });
    const structured = call(store, "cus_theme_quality", { limit: 5 });
    expect(["excellent", "good", "acceptable", "needs-improvement", "unacceptable", "inconclusive"]).toContain(
      structured.overallStatus,
    );
    expect(structured.severityCounts).toBeTypeOf("object");
    const provenance = structured.provenance as Record<string, unknown>;
    expect(provenance.generatedAt).toBeUndefined();
    expect(paged(structured.findings).items.length).toBeLessThanOrEqual(5);
  });

  it("cus_theme_export 六格式各返回非空文本并标注体积", () => {
    const store = new ThemeSessionStore();
    call(store, "cus_theme_generate", { brand: "#3366cc" });
    for (const format of ["css", "json", "ts", "tailwind", "dtcg", "figma"]) {
      const structured = call(store, "cus_theme_export", { format, includeText: false });
      expect(structured.format).toBe(format);
      expect(structured.chars as number).toBeGreaterThan(0);
      expect(structured.bytes as number).toBeGreaterThan(0);
      expect(structured.text).toBe("");
      expect(structured.truncated).toBe(true);
    }
  });

  it("cus_theme_tonal 默认不回成员色，includeMembers 才回", () => {
    const store = new ThemeSessionStore();
    call(store, "cus_theme_generate", { brand: "#06c1ae" });
    const lean = call(store, "cus_theme_tonal", { mode: "light" });
    const rows = paged(lean.profiles).items as Array<Record<string, unknown>>;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]!.members).toEqual([]);
    const full = call(store, "cus_theme_tonal", { mode: "light", includeMembers: true });
    const withMembers = paged(full.profiles).items as Array<Record<string, unknown>>;
    expect((withMembers[0]!.members as unknown[]).length).toBeGreaterThan(0);
    expect(paged(lean.hierarchy).items.length).toBeGreaterThan(0);
  });

  it("cus_theme_relationships 的统计按完整图、明细分页", () => {
    const store = new ThemeSessionStore();
    call(store, "cus_theme_generate", { brand: "#06c1ae" });
    const structured = call(store, "cus_theme_relationships", { scope: "global", limit: 4 });
    expect(structured.nodeCount as number).toBeGreaterThan(0);
    expect(structured.edgeCount as number).toBeGreaterThan(0);
    expect(paged(structured.nodes).items.length).toBeLessThanOrEqual(4);
    expect(paged(structured.nodes).total).toBe(structured.nodeCount);
    expect(structured.kindCounts).toBeTypeOf("object");
  });

  it("cus_theme_style 的不可用特征 value 为 null 而非 0", () => {
    const store = new ThemeSessionStore();
    call(store, "cus_theme_generate", { brand: "#06c1ae" });
    const structured = call(store, "cus_theme_style", { mode: "light", limit: 100 });
    expect(structured.role).toBe("current");
    expect(structured.version).toBeTruthy();
    const features = paged(structured.features).items as Array<Record<string, unknown>>;
    expect(features.length).toBeGreaterThan(0);
    for (const feature of features.filter((item) => item.status !== "available")) {
      expect(feature.value).toBeNull();
    }
  });

  it("cus_quality_compare 复用会话缓存并给出判定", () => {
    const store = new ThemeSessionStore();
    const a = call(store, "cus_theme_generate", { brand: "#06c1ae" }).themeId as string;
    const b = call(store, "cus_theme_generate", { brand: "#e63946" }).themeId as string;
    const structured = call(store, "cus_quality_compare", { baselineThemeId: a, candidateThemeId: b });
    expect(["improved", "regressed", "neutral", "incomparable"]).toContain(structured.verdict);
    expect(structured.baselineThemeId).toBe(a);
    expect(structured.candidateThemeId).toBe(b);
    expect(structured.tolerance).toBe(0.02);
    expect(Array.isArray(structured.reasons)).toBe(true);
  });

  it("cus_style_compare 逐特征给出差异并统计可比条数", () => {
    const store = new ThemeSessionStore();
    const a = call(store, "cus_theme_generate", { brand: "#06c1ae" }).themeId as string;
    const b = call(store, "cus_theme_generate", { brand: "#e63946" }).themeId as string;
    const structured = call(store, "cus_style_compare", { baselineThemeId: a, candidateThemeId: b, limit: 100 });
    const diffs = paged(structured.diffs).items as Array<Record<string, unknown>>;
    expect(structured.diffCount as number).toBe(diffs.length);
    expect(structured.comparableDiffs as number).toBeLessThanOrEqual(structured.diffCount as number);
    for (const diff of diffs) {
      expect(diff.comparable).toBeTypeOf("boolean");
      expect(typeof diff.featureId).toBe("string");
    }
  });

  it("cus_theme_preview 标注 validated=false，且持久化后仍可被后续 tool 读取", () => {
    const store = new ThemeSessionStore();
    const structured = call(store, "cus_theme_preview", { brand: "#06c1ae" });
    expect(structured.validated).toBe(false);
    const themeId = structured.themeId as string;
    expect(themeId).toBeTruthy();
    const summary = structured.summary as Record<string, unknown>;
    expect(summary.validated).toBe(false);
    expect(summary.validationStatus).toBe("not-validated");

    const skipped = call(store, "cus_theme_preview", { brand: "#06c1ae", persist: false });
    expect(skipped.themeId).toBeNull();

    // 预览主题未校验，但导出/分析类 tool 只依赖生成产物，应仍可运行。
    const exported = call(store, "cus_theme_export", { themeId, format: "css", includeText: false });
    expect(exported.chars as number).toBeGreaterThan(0);
  });
});
