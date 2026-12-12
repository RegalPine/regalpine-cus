# ADR 索引（Architecture Decision Records）

CUS 规范落地的关键架构决策。编号沿用仓库既有约定；规范原文 ADR-246 见 `docs/` writing-block。

| 编号 | 标题 | 状态 | 依据 |
|---|---|---|---|
| ADR-000 | Phase 0 边界确认与回归护栏基线 | Accepted | CUS-00-03 §16 阶段一 / §7.2 |
| ADR-001 | 兼容 shim 的保留与阈值化激活 | Accepted | CUS-00-03 §16 / ADR-246 |
| ADR-002 | 包前缀 `@cus/*` 与 `@regalpine/cus-*` 等价 | Accepted | 计划关键决策 6 |
| ADR-003 | MCP 能力以独立 stdio Server 暴露 `@cus/application` 用例 | Accepted | CUS-08-02 §3.4 / §10 / §16、CUS-00-03 §16 阶段四 |

## 关联
- 规范映射：`docs/SPEC-MAPPING.md`
- 实现计划：`CUS_规范分阶段实现计划`（只读规划产物）
- MCP 架构设计：`docs/mcp/ARCHITECTURE.md`（ADR-003 的完整设计）
