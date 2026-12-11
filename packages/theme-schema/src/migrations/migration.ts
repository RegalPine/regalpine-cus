// CUS-08-04 §7.2–§8.5：数据迁移契约（Registry / Chain / Dry Run / Lossy / Report / Rollback）。
// 迁移独立于领域算法与 UI（§7.1）；本模块只处理「数据形状的版本转换」，无副作用。
//
// @experimental CUS-08-01 §7.4

/** 迁移执行上下文（§7.2）。 */
export interface MigrationContext {
  sourceSchemaVersion: string;
  targetSchemaVersion: string;
  artifactId?: string;
  /** 试运行：不得修改原始数据（§7.7 / §8.1）。 */
  dryRun?: boolean;
  metadata?: Record<string, unknown>;
}

/** 单步迁移结果（§7.2）。 */
export interface MigrationResult<T> {
  success: boolean;
  data?: T;
  errors: string[];
  warnings: string[];
  sourceVersion: string;
  targetVersion: string;
  /** 该步是否为有损迁移（§8.3）；有损必须显式标记，不得静默丢弃。 */
  lossy?: boolean;
  /** Dry Run 预计变更项（§7.7：预计修改对象 / 变更字段 / 潜在损失 / 不兼容项）。 */
  projectedChanges?: ProjectedChange[];
}

/** 预计变更条目（Dry Run 输出）。 */
export interface ProjectedChange {
  path: string;
  kind: "add" | "modify" | "remove";
  note?: string;
}

/** 迁移函数契约（§7.3）。应尽量保持确定性、幂等（§7.6）。 */
export interface Migration<TSource = unknown, TTarget = unknown> {
  id: string;
  sourceVersion: string;
  targetVersion: string;
  /** 是否可能有损（默认 false）；有损迁移在报告中聚合标记。 */
  lossy?: boolean;
  migrate(source: TSource, context: MigrationContext): MigrationResult<TTarget>;
}

/** 迁移状态（§8.4）。 */
export type MigrationStatus = "success" | "partial" | "failed" | "skipped";

/** 迁移报告（§8.4）。 */
export interface MigrationReport {
  migrationId: string;
  artifactId: string;
  sourceVersion: string;
  targetVersion: string;
  status: MigrationStatus;
  warnings: string[];
  errors: string[];
  lossy: boolean;
  /** ISO 时间戳；执行时刻。 */
  executedAt: string;
  /** 链路上经过的每一步迁移 id。 */
  chain: string[];
  /** Dry Run 时为 projected 汇总，且不落库。 */
  dryRun: boolean;
}

/** 迁移链路解析结果。 */
export interface MigrationPath {
  /** 有序迁移步骤；无法到达目标时为空数组。 */
  steps: Migration[];
  /** 经过的版本序列（含源与目标）。 */
  versions: string[];
}
