// Step 1.4 真实性能基线 + Step 5 真实路径复测（测量专用 harness，不进 server bundle）
//
// 目的：为 §9 的封顶参数与 §8 的取消桥接必要性提供实测依据，而不是沿用文档估算。
// 用法：`pnpm bench:mcp`（内部先 esbuild 打包再 node 执行）。
//
// 为什么只 import `@cus/application`：
// 1. 依赖边界断言（`tests/mcp/dep-boundary.test.ts`）禁止 apps/mcp 直连引擎包；
// 2. `docs/mcp/PERFORMANCE_BASELINE.md` §4 记录的已知偏差是「bench 的 displayOf 少了
//    mapOklchToGamut 的 64 次二分回算，因此采样耗时是下界」——走用例路径即拿到页面同源的
//    `createVolumeSamplerDeps()`，复测数字才是 tool 实际会付出的代价。
import {
  boundaryMaxChroma,
  buildColorArtifact,
  estimateVolumePoints,
  gamutBoundary,
  generateTheme,
  sampleGamut,
  type ColorArtifactDTO,
  type GamutSampleResult,
} from "@cus/application";

const BRAND = "#06c1ae";

function percentile(samples: readonly number[], p: number): number {
  if (samples.length === 0) return Number.NaN;
  const sorted = [...samples].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
}

function report(label: string, samples: number[], extra: Record<string, unknown> = {}): void {
  const ms = samples.map((v) => v);
  console.error(
    `${label}: n=${ms.length} p50=${percentile(ms, 50).toFixed(2)}ms p95=${percentile(ms, 95).toFixed(2)}ms`,
    extra,
  );
}

async function measure(label: string, runs: number, fn: () => unknown): Promise<number[]> {
  const samples: number[] = [];
  // 首帧 warm：V8 分层编译会让第一次调用明显偏高，混入 p50 会低估真实分布。
  fn();
  for (let i = 0; i < runs; i += 1) {
    const t0 = process.hrtime.bigint();
    fn();
    samples.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  report(label, samples);
  return samples;
}

// ── 1. generateTheme（决定 §8 取消桥接是「可选」还是「必做」）
const theme = generateTheme(BRAND, {});
if (!theme.ok) throw new Error(`generateTheme 失败：${theme.error.code} ${theme.error.message}`);
const themeSamples = await measure("generateTheme", 25, () => {
  const r = generateTheme(BRAND, { darkMode: true, chroma: "balanced" });
  if (!r.ok) throw new Error(r.error.code);
  return r.value;
});

// ── 2. cus_artifact_build 的 `.cube` 路径（决定 size 软建议与 512 KB 上限冲突点）
let cubeBytes = new Map<number, number>();
for (const size of [17, 20, 25]) {
  let bytes = 0;
  await measure(`buildColorArtifact(cube size=${size})`, size === 25 ? 4 : 8, () => {
    const r = buildColorArtifact({
      kind: "cube",
      source: "srgb",
      target: "display-p3",
      strategy: 2,
      title: `BASELINE-${size}`,
      size,
    });
    if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
    bytes = (r.value as ColorArtifactDTO).size;
    return r.value;
  });
  cubeBytes.set(size, bytes);
  console.error(`  cube ${size}^3 = ${bytes} B (512KB gate=${bytes > 512 * 1024})`);
}
// 33³ 不再只是「慢」，而是被硬上限拒绝——把拒绝码也记进基线，作为 §9 闸门的可回归证据。
const rejectedCube = buildColorArtifact({ kind: "cube", size: 33 });
console.error(`  cube size=33 → ${rejectedCube.ok ? "ACCEPTED(意外)" : `rejected ${rejectedCube.error.code}`}`);

// ── 3. cus_gamut_sample 的采样路径（决定 resolution 上限是否够用）
let sampleP95 = new Map<number, number>();
for (const resolution of [17, 25]) {
  let points = 0;
  const samples = await measure(`sampleGamut(resolution=${resolution})`, resolution === 25 ? 5 : 8, () => {
    const r = sampleGamut({ resolution, adaptive: false });
    if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
    points = (r.value as GamutSampleResult).pointCount;
    return r.value;
  });
  sampleP95.set(resolution, percentile(samples, 95));
  console.error(
    `  points=${points} estimated=${estimateVolumePoints({ resolution, adaptive: false })} p95=${percentile(samples, 95).toFixed(1)}ms`,
  );
}
const rejectedSample = sampleGamut({ resolution: 32, adaptive: false });
console.error(
  `  sample resolution=32 → ${rejectedSample.ok ? "ACCEPTED(意外)" : `rejected ${rejectedSample.error.code}`}（estimated=${estimateVolumePoints({ resolution: 32, adaptive: false })}）`,
);

// ── 4. cus_gamut_boundary 的逐 5° 采样 + 色度查询（页面 GamutVolumeView 同源逻辑）
const boundarySamples = await measure("gamutBoundary(l=0.6, hueStep=5)", 8, () => {
  const r = gamutBoundary(0.6, "srgb", { hueStep: 5 });
  if (!r.ok) throw new Error(r.error.code);
  return r.value;
});
await measure("boundaryMaxChroma x1000", 8, () => {
  let acc = 0;
  for (let i = 0; i < 1000; i += 1) {
    const r = boundaryMaxChroma((i % 95) + 2, (i * 37) % 360, "srgb");
    if (r.ok) acc += r.value;
  }
  return acc;
});

const sample25P95 = sampleP95.get(25) ?? Number.NaN;
console.error(
  JSON.stringify(
    {
      generateThemeP50Ms: Number(percentile(themeSamples, 50).toFixed(2)),
      generateThemeP95Ms: Number(percentile(themeSamples, 95).toFixed(2)),
      cubeBytes17: cubeBytes.get(17) ?? 0,
      cubeBytes25: cubeBytes.get(25) ?? 0,
      cubeSize33Rejected: !rejectedCube.ok,
      sample17P95Ms: Number((sampleP95.get(17) ?? Number.NaN).toFixed(2)),
      sample25P95Ms: Number(sample25P95.toFixed(2)),
      sample32Rejected: !rejectedSample.ok,
      gamutBoundaryP95Ms: Number(percentile(boundarySamples, 95).toFixed(2)),
      // §8 判定：generateTheme > 300 ms 或真实采样 25³ > 200 ms → 取消桥接升级为必做。
      cancellationRequired: percentile(themeSamples, 95) > 300 || sample25P95 > 200,
    },
    null,
    2,
  ),
);
