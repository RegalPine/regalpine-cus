// Phase 4.4 · CUS-08-02 §11.2：可复用的「同步/Worker 双层」计算卸载客户端。
//
// 决策：小数据保持同步 API（避免 Worker 启动开销 + 结构化克隆成本 > 计算本身）；
// 仅当规模超过阈值才走 Worker。取消统一通过 AbortSignal：中止时 terminate() Worker
// 并拒绝为 `AbortError`，调用方可安全忽略过期结果。
//
// 该模块仅在浏览器运行（依赖 Worker）；SSR/node 环境自动回退到同步路径。
export interface OffloadRequest {
  id: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}
export interface OffloadResponse<TRes> {
  id: number;
  ok: boolean;
  result?: TRes;
  error?: string;
}

export interface WorkerOffloadOptions<TReq, TRes> {
  /** 构造/复用一个 Worker 实例。 */
  createWorker: () => Worker;
  /** 把业务入参映射为 Worker 消息体（须可结构化克隆）。 */
  toRequest: (req: TReq) => OffloadRequest;
  /** 判断是否值得卸载（返回规模度量）。 */
  sizeOf: (req: TReq) => number;
  /** 超过该规模才走 Worker，否则同步。 */
  minSize: number;
  /** 小数据/无 Worker 时的同步回退实现。 */
  runSync: (req: TReq) => TRes;
  /** 取消信号：中止即 terminate 并 reject（name === "AbortError"）。 */
  signal?: AbortSignal;
}

export interface OffloadOutcome<TRes> {
  mode: "sync" | "worker";
  result: TRes;
}

function isWorkerAvailable(): boolean {
  return typeof Worker !== "undefined";
}

/**
 * 执行一次「按需卸载」的计算：小数据同步、大规模 Worker，全程受 AbortSignal 控制。
 * Worker 路径每次调用创建独立实例并在完成/取消后 terminate，避免跨请求串扰；
 * 若后续需要池化复用，可在此替换为共享 Worker（保持同一 promise 契约）。
 */
export function offloadCompute<TReq, TRes>(
  options: WorkerOffloadOptions<TReq, TRes>,
  req: TReq,
): Promise<OffloadOutcome<TRes>> {
  const { signal } = options;
  if (signal?.aborted) return Promise.reject(abortError());
  const useWorker = isWorkerAvailable() && options.sizeOf(req) > options.minSize;
  if (!useWorker) {
    return Promise.resolve({ mode: "sync", result: options.runSync(req) });
  }

  return new Promise<OffloadOutcome<TRes>>((resolve, reject) => {
    const worker = options.createWorker();
    let settled = false;
    const cleanup = () => {
      if (settled) return;
      settled = true;
      worker.terminate();
      signal?.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      cleanup();
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    worker.onmessage = (e: MessageEvent<OffloadResponse<TRes>>) => {
      const msg = e.data;
      cleanup();
      if (msg.ok) resolve({ mode: "worker", result: msg.result as TRes });
      else reject(new Error(msg.error ?? "Worker 计算失败"));
    };
    worker.onerror = (e) => {
      cleanup();
      reject(new Error(e.message ?? "Worker 运行错误"));
    };
    worker.postMessage(options.toRequest(req));
  });
}

function abortError(): Error {
  const err = new Error("计算已取消");
  err.name = "AbortError";
  return err;
}
