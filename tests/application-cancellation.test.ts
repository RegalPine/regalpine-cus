// 长采样的协作式取消（ADR-003 §取消桥接：由「可选」升级为「必做」的落地证据）。
//
// 依据：`pnpm bench:mcp` 走真实 `@cus/application` 路径复测后，25³ 体积采样 p95 ≈ 320 ms
// （旧 bench 自建 displayOf 少了 64 次二分回算，只测到 51 ms 的下界），已越过文档设定的
// 200 ms 升级阈值。MCP 单进程同步执行没有页面的 Worker 卸载，所以取消必须是**循环内真中断**，
// 而不是「跑完之后再回报已取消」——本文件即用轮询次数把这一点固化成断言。
import { estimateVolumePoints, sampleGamut, sliceGamut, type Cancellation } from "@cus/application";
import { describe, expect, it } from "vitest";

/** 带读取计数的取消位：既能观察循环是否真的在轮询，也能在第 N 次读取时翻转为已取消。 */
function countingCancellation(abortAfter: number | null): { cancellation: Cancellation; reads: () => number } {
  let reads = 0;
  return {
    reads: () => reads,
    cancellation: {
      get aborted() {
        reads += 1;
        return abortAfter !== null && reads >= abortAfter;
      },
    },
  };
}

describe("sampleGamut 的协作式取消", () => {
  it("不注入取消位时行为不变（页面路径零影响）", () => {
    const r = sampleGamut({ resolution: 17, adaptive: false });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.pointCount).toBe(17 ** 3);
  });

  it("调用前已取消 → 直接 CUS.execution.cancelled，不进入采样", () => {
    const r = sampleGamut({ resolution: 25, adaptive: false }, { cancellation: { aborted: true } });
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error.code).toBe("CUS.execution.cancelled");
  });

  it("循环中取消 → 立即中断（轮询次数远小于全量遍历）", () => {
    const { cancellation, reads } = countingCancellation(4);
    const r = sampleGamut({ resolution: 25, adaptive: false }, { cancellation });
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error.code).toBe("CUS.execution.cancelled");
    // 4 次读取即命中（抛出后 runGuarded 还会各读一次做判定），说明没有把 15625 点跑完。
    expect(reads()).toBeLessThanOrEqual(6);
  });

  it("完整遍历确实逐段轮询（证明检查点在循环内而非仅首尾）", () => {
    const { cancellation, reads } = countingCancellation(null);
    const config = { resolution: 25, adaptive: false } as const;
    const r = sampleGamut(config, { cancellation });
    expect(r.ok).toBe(true);
    // 每 512 点一次：15625 / 512 ≈ 30 次，再加 runGuarded 首尾各一次。
    expect(reads()).toBeGreaterThanOrEqual(25);
    expect(estimateVolumePoints(config)).toBeLessThanOrEqual(20000);
  });

  it("自适应细化阶段同样可被取消", () => {
    const { cancellation, reads } = countingCancellation(3);
    const r = sampleGamut({ resolution: 17, adaptive: true, refinementLevels: 1 }, { cancellation });
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error.code).toBe("CUS.execution.cancelled");
    expect(reads()).toBeLessThanOrEqual(6);
  });
});

describe("sliceGamut 的协作式取消", () => {
  const slice = { axis: "L", value: 0.6 } as const;

  it("不注入取消位时返回满格切片", () => {
    const r = sliceGamut(slice, 64);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.points.length).toBe(64 * 64 * 3);
  });

  it("逐行检查：运行中取消即返回错误，不交回半填充缓冲", () => {
    const { cancellation, reads } = countingCancellation(5);
    const r = sliceGamut(slice, 128, { cancellation });
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error.code).toBe("CUS.execution.cancelled");
    expect(reads()).toBeLessThanOrEqual(7);
  });
});
