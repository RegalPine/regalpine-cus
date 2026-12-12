// MCP 取消桥接断言（§8 / 计划 Step 5 机制 2 / ADR-003「取消桥接升级为必做」）
//
// 判定依据：`pnpm bench:mcp` 走真实用例路径实测 `cus_gamut_sample(resolution=25)` p95 ≈ 320 ms，
// 已越过计划 Step 1.4 的「单次 > 300 ms → 取消桥接从可选升级为必做」红线，所以取消不是摆设。
//
// 本文件锁两层：
// 1. 行为：`AbortSignal` 经 `toRunOptions` 进入用例后确实产出 `CUS.execution.cancelled`，
//    并且**执行中途**取消也能命中——这证明 `aborted` 是活的 getter、采样循环在反复轮询，
//    而不是入口检查一次的一锤子买卖（快照式实现同样能让「预先取消」的用例通过，却挡不住
//    真正的阻塞场景，那才是 §8 升级桥接的动机）。
// 2. 不变量：27 个 tool 逐个转发 `ctx.runOptions`，且没有任何 tool 绕开桥接自建 `cancellation`。
//    行为断言只覆盖被点到的几个 tool，真正防倒退的是这条机械检查——新增 tool 忘了透传
//    信号时，它会比任何单测先红。
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ThemeSessionStore } from "../../apps/mcp/src/session/theme-store.ts";
import { toRunOptions } from "../../apps/mcp/src/tools/define-tool.ts";
import { TOOL_NAMES } from "../../apps/mcp/src/tools/index.ts";
import { BRAND, callErr, callOk } from "./harness.ts";

const TOOLS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "apps", "mcp", "src", "tools");

/** `cus_<域>_<动作>` → `apps/mcp/src/tools/<域>-<动作>.ts`（27 个 tool 全部遵守该映射）。 */
function toolFile(name: string): string {
  return join(TOOLS_DIR, `${name.replace(/^cus_/, "").replace(/_/g, "-")}.ts`);
}

/**
 * 统计 `aborted` 被读取的次数，并在第 N 次读取时真正 abort。
 *
 * 用 Proxy 包真实 `AbortSignal`（而不是塞一个假的 `{ aborted }` 对象），是为了让断言
 * 覆盖到 `toRunOptions` 里的 `get aborted()` 委托本身。receiver 必须传 `target`，
 * 原生访问器不接受 Proxy 作为 `this`。
 */
function abortAfterReads(reads: number): { signal: AbortSignal; polls: () => number } {
  const controller = new AbortController();
  let count = 0;
  const signal = new Proxy(controller.signal, {
    get(target, prop) {
      if (prop === "aborted") {
        count += 1;
        if (count >= reads) controller.abort("host-cancel");
        return target.aborted;
      }
      return Reflect.get(target, prop, target);
    },
  });
  return { signal, polls: () => count };
}

function abortedSignal(reason: unknown = "host-cancel"): AbortSignal {
  const controller = new AbortController();
  controller.abort(reason);
  return controller.signal;
}

describe("取消桥接 · 行为", () => {
  it("宿主未提供 signal：不注入 cancellation，tool 照常出结果", () => {
    expect(toRunOptions(undefined)).toEqual({});
    expect(toRunOptions(undefined).cancellation).toBeUndefined();
    const store = new ThemeSessionStore();
    const ok = callOk(store, "cus_gamut_sample", { resolution: 8, adaptive: false });
    expect(Number(ok.pointCount)).toBeGreaterThan(0);
  });

  it("调用前已取消 → CUS.execution.cancelled，不进入采样", () => {
    const err = callErr(
      new ThemeSessionStore(),
      "cus_gamut_sample",
      { resolution: 17, adaptive: false },
      { signal: abortedSignal() },
    );
    expect(err.code).toBe("CUS.execution.cancelled");
  });

  it("采样中途取消也能命中（aborted 是活 getter，循环在轮询）", () => {
    const { signal, polls } = abortAfterReads(3);
    const err = callErr(
      new ThemeSessionStore(),
      "cus_gamut_sample",
      { resolution: 17, adaptive: true, refinementLevels: 1 },
      { signal },
    );
    expect(err.code).toBe("CUS.execution.cancelled");
    // 读取次数 > 1 才说明取消位是循环里反复取的；一次性快照会在这里退化为「永不取消」。
    expect(polls()).toBeGreaterThanOrEqual(3);
  });

  it("reason 透传到领域层，宿主的取消原因不丢失", () => {
    const cause = { why: "user closed the tab" };
    expect(toRunOptions(abortedSignal(cause)).cancellation?.reason).toEqual(cause);
  });

  it("写会话的 tool 同样遵守：取消后 cus_theme_generate 不落 store", () => {
    const store = new ThemeSessionStore();
    const err = callErr(store, "cus_theme_generate", { brand: BRAND }, { signal: abortedSignal() });
    expect(err.code).toBe("CUS.execution.cancelled");
    expect(store.size).toBe(0);
  });

  it("高开销项（工件构建 / 预设库检索）也在取消范围内", () => {
    const cube = callErr(
      new ThemeSessionStore(),
      "cus_artifact_build",
      { kind: "cube", space: "srgb", resolution: 17, includeBytes: true },
      { signal: abortedSignal() },
    );
    expect(cube.code).toBe("CUS.execution.cancelled");

    const library = callErr(
      new ThemeSessionStore(),
      "cus_library_search",
      { limit: 5 },
      { signal: abortedSignal() },
    );
    expect(library.code).toBe("CUS.execution.cancelled");
  });
});

describe("取消桥接 · 源码不变量", () => {
  /** 只读会话槽位并做投影、不调用任何用例的 tool——唯一不转发 runOptions 的合法例外。 */
  const NO_USE_CASE_TOOLS = ["cus_theme_get"];

  it("除 cus_theme_get 外，27 个 tool 全部转发 ctx.runOptions", () => {
    expect(TOOL_NAMES).toHaveLength(27);
    for (const name of TOOL_NAMES) {
      // 文件取不到即抛错：等价于「tool 名称 ↔ 文件名映射不得漂移」。
      const code = readFileSync(toolFile(name), "utf8");
      if (NO_USE_CASE_TOOLS.includes(name)) {
        expect(code.includes("ctx.runOptions"), `${name} 不该出现 ctx.runOptions（它不调用用例）`).toBe(false);
        continue;
      }
      expect(code.includes("ctx.runOptions"), `${name} 丢失了 ctx.runOptions，取消桥接会被静默绕过`).toBe(true);
    }
  });

  it("cancellation 只在 define-tool.ts 里构造（桥接单一来源）", () => {
    const offenders = readdirSync(TOOLS_DIR)
      .filter((entry) => entry.endsWith(".ts") && entry !== "define-tool.ts")
      .filter((entry) => readFileSync(join(TOOLS_DIR, entry), "utf8").includes("cancellation"))
      .map((entry) => entry.replace(/\.ts$/, ""));
    expect(offenders).toEqual([]);
  });
});
