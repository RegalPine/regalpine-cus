// MCP stdio 冒烟 + Phase 1 垂直切片集成断言（§13 / AC-03）
//
// 走真实进程边界：`StdioClientTransport` 拉起打包产物 `apps/mcp/dist/server.js`，
// 这样一次测试同时覆盖三件事——
//   1. esbuild 产物可运行（包 exports 指向 TS 源码，只有打包后才能被 node 执行）；
//   2. stdout 洁净（SDK 客户端逐帧解析 JSON-RPC，任何混入的 console 输出都会让它报错）；
//   3. tools/list → tools/call → isError 全链路。
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport, getDefaultEnvironment } from "@modelcontextprotocol/client/stdio";
import { existsSync, statSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { TOOL_NAMES } from "../../apps/mcp/src/tools/index.ts";

const SERVER_PATH = fileURLToPath(new URL("../../apps/mcp/dist/server.js", import.meta.url));
// §6.4 矩阵里 Phase 1 + Phase 2 的那 12 个：本文件只对它们走 stdio 行为断言，
// 其余 tool 的语义断言在 phase2.test.ts / phase3c.test.ts（in-process）。
const PHASE_12_TOOLS = [
  "cus_brand_analyze",
  "cus_theme_generate",
  "cus_theme_preview",
  "cus_theme_get",
  "cus_theme_validate",
  "cus_theme_quality",
  "cus_theme_export",
  "cus_theme_tonal",
  "cus_theme_relationships",
  "cus_theme_style",
  "cus_quality_compare",
  "cus_style_compare",
];

interface ToolCallResultLike {
  isError?: boolean;
  content?: Array<{ type: string; text?: string }>;
  structuredContent?: Record<string, unknown>;
}

function textOf(result: ToolCallResultLike): string {
  return (result.content ?? []).map((item) => item.text ?? "").join("\n");
}

describe("apps/mcp · stdio 垂直切片", () => {
  let client: Client;
  let transport: StdioClientTransport;

  beforeAll(async () => {
    if (!existsSync(SERVER_PATH)) {
      throw new Error(`未找到打包产物 ${SERVER_PATH}；请先执行 pnpm build:mcp`);
    }
    transport = new StdioClientTransport({
      command: process.execPath,
      args: [SERVER_PATH],
      env: getDefaultEnvironment(),
    });
    client = new Client({ name: "cus-mcp-test", version: "1.0.0" });
    await client.connect(transport);
  }, 30_000);

  afterAll(async () => {
    await client?.close().catch(() => undefined);
    await transport?.close().catch(() => undefined);
  });

  // Step 3 性能闸门里的「主 bundle 增量 < 5 KB」在仓库内没有下沉前的基线可差（ADR-000
  // 的护栏套件当初就被 gitignore 掉了），因此换成绝对绊线：实测 560.7 KB（SDK/zod external），
  // 预算取 800 KB。超预算 = 有人把算法或 1920 色之外的数据无条件打进了 server。
  it("打包产物体积在预算内（回归绊线）", () => {
    const bytes = statSync(SERVER_PATH).size;
    expect(bytes).toBeLessThan(800_000);
  });

  it("stdio 的 tools/list ≡ 源码注册表，且 Phase 1+2 的 12 个携带 title/description/inputSchema", async () => {
    const listed = await client.listTools();
    const byName = new Map(listed.tools.map((tool) => [tool.name, tool]));
    // 名称全集由 coverage.test.ts 对 §6.4 矩阵负责；这里守的是「打包产物 ≡ 源码注册表」，
    // 这样 `dist/server.js` 陈旧（少注册 Phase 3C 的 15 个）会立刻红，而不是静默通过。
    expect(byName.size).toBe(TOOL_NAMES.length);
    expect([...byName.keys()].sort()).toEqual([...TOOL_NAMES].sort());
    for (const name of PHASE_12_TOOLS) {
      const tool = byName.get(name);
      expect(tool?.title, name).toBeTruthy();
      expect(tool?.description, name).toBeTruthy();
      expect(tool?.inputSchema?.type, name).toBe("object");
    }
  });

  it("cus_brand_analyze 解析 CSS 颜色串", async () => {
    const result = (await client.callTool({
      name: "cus_brand_analyze",
      arguments: { brand: "#06c1ae" },
    })) as ToolCallResultLike;
    expect(result.isError, textOf(result)).toBeFalsy();
    const brand = result.structuredContent?.brand as Record<string, unknown>;
    expect(String(brand.hex).toLowerCase()).toBe("#06c1ae");
    expect(brand.oklch).toBeTypeOf("object");
  });

  it("cus_theme_generate 写入会话并只回摘要（不回整份主题）", async () => {
    const result = (await client.callTool({
      name: "cus_theme_generate",
      arguments: { brand: "#06c1ae", options: { chroma: "balanced", darkMode: true } },
    })) as ToolCallResultLike;
    expect(result.isError, textOf(result)).toBeFalsy();
    const structured = result.structuredContent!;
    expect(typeof structured.themeId).toBe("string");
    expect(structured.generation).toBe(1);
    const summary = structured.summary as Record<string, unknown>;
    // 摘要必须带验证结论与各模式 token 计数，且不包含 token 本体。
    expect(["PASS", "WARN", "FAIL"]).toContain(summary.validationStatus);
    expect(Array.isArray(summary.modes)).toBe(true);
    expect(Object.keys(structured)).toEqual(["themeId", "generation", "summary"]);
  });

  it("cus_theme_get 的 token 投影受 limit 约束并标注截断", async () => {
    const generated = (await client.callTool({
      name: "cus_theme_generate",
      arguments: { brand: "#3366cc" },
    })) as ToolCallResultLike;
    const themeId = generated.structuredContent!.themeId as string;

    const result = (await client.callTool({
      name: "cus_theme_get",
      arguments: { themeId, mode: "light", includeTokens: true, limit: 5 },
    })) as ToolCallResultLike;
    expect(result.isError, textOf(result)).toBeFalsy();
    const tokens = result.structuredContent!.tokens as Record<string, Record<string, unknown>>;
    const primitive = tokens.primitive as { items: unknown[]; total: number; truncated: boolean; nextOffset: number | null };
    expect(primitive.items.length).toBeLessThanOrEqual(5);
    expect(primitive.total).toBeGreaterThan(primitive.items.length);
    expect(primitive.truncated).toBe(true);
    expect(primitive.nextOffset).toBe(primitive.items.length);
  });

  it("未知 themeId 回 isError + CUS.mcp.unknown-theme-id，而不是抛协议错误", async () => {
    const result = (await client.callTool({
      name: "cus_theme_get",
      arguments: { themeId: "thm-does-not-exist" },
    })) as ToolCallResultLike;
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("CUS.mcp.unknown-theme-id");
    expect(result.structuredContent).toBeUndefined();
  });

  it("入参不符合 schema 时由 SDK 在入口拦下（不进入 tool run）", async () => {
    const result = (await client.callTool({
      name: "cus_brand_analyze",
      arguments: { brand: 12_345 },
    })) as ToolCallResultLike;
    // SDK 把校验失败作为带内 tool error 回，而不是 JSON-RPC 协议错误；
    // 文本里不会出 `CUS.` 前缀，可据此证明未进入 `run`。
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("Input validation error");
    expect(textOf(result)).not.toContain("CUS.");
  });
});
