# CUS MCP Server 架构设计

| 属性 | 内容 |
|---|---|
| 文档名称 | CUS MCP Server 架构设计 |
| 状态 | Accepted（rev.4 · 27 个 tool 已注册并跑通 stdio 冒烟；rev.3 的 9 项勘误见 §17，实施后的终态差异见 §18） |
| 适用范围 | `apps/mcp`（新增）、`@cus/application`（增补用例）、`apps/designer/src/lib` 与 `src/data`（算法/数据下沉到 `packages/*`）、`packages/{color,export,validation,palette}`（承接下沉） |
| 上游规范 | CUS-00-03 §16 阶段四（apps 只允许经 Application 入口）、CUS-08-02 §3.4 Integration API / §9 错误 / §10 错误模型 / §16 可观察性、CUS-08-01 §7.4 experimental |
| 关联决策 | docs/adr/README.md → ADR-003（**已 Accepted**：base64 交付、下沉作为 Phase 3C 前置、三处受控改造、枚举单一来源与红线扫描、取消桥接升为必做、designer 直连规范化推迟 + 棘轮） |
| 传输 | stdio（JSON-RPC over stdin/stdout） |
| SDK | `@modelcontextprotocol/server` v2（实现 2026-07-28 MCP spec，Node ≥ 20） |

---

## 1. 目标与非目标

### 1.1 目标

1. 让 MCP 宿主（Qoder、Claude Desktop、VS Code、Claude Code 等）通过 stdio 调用 CUS 的色彩能力：品牌色解析、主题生成、约束校验、质量评价、多格式导出、色调层次 / 关系图 / 风格画像分析。
2. **覆盖 `apps/designer` 全部页面功能**：设计器每一条路由上用户可触达的领域能力（色域体积与切片、映射策略与 ΔE2000、P3 覆盖率、`.cube`/ICC/glTF/SVG 工件、对比度矩阵、CVD 模拟、语义色板、传统色库检索与导出、配置解析、CI/CD 配置生成）都必须有对应 tool，以 §6.4 覆盖率矩阵为唯一验收口径，不留「页面能做、MCP 做不到」的缺口。
3. 严守分层边界：MCP Server 与 `apps/designer` 同级，**只依赖 `@cus/application`**，不直连任何引擎包，也不得 import `apps/designer` 的任何模块。
4. 输出面向模型：结构化结果 + 可控体积，单次 tool 结果不得撑爆上下文。
5. 失败可读可重试：领域错误以稳定错误码回到模型，不静默返回空结果。

### 1.2 非目标（本期）

- 不写文件系统：包含二进制工件在内，一律以 base64 随 tool 结果返回（见 D11），MCP 侧不落盘；写盘由宿主或调用方决定。
- 不驱动 Designer UI、不与浏览器会话共享状态；不复用 `localStorage`（收藏、偏好等 UI 态不进 MCP）。
- 不持久化主题（进程内内存缓存即可）。
- 不暴露 MCP resources / prompts（Phase 4 再评估；Phase 3A 把预设色下沉到 `@cus/palette` 后，resources 已具备条件）。
- 不改动 `packages/*` 的 `exports` 与构建方式。

---

## 2. 关键决策

| # | 决策 | 理由 | 被否决方案 |
|---|---|---|---|
| D1 | 落点 `apps/mcp`（包名 `@cus/mcp-server`），不放 `packages/*` | `apps/*` 是 Application 层的合法消费者；`packages/*` 属领域/引擎层，新增集成层会破坏依赖方向 | `packages/mcp`：分层越界，且易被引擎包反向依赖 |
| D2 | 仅依赖 `@cus/application`（用例 + 其透出的 DTO / `Result` / 错误类型） | 与 designer 同一约束（Phase 4「apps 内直接依赖归零」），保证算法只有一份实现 | 直连 `@cus/color` / `@cus/validation`：算法双副本、契约漂移 |
| D3 | stdio 单传输 | 本地进程随宿主启动、零网络面、客户端配置最简；HTTP 的鉴权/会话/并发成本本期不需要 | Streamable HTTP：多租户与远程诉求尚不存在 |
| D4 | esbuild 打包为 `apps/mcp/dist/server.js`；SDK 与 zod 保持 external | 各包 `exports` 指向 `src/*.ts`，直接 `node` 运行需依赖类型剥离实验特性；打包后产物可预测、启动快 | tsx 直跑（要求宿主环境装 tsx）；`tsc -b` 产 dist（需改各包 exports，影响面大） |
| D5 | 主题句柄 `themeId` + 进程内 LRU 缓存 | `GeneratedTheme` 是后续 6 个用例的必需入参，体积大且模型无法可靠回传完整对象 | 每次调用内联完整主题：入参巨大、易被模型截断改写 |
| D6 | 输出「摘要 + 按需明细」 | 控制上下文预算；全量 token / findings 会淹没模型 | 一次返回完整主题与报告 |
| D7 | zod 只做结构校验，颜色与枚举语义交给领域 | 避免与 `parseThemeOptions` / `createBrandProfile` 的规则形成双副本漂移 | 在 zod 里复刻 hex 正则与全部领域规则 |
| D8 | 业务失败映射为 `isError: true` 的普通 tool 结果 | 模型能读到错误码与消息并自行修正重试；未预期异常在最外层兜底，绝不使进程退出 | 抛异常 / 返回空对象 / 返回默认主题 |
| D9 | 选用 SDK v2（`@modelcontextprotocol/server`） | 官方 stable 线，实现 2026-07-28 spec；v1 单体包 `@modelcontextprotocol/sdk` 已退役 | v1：后续迁移成本 |
| D10 | 全部 tool 标注 `readOnlyHint: true` | 纯计算、无外部副作用，宿主可据此自动放行 | 不标注：宿主需逐次询问用户 |
| D11 | 二进制工件（ICC / glTF）以 `base64` + 结构摘要返回，文本工件（`.cube` / SVG）以 `text` 返回，且默认只回摘要、需 `includeBytes: true` 才回字节 | 页面「下载」语义等价于「交付产物字节」；既满足全覆盖目标，又不违反 §1.2 的无 fs 边界，ADR-003 与 §10 安全策略无需放宽 | 允许 `outputPath` 写盘（越界且需重写安全章节）；二进制完全不进 MCP（留下页面能力缺口，与本期目标冲突） |
| D12 | 页面算法先下沉到 `packages/*`，再由 `@cus/application` 透出用例，最后注册 tool（Phase 3A → 3B → 3C，顺序不可颠倒） | `apps/mcp` 与 `apps/designer` 同级且不得互相 import；`src/lib/{gamut-utils,color-artifacts,cvd-sim,analysis-utils}.ts` 与 `src/data/{ase-preset-colors,monorepo-packages}.ts` 若不搬家，MCP 只能复刻一份，正是 D2 否决的方案 | MCP 直接 import `apps/designer/src/lib`（分层越界）；在 `apps/mcp` 内复刻算法（双副本，页面与 tool 结论会漂移） |
| D13 | 覆盖率矩阵（§6.4）逐项标注「已覆盖 / 待新增 / 明确不覆盖（含理由）」，作为验收物 | 「都要在 MCP 实现」需要可核查的口径而非口头承诺；不覆盖项必须写明理由，防止无声漏项 | 只列 tool 清单不回填页面功能映射，无法判断漏了什么 |
| D14 | `previewTheme` 由「不暴露」改为暴露为 `cus_theme_preview`（显式标记 `validated: false`） | 它是页面上的真实交互（拖动即时预览），Agent 迭代调参时确实需要跳过校验的快速路径；语义重叠用 description 与 `validated` 字段消歧，而非砍掉能力 | 继续排除（页面有、MCP 无，违反本期目标） |
| D15 | Phase 0 增加依赖安装前置：`@modelcontextprotocol/{server,client}`、`zod`、`esbuild` 当前在 `node_modules` 中**全部缺失**，未安装不得进入任何后续阶段 | 已实测 `node_modules` 下三者目录不存在；不装无法构建、无法跑 §13 的 in-process 集成与 stdio 冒烟 | 假定可用（会在 Phase 0 卡住且无明确失败原因） |

---

## 3. 总体架构

```text
MCP Host（Qoder / Claude Desktop / VS Code / Claude Code）
        │  stdio（JSON-RPC）
┌───────▼───────────────────────────────────────────────┐
│ apps/mcp  @cus/mcp-server                              │
│  ├─ server.ts        createServer() + serveStdio()     │
│  ├─ tools/           registerTool 装配（每 tool 一文件）  │
│  ├─ schemas/         zod v4 输入 schema（结构校验）       │
│  ├─ adapters/        Result→tool result、DTO 投影/截断    │
│  ├─ session/         ThemeSessionStore（LRU）           │
│  └─ logging.ts       stderr 结构化日志                  │
└───────┬───────────────────────────────────────────────┘
        │  仅 @cus/application（用例 + DTO / Result / 错误类型）
┌───────▼───────────────────────────────────────────────┐
│ @cus/application                                       │
│  existing : analyzeBrand / generateTheme / previewTheme  │
│             evaluateTheme / evaluateQuality / exportTheme│
│             analyzeTonalProfile / exploreRelationships   │
│             deriveStyle / compareStyles / compareQuality │
│  phase 3B : analyzeColor / sampleGamut / mapStrategy     │
│             sliceGamut / gamutBoundary / measureCoverage │
│             buildColorArtifact / validateColorArtifact   │
│             buildContrastMatrix / simulateCvd            │
│             generateSemanticPalette                      │
│             searchPresetColors / exportPresetColors      │
│             parseThemeConfig / generateCICDConfig        │
└───────┬───────────────────────────────────────────────┘
        │
  @cus/core · color · palette · theme · validation · export · theme-schema
  （Phase 3A 下沉目标：color←gamut-utils｜export←color-artifacts+SVG+CI 模板｜
    palette←ase-preset-colors+家族归类｜cvd-sim 已是 shim 无需下沉）
```

请求流：

1. 宿主发起 `tools/call`；SDK 先用该 tool 的 zod `inputSchema` 校验参数，失败直接返回 `isError: true`，handler 不执行。
2. handler 适配参数 → 调用 `@cus/application` 用例（同步，返回 `Result<T, CUSError>`）。
3. 成功：仅 `cus_theme_generate` 写入 `ThemeSessionStore`；经 `adapters` 投影为摘要 → 返回 `{ content, structuredContent }`。
4. 失败：`isErr` → 返回 `{ content: [text], isError: true }`（含 `CUS.<domain>.<detail>` 错误码），同时写 stderr 日志。

---

## 4. 落点与目录结构

```text
apps/mcp/
  package.json          name: @cus/mcp-server，type: module，bin: dist/server.js
  build.mjs             esbuild 打包脚本
  src/
    server.ts           createServer() 工厂 + serveStdio() 入口
    tools/
      index.ts          汇总注册（registerAllTools(server, ctx)）
      brand-analyze.ts  theme-generate.ts  theme-preview.ts  theme-get.ts
      theme-validate.ts theme-quality.ts  theme-export.ts   theme-tonal.ts
      theme-relationships.ts theme-style.ts quality-compare.ts style-compare.ts
      # Phase 3C（页面全覆盖）
      color-analyze.ts  gamut-sample.ts   gamut-map.ts    gamut-slice.ts
      gamut-boundary.ts gamut-coverage.ts artifact-build.ts artifact-validate.ts
      contrast-matrix.ts cvd-simulate.ts  semantic-palette.ts
      library-search.ts  library-export.ts config-parse.ts ci-generate.ts
    schemas/
      brand.ts          BrandInput 结构
      theme-options.ts  ThemeOptions / ValidationOptions
      export.ts         ExportFormat / NamingConvention / GamutPolicy / ExportOptions
      quality.ts        QualityEvaluationOptions
      color.ts          OKLCH / RGB / RGBSpace / MappingStrategy / DeltaE kind
      gamut.ts          采样分辨率、slice 定义、空间（srgb / display-p3）
      artifact.ts       工件 kind（lut / icc / gltf / svg）+ includeBytes
      library.ts        色系 family / dedupe / query / limit
      common.ts         themeId、mode、limit 等共享片段
    adapters/
      result.ts         Result → tool result（ok / domain error / internal error）
      projections.ts    摘要与明细投影、过滤、截断（唯一出口）
    session/
      theme-store.ts    ThemeSessionStore（LRU）
    logging.ts          stderr JSON 日志
  dist/server.js        构建产物（.gitignore 已忽略 dist/）
```

仓库根新增 / 变更：

- `package.json`：`scripts.build:mcp`（`node apps/mcp/build.mjs`）；`devDependencies` 增加 `esbuild`、`@modelcontextprotocol/client`（测试用）。
- **安装前置（D15）**：`@modelcontextprotocol/server`、`@modelcontextprotocol/client`、`zod@^4`、`esbuild` 当前均未安装（实测 `node_modules` 下不存在），Phase 0 首项即 `pnpm add` 并确认 SDK v2 实际可解析的子路径导出（`@modelcontextprotocol/server/stdio`）。
- `packages/{color,export,validation,palette}/src/`：Phase 3A 新增下沉文件（见 §6.5）；仅追写 `index.ts` 的导出项，不改已有 `exports` 映射与构建方式。
- `apps/designer/src/**`：Phase 3A 同步把 `@cus/{color,core,export,palette,validation,theme}` 直连改为经 `@cus/application`（当前实测 6 个包共 28 处 import），否则页面与 tool 仍是两套调用路径。
- `tests/mcp/*.test.ts`：单元与集成测试（遵循「单测集中在根 `tests/`」的既有约束；注意当前 `.gitignore` 忽略 `tests/`，是否入库由仓库现状决定，本设计不改动该策略）。

`apps/mcp/package.json` 依赖：

```json
{
  "dependencies": {
    "@cus/application": "workspace:*",
    "@modelcontextprotocol/server": "^2",
    "zod": "^4"
  }
}
```

> 禁止出现 `@cus/core` / `color` / `palette` / `theme` / `validation` / `export` / `theme-schema` 的直接依赖；所需类型一律从 `@cus/application` 透出项取用。

---

## 5. 运行时与构建

- **Node**：仓库 `engines.node >= 22.12` 已满足 SDK v2 的 Node ≥ 20 要求。
- **构建**：`pnpm build:mcp` → `node apps/mcp/build.mjs`。
  - esbuild 关键项：`entryPoints: ['apps/mcp/src/server.ts']`、`bundle: true`、`platform: 'node'`、`format: 'esm'`、`target: 'node22'`、`outfile: 'apps/mcp/dist/server.js'`、`sourcemap: true`、`external: ['@modelcontextprotocol/server', '@modelcontextprotocol/server/stdio', 'zod', 'zod/v4']`。
  - `@cus/*` 全部打进产物：其 `exports` 指向 `src/*.ts`，esbuild 直接编译 TS 源码（同时也能应用根 `tsconfig.json` 的 `paths`，两种解析结果一致）。
  - 已核查：`core / color / palette / theme / semantic / validation / export / theme-schema / application` 源码中**无** DOM 访问、无 `fs` / `fetch` / `process.env` / `console.*` 实际调用（仅注释与文档示例），`@cus/application` 依赖树不含 `studio` / `ui`，因此在 Node 下可运行。
  - 不使用 `pnpm build:packages`（`tsc -b`）产物，避免改动各包 `exports`。
- **启动前置**：`pnpm install` → `pnpm build:mcp`；产物保留 SDK 与 zod 为 external，故必须从仓库内路径启动（依赖仓库 `node_modules`）。
- **客户端配置示例**：

```json
{
  "mcpServers": {
    "cus": {
      "command": "node",
      "args": ["f:/GitHub/regalpine-cus/apps/mcp/dist/server.js"]
    }
  }
}
```

---

## 6. Tool 契约

### 6.1 通用约定

- **命名**：`cus_<domain>_<action>`，小写 + 下划线（满足 MCP tool name 约束，且避免与其他 server 撞名）。
- **annotations**：全部 `readOnlyHint: true`、`destructiveHint: false`、`idempotentHint: true`。
- **描述**：每个 tool 必须有 `description`；每个 zod 字段必须 `.describe()`（这是模型能看到的唯一参数说明）。
- **入参**：zod 负责类型 / 枚举 / 数值范围 / 必填；颜色合法性与枚举语义最终由领域判定。
- **出参双通道**：`structuredContent`（遵循 `outputSchema`，机器可读）+ `content`（单条 text，JSON 字符串，供忽略结构化输出的客户端）。
- **不返回完整 `GeneratedTheme` / `ValidationReport` / `QualityEvaluationResult`**，只返回摘要 + `themeId`（明细走 `cus_theme_get` 等专用 tool）。
- **所有需要主题的 tool 一律只接受 `themeId`**，不接受内联主题对象。

### 6.2 Phase 1：主链路（全部映射到 `@cus/application` 现有用例）

| tool | application 用例 | 关键入参 | `structuredContent` 要点 |
|---|---|---|---|
| `cus_brand_analyze` | `analyzeBrand` | `brand: BrandInput` | `hex` / `rgb` / `oklch` / `lab` / `lch` / `alpha` / `source` |
| `cus_theme_generate` | `generateTheme` | `brand`、`options`（ThemeOptions）、`validation`（ValidationOptions） | `themeId`、`modes`、`brandDNA`、`validation` 摘要（`status` / `counts` / `gamut`）、各层 token 计数、品牌锚点色 |
| `cus_theme_get` | —（MCP 投影层，无领域计算） | `themeId`、`mode`、`layer`（primitive / semantic / component / palette）、`prefix` 或 `keys`、`limit` | 过滤后的 token 明细（oklch / srgb / displayP3 / role / state / ref）+ `total` + `truncated` |
| `cus_theme_validate` | `evaluateTheme` | `themeId`、`validation`、可选 `status` / `category` 过滤、`limit` | `status` / `counts` / `gamut` + 过滤后的 `results` + `truncated` |
| `cus_theme_quality` | `evaluateQuality` | `themeId`、`profile`、`includeTimestamp`、`weightOverrides`、可选 `severity` 过滤、`limit` | `overallStatus` / `overallScore` / `dimensionResults` / `findings`（截断）/ `confidence` / `limitations` / `provenance` |
| `cus_theme_export` | `exportTheme` | `themeId`、`format`（css / json / ts / tailwind / dtcg / figma）、`modes`、`namingConvention`、`gamutPolicy`、`output`、`treeShaking`、`schemaValidation` | `format`、`bytes`、`truncated`、`text`（导出文本） |

### 6.3 Phase 2：分析与比较（6 个 tool，同样只用现有用例）

| tool | application 用例 | 关键入参 | 输出要点 |
|---|---|---|---|
| `cus_theme_tonal` | `analyzeTonalProfile` | `themeId`、`mode`、`weights`、`limit` | `profiles`（TonalProfileDTO 投影）、`hierarchy`（含 `rank` / `group`） |
| `cus_theme_relationships` | `exploreRelationships` | `themeId`、`mode`、`scope`（global / local / focused）、`focusNodeId`、`hops`、`kinds`、`limit` | `dto`（节点 / 边计数 + 截断明细）、`degree`、`kindCounts`、`visibleNodeIds` |
| `cus_theme_style` | `deriveStyle` | `themeId`、`mode`、`role` | `StyleProfileView`（features + confidence + tonal） |
| `cus_quality_compare` | `evaluateQuality` ×2 → `compareQualityResults` | `baselineThemeId`、`candidateThemeId`、`profile`、`tolerance`（默认 0.02） | `verdict`、`overallDelta`、`dimensionDeltas`、`regressions`、`improvements`、`newFindings`、`resolvedFindings`、`comparable` / `reasons` |
| `cus_style_compare` | `deriveStyle` ×2 → `compareStyles` | `baselineThemeId`、`candidateThemeId`、`mode` | `StyleProfileComparisonDTO` |
| `cus_theme_preview` | `previewTheme` | `brand`、`options`、`persist`（默认 true） | `themeId`、`validated: false`、各层计数（不返 token 全量）；用于 Agent 快速迭代，结论不可当作已校验结果引用（D14） |

### 6.4 页面功能覆盖矩阵（全量口径，验收唯一依据）

图例（rev.4 终态）：`已注册（Phase 1 / Phase 2）` = §6.2 / §6.3 的 tool；`已注册（Phase 3C）` = §6.6 / §6.7 的 15 个 tool（批次 5a/5b/5c 见 §14）；`不覆盖` = 见 §6.8（必须写理由）。
「算法落点」列记录的是 rev.2 时的实现所在地；标 ⚠ 的项已在 Phase 3A 下沉到 `@cus/color` / `@cus/export` / `@cus/palette` / `@cus/semantic`（D-2），`apps/designer` 侧保留 re-export shim。

| # | 页面 / 路由 | 页面能力 | 算法落点 | application 用例 | MCP tool | 状态 |
|---|---|---|---|---|---|---|
| 1 | /studio/scale | 品牌色输入与多空间解析 | `@cus/core` `@cus/color` | `analyzeBrand` | `cus_brand_analyze` | 已注册（Phase 1） |
| 2 | /studio/scale | 主题生成（8 类选项） | `@cus/theme` `@cus/palette` | `generateTheme` | `cus_theme_generate` | 已注册（Phase 1） |
| 3 | /studio/scale | 拖动即时预览（跳过校验） | `@cus/theme` | `previewTheme` | `cus_theme_preview` | 已注册（Phase 2） |
| 4 | /studio/scale | token 明细查看 / 按层过滤 | 投影层 | —（MCP 投影） | `cus_theme_get` | 已注册（Phase 1） |
| 5 | /studio/scale | WCAG / 约束校验卡片 | `@cus/validation` | `evaluateTheme` | `cus_theme_validate` | 已注册（Phase 2） |
| 6 | /studio/scale | 六格式导出预览 + 版本常量 | `@cus/export` | `exportTheme` | `cus_theme_export` | 已注册（Phase 2） |
| 7 | 全局（ColorInspector） | 任意颜色换算 / ΔE2000 / dirty-zone / 域内判定 | `@cus/color` | `analyzeColor`（新） | `cus_color_analyze` | 已注册（Phase 3C） |
| 8 | /studio/gamut | 3D 色域体积采样（可配分辨率） | `@cus/core` `sampleColorVolume` | `sampleGamut`（新） | `cus_gamut_sample` | 已注册（Phase 3C） |
| 9 | /studio/gamut | 三映射策略 + 真实 ΔE2000（策略 2 按 RGB 裁剪回算） | ⚠ `src/lib/gamut-utils.ts` | `mapStrategy`（新） | `cus_gamut_map` | 已注册（Phase 3C） |
| 10 | /studio/gamut | P3 覆盖率 / 域外 token 计数 | ⚠ `src/lib/gamut-utils.ts` | `measureCoverage`（新，包装 `@cus/color` 的同口径域函数 `measureGamutCoverage`） | `cus_gamut_coverage` | 已注册（Phase 3C） |
| 11 | /studio/gamut | sliceL 等明度剖面（单源联动 2D/3D/文件名） | `@cus/core` `SliceDefinition` | `sliceGamut`（新） | `cus_gamut_slice` | 已注册（Phase 3C） |
| 12 | /studio/gamut | `.cube` LUT 导出（17³ / 端点恒等） | ⚠ `src/lib/color-artifacts.ts` | `buildColorArtifact`（新） | `cus_artifact_build` | 已注册（Phase 3C） |
| 13 | /studio/gamut | ICC v2 profile 导出（tag 升序 / XYZType 无 count / chad sf32） | ⚠ `src/lib/color-artifacts.ts` | `buildColorArtifact` | `cus_artifact_build` | 已注册（Phase 3C） |
| 14 | /studio/gamut | glTF 网格导出（内嵌 buffer + accessor min/max） | ⚠ `src/lib/color-artifacts.ts` | `buildColorArtifact` | `cus_artifact_build` | 已注册（Phase 3C） |
| 15 | /studio/gamut | SVG 色域边界剖面导出 | ⚠ 内联在 `GamutVolumeView.tsx` | `buildColorArtifact` | `cus_artifact_build` | 已注册（Phase 3C） |
| 16 | /studio/gamut/hue-wheel | 色相环边界 / 每色相最大彩度 | ⚠ `src/lib/gamut-utils.ts` | `gamutBoundary`（新） | `cus_gamut_boundary` | 已注册（Phase 3C） |
| 17 | /studio/gamut/lc-cut | L-C / a\*b\* 切片轮廓 | `@cus/core` `raySliceIntersect` | `sliceGamut` | `cus_gamut_slice` | 已注册（Phase 3C） |
| 18 | /studio/contrast | 对比度矩阵（token × 背景）+ 等级分类 | `@cus/color` `contrastRatio` | `buildContrastMatrix`（新） | `cus_contrast_matrix` | 已注册（Phase 3C） |
| 19 | /studio/contrast | 不达标补偿建议（最小 L 调整） | `@cus/palette` `qualityEnvelope` | `buildContrastMatrix` | `cus_contrast_matrix` | 已注册（Phase 3C） |
| 20 | /studio/contrast | CVD 模拟（`CVDType` 5 值 + 页面 `lowlight`） | `@cus/validation/accessibility/cvd`（`src/lib/cvd-sim.ts` 已是 13 行 re-export shim，**无双套**） | `simulateCvd`（新） | `cus_cvd_simulate` | 已注册（Phase 3C） |
| 21 | /studio/tonal | 色调层次 / 权重分布 | `@cus/palette` | `analyzeTonalProfile` | `cus_theme_tonal` | 已注册（Phase 2） |
| 22 | /studio/relationships | 关系图（scope / hops / kinds） | `@cus/palette` | `exploreRelationships` | `cus_theme_relationships` | 已注册（Phase 2） |
| 23 | /studio/style | 风格画像 | `@cus/palette` | `deriveStyle` | `cus_theme_style` | 已注册（Phase 2） |
| 24 | /studio/style | 基线 vs 候选风格差异 | `@cus/palette` | `compareStyles` | `cus_style_compare` | 已注册（Phase 2） |
| 25 | /studio/contrast 等 | 质量评价 + 回归比较 | `@cus/validation` | `evaluateQuality` / `compareQualityResults` | `cus_theme_quality` / `cus_quality_compare` | 已注册（Phase 2） |
| 26 | /studio/semantic | 语义角色面（`SEMANTIC_ROLES`）/ 色板生成 | `@cus/semantic` `@cus/palette` `semantic-selector` | `generateSemanticPalette`（新） | `cus_semantic_palette` | 已注册（Phase 3C） |
| 27 | /studio/export | 产物结构自检（GamutVolumeView 下载前自检） | `src/lib/color-artifacts.ts` `validateIccProfile`（**仅此一个**；LUT/glTF/SVG 校验只存在于测试内联断言） | `validateColorArtifact`（新，含需新写的 3 个 validator） | `cus_artifact_validate` | 已注册（Phase 3C） |
| 28 | /studio/export | GitHub Actions / CI 配置生成 | ⚠ `CICDPanel.tsx` 模板 + `src/data/monorepo-packages.ts` | `generateCICDConfig`（新） | `cus_ci_generate` | 已注册（Phase 3C） |
| 29 | /studio/export | 主题配置解析（含 `CONFIG_MAX_BYTES` 上限） | `@cus/export` `parseThemeConfig` | `parseThemeConfig`（新） | `cus_config_parse` | 已注册（Phase 3C） |
| 30 | /studio/library | 1920 传统色检索 / 色系筛选 / 去重 | ⚠ `src/data/ase-preset-colors.ts` + `components/ColorLibrary.tsx` 过滤逻辑 | `searchPresetColors`（新） | `cus_library_search` | 已注册（Phase 3C） |
| 31 | /studio/library | 筛选结果导出 JSON / CSS 变量 | ⚠ 同上 + `@cus/export` `themeVariables` | `exportPresetColors`（新） | `cus_library_export` | 已注册（Phase 3C） |
| 32 | /studio/export | 「推送到 monorepo」按钮 | 纯前端降级为产物生成 | `exportTheme` | 产物等价于 `cus_theme_export` | 已覆盖（边界说明） |

合计 32 项页面能力，**已全部落到 27 个 tool**：Phase 1 + Phase 2 共 12 个（含 `cus_theme_preview`）、Phase 3C 共 15 个（批次 5a 9 个 / 5b 3 个 / 5c 3 个）；不覆盖项见 §6.8。

状态列说明（rev.4）：严格区分两个维度——「用例来源」（已有 / 已下沉 / 已新写）与「注册阶段」（Phase 1 / 2 / 3C）。**`tools/list` 现返回 27 个 tool**，与 `apps/mcp/src/tools/index.ts` 的 `TOOLS` 一致；该等价性由 `tests/mcp/coverage.test.ts` 直接解析本表「MCP tool」列做回归断言，任何倒退（少注册 / 多造 tool / 本表残留「待新增」）都会红。

### 6.5 Phase 3A：算法与数据下沉（前置，不可跳过）

| 现落点 | 目标 | 搬运内容 | 页面侧同步改动 |
|---|---|---|---|
| `apps/designer/src/lib/gamut-utils.ts` | `packages/color/src/gamut-map.ts` | `realMaxChroma`、`gamutMaxC`、`isOklchInGamut`、`isColorInGamut`、`deltaE2000Oklch`、`applyMappingStrategy`、`renderedOklch`、`strategyDeltaE`、`MappingStrategy`、`GamutKey` | 原文件改 re-export shim（不删），页面 import 路径零改动；`GamutVolume3D` / `GamutVolumeView` / `LCCutView` 的改走 application 推到 Phase 4 |
| `apps/designer/src/lib/color-artifacts.ts` | `packages/export/src/artifacts.ts` | `profileMatrix`、`buildCubeLut`、`buildGamutMesh`、`buildGamutGltf`、`buildIccProfile`、`validateIccProfile` 及类型 | 原文件改 re-export shim；**tests 里的 `../apps/designer/src/lib/...` 相对 import 无需修改**（靠 shim 兼容），仅行为测试断言不变 |
| `GamutVolumeView.tsx` 内联的 SVG 边界生成 | `packages/export/src/artifacts.ts` 新增 `buildBoundarySvg` | 抽为纯函数（入参：点集 + sliceL + 尺寸） | 页面与 tool 共用；文件名 `gamut-boundary-l<L>.svg` 规则保留 |
| `apps/designer/src/lib/cvd-sim.ts` | —— **无需下沉（rev.3 修正）** | 该文件已是 13 行 re-export shim，真实现早已单一沉淀在 `packages/validation/src/accessibility/cvd.ts`（文件注释自证 CUS-06-03 / Phase 3） | Phase 3A 仅需在 Phase 3B 加 `simulateCvd` 用例转发；**不存在双套实现待合并** |
| `apps/designer/src/data/ase-preset-colors.ts`（1920 色 / 105,856 B） | `packages/palette/src/presets/traditional.ts`（**独立入口 `@cus/palette/presets` 懒加载**） | `ASE_PRESET_GROUPS` + `ASE_ALL_HEX`；**家族归类与去重需从 `ColorLibrary.tsx` 抽取**（`classify()` L55 / `familyCounts` L133 / 去重均内嵌在 463 行组件内）——属改造非搬家 | 抽为 `classifyFamily()` / `dedupePresets()` 纯函数；等价 oracle：全部1920/红102/橙445/黄485/绿390/青107/蓝152/紫31/粉18/中性190（和=1920） |
| `apps/designer/src/data/monorepo-packages.ts` | `packages/export/src/cicd.ts` | `MONOREPO_PACKAGES`、`packageVersion`、`packageDeps` + workflow 模板（从 `CICDPanel.tsx` 抽出） | CI 面板与 `cus_ci_generate` 同源 |
| `apps/designer/src/lib/analysis-utils.ts` | 原地保留 | `oklchCss` / `tokenCss` / `fmt` 为展示格式化，无领域语义；`resolveTokenColor` 已由 `@cus/theme` `resolveToken` 提供 | 不属于下沉项（按「语义等价才抽取」的既有门槛） |

约束：以「只搬家不改造」为目标，但 rev.3 实测确认有三处**技术上做不到**，允许受控改造但禁止语义变更，逐项记入 ADR-003：
1. **确定性**：`buildIccProfile` 内嵌 `new Date()`（`color-artifacts.ts:396`，写入 ICC 头 24..35 与 `cprt`）→ 改为可选注入参 `createdAt?: Date`（默认 `new Date()`，页面行为不变）；否则 AC-13「逐字相等」在定义上不成立。同文件 `toBase64` 用 `btoa`（L228），下沉后需确认 Node 路径可用。
2. **新写 validator**：生产代码**只有 `validateIccProfile`**（grep 确认无 `validateCubeLut`/`validateGltf`/`validateSvg`），LUT/glTF/SVG 校验仅存在于 `tests/color-artifacts.test.ts` 内联断言 → 需以测试为规范来源反向提取为生产代码。
3. **抽取内嵌逻辑**：家族归类 / 去重 / 2D 边界 SVG 拼接均在 React 组件或视图内联，需提为纯函数。

其余约束：`git mv` 保留历史、每搬一项必须同时在根 `tests/` 补/迁移断言（ICC/LUT/glTF 已有 24 项结构测试可直接复用）、追写目标包 `index.ts` 导出、根 `tsc --noEmit` + `vitest run` 仍全绿。`src/lib/worker-client.ts`（Web Worker 卸载）属浏览器专有能力，**不下沉也不进 MCP**。`realMaxChroma` 的模块级 `maxChromaCache`（`gamut-utils.ts:29-30`，上限 20000）下沉后变成跨调用全局可变态 → 需提供清空/注入开关并纳入主题代次。

### 6.6 Phase 3B：`@cus/application` 需新增用例

全部返回 `Result<T, CUSError>`，零算法（仅编排 + 错误归一），并将新增 DTO 从 `index.ts` 透出：

| 用例 | 入参要点 | 返回要点 | 消费方 |
|---|---|---|---|
| `analyzeColor` | `color`（hex / oklch / rgb）、`spaces`、`withDirtyZone` | 全空间坐标 + `gamutStatus` + `deltaE` 参照 + `dirtyZone` | designer 各面板 + `cus_color_analyze` |
| `sampleGamut` | `space`、`resolution`（默认 17，**上限 25**）、`includeExtremes` | 点集计数 + 包围盒 + 抽样前 N 点 + `truncated` | `cus_gamut_sample`（3D 全量点集不进上下文；原写 33 与 §9 的 512 KB 上限冲突：33³ 的 `.cube` 文本实测 ≈ 948 KB） |
| `mapStrategy` | `colors[]` 或 `themeId`、`strategy`、`space` | 映射后坐标 + `deltaE2000` + `clipped` 计数 | 页面策略面板 + `cus_gamut_map` |
| `sliceGamut` | `space`、`kind`（`l` / `a` / `b`）、`value`、`limit` | 轮廓点列 + 面积估计 + 边界最大彩度 | `cus_gamut_slice` |
| `gamutBoundary` | `space`、`hueSteps`（默认 360）、`l` | 每色相 `{ h, maxChroma }` | `cus_gamut_boundary` |
| `measureCoverage` | `themeId` 或 `colors[]`、`space` | `inP3Ratio`、`clippedTokens[]`、均偏差/最大偏差 | StatusBar / ExportCenter P3 指标 + `cus_gamut_coverage`（域函数 `@cus/color` 的 `measureGamutCoverage` 不同名，避免 application barrel 里两者冲突） |
| `buildColorArtifact` | `kind`（lut/icc/gltf/svg）、`space`、`resolution`、`includeBytes` | `{ fileName, mimeType, bytes, encoding, size, summary }`（默认不含字节） | 四类下载 + `cus_artifact_build` |
| `validateColorArtifact` | `kind` + base64 产物 | ICC tag 表升序/越界/4 对齐；LUT 行数与端点；glTF buffer 声明=实际 | `cus_artifact_validate` |
| `buildContrastMatrix` | `themeId`、`mode`、`foreground[]`、`background[]`、`target` | 单元格比值/等级 + 失败对 + 补偿建议 | 矩阵页 + `cus_contrast_matrix` |
| `simulateCvd` | `colors[]` 或 `themeId`、`type`（`normal\|protanopia\|deuteranopia\|tritanopia\|achromatopsia\|lowlight`）、`severity` | 模拟后颜色 + 区分度损失；`lowlight` 返 `{ cssFilter, simulated: false }` | 页面滤镜 + `cus_cvd_simulate`（`lowlight` 非标准 CVD，`ContrastMatrixView.tsx:54/87/576` 走 CSS 滤镜近似，不得用矩阵冒充模拟） |
| `generateSemanticPalette` | `themeId` 或 `brand`、`roles`、`strategy`（harmonious/distinct） | 角色→颜色 + 约束命中/淘汰原因 | 语义面 + `cus_semantic_palette` |
| `searchPresetColors` | `query`、`family`、`dedupe`、`limit`、`offset` | 命中计数 + 分组 + `{ hex, name, group, oklch, contrast }` | 色彩库页 + `cus_library_search` |
| `exportPresetColors` | 过滤条件 + `format`（json / css-vars）+ `includeBytes` | 文本产物 + `count` + `filters` 回显 | 导出按钮 + `cus_library_export` |
| `parseThemeConfig` | `text` 或 `base64`、`maxBytes` | 解析后的 `CusDesignerState`（rev.3 按实现修正：`packages/export` 的 `parseThemeConfig` **不产 warnings 且以 `throw ColorError` 失败**） | `cus_config_parse`（warnings 由 application DTO 层派生，`runGuarded` 包裹 throw） |
| `generateCICDConfig` | `targets[]`（github / gitlab / action）、`checks`、`formats` | 文件列表 `{ path, content }` + 包名/版本（来自下沉后的 `MONOREPO_PACKAGES`） | CI/CD 面板 + `cus_ci_generate` |

### 6.7 Phase 3C：新增 tool 契约要点

除 §6.1 通用约定外，新一批 15 个 tool 额外遵守（`cus_theme_preview` 已列入 §6.3）：

| tool | 关键入参 | `structuredContent` 要点 | 体积策略 |
|---|---|---|---|
| `cus_color_analyze` | `color`、`spaces`、`reference`、`withDirtyZone` | 全空间坐标 + `gamutStatus` + `deltaE2000` + `dirtyZone` | 单对象，无截断 |
| `cus_gamut_sample` | `space`、`resolution`、`limit` | `total`、`bounds`、`points`（前 N）、`truncated` | `resolution > 25` 且未显式 `includeBytes` 时只回摘要 |
| `cus_gamut_map` | `themeId` 或 `colors`、`strategy`、`space` | 逐项 `{ design, rendered, deltaE2000, clipped }` + 汇总 | `colors` 上限 200，超出 `isError` |
| `cus_gamut_slice` | `space`、`kind`、`value`、`limit` | `polyline`（前 N）、`area`、`maxChromaAtL` | 默认 256 点，可 `limit` |
| `cus_gamut_boundary` | `space`、`l`、`hueSteps` | `{ h, maxChroma }[]` | `hueSteps` 上限 720 |
| `cus_gamut_coverage` | `themeId`、`space` | `inP3Ratio`、`clippedTokens`、均偏差 | `clippedTokens` 默认前 20 |
| `cus_artifact_build` | `kind`、`space`、`resolution`、`sliceL`、`includeBytes` | `fileName`、`mimeType`、`size`、`encoding`、`summary`（网格阶数 / tag 表 / bufferView 数 / 顶点数）、`base64` 或 `text` | **默认不含字节**；`includeBytes: true` 时上限 512 KB，超限 `isError` 并提示降 `resolution` |
| `cus_artifact_validate` | `kind`、`base64` | `issues[]`（含 ICC 签名升序、size%4、越界）、`ok` | 输入上限受领域 `CONFIG_MAX_BYTES` 对齐（rev.3 校准：`packages/export/src/index.ts:20` 为 **10 MB**，原写 4 MiB 与领域值不一致且会误拒合法输入） |
| `cus_contrast_matrix` | `themeId`、`mode`、`foreground`、`background`、`target` | `cells`、`failures`、`compensations` | `foreground × background` ≤ 400 格，超出 `isError` |
| `cus_cvd_simulate` | `themeId` 或 `colors`、`type`、`severity` | 模拟后颜色 + `pairLoss[]` | 颜色数上限 200 |
| `cus_semantic_palette` | `themeId` 或 `brand`、`roles`、`strategy` | 角色→颜色 + `rejected[]`（约束淘汰原因） | 默认全角色（≤ 24） |
| `cus_library_search` | `query`、`family`、`dedupe`、`limit`、`offset` | `matched`、`groups`、`items[]`、`truncated` | `limit` 默认 50 / 上限 200（全库 1920 不分页一次返） |
| `cus_library_export` | 过滤条件 + `format` + `includeBytes` | `count`、`filters` 回显、`text` | CSS 变量文本实测 ≈ 0.9 KB/19 色；超 256 KB 截断并标记 |
| `cus_config_parse` | `text` 或 `base64`、`maxBytes` | `options`、`brand`、`warnings[]` | 受领域 `CONFIG_MAX_BYTES` 约束 |
| `cus_ci_generate` | `targets`、`checks`、`formats` | `files[]`（`path` + `content`）、`packagesAffected[]` | 单文件上限 64 KB |

### 6.8 明确不覆盖（页面有、MCP 无，逐项给因）

| 页面能力 | 不覆盖理由 |
|---|---|
| `/studio/testbed` 组件画廊 | 展示的是 `@cus/ui` 组件在各状态下的渲染，无领域输入/输出；将其包装为 tool 只能返回 UI 元数据，越出 §1.2 非目标 |
| 色彩库收藏（localStorage） | 浏览器会话态；MCP 不共享会话态也不写盘，无可靠交付位置（若后续需持久化，属 Phase 4 单独 ADR） |
| 增量渲染 / 虚拟滚动 / 3D 相机与缩放 / 面板折叠 / i18n 语言切换 | 纯视图层关注点，不是可计算能力；tool 以 `limit` / `offset` / `mode` 参数承担对应职责 |
| `worker-client.ts`（Web Worker 卸载） | 浏览器专用；Node 侧本就无主线程渲染约束，用例直接同步调用 |
| StatusBar 视口指标（FPS、屏幕宽） | 运行时环境数据，非 CUS 领域能力 |
| 任何写文件 / 读工作区 / 驱动 UI / Git 推送 | 超出本期边界；MCP 仅返产物字节，写盘由宿主决定（D11） |

---

## 7. 会话与主题句柄

- `ThemeSessionStore`：进程内 `Map` + LRU，默认容量 8（可配）。键 `themeId`（形如 `thm_<随机>`），值 `{ theme: GeneratedTheme, brand, options, validated, createdAt }`。
- `cus_theme_generate` 写入（`validated: true`）；`cus_theme_preview` 仅在 `persist: true` 时写入（`validated: false`）；其余 tool 只读。下游 tool 遇到 `validated: false` 的句柄时，在结果里回显该标记，不隐性拒绝。
- 未知 / 已被淘汰的 `themeId` → `isError: true`，错误码 `CUS.mcp.unknown-theme-id`，消息提示重新调用 `cus_theme_generate`（附上原 `brand` + `options`）。
- 进程退出即丢失，不落盘（本期）。可复现性由入参保证：相同 `brand` + `options` 重新生成应等价（Phase 1 需用测试确认生成链路确定性）。
- 缓存是「加速手段」而非「真相来源」：任何 tool 都不依赖缓存中的历史选项做隐式决策。

---

## 8. 输入校验与错误映射

三层：

1. **结构校验（SDK + zod）**：类型、枚举、数值范围、必填。失败 → SDK 返回 `isError: true` 的普通结果，handler 不执行。zod 枚举取值必须与领域一致：
   - `chroma`: `muted | balanced | vivid`
   - `contrast`: `normal | high`
   - `neutral`: `brand-tinted | pure`
   - `semantic`: `harmonious | distinct`
   - `format`: `css | json | ts | tailwind | dtcg | figma`；`namingConvention`: `kebab-case | camelCase | dtcg-dot | scss-variable`；`gamutPolicy`: `dual-p3-srgb | srgb-strict | display-p3-only`
   - Phase 3 新增枚举（同样需契约测试锁定）：`space`: `srgb | display-p3`（注：`gamut-utils` 的 `GamutKey` 额外支持 `rec2020` 近似路径，是否进 tool 面需显式决定，否则页面有、tool 无）；`strategy`（映射）: `0 | 1 | 2`（射线二分 / 感知压缩 / 朴素裁剪）；artifact `kind`: `lut | icc | gltf | svg`；library `family`: `red | orange | yellow | green | cyan | blue | purple | pink | neutral`；`cvdType`: **直用域类型 `CVDType`（`normal | protanopia | deuteranopia | tritanopia | achromatopsia`）+ `lowlight`**（rev.3 修正：原写 `protan | deutan | tritan` 与域取值不符且漏 3 个值，照做即使 tool 覆盖面 < 页面，违反 AC-11）；semantic `strategy`: `harmonious | distinct`
   - 枚举取值必须从 `@cus/application` 导入（`MappingStrategy`、`RGBSpace`、`ExportFormat` 等），禁止在 `apps/mcp` 重写字面量结合；仅在确无单一来源时（如 `family`）才允许 zod 定义 + 契约测试。
   - **硬前置（rev.3）**：`packages/application/src/index.ts:78` 目前只透出 `ExportFormat` / `ExportOptions`，**缺 `NamingConvention` / `GamutPolicy` / `OutputOptions` / `SliceDefinition` / `CusDesignerState` / `CVDType`** → 本条规则要在 Phase 3B 首先补齐透出，否则 `cus_theme_export` 无法遵守本约束。
   - 用契约测试锁定（见 §13），防止双副本漂移。
2. **领域语义校验（Application）**：`isErr(result)` →

   ```ts
   { content: [{ type: "text", text: "[CUS.color.invalid-input] <message> (path: <path>)" }], isError: true }
   ```

   `isError` 结果不返回 `structuredContent`（避免与 `outputSchema` 冲突）；保留 `code` / `message` / `path` / `severity` / `retryable` 于文本与 stderr 日志中。
3. **兜底**：handler 最外层 `try/catch`，未预期异常 → `isError: true` + `CUS.mcp.internal`。绝不抛出导致进程退出，绝不静默返回空对象 / 空数组 / 默认主题（CUS-08-02 §9.3）。

**取消**：`@cus/application` 支持 `UseCaseRunOptions.cancellation`（`AbortSignal`）。若 SDK v2 handler 第二参数提供 `signal`，则桥接为 `cancellation`；否则 Phase 1 依赖「全部用例同步且短耗时」不实现取消 —— Phase 0 必须实测单次 `generateTheme` 耗时再定。

---

## 9. 输出体积与上下文预算

- **摘要优先**：`cus_theme_generate` 只返回计数、状态与关键锚点，不返回 token 全量。
- **明细按需**：`cus_theme_get` 支持 `layer` / `prefix` / `keys` / `limit`；默认 `limit = 50`，超出返回 `truncated: true` 与 `total`。
- **报告可过滤**：校验与评价明细支持按 `status` / `category` / `severity` 过滤并 `limit`；`findings` 默认按 severity 降序取前 N。
- **导出文本**：返回 `text` + `bytes`；超过阈值（建议 256 KB）截断并标记 `truncated`，同时提示用 `modes` / `namingConvention` / `gamutPolicy` 缩小范围。
- **工件与大数据**（Phase 3）：
  - 默认只回结构摘要（`fileName` / `mimeType` / `size` / `summary`），`includeBytes: true` 才回 `base64`（二进制）或 `text`（`.cube` / SVG / CSS 变量）。
  - 字节上限 512 KB（rev.3 按实测数字校准）：`.cube` 17³ 文本实测 ≈ **130 KB**（4913 行，base64 ≈ 173 KB；原写 250 KB 高估 2×）、33³ 实测 ≈ **948 KB**（**已超上限 → 故 `resolution`/`size` 上限从 33 降为 25，`includeBytes` 时建议 `size ≤ 20`**）、ICC 含 1024 项曲线实测 ≈ 9 KB（base64 ≈ 12 KB）、glTF 默认网格 buffer 实测 ≈ 40 KB（base64 ≈ 55 KB）；超限时返回 `isError` 并提示降 `resolution`，**不截断伪称成功**。
  - 3D 采样点集、色域轮廓点列、传统色库（1920 条）一律分页：默认 `limit = 50`（库检索上限 200，切片点列上限 1024），必须返 `total` 与 `truncated`。
- **采样计算量封顶**（rev.3 新增）：MCP 是 stdio 单进程同步模型，没有页面那套 Worker / rAF / `requestIdleCallback` 渐进细化保护（`validation.worker.ts` + `useOffloadedValidation` 阈值=1 + `useSliderRAF`）。每点 `displayOf` 会触发 `mapOklchToGamut` 最多 64 次二分 → 必须限制 `resolution³ ≤ 20000`，并在计算前先估点数。
- 所有投影与截断统一在 `adapters/projections.ts` 实现，禁止各 tool 自行拼装（避免体积策略分叉）。

---

## 10. 安全边界

- 无文件系统、无网络、无子进程、无环境变量读取（领域包已核查无相关依赖；server 自身仅使用 stderr 日志）。**Phase 3 工件类 tool 以 base64 返回字节，同样不开口 `fs`**：写入与覆盖路径由宿主决定（D11）。
- base64 产物内容不入 stderr 日志（仅记 `kind` / `size` / 摘要 / `outcome`），避免设计资产泄露到日志（§11）。
- **stdout 只允许协议帧**：禁止 `console.log` / `console.info`；日志统一走 `logging.ts` → stderr。Phase 0 需确认打包产物无遗留 stdout 输出。
- **入参上限**：`McpServer` 构造可设 `maxToolInputElements`（建议 `10_000`）；传输层 `maxRequestBodySize` 默认 4 MiB。
- **资源上限**：LRU 容量、单次导出体积上限；超限直接返回 `isError` 而非截断伪装成功（导出截断例外，见 §9，须显式标记）。
- **日志脱敏**：只记录 id / 计数 / 耗时 / 错误码，不记录用户设计资产内容（CUS-08-02 §16.2）。

---

## 11. 可观察性

- stderr 单行 JSON：`{ ts, level, tool, executionId, durationMs, outcome: "ok" | "domain-error" | "internal-error", code? }`。
- 不引入 tracing 基础设施；`executionId` 用进程内自增序号即可，`correlationId` 可选。

---

## 12. 版本与兼容

- **Server 身份**：`name: "cus"`，`version` 与 `apps/mcp/package.json` 保持一致（初始 `1.0.0`）。
- **契约状态**：`@cus/application` 全链标注 `@experimental`（CUS-08-01 §7.4）→ MCP tool 契约同样为 experimental；破坏性变更须在 `CHANGELOG.md` 说明并给出迁移提示。
- **协议协商**：由 SDK v2 处理（实现 2026-07-28 spec）；Phase 0 必须实测目标宿主可正常 `tools/list` 与 `tools/call`。
- **依赖策略**：`@modelcontextprotocol/server ^2`、`zod ^4`；SDK 跨大版本升级需新增 ADR。

---

## 13. 测试策略

- **位置**：根 `tests/mcp/*.test.ts`（仓库约束：单元测试集中在根 `tests/`，vitest include 为 `tests/**/*.test.ts`；子包无 test 脚本）。
- **前提修正（rev.3）**：原 `.gitignore` 包住了 `tests/`（`git ls-files tests` 返回空），意味着 77 项单测从未入库，CI 的 `pnpm test` 实际面对 0 个测试文件 → AC-08/11/13 的验收依据形同虚设。已删除该忽略并将 `tests/` 入库。
- **层次**：
  1. **schema 契约测试**：zod 枚举 / 范围与 `@cus/core` 的 `parseThemeOptions`、`@cus/export` 的 `ExportFormat` / `NamingConvention` / `GamutPolicy` 一致（防双副本漂移）；Phase 3 后扩展为从包导入的 `MappingStrategy` / `RGBSpace` / artifact `kind` / library `family`。
  2. **适配层单测**：`Result` ok / err → tool result 映射；投影过滤与截断；`ThemeSessionStore` 的 LRU 淘汰与未知 id；base64 ↔ 字节编解码与 512 KB 上限。
  3. **in-process 集成**：`createMcpHandler(createServer)` + `@modelcontextprotocol/client` 的 `handler.fetch` 作为 `StreamableHTTPClientTransport` 的 `fetch`（无端口、无 socket）；断言 `structuredContent` 与 `isError`；用例间先 `client.close()` 再 `handler.close()`。
  4. **stdio 冒烟**：`StdioClientTransport({ command: "node", args: ["apps/mcp/dist/server.js"] })` 跑通 `tools/list` + 一次 `generate → export`（需先 `pnpm build:mcp`）；Phase 3 增加一次 `artifact_build(icc, includeBytes)` 并解码回字节。
  5. **工件结构回归**：`tests/color-artifacts.test.ts`（现有 24 项：LUT 行数/端点恒等、glTF buffer 声明=实际与 4 字节对齐、ICC tag 升序/XYZType 无 count/chad sf32/D50 白点）下沉后**断言内容零修改**（靠 app 层 re-export shim 保住相对 import），并补两条：shim 输出 ≡ 下沉前实现输出；**tool 输出 ≡ 页面输出** 的等价测试（同一入参下 base64 解码字节与浏览器下载字节逐字相等，需注入 `createdAt` 否则 ICC 时间戳会使断言随机失败）。
  6. **覆盖率回归**：一张与 §6.4 矩阵同构的清单（tool 名与 `tools/list` 结果比对），漏注 tool 即失败（AC-11）。
- 不使用 playwright 做常规断言（本能力无页面）；但 Phase 3A 下沉前后的**页面下载产物逐字对比**需要浏览器取证时，可例外用 playwright-cli 触发一次真实下载作为基准。
- 每次改动须通过根 `pnpm typecheck`（根 `tsconfig.json` 的 `include` 覆盖 `apps`，因此 `apps/mcp` 在检查范围内；注意 `noUnusedLocals` / `noUnusedParameters` 会使残留 import 直接编译失败）。

---

## 14. 实施阶段

| 阶段 | 内容 | 验收 |
|---|---|---|
| **Phase 0** 骨架与可行性 | **先装依赖**（`@modelcontextprotocol/server`+`client`、`zod`、`esbuild`，D15）再建任何 `apps/mcp/src/*.ts`（根 tsconfig `include` 已覆盖 `apps`，依赖未装先建源码会直接红）；`apps/mcp` 骨架、`build.mjs`、`serveStdio`；**`defineTool` 工厂与 `adapters/result.ts` 必须在第一个 tool 之前就位**；先跑 3 tool 垂直切片（brand-analyze / theme-generate / theme-get）；`generateTheme` 单次耗时实测；确认产物无 stdout 污染 | 宿主能列出 server；bundle 可运行；切片跑通后失败可整目录删除 `apps/mcp/` 回到零足迹 |
| **Phase 1** 主链路 | §6.2 的 6 个 tool + `ThemeSessionStore` + 错误映射 + 投影/截断 + §13 全部四层测试 | `pnpm typecheck`、`pnpm test` 全绿；stdio 冒烟通过 |
| **Phase 2** 分析与比较 | §6.3 的 6 个 tool（含新增 `cus_theme_preview`，仅依赖已有用例） | 同上 + 各 tool 至少一条 in-process 集成断言；`tools/list` = 12 |
| **Phase 3A** 算法下沉 | §6.5 的 4 项搬家（gamut-utils→color、color-artifacts+SVG→export、ase-preset-colors+家族归类→palette、monorepo-packages+workflow 模板→export；**cvd 已是 shim 不在此列**）采「包内唯一实现 + app 层 re-export shim」，**不删 app 层文件、不改 63 处页面 import** | `tsc`/`vitest` 全绿且**测试断言零修改**；**页面行为零变化**（四类下载产物字节与下沉前逐字一致，playwright-cli 取证）；`vitest bench` 劣化 < 10%、bundle 增量 < 5KB |
| **Phase 3B** 用例透出 | §6.6 的 15 个 application 用例（零算法，仅编排 + DTO 透出） | 每个用例至少一条单测；`apps/mcp` 尚未依赖它们也不能失败 |
| **Phase 3C** tool 注册 | §6.7 的 15 个 tool + `artifact` 字节上限 + §13.5/§13.6 测试 | 覆盖率矩阵 §6.4 无「待新增」残留；`tools/list` = 27 |
| **Phase 4** 治理 | tool 契约版本字段、CI 增加 `build:mcp` + stdio 冒烟 + 覆盖率回归、客户端配置说明；评估 resources（预设色已入 `@cus/palette`，可直接作为 resource） | CI 绿灯；破坏性变更流程可执行 |

顺序约束（rev.3 调整，D-1）：**Phase 1/2 的 12 个 tool 不依赖任何下沉**（现有 11 个用例已够），因此先行交付以最小失败面验证 SDK 握手与产物可运行；3A → 3B → 3C 仅对 Phase 3C 成立，不可颠倒也不可并行交付（D12）；若只想先看到 tool 可用而跳过 3A 而在 `apps/mcp` 复刻算法，本设计否决。Phase 1/2 与 3A 可并行开工（3A 不动 `apps/mcp`）。

---

## 15. 风险与开放问题

| 风险 | 影响 | 缓解 |
|---|---|---|
| SDK v2 较新（2026-07-28 spec） | 仅支持 2025 spec 的宿主可能握手失败 | Phase 0 实测目标宿主；必要时 pin SDK 版本或降级评估 |
| 各包 `exports` 指向 `.ts` 源码 | 直接 `node` 运行不可行 | 已选 esbuild 打包；Phase 0 验证产物可运行 |
| `GeneratedTheme` 体积大 | 上下文爆炸、模型改写损坏 | `themeId` + 摘要/明细分层（§7 / §9） |
| 主题缓存随进程丢失 | 跨会话不可复用 | 本期接受；入参可复现 + 测试确认确定性 |
| zod 枚举与领域枚举双副本 | 漂移导致误拒 / 漏拒 | 契约测试锁定（§13.1） |
| 同步计算耗时未知 | 无法取消 / 超时 | Phase 0 实测；必要时桥接 `cancellation` |
| 部分能力未由 Application 导出 | 部分 tool 需先改 Application | 列入 Phase 3；禁止 MCP 直连引擎 |
| **MCP SDK 生态依赖未安装** | Phase 0 直接阻塞，无法构建与冒烟 | 已实测缺失（D15）；Phase 0 首项即安装并验证 SDK v2 子路径导出 |
| **算法住在 apps 层**（src/lib 与 src/data） | 且 MCP 不能 import apps → 要么复刻，要么下沉 | 强制 Phase 3A 先行（D12）；下沉以「行为逐字不变 + 产物字节相等」为验收 | 
| **designer 直连引擎尚未归零**（rev.3 实测为 **63 行 import**，非 28 处） | 即使 tool 上线，页面与 tool 仍两套调用路径，修正易漏一侧 | 下沉采用 re-export shim 后不存在算法副本，因此不阻塞 MCP 交付；集归入 Phase 4 独立 refactor，并在 CI 加依赖边界断言（apps 不得直连引擎） |
| ~~**CVD 双套实现**~~（rev.3 删除） | —— | 不成立：`src/lib/cvd-sim.ts` 已是 13 行 re-export shim，实现单一在 `@cus/validation/accessibility/cvd.ts`；仅需 Phase 3B 加用例转发 |
| 二进制 base64 撑大上下文 | 一次取回大产物可挤占模型窗口 | 默认只回摘要，`includeBytes` 显式开启 + 512 KB 上限（§9） |
| external 依赖仓库 `node_modules` | 无法脱离仓库分发 | 本期接受；如需独立分发再评估全量 bundle |
| `.gitignore` 忽略 `tests/` 与 `dist/` | MCP 测试与产物不入库 | rev.3 已修：删除 `tests/` 忽略并入库（否则覆盖率回归无法阻止后继倒退）；`dist/` 继续忽略 |
| **`buildIccProfile` 内嵌 `new Date()`** | AC-13「逐字相等」跨时刻必然失败 | 增 `createdAt?: Date` 注入参（默认当前时间，页面行为不变）；测试注入固定时刻，或在断言中掩蔽头部 24..35 与 `cprt` 区 |
| **LUT/glTF/SVG 无生产级校验器** | `cus_artifact_validate` 无源可指 | Phase 3A 从 `tests/color-artifacts.test.ts` 断言反向提取 `validateCubeLut`/`validateGltf`/`validateSvg` 进 `@cus/export`，属受控新增（记 ADR-003） |

---

## 16. 验收标准

| 编号 | 验收项 | 要求 |
|---|---|---|
| AC-01 | 依赖边界 | `apps/mcp/package.json` 仅依赖 `@cus/application` + SDK + zod，无引擎包直连 |
| AC-02 | 只读 | 全部 tool `readOnlyHint: true`；无 fs / 网络 / 子进程 / env 调用 |
| AC-03 | 协议洁净 | stdout 无非协议输出；日志仅走 stderr |
| AC-04 | 输出契约 | 每个 tool 具备 `outputSchema` + `structuredContent` + 文本 `content` |
| AC-05 | 错误语义 | 领域错误返回 `isError` + `CUS.*` 错误码；未预期异常不致进程退出；无静默空结果 |
| AC-06 | 体积控制 | 不返回完整主题 / 报告；明细可过滤分页并标记 `truncated` |
| AC-07 | 句柄生命周期 | 未知 / 淘汰 `themeId` 返回专用错误码 `CUS.mcp.unknown-theme-id` |
| AC-08 | 测试覆盖 | 根 `tests/mcp` 覆盖 schema 一致性、适配层、in-process 集成、stdio 冒烟 |
| AC-09 | 仓库校验 | `pnpm typecheck` 与 `pnpm test` 全绿 |
| AC-10 | 宿主实测 | 至少一个目标宿主完成 `tools/list` + `tools/call` 成功链路 |
| AC-11 | **页面功能全覆盖** | §6.4 矩阵无「待新增」残留；`tools/list` 返回 27 个 tool；每项「不覆盖」均在 §6.8 有理由条目 |
| AC-12 | **无算法双副本** | §6.5 清单内的算法在 `packages/*` 内**只有一份实现**；app 层原文件只能是指向包实现的 re-export shim（无函数体），全仓无 `apps/mcp` → `apps/designer` 的 import。designer 直连引擎的收敛属 Phase 4，不阻塞本 AC |
| AC-13 | **产物等价** | 同一入参下，tool 输出（base64 解码后）与页面下载字节逐字相等（ICC 需注入 `createdAt` 或掩蔽时间戳区）；四类产物均通过各自的结构自检（含 Phase 3A 新写的 LUT/glTF/SVG validator） |
| AC-14 | **零行为回归** | Phase 3A 下沉前后页面行为一致：四类下载产物**逐字相等**（浏览器落盘 sha256 固化为常量断言，见 §18/F2）+ `/studio/library` 家族计数 oracle 一致（§18/F8 实测）；原 77 项单测（含 24 项工件结构测试）**断言内容零修改**（靠 re-export shim 保住相对 import 路径，允许 import 源指向 shim 或包）；性能闸门按 §18/F5 的口径执行（`pnpm bench:mcp` 的 p50/p95 + 绝对体积预算 + 源码不变量），基线见 `docs/mcp/PERFORMANCE_BASELINE.md` §5 |

---

## 17. rev.3 勘误记录（rev.2 的事实判断修正）

以下 9 项均为**阅读代码/实测纠正**，不是设计偏好变更。每条已落到正文对应章节，实施时以本表为准。

| # | rev.2 的说法 | 实测证据 | 修正位置 |
|---|---|---|---|
| E1 | CVD 存在双套实现，Phase 3A 需合并 | `apps/designer/src/lib/cvd-sim.ts` 全文 13 行、纯 re-export from `@cus/validation`；真实现在 `packages/validation/src/accessibility/cvd.ts` | §3 / §6.4-20 / §6.5 / §15 |
| E2 | `cvdType: protan \| deutan \| tritan` | 域类型 `CVDType = "normal" \| "protanopia" \| "deuteranopia" \| "tritanopia" \| "achromatopsia"`；页面另有 `lowlight`（`ContrastMatrixView.tsx:54/87/576`） | §6.6 / §6.7 / §8 |
| E3 | `.cube` 17³ ≈ 250 KB | python 按行宽核算为 ≈ 130 KB（base64 ≈ 173 KB）；33³ ≈ 948 KB | §9 |
| E4 | `sampleGamut` 上限 33（§6.6）与 `resolution > 25`（§6.7）自相矛盾 | 33³ 产物超 512 KB 上限，且真实 `displayOf` 带 64 次二分 → 统一为 **25** | §6.6 / §6.7 / §9 |
| E5 | `cus_artifact_validate` 输入上限 4 MiB | `packages/export/src/index.ts:20` `CONFIG_MAX_BYTES = 10 MB`；两处不一致会误拒合法输入 | §6.7 |
| E6 | 四类产物均有现成校验器可下沉 | `color-artifacts.ts` 只导出 `validateIccProfile`；LUT/glTF/SVG 校验仅以 `tests/color-artifacts.test.ts` 内联断言形式存在 | §6.4-27 / §6.5 / §15 |
| E7 | 家族归类/去重是现成纯函数 | `classify()` L55、`familyCounts` L133、去重均内嵌在 `components/ColorLibrary.tsx`（463 行） | §6.5 |
| E8 | 枚举可从包导入（隐含 application 已透出） | `packages/application/src/index.ts:78` 仅 `ExportFormat` / `ExportOptions`；缺 `NamingConvention` / `GamutPolicy` / `OutputOptions` / `SliceDefinition` / `CusDesignerState` / `CVDType` | §8 / Phase 3B |
| E9 | 「只搬家不改造」全项适用 | 除 E6/E7 外，`buildIccProfile:396` 的 `new Date()` 使 AC-13 定义上不可满足；`realMaxChroma` 缓存（`gamut-utils.ts:29-30`）下沉后成为全局可变态 | §6.5 / §15 / AC-13 |

另有两处仓库级前提修正：
- **`.gitignore:10` 包住了 `tests/`**，`git ls-files tests` 返回空 → 77 项单测（含 24 项工件结构测试）从未入库，CI `pnpm test` 实际面对 0 个测试文件。已删除该忽略并将 `tests/` 纳入版本控制，否则 AC-08/11/13 无可执行验收依据。
- **designer 直连引擎规模为 63 行 import**（非 rev.2 所写「6 包 28 处」）；因采用 re-export shim 下沉，它不再阻塞 MCP 交付，推至 Phase 4 独立 refactor。

## 18. rev.4 终态记录（实施后的证据回填）

本节只记「rev.3 当时的估计」与「实施后实测」的差异，正文的契约与红线不变。

| # | rev.3 的写法 | 实施后实测 | 影响 |
|---|---|---|---|
| F1 | designer 直连引擎「63 行 import」 | **92 行 / 46 个文件**（按 `from "@cus/<引擎包>"` 逐行统计，`src/lib/` shim 除外） | 棘轮基线取 92（`tests/mcp/dep-boundary.test.ts`）；规范化仍按 ADR-003 D-8 推迟 |
| F2 | `.cube` 17³ ≈ 130 KB（按行宽核算） | 浏览器真实落盘 **132 826 B**，且 sha256 与 tool 输出逐字相等 | §9 数字成立；等价性由 `tests/mcp/browser-artifact-equivalence.test.ts` 固化为常量断言 |
| F3 | 取消桥接「若 SDK 提供 signal 则做」 | SDK 2.5.0 在 `BaseContext.mcpReq` 暴露 `signal`；`generateTheme` 真实 p95 = 40.10 ms，但 `sampleGamut(25)` p95 = **320.13 ms**（初测 51.5 ms 是下界，偏差 6.2×） | 取消检查已下沉到 `sampleColorVolume` / `refineBoundary` / `sampleSlice` 的循环内，由 `tests/application-cancellation.test.ts` 守引擎行为；MCP 侧桥接（signal → `ctx.runOptions`）另由 `tests/mcp/cancellation.test.ts` 守行为 + 守 27 个 tool 的透传不变量 |
| F4 | `tools/list` = 27（目标值） | 实测 27（`pnpm smoke:mcp` 起真实 stdio 子进程 + `tests/mcp/coverage.test.ts` 对 §6.4 矩阵双向断言） | AC-11 闭合 |
| F5 | 闸门写作「`vitest bench` + 主 bundle 增量 < 5 KB」 | 仓库内不存在下沉前的绝对基线，改为 `pnpm bench:mcp` 的 p50/p95 + 绝对体积预算（server bundle < 800 KB）+ 源码不变量（数据不进主 barrel、shim 只剩 re-export） | 见 `docs/mcp/PERFORMANCE_BASELINE.md` §5 与 ADR-003 的口径偏离条目 |
| F6 | 测试规模「77 项单测」 | 现为 **17 files / 234 tests**（新增 MCP 回归组、取消行为、依赖边界、浏览器取证固化） | CI `pnpm test` 全量覆盖 |
| F7 | §6.4 / §6.6 把覆盖率用例写作 `measureGamutCoverage` | 实现名为 `measureCoverage`，内部包装 `@cus/color` 的同口径域函数 `measureGamutCoverage` | 两个同名函数会在 application barrel 里形成重名冲突（该 barrel 已同时透出 `@cus/color` 的类型与常量），§6.4-10 / §6.6 已按实现回写并注因 |
| F8 | AC-14 要求「下沉前后页面**截图**一致」 | 未建像素基线（仓库无视觉回归快照，ADR-000 的 e2e 目录随 `tests/` 一起丢失），改用更强的证据：四类下载件逐字相等 + 家族计数 chip 实测 `1920,102,445,485,390,107,152,31,18,190` + 两页 console 无新增告警 | 像素级基线属 e2e 恢复工作，不在本计划范围 |
| F9 | 预设导出被描述为「JSON / CSS 变量 / ASE」三种 | 页面只有两个动作：CSS 变量**复制**（`copyText(buildCss())`）与 JSON **下载**（`saveAs`）；全仓无 `.ase` 二进制写出实现（`ase-preset-colors.ts` 里的 ASE 只是数据来源命名） | `PRESET_EXPORT_FORMATS = ["css", "json"]`，不凭空承诺第三种格式（理由已写进 `packages/application/src/export-presets.ts` 顶部注释） |
