/**
 * CI/CD 配置生成（Phase 3A 下沉）。
 *
 * 模板从页面内联抽出：`CICDPanel.tsx` 的脚本预览 + `ExportCenterView.generateCICD` 的产物。
 * 包清单在 `./monorepo-packages`（同批下沉）。
 *
 * 页面与 MCP `cus_ci_generate` 因此同源；时间戳改为可注入参（默认 `new Date()`），
 * 使「同入参逐字相等」的等价断言可成立。
 */
import { MONOREPO_PACKAGES } from "./monorepo-packages";

export { MONOREPO_PACKAGES, packageDeps, packageVersion, type MonorepoPackage } from "./monorepo-packages";

/* ────────────────────────────── CI 模板 ────────────────────────────── */

/** 可生成的 CI 目标全集（MCP schema 的唯一取值来源）。 */
export const CICD_TARGETS = ["github", "gitlab"] as const;
export type CicdTarget = (typeof CICD_TARGETS)[number];

/** 各目标在压缩包 / 产物中的落盘路径。 */
export const CICD_FILE_PATHS: Record<CicdTarget, string> = {
  github: ".github/workflows/tokens.yml",
  gitlab: ".gitlab-ci.yml",
};

/** 快照与说明文档的固定文件名。 */
export const CICD_SNAPSHOT_PATH = "theme-snapshot.json";
export const CICD_README_PATH = "README.md";

/** CI 脚本预览内容（CICDPanel 展示用）：仅使用仓库根 package.json 中真实存在的脚本。 */
export const CI_WORKFLOW_PREVIEW = `# .github/workflows/tokens.yml
on:
  push:
    paths:
      - 'packages/theme/**'
      - 'apps/designer/src/styles/**'

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build:packages
`;

/** GitHub Actions 工作流（导出中心产物）。 */
export function buildGithubWorkflow(): string {
  return `name: Theme Token Pipeline

on:
  push:
    branches: [main, develop]
    paths:
      - 'packages/theme/**'
      - 'apps/designer/src/styles/**'
  pull_request:
    branches: [main]

jobs:
  validate-and-build:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Typecheck
        run: pnpm typecheck
      
      - name: Unit & Golden Tests
        run: pnpm test
      
      - name: Build Packages
        run: pnpm build:packages
      
      - name: Build Designer
        run: pnpm build
      
      - name: Upload Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: theme-tokens
          path: |
            dist/
            packages/theme/
          retention-days: 30
`;
}

/** GitLab CI 配置（导出中心产物）。 */
export function buildGitlabCi(): string {
  return `stages:
  - validate
  - build

validate-theme:
  stage: validate
  script:
    - pnpm install --frozen-lockfile
    - pnpm typecheck
    - pnpm test
  only:
    changes:
      - packages/theme/**/*

build-tokens:
  stage: build
  script:
    - pnpm build:packages
    - pnpm build
  artifacts:
    paths:
      - dist/
    expire_in: 30 days
`;
}

/* ────────────────────────────── 主题快照与说明 ────────────────────────────── */

export interface CicdSnapshotInput {
  brandHex: string;
  exportOptions: unknown;
  validation: { status: string; counts: unknown; gamut?: unknown };
  gamutCoverage?: unknown;
}

export interface CicdGenerateOptions {
  /** 生成时刻，缺省 `new Date()`；等价断言需显式注入以保证确定性。 */
  generatedAt?: Date;
  /** 仅生成指定目标，缺省全部。 */
  targets?: readonly CicdTarget[];
}

export interface CicdFile {
  path: string;
  content: string;
}

/**
 * 变更包的受影响闭包：沿 `MONOREPO_PACKAGES[].deps` 反向图逐层上溯。
 *
 * 只用已下沉的包元数据（`packageDeps`）做图可达性计算，不引入新的依赖判定规则；
 * 供 `cus_ci_generate` 回答「改了这些包需要重跑哪些下游包」。
 */
export function affectedPackages(changed: readonly string[]): string[] {
  const affected = new Set<string>(changed);
  let grew = true;
  while (grew) {
    grew = false;
    for (const pkg of MONOREPO_PACKAGES) {
      if (affected.has(pkg.name)) continue;
      if (pkg.deps.some((dep) => affected.has(dep))) {
        affected.add(pkg.name);
        grew = true;
      }
    }
  }
  return [...affected].sort();
}

/** 主题快照 JSON：写入真实校验计数与导出参数，供 CI 断言比对。 */
export function buildThemeSnapshot(input: CicdSnapshotInput, options: CicdGenerateOptions = {}): string {
  const generated = options.generatedAt ?? new Date();
  const snapshot = {
    generated: generated.toISOString(),
    brand: input.brandHex,
    exportOptions: input.exportOptions,
    validation: {
      status: input.validation.status,
      counts: input.validation.counts,
      gamut: input.validation.gamut,
    },
    gamutCoverage: input.gamutCoverage,
  };
  return JSON.stringify(snapshot, null, 2);
}

/** 压缩包内附带的 README。 */
export function buildCicdReadme(input: CicdSnapshotInput, options: CicdGenerateOptions = {}): string {
  const generated = options.generatedAt ?? new Date();
  return `# CI/CD Configuration\n\nGenerated: ${generated.toISOString()}\nBrand: ${input.brandHex}\n\n## Files Included\n- \`.github/workflows/tokens.yml\`: GitHub Actions workflow\n- \`.gitlab-ci.yml\`: GitLab CI configuration\n- \`theme-snapshot.json\`: validation counts + export options for this theme\n\n## Pipeline Steps (real repo scripts)\n1. \`pnpm install --frozen-lockfile\`\n2. \`pnpm typecheck\`\n3. \`pnpm test\`\n4. \`pnpm build:packages\`\n5. \`pnpm build\`\n\n## Usage\n1. Copy workflow files to your repository\n2. Compare \`theme-snapshot.json\` against CI output to detect drift\n3. Push to trigger the automated pipeline\n`;
}

/**
 * 生成整套 CI/CD 配置产物（页面打 zip、MCP 直接回文本，两者同源）。
 * 返回顺序与页面写入 zip 的顺序一致：workflow → snapshot → README。
 */
export function generateCICDConfig(
  input: CicdSnapshotInput,
  options: CicdGenerateOptions = {},
): { files: CicdFile[]; targets: CicdTarget[] } {
  const targets: readonly CicdTarget[] = options.targets?.length ? options.targets : CICD_TARGETS;
  const files: CicdFile[] = [];
  for (const target of targets) {
    files.push({
      path: CICD_FILE_PATHS[target],
      content: target === "github" ? buildGithubWorkflow() : buildGitlabCi(),
    });
  }
  files.push({ path: CICD_SNAPSHOT_PATH, content: buildThemeSnapshot(input, options) });
  files.push({ path: CICD_README_PATH, content: buildCicdReadme(input, options) });
  return { files, targets: [...targets] };
}
