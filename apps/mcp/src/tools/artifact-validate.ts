// @cus/mcp-server —— `cus_artifact_validate`（§6.4-27 / §6.7）
//
// 对应页面能力：工件下载前的结构自检。校验器是 Step 3 从 `tests/color-artifacts.test.ts`
// 的内联断言反向提取到 `@cus/export/artifacts` 的生产代码（记入 ADR-003），
// 页面与 MCP 共用同一份，本页只做 base64/text 择路与体积闸门。
import { CONFIG_MAX_BYTES, validateArtifact, type ValidateArtifactInput } from "@cus/application";
import { z } from "zod";
import { truncateText } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { artifactKindSchema } from "../schemas/gamut.ts";
import { defineTool } from "./define-tool.ts";

export const artifactValidateTool = defineTool({
  name: "cus_artifact_validate",
  title: "校验色彩工件",
  description:
    "对已有工件做结构自检：cube 校验 LUT_3D_SIZE 与逐行三元组，gltf 校验 JSON 结构与 POSITION accessor，svg 校验 viewBox 与 path，icc 校验头部尺寸/'acsp' 标签表。入参为 text 或 base64（二选一，base64 会先解回 UTF-8），体积上限对齐领域 CONFIG_MAX_BYTES。",
  readOnly: true,
  input: z.object({
    kind: artifactKindSchema.describe("工件类型"),
    base64: z.string().min(1).optional().describe("工件字节的 base64（与 text 二选一）"),
    text: z.string().min(1).optional().describe("工件原文（cube / gltf / svg）"),
    maxBytes: z.number().int().min(1).max(CONFIG_MAX_BYTES).optional().describe(`本次体积上限（默认 ${CONFIG_MAX_BYTES}）`),
  }),
  output: z.object({
    kind: z.string(),
    ok: z.boolean(),
    issues: z.array(z.string()),
    issueCount: z.number().int(),
    truncatedIssues: z.boolean(),
    bytes: z.number().int(),
  }),
  run: (ctx, args) => {
    const hasText = typeof args.text === "string";
    const hasBase64 = typeof args.base64 === "string";
    if (hasText === hasBase64) {
      return { ok: false, error: mcpError("invalid-input", "必须且只能提供 base64 或 text 之一") };
    }
    let bytes: Uint8Array;
    try {
      bytes = hasBase64 ? new Uint8Array(Buffer.from(String(args.base64), "base64")) : new Uint8Array(Buffer.from(String(args.text), "utf8"));
    } catch (error) {
      return { ok: false, error: mcpError("invalid-input", `载荷解码失败：${error instanceof Error ? error.message : String(error)}`) };
    }
    const maxBytes = typeof args.maxBytes === "number" ? args.maxBytes : CONFIG_MAX_BYTES;
    if (bytes.byteLength > maxBytes) {
      return {
        ok: false,
        error: mcpError("response-too-large", `工件 ${bytes.byteLength} B 超过本次上限 ${maxBytes} B`, { bytes: bytes.byteLength, maxBytes }),
      };
    }

    const input: ValidateArtifactInput = {
      kind: args.kind as ValidateArtifactInput["kind"],
      ...(hasText ? { text: String(args.text) } : { base64: String(args.base64) }),
    };
    const result = validateArtifact(input, ctx.runOptions);
    if (!result.ok) return result;
    const v = result.value;
    return {
      structured: {
        kind: v.kind,
        ok: v.ok,
        issues: v.issues.map((issue) => truncateText(issue).text),
        issueCount: v.issues.length,
        truncatedIssues: v.issues.some((issue) => truncateText(issue).truncated),
        bytes: v.bytes,
      },
      summary: `${v.kind}（${v.bytes} B）：${v.ok ? "结构有效" : `发现 ${v.issues.length} 处问题`}${v.ok || v.issues.length === 0 ? "" : ` — ${v.issues.slice(0, 3).join("; ")}${v.issues.length > 3 ? " …" : ""}`}`,
    };
  },
});
