// @cus/mcp-server 打包脚本（§5 / D4）
//
// 为什么必须打包：packages/*/package.json 的 exports 直接指向 **TS 源码**
// （`"." : "./src/index.ts"`），仓库没有为包产出 JS dist，故 `node` 无法直接
// 运行 `src/main.ts`。esbuild 把 @cus/* 全部 bundle 进产物，只把运行时依赖
// （MCP SDK、zod）留作 external，由 node 从 apps/mcp/node_modules 解析。
//
// metafile 用于把 bundle 体积固化成回归基线（§13.5：主 bundle 增量 < 5 KB 的判定依据）。
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outfile = resolve(here, "dist/server.js");

const result = await build({
  entryPoints: [resolve(here, "src/main.ts")],
  outfile,
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node22",
  // SDK 与 zod 交给 node 解析：SDK 内含 node:stream 等原生依赖与子路径导出，
  // 打进来只会让体积膨胀且可能破坏其条件导出。
  external: ["@modelcontextprotocol/*", "zod", "node:*"],
  logLevel: "info",
  metafile: true,
  sourcemap: "linked",
});

const outputs = Object.entries(result.metafile.outputs);
const totalBytes = outputs.reduce((sum, [, out]) => sum + out.bytes, 0);
// 按源文件聚合体积（跨产物求和），取 Top 20 作为体积归因。
const perInput = new Map();
for (const [, out] of outputs) {
  for (const [input, meta] of Object.entries(out.inputs)) {
    perInput.set(input, (perInput.get(input) ?? 0) + meta.bytes);
  }
}
const topInputs = [...perInput.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 20)
  .map(([input, bytes]) => ({ input: input.replace(/\\/g, "/"), bytes }));

const report = {
  generatedFrom: "apps/mcp/build.mjs",
  bundleBytes: Object.fromEntries(outputs.map(([file, out]) => [file.split("/").pop(), out.bytes])),
  totalBytes,
  topInputs,
};

writeFileSync(resolve(here, "dist/meta.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.error(`[cus-mcp] bundle total=${totalBytes}B → ${outfile}`);
