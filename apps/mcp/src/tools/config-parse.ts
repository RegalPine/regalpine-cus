// @cus/mcp-server —— `cus_config_parse`（§6.4-31 / §6.7 / D-6）
//
// 对应页面能力：导入配置（JSON 文本）。
// 返回契约按实现重写为 `CusDesignerState`（§6.7 原写「ThemeOptions+warnings」不符，
// 见 D-6）：领域侧只产 state 并以 throw 失败，warnings 由 application DTO 层派生。
// 体积上限对齐领域 `CONFIG_MAX_BYTES`（10 MB），tool 层不另设更小上限。
import { CONFIG_MAX_BYTES, parseThemeConfigUseCase } from "@cus/application";
import { z } from "zod";
import { truncateText } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { defineTool, recordSchema } from "./define-tool.ts";

export const configParseTool = defineTool({
  name: "cus_config_parse",
  title: "解析主题配置",
  description:
    `把 CUS 主题配置（JSON 文本或 base64）解析为可回放的 designer 状态：品牌、色彩/设计空间、输出开关、主题模式与完整 ThemeOptions，并给出降级提示。支持版本 ${"1.0/2.0/2.2/2.4/2.5"}；体积上限 ${CONFIG_MAX_BYTES} 字节。只解析不落盘。`,
  readOnly: true,
  input: z.object({
    text: z.string().min(1).optional().describe("配置 JSON 原文（与 base64 二选一）"),
    base64: z.string().min(1).optional().describe("配置 JSON 的 base64（宿主从文件读出时使用）"),
    maxBytes: z
      .number()
      .int()
      .min(1)
      .max(CONFIG_MAX_BYTES)
      .optional()
      .describe(`本次调用的体积上限（默认 ${CONFIG_MAX_BYTES}，不得超过领域值）`),
  }),
  output: z.object({
    brand: z.string(),
    // BrandInput 是 `string | {lch} | {oklch}`，原样透出，不在 tool 层折叠成单一形态。
    brandInput: z.union([z.string(), recordSchema]).nullable(),
    colorSpace: z.string(),
    designSpace: z.string().nullable(),
    output: recordSchema.nullable(),
    modes: z.array(z.string()),
    options: recordSchema.nullable(),
    bytes: z.number().int(),
    warnings: z.array(recordSchema),
  }),
  run: (ctx, args) => {
    const hasText = typeof args.text === "string";
    const hasBase64 = typeof args.base64 === "string";
    if (hasText === hasBase64) {
      return { ok: false, error: mcpError("invalid-input", "必须且只能提供 text 或 base64 之一") };
    }
    let text: string;
    try {
      text = hasBase64 ? Buffer.from(String(args.base64), "base64").toString("utf8") : String(args.text);
    } catch (error) {
      return { ok: false, error: mcpError("invalid-input", `base64 解码失败：${error instanceof Error ? error.message : String(error)}`) };
    }
    const maxBytes = typeof args.maxBytes === "number" ? args.maxBytes : CONFIG_MAX_BYTES;
    const bytes = Buffer.byteLength(text, "utf8");
    if (bytes > maxBytes) {
      return {
        ok: false,
        error: mcpError("response-too-large", `配置体积 ${bytes} B 超过本次上限 ${maxBytes} B`, { bytes, maxBytes }),
      };
    }

    const result = parseThemeConfigUseCase(text, ctx.runOptions);
    if (!result.ok) return result;
    const parsed = result.value;
    const state = parsed.state;
    return {
      structured: {
        brand: state.brand,
        brandInput: state.brandInput ?? null,
        colorSpace: state.colorSpace,
        designSpace: state.designSpace ?? null,
        output: state.output ? ({ ...state.output } as unknown as Record<string, unknown>) : null,
        modes: [state.generateLight ? "light" : "", state.generateDark ? "dark" : ""].filter(Boolean),
        options: state.options ? ({ ...state.options } as unknown as Record<string, unknown>) : null,
        bytes: parsed.bytes,
        warnings: parsed.warnings.map((warning) => ({
          ...warning,
          message: truncateText(warning.message).text,
        })) as unknown as Record<string, unknown>[],
      },
      summary: `配置 ${parsed.bytes} B → brand=${state.brand}，模式 ${[state.generateLight && "light", state.generateDark && "dark"].filter(Boolean).join("+") || "未选"}，告警 ${parsed.warnings.length} 条`,
    };
  },
});
