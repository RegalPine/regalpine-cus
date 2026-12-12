/**
 * 对比度验证工具的单元测试。
 * 
 * 测试覆盖：
 * - 单组对比度验证
 * - 批量对比度验证
 * - WCAG AA/AAA 合规级别判定
 * - 语义色阶对比度检查
 * - 主题文本对比度检查
 * - 验证报告生成
 */

import { describe, it, expect } from "vitest";
import {
  validateContrast,
  batchValidateContrast,
  validateSemanticContrast,
  validateThemeTextContrast,
  generateContrastReport,
  WCAG_REQUIREMENTS,
} from "@cus/validation";
import { lchToRgb } from "@cus/color";

describe("validateContrast", () => {
  it("验证高对比度组合（黑/白）", () => {
    const black = lchToRgb({ l: 0, c: 0, h: 0 });
    const white = lchToRgb({ l: 100, c: 0, h: 0 });
    
    const result = validateContrast(black, white, "body-text", "black", "white");
    
    expect(result.ratio).toBeGreaterThan(20);
    expect(result.level).toBe("AAA");
    expect(result.pass).toBe(true);
  });

  it("验证低对比度组合（浅灰/白）", () => {
    const lightGray = lchToRgb({ l: 90, c: 0, h: 0 });
    const white = lchToRgb({ l: 100, c: 0, h: 0 });
    
    const result = validateContrast(lightGray, white, "body-text", "gray", "white");
    
    expect(result.ratio).toBeLessThan(2);
    expect(result.level).toBe("FAIL");
    expect(result.pass).toBe(false);
  });

  it("验证中等对比度组合（正文文本 AA）", () => {
    const text = lchToRgb({ l: 30, c: 0, h: 0 });
    const bg = lchToRgb({ l: 95, c: 0, h: 0 });
    
    const result = validateContrast(text, bg, "body-text", "text", "bg");
    
    expect(result.ratio).toBeGreaterThan(4.5);
    expect(result.level).toBe("AAA");
    expect(result.pass).toBe(true);
  });

  it("使用正确的场景要求", () => {
    const text = lchToRgb({ l: 50, c: 0, h: 0 });
    const bg = lchToRgb({ l: 95, c: 0, h: 0 });
    
    // 正文文本要求 4.5:1
    const bodyResult = validateContrast(text, bg, "body-text");
    expect(bodyResult.required).toBe(4.5);
    
    // 大字文本要求 3:1
    const largeResult = validateContrast(text, bg, "large-text");
    expect(largeResult.required).toBe(3);
    
    // UI 组件要求 3:1
    const uiResult = validateContrast(text, bg, "ui-component");
    expect(uiResult.required).toBe(3);
  });
});

describe("batchValidateContrast", () => {
  it("批量验证多个组合", () => {
    const inputs = [
      {
        foreground: lchToRgb({ l: 15, c: 0, h: 0 }),
        background: lchToRgb({ l: 98, c: 0, h: 0 }),
        scenario: "body-text" as const,
        fgName: "text.primary",
        bgName: "surface.default",
      },
      {
        foreground: lchToRgb({ l: 35, c: 0, h: 0 }),
        background: lchToRgb({ l: 98, c: 0, h: 0 }),
        scenario: "body-text" as const,
        fgName: "text.secondary",
        bgName: "surface.default",
      },
    ];
    
    const results = batchValidateContrast(inputs);
    
    expect(results).toHaveLength(2);
    expect(results[0].pass).toBe(true);
    expect(results[1].pass).toBe(true);
  });
});

describe("validateSemanticContrast", () => {
  it("验证语义色阶的对比度", () => {
    const semanticColors = {
      success: {
        base: lchToRgb({ l: 44, c: 50, h: 145 }),
        soft: lchToRgb({ l: 96, c: 7, h: 145 }),
        foreground: lchToRgb({ l: 32, c: 40, h: 145 }),
        scale: {
          500: lchToRgb({ l: 44, c: 50, h: 145 }),
        },
      },
    };
    
    const surfaces = {
      default: lchToRgb({ l: 98, c: 0, h: 0 }),
      raised: lchToRgb({ l: 99, c: 0, h: 0 }),
      sunken: lchToRgb({ l: 95, c: 0, h: 0 }),
    };
    
    const results = validateSemanticContrast(semanticColors, surfaces, "light");
    
    // 应该有 4 个验证结果（foreground×soft, base×surface, 500×default, 500×raised）
    expect(results.length).toBeGreaterThanOrEqual(4);
    
    // 检查所有结果都有必要的字段
    results.forEach((result) => {
      expect(result.foreground).toBeDefined();
      expect(result.background).toBeDefined();
      expect(result.ratio).toBeGreaterThan(0);
      expect(result.level).toBeDefined();
      expect(result.pass).toBeDefined();
    });
  });
});

describe("validateThemeTextContrast", () => {
  it("验证主题文本对比度", () => {
    const textColors = {
      primary: lchToRgb({ l: 15, c: 0, h: 0 }),
      secondary: lchToRgb({ l: 35, c: 0, h: 0 }),
      muted: lchToRgb({ l: 55, c: 0, h: 0 }),
      link: lchToRgb({ l: 45, c: 30, h: 250 }),  // 降低色度以避免超出 sRGB 色域
      disabled: lchToRgb({ l: 70, c: 0, h: 0 }),
    };
    
    const surfaces = {
      default: lchToRgb({ l: 98, c: 0, h: 0 }),
      raised: lchToRgb({ l: 99, c: 0, h: 0 }),
      sunken: lchToRgb({ l: 95, c: 0, h: 0 }),
    };
    
    const results = validateThemeTextContrast(textColors, surfaces);
    
    // 应该有 7 个验证结果
    expect(results).toHaveLength(7);
    
    // text.primary 和 text.secondary 应该通过 AA
    const primaryResults = results.filter((r) => r.foreground === "text.primary");
    expect(primaryResults.every((r) => r.pass)).toBe(true);
    
    const secondaryResults = results.filter((r) => r.foreground === "text.secondary");
    expect(secondaryResults.every((r) => r.pass)).toBe(true);
  });
});

describe("generateContrastReport", () => {
  it("生成对比度验证报告", () => {
    const results = [
      validateContrast(
        lchToRgb({ l: 15, c: 0, h: 0 }),
        lchToRgb({ l: 98, c: 0, h: 0 }),
        "body-text",
        "text.primary",
        "surface.default",
      ),
      validateContrast(
        lchToRgb({ l: 90, c: 0, h: 0 }),
        lchToRgb({ l: 98, c: 0, h: 0 }),
        "body-text",
        "text.muted",
        "surface.default",
      ),
    ];
    
    const report = generateContrastReport(results);
    
    expect(report.total).toBe(2);
    expect(report.passed).toBeGreaterThanOrEqual(1);
    expect(report.failed).toBeGreaterThanOrEqual(0);
    expect(report.aaCompliant).toBeGreaterThanOrEqual(1);
    expect(report.aaaCompliant).toBeGreaterThanOrEqual(1);
    expect(report.failures).toBeDefined();
  });
});

describe("WCAG_REQUIREMENTS", () => {
  it("定义所有场景的要求", () => {
    expect(WCAG_REQUIREMENTS["body-text"]).toBeDefined();
    expect(WCAG_REQUIREMENTS["large-text"]).toBeDefined();
    expect(WCAG_REQUIREMENTS["ui-component"]).toBeDefined();
    expect(WCAG_REQUIREMENTS["icon"]).toBeDefined();
    
    // 正文文本要求最高
    expect(WCAG_REQUIREMENTS["body-text"].minAA).toBe(4.5);
    expect(WCAG_REQUIREMENTS["body-text"].minAAA).toBe(7);
    
    // 大字文本要求较低
    expect(WCAG_REQUIREMENTS["large-text"].minAA).toBe(3);
    expect(WCAG_REQUIREMENTS["large-text"].minAAA).toBe(4.5);
  });
});
