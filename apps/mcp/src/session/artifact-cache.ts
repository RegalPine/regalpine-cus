// @cus/mcp-server —— 色彩工件字节缓存（§6.7 / §9）
//
// `cus_artifact_build` 的入参组合有限（kind × space × resolution × strategy × sliceL），
// 而 `.cube`/`.icc` 的真实构建是 tool 里最贵的一段。这里做进程内 LRU 去重：
//   - 条数 ≤ 16，累计字节 ≤ 8 MB，任一超限按 LRU 淘汰并记 stderr；
//   - 命中时返回 `cached: true` 且**不再重复带字节**（宿主已持有上一份）。
//
// 缓存只存最终字节，不存 base64 文本：base64 每次按需编码，避免双份内存。
import { log } from "../logging.ts";

/** 条目数上限。 */
export const MAX_ARTIFACT_ENTRIES = 16;
/** 累计字节上限。 */
export const MAX_ARTIFACT_BYTES = 8 * 1024 * 1024;

/** 参与指纹的入参维度（§6.7：`(kind, space, resolution, strategy, sliceL)`）。 */
export interface ArtifactKeyParts {
  kind: string;
  space?: string;
  size?: number;
  strategy?: number;
  sliceL?: number;
  /** 其余影响字节的入参（如 icc 的 description / createdAt 注入）。 */
  extra?: Record<string, string | number | boolean | null | undefined>;
}

/** 一条已构建产物。 */
export interface ArtifactPayload {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  encoding: "utf8" | "base64";
  summary: Record<string, string | number | boolean>;
}

/** 稳定指纹：键序固定，避免同入参因对象序不同而 misses。 */
export function artifactCacheKey(parts: ArtifactKeyParts): string {
  const extra = parts.extra
    ? Object.keys(parts.extra)
        .sort()
        .map((key) => `${key}=${String(parts.extra?.[key] ?? "")}`)
        .join(",")
    : "";
  return [parts.kind, parts.space ?? "", parts.size ?? "", parts.strategy ?? "", parts.sliceL ?? "", extra].join("|");
}

export class ArtifactCache {
  private readonly entries = new Map<string, ArtifactPayload>();
  private totalBytes = 0;
  private hits = 0;

  constructor(
    private readonly maxEntries = MAX_ARTIFACT_ENTRIES,
    private readonly maxBytes = MAX_ARTIFACT_BYTES,
  ) {}

  get size(): number {
    return this.entries.size;
  }

  get bytes(): number {
    return this.totalBytes;
  }

  get hitCount(): number {
    return this.hits;
  }

  get(key: string): ArtifactPayload | undefined {
    const hit = this.entries.get(key);
    if (!hit) return undefined;
    // 命中即刷新 LRU 序。
    this.entries.delete(key);
    this.entries.set(key, hit);
    this.hits += 1;
    return hit;
  }

  set(key: string, payload: ArtifactPayload): void {
    const existing = this.entries.get(key);
    if (existing) this.totalBytes -= existing.bytes.byteLength;
    this.entries.set(key, payload);
    this.totalBytes += payload.bytes.byteLength;
    while (this.entries.size > this.maxEntries) this.evict("max-entries");
    while (this.totalBytes > this.maxBytes && this.entries.size > 1) this.evict("max-bytes");
    if (this.totalBytes > this.maxBytes) {
      log.warn("artifact-cache.over-budget", { bytes: this.totalBytes, maxBytes: this.maxBytes });
    }
  }

  clear(): void {
    this.entries.clear();
    this.totalBytes = 0;
  }

  private evict(reason: string): void {
    const oldest = this.entries.keys().next().value;
    if (oldest === undefined) return;
    const victim = this.entries.get(oldest);
    this.entries.delete(oldest);
    if (victim) this.totalBytes -= victim.bytes.byteLength;
    log.info("artifact-cache.evicted", { key: oldest, reason, bytes: victim?.bytes.byteLength ?? 0, size: this.entries.size });
  }
}

/** 进程内共享实例（server 生命周期内有效）。 */
export const artifactCache = new ArtifactCache();
