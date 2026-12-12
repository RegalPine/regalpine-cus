// @cus/mcp-server —— `cus_contrast_matrix`（§6.4-20 / §6.7）
//
// 对应页面能力：Contrast Matrix 视图（前景行 × 背景列 + 达标率 + 补偿建议）。
// 阈值判定与二分包内算法一律走 `buildContrastMatrix`；本层只把二维 cells 摊平分页，
// 因为 20×20 的嵌套数组在 400 格下会显著放大响应体。
import {
  buildContrastMatrix,
  contrastEntries,
  MAX_CONTRAST_CELLS,
  MAX_CONTRAST_COMPENSATIONS,
  type ContrastMatrixCell,
  type ContrastMatrixEntry,
  type RGBSpace,
} from "@cus/application";
import { z } from "zod";
import { paginate, themeColorEntries } from "../adapters/projections.ts";
import { mcpError } from "../adapters/result.ts";
import { colorListField, contrastStatusSchema, rgbSpaceSchema, themeModeSchema } from "../schemas/gamut.ts";
import { defineTool, limitField, offsetField, recordSchema, resolveThemeEntry, themeIdField } from "./define-tool.ts";

/** 单边色数上限：⌊√MAX_CONTRAST_CELLS⌋，保证 fg×bg 不超预算。 */
export const MAX_MATRIX_ENTRIES = Math.floor(Math.sqrt(MAX_CONTRAST_CELLS));

/** 等距抽样（必含首尾），纯预算策略而非色彩算法；用于把过大的 Token 集压进格数预算。 */
function strideSample<T>(items: readonly T[], take: number): T[] {
  if (items.length <= take) return [...items];
  if (take <= 1) return [items[0] as T];
  const step = (items.length - 1) / (take - 1);
  const picked: T[] = [];
  for (let i = 0; i < take; i++) {
    const index = Math.round(i * step);
    if (picked.length === 0 || picked[picked.length - 1] !== items[index]) picked.push(items[index] as T);
  }
  return picked;
}

const cellSchema = z.object({
  fgName: z.string(),
  bgName: z.string(),
  fgHex: z.string(),
  bgHex: z.string(),
  ratio: z.number(),
  status: contrastStatusSchema,
  apcaLc: z.number(),
});

export const contrastMatrixTool = defineTool({
  name: "cus_contrast_matrix",
  title: "对比度矩阵",
  description:
    `构建前景×背景的 WCAG 对比度矩阵，返回分档统计（AAA/AA/large/fail）、未达标配对与前景亮度补偿建议。来源二选一：themeId（取主题 Token）或 colors。格数硬上限 ${MAX_CONTRAST_CELLS}（即单边 ≤${MAX_MATRIX_ENTRIES} 色）：走主题 Token 时超预算会等距抽样并在 autoLimited/entryTotal 里显式回报，显式传 foreground/background 或 colors 超限则直接报错不静默截断。补偿条数上限 ${MAX_CONTRAST_COMPENSATIONS}。`,
  readOnly: true,
  input: z.object({
    themeId: themeIdField,
    mode: themeModeSchema.optional().describe("取主题 Token 的模式，默认 light"),
    colors: colorListField(60).describe("显式颜色集合（省略则取主题 Token）"),
    foreground: z.array(z.string().min(1).max(64)).max(60).optional().describe("只取这些名称作前景行"),
    background: z.array(z.string().min(1).max(64)).max(60).optional().describe("只取这些名称作背景列"),
    targetRatio: z.number().min(1).max(21).optional().describe("补偿建议的达标阈值，默认 4.5"),
    space: rgbSpaceSchema.optional().describe("渲染口径，默认 srgb"),
    limit: limitField.describe("摊平后单元格的返回条数"),
    offset: offsetField,
  }),
  output: z.object({
    space: z.string(),
    targetRatio: z.number(),
    entries: z.array(z.object({ name: z.string(), hex: z.string() })),
    entryTotal: z.number().int(),
    autoLimited: z.boolean(),
    stats: recordSchema,
    failures: z.number().int(),
    cells: z.object({
      items: z.array(cellSchema),
      total: z.number().int(),
      truncated: z.boolean(),
      offset: z.number().int(),
      nextOffset: z.number().int().nullable(),
    }),
    compensations: z.array(recordSchema),
    suppressedCompensations: z.number().int(),
  }),
  run: (ctx, args) => {
    let entries: ContrastMatrixEntry[];
    let entryTotal: number;
    let autoLimited = false;
    if (Array.isArray(args.colors) && args.colors.length > 0) {
      entries = contrastEntries(args.colors as { name?: string; hex: string }[]);
      entryTotal = entries.length;
    } else {
      const picked = resolveThemeEntry(ctx, args);
      if (!picked.ok) return { ok: false, error: picked.error };
      const mode = args.mode === "dark" ? "dark" : "light";
      const all = themeColorEntries(picked.entry.theme, mode);
      if (all.length === 0) {
        return { ok: false, error: mcpError("invalid-input", `主题 ${mode} 模式下没有可对比的 Token`) };
      }
      entryTotal = all.length;
      // 预算内等距抽样（含首尾），保证色阶覆盖度而不是只取前 N 个；抽样事实必须回报。
      const hasFilter = (Array.isArray(args.foreground) && args.foreground.length > 0) || (Array.isArray(args.background) && args.background.length > 0);
      if (!hasFilter && all.length > MAX_MATRIX_ENTRIES) {
        entries = strideSample(all, MAX_MATRIX_ENTRIES);
        autoLimited = true;
      } else {
        entries = all;
      }
    }

    const result = buildContrastMatrix(
      entries,
      {
        ...(typeof args.targetRatio === "number" ? { targetRatio: args.targetRatio } : {}),
        ...(typeof args.space === "string" ? { space: args.space as RGBSpace } : {}),
        ...(Array.isArray(args.foreground) ? { foreground: args.foreground as string[] } : {}),
        ...(Array.isArray(args.background) ? { background: args.background as string[] } : {}),
      },
      ctx.runOptions,
    );
    if (!result.ok) return result;
    const m = result.value;
    // 二维 → 一维摊平后再分页；行序即前景序，与页面表格读法一致。
    const flat: ContrastMatrixCell[] = [];
    m.cells.forEach((row) => flat.push(...row));
    const cells = paginate(flat, args.limit as number | undefined, args.offset as number | undefined);
    return {
      structured: {
        space: m.space,
        targetRatio: m.targetRatio,
        entries: m.entries,
        entryTotal,
        autoLimited,
        stats: { ...m.stats } as unknown as Record<string, unknown>,
        failures: m.stats.fail,
        cells: cells as never,
        compensations: m.compensations as unknown as Record<string, unknown>[],
        suppressedCompensations: m.suppressedCompensations,
      },
      summary: `${m.entries.length}${autoLimited ? `/${entryTotal}` : ""} 色 → ${m.stats.total} 格：AAA ${m.stats.aaa} / AA ${m.stats.aa} / large ${m.stats.large} / fail ${m.stats.fail}（达标率 ${m.stats.passRate.toFixed(1)}%）${autoLimited ? `，已等距抽样至 ${MAX_MATRIX_ENTRIES} 色以守 ${MAX_CONTRAST_CELLS} 格预算` : ""}`,
    };
  },
});
