// CUS-08-02 §13.5 / CUS-08-04 §5.4：API 弃用与版本治理策略（Phase 5.3）。
//
// 规范要求废弃 API 必须：① 标记 Deprecated ② 说明替代 API ③ 提供迁移说明
// ④ 给出最早移除版本 ⑤ 正式移除前保留兼容窗口；且「不得无预告删除已发布公共 API」。
//
// 本模块提供可执行的策略判定（纯函数、无副作用），供 CI 门禁与评审引用；
// 发布自动化（changeset / git tag 格式）维持「评估结论」：现阶段以本策略 + ADR 记录为准，
// 不引入 changesets 工具链（避免过度治理，见 ADR-246 渐进原则）。
//
// @experimental CUS-08-01 §7.4
import { isValidSemver, parseSemver } from "./schema";

/** 单条 API 的弃用公告。 */
export interface DeprecationNotice {
  /** 被弃用的 API 名/符号。 */
  name: string;
  /** ① 弃用原因。 */
  reason: string;
  /** ② 替代接口（无替代须显式写 "none" 并在 reason 说明）。 */
  replacement: string;
  /** ③ 迁移说明（文档路径或内联指引）。 */
  migrationDoc: string;
  /** 引入弃用的版本（deprecatedSince）。 */
  deprecatedSince: string;
  /** ④ 最早允许移除的版本（removalNoBefore）。 */
  removalNoBefore: string;
  /** ⑤ 兼容窗口（跨多少个 MINOR 版本），用于推导 removalNoBefore。 */
  windowMinors?: number;
}

/**
 * 由 deprecatedSince + 兼容窗口推导最早移除版本（递增 MINOR，PATCH 归零）。
 * 例：1.2.3 + 2 → 1.4.0。
 */
export function computeRemovalVersion(deprecatedSince: string, windowMinors: number): string | null {
  const p = parseSemver(deprecatedSince);
  if (!p || !Number.isInteger(windowMinors) || windowMinors < 1) return null;
  return `${p.major}.${p.minor + windowMinors}.0`;
}

/**
 * ⑤ 兼容窗口是否已满足：currentVersion 是否已达到/超过 removalNoBefore。
 * 未达窗口期不得移除；判定基于 MAJOR.MINOR 递增序（同 major 时比 minor）。
 */
export function isRemovalWindowElapsed(currentVersion: string, notice: DeprecationNotice): boolean {
  const cur = parseSemver(currentVersion);
  const rem = parseSemver(notice.removalNoBefore);
  if (!cur || !rem) return false;
  if (cur.major !== rem.major) return cur.major > rem.major;
  if (cur.minor !== rem.minor) return cur.minor > rem.minor;
  return cur.patch >= rem.patch;
}

/**
 * 校验一条弃用公告是否满足 §13.5 全部强制字段。
 * 返回缺失/非法项列表；空数组表示合规（可用于 CI 门禁断言）。
 */
export function validateDeprecationNotice(notice: DeprecationNotice): string[] {
  const issues: string[] = [];
  if (!notice.name?.trim()) issues.push("缺少 API 名称");
  if (!notice.reason?.trim()) issues.push("缺少弃用原因（①）");
  if (!notice.replacement?.trim()) issues.push("缺少替代接口（②）");
  if (!notice.migrationDoc?.trim()) issues.push("缺少迁移说明（③）");
  if (!isValidSemver(notice.deprecatedSince)) issues.push("deprecatedSince 非合法 semver");
  if (!isValidSemver(notice.removalNoBefore)) issues.push("removalNoBefore 非合法 semver（④）");
  if (
    notice.windowMinors != null &&
    (!Number.isInteger(notice.windowMinors) || notice.windowMinors < 1)
  ) {
    issues.push("windowMinors 应为 ≥1 的整数（⑤）");
  }
  // 移除版本不得低于/等于弃用引入版本（窗口须真实存在）。
  const since = parseSemver(notice.deprecatedSince);
  const removal = parseSemver(notice.removalNoBefore);
  if (since && removal) {
    const notLater =
      removal.major < since.major ||
      (removal.major === since.major && removal.minor <= since.minor);
    if (notLater) issues.push("removalNoBefore 必须晚于 deprecatedSince 的 MINOR");
  }
  return issues;
}
