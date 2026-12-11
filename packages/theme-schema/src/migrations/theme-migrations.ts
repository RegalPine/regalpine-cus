// CUS-08-04 §7–§8：Theme Schema 迁移接线（向后读取 + 非破坏性盖章）。
//
// 现实约束：既有 golden fixture `tests/fixtures/theme-2457c5.json` 携带 `"version": "2.5"`
// 并被 `reference.test.ts` 以 `toEqual` 逐字段比对。若直接往原始文件塞 `schemaVersion`
// 会破坏回归——违背 §8.1「迁移不默认覆盖原始数据」。因此这里采用：
//   1) readThemeVersion：向后读取（metadata.schemaVersion ?? schemaVersion ?? version ?? "1.0.0"）；
//   2) coerceSemver：把 "2.5"/"2" 等非三段版本补全为合法 semver，供链式比较；
//   3) createThemeRegistry：注册「身份盖章」迁移，把旧文档规范化到当前版本（不改原对象）。
import { MigrationRegistry } from "./registry";
import type { Migration, MigrationContext, MigrationResult } from "./migration";

/** 当前主题契约版本。 */
export const CURRENT_THEME_SCHEMA_VERSION = "2.5.0";

/** 把任意版本串补全/规范化为三段 semver；无法解析回退 fallback。 */
export function coerceSemver(v: string | undefined, fallback = "1.0.0"): string {
  if (!v) return fallback;
  const parts = v.split("-")[0].split("+")[0].split(".").map((n) => n.trim());
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : NaN));
  if (nums.some((n) => Number.isNaN(n))) return fallback;
  const [major = 0, minor = 0, patch = 0] = nums;
  return `${major}.${minor}.${patch}`;
}

interface VersionedLike {
  version?: string;
  schemaVersion?: string;
  metadata?: { schemaVersion?: string } & Record<string, unknown>;
  [key: string]: unknown;
}

/** 向后读取版本（legacy 文档仅有 `version`）。 */
export function readThemeVersion(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "1.0.0";
  const o = raw as VersionedLike;
  const v = o.metadata?.schemaVersion ?? o.schemaVersion ?? o.version;
  return coerceSemver(typeof v === "string" ? v : undefined);
}

/**
 * 「盖章」迁移：把源文档规范化到 targetVersion——仅在副本上写入 metadata.schemaVersion，
 * 绝不修改入参（§8.1）。作为各历史版本 → 当前的末端规范化步骤。
 */
export function createStampMigration(
  sourceVersion: string,
  targetVersion: string,
): Migration {
  return {
    id: `theme:${sourceVersion}->${targetVersion}`,
    sourceVersion,
    targetVersion,
    lossy: false,
    migrate(source: unknown, ctx: MigrationContext): MigrationResult<unknown> {
      const doc = source && typeof source === "object" ? ({ ...(source as VersionedLike) } as VersionedLike) : {};
      const metadata = { ...(doc.metadata ?? {}) };
      delete (doc as VersionedLike).schemaVersion;
      metadata.schemaVersion = ctx.targetSchemaVersion;
      doc.metadata = metadata;
      return {
        success: true,
        data: doc,
        errors: [],
        warnings: [],
        sourceVersion: ctx.sourceSchemaVersion,
        targetVersion: ctx.targetSchemaVersion,
        lossy: false,
        projectedChanges: [
          { path: "metadata.schemaVersion", kind: "add", note: `盖章为 ${ctx.targetSchemaVersion}` },
        ],
      };
    },
  };
}

/**
 * 主题迁移注册表：注册若干历史版本到当前的「盖章」边，使任意历史版本都能解析出到
 * CURRENT_THEME_SCHEMA_VERSION 的路径并安全规范化。
 */
export function createThemeRegistry(
  historicalVersions: string[] = ["1.0.0", "1.1.0", "2.0.0"],
): MigrationRegistry {
  const registry = new MigrationRegistry();
  const current = CURRENT_THEME_SCHEMA_VERSION;
  for (const from of historicalVersions) {
    const coerced = coerceSemver(from);
    if (coerced === current) continue;
    registry.register(createStampMigration(coerced, current));
  }
  return registry;
}

/**
 * 便捷迁移：读取任意（可能无版本）主题文档，返回携带当前 metadata.schemaVersion 的副本。
 * 不覆盖原始数据；已是当前版本则原样（浅拷贝）返回。
 */
export function migrateThemeDocument(
  raw: unknown,
  registry = createThemeRegistry(),
): { data: unknown; fromVersion: string; changed: boolean } {
  const fromVersion = readThemeVersion(raw);
  if (fromVersion === CURRENT_THEME_SCHEMA_VERSION) {
    const copy = raw && typeof raw === "object" ? { ...(raw as object) } : raw;
    return { data: copy, fromVersion, changed: false };
  }
  const outcome = registry.migrate(raw, {
    from: fromVersion,
    to: CURRENT_THEME_SCHEMA_VERSION,
    artifactId: "theme-document",
  });
  return {
    data: outcome.report.status === "failed" ? raw : outcome.data,
    fromVersion,
    changed: outcome.report.status !== "failed" && outcome.report.status !== "skipped",
  };
}
