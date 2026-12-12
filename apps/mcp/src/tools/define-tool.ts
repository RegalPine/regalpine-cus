// @cus/mcp-server —— tool 定义工厂（§7 / §8）
//
// 这是消除「27 份样板」的核心：所有 tool 共用的横切职责只在这里实现一次——
//   1. 入参 schema 交给 SDK 校验（SDK 在派发前按 inputSchema 校验，失败回 -32602）；
//   2. `themeId` 解析与会话取值（未命中 → `CUS.mcp.unknown-theme-id`，不抛异常）；
//   3. `ctx.mcpReq.signal` → `UseCaseRunOptions.cancellation` 的取消桥接；
//   4. `Result<T, CUSError>` → MCP tool result 的唯一映射（含 512 KB 闸门）；
//   5. 最外层 try/catch：任何逃逸异常转 `CUS.mcp.internal`，绝不让 stdio 进程崩掉；
//   6. 每次调用记一行 stderr 摘要（名称、耗时、成功与否）。
//
// 新增 tool 只需 `defineTool({...})` 并追加进 `tools/index.ts` 的 TOOLS 数组。
import type { CUSError, UseCaseRunOptions } from "@cus/application";
import type { CallToolResult, McpServer, ServerContext } from "@modelcontextprotocol/server";
import { z } from "zod";
import { errorResult, mcpError, toToolResult, type ToolOutcome } from "../adapters/result.ts";
import { log } from "../logging.ts";
import type { ThemeEntry, ThemeSessionStore } from "../session/theme-store.ts";

/** 会话主题槽位引用：`themeId` 省略时由 store 取最近一次生成的主题。 */
export const themeIdField = z
  .string()
  .min(1)
  .max(64)
  .optional()
  .describe("会话内主题 id；省略则使用最近一次生成的主题");

/** tool 运行时上下文（每次 tools/call 构造一份）。 */
export interface ToolRunContext {
  /** 主题会话存储。 */
  readonly themes: ThemeSessionStore;
  /** 已解析的主题条目；仅当 tool 声明 `needsTheme: true` 时存在。 */
  readonly theme?: ThemeEntry;
  /** 宿主取消信号（SDK 提供 `ctx.mcpReq.signal`）。 */
  readonly signal?: AbortSignal;
  /** 透传给领域用例的执行契约参数。 */
  readonly runOptions: UseCaseRunOptions;
}

/** 单个 tool 的声明。 */
export interface ToolDef {
  /** `cus_<域>_<动作>`，全集见 ARCHITECTURE.md §6.4。 */
  readonly name: string;
  /** 宿主 UI 展示的短标题。 */
  readonly title: string;
  /** 面向模型的说明：写清「做什么 + 关键约束」，不写实现细节。 */
  readonly description: string;
  /** 入参 schema（`z.object(...)`）。 */
  readonly input: z.ZodType;
  /** 结构化输出 schema；省略表示只回 text。 */
  readonly output?: z.ZodType;
  /** 是否需要会话主题（true 时工厂负责解析 `args.themeId`）。 */
  readonly needsTheme?: boolean;
  /** 是否为只读工具（不产生副作用）。 */
  readonly readOnly?: boolean;
  /** 执行体：返回领域 Result 或已投影的成功结果。 */
  readonly run: (ctx: ToolRunContext, args: Record<string, unknown>) => ToolOutcome | Promise<ToolOutcome>;
}

/**
 * 声明一个 tool。
 *
 * 存在的意义不是包装逻辑，而是让「TOOLS 数组」成为可静态断言的注册清单
 * （`tests/mcp/coverage.test.ts` 据此核对 §6.4 的 27 项覆盖矩阵）。
 */
export function defineTool(def: ToolDef): ToolDef {
  return def;
}

/**
 * 把 AbortSignal 适配为领域层的 `Cancellation`（结构化接口，无需轮询包装）。
 *
 * 导出理由同 `resolveThemeArg`：`tests/mcp/cancellation.test.ts` 要走**同一条桥接路径**，
 * 而不是在测试里另写一份 `{ cancellation: { aborted: signal.aborted } }`——后者快照了
 * 一次性布尔值，恰好会漏掉本桥接最关键的特性（`aborted` 必须是活的 getter，采样循环
 * 执行中途的取消才看得见）。
 */
export function toRunOptions(signal: AbortSignal | undefined): UseCaseRunOptions {
  if (!signal) return {};
  return {
    cancellation: {
      get aborted() {
        return signal.aborted;
      },
      get reason() {
        return signal.reason;
      },
    },
  };
}

/** 从 SDK 上下文取取消信号（不同 era / 传输下 `mcpReq` 字段可用性一致）。 */
function readSignal(sctx: ServerContext | undefined): AbortSignal | undefined {
  return sctx?.mcpReq?.signal ?? undefined;
}

/**
 * 解析 `needsTheme` 的槽位（`registerTool` 与 `tests/mcp` 夹具共用同一条路径，
 * 避免「测试专用第二套实现」）。未命中返回 `CUS.mcp.unknown-theme-id`，不抛异常。
 */
export function resolveThemeArg(
  store: ThemeSessionStore,
  args: Record<string, unknown>,
): { ok: true; entry: ThemeEntry } | { ok: false; error: CUSError } {
  const id = typeof args.themeId === "string" && args.themeId.length > 0 ? args.themeId : undefined;
  const entry = id ? store.get(id) : store.latest();
  if (entry) return { ok: true, entry };
  return {
    ok: false,
    error: mcpError(
      "unknown-theme-id",
      `会话内没有可用的主题${id ? `（themeId="${id}" 未命中）` : ""}；请先调用 cus_theme_generate`,
      { known: store.list().map((item) => item.id) },
    ),
  };
}

/** 注册单个 tool。 */
export function registerTool(server: McpServer, def: ToolDef, store: ThemeSessionStore): void {
  const handler = async (rawArgs: unknown, sctx: ServerContext): Promise<CallToolResult> => {
    const started = performance.now();
    const signal = readSignal(sctx);
    try {
      const args = (rawArgs ?? {}) as Record<string, unknown>;
      let theme: ThemeEntry | undefined;
      if (def.needsTheme) {
        const picked = resolveThemeArg(store, args);
        if (!picked.ok) {
          log.warn("theme.unresolved", { name: def.name, known: store.size });
          return errorResult(picked.error);
        }
        theme = picked.entry;
      }
      const ctx: ToolRunContext = {
        themes: store,
        runOptions: toRunOptions(signal),
        ...(signal ? { signal } : {}),
        ...(theme ? { theme } : {}),
      };
      const result = toToolResult(await def.run(ctx, args));
      log.info("tool", {
        name: def.name,
        ms: Math.round(performance.now() - started),
        themeId: theme?.id,
        isError: result.isError === true,
      });
      return result;
    } catch (error) {
      // 逃逸异常：协议层不允许把栈信息抛给宿主，统一降级为 MCP 层内部错误。
      const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      log.error("tool.threw", { name: def.name, ms: Math.round(performance.now() - started), error: detail });
      const wrapped: CUSError = mcpError("internal", `tool ${def.name} 内部异常`, { cause: detail });
      return errorResult(wrapped);
    }
  };

  // SDK 的重载把 cb 绑到了 schema 泛型上；本工厂的 run 走运行时 `Record<string, unknown>`，
  // 类型由 zod schema 在边界处保证，因此此处只做一次受控放宽。
  server.registerTool(
    def.name,
    {
      title: def.title,
      description: def.description,
      inputSchema: def.input,
      ...(def.output ? { outputSchema: def.output } : {}),
    },
    handler as never,
  );
}

/** 遍历注册全部 tool。 */
export function registerAllTools(server: McpServer, tools: readonly ToolDef[], store: ThemeSessionStore): void {
  const seen = new Set<string>();
  for (const def of tools) {
    if (seen.has(def.name)) throw new Error(`重复注册的 tool: ${def.name}`);
    seen.add(def.name);
    registerTool(server, def, store);
  }
  log.info("tools.registered", { count: tools.length });
}

// ---------------------------------------------------------------------------
// 共享 schema 片段：分页三元组在所有投影类 tool 里形状一致，只在此定义一次。
// ---------------------------------------------------------------------------

/** 返回条数入参。 */
export const limitField = z
  .number()
  .int()
  .min(1)
  .max(200)
  .optional()
  .describe("返回条数（默认 50，上限 200）");

/** 起始下标入参。 */
export const offsetField = z.number().int().min(0).optional().describe("起始下标（配合 total/truncated 续读）");

/** 与 `adapters/projections.ts` 的 `Paged<T>` 对应的输出 schema。 */
export function pagedSchema<T extends z.ZodType>(item: T): z.ZodType {
  return z.object({
    items: z.array(item),
    total: z.number().int(),
    truncated: z.boolean(),
    offset: z.number().int(),
    nextOffset: z.number().int().nullable(),
  });
}

/** 任意结构化子树的宽松 schema（领域对象字段多且会演进，不逐字段锁死）。 */
export const recordSchema = z.record(z.string(), z.unknown());

/**
 * 可选主题入参的统一解析（Phase 3C 的 `themeId 或 colors` 形态）。
 *
 * 与 `needsTheme` 的区别：这里允许调用方绕过主题直接交颜色集合，
 * 因此只在确实需要主题且未命中时才回错误。未命中语义与工厂一致。
 */
export function resolveThemeEntry(
  ctx: ToolRunContext,
  args: Record<string, unknown>,
): { ok: true; entry: ThemeEntry } | { ok: false; error: CUSError } {
  const id = typeof args.themeId === "string" && args.themeId.length > 0 ? args.themeId : undefined;
  if (id) return pickTheme(ctx, id, "themeId");
  const latest = ctx.themes.latest();
  if (latest) return { ok: true, entry: latest };
  return {
    ok: false,
    error: mcpError("unknown-theme-id", "会话内没有可用的主题；请先调用 cus_theme_generate，或直接提交 colors", {
      known: ctx.themes.list().map((entry) => entry.id),
    }),
  };
}

/**
 * 按显式 id 取会话主题（比较类 tool 需要两个槽位，`needsTheme` 的单槽位解析不够用）。
 * 未命中返回与工厂一致的 `CUS.mcp.unknown-theme-id`，不抛异常。
 */
export function pickTheme(
  ctx: ToolRunContext,
  id: string,
  label: string,
): { ok: true; entry: ThemeEntry } | { ok: false; error: CUSError } {
  const entry = ctx.themes.get(id);
  if (entry) return { ok: true, entry };
  return {
    ok: false,
    error: mcpError("unknown-theme-id", `${label}="${id}" 不在会话主题中`, {
      label,
      known: ctx.themes.list().map((item) => item.id),
    }),
  };
}
