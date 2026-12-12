# MCP 真实性能基线（Step 1.4 初测 + Step 5 真实路径复测）

本文件记录 §8（取消桥接是否必做）与 §9（采样/产物封顶参数）的**实测依据**，
而不是沿用 rev.2 文档的估算值。所有数据由 `pnpm bench:mcp`
（`apps/mcp/bench/baseline.ts`，`process.hrtime.bigint()` 计时）产出；
Step 5 起该脚本只 import `@cus/application`（依赖边界断言 `tests/mcp/dep-boundary.test.ts` 拦截），
因此下表数字即 tool 实际会付出的代价。

- 采集环境：Windows / Node v24.9.0 / 单进程无并发。
- 品牌锚点：`#06c1ae`（bench 固定入参，保证可复现）。
- 复现命令：`pnpm bench:mcp`

## 1. 用例耗时

### 1.1 Step 1.4 初测（bench 自建 `VolumeSamplerDeps`，为**下界**）

| 被测路径 | n | p50 | p95 |
|---|---|---|---|
| `generateTheme` | 25 | 33.74 ms | 49.14 ms |
| `buildCubeLut(size=17)` | 10 | 14.43 ms | 16.99 ms |
| `buildCubeLut(size=33)` | 4 | 73.25 ms | 94.32 ms |
| `sampleColorVolume(resolution=17)`（4 913 点） | 6 | 13.43 ms | 19.33 ms |
| `sampleColorVolume(resolution=25)`（15 625 点） | 6 | 42.37 ms | 51.50 ms |
| `sampleColorVolume(resolution=32)`（32 768 点） | 3 | 78.10 ms | 83.31 ms |
| `sampleColorVolume(resolution=33)`（35 937 点） | 3 | 78.38 ms | 83.15 ms |
| `realMaxChroma` × 1000（缓存命中态） | 8 | 0.42 ms | 0.58 ms |

### 1.2 Step 5 真实路径复测（`@cus/application` 用例 + `createVolumeSamplerDeps()`）

| 被测路径（tool 实际走的用例） | n | p50 | p95 |
|---|---|---|---|
| `generateTheme` | 25 | 25.15 ms | 40.10 ms |
| `buildColorArtifact(cube size=17)` | 8 | 9.19 ms | 15.20 ms |
| `buildColorArtifact(cube size=20)` | 8 | 17.50 ms | 26.88 ms |
| `buildColorArtifact(cube size=25)` | 4 | 48.43 ms | 52.20 ms |
| `sampleGamut(resolution=17)`（4 913 点） | 8 | 90.38 ms | **101.06 ms** |
| `sampleGamut(resolution=25)`（15 625 点） | 5 | 271.15 ms | **320.13 ms** |
| `gamutBoundary(l=0.6, hueStep=5)` | 8 | 0.05 ms | 0.28 ms |
| `boundaryMaxChroma` × 1000（缓存命中态） | 8 | 0.49 ms | 0.94 ms |

复测同时固化两条闸门行为：`buildColorArtifact({kind:"cube", size:33})` → `CUS.export.internal`（拒绝），
`sampleGamut({resolution:32})` → `CUS.gamut.internal`（32 768 点 > 20 000 预算）。

## 2. 产物体积

| 工件 | 字节 | §9 的 512 KB 闸门 |
|---|---|---|
| `.cube` 17³ | 132 826 B | 通过 |
| `.cube` 20³ | 216 175 B | 通过（= 建议上限 `CUBE_RECOMMENDED_MAX_SIZE`） |
| `.cube` 25³ | 422 050 B | 通过（= 硬上限 `CUBE_HARD_MAX_SIZE`） |
| `.cube` 33³ | **970 474 B** | **超（1.9×）—— 已被用例层直接拒绝，不再生成** |

结论修正 rev.2 的两处数字：`.cube` 17³ 实测 ≈130 KB（文档写 ≈250 KB），
33³ 实测 ≈948 KB；因此 **`cus_artifact_build` / `cus_gamut_sample` 的分辨率硬上限取 25**，
33 一律拒绝（既为体积也为耗时）。

## 3. 判定

1. **§8 取消桥接：必做（初测为「可选」，复测后升级）。**
   `generateTheme` p95 = 40.10 ms 仍远低于 300 ms 阈值，但真实路径的
   `sampleGamut(25)` p95 = **320.13 ms** 越过了文档设定的 200 ms 升级线（见 §4）。
   因此桥接不止是「把 `ctx.mcpReq.signal` 适配为 `UseCaseRunOptions.cancellation`」
   （SDK 2.5.0 确实在 `BaseContext.mcpReq` 上暴露 `AbortSignal`），还必须**下沉到引擎循环内**：
   `VolumeSampleConfig.shouldAbort` 使 `sampleColorVolume` 主循环（每 512 点）与
   `refineBoundary`（每 256 点）可中断，`sampleSlice` 逐行检查；
   `sampleGamut` / `sliceGamut` 把 `cancellation.aborted` 作钩子传入。
   行为回归由 `tests/application-cancellation.test.ts` 以轮询次数固化（循环内真中断，
   而非跑完再回报取消）；`tests/mcp/cancellation.test.ts` 再守 MCP 侧：「中途取消也回
   `CUS.execution.cancelled`」 + 「除 `cus_theme_get` 外 27 个 tool 均转发 `ctx.runOptions`」。
2. **Phase 3C 的采样类 tool 必须点数封顶。**
   真实路径下最慢的合法预算是 `sampleGamut(25)` ≈ 320 ms（超预算的 32³/33³ 已在
   用例层被拒），MCP 单进程没有页面的 Worker 卸载，故按 §9 保留
   `resolution³ ≤ 20 000` 的前置估算与循环内协作式取消两道闸。
3. **`realMaxChroma` 的模块级缓存会污染确定性。**
   1000 次调用仅 0.42 ms，说明结果几乎全部命中缓存 —— Step 3 下沉时必须
   提供清空/注入开关并把缓存键纳入主题代次，否则「同入参逐字相等」（AC-13）
   在跨会话场景下依赖缓存冷启动状态。

## 4. 乐观偏差的处置（原遗留项已关闭）

初测的 `bench/baseline.ts` 自建 `displayOf`，比页面真实实现少了 `mapOklchToGamut` 的
64 次二分回算，因此采样类耗时是**下界**。Step 5 已把 bench 改为走 `@cus/application`
用例（拿到页面同源的 `createVolumeSamplerDeps()`）并重测：

| 路径 | 初测 p95（下界） | 复测 p95（真实） | 倍数 |
|---|---|---|---|
| `resolution=17` | 19.33 ms | 101.06 ms | 5.2× |
| `resolution=25` | 51.50 ms | 320.13 ms | 6.2× |

即原估偏差达 5–6 倍，且 `sampleColorVolume(25)` 的 p95 已越过 200 ms，故按约定
**§8 取消桥接升级为必做**并在 ADR-003 记录（与上条共同构成两道闸：点数预算 ≤ 20 000 +
循环内协作式取消）。上限仍取 25 不下调：320 ms 对 stdio 一次请求可接受，
且宿主取消已能真中断；默认值保持 17（≈ 100 ms）。

## 5. 页面侧闸门（Step 3 双闸门的取证与口径偏离）

计划原文是「`vitest bench` + playwright 首屏计时：采样/下载类劣化 < 10%，主 bundle 增量 < 5 KB」。
但仓库内**不存在下沉前的绝对基线**（ADR-000 的护栏与测量记录因 `tests/` 长期被 gitignore 而丢失），
差值型闸门无法诚实回填，故本节改为「可复跑的绝对基线 + 源码级不变量」，并逐条说明口径偏离。

### 5.1 口径偏离

| 计划原文 | 实际闸门 | 理由 |
|---|---|---|
| `vitest bench` | `pnpm bench:mcp`（p50/p95，见 §1–§4） | 既有 harness 直出分位数并与 §9 的封顶参数对齐；再建一套 `*.bench.ts` 只会得到两种互不可比的测量口径 |
| 主 bundle 增量 < 5 KB | MCP server bundle 绝对预算 < 800 KB（`tests/mcp/phase1.test.ts`）+ 预设数据不进 `@cus/palette` 主 barrel 的源码断言（`tests/mcp/dep-boundary.test.ts`） | 没有可差的历史值；而该闸门真正要防的是「无条件吞 100 KB+ 数据」，这一点用源码不变量锁定比体积差更准 |

### 5.2 绝对基线（2026-12-12，production build + `vite preview` + Chromium）

`npx vite build` 输出 **937 modules**，产物只有一个 JS chunk —— 应用本来就未做任何 `dynamic import`
代码分割，属既有形态而非本轮下沉引入；因此「主 chunk 增量」在结构上等价于「全部代码增量」，
只能靠绝对值 + 不变量守。

| 指标 | 实测 |
|---|---|
| `assets/index-*.js` | 2 042.8 KB（gzip 590.78 kB） |
| `assets/index-*.css` | 90.80 KB（gzip 16.87 kB） |
| `apps/mcp/dist/server.js` | 560.7 KB（metafile total 2 077 054 B，SDK / zod external） |

首屏计时（每路径 3 轮，round 0 为冷缓存，其余为暖）：

| 路由 | 冷 FCP | 暖 FCP | 冷 DOMContentLoaded | 暖 load | 冷 TTFB |
|---|---|---|---|---|---|
| `/cus/studio/library` | 288 ms | 160 / 164 ms | 157 ms | 27 / 66 ms | 10 ms |
| `/cus/studio/gamut` | 192 ms | 144 / 160 ms | 59 ms | 20 / 22 ms | 2 ms |

采集入口已随文档入库：`playwright-cli run-code --filename=docs/mcp/first-paint.js`（先 `npx vite build`
再 `npx vite preview --port 4174`），它读 `performance.getEntriesByType("navigation" | "paint")` 并输出
3 轮 × 2 路由的原始 JSON。本表数字重跑一次得到暖缓存 FCP 132–188 ms，与表内同阶。控制台：
production 下唯一告警是 three.js 的 `THREE.Clock` 弃用提示（既有，与下沉无关），0 error。

### 5.3 采样 / 下载类在页面侧的表现

下载类四件（`buildColorArtifact`）p95 ≤ 52.2 ms，采样类 p95 = 101 ms（17³）/ 320 ms（25³）；
页面点击到落盘由 `FileSaver.saveAs` 承接，实测两类下载未造成可见阻塞（首屏与交互计时见 §5.2）。
