// Phase 3B 用例 `measureGamutCoverage`：Token 集合的 sRGB / Display P3 覆盖率。
//
// 统计口径已下沉到 `@cus/color/gamut-map` 的 `measureGamutCoverage`
// （ExportCenterView 的 gamutStats 已改为消费同一函数），本层仅加取消契约。
//
// @experimental CUS-08-01 §7.4
import { isColorInGamut, measureGamutCoverage } from "@cus/color";
import type { GamutCoverageStats } from "@cus/color";
import type { V2Color } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface GamutCoverageResult extends GamutCoverageStats {
  /** 逐 Token 的域内标记，供宿主定位越界项（不额外做一次判定）。 */
  outOfSrgbNames: string[];
}

export interface CoverageEntry {
  name: string;
  color: V2Color;
}

/**
 * 计算覆盖率。入参为 `{ name, color }` 列表（页面 useTokenList 的形状），
 * 越界 Token 名称一并返回以便宿主直接定位问题项。
 */
export function measureCoverage(
  entries: readonly CoverageEntry[],
  options: UseCaseRunOptions = {},
): Result<GamutCoverageResult, CUSError> {
  return runGuarded(
    "gamut",
    () => {
      const stats = measureGamutCoverage(entries.map((e) => e.color));
      const outOfSrgbNames = entries
        .filter((e) => !isColorInGamut(e.color, "srgb"))
        .map((e) => e.name);
      return { ...stats, outOfSrgbNames };
    },
    options,
  );
}
