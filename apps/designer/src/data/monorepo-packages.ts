/**
 * 兼容 shim：Monorepo 包清单已下沉至 `@cus/export`（Phase 3A，`packages/export/src/monorepo-packages.ts`）。
 *
 * 保留此入口以维持既有 designer import 路径不变；新代码请直接使用 @cus/export。
 * CI/CD 模板同批沉淀，见 `@cus/export/cicd`。
 */
export {
  MONOREPO_PACKAGES,
  packageDeps,
  packageVersion,
  type MonorepoPackage,
} from "@cus/export";
