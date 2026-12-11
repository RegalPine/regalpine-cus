# ADR-000 · Phase 0 边界确认与回归护栏基线

- 状态：Accepted（Phase 0 完成）
- 日期：2026-12-11
- 依据：CUS-00-03 §16 阶段一（现有边界确认）、§7.2 禁止依赖矩阵、§15 架构决策审查；CUS-08-03 §21 Phase 1；ADR-246（避免空壳/过度拆分）
- 关联：实现计划 `CUS_规范分阶段实现计划`

## 背景

Phase 0 目标是「零产品代码改动的边界盘点 + 回归护栏先行」，为后续 Phase 1~6 提供可度量的门禁基线。

## 交付

新增回归护栏（均通过，`pnpm test:baseline` 16 passed，`pnpm typecheck` 无错误）：

1. `tests/baseline/api-snapshot.test.ts` — 锁定 7 个纯 TS 包 + `@cus/ui` 顶层导出名集合（CUS-08-04 §3.2 防误删公共 API）。
2. `tests/baseline/dep-boundary.test.ts` — 固化 §7.2 禁止依赖边 + 运行时中立（domain/foundation 不依赖 ui/react）+ §7.3 循环依赖检测。
3. `tests/golden/golden-baseline.test.ts` — 以 reference brand `#2457c5` 产出 Tonal/Relationship/Theme 结构基线快照（带 `datasetVersion`），供 Phase 2/3 正式建模后做等价性对照。
4. 根 `package.json` 新增 `test:baseline` 脚本。

## 现状盘点结论（规范目标 vs 现状）

- **运行时中立违规**：`@cus/core` 导出 `explorer/volume/renderer/picker/camera`（表现层代码），违反 §13/§7.2；应在 Phase 4.1 迁入 `@cus/studio`。经核实这些模块不直接依赖 three/react（依赖注入），故过渡可行。
- **兼容 shim 保留**：`color-engine/palette-engine/semantic-engine/theme-engine` 为 `@cus/<母包>` 再导出、`theme-schema→@cus/validation`、`studio→export {}`。判定为「未来拆分锚点」，按激活阈值渐进启用，不删除。
- **命名冲突**：`packages/color/src/dirty-zone.ts` 是「OKLCH 感知脏色区三态评估」，与规范 §增量「脏区传播」不同义。Phase 3 增量模块统一命名 `ChangeSet/InvalidationScope`，不复用 `dirty-zone`。
- **缺失领域模型**：`TonalStructure / RelationshipGraph / StyleProfile / QualityEvaluationResult` 在 packages 内无实现，Phase 1~2 补齐。

## 发现的问题（需用户/评审决策，非 Phase 0 擅自修复）

1. **回归套件预先为红**：`tests/regression` 单独运行有 8 项失败（如 `reference.test.ts` 对比 `tests/fixtures/theme-2457c5.json`：`tag.background` `#031747`→`#0A1A3C`、`tabs.active` `#6B99F5`→`#6A99F7`）。与 Phase 0 无关（改动前即失败），疑似 `refactor(palette): 调整饱和度曲线` 提交后未再生成 golden fixture。需人工裁决：属预期设计变更（重新生成 fixture）还是数值回归（修代码）。因此 `test:baseline` 暂不含 `tests/regression`。
2. **`tests/` 被 `.gitignore` 忽略**（line 10），含现有全部测试与本次新增护栏。护栏在本地生效；是否纳入版本管理由仓库所有者决定，本次未改 `.gitignore`。

## 后果

- Phase 1 可在 `test:baseline`（新增护栏）绿的基础上启动；但在把 `tests/regression` 纳入统一门禁前，应先解决上述回归漂移。
- Phase 4.1 core 净化、Phase 1 theme-schema 转正、新增 `@cus/application` 均属 CUS-00-03 §15 架构审查范围，需按阶段推进并配 ADR。
