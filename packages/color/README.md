# @cus/color

色彩科学层（CUS-01 系列）：转换、色域、色差、感知均匀性与派生算法。仅依赖 `@cus/core`。

## 关键导出
- 转换：`oklchToRgb` / `convert`（`converter.ts` · `converter-facade.ts` · `conversion.ts` 于 Phase 3 归一入口）。
- 色差：`deltaE2000`（CIEDE2000，参考集 `tests/fixtures/colors/ciede2000.json`）。
- 色域：`gamut.ts` / `gamut/index.ts`；`maxChroma` 二分求最大彩度。
- 感知脏色区：`dirty-zone.ts` — 注意这是**感知脏色区评估**，与增量失效 `ChangeSet/InvalidationScope`（core）无关（命名消歧，见计划关键决策 5）。

## 稳定等级
公开 API 由 `tests/baseline/api-snapshot.test.ts` 锁定。
