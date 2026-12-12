/**
 * CICDPanel — CI/CD 自动化校验面板（展示层）。
 * 检查项聚合自当前主题的 validation 报告，状态与明细均由真实校验结果推导。
 * 脚本预览模板与导出中心的产物模板同源，均取自 @cus/export/cicd（Phase 3A 下沉）。
 */
import { useMemo, useState, useCallback } from "react";
import type { GeneratedTheme, ValidationCategory, ValidationResult, ValidationStatus } from "@cus/core";
import { CI_WORKFLOW_PREVIEW } from "@cus/export/cicd";
import { MaterialIcon } from "../../shared/icons/MaterialIcon";
import { useT } from "../../i18n";
import { useUIStore } from "../../stores/ui-store";

interface Check {
  name: string;
  status: ValidationStatus;
  summary: string;
}

const STATUS_ICON: Record<ValidationStatus, string> = {
  PASS: "check_circle",
  WARN: "warning",
  FAIL: "error",
};

const STATUS_TEXT: Record<ValidationStatus, string> = {
  PASS: "text-secondary",
  WARN: "text-primary",
  FAIL: "text-error",
};

export function CICDPanel({ result }: { result: GeneratedTheme }) {
  const t = useT();
  const [showScript, setShowScript] = useState(false);

  const byCategories = useCallback(
    (...categories: ValidationCategory[]) =>
      result.validation.results.filter((r) => categories.includes(r.category)),
    [result],
  );

  const checks = useMemo<Check[]>(() => {
    const build = (name: string, items: ValidationResult[]): Check => {
      const fail = items.filter((r) => r.status === "FAIL").length;
      const warn = items.filter((r) => r.status === "WARN").length;
      const ok = items.length - fail - warn;
      const status: ValidationStatus = fail > 0 ? "FAIL" : warn > 0 ? "WARN" : "PASS";
      const summary =
        items.length === 0
          ? t("exportCenter.cicdNoChecks")
          : t("exportCenter.cicdSummary", { pass: ok, total: items.length, warn, fail });
      return { name, status, summary };
    };
    return [
      build(t("exportCenter.cicdCheckContrast"), byCategories("Contrast")),
      build(t("exportCenter.cicdCheckGamut"), byCategories("Gamut", "Color")),
      build(t("exportCenter.cicdCheckSchema"), byCategories("Theme", "Quality", "Semantic")),
    ];
  }, [byCategories, t]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(CI_WORKFLOW_PREVIEW);
      useUIStore.getState().setToast(t("exportCenter.scriptCopied"));
    } catch {
      useUIStore.getState().setToast(t("exportCenter.cicdCopyFail"));
    }
  }, [t]);

  return (
    <div className="flex flex-col gap-space-sm">
      {/* Pipeline checks */}
      <div className="flex flex-col gap-1">
        {checks.map((c) => (
          <div key={c.name} className="flex items-center justify-between px-2 py-1.5 bg-surface-container rounded-lg">
            <span className="font-label-sm text-label-sm text-on-surface">{c.name}</span>
            <div className="flex items-center gap-2">
              <span className="font-code-value text-[10px] text-on-surface-variant">{c.summary}</span>
              <MaterialIcon name={STATUS_ICON[c.status]} size={16} className={STATUS_TEXT[c.status]} />
            </div>
          </div>
        ))}
      </div>

      {/* CI Script Preview Toggle */}
      <button
        onClick={() => setShowScript(!showScript)}
        className="flex items-center gap-1 font-label-sm text-label-sm text-primary hover:underline mt-space-xs"
      >
        <MaterialIcon name={showScript ? "expand_less" : "expand_more"} size={14} />
        <span>{showScript ? t("exportCenter.cicdHideScript") : t("exportCenter.viewScript")}</span>
      </button>

      {showScript && (
        <div className="mt-space-xs bg-surface-container-lowest rounded-lg p-space-sm border border-outline-variant/10">
          <div className="flex items-center justify-between mb-1">
            <span className="font-code-value text-[10px] text-on-surface-variant">
              {t("exportCenter.cicdScriptFile")}
            </span>
            <button
              onClick={handleCopy}
              className="font-code-value text-[10px] text-primary hover:text-primary-fixed-dim"
            >
              {t("exportCenter.copyScript")}
            </button>
          </div>
          <pre className="font-code-value text-[10px] text-on-surface-variant whitespace-pre-wrap overflow-x-auto max-h-48">
            {CI_WORKFLOW_PREVIEW}
          </pre>
        </div>
      )}
    </div>
  );
}
