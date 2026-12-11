# @cus/theme-schema

跨包数据契约中心（CUS-08-02 §6/§7）。Phase 1 由兼容 shim 转正为真实契约模块。

## 所有权与边界

- **仅含**：DTO 类型、`Result`/`CUSError` 结果契约、`SchemaMetadata` 版本元数据、无副作用工具函数。
- **不含**：任何算法实现或运行时状态。领域实现由 `@cus/color`、`@cus/palette`、`@cus/theme`、`@cus/validation` 等承担，经适配层（`@cus/core` spec-adapters）与本包 DTO 互转（CUS-08-02 §8.2）。
- **依赖方向**：`theme-schema → core`（仅类型层）。禁止依赖 Engine / Presentation。

## 契约清单

| 模块 | 导出 | 规范 |
|---|---|---|
| result.ts | `Result<T,E>` / `CUSError` / `cusErrorCode` / `ok` / `err` | CUS-08-02 §6.6/§10 |
| schema.ts | `SchemaMetadata` / `StabilityLevel` / `isValidSemver` / `parseSemver` / `isBreakingVersion` | CUS-08-02 §6.7 / CUS-08-04 §6 |
| color-dto.ts | `ColorDTO` / `ColorSpaceId` / `ColorConversionResult` | CUS-08-02 §6.1–§6.3 |
| tonal-dto.ts | `TonalProfileDTO` / `TonalRangeDTO` / `TonalDistributionDTO` / `TonalProportionDTO` | CUS-08-02 §6.4 / CUS-02 |
| relationship-dto.ts | `RelationshipGraphDTO` / `RelationshipNodeDTO` / `RelationshipEdgeDTO` | CUS-08-02 §6.5 / CUS-03 |
| theme-dto.ts | `ThemeDTO` / `ThemeModeDTO` / `SemanticTokenDTO` / `ComponentTokenDTO` | CUS-08-02 §6.6 / CUS-05-01 |

## 稳定等级

当前全部为 `@experimental`（CUS-08-01 §7.4）。转 `stable` 须经 API 快照评审 + `SchemaMetadata.stability` 更新，并遵循 CUS-08-04 生命周期。
