# @cus/validation

质量评价与约束层（CUS-06 系列）。Phase 3 目录化：硬约束 / 软偏好 / 指标三分，并沉淀 CVD 模拟。依赖 `core`、`color`、`theme`。

## 模块划分
- `constraints/`：硬约束（可判定 pass/fail，CUS-06-01）。
- `evaluation/`：`QualityEvaluationResult / QualityFinding`（CUS-06-01 §11/§12）；`toQualityFinding` 桥接旧 `ValidationResult`。
- `accessibility/`：对比度矩阵（角色对由 O(n²·space) 优化为上三角 + 增量行更新，Phase 3.3）。
- `cvd-sim`：色觉模拟（自 designer 沉淀，Phase 3）。

## 关键函数
- `validate(input, options): ValidationReport`
- `generateValidatedTheme(source, options): GeneratedTheme`（生成 + 验证闭环）

## 性能
纯数据、无 DOM，可 Worker 化（见 `apps/designer/src/workers/validation.worker.ts`，Phase 4.4）。
