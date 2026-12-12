// Phase 3B 用例 `generateSemanticPalette`：语义色派生。
//
// 算法在 `@cus/semantic`（7 个子 Profile），本层仅桥接执行契约与错误规范化。
// 注意 `SEMANTIC_ROLES` 与 hue 常量的双份并存问题（core `SEMANTIC_HUES` 与
// palette `OK_SEMANTIC_HUES` 中心差约 5°）——本用例不改口径，原样转调。
//
// @experimental CUS-08-01 §7.4
import { createBrandProfile } from "@cus/color";
import { defaultSemanticProfile, generatePalette } from "@cus/palette";
import { evaluateSemanticColorDirtyZone, generateSemanticPalette } from "@cus/semantic";
import type {
  BrandInput,
  PaletteOptions,
  SemanticColor,
  SemanticPaletteRequest,
  SemanticRole,
  ThemeMode,
  V2SemanticProfile,
} from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 由品牌色 + 色板派生语义色集合（success / warning / danger / info）。 */
export function deriveSemanticPalette(
  request: SemanticPaletteRequest,
  options: UseCaseRunOptions = {},
): Result<SemanticColor[], CUSError> {
  return runGuarded("semantic", () => generateSemanticPalette(request), options);
}

/** 单个语义色的可序列化形态（`OklchColor` 已是纯数值三元组）。 */
export interface SemanticColorDTO {
  token: string;
  role: SemanticRole;
  source: string;
  oklch: { l: number; c: number; h: number };
  /** 脏区评估（`@cus/semantic` `evaluateSemanticColorDirtyZone`）。 */
  dirtyZone: { status: string; risk: number };
}

export interface SemanticPaletteDTO {
  brandHex: string;
  mode: ThemeMode;
  strategy: V2SemanticProfile["strategy"];
  colors: SemanticColorDTO[];
  /** 被脏区判定淘汰的色及其原因（§6.7 `rejected[]`，非凭空概念）。 */
  rejected: { token: string; role: SemanticRole; reasons: string[] }[];
  roleCounts: Record<string, number>;
}

export interface DeriveSemanticPaletteOptions {
  mode?: ThemeMode;
  strategy?: V2SemanticProfile["strategy"];
  /** 只返回指定角色；缺省返回全部（≤ 24）。 */
  roles?: readonly SemanticRole[];
  /** 透传给 `generatePalette` 的色板选项。 */
  paletteOptions?: PaletteOptions;
}

/**
 * 页面「语义色板」入口：由品牌输入一步派生语义色。
 *
 * 零算法 —— 只做 `createBrandProfile` → `generatePalette` → `generateSemanticPalette`
 * 的既有包函数编排，`rejected` 由 `evaluateSemanticColorDirtyZone` 的脏区结论派生。
 */
export function deriveSemanticPaletteForBrand(
  input: BrandInput,
  options: DeriveSemanticPaletteOptions = {},
  runOptions: UseCaseRunOptions = {},
): Result<SemanticPaletteDTO, CUSError> {
  return runGuarded(
    "semantic",
    (): SemanticPaletteDTO => {
      const profile = createBrandProfile(input);
      const strategy = options.strategy ?? defaultSemanticProfile().strategy;
      const mode: ThemeMode = options.mode ?? "light";
      const palette = generatePalette(profile.lch, options.paletteOptions ?? {});
      const generated = generateSemanticPalette({
        palette,
        semanticProfile: { strategy },
        context: { mode },
      });
      const wanted = options.roles && options.roles.length > 0 ? new Set(options.roles) : undefined;
      const colors: SemanticColorDTO[] = [];
      const rejected: SemanticPaletteDTO["rejected"] = [];
      const roleCounts: Record<string, number> = {};
      for (const color of generated) {
        if (wanted && !wanted.has(color.role)) continue;
        const dirty = evaluateSemanticColorDirtyZone(color);
        roleCounts[color.role] = (roleCounts[color.role] ?? 0) + 1;
        colors.push({
          token: color.token,
          role: color.role,
          source: color.source,
          oklch: { l: color.color.l, c: color.color.c, h: color.color.h },
          dirtyZone: { status: dirty.status, risk: dirty.risk },
        });
        if (dirty.status === "DIRTY") {
          rejected.push({ token: color.token, role: color.role, reasons: [...dirty.reasons] });
        }
      }
      return {
        brandHex: profile.hex,
        mode,
        strategy,
        colors,
        rejected,
        roleCounts,
      };
    },
    runOptions,
  );
}

/** 供调用方按既有 `SemanticPaletteRequest` 手工取用（不重复实现装配）。 */
export function buildSemanticPaletteRequest(
  input: BrandInput,
  options: DeriveSemanticPaletteOptions = {},
): SemanticPaletteRequest {
  const profile = createBrandProfile(input);
  const palette = generatePalette(profile.lch, options.paletteOptions ?? {});
  return {
    palette,
    semanticProfile: { strategy: options.strategy ?? defaultSemanticProfile().strategy },
    context: { mode: options.mode ?? "light" },
  };
}

export type { SemanticColor };
