// CUS-00-03 §16 阶段四 / CUS-08-02 §4.2：Application 层的用例编排基础设施。
//
// 职责边界（ADR-246 / §4.2）：本层**零算法**，只做「引擎调用 + 执行契约桥接 + 错误规范化」。
// 可失败的计算跨越包边界时统一返回 `Result<T, CUSError>`（CUS-08-02 §10），不抛裸异常。
// 尊重 Phase 1 执行契约：调用前检查取消信号，取消即返回 `CUS.execution.cancelled`。
//
// @experimental CUS-08-01 §7.4
import type { CusError } from "@cus/core";
import {
  cusErrorCode,
  err,
  ok,
  type CUSError,
  type CusErrorDomain,
  type Result,
} from "@cus/theme-schema";

/** 取消检查器：由 ExecutionContext.cancellationSignal 适配而来（可选）。 */
export interface Cancellation {
  readonly aborted: boolean;
  readonly reason?: unknown;
}

/** 用例运行参数：仅承载执行契约，不含业务选项。 */
export interface UseCaseRunOptions {
  /** 执行上下文的可取消信号（CUS-08-02 §11.3）。 */
  readonly cancellation?: Cancellation;
}

/** 判断未知抛出是否为携带 code 的 CusError。 */
function isCusError(e: unknown): e is CusError {
  return (
    e instanceof Error &&
    "code" in e &&
    typeof (e as { code?: unknown }).code === "string"
  );
}

/** 把底层抛出的 CusError/未知异常规范为跨包 CUSError（保留原码到 details.code）。 */
export function toCusError(e: unknown, domain: CusErrorDomain, path?: string): CUSError {
  if (isCusError(e)) {
    return {
      code: cusErrorCode(domain, String(e.code).toLowerCase()),
      message: e.message,
      severity: "error",
      path,
      retryable: false,
      details: { code: e.code },
    };
  }
  const message = e instanceof Error ? e.message : String(e);
  return {
    code: cusErrorCode(domain, "internal"),
    message,
    severity: "error",
    path,
    retryable: false,
  };
}

/**
 * 守卫式执行：取消检查 → 运行 fn → 异常规范化。
 * fn 抛出的任何异常都不跨越包边界（返回 Result）。
 */
export function runGuarded<T>(
  domain: CusErrorDomain,
  fn: () => T,
  options: UseCaseRunOptions = {},
): Result<T, CUSError> {
  if (options.cancellation?.aborted) {
    return err({
      code: cusErrorCode("execution", "cancelled"),
      message: "执行已取消",
      severity: "warning",
      retryable: true,
    });
  }
  try {
    return ok(fn());
  } catch (e) {
    // 若 fn 执行期间发生取消，优先回报取消而非泛化内部错误。
    if (options.cancellation?.aborted) {
      return err({
        code: cusErrorCode("execution", "cancelled"),
        message: "执行已取消",
        severity: "warning",
        retryable: true,
      });
    }
    return err(toCusError(e, domain));
  }
}
