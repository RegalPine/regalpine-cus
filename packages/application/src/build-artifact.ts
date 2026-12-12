// Phase 3B 用例 `buildColorArtifact`：四类色彩工件（.cube / .gltf / .svg / .icc）。
//
// 构建器全部来自 `@cus/export/artifacts`——即 designer `/studio/gamut` 四个下载
// 按钮所用的同一份实现（Phase 3A 下沉）。本层只补文件名/MIME/字节数与摘要，
// 让 MCP 侧无需触碰算法即可交付与页面逐字相等的产物（AC-13）。
//
// @experimental CUS-08-01 §7.4
import {
  buildBoundarySvg,
  buildCubeLut,
  buildGamutGltf,
  buildGamutMesh,
  buildIccProfile,
} from "@cus/export";
import type { ArtifactKind, BoundarySvgOptions, CubeLutOptions } from "@cus/export";
import type { GamutKey, MappingStrategy } from "@cus/color";
import type { RGBSpace } from "@cus/core";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

/** `.cube` 的分辨率软建议上限：33³ 文本 ≈948 KB，直接顶穿 512 KB 响应上限。 */
export const CUBE_RECOMMENDED_MAX_SIZE = 20;
export const CUBE_HARD_MAX_SIZE = 25;

export type BuildColorArtifactInput =
  | {
      kind: "cube";
      source?: RGBSpace;
      target?: RGBSpace;
      strategy?: MappingStrategy;
      title?: string;
      size?: number;
    }
  | { kind: "gltf"; space?: RGBSpace; hueSteps?: number; lSteps?: number }
  | { kind: "svg"; sliceL?: number } & BoundarySvgOptions
  | {
      kind: "icc";
      space?: RGBSpace;
      description?: string;
      /** 注入时钟以取得确定性字节（D-5）；缺省为 `new Date()`，与页面一致。 */
      createdAt?: Date;
    };

export interface ColorArtifactDTO {
  kind: ArtifactKind;
  fileName: string;
  mimeType: string;
  /** 产物字节数（文本按 UTF-8 计）。 */
  size: number;
  encoding: "utf8" | "base64";
  /** 文本类产物（cube / gltf / svg）。 */
  text?: string;
  /** 二进制产物（icc）。 */
  bytes?: Uint8Array;
  summary: Record<string, string | number | boolean>;
}

const TEXT_ENCODER = /* @__PURE__ */ new TextEncoder();

function byteLengthOf(text: string): number {
  return TEXT_ENCODER.encode(text).byteLength;
}

/** 构建一类色彩工件。入参非法（越界 size / 未知 space）由包内抛错后归一化。 */
export function buildColorArtifact(
  input: BuildColorArtifactInput,
  options: UseCaseRunOptions = {},
): Result<ColorArtifactDTO, CUSError> {
  return runGuarded<ColorArtifactDTO>("export", (): ColorArtifactDTO => {
    if (input.kind === "cube") {
      const size = input.size ?? 17;
      if (size > CUBE_HARD_MAX_SIZE) {
        throw new RangeError(
          `.cube 分辨率 ${size} 超硬上限 ${CUBE_HARD_MAX_SIZE}（建议 ≤${CUBE_RECOMMENDED_MAX_SIZE}）`,
        );
      }
      const cube: CubeLutOptions = {
        source: input.source ?? "srgb",
        target: input.target ?? "srgb",
        strategy: input.strategy ?? 0,
        title: input.title ?? "CUS Gamut",
        size,
      };
      const text = buildCubeLut(cube);
      return {
        kind: "cube",
        fileName: `cus-${cube.target}-${cube.size}.cube`,
        mimeType: "text/plain; charset=utf-8",
        size: byteLengthOf(text),
        encoding: "utf8" as const,
        text,
        summary: {
          resolution: size,
          source: cube.source,
          target: cube.target,
          strategy: cube.strategy,
          lines: text.split("\n").length,
        },
      };
    }
    if (input.kind === "gltf") {
      const space = input.space ?? "srgb";
      const mesh = buildGamutMesh(space, input.hueSteps ?? 72, input.lSteps ?? 16);
      const text = buildGamutGltf(mesh, space);
      return {
        kind: "gltf",
        fileName: `cus-gamut-${space}.gltf`,
        mimeType: "model/gltf+json",
        size: byteLengthOf(text),
        encoding: "utf8" as const,
        text,
        summary: {
          space,
          vertices: mesh.positions.length / 3,
          triangles: mesh.indices.length / 3,
        },
      };
    }
    if (input.kind === "svg") {
      const sliceL = input.sliceL ?? 0.65;
      const svgOptions: BoundarySvgOptions = {
        gamuts: input.gamuts as readonly GamutKey[] | undefined,
        width: input.width,
        height: input.height,
        padding: input.padding,
        cMax: input.cMax,
        background: input.background,
      };
      const text = buildBoundarySvg(sliceL, svgOptions);
      return {
        kind: "svg",
        fileName: `cus-boundary-l${sliceL.toFixed(2)}.svg`,
        mimeType: "image/svg+xml",
        size: byteLengthOf(text),
        encoding: "utf8" as const,
        text,
        summary: {
          sliceL,
          gamuts: (svgOptions.gamuts ?? (["srgb", "display-p3"] as const)).join("+"),
          width: svgOptions.width ?? 600,
          height: svgOptions.height ?? 300,
        },
      };
    }
    const space = input.space ?? "srgb";
    const description = input.description ?? "CUS sRGB";
    const bytes = buildIccProfile(space, description, { createdAt: input.createdAt });
    return {
      kind: "icc",
      fileName: `cus-${space}.icc`,
      mimeType: "application/vnd.iccprofile",
      size: bytes.byteLength,
      encoding: "base64" as const,
      bytes,
      summary: {
        space,
        description,
        bytes: bytes.byteLength,
        deterministic: input.createdAt instanceof Date,
      },
    };
  }, options);
}
