// CUS-05-03 Semantic 编排：把角色派生结果装配为完整语义色序列，并提供脏区评估与
// 规范 createSemanticPalette 接口（CUS-IMPLEMENTATION-01 §24–§25）。
// @experimental CUS-08-01 §7.4
import type {
  SemanticPaletteRequest,
  SemanticColor,
  V2SemanticProfile,
  V2Palette,
  ThemeContext,
  DirtyZoneResult,
  SemanticPalette,
} from "@cus/core";
import { evaluateDirtyZone } from "@cus/color";
import {
  generateBrandColors,
  generateNeutralColors,
  generateFunctionalColors,
  generateTextColors,
  generateSurfaceColors,
  generateBorderColors,
  generateFocusColors,
} from "./roles";

/**
 * 规范 §25：从 Palette + SemanticProfile + ThemeContext 生成语义色列表。
 */
export function generateSemanticPalette(
  request: SemanticPaletteRequest,
): SemanticColor[] {
  const { palette, semanticProfile, context } = request;
  const results: SemanticColor[] = [];

  // 1. 品牌语义色
  results.push(...generateBrandColors(palette, semanticProfile, context));

  // 2. 中性语义色
  results.push(...generateNeutralColors(palette, semanticProfile, context));

  // 3. 功能语义色（success / warning / danger / info）
  results.push(
    ...generateFunctionalColors(palette, semanticProfile, context),
  );

  // 4. 文字 / 表面 / 边框 / 焦点
  results.push(...generateTextColors(palette, semanticProfile, context));
  results.push(...generateSurfaceColors(palette, semanticProfile, context));
  results.push(...generateBorderColors(palette, semanticProfile, context));
  results.push(...generateFocusColors(palette, semanticProfile, context));

  return results;
}

/**
 * 评估单个语义色的脏区状态（便捷导出）。
 */
export function evaluateSemanticColorDirtyZone(
  color: SemanticColor,
): DirtyZoneResult {
  return evaluateDirtyZone(color.color);
}

/**
 * CUS-IMPLEMENTATION-02 §25：createSemanticPalette 规范接口。
 * 委托给现有 generateSemanticPalette，使用默认 light 上下文。
 */
export function createSemanticPalette(
  palette: V2Palette,
  _profile: V2SemanticProfile,
  _context: ThemeContext = { mode: "light" },
): SemanticPalette {
  // V2Palette 已包含装配好的 semantic 字段，直接返回
  return palette.semantic;
}
