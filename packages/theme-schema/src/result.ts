// CUS-08-02 §6.6 / §10：统一结果与错误契约。
// @experimental CUS-08-01 §7.4
//
// 约定：可失败的计算返回 Result<T, CUSError>，不抛裸异常跨越包边界。
// 错误码使用 `CUS.<域>.<细节>` 命名空间（CUS-08-02 §10.2）。

/** 错误命名空间段（对应领域）。 */
export type CusErrorDomain =
  | "color"
  | "gamut"
  | "tonal"
  | "relationship"
  | "style"
  | "theme"
  | "semantic"
  | "validation"
  | "execution"
  | "export"
  | "schema"
  /** MCP 适配层自有错误（未知 themeId、响应超限、内部异常），不冒充任何领域域。 */
  | "mcp";

/** 严重级别。 */
export type CusSeverity = "info" | "warning" | "error" | "fatal";

/** CUS 结构化错误（CUS-08-02 §10.1）。 */
export interface CUSError {
  /** 形如 `CUS.execution.budget-exceeded`。 */
  code: string;
  /** 人类可读摘要（不作为程序判断依据）。 */
  message: string;
  severity: CusSeverity;
  /** 出错字段/路径提示。 */
  path?: string;
  /** 可重试提示。 */
  retryable?: boolean;
  /** 附加结构化上下文。 */
  details?: Record<string, unknown>;
  /** 关联的因果错误链（可选）。 */
  cause?: CUSError;
}

/** 由域 + 细节码构造标准错误码字符串。 */
export function cusErrorCode(domain: CusErrorDomain, detail: string): string {
  return `CUS.${domain}.${detail}`;
}

/** 成功/失败可判别联合。 */
export type Result<T, E = CUSError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E = CUSError>(error: E): Result<never, E> {
  return { ok: false, error };
}

export function isOk<T, E>(r: Result<T, E>): r is { ok: true; value: T } {
  return r.ok;
}

export function isErr<T, E>(r: Result<T, E>): r is { ok: false; error: E } {
  return !r.ok;
}
