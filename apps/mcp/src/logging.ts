// @cus/mcp-server —— 日志出口（§10 / AC-03）
//
// stdio 传输下 **stdout 是 JSON-RPC 帧通道**：任何写入 stdout 的日志都会直接破坏协议流。
// 本模块是 server 侧唯一允许的日志出口，一律写 `process.stderr`。
// 同时提供 SDK `logger` 适配：SDK 默认 `logger = console`，而 Node 的
// `console.debug` / `console.log` 走 stdout，必须接管，否则 AC-03 从依赖内部就破了。
//
// 边界（§1.2）：不读 `process.env`、不写文件、不触网。日志级别只能由代码显式设置。

/** 日志级别（升序）。 */
export type LogLevel = "debug" | "info" | "warn" | "error";

const ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

/** 默认 info：tool 调用摘要与告警可见，逐参数细节留在 debug 级。 */
let currentLevel: LogLevel = "info";

/** 设置日志级别（无 env 读取，只能由调用方显式打开）。 */
export function setLogLevel(next: LogLevel): void {
  currentLevel = next;
}

/** 单字段渲染上限，避免把整份主题打进一行日志。 */
const FIELD_MAX_CHARS = 240;

function renderValue(value: unknown): string {
  let text: string;
  if (typeof value === "string") {
    text = value;
  } else if (value instanceof Error) {
    text = `${value.name}: ${value.message}`;
  } else {
    try {
      text = JSON.stringify(value) ?? String(value);
    } catch {
      text = "[unserializable]";
    }
  }
  if (text.length > FIELD_MAX_CHARS) text = `${text.slice(0, FIELD_MAX_CHARS)}…`;
  return text.replace(/[\r\n]+/g, " ");
}

function emit(kind: LogLevel, message: string, fields?: Readonly<Record<string, unknown>>): void {
  if (ORDER[kind] < ORDER[currentLevel]) return;
  let line = `[cus-mcp] ${kind} ${message}`;
  if (fields) {
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      line += ` ${key}=${renderValue(value)}`;
    }
  }
  process.stderr.write(`${line}\n`);
}

/** 结构化 stderr 日志器。 */
export const log = {
  debug: (message: string, fields?: Readonly<Record<string, unknown>>) => emit("debug", message, fields),
  info: (message: string, fields?: Readonly<Record<string, unknown>>) => emit("info", message, fields),
  warn: (message: string, fields?: Readonly<Record<string, unknown>>) => emit("warn", message, fields),
  error: (message: string, fields?: Readonly<Record<string, unknown>>) => emit("error", message, fields),
};

/**
 * SDK `logger` 适配（`SdkLogger = { debug?(...args), warn?(...args) }`）。
 * 变参一律折叠到 stderr，杜绝 SDK 诊断写 stdout。
 */
export const sdkLogger = {
  debug: (...args: unknown[]) => emit("debug", "sdk", { args }),
  info: (...args: unknown[]) => emit("info", "sdk", { args }),
  warn: (...args: unknown[]) => emit("warn", "sdk", { args }),
  error: (...args: unknown[]) => emit("error", "sdk", { args }),
};
