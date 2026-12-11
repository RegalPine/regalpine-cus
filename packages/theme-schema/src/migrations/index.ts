// CUS-08-04 §7–§8：迁移子系统对外契约出口。
export type {
  Migration,
  MigrationContext,
  MigrationResult,
  MigrationReport,
  MigrationStatus,
  MigrationPath,
  ProjectedChange,
} from "./migration";
export { MigrationRegistry } from "./registry";
export type { MigrateOptions, MigrateOutcome, MigrationBackup } from "./registry";
export {
  CURRENT_THEME_SCHEMA_VERSION,
  coerceSemver,
  readThemeVersion,
  createStampMigration,
  createThemeRegistry,
  migrateThemeDocument,
} from "./theme-migrations";
