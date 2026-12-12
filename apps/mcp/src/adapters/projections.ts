// @cus/mcp-server —— 投影层（§7 / §9）
//
// 领域结果是「给页面渲染用的完整对象」，不是「给模型上下文用的紧凑数据」。
// 所有分页 / 截断 / 摘要一律收敛在本文件，禁止每个 tool 各写一遍 limit 逻辑——
// 27 份漂移的截断代码必然出现「某个 tool 忘了 limit 就回全量」的事故。
import type {
  GeneratedTheme,
  ThemeMode,
  ThemeResult,
  ThemeTokens,
  V2Color,
  ValidationResult,
  ColorVolumeData,
  SliceData,
} from "@cus/application";
import { slicePointAt, slicePointCount, THEME_MODES, volumePointAt, volumePointCount } from "@cus/application";

/** 未显式指定时的返回条数。 */
export const DEFAULT_LIMIT = 50;
/** 允许调用方请求的最大条数。 */
export const MAX_LIMIT = 200;
/** 单条自由文本（如校验消息）的字符上限。 */
export const MAX_MESSAGE_CHARS = 400;

/** 分页三元组：`items` + `total` + `truncated`（外加可续读的 `nextOffset`）。 */
export interface Paged<T> {
  items: T[];
  total: number;
  truncated: boolean;
  offset: number;
  nextOffset: number | null;
}

/** 归一化 limit：非正值回退默认，超上限则封顶。 */
export function resolveLimit(limit: number | undefined, max: number = MAX_LIMIT): number {
  if (limit === undefined) return DEFAULT_LIMIT;
  if (!Number.isFinite(limit) || limit <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.trunc(limit), max);
}

/** 归一化 offset。 */
export function resolveOffset(offset: number | undefined): number {
  if (offset === undefined || !Number.isFinite(offset) || offset < 0) return 0;
  return Math.trunc(offset);
}

/** 对任意数组做分页。 */
export function paginate<T>(all: readonly T[], limit?: number, offset?: number): Paged<T> {
  const take = resolveLimit(limit);
  const skip = resolveOffset(offset);
  const items = all.slice(skip, skip + take);
  const next = skip + items.length;
  return {
    items,
    total: all.length,
    // `truncated` 的口径是「仍有未交出的条目」而不是「本帧非全量」：
    // 尾帧读完即 false，与 `nextOffset: null` 保持一致，避免宿主多起一次空请求。
    truncated: next < all.length,
    offset: skip,
    nextOffset: next < all.length ? next : null,
  };
}

/** 文本截断，显式标注是否被截断。 */
export function truncateText(text: string, maxChars: number = MAX_MESSAGE_CHARS): { text: string; truncated: boolean } {
  if (text.length <= maxChars) return { text, truncated: false };
  return { text: `${text.slice(0, maxChars)}…`, truncated: true };
}

type PrimitiveColor = ThemeTokens["primitive"][string];
type SemanticEntry = ThemeTokens["semantic"][string];

/** 原色 token 的紧凑投影（只保留调用方真正会引用的字段）。 */
export interface PrimitiveToken {
  name: string;
  hex: string;
  rgb: Record<string, unknown>;
  /** OKLCH 设计坐标；旧 API 缺省时为 null。 */
  oklch: Record<string, unknown> | null;
  lch: { l: number; c: number; h: number | null };
  chromaReduction: number;
  /** 色域输出形态（srgb / displayP3 等），形状随领域演进，原样透出。 */
  outputs: Record<string, unknown>;
}

/** 语义 token 的紧凑投影。 */
export interface SemanticProjection {
  name: string;
  ref: string;
  role: string;
  state: string;
  intent?: string;
}

function toPrimitive(name: string, color: PrimitiveColor): PrimitiveToken {
  return {
    name,
    hex: color.hex,
    rgb: { ...color.rgb },
    oklch: color.design ? { ...color.design } : null,
    lch: { l: color.lch.l, c: color.lch.c, h: color.lch.h },
    chromaReduction: color.chromaReduction,
    outputs: { ...(color.outputs ?? {}) },
  };
}

function toSemantic(name: string, token: SemanticEntry): SemanticProjection {
  return {
    name,
    ref: token.ref,
    role: token.role,
    state: token.state,
    ...(token.intent !== undefined ? { intent: token.intent } : {}),
  };
}

export interface TokenQuery {
  limit?: number;
  offset?: number;
  /** 仅取指定前缀（如 `brand` / `neutral` / `surface`）。 */
  prefix?: string;
}

/** 一个模式下的三组 token 投影。 */
export interface TokensProjection {
  primitive: Paged<PrimitiveToken>;
  semantic: Paged<SemanticProjection>;
  component: Paged<{ name: string; ref: string }>;
}

/** 把 ThemeTokens 投影为分页三组。 */
export function projectTokens(tokens: ThemeTokens | null, query: TokenQuery = {}): TokensProjection | null {
  if (!tokens) return null;
  const matches = (name: string) => !query.prefix || name.startsWith(query.prefix);
  const primitiveNames = Object.keys(tokens.primitive).filter(matches).sort();
  const semanticNames = Object.keys(tokens.semantic).filter(matches).sort();
  const componentNames = Object.keys(tokens.component).filter(matches).sort();
  return {
    primitive: paginate(primitiveNames.map((name) => toPrimitive(name, tokens.primitive[name]!)), query.limit, query.offset),
    semantic: paginate(semanticNames.map((name) => toSemantic(name, tokens.semantic[name]!)), query.limit, query.offset),
    component: paginate(
      componentNames.map((name) => ({ name, ref: tokens.component[name]!.ref })),
      query.limit,
      query.offset,
    ),
  };
}

export interface FindingQuery {
  status?: "PASS" | "WARN" | "FAIL";
  category?: string;
  limit?: number;
  offset?: number;
}

/** 校验条目的紧凑投影。 */
export interface FindingProjection {
  id: string;
  category: string;
  status: string;
  message: string;
  messageTruncated: boolean;
  code?: string;
  value?: number;
  threshold?: number;
  targetSpace?: string;
  metrics?: Record<string, number | null>;
  colorIds?: string[];
  requiredConstraint?: string;
  candidateResolution?: string;
}

function toFinding(result: ValidationResult): FindingProjection {
  const message = truncateText(result.message);
  return {
    id: result.id,
    category: result.category,
    status: result.status,
    message: message.text,
    messageTruncated: message.truncated,
    ...(result.code !== undefined ? { code: result.code } : {}),
    ...(result.value !== undefined ? { value: result.value } : {}),
    ...(result.threshold !== undefined ? { threshold: result.threshold } : {}),
    ...(result.targetSpace !== undefined ? { targetSpace: result.targetSpace } : {}),
    ...(result.metrics ? { metrics: pruneNumbers(result.metrics) } : {}),
    ...(result.colorIds ? { colorIds: result.colorIds.slice(0, MAX_LIMIT) } : {}),
    ...(result.requiredConstraint !== undefined ? { requiredConstraint: result.requiredConstraint } : {}),
    ...(result.candidateResolution !== undefined ? { candidateResolution: result.candidateResolution } : {}),
  };
}

/** 丢掉 null / undefined / NaN，避免结构化输出被空字段灌满。 */
function pruneNumbers(input: Record<string, unknown>): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    else if (value === null) out[key] = null;
  }
  return out;
}

/** 按状态 / 类别过滤校验条目后分页。 */
export function filterFindings(results: readonly ValidationResult[], query: FindingQuery = {}): Paged<FindingProjection> {
  const filtered = results.filter((item) => {
    if (query.status && item.status !== query.status) return false;
    if (query.category && item.category !== query.category) return false;
    return true;
  });
  return paginate(filtered.map(toFinding), query.limit, query.offset);
}

/** 主题摘要：`cus_theme_get` 默认只回这个，完整 token 需显式请求。 */
export function themeSummary(theme: ThemeResult): Record<string, unknown> {
  const modes = THEME_MODES.map((mode) => {
    const tokens = theme.theme[mode];
    return {
      mode,
      present: tokens !== null,
      primitiveCount: tokens ? Object.keys(tokens.primitive).length : 0,
      semanticCount: tokens ? Object.keys(tokens.semantic).length : 0,
      componentCount: tokens ? Object.keys(tokens.component).length : 0,
    };
  });
  // `cus_theme_preview` 持久化的条目没有 validation（快速路径跳过校验），
  // 这里必须能降级而不是抛异常（D14：不假装已校验）。
  const report = (theme as Partial<GeneratedTheme>).validation;
  return {
    brandHex: theme.brand.hex,
    validated: report !== undefined,
    validationStatus: report?.status ?? "not-validated",
    validationCounts: report ? { ...report.counts } : null,
    gamut: report?.gamut ? { ...report.gamut } : null,
    modes,
  };
}

// ---------------------------------------------------------------------------
// Phase 3C 专用投影：主题 Token 集合、体积/切片点集、二进制载荷。
// ---------------------------------------------------------------------------

/** 命名色条目（覆盖率 / 对比度矩阵 / 批量模拟共用形状）。 */
export interface NamedColorEntry {
  name: string;
  color: V2Color;
}

/**
 * 从会话主题取指定模式的原色 Token 集合。
 *
 * `primitive` 在领域侧已是 `V2Color`（`ThemeTokens.primitive`），故无需任何换算；
 * 名称按字典序排序，使同入参的返回稳定可断言。
 */
export function themeColorEntries(
  theme: GeneratedTheme | ThemeResult,
  mode: ThemeMode,
  query: TokenQuery = {},
): NamedColorEntry[] {
  const tokens = theme.theme[mode];
  if (!tokens) return [];
  return Object.keys(tokens.primitive)
    .filter((name) => !query.prefix || name.startsWith(query.prefix))
    .sort()
    .map((name) => ({ name, color: tokens.primitive[name] as V2Color }));
}

/** 取主题指定模式下的 hex 列表（页面 token 列表同源）。 */
export function themeHexes(
  theme: GeneratedTheme | ThemeResult,
  mode: ThemeMode,
  query: TokenQuery = {},
): { name: string; hex: string }[] {
  const tokens = theme.theme[mode];
  if (!tokens) return [];
  return Object.keys(tokens.primitive)
    .filter((name) => !query.prefix || name.startsWith(query.prefix))
    .sort()
    .map((name) => ({ name, hex: tokens.primitive[name]!.hex }));
}

/** typed array → base64（§9 D-1：二进制载荷只走 base64，不进 JSON 点集）。 */
export function encodeBase64(view: ArrayBufferView): { base64: string; bytes: number } {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  return { base64: Buffer.from(bytes).toString("base64"), bytes: bytes.byteLength };
}

/** 一个采样点的紧凑形态（由 `@cus/core` 的解码器给出，不在 mcp 重解）。 */
export interface VolumePointProjection {
  index: number;
  lab: { l: number; a: number; b: number };
  oklch: Record<string, unknown>;
  displayColor: Record<string, unknown>;
  gamut: Record<string, unknown>;
  dirtyZone: string;
}

function pointAt(data: ColorVolumeData | SliceData, kind: "volume" | "slice", index: number): VolumePointProjection {
  const point = (kind === "volume" ? volumePointAt : slicePointAt)(data as never, index);
  return {
    index,
    lab: { ...point.lab },
    oklch: { ...point.oklch },
    displayColor: { ...point.displayColor },
    gamut: { ...point.gamut },
    dirtyZone: point.dirtyZone,
  };
}

/**
 * 体积/切片采样结果的响应投影：计数摘要 + 前 N 点 + 可选 base64 全量数组。
 *
 * 点数可达 1.5 万，全量点集进 JSON 会顶穿 512 KB，故默认只回摘要与分页前 N 点；
 * 需要原始缓冲时显式 `includeArrays`，走 base64 通道。
 */
export function projectVolumeResult(
  data: ColorVolumeData | SliceData,
  kind: "volume" | "slice",
  query: { limit?: number; offset?: number; includeArrays?: boolean; maxLimit?: number } = {},
): {
  pointCount: number;
  counts: { gamut: Record<string, number>; dirtyZone: Record<string, number> };
  /** 切面极值：`maxChroma` 即 §6.7 的 `maxChromaAtL`（axis=L 时）。 */
  extrema: { maxChroma: number; maxL: number; minL: number };
  points: Paged<VolumePointProjection>;
  arrays?: Record<string, string>;
  arrayBytes?: number;
} {
  const count = kind === "volume" ? volumePointCount(data as ColorVolumeData) : slicePointCount(data as SliceData);
  // 一次遍历同时得到计数、极值与分页点（分页只取窗口内的下标，不构造全量数组）。
  const gamut: Record<string, number> = {};
  const dirtyZone: Record<string, number> = {};
  const extrema = { maxChroma: 0, maxL: 0, minL: Number.POSITIVE_INFINITY };
  for (let i = 0; i < count; i++) {
    const point = (kind === "volume" ? volumePointAt : slicePointAt)(data as never, i);
    for (const value of Object.values(point.gamut)) gamut[value] = (gamut[value] ?? 0) + 1;
    dirtyZone[point.dirtyZone] = (dirtyZone[point.dirtyZone] ?? 0) + 1;
    if (point.oklch.c > extrema.maxChroma) extrema.maxChroma = point.oklch.c;
    if (point.lab.l > extrema.maxL) extrema.maxL = point.lab.l;
    if (point.lab.l < extrema.minL) extrema.minL = point.lab.l;
  }
  if (!Number.isFinite(extrema.minL)) extrema.minL = 0;
  const take = resolveLimit(query.limit, query.maxLimit ?? MAX_LIMIT);
  const skip = resolveOffset(query.offset);
  const items: VolumePointProjection[] = [];
  for (let i = skip; i < Math.min(skip + take, count); i++) items.push(pointAt(data, kind, i));
  const next = skip + items.length;
  const out: ReturnType<typeof projectVolumeResult> = {
    pointCount: count,
    counts: { gamut, dirtyZone },
    extrema,
    points: {
      items,
      total: count,
      truncated: count > items.length,
      offset: skip,
      nextOffset: next < count ? next : null,
    },
  };
  if (query.includeArrays) {
    const arrays: Record<string, string> = {};
    let arrayBytes = 0;
    for (const [name, view] of Object.entries(data)) {
      if (!(ArrayBuffer.isView(view))) continue;
      const encoded = encodeBase64(view as ArrayBufferView);
      arrays[name] = encoded.base64;
      arrayBytes += encoded.bytes;
    }
    out.arrays = arrays;
    out.arrayBytes = arrayBytes;
  }
  return out;
}
