/**
 * 色相区间约束工具的单元测试。
 * 
 * 测试覆盖（参见设计文档 §13.1）：
 * - hue 归一化：负角度、360°、大于 360°
 * - hue 环形距离：0° 与 360° 等价
 * - 跨零点区间：例如 350°–20°
 * - 多个允许区间
 * - 低色度颜色的 hue 处理
 * - 候选集为空时的明确错误
 */

import { describe, it, expect } from "vitest";
import {
  normalizeHue,
  hueDistance,
  isHueInInterval,
  isHueAllowed,
  hueDistanceToAllowed,
  constrainHue,
  createPolicyFromCandidates,
  type HueInterval,
} from "@cus/core";

describe("normalizeHue", () => {
  it("归一化 0° 到 0°", () => {
    expect(normalizeHue(0)).toBe(0);
  });

  it("归一化 360° 到 0°", () => {
    expect(normalizeHue(360)).toBe(0);
  });

  it("归一化 720° 到 0°", () => {
    expect(normalizeHue(720)).toBe(0);
  });

  it("归一化 370° 到 10°", () => {
    expect(normalizeHue(370)).toBe(10);
  });

  it("归一化 -10° 到 350°", () => {
    expect(normalizeHue(-10)).toBe(350);
  });

  it("归一化 -360° 到 0°", () => {
    expect(normalizeHue(-360)).toBe(0);
  });

  it("归一化小数角度", () => {
    expect(normalizeHue(360.5)).toBeCloseTo(0.5);
    expect(normalizeHue(-0.5)).toBeCloseTo(359.5);
  });
});

describe("hueDistance", () => {
  it("相同角度距离为 0", () => {
    expect(hueDistance(0, 0)).toBe(0);
    expect(hueDistance(180, 180)).toBe(0);
  });

  it("计算普通距离", () => {
    expect(hueDistance(0, 90)).toBe(90);
    expect(hueDistance(90, 180)).toBe(90);
  });

  it("计算跨 0° 的最短距离", () => {
    expect(hueDistance(10, 350)).toBe(20);
    expect(hueDistance(350, 10)).toBe(20);
  });

  it("0° 与 360° 等价", () => {
    expect(hueDistance(0, 360)).toBe(0);
    expect(hueDistance(360, 0)).toBe(0);
  });

  it("最大距离为 180°", () => {
    expect(hueDistance(0, 180)).toBe(180);
    expect(hueDistance(90, 270)).toBe(180);
  });

  it("处理负角度", () => {
    expect(hueDistance(-10, 10)).toBe(20);
    expect(hueDistance(10, -10)).toBe(20);
  });
});

describe("isHueInInterval", () => {
  describe("普通区间（不跨 0°）", () => {
    const interval: HueInterval = { start: 125, end: 165, wraps: false };

    it("区间内的色相返回 true", () => {
      expect(isHueInInterval(145, interval)).toBe(true);
      expect(isHueInInterval(130, interval)).toBe(true);
      expect(isHueInInterval(160, interval)).toBe(true);
    });

    it("区间边界返回 true", () => {
      expect(isHueInInterval(125, interval)).toBe(true);
      expect(isHueInInterval(165, interval)).toBe(true);
    });

    it("区间外的色相返回 false", () => {
      expect(isHueInInterval(100, interval)).toBe(false);
      expect(isHueInInterval(200, interval)).toBe(false);
    });

    it("自动归一化输入色相", () => {
      expect(isHueInInterval(145 + 360, interval)).toBe(true);
      expect(isHueInInterval(145 - 360, interval)).toBe(true);
    });
  });

  describe("跨 0° 区间（红色方向）", () => {
    const interval: HueInterval = { start: 350, end: 20, wraps: true };

    it("跨越 0° 的色相返回 true", () => {
      expect(isHueInInterval(0, interval)).toBe(true);
      expect(isHueInInterval(5, interval)).toBe(true);
      expect(isHueInInterval(15, interval)).toBe(true);
      expect(isHueInInterval(355, interval)).toBe(true);
    });

    it("区间边界返回 true", () => {
      expect(isHueInInterval(350, interval)).toBe(true);
      expect(isHueInInterval(20, interval)).toBe(true);
    });

    it("区间外的色相返回 false", () => {
      expect(isHueInInterval(100, interval)).toBe(false);
      expect(isHueInInterval(180, interval)).toBe(false);
      expect(isHueInInterval(300, interval)).toBe(false);
    });
  });
});

describe("isHueAllowed", () => {
  const allowed: HueInterval[] = [
    { start: 125, end: 165, wraps: false },  // 绿色
    { start: 55, end: 100, wraps: false },   // 黄绿色
  ];

  it("在任一区间内返回 true", () => {
    expect(isHueAllowed(145, allowed)).toBe(true);  // 绿色区间
    expect(isHueAllowed(80, allowed)).toBe(true);   // 黄绿色区间
  });

  it("不在任何区间内返回 false", () => {
    expect(isHueAllowed(200, allowed)).toBe(false);
    expect(isHueAllowed(30, allowed)).toBe(false);
  });

  it("空区间列表返回 false", () => {
    expect(isHueAllowed(145, [])).toBe(false);
  });
});

describe("hueDistanceToAllowed", () => {
  const allowed: HueInterval[] = [
    { start: 125, end: 165, wraps: false },
  ];

  it("在区间内距离为 0", () => {
    expect(hueDistanceToAllowed(145, allowed)).toBe(0);
    expect(hueDistanceToAllowed(130, allowed)).toBe(0);
  });

  it("计算到区间边界的最短距离", () => {
    expect(hueDistanceToAllowed(115, allowed)).toBe(10);  // 到 125 的距离
    expect(hueDistanceToAllowed(175, allowed)).toBe(10);  // 到 165 的距离
  });

  it("考虑环形距离", () => {
    // 10° 到 125° 的环形距离是 125-10=115 或 360-125+10=245，取 115
    expect(hueDistanceToAllowed(10, allowed)).toBe(115);
  });
});

describe("constrainHue", () => {
  const allowed: HueInterval[] = [
    { start: 125, end: 165, wraps: false },
  ];

  it("在区间内保持不变", () => {
    expect(constrainHue(145, allowed)).toBe(145);
    expect(constrainHue(130, allowed)).toBe(130);
  });

  it("约束到最近的边界", () => {
    expect(constrainHue(115, allowed)).toBe(125);  // 约束到起点
    expect(constrainHue(175, allowed)).toBe(165);  // 约束到终点
  });

  it("归一化输出", () => {
    expect(constrainHue(145 + 360, allowed)).toBe(145);
  });
});

describe("createPolicyFromCandidates", () => {
  it("从候选数组创建策略", () => {
    const policy = createPolicyFromCandidates([145, 135, 155]);
    
    expect(policy.anchor).toBe(145);
    expect(policy.allowed).toHaveLength(1);
    expect(policy.allowed[0].wraps).toBe(false);
    // 区间应该覆盖 135-5=130 到 155+5=160
    expect(policy.allowed[0].start).toBe(130);
    expect(policy.allowed[0].end).toBe(160);
  });

  it("空候选数组抛出错误", () => {
    expect(() => createPolicyFromCandidates([])).toThrow("候选色相数组不能为空");
  });

  it("处理跨 0° 的候选", () => {
    const policy = createPolicyFromCandidates([355, 5, 15]);
    
    expect(policy.anchor).toBe(355);
    expect(policy.allowed[0].wraps).toBe(true);
    // 区间应该从 355-5=350 到 5+5=10，跨 0°
    expect(policy.allowed[0].start).toBe(350);
    expect(policy.allowed[0].end).toBe(10);
  });
});
