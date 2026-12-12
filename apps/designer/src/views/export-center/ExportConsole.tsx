/**
 * ExportConsole — 终端风格的真实导出日志。
 * 每行内容取自当前主题、导出选项与产物字节数，不含预设演示数据；
 * 生成耗时由 performance.now() 实测。
 */
import { useMemo } from "react";
import type { GeneratedTheme } from "@cus/core";
import type { ExportOptions } from "@cus/export";
import { useT } from "../../i18n";

export interface ConsoleFile {
  name: string;
  format: string;
  source: string;
}

interface ExportConsoleProps {
  result: GeneratedTheme;
  files: ConsoleFile[];
  options: ExportOptions;
  gamut: { total: number; inSrgb: number; inP3: number };
}

type LineType = "prompt" | "info" | "success" | "warn" | "error" | "file" | "result" | "cursor";

interface Line {
  type: LineType;
  text: string;
}

const encoder = new TextEncoder();

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

/** 浏览器内核标识（终端头部展示，避免伪造 node/pnpm 版本）。 */
function engineLabel(): string {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chromium";
  if (/Safari\//.test(ua)) return "Safari";
  return "Browser";
}

export function ExportConsole({ result, files, options, gamut }: ExportConsoleProps) {
  const t = useT();

  const { lines } = useMemo(() => {
    const started = performance.now();
    const out: Line[] = [];
    const lch = result.brand.lch;

    out.push({
      type: "prompt",
      text: `cus-designer export --formats ${files.map((f) => f.format).join(",") || "none"} --gamut ${options.gamutPolicy ?? "default"} --naming ${options.namingConvention ?? "kebab-case"}`,
    });
    out.push({
      type: "info",
      text: t("exportConsole.reading", {
        hex: result.brand.hex,
        l: lch.l.toFixed(3),
        c: lch.c.toFixed(3),
        h: lch.h === null ? "—" : lch.h.toFixed(1),
      }),
    });
    out.push({
      type: "info",
      text: t("exportConsole.tokens", {
        p: Object.keys(result.palette.primary).length,
        n: Object.keys(result.palette.neutral).length,
        s: Object.keys(result.palette.semantic).length,
        modes: (options.modes ?? []).join(", ") || "—",
      }),
    });
    out.push({
      type: "info",
      text: t("exportConsole.gamut", {
        srgb: gamut.inSrgb,
        p3: gamut.inP3,
        total: gamut.total,
      }),
    });

    const { PASS, WARN, FAIL } = result.validation.counts;
    out.push({
      type: FAIL > 0 ? "error" : WARN > 0 ? "warn" : "success",
      text:
        FAIL > 0 || WARN > 0
          ? t("exportConsole.validationIssues", { pass: PASS, warn: WARN, fail: FAIL })
          : t("exportConsole.validationPass", { pass: PASS }),
    });
    for (const item of result.validation.results.filter((r) => r.status !== "PASS").slice(0, 3)) {
      out.push({ type: item.status === "FAIL" ? "error" : "warn", text: `· [${item.category}] ${item.message}` });
    }

    out.push({ type: "info", text: t("exportConsole.emitting") });
    const bytes = files.map((f) => encoder.encode(f.source).length);
    const sum = bytes.reduce((a, b) => a + b, 0);
    files.forEach((f, i) => {
      const last = i === files.length - 1;
      const prefix = last ? "└──" : "├──";
      out.push(
        f.source
          ? { type: "file", text: `${prefix} ${f.name} (${formatBytes(bytes[i])})` }
          : { type: "error", text: `${prefix} ${f.name} — ${t("exportConsole.fileFail")}` },
      );
    });

    const ms = performance.now() - started;
    out.push({
      type: "result",
      text: t("exportConsole.done", {
        count: files.filter((f) => f.source).length,
        size: formatBytes(sum),
        ms: ms.toFixed(1),
      }),
    });
    out.push({ type: "cursor", text: "" });
    return { lines: out };
  }, [result, files, options, gamut, t]);

  return (
    <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-xl flex flex-col font-code-value text-code-value">
      {/* Terminal Header */}
      <div className="flex items-center justify-between pb-space-sm border-b border-outline-variant/30 mb-space-sm">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-error-container" />
          <span className="w-3 h-3 rounded-full bg-tertiary-container" />
          <span className="w-3 h-3 rounded-full bg-secondary-container" />
          <span className="ml-2 font-code-value text-code-value text-on-surface-variant">
            {t("exportConsole.title", { version: __APP_VERSION__, engine: engineLabel() })}
          </span>
        </div>
        <div className="flex items-center gap-space-sm text-outline text-[11px]">
          <span>{t("exportConsole.locale", { locale: navigator.language })}</span>
          <span>{t("exportConsole.runtime")}</span>
        </div>
      </div>

      {/* Console Body */}
      <div className="flex flex-col gap-1 text-[12px] leading-relaxed select-text">
        {lines.map((line, i) => {
          if (line.type === "prompt") {
            return (
              <div key={i} className="flex items-center gap-2 text-outline">
                <span className="text-secondary">➜</span>
                <span className="text-primary">cus-designer</span>
                <span className="text-on-surface">{line.text}</span>
              </div>
            );
          }
          if (line.type === "cursor") {
            return (
              <div key={i} className="flex items-center gap-2 text-outline mt-2">
                <span className="text-secondary">➜</span>
                <span className="text-primary">cus-designer</span>
                <span className="w-2 h-4 bg-primary inline-block animate-pulse" />
              </div>
            );
          }
          if (line.type === "result") {
            return (
              <div key={i} className="flex items-center gap-2 text-secondary font-semibold pl-4 mt-1">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span>{line.text}</span>
              </div>
            );
          }
          const tone =
            line.type === "file"
              ? "text-outline pl-8"
              : line.type === "error"
                ? "text-error pl-4"
                : line.type === "warn"
                  ? "text-primary pl-4"
                  : line.type === "success"
                    ? "text-secondary pl-4"
                    : "text-on-surface-variant pl-4";
          return (
            <div key={i} className={tone}>
              {line.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}
