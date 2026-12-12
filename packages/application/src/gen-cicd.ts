// Phase 3B 用例 `generateCICDConfig`：CI/CD 配置产物。
//
// 模板与快照结构在 Phase 3A 已从 `ExportCenterView`（101 行内联 generateCICD）
// 下沉到 `@cus/export/cicd`，页面 ZIP 下载与 MCP `cus_ci_generate` 同一来源。
//
// @experimental CUS-08-01 §7.4
import { affectedPackages, generateCICDConfig } from "@cus/export/cicd";
import type { CicdFile, CicdGenerateOptions, CicdSnapshotInput, CicdTarget } from "@cus/export/cicd";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface CicdGenerateResult {
  files: CicdFile[];
  targets: CicdTarget[];
  /** 产物总字节数，便于宿主核对响应体积。 */
  bytes: number;
  /** 变更包的受影响闭包（未传 changedPackages 时为空数组）。 */
  packagesAffected: string[];
}

export interface GenerateCicdOptions extends CicdGenerateOptions {
  /** 本次变更的包名；用于反查需要重跑流水线的下游包。 */
  changedPackages?: readonly string[];
}

/** 生成 CI 配置套件（workflow + 快照 + README）。`generatedAt` 注入以确定性。 */
export function generateCicdConfig(
  input: CicdSnapshotInput,
  options: GenerateCicdOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<CicdGenerateResult, CUSError> {
  return runGuarded("export", () => {
    const { changedPackages, ...generate } = options;
    const generated = generateCICDConfig(input, generate);
    const encoder = new TextEncoder();
    let bytes = 0;
    for (const file of generated.files) bytes += encoder.encode(file.content).byteLength;
    return {
      files: generated.files,
      targets: generated.targets,
      bytes,
      packagesAffected: changedPackages && changedPackages.length > 0 ? affectedPackages(changedPackages) : [],
    };
  }, runOptions);
}
