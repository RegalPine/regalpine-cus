// @cus/mcp-server —— stdio 服务入口（§4 / §5）
//
// 生命周期：进程起来 → 等 stdin 的 initialize → 由 `serveStdio` 从工厂取一个实例并钉死
// 到该连接。会话存储必须是**进程级单例**，否则重连即丢主题。
//
// stdout 洁净（AC-03）：除了 SDK 写出的 JSON-RPC 帧，本进程不得向 stdout 写任何东西。
// 依赖内部（含 SDK 自身、被 bundle 进来的领域包）若调用 console.log 都会直接污染协议流，
// 因此在装载任何业务模块之前先把 stdout 系 console 方法改写到 stderr。
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { log, sdkLogger } from "./logging.ts";
import { ThemeSessionStore } from "./session/theme-store.ts";
import { registerAllTools, TOOLS } from "./tools/index.ts";

/** 服务标识（`initialize` 会回给宿主）。 */
export const SERVER_INFO = { name: "cus-mcp-server", version: "1.0.0" } as const;

/** 把 stdout 系的 console 调用改道 stderr；保留 error/warn 原语义（它们本就写 stderr）。 */
export function guardStdout(): void {
  const reroute = (method: "log" | "info" | "debug" | "trace") => {
    console[method] = (...args: unknown[]) => {
      log.warn(`console.${method} intercepted`, { args: args.map(String) });
    };
  };
  reroute("log");
  reroute("info");
  reroute("debug");
  reroute("trace");
}

/** 进程级会话存储（LRU 8 条 / 累计 50 MB 双约束在 store 内部收敛）。 */
export const sessionStore = new ThemeSessionStore();

/** 构造一个已注册全部 tool 的 MCP server 实例。 */
export function createServer(store: ThemeSessionStore = sessionStore): McpServer {
  const server = new McpServer(SERVER_INFO, {
    capabilities: { tools: {} },
    logger: sdkLogger,
  });
  registerAllTools(server, TOOLS, store);
  return server;
}

/** 启动 stdio 服务。 */
export function start(): void {
  guardStdout();
  const handle = serveStdio(() => createServer(), {
    onerror: (error) => log.error("stdio.error", { message: error.message }),
  });
  const shutdown = () => {
    void handle.close().then(
      () => log.info("stdio.closed"),
      (error: unknown) => log.error("stdio.close-failed", { message: String(error) }),
    );
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
  log.info("server.ready", { tools: TOOLS.length, name: SERVER_INFO.name, version: SERVER_INFO.version });
}
