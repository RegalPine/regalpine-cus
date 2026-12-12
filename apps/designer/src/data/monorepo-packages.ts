/**
 * Monorepo 包清单 —— 由各子包 package.json 的 name / version / description 与
 * workspace 内 @cus 依赖生成。版本号请勿手动编辑（重新运行生成脚本同步）。
 */

export interface MonorepoPackage {
  name: string;
  version: string;
  description: string;
  /** workspace 内直接依赖的 @cus 包名 */
  deps: string[];
}

export const MONOREPO_PACKAGES: MonorepoPackage[] = [
  { name: "@cus/application", version: "1.0.0", description: "应用编排层：主题生成流程编排", deps: ["@cus/color", "@cus/core", "@cus/export", "@cus/palette", "@cus/theme", "@cus/theme-schema", "@cus/validation"] },
  { name: "@cus/color-engine", version: "1.0.0", description: "色彩计算引擎：纯函数实现层", deps: ["@cus/color"] },
  { name: "@cus/color", version: "1.0.0", description: "色彩核心：OKLCH / 色域 / 对比度 / ΔE2000", deps: ["@cus/core"] },
  { name: "@cus/core", version: "1.0.0", description: "核心类型与执行 / 依赖图基础设施", deps: [] },
  { name: "@cus/export", version: "1.0.0", description: "导出器：CSS / Tailwind / Figma / DTCG / JSON / TS", deps: ["@cus/color", "@cus/core", "@cus/theme"] },
  { name: "@cus/palette-engine", version: "1.0.0", description: "色阶引擎：纯函数实现层", deps: ["@cus/palette"] },
  { name: "@cus/palette", version: "1.0.0", description: "色阶生成：tonal 阶梯与关系计算", deps: ["@cus/color", "@cus/core"] },
  { name: "@cus/semantic-engine", version: "1.0.0", description: "语义引擎：纯函数实现层", deps: ["@cus/semantic"] },
  { name: "@cus/semantic", version: "1.0.0", description: "语义令牌：角色映射与语义选择器", deps: ["@cus/color", "@cus/core", "@cus/palette"] },
  { name: "@cus/studio", version: "1.0.0", description: "工作室装配：对外统一门面", deps: ["@cus/core"] },
  { name: "@cus/theme-engine", version: "1.0.0", description: "主题引擎：主题生成纯函数实现层", deps: ["@cus/theme"] },
  { name: "@cus/theme-schema", version: "1.0.0", description: "主题 Schema：校验 / 版本迁移", deps: ["@cus/core"] },
  { name: "@cus/theme", version: "1.0.0", description: "主题模型：主题结构与模式定义", deps: ["@cus/color", "@cus/core", "@cus/palette"] },
  { name: "@cus/ui", version: "1.0.0", description: "UI 组件层：跨应用共享组件", deps: ["@cus/core", "@cus/export", "@cus/theme"] },
  { name: "@cus/validation", version: "1.0.0", description: "校验层：对比度 / 色相约束 / Schema 校验", deps: ["@cus/color", "@cus/core", "@cus/palette", "@cus/theme"] },
  { name: "@cus/designer", version: "1.0.0", description: "设计器应用（apps/designer）：本工程的 React 壳层", deps: ["@cus/application", "@cus/color", "@cus/core", "@cus/export", "@cus/palette", "@cus/theme", "@cus/theme-schema", "@cus/validation"] },
];

/** 取包的真实版本号，缺失时返回 0.0.0。 */
export function packageVersion(name: string): string {
  return MONOREPO_PACKAGES.find((p) => p.name === name)?.version ?? "0.0.0";
}

/** 取包的 workspace 依赖列表。 */
export function packageDeps(name: string): string[] {
  return MONOREPO_PACKAGES.find((p) => p.name === name)?.deps ?? [];
}
