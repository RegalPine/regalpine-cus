# ADR-002 · 包前缀 `@cus/*` 与规范 `@regalpine/cus-*` 等价

- 状态：Accepted
- 日期：2026-12-11
- 依据：计划关键决策 6

## 背景

规范文档使用 `@regalpine/cus-*` 命名；现有代码 workspace 已使用 `@cus/*`（11 个真实包 + 若干 shim）。

## 决策

保留 `@cus/*` 作为规范 `@regalpine/cus-*` 的等价别名，不执行重命名迁移（零迁移成本）。本 ADR 与 `docs/SPEC-MAPPING.md` 记录等价关系。若未来对外发布需统一命名空间，可在发布阶段经 changeset 一次性改名（属破坏性，须走版本治理 CUS-08-04）。

## 后果

文档/规范中的 `@regalpine/cus-X` 一律对应本仓库 `@cus/X`。
