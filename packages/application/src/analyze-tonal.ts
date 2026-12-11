// CUS-07-02 §5/§17：色调层次分析用例（Application 编排，零算法）。
//
// 严格保持 Range / Distribution / Proportion 三项独立输出（CUS-07-02 §5 明示三者不可合并为
// 单一明度直方图），并额外给出 Tonal Hierarchy——层级排序结合语义角色而非仅按明度排列。
// 分析算法全部来自 @cus/palette，本层只做对象构造与 DTO 投影。
//
// @experimental CUS-08-01 §7.4
import type { GeneratedTheme, OklchColor, ThemeMode, ThemeTokens } from "@cus/core";
import { colorDesign } from "@cus/color";
import {
  analyzeTonalStructure,
  collectTonalWeights,
  createTonalStructuresFromPalette,
  type TonalAnalysisResult,
  type TonalStructure,
} from "@cus/palette";
import type { ColorDTO, TonalProfileDTO } from "@cus/theme-schema";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 单个分析对象：结构 + 三项独立分析 + 面积权重来源。 */
export interface TonalAnalysisEntry {
  id: string;
  role: string;
  mode?: ThemeMode;
  structure: TonalStructure;
  analysis: TonalAnalysisResult;
  /** 本对象使用的成员面积权重（CUS-02-04 输入，可被真实测量覆盖）。 */
  weights: Record<string, number>;
}

/**
 * 层次层级条目（CUS-07-02 §5 Tonal Hierarchy）。
 * `rank` 由语义角色分组优先、组内按明度排序得出，因此同明度但角色不同的令牌
 * 会落在不同层级——这正是「不得只按明度排序」要求的落地。
 */
export interface TonalHierarchyEntry {
  tokenId: string;
  role: string;
  /** 语义角色分组（surface/text/border/action/feedback/other）。 */
  group: string;
  lightness: number;
  oklch: OklchColor;
  rank: number;
}

export interface TonalProfileView {
  mode: ThemeMode;
  entries: TonalAnalysisEntry[];
  /** 以分析对象 id 为键的 DTO 投影（供 Studio/导出复用）。 */
  profiles: Record<string, TonalProfileDTO>;
  hierarchy: TonalHierarchyEntry[];
}

const toColorDTO = (oklch: OklchColor): ColorDTO => ({
  oklch,
  sourceSpace: "oklch",
});

/** 语义角色 → 层级分组（CUS-05-03 角色语义，非任意划分）。 */
const roleGroup = (key: string): string => {
  const prefix = key.split(".")[0];
  if (prefix === "surface" || prefix === "background") return "surface";
  if (prefix === "text") return "text";
  if (prefix === "border") return "border";
  if (prefix === "action" || prefix === "primary" || prefix === "accent") return "action";
  if (prefix === "feedback" || prefix === "success" || prefix === "warning" || prefix === "danger" || prefix === "info")
    return "feedback";
  return "other";
};

/** 分组优先序：背景层在最下，文本/动作层在上，反馈类最后（视觉深度语义）。 */
const GROUP_ORDER = ["surface", "border", "text", "action", "feedback", "other"];

/** 投影为跨包 DTO：Range / Distribution / Proportion 分开承载。 */
export function toTonalProfileDTO(
  structure: TonalStructure,
  analysis: TonalAnalysisResult,
): TonalProfileDTO {
  return {
    members: structure.members.map((m) => ({
      id: m.id,
      ...(m.role !== undefined ? { role: m.role } : {}),
      ...(m.step !== undefined ? { step: m.step } : {}),
      color: toColorDTO(m.oklch),
    })),
    range: {
      minLightness: analysis.range.minLightness,
      maxLightness: analysis.range.maxLightness,
      span: analysis.range.span,
    },
    distribution: {
      buckets: [...analysis.distribution.buckets],
      counts: [...analysis.distribution.counts],
    },
    proportion: {
      ratios: { ...analysis.proportion.ratios },
      normalized:
        Object.values(analysis.proportion.ratios).reduce((a, b) => a + b, 0) <= 1 + 1e-6,
    },
  };
}

/** 由主题令牌构造层级视图（语义角色分组 + 组内明度排序）。 */
export function buildTonalHierarchy(
  tokens: ThemeTokens,
  mode: ThemeMode,
): TonalHierarchyEntry[] {
  const rows: Array<Omit<TonalHierarchyEntry, "rank">> = [];
  for (const [key, token] of Object.entries(tokens.semantic)) {
    const color = tokens.primitive[token.ref] ?? tokens.primitive[key];
    if (!color) continue;
    const design = colorDesign(color);
    rows.push({
      tokenId: key,
      role: token.role ?? key,
      group: roleGroup(key),
      lightness: design.l,
      oklch: { l: design.l, c: design.c ?? 0, h: design.h ?? 0 },
    });
  }
  // 明度方向随模式翻转：亮色模式背景更亮，暗色模式背景更暗，层级序号始终自下而上。
  const ascending = mode === "light";
  rows.sort((a, b) => {
    const byGroup = GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group);
    if (byGroup !== 0) return byGroup;
    return ascending ? a.lightness - b.lightness : b.lightness - a.lightness;
  });
  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
}

/**
 * 分析主题的色调层次。palette 缺失时抛错由 Result 表达（不静默返回空视图）。
 */
export function analyzeTonalProfile(
  input: GeneratedTheme,
  options: { mode?: ThemeMode; weights?: Readonly<Record<string, number>> } = {},
  run: UseCaseRunOptions = {},
): Result<TonalProfileView, CUSError> {
  return runGuarded("tonal", () => {
    const mode: ThemeMode = options.mode ?? (input.theme.light ? "light" : "dark");
    const palette = input.palette;
    if (!palette) throw new Error("主题缺少 palette，无法进行色调分析");
    const structures = createTonalStructuresFromPalette(palette, mode);
    if (!structures.length) throw new Error("调色板未产出任何可分析的色调层次结构");
    const entries: TonalAnalysisEntry[] = structures.map((structure) => {
      const weights = collectTonalWeights([structure], options.weights);
      return {
        id: structure.id,
        role: structure.members[0]?.role ?? structure.id,
        mode: structure.mode,
        structure,
        analysis: analyzeTonalStructure(structure, { weights }),
        weights,
      };
    });
    const profiles: Record<string, TonalProfileDTO> = {};
    for (const entry of entries) {
      profiles[entry.id] = toTonalProfileDTO(entry.structure, entry.analysis);
    }
    const tokens = input.theme[mode];
    return {
      mode,
      entries,
      profiles,
      hierarchy: tokens
        ? buildTonalHierarchy(tokens, mode)
        : [],
    };
  }, run);
}
