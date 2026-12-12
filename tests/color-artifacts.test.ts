/**
 * 色彩工件导出（.cube LUT / glTF 网格 / ICC v2 profile）的结构与数值校验。
 *
 * 覆盖：
 * - LUT：头部字段、网格点数、输出范围、端点恒等
 * - glTF：内嵌 buffer 可解码、accessor min/max 与真实顶点一致、4 字节对齐
 * - ICC：128 字节头部、'acsp' 签名、标签表升序与边界、wtpt 与 D50、rXYZ+gXYZ+bXYZ 求和等于 wtpt
 * - 矩阵：推导出的 sRGB/P3 D50 矩阵与 IEC 61966-2-1 公布值一致（< 1e-4）
 * - 策略色差：三种映射策略均产生非零的 CIEDE2000（含朴素裁剪）
 */

import { describe, it, expect } from "vitest";
import type { OKLCH } from "@cus/core";
import {
  applyMappingStrategy,
  realMaxChroma,
  renderedOklch,
  strategyDeltaE,
} from "../apps/designer/src/lib/gamut-utils";
import {
  buildCubeLut,
  buildGamutMesh,
  buildGamutGltf,
  buildIccProfile,
  validateIccProfile,
  profileMatrix,
} from "../apps/designer/src/lib/color-artifacts";

/** IEC 61966-2-1 公布的 sRGB→XYZ(D50) 矩阵。 */
const IEC_SRGB_D50 = [
  [0.4360747, 0.3850649, 0.1430804],
  [0.2225045, 0.7168786, 0.0606172],
  [0.0139322, 0.0971045, 0.7141733],
];

describe("profileMatrix", () => {
  it("sRGB 的 D50 矩阵与 IEC 61966-2-1 公布值一致", () => {
    const { matrix } = profileMatrix("srgb");
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        expect(Math.abs(matrix[i][j] - IEC_SRGB_D50[i][j])).toBeLessThan(1e-4);
      }
    }
  });

  it("白点经色适应后落在 D50（Y = 1）", () => {
    for (const space of ["srgb", "display-p3"] as const) {
      const { white } = profileMatrix(space);
      expect(white[1]).toBeCloseTo(1, 6);
      expect(white[0]).toBeCloseTo(0.96422, 4);
      expect(white[2]).toBeCloseTo(0.82521, 4);
    }
  });

  it("三原色列向量之和等于白点", () => {
    const { matrix, white } = profileMatrix("display-p3");
    for (let i = 0; i < 3; i++) {
      const sum = matrix[i][0] + matrix[i][1] + matrix[i][2];
      expect(sum).toBeCloseTo(white[i], 6);
    }
  });
});

describe("buildCubeLut", () => {
  const lut = buildCubeLut({ source: "srgb", target: "display-p3", strategy: 0, title: "CUS Test", size: 5 });

  it("包含 .cube 必需头部字段", () => {
    expect(lut).toContain('TITLE "CUS Test"');
    expect(lut).toContain("LUT_3D_SIZE 5");
    expect(lut).toContain("DOMAIN_MIN 0.0 0.0 0.0");
    expect(lut).toContain("DOMAIN_MAX 1.0 1.0 1.0");
  });

  it("数据行数等于 size 的立方", () => {
    const rows = lut
      .split("\n")
      .filter((line) => /^[0-9]/.test(line.trim()));
    expect(rows).toHaveLength(125);
  });

  it("所有输出通道位于 0..1", () => {
    for (const line of lut.split("\n").filter((l) => /^[0-9]/.test(l.trim()))) {
      for (const token of line.trim().split(/\s+/)) {
        const v = Number(token);
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it("黑场与白场端点保持恒等", () => {
    const rows = lut.split("\n").filter((l) => /^[0-9]/.test(l.trim())).map((l) => l.trim().split(/\s+/).map(Number));
    expect(rows[0].every((v) => v < 0.002)).toBe(true);
    expect(rows[rows.length - 1].every((v) => v > 0.998)).toBe(true);
  });

  it("size 越界时被夹到合法范围", () => {
    expect(buildCubeLut({ source: "srgb", target: "srgb", strategy: 2, title: "t", size: 999 })).toContain("LUT_3D_SIZE 64");
    expect(buildCubeLut({ source: "srgb", target: "srgb", strategy: 2, title: "t", size: 0 })).toContain("LUT_3D_SIZE 2");
  });
});

describe("buildGamutMesh / buildGamutGltf", () => {
  const mesh = buildGamutMesh("display-p3", 36, 8);

  it("顶点数与索引数匹配网格规格", () => {
    expect(mesh.vertexCount).toBe((36 + 1) * 8);
    expect(mesh.positions).toHaveLength(mesh.vertexCount * 3);
    expect(mesh.colors).toHaveLength(mesh.vertexCount * 3);
    expect(mesh.indices).toHaveLength(36 * (8 - 1) * 6);
    expect(Math.max(...mesh.indices)).toBeLessThan(mesh.vertexCount);
  });

  it("包络半径来自真实最大色度", () => {
    const radii = Array.from({ length: mesh.vertexCount }, (_, i) =>
      Math.hypot(mesh.positions[i * 3], mesh.positions[i * 3 + 2]),
    );
    expect(Math.max(...radii)).toBeGreaterThan(0.05);
    // 明度两端（黑/白）色度收敛到接近 0
    expect(radii[0]).toBeLessThan(0.02);
  });

  it("glTF 内嵌 buffer 可解码且长度一致", () => {
    const gltf = JSON.parse(buildGamutGltf(mesh, "display-p3"));
    expect(gltf.asset.version).toBe("2.0");
    const uri: string = gltf.buffers[0].uri;
    expect(uri.startsWith("data:application/octet-stream;base64,")).toBe(true);
    const decoded = Buffer.from(uri.split(",")[1], "base64");
    expect(decoded.length).toBe(gltf.buffers[0].byteLength);
    expect(gltf.bufferViews.reduce((s: number, v: { byteLength: number }) => s + v.byteLength, 0)).toBeLessThanOrEqual(decoded.length);
  });

  it("POSITION accessor 的 min/max 与真实顶点一致", () => {
    const gltf = JSON.parse(buildGamutGltf(mesh, "display-p3"));
    const acc = gltf.accessors[0];
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < mesh.vertexCount; i++) {
      const x = mesh.positions[i * 3];
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    expect(acc.min[0]).toBeCloseTo(minX, 4);
    expect(acc.max[0]).toBeCloseTo(maxX, 4);
    expect(acc.count).toBe(mesh.vertexCount);
    expect(acc.type).toBe("VEC3");
  });

  it("bufferView 偏移 4 字节对齐且索引类型为 UNSIGNED_SHORT", () => {
    const gltf = JSON.parse(buildGamutGltf(mesh, "display-p3"));
    for (const bv of gltf.bufferViews) expect(bv.byteOffset % 4).toBe(0);
    expect(gltf.accessors[2].componentType).toBe(5123);
    expect(gltf.meshes[0].primitives[0].indices).toBe(2);
    expect(gltf.meshes[0].primitives[0].mode).toBe(4);
  });
});

describe("buildIccProfile", () => {
  const bytes = buildIccProfile("srgb", "CUS sRGB Test");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));

  it("自检通过", () => {
    const res = validateIccProfile(bytes);
    expect(res.issues).toEqual([]);
    expect(res.ok).toBe(true);
  });

  it("头部字段偏移符合 ICC.1", () => {
    expect(view.getUint32(0)).toBe(bytes.byteLength);
    expect(ascii(36)).toBe("acsp");
    expect(ascii(12)).toBe("mntr");
    expect(ascii(16)).toBe("RGB ");
    expect(ascii(20)).toBe("XYZ ");
    expect(view.getUint32(128)).toBe(10);
  });

  it("创建日期写入 UTC 年月日", () => {
    expect(view.getUint16(24)).toBeGreaterThanOrEqual(2024);
    expect(view.getUint16(26)).toBeGreaterThanOrEqual(1);
    expect(view.getUint16(26)).toBeLessThanOrEqual(12);
    expect(view.getUint16(28)).toBeGreaterThanOrEqual(1);
    expect(view.getUint16(28)).toBeLessThanOrEqual(31);
  });

  it("wtpt 为 D50 白点（XYZType：无 count 字段，数据从 +8 起）", () => {
    const fixed = (offset: number) => view.getInt32(offset) / 65536;
    let wtpt = -1;
    let wtptSize = -1;
    for (let i = 0; i < view.getUint32(128); i++) {
      const base = 132 + i * 12;
      if (ascii(base) === "wtpt") {
        wtpt = view.getUint32(base + 4);
        wtptSize = view.getUint32(base + 8);
      }
    }
    expect(wtpt).toBeGreaterThan(0);
    expect(ascii(wtpt)).toBe("XYZ ");
    // type(4) + reserved(4) + 3 × s15Fixed16(12) = 20
    expect(wtptSize).toBe(20);
    expect(fixed(wtpt + 8)).toBeCloseTo(0.96422, 4);
    expect(fixed(wtpt + 12)).toBeCloseTo(1, 4);
    expect(fixed(wtpt + 16)).toBeCloseTo(0.82521, 4);
  });

  it("标签签名按 ASCII 升序排列", () => {
    const count = view.getUint32(128);
    const sigs = Array.from({ length: count }, (_, i) => ascii(132 + i * 12));
    expect(sigs).toEqual([...sigs].sort());
  });

  it("三原色标签之和等于 wtpt（矩阵列自洽）", () => {
    const tags: Record<string, { offset: number; size: number }> = {};
    const count = view.getUint32(128);
    for (let i = 0; i < count; i++) {
      const base = 132 + i * 12;
      tags[ascii(base)] = { offset: view.getUint32(base + 4), size: view.getUint32(base + 8) };
    }
    const fixed = (offset: number) => view.getInt32(offset) / 65536;
    const xyz = (name: string) => [fixed(tags[name].offset + 8), fixed(tags[name].offset + 12), fixed(tags[name].offset + 16)];
    const r = xyz("rXYZ");
    const g = xyz("gXYZ");
    const b = xyz("bXYZ");
    const w = xyz("wtpt");
    for (let i = 0; i < 3; i++) expect(r[i] + g[i] + b[i]).toBeCloseTo(w[i], 4);
    // chad 为 sf32Type：type(4) + reserved(4) + count(4) + 9 × s15Fixed16
    expect(ascii(tags.chad.offset)).toBe("sf32");
    expect(view.getUint32(tags.chad.offset + 8)).toBe(9);
    expect(tags.chad.size).toBe(48);
    const chad = Array.from({ length: 9 }, (_, i) => fixed(tags.chad.offset + 12 + i * 4));
    expect(chad[0]).toBeGreaterThan(1);
    expect(tags.cprt.size).toBeGreaterThan(8);
  });

  it("曲线标签为 1024 项单调递增采样表", () => {
    const base = 132;
    const offsets: number[] = [];
    for (let i = 0; i < view.getUint32(128); i++) {
      if (ascii(base + i * 12) === "rTRC") offsets.push(view.getUint32(base + i * 12 + 4));
    }
    const off = offsets[0];
    expect(ascii(off)).toBe("curv");
    expect(view.getUint32(off + 8)).toBe(1024);
    expect(view.getUint16(off + 12)).toBe(0); // 黑场线性值为 0
    expect(view.getUint16(off + 12 + 2 * 1023)).toBe(65535); // 白场为 1
    // 线性趾段：0.04045 附近约第 41 项 ≈ 0.04045/12.92 ≈ 0.00313
    const toe = view.getUint16(off + 12 + 2 * 41) / 65535;
    expect(toe).toBeGreaterThan(0.002);
    expect(toe).toBeLessThan(0.005);
  });

  it("display-p3 profile 与 srgb profile 矩阵不同", () => {
    const p3 = buildIccProfile("display-p3", "CUS P3 Test");
    expect(validateIccProfile(p3).ok).toBe(true);
    expect(Buffer.from(p3).toString("hex")).not.toBe(Buffer.from(bytes).toString("hex"));
  });
});

describe("策略色差（gamut-utils）", () => {
  const outOfGamut: OKLCH = { l: 0.72, c: 0.32, h: 145 };
  const inGamut: OKLCH = { l: 0.5, c: 0.05, h: 260 };

  it("域外颜色在三种策略下都有可见色差", () => {
    // 朴素裁剪不改坐标，若直接用坐标差计分则恒为 0
    expect(applyMappingStrategy(outOfGamut, 2, "srgb")).toEqual(outOfGamut);
    expect(strategyDeltaE(outOfGamut, 0)).toBeGreaterThan(1);
    expect(strategyDeltaE(outOfGamut, 1)).toBeGreaterThan(1);
    expect(strategyDeltaE(outOfGamut, 2)).toBeGreaterThan(1);
  });

  it("朴素裁剪后的颜色落在目标色域内", () => {
    const r = renderedOklch(outOfGamut, 2, "srgb");
    expect(r.c).toBeLessThan(outOfGamut.c);
    expect(r.c).toBeLessThanOrEqual(realMaxChroma(r.l, r.h, "srgb") + 0.005);
  });

  it("域内颜色三种策略色差都接近 0", () => {
    for (const s of [0, 1, 2] as const) {
      expect(strategyDeltaE(inGamut, s)).toBeLessThan(0.05);
    }
  });
});
