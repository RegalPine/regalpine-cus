// CUS-08-02 §11 / CUS-04-01 §15.2–§15.3 / CUS-04-05 §3.2
// 执行契约（Foundation 层）：预算 / 取消 / 进度 / 确定性等级。
// 纯类型 + 无副作用工厂，不依赖 UI/DOM/React（CUS-00-03 §13 运行时中立）。
//
// @experimental CUS-08-01 §7.4：承诺期内可自由演进，消费者须容忍非稳定契约。

/** 确定性等级（CUS-04-05 §3.1）。 */
export type DeterminismLevel =
  /** 逐位一致，可跨实现/平台完全复现。 */
  | "exact"
  /** 数值容差内一致（浮点末位差异允许）。 */
  | "numerical"
  /** 语义等价一致（具体数值不保证，结论/排序稳定）。 */
  | "semantic"
  /** 尽力而为，不保证可复现（如带外部噪声的搜索）。 */
  | "best-effort";

/**
 * 执行预算（CUS-04-01 §15.2）：任一维度耗尽即视为预算超限，
 * 引擎应返回 `budget-exceeded` 而非无界运行。缺省字段表示该维度不设限。
 */
export interface ExecutionBudget {
  /** 最长墙钟时间（ms）。 */
  maxWallClockMs?: number;
  /** 最大内存占用（字节）。 */
  maxMemoryBytes?: number;
  /** 最大候选数量。 */
  maxCandidates?: number;
  /** 最大迭代次数。 */
  maxIterations?: number;
  /** 最大并发任务数。 */
  maxConcurrency?: number;
}

/** 优化预算（CUS-04-04 §17.1）：面向迭代式优化的专项约束。 */
export interface OptimizationBudget extends ExecutionBudget {
  /** 单目标改善停滞阈值（连续 N 次无改善即停）。 */
  stagnationLimit?: number;
  /** 可接受的目标残差容差。 */
  tolerance?: number;
}

/** 生成预算（CUS-04-03）：候选生成阶段专项约束。 */
export interface GenerationBudget extends ExecutionBudget {
  /** 每角色/每类别最大候选数。 */
  maxCandidatesPerRole?: number;
}

/** 执行进度（CUS-08-02 §11.4）。 */
export interface ExecutionProgress {
  /** 0~1 完成度；无法估算时为 null。 */
  ratio: number | null;
  /** 已完成阶段名（可选）。 */
  phase?: string;
  /** 已处理项数。 */
  completed?: number;
  /** 计划项数。 */
  total?: number | null;
}

/** 任务状态（CUS-08-02 §11.5）。 */
export type ExecutionStatus = "pending" | "running" | "completed" | "cancelled" | "failed";

/**
 * 执行上下文（CUS-08-02 §11.3）：贯穿一次引擎调用的取消/截止/预算/确定性载体。
 * 引擎必须尊重 `cancellationSignal` 与 `deadline`。
 */
export interface ExecutionContext {
  readonly runId: string;
  readonly cancellationSignal: AbortSignal;
  /** 绝对截止时刻（epoch ms）；null 表示不设硬截止（改由预算控制）。 */
  readonly deadline: number | null;
  readonly budget?: ExecutionBudget;
  readonly determinism: DeterminismLevel;
  /** 随机种子（确定性所需；与 determinism 等级配合）。 */
  readonly seed?: number;
  readonly algorithmVersion?: string;
  readonly now?: () => number;
}

/** 确定性执行上下文（CUS-04-05 §3.2）：强制 seed + exact/numerical 等级。 */
export interface DeterministicExecutionContext extends ExecutionContext {
  readonly seed: number;
  readonly determinism: "exact" | "numerical";
}

/** 预算耗尽原因。 */
export type BudgetExceededReason =
  | "wall-clock"
  | "memory"
  | "candidates"
  | "iterations"
  | "concurrency"
  | "deadline";

/** 预算检查结果；`exceeded` 为真时应中止并回报原因。 */
export interface BudgetCheck {
  exceeded: boolean;
  reason?: BudgetExceededReason;
}

/**
 * 无副作用的预算/截止检查工具，供引擎在循环边界调用。
 * 不改变任何输入对象（CUS-00-03 §5.1）。
 */
export function checkExecutionBudget(
  ctx: Pick<ExecutionContext, "deadline" | "budget">,
  used: {
    wallClockMs?: number;
    memoryBytes?: number;
    candidates?: number;
    iterations?: number;
    concurrency?: number;
  },
  now: number,
): BudgetCheck {
  if (ctx.deadline != null && now >= ctx.deadline) return { exceeded: true, reason: "deadline" };
  const b = ctx.budget;
  if (!b) return { exceeded: false };
  if (b.maxWallClockMs != null && used.wallClockMs != null && used.wallClockMs >= b.maxWallClockMs)
    return { exceeded: true, reason: "wall-clock" };
  if (b.maxMemoryBytes != null && used.memoryBytes != null && used.memoryBytes >= b.maxMemoryBytes)
    return { exceeded: true, reason: "memory" };
  if (b.maxCandidates != null && used.candidates != null && used.candidates >= b.maxCandidates)
    return { exceeded: true, reason: "candidates" };
  if (b.maxIterations != null && used.iterations != null && used.iterations >= b.maxIterations)
    return { exceeded: true, reason: "iterations" };
  if (b.maxConcurrency != null && used.concurrency != null && used.concurrency >= b.maxConcurrency)
    return { exceeded: true, reason: "concurrency" };
  return { exceeded: false };
}

/**
 * 构造一个受控执行上下文：合并外部 AbortSignal 与 deadline，生成联动取消信号。
 * 返回的 ctx 的 cancellationSignal 在「外部取消」或「deadline 到期」时均 abort。
 */
export function createExecutionContext(options: {
  runId?: string;
  signal?: AbortSignal;
  deadlineMs?: number;
  budget?: ExecutionBudget;
  determinism?: DeterminismLevel;
  seed?: number;
  algorithmVersion?: string;
  now?: () => number;
}): { ctx: ExecutionContext; dispose: () => void } {
  const now = options.now ?? (() => Date.now());
  const controller = new AbortController();
  const external = options.signal;
  const onExternalAbort = () => controller.abort();
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener("abort", onExternalAbort, { once: true });
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (options.deadlineMs != null) {
    const remaining = options.deadlineMs - now();
    timer = setTimeout(() => controller.abort(), Math.max(0, remaining));
  }
  const dispose = () => {
    if (timer) clearTimeout(timer);
    if (external) external.removeEventListener("abort", onExternalAbort);
  };
  const ctx: ExecutionContext = {
    runId: options.runId ?? `run-${now()}`,
    cancellationSignal: controller.signal,
    deadline: options.deadlineMs ?? null,
    budget: options.budget,
    determinism: options.determinism ?? "numerical",
    seed: options.seed,
    algorithmVersion: options.algorithmVersion,
    now,
  };
  return { ctx, dispose };
}
