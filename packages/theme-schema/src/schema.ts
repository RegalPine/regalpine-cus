// CUS-08-02 §6.7 / CUS-08-04 §6：Schema 元数据与版本契约。
// @experimental CUS-08-01 §7.4
//
// 语义化版本（MAJOR.MINOR.PATCH）；MAJOR 破坏性、MINOR 向后兼容新增、PATCH 修复。
// 为 Phase 5 迁移链预留（migrateFrom / schemaVersion）。

/** 契约稳定等级（CUS-08-04 §5）。 */
export type StabilityLevel = "stable" | "experimental" | "deprecated" | "internal";

/** Schema 元数据（CUS-08-02 §6.7）。 */
export interface SchemaMetadata {
  /** 契约标识，如 `cus.theme`。 */
  schemaId: string;
  /** 语义化版本。 */
  schemaVersion: string;
  /** 稳定等级。 */
  stability: StabilityLevel;
  /** 产生该数据的算法版本（确定性追溯，CUS-04-05）。 */
  algorithmVersion?: string;
  /** 数据集版本（golden 对照）。 */
  datasetVersion?: string;
  /** 生成时间（epoch ms）。 */
  generatedAt?: number;
}

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export function isValidSemver(v: string): boolean {
  return SEMVER.test(v);
}

/** 解析语义化版本主/次/补丁；非法返回 null。 */
export function parseSemver(v: string): { major: number; minor: number; patch: number } | null {
  if (!isValidSemver(v)) return null;
  const [core] = v.split(/[-+]/);
  const [major, minor, patch] = core.split(".").map(Number);
  return { major, minor, patch };
}

/**
 * 判断从 `from` 到 `to` 是否为破坏性变更（MAJOR 递增）。
 * 用于 CUS-08-04 §3 兼容判定与 Phase 5 迁移触发。
 */
export function isBreakingVersion(from: string, to: string): boolean {
  const a = parseSemver(from);
  const b = parseSemver(to);
  if (!a || !b) return true; // 任一无效版本视为需人工介入。
  return b.major > a.major;
}
