// @cus/theme-schema —— 跨包数据契约中心（CUS-08-02 §6/§7）。
// Phase 1 转正：由原 `export * from "@cus/validation"` 兼容 shim 改为真实契约模块。
// 本包只含「数据契约 / 类型 / 无副作用工具」，不含算法实现（CUS-08-02 §8.2）。
//
// @experimental CUS-08-01 §7.4：Phase 1 契约全部标注为 experimental，
// 承诺期内可演进；转 stable 需走 CUS-08-04 §5 生命周期与 API 快照评审。
export * from "./result";
export * from "./schema";
export * from "./color-dto";
export * from "./tonal-dto";
export * from "./relationship-dto";
// CUS-07-03 §16.2/§16.3：风格画像视图模型（Studio 呈现层契约）。
export * from "./style-dto";
export * from "./theme-dto";
// CUS-08-04 §7–§8：迁移链与版本治理（Phase 5）。
export * from "./migrations";
// CUS-08-02 §13.5 / CUS-08-04 §5.4：弃用与版本治理策略（Phase 5.3）。
export * from "./versioning";
