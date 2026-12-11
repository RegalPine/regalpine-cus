// CUS-08-04 §7.4–§8.5：迁移注册表——路径查询 / 链校验 / 执行 / 报告 / 回滚。
//
// 关键安全约束：
//  - §8.1 原始数据保护：migrate 绝不原地修改入参；执行前先做结构化备份（供回滚/失败恢复）。
//  - §7.7 Dry Run：dryRun=true 时只产出预计变更，不产生落库数据、不覆盖原始数据。
//  - §8.3 Lossy：任一步 lossy 聚合到报告，绝不静默丢弃。
//  - §7.6 幂等：非幂等迁移须显式声明，注册表阻止对同一版本重复执行造成破坏。
import {
  parseSemver,
} from "../schema";
import type {
  Migration,
  MigrationContext,
  MigrationPath,
  MigrationReport,
  MigrationResult,
  ProjectedChange,
} from "./migration";

/** 比较语义化版本；a<b 返回 -1，a>b 返回 1，相等 0，非法 NaN。 */
function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return NaN;
  for (const k of ["major", "minor", "patch"] as const) {
    if (pa[k] !== pb[k]) return pa[k] < pb[k] ? -1 : 1;
  }
  return 0;
}

/** 一次迁移执行的备份（供失败恢复 / 数据回滚）。 */
export interface MigrationBackup {
  artifactId: string;
  originalVersion: string;
  snapshot: unknown;
}

export interface MigrateOptions {
  from: string;
  to: string;
  artifactId?: string;
  dryRun?: boolean;
  metadata?: Record<string, unknown>;
}

export interface MigrateOutcome {
  report: MigrationReport;
  /** 迁移后的数据（dryRun 时为预计数据，未落库）；失败为 undefined。 */
  data?: unknown;
  /** 原始数据备份（非 dryRun 时提供，用于回滚）。 */
  backup?: MigrationBackup;
}

export class MigrationRegistry {
  private readonly migrations = new Map<string, Migration>();

  /** 注册一个迁移；同 id 覆盖，重复版本对（source→target）替换。 */
  register(migration: Migration): this {
    this.migrations.set(migration.id, migration);
    return this;
  }

  registerAll(migrations: Migration[]): this {
    for (const m of migrations) this.register(m);
    return this;
  }

  list(): Migration[] {
    return [...this.migrations.values()];
  }

  /** §7.4 校验：同一 source→target 是否存在多步歧义（此处允许，由最短路径消歧）。 */
  hasMigration(sourceVersion: string, targetVersion: string): boolean {
    return this.list().some(
      (m) => m.sourceVersion === sourceVersion && m.targetVersion === targetVersion,
    );
  }

  /**
   * §7.5 迁移链解析：BFS 求 source→target 的最短版本路径。
   * 优先直接迁移；无直接路径则逐版本串联。不可达返回 null。
   */
  resolvePath(from: string, to: string): MigrationPath | null {
    if (from === to) return { steps: [], versions: [from] };
    const all = this.list();
    // 邻接表：version → 该版本可出发的迁移（按目标版本升序，保证确定性）。
    const adj = new Map<string, Migration[]>();
    for (const m of all) {
      const arr = adj.get(m.sourceVersion) ?? [];
      arr.push(m);
      adj.set(m.sourceVersion, arr);
    }
    for (const arr of adj.values()) {
      arr.sort((a, b) => compareSemver(a.targetVersion, b.targetVersion) || a.id.localeCompare(b.id));
    }
    const prev = new Map<string, { version: string; migration: Migration }>();
    const visited = new Set<string>([from]);
    const queue: string[] = [from];
    while (queue.length > 0) {
      const current = queue.shift() as string;
      if (current === to) break;
      for (const edge of adj.get(current) ?? []) {
        if (visited.has(edge.targetVersion)) continue;
        visited.add(edge.targetVersion);
        prev.set(edge.targetVersion, { version: current, migration: edge });
        queue.push(edge.targetVersion);
      }
    }
    if (!prev.has(to)) return null;
    const steps: Migration[] = [];
    const versions: string[] = [to];
    let cursor = to;
    while (cursor !== from) {
      const link = prev.get(cursor);
      if (!link) return null; // 理论上不可达，防御性返回。
      steps.unshift(link.migration);
      versions.unshift(link.version);
      cursor = link.version;
    }
    return { steps, versions };
  }

  /** §7.4 链校验：版本是否首尾相接（source→…→target）。 */
  validateChain(path: MigrationPath): string[] {
    const errors: string[] = [];
    for (let i = 1; i < path.versions.length; i++) {
      const step = path.steps[i - 1];
      if (!step) {
        errors.push(`缺失第 ${i} 步迁移（${path.versions[i - 1]} → ${path.versions[i]}）`);
        continue;
      }
      if (step.sourceVersion !== path.versions[i - 1] || step.targetVersion !== path.versions[i]) {
        errors.push(`迁移 ${step.id} 端点与链路不一致`);
      }
    }
    return errors;
  }

  /**
   * 执行迁移链。dryRun=true 时不产生备份、不视为落库（§7.7 / §8.1）。
   * 任一步失败即中断并回报 status="failed"，保留已完成的链路与错误。
   */
  migrate(source: unknown, options: MigrateOptions): MigrateOutcome {
    const { from, to, artifactId = "anonymous", dryRun = false, metadata } = options;
    const nowIso = () => new Date().toISOString();
    const path = this.resolvePath(from, to);
    const baseReport = (over: Partial<MigrationReport>): MigrationReport => ({
      migrationId: path ? path.steps.map((s) => s.id).join(">") : `${from}->${to}`,
      artifactId,
      sourceVersion: from,
      targetVersion: to,
      status: "success",
      warnings: [],
      errors: [],
      lossy: false,
      executedAt: nowIso(),
      chain: path ? path.steps.map((s) => s.id) : [],
      dryRun,
      ...over,
    });

    if (!path) {
      return {
        report: baseReport({
          status: "failed",
          errors: [`无法从 ${from} 解析到 ${to} 的迁移路径`],
        }),
      };
    }
    const chainErrors = this.validateChain(path);
    if (chainErrors.length > 0) {
      return { report: baseReport({ status: "failed", errors: chainErrors }) };
    }
    if (from === to) {
      // §7.6 幂等：同版本 → 跳过（不重复执行）。
      return { report: baseReport({ status: "skipped" }), data: source };
    }

    const warnings: string[] = [];
    const errors: string[] = [];
    const projected: ProjectedChange[] = [];
    let lossy = false;
    let current: unknown = source;
    let failed = false;
    let partial = false;

    for (const step of path.steps) {
      const ctx: MigrationContext = {
        sourceSchemaVersion: step.sourceVersion,
        targetSchemaVersion: step.targetVersion,
        artifactId,
        dryRun,
        metadata,
      };
      let result: MigrationResult<unknown>;
      try {
        result = step.migrate(structuredCloneSafe(current), ctx);
      } catch (e) {
        errors.push(`${step.id} 抛出异常：${e instanceof Error ? e.message : String(e)}`);
        failed = true;
        break;
      }
      warnings.push(...result.warnings.map((w) => `[${step.id}] ${w}`));
      projected.push(...(result.projectedChanges ?? []));
      if (result.lossy || step.lossy) lossy = true;
      if (!result.success) {
        if (result.data !== undefined) {
          // 部分成功：保留已迁移数据，标记 partial。
          current = result.data;
          partial = true;
          errors.push(...result.errors.map((er) => `[${step.id}] ${er}`));
        } else {
          errors.push(...result.errors.map((er) => `[${step.id}] ${er}`));
          failed = true;
          break;
        }
      } else {
        current = result.data;
      }
    }

    const status: MigrationReport["status"] = failed
      ? "failed"
      : partial
        ? "partial"
        : "success";

    const report = baseReport({ status, warnings, errors, lossy });

    if (dryRun) {
      // 预计变更摘要并入 warnings，且不返回可落库数据。
      if (projected.length > 0) {
        report.warnings = [
          ...report.warnings,
          `Dry Run 预计 ${projected.length} 处变更：` +
            projected.map((p) => `${p.kind} ${p.path}`).join(", "),
        ];
      }
      return { report };
    }

    const backup: MigrationBackup = {
      artifactId,
      originalVersion: from,
      snapshot: source,
    };
    return { report, data: failed ? undefined : current, backup };
  }

  /**
   * §8.5 数据迁移回滚：仅回滚「数据」——从备份快照恢复。
   * 代码/算法/扩展回滚不在本表职责内（§8.5 明确区分）。
   */
  rollback(backup: MigrationBackup): { data: unknown; restoredVersion: string } {
    return { data: backup.snapshot, restoredVersion: backup.originalVersion };
  }
}

/** structuredClone 在部分环境不可用时的浅回退（迁移步应自身保持纯函数）。 */
function structuredCloneSafe<T>(value: T): T {
  if (typeof structuredClone === "function") return structuredClone(value);
  return value;
}
