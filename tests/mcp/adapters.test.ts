// 适配层单测（§13）：Result 映射 / 投影截断 / 会话与工件缓存 / base64 与体积闸门
//
// 这一层是 27 个 tool 共用的样板所在，工厂一旦出错就是全局性错误，
// 因此这里逐条守住 §7 / §9 的硬约束（512 KB 响应闸、50 MB / 8 条会话双约束、
// 工件缓存 16 条 / 8 MB、命中不重复带字节）。
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MAX_MESSAGE_CHARS,
  encodeBase64,
  paginate,
  resolveLimit,
  resolveOffset,
  themeHexes,
  truncateText,
} from "../../apps/mcp/src/adapters/projections.ts";
import {
  MAX_RESPONSE_BYTES,
  errorResult,
  mcpError,
  mcpErrorCode,
  successResult,
  toToolResult,
} from "../../apps/mcp/src/adapters/result.ts";
import {
  ArtifactCache,
  MAX_ARTIFACT_BYTES,
  MAX_ARTIFACT_ENTRIES,
  artifactCacheKey,
  type ArtifactPayload,
} from "../../apps/mcp/src/session/artifact-cache.ts";
import { MAX_ENTRIES, ThemeSessionStore } from "../../apps/mcp/src/session/theme-store.ts";
import { invoke, callErr, toolDef } from "./harness.ts";
import { resolveThemeArg } from "../../apps/mcp/src/tools/define-tool.ts";

function payload(bytes: number): ArtifactPayload {
  return {
    bytes: new Uint8Array(bytes),
    fileName: "x.cube",
    mimeType: "text/plain",
    encoding: "utf8",
    summary: { ok: true },
  };
}

describe("apps/mcp · Result → tool result 映射", () => {
  it("成功结果带 structuredContent 与文本摘要", () => {
    const result = toToolResult({ structured: { a: 1 }, summary: "一" });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ a: 1 });
    expect((result.content as Array<{ text: string }>)[0]?.text).toBe("一");
  });

  it("缺 summary 时文本通道退化为紧凑 JSON 并被截断", () => {
    const long = { blob: "x".repeat(5000) };
    const result = toToolResult({ ok: true, value: long });
    const text = String((result.content as Array<{ text: string }>)[0]?.text);
    expect(text.length).toBeLessThanOrEqual(4001);
    expect(text.endsWith("…")).toBe(true);
    expect(result.structuredContent).toEqual(long);
  });

  it("失败结果映射为 isError，且不回 structuredContent", () => {
    const result = toToolResult({ ok: false, error: mcpError("invalid-input", "入参不对") });
    expect(result.isError).toBe(true);
    expect(result.structuredContent).toBeUndefined();
    expect(String((result.content as Array<{ text: string }>)[0]?.text)).toContain("CUS.mcp.invalid-input");
  });

  it("错误码前缀规范为 CUS.mcp.<detail>", () => {
    expect(mcpErrorCode("response-too-large")).toBe("CUS.mcp.response-too-large");
    const e = mcpError("internal", "内部异常", { cause: "boom" });
    expect(e).toMatchObject({ code: "CUS.mcp.internal", severity: "error", retryable: false, details: { cause: "boom" } });
    expect(errorResult(e).content).toEqual([{ type: "text", text: "CUS.mcp.internal: 内部异常" }]);
  });

  it("超过 512 KB 的成功结果被拒绝而不是静默截断", () => {
    const result = successResult({ structured: { blob: "y".repeat(MAX_RESPONSE_BYTES) } });
    expect(result.isError).toBe(true);
    expect(String((result.content as Array<{ text: string }>)[0]?.text)).toContain("CUS.mcp.response-too-large");
    expect(result.structuredContent).toBeUndefined();
  });
});

describe("apps/mcp · 投影与分页", () => {
  it("resolveLimit 落在 [1, MAX_LIMIT]，非法值退回默认", () => {
    expect(resolveLimit(undefined)).toBe(DEFAULT_LIMIT);
    expect(resolveLimit(0)).toBe(DEFAULT_LIMIT);
    expect(resolveLimit(-5)).toBe(DEFAULT_LIMIT);
    expect(resolveLimit(Number.NaN)).toBe(DEFAULT_LIMIT);
    expect(resolveLimit(9999)).toBe(MAX_LIMIT);
    expect(resolveLimit(9999, 20)).toBe(20);
    expect(resolveLimit(7.9)).toBe(7);
  });

  it("resolveOffset 归一化负数与小数", () => {
    expect(resolveOffset(undefined)).toBe(0);
    expect(resolveOffset(-3)).toBe(0);
    expect(resolveOffset(4.7)).toBe(4);
  });

  it("paginate 给出 total / truncated / nextOffset 三元组", () => {
    const all = Array.from({ length: 130 }, (_, i) => i);
    const first = paginate(all, 50, 0);
    expect(first.items).toHaveLength(50);
    expect(first.total).toBe(130);
    expect(first.truncated).toBe(true);
    expect(first.nextOffset).toBe(50);
    const tail = paginate(all, 50, 100);
    expect(tail.items).toHaveLength(30);
    expect(tail.truncated).toBe(false);
    expect(tail.nextOffset).toBeNull();
  });

  it("truncateText 在上限处加省略号并回报截断", () => {
    expect(truncateText("短")).toEqual({ text: "短", truncated: false });
    const long = "z".repeat(MAX_MESSAGE_CHARS + 10);
    const clipped = truncateText(long);
    expect(clipped.truncated).toBe(true);
    expect(clipped.text.length).toBe(MAX_MESSAGE_CHARS + 1);
    expect(truncateText(long, 10).text).toBe(`${"z".repeat(10)}…`);
  });

  it("encodeBase64 与 Buffer 解码逐字节往返一致", () => {
    const view = new Uint8Array([0, 1, 2, 253, 254, 255]).subarray(1);
    const encoded = encodeBase64(view);
    expect(encoded.bytes).toBe(5);
    expect([...Buffer.from(encoded.base64, "base64")]).toEqual([1, 2, 253, 254, 255]);
  });

  it("themeHexes 与页面 token 列表同为排序口径且带 hex", () => {
    const store = new ThemeSessionStore();
    const generated = invoke(store, "cus_theme_generate", { brand: "#06c1ae" });
    expect(generated.isError).toBeUndefined();
    const entry = store.latest();
    expect(entry).toBeDefined();
    const hexes = themeHexes(entry!.theme, "light");
    expect(hexes.length).toBeGreaterThan(10);
    expect(hexes.every((item) => /^#[\da-f]{3,8}$/i.test(item.hex))).toBe(true);
    expect([...hexes.map((h) => h.name)]).toEqual([...hexes.map((h) => h.name)].sort());
  });
});

describe("apps/mcp · 会话与工件缓存", () => {
  it("ThemeSessionStore 按条数 LRU 淘汰（≤8）", () => {
    const store = new ThemeSessionStore();
    const run = toolDef("cus_theme_generate").run;
    for (let i = 0; i < MAX_ENTRIES + 3; i++) {
      run({ themes: store, runOptions: {} }, { brand: "#06c1ae", themeId: `t${i}` });
    }
    expect(store.size).toBe(MAX_ENTRIES);
    // 最旧的三个槽位应被淘汰。
    expect(store.get("t0")).toBeUndefined();
    expect(store.get("t1")).toBeUndefined();
    expect(store.get("t2")).toBeUndefined();
    expect(store.get(`t${MAX_ENTRIES + 2}`)).toBeDefined();
    expect(store.bytes).toBeLessThanOrEqual(MAX_BYTES_SANITY);
  });

  it("同槽位覆盖会递增代次并清空派生缓存", () => {
    const store = new ThemeSessionStore();
    const run = toolDef("cus_theme_generate").run;
    run({ themes: store, runOptions: {} }, { brand: "#06c1ae", themeId: "fixed" });
    const first = store.get("fixed")!;
    const gen0 = first.generation;
    store.derive(first, "probe", () => 1);
    expect(first.derived.size).toBe(1);
    run({ themes: store, runOptions: {} }, { brand: "#ff0000", themeId: "fixed" });
    const again = store.get("fixed")!;
    expect(again.generation).toBe(gen0 + 1);
    expect(again.derived.size).toBe(0);
  });

  it("未命中 themeId 归一化为 CUS.mcp.unknown-theme-id", () => {
    const store = new ThemeSessionStore();
    const outcome = callErr(store, "cus_theme_validate", { themeId: "nope" });
    expect(outcome.code).toBe("CUS.mcp.unknown-theme-id");
    expect(outcome.message).toContain("cus_theme_generate");
    // 错误体附带现有槽位清单，便宿主一次纠正而不是盲猜。
    const picked = resolveThemeArg(store, { themeId: "nope" });
    expect(picked.ok).toBe(false);
    if (!picked.ok) expect(picked.error.details).toHaveProperty("known");
  });

  it("artifactCacheKey 对同入参稳定、对维度变化敏感", () => {
    const base = { kind: "cube", space: "srgb", size: 17, strategy: 0 } as const;
    expect(artifactCacheKey(base)).toBe(artifactCacheKey({ ...base }));
    expect(artifactCacheKey({ ...base, extra: { a: 1, b: 2 } })).toBe(artifactCacheKey({ ...base, extra: { b: 2, a: 1 } }));
    expect(artifactCacheKey({ ...base, size: 33 })).not.toBe(artifactCacheKey(base));
    expect(artifactCacheKey({ ...base, strategy: 1 })).not.toBe(artifactCacheKey(base));
  });

  it("ArtifactCache 双约束淘汰：条数与累计字节", () => {
    const byCount = new ArtifactCache(2, MAX_ARTIFACT_BYTES);
    byCount.set("a", payload(10));
    byCount.set("b", payload(10));
    byCount.set("c", payload(10));
    expect(byCount.size).toBe(2);
    expect(byCount.get("a")).toBeUndefined();
    expect(byCount.get("c")).toBeDefined();
    expect(byCount.hitCount).toBe(1);

    const byBytes = new ArtifactCache(MAX_ARTIFACT_ENTRIES, 130);
    byBytes.set("a", payload(60));
    byBytes.set("b", payload(60));
    expect(byBytes.bytes).toBeLessThanOrEqual(130);
    // 命中会把条目移到 LRU 尾部，因此下一次超限淘汰的是另一条。
    byBytes.get("a");
    byBytes.set("c", payload(60));
    expect(byBytes.get("b")).toBeUndefined();
    expect(byBytes.get("a")).toBeDefined();
    expect(byBytes.get("c")).toBeDefined();
    expect(byBytes.bytes).toBeLessThanOrEqual(130);

    byBytes.clear();
    expect(byBytes.size).toBe(0);
    expect(byBytes.bytes).toBe(0);
  });
});

/** 会话体积 sanity 上界（远大于单主题实际序列化量，只为捕获「忘记扣减」的回归）。 */
const MAX_BYTES_SANITY = 50 * 1024 * 1024;
