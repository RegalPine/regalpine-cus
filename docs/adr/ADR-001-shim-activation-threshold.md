# ADR-001 · 兼容 shim 的保留与阈值化激活

- 状态：Accepted
- 日期：2026-12-11
- 依据：CUS-00-03 §16（不要求立即重写现有 package）、§6；ADR-246（Package 数量不是目标，避免空壳、避免过度拆分）；CUS-IMPLEMENTATION-02 §1

## 背景

仓库存在 6 个空壳/兼容包：`color-engine→color`、`palette-engine→palette`、`semantic-engine→semantic`、`theme-engine→theme`、`theme-schema→validation`（已 Phase 1 转正）、`studio→export {}`（已 Phase 4.1 转正）。激进删除或按规范 §4.1 一次性拆出 analysis/intelligence/evaluation 独立包，会制造空壳并构成破坏性变更。

## 决策

1. **不删除 shim**，视为「未来拆分锚点」。
2. 仅当同时满足以下**激活阈值**才把某 shim 的 `export * from "@cus/<母包>"` 改指向真实独立模块（作为 MINOR 非破坏变更）：
   - 目标目录 **> ~2000 LOC**；**且**
   - 存在 **≥ 2 个非母包消费者**。
3. 分层优先用**包内目录**表达（`domain/ algorithms/ services/ contracts/`），不为一层建一包（CUS-00-03 §3.1、CUS-08-01 §2.4/§6）。
4. `theme-schema`（Phase 1 契约转正）与 `studio`（Phase 4.1 渲染下沉）已按上述前提转正；其余 `*-engine` 待阈值达成再评估。

## 后果

- 正向：零破坏兼容、避免包爆炸、拆分有客观判据。
- 代价：短期内 shim 仍占位；需持续盘点消费者与 LOC（`dep-boundary.test.ts` 守护方向不违规）。
