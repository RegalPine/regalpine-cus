// 依赖边界断言（Step 6）。
//
// 作用：把「apps/* 只经 @cus/application 触达引擎层」这条架构约束从口头承诺变成
// CI 可阻断的机械检查。分三档：
// 1) `apps/mcp/src` —— 硬闸门：白名单之外不得出现任何包名 import（含引擎包与第三方）。
// 2) `apps/mcp/bench` —— 硬闸门：同样禁止引擎包，但允许 node 内置（基准脚本非交付物）。
// 3) `apps/designer/src` —— 棘轮闸门：既有 92 处直连 import 是历史债（ADR-003 D-8 已
//    把规范化列为独立 refactor，不阻塞 MCP 交付），此处只保证**不再增长**。
//    白名单目录 `src/lib/` 是下沉后保留的 re-export shim（D-2），其唯一职责就是转发包，
//    因此不计入违规。
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** 引擎包（apps 侧不得直连）。 */
const ENGINE_PACKAGES = [
  "color",
  "core",
  "export",
  "palette",
  "semantic",
  "theme-schema",
  "validation",
] as const;

const ENGINE_SPECIFIER = new RegExp(
  `from\\s+["']@cus/(${ENGINE_PACKAGES.join("|")})(?:/[^"']*)?["']`,
);

/** 抽取一个源文件里所有 `from "..."` / `import "..."` 的模块说明符。 */
function specifiersOf(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(/(?:from|import)\s+["']([^"']+)["']/g)) out.push(m[1]);
  for (const m of source.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g)) out.push(m[1]);
  return out;
}

function tsFiles(dir: string): string[] {
  const abs = join(ROOT, dir);
  const out: string[] = [];
  for (const name of readdirSync(abs)) {
    const full = join(abs, name);
    if (statSync(full).isDirectory()) out.push(...tsFiles(relative(ROOT, full).replace(/\\/g, "/")));
    else if (/\.m?tsx?$/.test(name)) out.push(full);
  }
  return out;
}

describe("apps/mcp 依赖边界（唯一入口 @cus/application）", () => {
  /** src 侧允许的说明符前缀：应用层入口、SDK、zod、相对路径。 */
  const MCP_ALLOWLIST = /^(@cus\/application|@modelcontextprotocol\/|zod$|\.{1,2}\/)/;

  const files = tsFiles("apps/mcp/src");

  it("src 覆盖到全部 tool 源文件（防止扫描目录漂移）", () => {
    expect(files.length).toBeGreaterThanOrEqual(40);
  });

  it("src 只 import @cus/application / SDK / zod / 相对路径", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const rel = relative(ROOT, file).replace(/\\/g, "/");
      for (const spec of specifiersOf(readFileSync(file, "utf8"))) {
        if (!MCP_ALLOWLIST.test(spec)) offenders.push(`${rel}: ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("src 不出现引擎包（含子路径）", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const rel = relative(ROOT, file).replace(/\\/g, "/");
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (ENGINE_SPECIFIER.test(line)) offenders.push(`${rel}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(offenders).toEqual([]);
  });

  it("bench 脚本同样不得绕过应用层入口", () => {
    const offenders: string[] = [];
    for (const file of tsFiles("apps/mcp/bench")) {
      const rel = relative(ROOT, file).replace(/\\/g, "/");
      for (const spec of specifiersOf(readFileSync(file, "utf8"))) {
        if (spec.startsWith("@cus/") && spec !== "@cus/application") offenders.push(`${rel}: ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("apps/designer 直连引擎包棘轮（ADR-003 D-8：规范化为独立 refactor）", () => {
  /**
   * 基线值来自 Step 6 落地时的实测统计（`src/lib/` shim 除外）。
   * 新增违规应为 0：页面新需求一律走 `@cus/application` 用例，缺用例就先补用例。
   * 完成规范化后把本值改为 0，而不是删除本断言。
   */
  const BASELINE = 92;

  const offenders: string[] = [];
  for (const file of tsFiles("apps/designer/src")) {
    const rel = relative(ROOT, file).replace(/\\/g, "/");
    if (rel.includes("/src/lib/")) continue; // 下沉过渡期的 re-export shim
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (ENGINE_SPECIFIER.test(line)) offenders.push(`${rel}:${i + 1}`);
      });
  }

  it(`直连引擎包的 import 行数不超过基线 ${BASELINE}`, () => {
    expect(offenders.length).toBeLessThanOrEqual(BASELINE);
  });

  it("基线仍被实际统计覆盖（防止把数字调低来蒙过断言）", () => {
    expect(offenders.length).toBeGreaterThan(0);
  });
});

/** 去掉块注释与行注释，只留下真正的代码。 */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

describe("下沉后的 shim 与入口卫生（AC-12 无双副本 / Step 3 数据隔离）", () => {
  /** Phase 3A 保留的 app 层文件：必须是纯转发，不得留第二份实现。 */
  const SHIMS = [
    "apps/designer/src/lib/gamut-utils.ts",
    "apps/designer/src/lib/color-artifacts.ts",
    "apps/designer/src/lib/cvd-sim.ts",
    "apps/designer/src/data/ase-preset-colors.ts",
    "apps/designer/src/data/monorepo-packages.ts",
  ];

  for (const rel of SHIMS) {
    it(`${rel} 只剩 re-export`, () => {
      const code = stripComments(readFileSync(join(ROOT, rel), "utf8")).trim();
      // 整份文件就是一条 `export {…} from "@cus/…"` / `export * from "@cus/…"`。
      expect(code.length, `${rel} 不得只剩注释`).toBeGreaterThan(0);
      expect(code).toMatch(/^(export\s*(\*|\{)[\s\S]*?from\s*["']@cus\/[a-z-]+(?:\/[a-z-]+)?["'];?\s*)+$/);
      expect(code).not.toMatch(/\bfunction\b|=>|\bclass\b|\bnew \w/);
      // 转发体积：注释之外不应超过 30 行代码。
      expect(code.split("\n").filter((line) => line.trim()).length).toBeLessThanOrEqual(30);
    });
  }

  it("传统色数据不进 @cus/palette 主 barrel（否则不需要色库的调用方也要吞 100 KB+）", () => {
    const barrel = readFileSync(join(ROOT, "packages/palette/src/index.ts"), "utf8");
    expect(barrel).not.toMatch(/presets\/traditional|@cus\/palette\/presets/);
    // 数据只从子入口暴露，app 层 shim 也走子入口。
    const shim = readFileSync(join(ROOT, "apps/designer/src/data/ase-preset-colors.ts"), "utf8");
    expect(shim).toMatch(/from\s+["']@cus\/palette\/presets["']/);
  });
});
