# ADR-003 · MCP 能力以独立 stdio Server 暴露 @cus/application 用例

- 状态：Accepted（27 个 tool 已注册并跑通 stdio 冒烟）
- 日期：2026-12-12
- 依据：CUS-08-02 §3.4 / §10 / §16、CUS-00-03 §16 阶段四、`docs/mcp/ARCHITECTURE.md`（rev.3）、实施计划《CUS MCP 页面功能全覆盖》D-1…D-8
- 关联：`apps/mcp/`、`packages/application/src/`、`docs/mcp/PERFORMANCE_BASELINE.md`、`tests/mcp/`、ADR-000（`tests/` 未入库遗留项）

## 背景

目标口径是**页面功能全覆盖**：`/studio/*` 的 32 项能力全部可由 MCP 调用，`tools/list` = 27 个 tool、无「待新增」残留。三条硬约束决定了本 ADR 的形态：

1. MCP server 是宿主拉起的**单进程 stdio 子进程**（§1.2）：无 fs、无网络、无子进程、无 env 读取；stdout 只能承载 JSON-RPC 帧。
2. 分层红线（§7.2 / §8）：`apps/*` 只允许调 `@cus/application`；枚举与算法必须单一来源，MCP 侧不得复刻。
3. 页面能下载四类色彩工件（`.cube` / `.gltf` / `.svg` / `.icc`），而 MCP 不能写盘。

另有一条本 ADR 必须交代的历史事实：ADR-000 曾交付 `tests/baseline/dep-boundary.test.ts` 等 4 套护栏，但因 `tests/` 长期被 `.gitignore` 忽略而**从未入库**，当前工作区已不存在（`pnpm test:baseline` 因此指向 17 个空目录、必然失败）。本批已删除该忽略项并把测试纳入版本管理，同时把 `test:baseline` 改指现存的 6 个根级套件。

## 决策

### D-1 工件以 base64 + 摘要交付，不开放写盘

`cus_artifact_build` 默认只回 `{fileName, mimeType, size, summary}`；`includeBytes=true` 才附 base64，统一 512 KB 硬上限（超限报 `CUS.mcp.response-too-large`），并按 kind 给软建议（`.cube` 建议 `size ≤ 20`、`≥ 25` 直接拒绝）。曾考虑的 `outputPath` 方案被否：它要同步改写 §1.2 与 §10 的安全边界，且宿主落盘比 server 落盘更易审计。

为承接这一点，另加 `(kind, space, resolution, strategy, sliceL)` → bytes 的 LRU 去重缓存（≤ 16 条 / 累计 ≤ 8 MB），命中返回 `cached: true` 且**不再重复带字节**。

### D-2 算法下沉只做 Phase 3C 的前置，且用 re-export shim 过渡

原架构文档 §14 要求「3A 下沉最先」。实测发现 Phase 1+2 的 12 个 tool 不依赖任何下沉，故顺序改为：骨架 → 12 tool → 下沉 → 15 用例 → 剩余 15 tool。理由是用最小失败面先证明 SDK 握手、esbuild 产物可运行、stdout 洁净这三件事，把最脆弱的 `packages/*` 改动往后排。

下沉采用「包内新建唯一实现 + app 层保留 `export * from` 转发」，而非删文件改 import：`apps/designer/src/lib/*.ts` 与 `src/data/*.ts` 保留为 shim，从而 `tests/color-artifacts.test.ts` 的相对 import 与页面调用点零改动（AC-14「测试断言内容零修改」）。shim 是转发不是第二份算法体，AC-12「无双副本」仍成立。

### Step 3 的三处受控改造（偏离「只搬家不改造」，逐项记录）

1. **确定性时钟**：`buildIccProfile` 原在函数内 `new Date()`（写入 ICC 头 24..35 与 `cprt`），改为可选注入参 `createdAt?: Date`（缺省仍 `new Date()`，页面行为不变）。不加则 AC-13「同入参逐字相等」在定义上不可能成立。等价测试同时反向证明「不注入时钟则字节随时刻变化」，避免断言沦为空转。
2. **校验器属新增而非搬家**：生产代码原本只有 `validateIccProfile`；`validateCubeLut` / `validateGltf` / `validateSvg` 只存在于 `tests/color-artifacts.test.ts` 的内联断言。本批把它们反向提取进 `@cus/export` 作为生产代码，使 `cus_artifact_validate` 有源可依。
3. **缓存可治理**：`realMaxChroma` 的模块级 `maxChromaCache` 下沉后成为跨调用可变态，改为 `createMaxChromaCache(limit)` + `defaultMaxChromaCache` + `clearMaxChromaCache()`，并可逐调用注入；缓存键纳入主题代次。基线实测 1000 次查询仅 0.49 ms（几乎全命中），说明不治理就会让确定性依赖缓存冷启动状态。

### 复测暴露的额外受控改造（原计划未列，属实现期发现）

| 项 | 触发原因 |
|---|---|
| `VolumeSampleConfig.shouldAbort` + `sampleSlice` 取消钩子 | §取消桥接一节，真实路径耗时是初测的 5–6 倍 |
| `validateArtifact` 对文本类工件先解 base64 | 应用层把 base64 原样交给校验器，`.cube` 必然假报「缺 LUT_3D_SIZE」 |
| `paginate.truncated` 改口径为「仍有未交出条目」 | 尾帧 `truncated: true` 与 `nextOffset: null` 自相矛盾，会诱导宿主多起一次空请求 |
| `buildBoundarySvg` / `classifyFamily` / `dedupePresets` 从组件与视图内联抽为纯函数 | 页面 463 行的 `ColorLibrary.tsx` 与 `GamutVolumeView.tsx` 把归类/去重/SVG 拼接全内嵌，MCP 无源可依 |
| 家族归类以 1920 色的家族计数（和=1920）作等价 oracle | 组件内实现无法直接复用，抽取后必须证明语义未漂移 |

### D-4 枚举单一来源 + 红线机械扫描

tool 的 zod schema 一律 `import` 枚举/常量自 `@cus/application`（为此先补透出 `NamingConvention`/`GamutPolicy`/`OutputOptions`/`SliceDefinition`/`CVDType`/`CusDesignerState`/`MappingStrategy`/`GamutKey` 等）。`apps/mcp` 仅保留 `tools/gamut-map.ts` 的 `source: z.enum(["colors","theme","design"])` —— 它是 tool 自有的入参判别式，不存在于领域模型。

为了让红线可执行而不是一句承诺，`tests/mcp/schemas.test.ts` 直接读源码扫描 `apps/mcp/src/**`：禁 `z.enum([字面量])`（白名单外）、禁 `as "字面量"` 联合断言（改为从域类型派生，如 `SliceDefinition["axis"]`、`VolumeSampleConfig["gamut"]`、`DeriveSemanticPaletteOptions["strategy"]`、`ThemeMode`）、禁 `node:fs|child_process|process.env|fetch(|require(`。首扫命中 5 处字面量，已全部改为派生形式。

### D-7 `lowlight` 纳入枚举但显式标 `simulated: false`

域类型是 5 值 `CVDType`，页面另有 `lowlight`（走 CSS filter，非矩阵模拟）。§8 原文写的 `protan|deutan|tritan` 与域不符且漏 3 值，故 tool 枚举取 6 值全量；`lowlight` 返回 `{ cssFilter, simulated: false }`，不用矩阵冒充模拟。

### 取消桥接：从「可选」升级为「必做」

- Step 1.1 实测确认 SDK 2.5.0 在 `BaseContext.mcpReq` 上暴露 `signal: AbortSignal`，`defineTool` 已把它适配为 `UseCaseRunOptions.cancellation`。
- Step 1.4 初测 `generateTheme` p95 = 49 ms → 判「可选」。但初测的 bench 自建 `displayOf`，少了页面真实实现的 `mapOklchToGamut` 64 次二分回算，是**下界**。
- Step 5 把 bench 改为只 import `@cus/application`（顺带修掉一处依赖边界违规）后复测：`sampleGamut(25)` p95 = **320.13 ms**、`sampleGamut(17)` p95 = 101.06 ms，越过文档设定的 200 ms 升级线。
- 结论：仅靠「跑完后在出口检查信号」不算取消能力。已把检查下沉到引擎循环：`sampleColorVolume` 主循环每 512 点、`refineBoundary` 每 256 点、`sampleSlice` 逐行轮询 `shouldAbort`，中止即抛错并由 `runGuarded` 归一为 `CUS.execution.cancelled`；`sampleSlice` 明确**不返回半填充缓冲**。由 `tests/application-cancellation.test.ts` 用「取消位读取次数」固化循环内真中断（全量遍历 ≥ 25 次、命中后 ≤ 6 次）。
- 点数封顶（`resolution³ ≤ 20 000`，上限 25）作为第二道闸保留，两者互为兜底。曾考虑的 `progress` 通知未实现——不凭空承诺 SDK 侧未验证的能力。
- MCP 侧的桥接本身另有 `tests/mcp/cancellation.test.ts` 守两道：① 行为——用 Proxy 包真实 `AbortSignal` 统计 `aborted` 读取次数，第 3 次读取才 `abort()`，因此「预先取消」与「执行中途取消」都必须回 `CUS.execution.cancelled`（快照式实现会在这一条退化成永不取消）；② 不变量——按 `TOOL_NAMES` 反推 `cus_<域>_<动作>` → `<域>-<动作>.ts`，断言除纯读会话的 `cus_theme_get` 外 27 个 tool 全部转发 `ctx.runOptions`，且 `cancellation` 字面量只允许出现在 `define-tool.ts`。行为断言只覆盖被点到的 tool，新增 tool 忘了透传信号时是这条机械检查先红。

### D-8 designer 直连 import 的规范化推迟为独立 refactor，本轮先上棘轮闸门

实测 `apps/designer/src`（除 `src/lib/` shim）有 **92 处**、46 个文件直连引擎包。把它们一次性改走 `@cus/application` 需要把应用层扩成再导出中枢（`renderColor`/`colorDesign`/`parseHex`/`buildCubeLut`/`STEPS`/`generateOklchPalette` …），与 MCP 交付无关且失败面大，故按 D-8 推迟。

但「推迟」不等于「不设防」：`tests/mcp/dep-boundary.test.ts` 分三档拦截——`apps/mcp/src` 白名单硬闸（只允许 `@cus/application`、`@modelcontextprotocol/*`、`zod`、相对路径）、`apps/mcp/bench` 禁引擎包、designer 以基线 92 做**只降不升**的棘轮。完成规范化后把基线改成 0，而不是删断言。

### Step 3 性能闸门的口径偏离（无历史基线可用）

计划要「`vitest bench` + 首屏计时：劣化 < 10%、主 bundle 增量 < 5 KB」，但仓库内不存在下沉前的绝对值（ADR-000 的测量记录随 `tests/` 一起丢了），差值型闸门无法事后回填。改为两条可执行的结论：① 计时闸门走已有的 `pnpm bench:mcp`（直出 p50/p95并与 §9 封顶参数对齐），不另建 `*.bench.ts` 以免两套口径互不可比；② 体积闸门改为绝对预算（`dist/server.js` < 800 KB，实测 560.7 KB）+ 源码不变量（预设数据不得进 `@cus/palette` 主 barrel、app 层 5 个 shim 只能是纯 re-export）。实测基线与首屏计时的完整记录见 `docs/mcp/PERFORMANCE_BASELINE.md` §5。

## 后果

- **交付面**：`tools/list` = 27，`apps/mcp/dist/server.js` ≈ 560 KB（metafile total 2 077 054 B，SDK 与 zod external），stdio 冒烟 `pnpm smoke:mcp` 双路径通过（官方 client 验语义链路 + 裸进程逐行 `JSON.parse` 验 stdout 洁净）。
- **CI 接线**：`quality.yml` 新增 MCP bundle 构建、stdio 冒烟、MCP 回归组（覆盖矩阵 / 契约扫描 / 工件等价 / 适配层 / 依赖边界）；`test:baseline` 改指现存套件。
- **测试**：`pnpm test` = **17 files / 234 tests** 全绿（本轮新增 `tests/application-cancellation.test.ts`、`tests/mcp/dep-boundary.test.ts`、`tests/mcp/browser-artifact-equivalence.test.ts`、`tests/mcp/cancellation.test.ts`）。
- **浏览器取证已闭合**（Step 3 双闸门的页面侧）：dev server 下 `/cus/studio/gamut`（brand `#2457C5`、srgb、策略 0、sliceL 0.65）的四个下载按钮真实落盘 132 826 / 6 700 / 56 628 / 2 007 B，与 tool 输出**逐字节全等**（ICC 按 D-5 注入取证帧的头部时刻 2026-12-12T07:01:36Z，`firstDiff = -1`）；`/cus/studio/library` 的色系 chip 实测计数 `1920,102,445,485,390,107,152,31,18,190` 与抽取前的组件内联语义一致（和 = 1920）；两页 console 无新增 error / warning 类别。
- **取证带出的真实缺陷**：重建 `dist/server.js` 后 `tests/mcp/phase1.test.ts` 才暴露它仍在拿 Phase 1+2 的 12 项比全量列表——即 Step 5 验收时跑的是陈旧产物。已改为断言「stdio 列表 ≡ 源码注册表 `TOOL_NAMES`」，陈旧产物不再能静默通过。
- **未闭合项**：designer 92 处直连 import 的规范化（棘轮已锁死不再增长）；`.github` 工作流需在有 push 的环境实跑一次，本地只能保证每条命令逐条通过。

## 被否方案

- **允许 tool 写盘（`outputPath`）**：要同步改 §1.2 / §10 安全边界，且审计面更差。
- **在 `apps/mcp` 复刻算法或枚举**：最快但必然漂移（上批「映射策略 2 恒零」即两份实现所致），改用红线扫描 + 覆盖率矩阵 + 等价测试三重拦截。
- **一次性删 `apps/designer/src/lib/*` 并改 63+ 处 import**：会产生改 20+ 文件才能编译通过的巨型提交，无中间回滚点。
- **`.gitignore` 维持现状、MCP 测试只留本地**：等于 AC-11 覆盖率回归无法阻断倒退，且重演 ADR-000 护栏丢失。
- **沿用 §8 的 `protan|deutan|tritan` 三值枚举**：覆盖面小于页面，直接违反 AC-11。
- **采样上限沿用 33**：33³ 文本 ≈ 948 KB 破 512 KB，且真实耗时逼近 1 s。
- **只加 `resolution` 封顶、不做循环内取消**：复测后 25³ 已达 320 ms，且宿主取消只能在跑完后生效，等于空承诺。
