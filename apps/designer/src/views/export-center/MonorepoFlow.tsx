/**
 * MonorepoFlow — Monorepo 包间集成流向图（水平卡片 + 箭头布局）。
 * 节点、版本与依赖边全部取自 data/monorepo-packages（由子包 package.json 生成）。
 */
import { MaterialIcon } from "../../shared/icons/MaterialIcon";
import { useT } from "../../i18n";
import type { TranslationKey } from "../../i18n";
import { MONOREPO_PACKAGES, packageDeps, packageVersion } from "../../data/monorepo-packages";

/** 真实依赖链：每个节点的 deps 是否包含前一个节点。 */
const CHAIN: { name: string; label: string; descKey: TranslationKey }[] = [
  { name: "@cus/core", label: "@cus/core", descKey: "monorepo.coreDesc" },
  { name: "@cus/color", label: "@cus/color", descKey: "monorepo.colorDesc" },
  { name: "@cus/palette", label: "@cus/palette", descKey: "monorepo.paletteDesc" },
  { name: "@cus/theme", label: "@cus/theme", descKey: "monorepo.themeDesc" },
  { name: "@cus/export", label: "@cus/export", descKey: "monorepo.exportDesc" },
  { name: "@cus/designer", label: "apps/designer", descKey: "monorepo.designerDesc" },
];

export function MonorepoFlow() {
  const t = useT();
  // 依赖边由生成数据判定，而非假定「所有包已链接」
  const edges = CHAIN.slice(1).map((node, i) => packageDeps(node.name).includes(CHAIN[i].name));
  const linked = edges.filter(Boolean).length;
  const total = edges.length;

  return (
    <div className="flex flex-col gap-space-sm">
      {/* Header badges */}
      <div className="flex items-center gap-space-sm mb-1">
        <span
          className={`font-code-value text-code-value px-space-sm py-1 rounded ${
            linked === total ? "text-secondary bg-secondary-container/20" : "text-primary bg-primary-container/20"
          }`}
        >
          {t("monorepo.edgeCheck", { linked, total })}
        </span>
        <span className="font-code-value text-code-value text-on-surface-variant px-space-sm py-1 rounded bg-surface-container">
          {t("monorepo.pkgCount", { count: MONOREPO_PACKAGES.length })}
        </span>
      </div>

      {/* Horizontal card flow */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-space-md relative">
        {CHAIN.map((node, idx) => {
          const isLast = idx === CHAIN.length - 1;
          // 该节点是否为链条上游节点的有效依赖方
          const ok = idx === 0 ? true : edges[idx - 1];
          return (
            <div key={node.name} className="relative">
              <div
                className={`rounded-lg p-space-md flex flex-col gap-space-sm shadow-sm group transition-all ${
                  isLast
                    ? "bg-surface-container-highest hover:bg-surface-bright"
                    : "bg-surface-container hover:bg-surface-container-high"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-code-value text-code-value font-semibold text-on-surface">{node.label}</span>
                  <span className={`w-2 h-2 rounded-full ${ok ? "bg-secondary" : "bg-error"}`} />
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">{t(node.descKey)}</div>
                <div className="mt-auto pt-space-xs flex items-center justify-between font-code-value text-[11px] text-outline">
                  <span>{`v${packageVersion(node.name)}`}</span>
                  <span className={ok ? "text-secondary" : "text-error"}>
                    {t("monorepo.nodeDeps", { n: packageDeps(node.name).length })}
                  </span>
                </div>
              </div>
              {/* Arrow connector (hidden on last) */}
              {!isLast && (
                <div className="hidden xl:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-outline-variant items-center justify-center w-6 h-6 bg-background rounded-full">
                  <MaterialIcon name={edges[idx] ? "arrow_forward" : "remove"} size={18} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
