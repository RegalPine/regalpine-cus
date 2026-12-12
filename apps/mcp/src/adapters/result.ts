// @cus/mcp-server —— Result → MCP tool result 的唯一映射出口（§5 / §7）
//
// 规则：
// 1. `isErr` 一律映射为 `{ isError: true }`，**不抛 JSON-RPC 协议错误** —— 工具层失败
//    是可预期结果，宿主需要读到 `code`/`message` 才能自诊。
// 2. 失败时省略 `structuredContent`：工具的 outputSchema 描述的是成功形状，错误体不属于它。
// 3. 成功时必须带 `structuredContent`（声明了 outputSchema 的工具是协议要求）。
// 4. 体积超上限直接拒绝并回 `CUS.mcp.response-too-large`，绝不静默截断成残缺数据。
import { cusErrorCode, type CUSError, type Result } from "@cus/application";
import type { CallToolResult } from "@modelcontextprotocol/server";

/** 单条 tool 响应的字节上限（§9）。 */
export const MAX_RESPONSE_BYTES = 512 * 1024;

/** MCP 层自身错误码（非领域错误）：`CUS.mcp.<detail>`。 */
export function mcpErrorCode(detail: string): string {
  return cusErrorCode("mcp", detail);
}

/** 构造 MCP 层错误对象（未知 themeId、响应超限、内部异常等）。 */
export function mcpError(detail: string, message: string, details?: Record<string, unknown>): CUSError {
  return {
    code: mcpErrorCode(detail),
    message,
    severity: "error",
    retryable: false,
    ...(details ? { details } : {}),
  };
}

/** 把 CUSError 规范为可对外暴露的错误体（用于 text 通道）。 */
export function errorPayload(error: CUSError): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    code: error.code,
    message: error.message,
    severity: error.severity,
  };
  if (error.path !== undefined) payload.path = error.path;
  if (error.retryable !== undefined) payload.retryable = error.retryable;
  if (error.details !== undefined) payload.details = error.details;
  return payload;
}

/** 纯错误响应。 */
export function errorResult(error: CUSError): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: `${error.code}: ${error.message}` }],
  };
}

export interface SuccessInput {
  /** 供人/模型阅读的一行摘要；缺省时退化为 structuredContent 的紧凑 JSON。 */
  summary?: string;
  /** 结构化结果（需匹配工具声明的 outputSchema）。 */
  structured: Record<string, unknown>;
}

/** 成功响应映射（含 512 KB 闸门）。 */
export function successResult(input: SuccessInput): CallToolResult {
  const json = JSON.stringify(input.structured);
  const bytes = Buffer.byteLength(json, "utf8");
  if (bytes > MAX_RESPONSE_BYTES) {
    return errorResult(
      mcpError("response-too-large", `结果体积 ${bytes} B 超过上限 ${MAX_RESPONSE_BYTES} B，请缩小范围（降低 limit / resolution，或省略 includeBytes）`, {
        bytes,
        maxBytes: MAX_RESPONSE_BYTES,
      }),
    );
  }
  return {
    content: [{ type: "text", text: input.summary ?? compactForText(json) }],
    structuredContent: input.structured,
  };
}

/**
 * tool `run` 的统一结局类型：
 * - `Result<Record<string, unknown>, CUSError>`：直接转发领域用例的 Result；
 * - `{ structured, summary? }`：tool 自行投影后的成功结果（无失败分支）。
 */
export type ToolOutcome =
  | Result<Record<string, unknown>, CUSError>
  | { structured: Record<string, unknown>; summary?: string };

/** 把 {@link ToolOutcome} 折叠为 CallToolResult。 */
export function toToolResult(outcome: ToolOutcome): CallToolResult {
  if ("ok" in outcome) {
    return outcome.ok ? successResult({ structured: outcome.value }) : errorResult(outcome.error);
  }
  return successResult(outcome);
}

/** text 通道只做可读摘要，超长 JSON 截断（完整数据在 structuredContent 里）。 */
function compactForText(json: string): string {
  return json.length > 4000 ? `${json.slice(0, 4000)}…` : json;
}
