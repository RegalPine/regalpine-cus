// tests/mcp 共享夹具：进程内直调 `defineTool` 声明的 `run`
//
// 与 `define-tool.ts` 的 `registerTool` 保持同样的会话解析语义（`needsTheme` →
// themeId 或 latest），因此这里断言到的就是 stdio 下真正会被执行的那段代码，
// 不存在「测试专用第二套实现」。
import { toToolResult, type ToolOutcome } from "../../apps/mcp/src/adapters/result.ts";
import { ThemeSessionStore } from "../../apps/mcp/src/session/theme-store.ts";
import { resolveThemeArg, toRunOptions } from "../../apps/mcp/src/tools/define-tool.ts";
import { TOOLS, type ToolDef, type ToolRunContext } from "../../apps/mcp/src/tools/index.ts";

export const BRAND = "#06c1ae";

export function toolDef(name: string): ToolDef {
  const def = TOOLS.find((tool) => tool.name === name);
  if (!def) throw new Error(`tool 未注册：${name}`);
  return def;
}

/** 调一次 tool，返回 MCP 层的 CallToolResult（不假设成功与否）。 */
export function invoke(
  store: ThemeSessionStore,
  name: string,
  args: Record<string, unknown> = {},
  opts: { signal?: AbortSignal } = {},
) {
  const def = toolDef(name);
  // `runOptions` 走 `define-tool.ts` 里 stdio 同一个桥接函数，不另写一份。
  const runOptions = toRunOptions(opts.signal);
  let ctx: ToolRunContext = { themes: store, runOptions };
  if (def.needsTheme) {
    // 与 `registerTool` 走同一个解析函数，因此未命中时断到的就是 stdio 下的错误体。
    const picked = resolveThemeArg(store, args);
    if (!picked.ok) return toToolResult({ ok: false, error: picked.error });
    ctx = { themes: store, runOptions, theme: picked.entry };
  }
  const outcome = def.run(ctx, args) as ToolOutcome;
  if (typeof outcome === "object" && "then" in outcome) throw new Error(`${name} 在本用例中不应是异步的`);
  return toToolResult(outcome);
}

/** 成功分支的结构化结果；失败直接把错误体抛出，便于定位。 */
export function callOk(store: ThemeSessionStore, name: string, args: Record<string, unknown> = {}): Record<string, unknown> {
  const result = invoke(store, name, args);
  if (result.isError) throw new Error(`${name} 失败：${JSON.stringify(result.content)}`);
  return result.structuredContent as Record<string, unknown>;
}

/** 失败分支的 `{ code, message }`（从 text 通道反解）。 */
export function callErr(
  store: ThemeSessionStore,
  name: string,
  args: Record<string, unknown> = {},
  opts: { signal?: AbortSignal } = {},
): { code: string; message: string } {
  const result = invoke(store, name, args, opts);
  if (!result.isError) throw new Error(`${name} 本应失败，实际返回：${JSON.stringify(result.structuredContent)}`);
  const text = String((result.content as Array<{ text?: string }>)[0]?.text ?? "");
  const [code, ...rest] = text.split(": ");
  return { code, message: rest.join(": ") };
}

/** 新建会话并生成一个主题，返回 `[store, themeId]`。 */
export function storeWithTheme(options: Record<string, unknown> = {}): [ThemeSessionStore, string] {
  const store = new ThemeSessionStore();
  const generated = callOk(store, "cus_theme_generate", { brand: BRAND, ...options });
  return [store, String(generated.themeId)];
}

export interface PagedView<T = Record<string, unknown>> {
  items: T[];
  total: number;
  truncated: boolean;
  offset: number;
  nextOffset: number | null;
}

export function paged(value: unknown): PagedView {
  return value as PagedView;
}

export function rows(value: unknown): Array<Record<string, unknown>> {
  return (value ?? []) as Array<Record<string, unknown>>;
}
