# @cus/palette

调色板领域与引擎层（CUS-02 层次结构 / CUS-03 关系与风格 / CUS-04 智能引擎）。Phase 2 补领域模型，Phase 3 引擎目录化。依赖 `core`、`color`。

## 领域模型（Phase 2，纯数据 + 不变量，不含算法）
- `tonal/model.ts`：`TonalStructure / TonalRange / TonalDistribution / TonalProportion`（CUS-02-02/03/04）。
- `relationships/model.ts`：`ColorRelationship / RelationshipGraph`（nodes/edges/direction/context，CUS-03-01）。
- `style/model.ts`：`StyleProfile`（CUS-03-04）。

## 引擎目录（Phase 3，仍在包内，未拆包 — ADR-246）
- `algorithms/analysis/`（跨度/分布/比例，CUS-02）
- `algorithms/generation/`（候选生成 + 确定性 seed，CUS-04-03/05）
- `algorithms/optimization/`（多目标感知优化，禁单一评分，CUS-04-04）

## 子路径导出
`@cus/palette` · `@cus/palette/tonal` · `@cus/palette/relationships` · `@cus/palette/style`
