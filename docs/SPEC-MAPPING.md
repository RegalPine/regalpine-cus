# CUS 规范 → 代码映射表（Phase 6.5）

实现计划 `CUS_规范分阶段实现计划` 落地的规范编号与代码位置对照。39 份规范分 9 组（CUS-00~08）。

## 包前缀等价（决策）

本仓库使用 **`@cus/*`** 作为包命名空间前缀，等价于规范中的 `@regalpine/cus-*`（零迁移成本）。声明见 `docs/adr/ADR-002-package-prefix-equivalence.md`。

## 分层（CUS-00-03 §6/§7）

| 层 | 包 | 运行时中立 |
|---|---|---|
| Foundation | `core` · `color` | 是（禁 UI/React/DOM） |
| Domain / Engine | `palette` · `theme` · `semantic` · `validation` · `export` | 是 |
| Contract | `theme-schema` | 是（仅类型/DTO） |
| Application | `application` | 唯一用例入口 |
| Presentation | `ui` · `studio` · `apps/designer` | 否 |

## 规范组 → 代码

| 规范 | 主题 | 主要落点 | Phase |
|---|---|---|---|
| CUS-00 | 基础/术语/架构 | `core`；边界见 `tests/baseline/dep-boundary.test.ts` | 0 |
| CUS-01 | 色彩科学 | `color`（转换/色域/ΔE2000/maxChroma） | 1–3 |
| CUS-02 | 层次结构（Tonal） | `palette/src/tonal/model.ts` · `algorithms/analysis/` | 2/3 |
| CUS-03 | 关系与风格 | `palette/src/relationships/model.ts` · `style/model.ts` | 2 |
| CUS-04 | 智能引擎（生成/优化/确定性） | `palette/src/algorithms/{generation,optimization}/` · `core/src/execution.ts` · `dependency-graph.ts` · `cache-key.ts` | 1/3 |
| CUS-05 | 主题 | `theme/{model,mapping,semantic,modes}.ts` · `semantic/*` | 2 |
| CUS-06 | 质量评价 | `validation/{constraints,evaluation,accessibility}/` · `QualityEvaluationResult/QualityFinding` | 3 |
| CUS-07 | Designer Studio | `apps/designer/*`（经 `@cus/application`）· `studio/viz/` | 4 |
| CUS-08 | 工程治理 | `theme-schema`（契约/迁移/版本）· CI 门禁 · 基准 | 1/5/6 |

## CUS-08 细分

| 规范 | 落点 | 证据 |
|---|---|---|
| CUS-08-01 包治理/自描述 | 各包 `package.json` `exports`/`sideEffects` + `tsconfig.json`（project refs → `dist` + `.d.ts`） | `pnpm build:packages`（`quality.yml` 门禁）· `dep-boundary.test.ts`（构建治理） |
| CUS-08-02 契约/DTO/Result | `theme-schema/src/{result,color-dto,tonal-dto,relationship-dto,theme-dto,schema}.ts` | `tests/execution/*` · `tests/evaluation/*` |
| CUS-08-03 性能/基准 | `tests/bench/*` · `tests/ux/performance.test.ts`（分位数） | `pnpm bench` · `benchmark.yml` |
| CUS-08-04 版本/迁移/生命周期 | `theme-schema/src/{migrations/,versioning.ts}` | `tests/migration/*` · `tests/determinism/repeat.test.ts` |

## 命名消歧（计划关键决策 5）

- **增量失效**：`ChangeSet / InvalidationScope`（`core/src/dependency-graph.ts`）。
- **感知脏色区**：`dirty-zone.ts`（`color`）—— 二者无关，禁止混用词汇。
