// Phase 3B 用例 `validateColorArtifact`：校验四类色彩工件文本/字节。
//
// 校验器是 Phase 3A 从 `tests/color-artifacts.test.ts` 的 24 项内联断言反向提取
// 到 `@cus/export/artifacts` 的生产实现（受控新增，记入 ADR-003），页面与 MCP 同源。
//
// @experimental CUS-08-01 §7.4
import { validateColorArtifact } from "@cus/export";
import type { ArtifactKind, ArtifactValidation } from "@cus/export";
import type { CUSError, Result } from "@cus/theme-schema";
import { runGuarded, type UseCaseRunOptions } from "./use-case";

export interface ValidateArtifactInput {
  kind: ArtifactKind;
  /** 文本类工件（cube / gltf / svg）原文。 */
  text?: string;
  /** 二进制工件（icc）的 base64；与 `text` 二选一。 */
  base64?: string;
}

export interface ArtifactValidationResult extends ArtifactValidation {
  kind: ArtifactKind;
  /** 实际被校验的字节数，便于宿主核对截断。 */
  bytes: number;
}

/** 校验一类工件。payload 缺失或同时给出两种编码时返回 `CUS.schema.*`。 */
export function validateArtifact(
  input: ValidateArtifactInput,
  options: UseCaseRunOptions = {},
): Result<ArtifactValidationResult, CUSError> {
  return runGuarded("schema", () => {
    const hasText = typeof input.text === "string";
    const hasBase64 = typeof input.base64 === "string";
    if (hasText === hasBase64) {
      throw new RangeError("必须且只能提供 text 或 base64 之一");
    }
    if (input.kind === "icc") {
      const bytes = Uint8Array.from(
        Buffer.from(hasBase64 ? (input.base64 as string) : (input.text as string), "base64"),
      );
      return {
        ...validateColorArtifact("icc", bytes),
        kind: input.kind,
        bytes: bytes.byteLength,
      };
    }
    // 文本类工件也允许走 base64（宿主统一一种编码更省事），但必须先解回 UTF-8 原文，
    // 否则校验器拿到的是 base64 乱码、必然报「缺 LUT_3D_SIZE」这类假阴性。
    const raw = hasBase64 ? (input.base64 as string) : (input.text as string);
    const payload = hasText ? raw : Buffer.from(raw, "base64").toString("utf8");
    return {
      ...validateColorArtifact(input.kind, payload),
      kind: input.kind,
      bytes: new TextEncoder().encode(payload).byteLength,
    };
  }, options);
}
