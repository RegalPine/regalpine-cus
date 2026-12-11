// CUS-04-03/05 · Phase 3.1 候选生成引擎（Generation）。
// 确定性：显式 seed → 同输入必得同候选集（CUS-04-05 §13.1）。产出候选色调结构 +
// 可解释指标，供 optimization 引擎消费；本模块不做「选择/评价」（职责分离，CUS-04-04 §17.3）。
// @experimental CUS-08-01 §7.4
import type { OklchColor } from "@cus/core";
import { createTonalStructure, type TonalMember, type TonalStructure } from "../../tonal/model";

/** mulberry32：小而确定、可复现的 PRNG（无外部依赖）。 */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GenerationInput {
  /** 品牌锚点（候选围绕其色相/彩度生成）。 */
  readonly brand: OklchColor;
  /** 生成的候选数量（N）。 */
  readonly count: number;
  /** 每个候选的明度层级数。 */
  readonly steps?: number;
  /** 明度采样范围（默认 0.12~0.97）。 */
  readonly lightnessRange?: readonly [number, number];
  /** 彩度包络峰值（相对 brand.c，默认 1）。 */
  readonly chromaScale?: number;
  /** 色相抖动幅度（度，默认 0 = 锁定品牌色相）。 */
  readonly hueJitter?: number;
  readonly idPrefix?: string;
}

export interface GeneratedTonalCandidate {
  readonly id: string;
  readonly structure: TonalStructure;
  /** 可解释指标（供优化目标引用；非单一评分）。 */
  readonly metrics: Record<string, number>;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const q = (v: number) => Math.round(v * 1e6) / 1e6;

/** 相邻明度步距均匀度：1 = 完全等距（跨度分布越均衡越高）。 */
function evenness(lightnesses: number[]): number {
  if (lightnesses.length < 3) return 1;
  const gaps: number[] = [];
  for (let i = 1; i < lightnesses.length; i++) gaps.push(lightnesses[i] - lightnesses[i - 1]);
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  if (mean <= 0) return 0;
  const variance = gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length;
  const cv = Math.sqrt(variance) / mean; // 变异系数
  return q(clamp(1 - cv, 0, 1));
}

/**
 * 确定性候选生成：以品牌锚点为核心，按 seed 抖动明度分布 / 彩度包络 / 可选色相漂移，
 * 产出 count 个候选色调结构。同 (input, seed) → 逐字节一致的候选集。
 */
export function generateTonalCandidates(input: GenerationInput, seed: number): GeneratedTonalCandidate[] {
  const rand = createSeededRandom(seed);
  const steps = Math.max(2, input.steps ?? 6);
  const [lmin, lmax] = input.lightnessRange ?? [0.12, 0.97];
  const chromaScale = input.chromaScale ?? 1;
  const hueJitter = input.hueJitter ?? 0;
  const prefix = input.idPrefix ?? "cand";

  const out: GeneratedTonalCandidate[] = [];
  for (let k = 0; k < input.count; k++) {
    // 每候选：在等距明度骨架上叠加轻微抖动，彩度走中明度峰值包络。
    const members: TonalMember[] = [];
    const lightnesses: number[] = [];
    for (let i = 0; i < steps; i++) {
      const base = lmin + ((lmax - lmin) * i) / (steps - 1);
      const jitter = (rand() - 0.5) * 0.04;
      const l = q(clamp(base + jitter, 0, 1));
      // 彩度包络：中明度最饱和，两端收敛（感知均匀近似）。
      const bell = 1 - Math.abs(l - 0.55) / 0.55;
      const c = q(clamp(input.brand.c * chromaScale * (0.35 + 0.65 * bell) * (0.9 + rand() * 0.2), 0, 0.4));
      const h = q(input.brand.h === null ? 0 : (input.brand.h + (rand() - 0.5) * hueJitter + 360) % 360);
      lightnesses.push(l);
      members.push({ id: `${prefix}-${k}-${i}`, step: Math.round(l * 1000), role: "generated", oklch: { l, c, h } });
    }
    const structure = createTonalStructure({ id: `${prefix}-${k}`, members });
    const chromaValues = members.map((m) => m.oklch.c);
    const span = lightnesses[lightnesses.length - 1] - lightnesses[0];
    const avgChroma = chromaValues.reduce((a, b) => a + b, 0) / chromaValues.length;
    out.push({
      id: `${prefix}-${k}`,
      structure,
      metrics: {
        span: q(span),
        evenness: evenness(lightnesses),
        avgChroma: q(avgChroma),
        chromaPeak: q(Math.max(...chromaValues)),
      },
    });
  }
  return out;
}
