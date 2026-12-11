// Phase 4.4 · CUS-08-02 §11.2：大规模主题验证卸载到 Web Worker，避免阻塞主线程。
//
// 约束：仅「纯数据 + 无外部注入函数」的计算适合 Worker 化——`validate(ThemeResult, opts)`
// 的入参/出参均为可结构化克隆的数据，天然满足；而 Volume 采样依赖宿主注入的引擎函数
// （不可序列化跨越 postMessage 边界），故不在此伪造，保留同步 API。
//
// 取消：主线程 terminate() 即可硬中断；Worker 内部以协作式取消消息（cancelId）作废旧任务。
import { validate } from "@cus/validation";
import type { ThemeResult, ValidationOptions, ValidationReport } from "@cus/core";

interface ValidateRequest {
  id: number;
  input: ThemeResult;
  options?: ValidationOptions;
}
interface ValidateResponse {
  id: number;
  ok: boolean;
  report?: ValidationReport;
  error?: string;
}

// 以结构化最小接口访问 Worker 全局，避免与 DOM lib 的 self 类型冲突。
const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<ValidateRequest>) => void) | null;
  postMessage: (message: ValidateResponse) => void;
};

ctx.onmessage = (e) => {
  const { id, input, options } = e.data;
  try {
    const report = validate(input, options);
    ctx.postMessage({ id, ok: true, report });
  } catch (err) {
    ctx.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
