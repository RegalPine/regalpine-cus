// @cus/mcp-server —— `cus_artifact_build`（§6.4-26 / §6.7 / D-1）
//
// 对应页面能力：/studio/gamut 的四个下载按钮（.cube / .gltf / .svg / .icc）。
// 构建器与页面同源（Phase 3A 下沉到 `@cus/export/artifacts`），因此同入参字节与页面
// 下载逐字相等（AC-13）；`icc` 通过 `createdAt` 注入取得确定性（D-5）。
//
// 交付口径：默认只回 {fileName, mimeType, size, summary}；`includeBytes=true` 才附
// base64/text，统一受 result.ts 的 512 KB 硬闸约束。命中去重缓存时不再重复带字节。
import {
  buildColorArtifact,
  CUBE_HARD_MAX_SIZE,
  CUBE_RECOMMENDED_MAX_SIZE,
  type ArtifactKind,
  type BuildColorArtifactInput,
  type MappingStrategy,
  type RGBSpace,
} from "@cus/application";
import { z } from "zod";
import { encodeBase64 } from "../adapters/projections.ts";
import { artifactCacheKey, artifactCache, type ArtifactPayload } from "../session/artifact-cache.ts";
import { artifactKindSchema, mappingStrategySchema, rgbSpaceSchema } from "../schemas/gamut.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

export const artifactBuildTool = defineTool({
  name: "cus_artifact_build",
  title: "构建色彩工件",
  description:
    `生成与页面下载完全一致的 .cube / .gltf / .svg / .icc 工件。默认只回文件名、MIME、字节数与摘要；includeBytes=true 时附文本或 base64（512 KB 超限直接报错）。.cube 分辨率建议 ≤${CUBE_RECOMMENDED_MAX_SIZE}，硬上限 ${CUBE_HARD_MAX_SIZE}。同入参重复调用命中缓存并回 cached=true（此时不再重复带字节）。`,
  readOnly: true,
  input: z.object({
    kind: artifactKindSchema.describe("工件类型"),
    space: rgbSpaceSchema.optional().describe("目标 RGB 空间（cube 的 target / gltf、icc 的 space），默认 srgb"),
    source: rgbSpaceSchema.optional().describe("cube 的源空间，默认与 space 相同"),
    resolution: z.number().int().min(2).max(CUBE_HARD_MAX_SIZE).optional().describe(`cube 分辨率 / gltf 的 hue 步数，默认 ${CUBE_RECOMMENDED_MAX_SIZE > 17 ? 17 : CUBE_RECOMMENDED_MAX_SIZE}`),
    strategy: mappingStrategySchema.optional().describe("cube 的映射策略，默认 0"),
    sliceL: z.number().min(0).max(1).optional().describe("svg 边界图的 L 值"),
    lSteps: z.number().int().min(2).max(64).optional().describe("gltf 的 L 层数"),
    title: z.string().max(64).optional().describe("cube 标题"),
    description: z.string().max(128).optional().describe("icc 描述"),
    createdAt: z.string().datetime().optional().describe("icc 的注入时钟（ISO 8601）；省略则用当前时间，与页面一致"),
    includeBytes: z.boolean().optional().describe("是否回传内容（默认 false）"),
  }),
  output: z.object({
    kind: z.string(),
    fileName: z.string(),
    mimeType: z.string(),
    size: z.number().int(),
    encoding: z.string(),
    summary: recordSchema,
    cached: z.boolean(),
    text: z.string().optional(),
    base64: z.string().optional(),
  }),
  run: (ctx, args) => {
    const kind = args.kind as ArtifactKind;
    const space = args.space as RGBSpace | undefined;
    const resolution = typeof args.resolution === "number" ? args.resolution : undefined;
    const strategy = typeof args.strategy === "number" ? (args.strategy as MappingStrategy) : undefined;
    const sliceL = typeof args.sliceL === "number" ? args.sliceL : undefined;

    // 按 kind 组装领域入参（union 分支，不在 mcp 复刻任何构建细节）。
    let input: BuildColorArtifactInput;
    if (kind === "cube") {
      input = {
        kind,
        ...(space ? { target: space } : {}),
        ...(args.source ? { source: args.source as RGBSpace } : space ? { source: space } : {}),
        ...(strategy !== undefined ? { strategy } : {}),
        ...(resolution !== undefined ? { size: resolution } : {}),
        ...(typeof args.title === "string" ? { title: args.title } : {}),
      };
    } else if (kind === "gltf") {
      input = {
        kind,
        ...(space ? { space } : {}),
        ...(resolution !== undefined ? { hueSteps: resolution } : {}),
        ...(typeof args.lSteps === "number" ? { lSteps: args.lSteps } : {}),
      };
    } else if (kind === "svg") {
      input = { kind, ...(sliceL !== undefined ? { sliceL } : {}) };
    } else {
      input = {
        kind,
        ...(space ? { space } : {}),
        ...(typeof args.description === "string" ? { description: args.description } : {}),
        ...(typeof args.createdAt === "string" ? { createdAt: new Date(args.createdAt) } : {}),
      };
    }

    const cacheKey = artifactCacheKey({
      kind,
      ...(space ? { space } : {}),
      ...(resolution !== undefined ? { size: resolution } : {}),
      ...(strategy !== undefined ? { strategy } : {}),
      ...(sliceL !== undefined ? { sliceL } : {}),
      ...(typeof args.createdAt === "string" ? { extra: { createdAt: args.createdAt } } : {}),
      ...(typeof args.description === "string" ? { extra: { description: args.description } } : {}),
    });
    const hit = artifactCache.get(cacheKey);
    if (hit) {
      return {
        structured: {
          kind,
          fileName: hit.fileName,
          mimeType: hit.mimeType,
          size: hit.bytes.byteLength,
          encoding: hit.encoding,
          summary: hit.summary,
          cached: true,
        },
        summary: `命中缓存：${hit.fileName}（${hit.bytes.byteLength} B），字节与上次一致故不再重复返回`,
      };
    }

    const result = buildColorArtifact(input, ctx.runOptions);
    if (!result.ok) return result;
    const a = result.value;

    // 统一折叠为字节：文本类走 utf8，二进制类直接用返回的 Uint8Array。
    const payload: ArtifactPayload = {
      bytes: a.bytes ?? Buffer.from(a.text ?? "", "utf8"),
      fileName: a.fileName,
      mimeType: a.mimeType,
      encoding: a.encoding,
      summary: a.summary,
    };
    artifactCache.set(cacheKey, payload);

    if (args.includeBytes !== true) {
      return {
        structured: {
          kind: a.kind,
          fileName: a.fileName,
          mimeType: a.mimeType,
          size: a.size,
          encoding: a.encoding,
          summary: a.summary as unknown as Record<string, unknown>,
          cached: false,
        },
        summary: `${a.fileName}（${a.mimeType}）= ${a.size} B；需内容请传 includeBytes=true`,
      };
    }

    const softHint = a.kind === "cube" && typeof resolution === "number" && resolution > CUBE_RECOMMENDED_MAX_SIZE;
    const isText = a.encoding === "utf8";
    return {
      structured: {
        kind: a.kind,
        fileName: a.fileName,
        mimeType: a.mimeType,
        size: a.size,
        encoding: a.encoding,
        summary: { ...(a.summary as Record<string, unknown>), ...(softHint ? { note: `resolution 超软建议 ${CUBE_RECOMMENDED_MAX_SIZE}` } : {}) },
        cached: false,
        ...(isText
          ? { text: a.text ?? Buffer.from(payload.bytes).toString("utf8") }
          : { base64: encodeBase64(payload.bytes).base64 }),
      },
      summary: `${a.fileName} = ${a.size} B（${isText ? "text" : "base64"}${softHint ? `，注意 resolution 超软建议 ${CUBE_RECOMMENDED_MAX_SIZE}` : ""}）`,
    };
  },
});
