// @cus/mcp-server —— tool 注册清单（§6.4 覆盖矩阵的唯一落点）
//
// `TOOLS` 是覆盖率回归断言的对象：`tests/mcp/coverage.test.ts` 会把它与
// ARCHITECTURE.md §6.4 的 27 项矩阵逐名比对，缺一项即红。
// 新增 tool 只做两件事：建 `tools/<name>.ts` 用 `defineTool` 声明，然后追加到这里。
import type { ToolDef } from "./define-tool.ts";
import { artifactBuildTool } from "./artifact-build.ts";
import { artifactValidateTool } from "./artifact-validate.ts";
import { brandAnalyzeTool } from "./brand-analyze.ts";
import { ciGenerateTool } from "./ci-generate.ts";
import { colorAnalyzeTool } from "./color-analyze.ts";
import { configParseTool } from "./config-parse.ts";
import { contrastMatrixTool } from "./contrast-matrix.ts";
import { cvdSimulateTool } from "./cvd-simulate.ts";
import { gamutBoundaryTool } from "./gamut-boundary.ts";
import { gamutCoverageTool } from "./gamut-coverage.ts";
import { gamutMapTool } from "./gamut-map.ts";
import { gamutSampleTool } from "./gamut-sample.ts";
import { gamutSliceTool } from "./gamut-slice.ts";
import { libraryExportTool } from "./library-export.ts";
import { librarySearchTool } from "./library-search.ts";
import { qualityCompareTool } from "./quality-compare.ts";
import { semanticPaletteTool } from "./semantic-palette.ts";
import { styleCompareTool } from "./style-compare.ts";
import { themeExportTool } from "./theme-export.ts";
import { themeGenerateTool } from "./theme-generate.ts";
import { themeGetTool } from "./theme-get.ts";
import { themePreviewTool } from "./theme-preview.ts";
import { themeQualityTool } from "./theme-quality.ts";
import { themeRelationshipsTool } from "./theme-relationships.ts";
import { themeStyleTool } from "./theme-style.ts";
import { themeTonalTool } from "./theme-tonal.ts";
import { themeValidateTool } from "./theme-validate.ts";

/** 已实现的全部 tool（Phase 1 + Phase 2 + Phase 3C = §6.4 矩阵全 27 项）。 */
export const TOOLS: readonly ToolDef[] = [
  brandAnalyzeTool,
  themeGenerateTool,
  themePreviewTool,
  themeGetTool,
  themeValidateTool,
  themeQualityTool,
  themeExportTool,
  themeTonalTool,
  themeRelationshipsTool,
  themeStyleTool,
  qualityCompareTool,
  styleCompareTool,
  // Phase 3C 批次 5a：低风险纯函数 / 无字节产物。
  colorAnalyzeTool,
  gamutMapTool,
  gamutCoverageTool,
  gamutSliceTool,
  gamutBoundaryTool,
  contrastMatrixTool,
  cvdSimulateTool,
  semanticPaletteTool,
  configParseTool,
  // Phase 3C 批次 5b：采样与预设库大数据，靠分页/点数预算封顶。
  gamutSampleTool,
  librarySearchTool,
  libraryExportTool,
  // Phase 3C 批次 5c：字节工件与校验/CI 产物，最后注册（体积风险最高）。
  artifactBuildTool,
  artifactValidateTool,
  ciGenerateTool,
];

/** tool 名称集合（供自检与测试）。 */
export const TOOL_NAMES: readonly string[] = TOOLS.map((tool) => tool.name);

export { defineTool, registerAllTools } from "./define-tool.ts";
export type { ToolDef, ToolRunContext } from "./define-tool.ts";
