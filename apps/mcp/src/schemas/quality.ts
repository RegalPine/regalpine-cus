// @cus/mcp-server —— 质量评价选项 schema（§8）
//
// `cus_theme_quality` 与 `cus_quality_compare` 共用同一份选项，因此形状与
// 「入参 → 领域 `QualityEvaluationOptions`」的转换只在这里写一次：
// 比较场景要求两侧入参逐字一致，否则领域层会判为不可比。
import { QUALITY_DIMENSIONS, type QualityEvaluationOptions } from "@cus/application";
import { z } from "zod";

/** 质量评价选项入参片段（对应 `QualityEvaluationOptions` 的三个可暴露字段）。 */
export const qualityOptionsShape = {
  profile: z
    .union([z.string(), z.object({ id: z.string(), version: z.string().optional() })])
    .optional()
    .describe("质量档位 id 或 { id, version }；未知 id 会回退 general-ui 并记入 limitations"),
  includeTimestamp: z
    .boolean()
    .optional()
    .describe("写入 generatedAt；默认关闭以保证同入参可复现、可比较"),
  weightOverrides: z
    .record(z.enum(QUALITY_DIMENSIONS), z.number().min(0).max(1))
    .optional()
    .describe("维度权重覆盖（比较探索用，覆盖后仍会重新归一化）"),
};

/** 把入参拼为领域 `QualityEvaluationOptions`（只取已声明字段，不转发未知键）。 */
export function buildQualityOptions(args: Record<string, unknown>): QualityEvaluationOptions {
  const options: QualityEvaluationOptions = {};
  if (typeof args.profile === "string" || (args.profile && typeof args.profile === "object")) {
    options.profile = args.profile as QualityEvaluationOptions["profile"];
  }
  if (typeof args.includeTimestamp === "boolean") options.includeTimestamp = args.includeTimestamp;
  if (args.weightOverrides && typeof args.weightOverrides === "object") {
    options.weightOverrides = args.weightOverrides as QualityEvaluationOptions["weightOverrides"];
  }
  return options;
}
