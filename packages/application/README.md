# @cus/application

唯一 Application 入口（CUS-00-03 §16 阶段四 / CUS-07-01 §13）。**apps/designer 除 DTO 外只被允许调用此入口**（Phase 4.2）。零算法、仅用例编排。依赖 `core/color/theme/validation/export/theme-schema`。

## 用例（均返回 `Result<T, CUSError>`，不抛裸异常）
- `analyzeBrand` — 品牌输入解析（CUS-04）。
- `previewTheme` — 即时快速路径（无验证，拖拽态）。
- `generateTheme` — 生成 + 验证闭环（停止编辑后的权威结果）。
- `evaluateTheme` — 质量评价（CUS-06）。
- `exportTheme` — 导出（CUS-05/08）。

## 执行契约
`runGuarded` 统一：取消检查（`AbortSignal`→`CUS.execution.cancelled`）+ 异常规范化为 `CUSError`（Phase 4.3 双层策略下沉）。
`isErr/isOk/err/ok/CUSError` 等契约自 `@cus/theme-schema` 透出。
