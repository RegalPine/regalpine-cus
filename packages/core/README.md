# @cus/core

Foundation 层核心（CUS-00-03 §7 运行时中立 / ADR-246）。承载色彩模型基元、执行契约、增量失效与版本化缓存、规格适配层。**禁止依赖 UI/React/DOM**。

## 职责
- 色彩空间与基元：`color.ts`（Color/CUSError）、`rgb/xyz/lab/lch/oklab.ts`。
- 纯数学可视化模型（非渲染）：`explorer/volume/picker/camera.ts`（渲染实现已迁至 `@cus/studio`，见 Phase 4.1）。
- 执行契约（Phase 1，CUS-04-01 §15 / CUS-04-05 §3）：`execution.ts` — `ExecutionBudget / ExecutionContext / DeterminismLevel`。
- 增量失效与缓存键（Phase 3，CUS-04-04 §17.3）：`dependency-graph.ts`（ChangeSet→InvalidationScope）、`cache-key.ts`（含算法/指标版本，禁裸 RGB 键）。
- 规格适配（CUS-08-02 §8.2）：`spec-adapters.ts` 双向 `toSpec*/fromSpec*`。

## 子路径导出
`@cus/core`（barrel）· `@cus/core/execution` · `@cus/core/dependency-graph` · `@cus/core/cache-key` · `@cus/core/spec-adapters`

## 依赖
无 @cus 上游（叶子 Foundation 包）。
