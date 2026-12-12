// @cus/mcp-server —— 主题会话存储（§7 ThemeSessionStore）
//
// MCP 是无状态协议、stdio 进程内没有页面的 zustand store，但 27 个 tool 里有一大半
// 需要一个「已生成的主题」作为输入。逐次回传整份 GeneratedTheme 既不现实（体积）也不安全。
// 因此这里做进程内会话存储，并施加**双约束**：条数 LRU ≤ 8 且累计序列化体积 ≤ 50 MB；
// 任一超限即按 LRU 淘汰，淘汰事件写 stderr（不得静默丢数据）。
//
// 派生缓存（如 clippedTokens / 投影结果）挂在条目上，键必须含参数指纹；
// 同槽位被覆盖时代次递增并清空派生缓存，避免读到上一代的派生值。
import type { GeneratedTheme, ThemeResult } from "@cus/application";
import { log } from "../logging.ts";

/** 条数上限（§7）。 */
export const MAX_ENTRIES = 8;
/** 累计序列化体积上限（字节，§7）。 */
export const MAX_TOTAL_BYTES = 50 * 1024 * 1024;

/** 一个主题槽位。 */
export interface ThemeEntry {
  readonly id: string;
  theme: GeneratedTheme;
  /** 本条目序列化体积估算（字节）。 */
  bytes: number;
  /** 代次：同 id 被覆盖时递增。 */
  generation: number;
  /**
   * 是否经过内建校验。`cus_theme_preview` 走的是跳过校验的快速路径（D14），
   * 它的结果不得被下游当作已校验结论引用，故持久化时必须标 false。
   */
  validated: boolean;
  /** 派生结果缓存（键含参数指纹）。 */
  readonly derived: Map<string, unknown>;
  /** 最近访问时间戳（LRU 依据）。 */
  touched: number;
}

export interface ThemeStoreOptions {
  maxEntries?: number;
  maxTotalBytes?: number;
}

/** 序列化体积估算：JSON 字符长度按 UTF-16 上界折算，足够做预算闸门。 */
function measure(theme: GeneratedTheme): number {
  try {
    return JSON.stringify(theme).length * 2;
  } catch {
    return Number.MAX_SAFE_INTEGER;
  }
}

/**
 * 进程内主题会话存储。
 *
 * `put` 返回条目 id；`get` 未命中返回 `undefined`（由 defineTool 转 `CUS.mcp.unknown-theme-id`）。
 */
export class ThemeSessionStore {
  private readonly entries = new Map<string, ThemeEntry>();
  private readonly maxEntries: number;
  private readonly maxTotalBytes: number;
  private totalBytes = 0;
  private seq = 0;
  private latestId: string | undefined;

  constructor(options: ThemeStoreOptions = {}) {
    this.maxEntries = options.maxEntries ?? MAX_ENTRIES;
    this.maxTotalBytes = options.maxTotalBytes ?? MAX_TOTAL_BYTES;
  }

  /** 当前条目数。 */
  get size(): number {
    return this.entries.size;
  }

  /** 当前累计体积（字节）。 */
  get bytes(): number {
    return this.totalBytes;
  }

  /** 分配一个新的主题 id（会话内单调，不依赖外部随机源）。 */
  nextId(): string {
    this.seq += 1;
    return `thm-${this.seq.toString(36)}`;
  }

  /**
   * 写入/覆盖一个主题，返回条目。会按需执行 LRU 淘汰。
   *
   * `ThemeResult`（快速预览产物，无 validation）也允许入库，但调用方必须同时传
   * `validated = false`；结构上 `GeneratedTheme extends ThemeResult`，故只在边界处收敛一次。
   */
  put(theme: ThemeResult, id: string = this.nextId(), validated = true): ThemeEntry {
    const payload = theme as GeneratedTheme;
    const existing = this.entries.get(id);
    if (existing) {
      this.totalBytes -= existing.bytes;
      existing.theme = payload;
      existing.generation += 1;
      existing.validated = validated;
      existing.derived.clear();
      existing.bytes = measure(payload);
      existing.touched = Date.now();
      this.totalBytes += existing.bytes;
      log.debug("theme-store.overwrite", { id, generation: existing.generation });
      this.latestId = id;
      this.enforce();
      return existing;
    }
    const entry: ThemeEntry = {
      id,
      theme: payload,
      bytes: measure(payload),
      generation: 1,
      validated,
      derived: new Map(),
      touched: Date.now(),
    };
    this.entries.set(id, entry);
    this.totalBytes += entry.bytes;
    this.latestId = id;
    this.enforce();
    return entry;
  }

  /** 按 id 取条目（命中即刷新 LRU）。 */
  get(id: string): ThemeEntry | undefined {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    entry.touched = Date.now();
    return entry;
  }

  /** 取最近写入的条目（`themeId` 省略时的默认槽位）。 */
  latest(): ThemeEntry | undefined {
    return this.latestId ? this.entries.get(this.latestId) : undefined;
  }

  /** 列出所有条目摘要（供 `cus_theme_list` 类只读 tool 使用）。 */
  list(): Array<{ id: string; generation: number; bytes: number; validated: boolean; brandHex: string | undefined }> {
    return [...this.entries.values()].map((entry) => ({
      id: entry.id,
      generation: entry.generation,
      bytes: entry.bytes,
      validated: entry.validated,
      brandHex: entry.theme.brand?.hex,
    }));
  }

  /** 清空全部条目（测试与进程收尾用）。 */
  clear(): void {
    this.entries.clear();
    this.totalBytes = 0;
    this.latestId = undefined;
  }

  /**
   * 读取派生缓存；未命中则计算并回填。
   * `key` 必须包含影响结果的全部参数指纹，否则不同入参会串味。
   */
  derive<T>(entry: ThemeEntry, key: string, compute: () => T): T {
    const hit = entry.derived.get(key);
    if (hit !== undefined) return hit as T;
    const value = compute();
    entry.derived.set(key, value);
    return value;
  }

  /** 双约束收敛：先按条数，再按体积；每次都记 stderr。 */
  private enforce(): void {
    while (this.entries.size > this.maxEntries) {
      this.evictLru("max-entries");
    }
    while (this.totalBytes > this.maxTotalBytes && this.entries.size > 1) {
      this.evictLru("max-bytes");
    }
    if (this.totalBytes > this.maxTotalBytes) {
      log.warn("theme-store.over-budget", { bytes: this.totalBytes, maxTotalBytes: this.maxTotalBytes });
    }
  }

  private evictLru(reason: string): void {
    let victim: ThemeEntry | undefined;
    for (const entry of this.entries.values()) {
      if (entry.id === this.latestId) continue;
      if (!victim || entry.touched < victim.touched) victim = entry;
    }
    // 全部条目都只有一份且就是最新：宁可超预算也不把最新踢掉。
    if (!victim) victim = this.latestId ? this.entries.get(this.latestId) : undefined;
    if (!victim) return;
    this.totalBytes -= victim.bytes;
    this.entries.delete(victim.id);
    if (this.latestId === victim.id) this.latestId = undefined;
    log.info("theme-store.evicted", { id: victim.id, reason, bytes: victim.bytes, size: this.entries.size });
  }
}
