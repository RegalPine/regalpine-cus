// CUS-04-04 §17.3：版本化缓存键。键必须包含 颜色值 + 色彩空间 + 关系类型 + 上下文 +
// 指标版本 + 算法版本 + 参数，禁止裸 RGB 键（否则跨版本脏命中，破坏颜色精度）。
// @experimental CUS-08-01 §7.4

/** 缓存键输入：缺任一版本维度都视为不安全（触发降级为不缓存）。 */
export interface CacheKeyInput {
  /** 颜色标识（值或稳定 id）。 */
  color: string;
  /** 色彩空间（oklch / srgb / display-p3 …）。 */
  space: string;
  /** 关系 / 操作类型（contrast / deltaE / gamut-map …）。 */
  relationship: string;
  /** 上下文（mode / useCase 等），有序稳定序列化。 */
  context?: Record<string, string | number | boolean | null>;
  /** 指标版本（CUS-08-04 §6 语义化版本）。 */
  metricVersion: string;
  /** 算法版本。 */
  algorithmVersion: string;
  /** 算法参数。 */
  params?: Record<string, string | number | boolean | null>;
}

/** 稳定序列化：按键排序，消除对象插入顺序带来的键抖动。 */
function stableStringify(
  obj: Record<string, string | number | boolean | null> | undefined,
): string {
  if (!obj) return "";
  return Object.keys(obj)
    .sort()
    .map((k) => `${k}=${String(obj[k])}`)
    .join(",");
}

/**
 * 判断是否为被禁止的「裸 RGB 键」：仅由颜色值构成、缺少空间与版本维度。
 * 此类键在跨算法 / 跨指标版本时会产生脏命中，必须拒绝。
 */
export function isUnsafeRawColorKey(key: string): boolean {
  // 约定：安全键至少含 4 段（| 分隔）。裸颜色值无分隔符或段数不足。
  const segments = key.split("|");
  return segments.length < 4;
}

/**
 * 构造版本化缓存键。任一段为空即抛错，强制调用方提供完整维度（禁止退化为裸 RGB）。
 */
export function buildCacheKey(input: CacheKeyInput): string {
  const { color, space, relationship, metricVersion, algorithmVersion } = input;
  if (!color || !space || !relationship)
    throw new Error(
      "cache-key: color/space/relationship 均为必需，禁止裸颜色键（CUS-04-04 §17.3）",
    );
  if (!metricVersion || !algorithmVersion)
    throw new Error(
      "cache-key: metricVersion/algorithmVersion 均为必需，键格式变更视为 breaking",
    );
  const key = [
    space,
    color,
    relationship,
    stableStringify(input.context),
    stableStringify(input.params),
    `m:${metricVersion}`,
    `a:${algorithmVersion}`,
  ].join("|");
  // 双保险：自建的键不得落入不安全形态。
  if (isUnsafeRawColorKey(key))
    throw new Error("cache-key: 生成的键段数不足，疑似裸 RGB 键");
  return key;
}

/** LRU 缓存（版本化键安全；命中即刷新最近使用，容量满时淘汰最久未用）。 */
export class LruCache<V> {
  private map = new Map<string, V>();
  hits = 0;
  misses = 0;
  constructor(private readonly capacity: number) {}
  get size(): number {
    return this.map.size;
  }
  get(key: string): V | undefined {
    if (isUnsafeRawColorKey(key))
      throw new Error("cache: 拒绝不安全的裸颜色键（需版本化）");
    if (!this.map.has(key)) {
      this.misses++;
      return undefined;
    }
    const v = this.map.get(key)!;
    // 移到末尾标记为最近使用。
    this.map.delete(key);
    this.map.set(key, v);
    this.hits++;
    return v;
  }
  set(key: string, value: V): void {
    if (isUnsafeRawColorKey(key))
      throw new Error("cache: 拒绝不安全的裸颜色键（需版本化）");
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value as string;
      this.map.delete(oldest);
    }
  }
  stats(): { hits: number; misses: number; size: number } {
    return { hits: this.hits, misses: this.misses, size: this.map.size };
  }
}
