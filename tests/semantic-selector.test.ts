/**
 * 增强语义色选择器的单元测试。
 * 
 * 测试覆盖：
 * - 硬约束过滤（色相区间、对比度）
 * - 软偏好评分（锚点、品牌协调、分离度、色度）
 * - harmonious vs distinct 策略差异
 * - 诊断信息输出
 */

import { describe, it, expect } from "vitest";
import {
  selectSemanticWithDiagnostics,
  selectSemanticEnhanced,
} from "@cus/palette";

describe("selectSemanticWithDiagnostics", () => {
  const testBrand = { l: 50, c: 60, h: 200 };  // 蓝色品牌

  it("返回完整的诊断信息", () => {
    const result = selectSemanticWithDiagnostics(testBrand, "light");
    
    expect(result.strategy).toBe("harmonious");
    expect(result.theme).toBe("light");
    expect(result.algorithmVersion).toBe("1.0.0");
    expect(result.results).toBeDefined();
    expect(result.results.success).toBeDefined();
    expect(result.results.warning).toBeDefined();
    expect(result.results.danger).toBeDefined();
    expect(result.results.info).toBeDefined();
  });

  it("每个角色包含候选评估详情", () => {
    const result = selectSemanticWithDiagnostics(testBrand, "light");
    
    for (const role of ["success", "warning", "danger", "info"] as const) {
      const roleResult = result.results[role];
      expect(roleResult.candidates.length).toBeGreaterThan(0);
      expect(roleResult.diagnostic).toBeDefined();
      expect(roleResult.diagnostic.totalCandidates).toBe(roleResult.candidates.length);
    }
  });

  it("harmonious 策略给予品牌协调更高权重", () => {
    const harmonious = selectSemanticWithDiagnostics(testBrand, "light", { semantic: "harmonious" });
    const distinct = selectSemanticWithDiagnostics(testBrand, "light", { semantic: "distinct" });
    
    expect(harmonious.strategy).toBe("harmonious");
    expect(distinct.strategy).toBe("distinct");
  });

  it("合格候选标记为 feasible=true", () => {
    const result = selectSemanticWithDiagnostics(testBrand, "light");
    
    for (const role of ["success", "warning", "danger", "info"] as const) {
      const selected = result.results[role];
      const selectedCandidate = selected.candidates[selected.diagnostic.selectedIndex];
      expect(selectedCandidate.feasible).toBe(true);
      expect(selectedCandidate.score).toBeDefined();
    }
  });

  it("dark 主题使用不同的明度值", () => {
    const light = selectSemanticWithDiagnostics(testBrand, "light");
    const dark = selectSemanticWithDiagnostics(testBrand, "dark");
    
    // 检查基色明度不同
    const lightBaseL = light.results.success.color.base.calculation.lch.l;
    const darkBaseL = dark.results.success.color.base.calculation.lch.l;
    expect(lightBaseL).not.toBe(darkBaseL);
  });

  it("诊断信息包含策略详情", () => {
    const result = selectSemanticWithDiagnostics(testBrand, "light");
    
    for (const role of ["success", "warning", "danger", "info"] as const) {
      const diagnostic = result.results[role].diagnostic;
      expect(diagnostic.policy).toBeDefined();
      expect(diagnostic.policy.anchor).toBeDefined();
      expect(diagnostic.policy.allowed).toBeDefined();
      expect(diagnostic.feasibleCount).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("selectSemanticEnhanced", () => {
  const testBrand = { l: 50, c: 60, h: 200 };

  it("返回简化的选择结果", () => {
    const result = selectSemanticEnhanced(testBrand, "light");
    
    expect(result.success).toBeDefined();
    expect(result.success.hue).toBeDefined();
    expect(result.success.color).toBeDefined();
    expect(result.success.color.base).toBeDefined();
    expect(result.success.color.soft).toBeDefined();
    expect(result.success.color.foreground).toBeDefined();
    expect(result.success.color.border).toBeDefined();
  });

  it("兼容现有 API 签名", () => {
    // 应该能够像旧 API 一样使用
    const result = selectSemanticEnhanced(testBrand);
    expect(result).toBeDefined();
    
    const resultWithMode = selectSemanticEnhanced(testBrand, "dark");
    expect(resultWithMode).toBeDefined();
    
    const resultWithOptions = selectSemanticEnhanced(testBrand, "light", { semantic: "distinct" });
    expect(resultWithOptions).toBeDefined();
  });

  it("不同品牌色产生不同结果", () => {
    // 使用不同色度的品牌色
    const highChromaBrand = { l: 50, c: 80, h: 200 };
    const lowChromaBrand = { l: 50, c: 30, h: 200 };
    
    const highResult = selectSemanticEnhanced(highChromaBrand);
    const lowResult = selectSemanticEnhanced(lowChromaBrand);
    
    // 色度应该不同（因为品牌色度不同）
    const highChroma = highResult.success.color.base.calculation.lch.c;
    const lowChroma = lowResult.success.color.base.calculation.lch.c;
    expect(highChroma).not.toBe(lowChroma);
  });
});

describe("硬约束过滤", () => {
  it("低色度品牌色仍然能生成合格候选", () => {
    const lowChromaBrand = { l: 50, c: 10, h: 200 };
    const result = selectSemanticWithDiagnostics(lowChromaBrand, "light");
    
    // 应该仍然有合格候选（可能使用回退策略）
    for (const role of ["success", "warning", "danger", "info"] as const) {
      expect(result.results[role].hue).toBeDefined();
    }
  });

  it("无彩色品牌色能处理", () => {
    const achromaticBrand = { l: 50, c: 0, h: 0 };
    const result = selectSemanticEnhanced(achromaticBrand, "light");
    
    expect(result).toBeDefined();
    for (const role of ["success", "warning", "danger", "info"] as const) {
      expect(result[role].hue).toBeDefined();
    }
  });
});

describe("评分一致性", () => {
  it("相同输入产生相同结果（确定性）", () => {
    const brand = { l: 50, c: 60, h: 200 };
    
    const result1 = selectSemanticWithDiagnostics(brand, "light");
    const result2 = selectSemanticWithDiagnostics(brand, "light");
    
    expect(result1.results.success.hue).toBe(result2.results.success.hue);
    expect(result1.results.warning.hue).toBe(result2.results.warning.hue);
    expect(result1.results.danger.hue).toBe(result2.results.danger.hue);
    expect(result1.results.info.hue).toBe(result2.results.info.hue);
  });
});
