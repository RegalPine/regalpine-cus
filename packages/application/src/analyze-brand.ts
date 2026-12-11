// CUS-00-03 §16 阶段四 / CUS-08-02 §4.2：用例 `analyzeBrand`。
// 编排 `@cus/color` 的品牌画像构建，零算法，返回 Result（错误不跨包边界）。
//
// @experimental CUS-08-01 §7.4
import type { BrandInput, BrandProfile } from "@cus/core";
import { createBrandProfile } from "@cus/color";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** 从品牌输入解析标准化色彩画像（hex/rgb/oklch/lab/lch/xyz + 上下文）。 */
export function analyzeBrand(
  input: BrandInput,
  options: UseCaseRunOptions = {},
): Result<BrandProfile, CUSError> {
  return runGuarded("color", () => createBrandProfile(input), options);
}
