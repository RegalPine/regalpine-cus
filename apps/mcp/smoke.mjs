// stdio 冒烟（AC-02 / AC-03 / AC-11 的进程级证据）
//
// 与 `tests/mcp/*.test.ts` 的 in-process 路径互补：这里真的 **起子进程**，
// 跑打包产物 `dist/server.js`，用官方 client 走一遍
// initialize → tools/list → generate → export → artifact build，
// 并把 stdout 逐行按 JSON-RPC 解析——任何非协议行（console.log 污染）都判失败。
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const serverEntry = resolve(here, "dist/server.js");

function fail(message) {
  console.error(`[smoke] FAIL: ${message}`);
  process.exit(1);
}

if (!existsSync(serverEntry)) fail(`缺产物 ${serverEntry}，先跑 pnpm build:mcp`);

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverEntry],
  cwd: here,
  stderr: "pipe",
});
const client = new Client({ name: "cus-smoke", version: "1.0.0" });

// 直接读子进程 stderr，才能证明「日志只走 stderr」（AC-03）。
const stderrChunks = [];
if (transport.stderr && typeof transport.stderr.on === "function") {
  transport.stderr.on("data", (chunk) => stderrChunks.push(String(chunk)));
}

await client.connect(transport);

const tools = await client.listTools();
const names = tools.tools.map((tool) => tool.name);
const unique = new Set(names);
if (unique.size !== names.length) fail(`tools/list 名称重复：${names.join(",")}`);
if (names.length !== 27) fail(`tools/list 应为 27 项，实际 ${names.length}：${names.join(",")}`);
for (const name of names) {
  if (!/^cus_[a-z]+_[a-z_]+$/.test(name)) fail(`tool 名不符合 cus_<域>_<动作>：${name}`);
}

async function call(name, args) {
  const result = await client.callTool({ name, arguments: args });
  if (result.isError) {
    const text = result.content?.[0]?.text ?? JSON.stringify(result);
    fail(`${name} 返回 isError：${text}`);
  }
  return result;
}

const generated = await call("cus_theme_generate", { brand: "#06c1ae" });
const themeId = generated.structuredContent?.themeId;
if (typeof themeId !== "string" || themeId.length === 0) fail("cus_theme_generate 未回 themeId");

const exported = await call("cus_theme_export", { themeId, format: "css" });
if (!exported.structuredContent) fail("cus_theme_export 无 structuredContent");

const artifact = await call("cus_artifact_build", { kind: "cube", space: "srgb", resolution: 5 });
if (!Number.isFinite(artifact.structuredContent?.size) || artifact.structuredContent.size <= 0) {
  fail(`cus_artifact_build 摘要体积异常：${JSON.stringify(artifact.structuredContent?.size)}`);
}
if (artifact.structuredContent?.text !== undefined) fail("默认帧不应带字节");

// 错误路径也必须走 isError 而不是把进程搞崩。
const bad = await client.callTool({ name: "cus_theme_get", arguments: { themeId: "no-such-theme" } });
if (bad.isError !== true) fail("未知 themeId 未映射为 isError");

await client.close();

const logged = stderrChunks.join("");
if (!logged.includes("tools.registered")) fail(`stderr 未见工具注册日志，日志开关可能失效：${logged.slice(0, 200)}`);
if (!logged.includes('"name":"cus_theme_generate"') && !logged.includes("cus_theme_generate")) {
  fail("stderr 未见 tool 调用摘要日志");
}

// 协议帧洁净性：裸进程逐行读 stdout（一次一问一答，避免 stdin 提前关闭丢帧）。
const child = spawn(process.execPath, [serverEntry], { cwd: here, stdio: ["pipe", "pipe", "pipe"] });
const rl = createInterface({ input: child.stdout });
const cleanup = () => {
  if (!child.killed) child.kill();
};
process.on("exit", cleanup);

function nextFrame(timeoutMs = 30000) {
  return new Promise((resolveFrame, rejectFrame) => {
    const timer = setTimeout(() => {
      rl.off("line", onLine);
      rejectFrame(new Error(`等待 JSON-RPC 帧超时（${timeoutMs}ms）`));
    }, timeoutMs);
    const onLine = (line) => {
      const text = String(line).trim();
      if (!text) return;
      clearTimeout(timer);
      rl.off("line", onLine);
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        rejectFrame(new Error(`stdout 出现非 JSON-RPC 行（console 污染）：${text.slice(0, 160)}`));
        return;
      }
      if (parsed.jsonrpc !== "2.0") {
        rejectFrame(new Error(`stdout 行缺 jsonrpc 字段：${text.slice(0, 160)}`));
        return;
      }
      resolveFrame(parsed);
    };
    rl.on("line", onLine);
  });
}

const send = (payload) => child.stdin.write(`${JSON.stringify(payload)}
`);

send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "raw", version: "1" } } });
await nextFrame();
send({ jsonrpc: "2.0", method: "notifications/initialized" });
send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
const listed = await nextFrame();
const rawTools = listed.result?.tools;
if (!Array.isArray(rawTools)) fail(`tools/list 无数组结果：${JSON.stringify(listed).slice(0, 200)}`);
if (rawTools.length !== 27) fail(`裸进程 tools/list 应为 27 项，实际 ${rawTools.length}`);
send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "cus_brand_analyze", arguments: { brand: "#06c1ae" } } });
const called = await nextFrame();
if (called.error) fail(`裸进程 tools/call 报协议错误：${JSON.stringify(called.error)}`);
if (called.result?.isError === true) fail(`裸进程 tools/call 回 isError：${called.result?.content?.[0]?.text}`);
cleanup();
rl.close();

console.error(`[smoke] OK：27 tool 注册、generate→export→artifact 全链路通、裸进程 stdout 全为 JSON-RPC 帧`);
