import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

// Phase 6.2：@cus/* 别名由 packages/ 自动派生，避免新增包时手工漏配导致解析失败。
// 每个包入口优先 src/index.tsx，回退 src/index.ts。
const cusAlias = (): Record<string, string> => {
  const packagesRoot = new URL("./packages/", import.meta.url);
  const alias: Record<string, string> = {};
  for (const dir of readdirSync(fileURLToPath(packagesRoot))) {
    const pkgJsonPath = new URL(`./${dir}/package.json`, packagesRoot);
    if (!existsSync(fileURLToPath(pkgJsonPath))) continue;
    let name: string;
    try {
      name = JSON.parse(readFileSync(fileURLToPath(pkgJsonPath), "utf8")).name;
    } catch {
      continue;
    }
    if (typeof name !== "string" || !name.startsWith("@cus/")) continue;
    const tsx = new URL(`./${dir}/src/index.tsx`, packagesRoot);
    const ts = new URL(`./${dir}/src/index.ts`, packagesRoot);
    const entry = existsSync(fileURLToPath(tsx)) ? tsx : ts;
    if (existsSync(fileURLToPath(entry))) alias[name] = fileURLToPath(entry);
  }
  return alias;
};

export default defineConfig({
  base: "/cus/",
  root: "apps/designer",
  // 版本号来自仓库根 package.json，供 StatusBar 等 UI 展示（避免硬编码）。
  define: {
    __APP_VERSION__: JSON.stringify(
      (JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version?: string }).version ?? "0.0.0",
    ),
  },
  // @ts-ignore — @tailwindcss/vite ships its own Vite plugin types that conflict with vite@7
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: cusAlias(),
  },
  build: { outDir: "../../dist", emptyOutDir: true },
  server: { port: 5173, strictPort: true },
  test: {
    root: ".",
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
