// Phase 4.4：把「主题全量验证」按规模卸载到 Worker，并以 AbortSignal 取消过期任务。
//
// 小主题（token 数 ≤ 阈值）同步返回，避免 Worker 启动开销；大主题走 Worker。
// 输入变化时作废旧的在途 Worker 计算，防止过期报告覆盖新结果（与 useThemeEngine 双层策略配合）。
import { useEffect, useRef, useState } from "react";
import type { ThemeResult, ValidationOptions, ValidationReport } from "@cus/core";
import { validate } from "@cus/validation";
import ValidationWorker from "../workers/validation.worker?worker";
import { offloadCompute } from "../lib/worker-client";

/** 卸载阈值：参与验证的令牌对/角色数超过该值才值得走 Worker。 */
const OFFLOAD_THRESHOLD = 1; // 令牌基数（> 该基数即视为批量）

function tokenCount(input: ThemeResult): number {
  const groups: unknown[] = [input.palette, input.palettes?.light, input.palettes?.dark];
  let n = 0;
  for (const p of groups) {
    if (!p || typeof p !== "object") continue;
    const pal = p as { primary?: object; secondary?: object; accent?: object; semantic?: object };
    n += Object.keys(pal.primary ?? {}).length;
    n += Object.keys(pal.secondary ?? {}).length;
    n += Object.keys(pal.accent ?? {}).length;
    n += Object.keys(pal.semantic ?? {}).length;
  }
  return n;
}

export interface OffloadedValidation {
  report: ValidationReport | null;
  pending: boolean;
  error: string | null;
  /** 实际执行路径，用于可观测/调试。 */
  mode: "sync" | "worker" | null;
}

export function useOffloadedValidation(
  input: ThemeResult | null,
  options: ValidationOptions = {},
): OffloadedValidation {
  const [state, setState] = useState<Omit<OffloadedValidation, "mode"> & { mode: OffloadedValidation["mode"] }>({
    report: null,
    pending: false,
    error: null,
    mode: null,
  });
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (!input) {
      setState({ report: null, pending: false, error: null, mode: null });
      return;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, pending: true, error: null }));
    offloadCompute<ThemeResult, ValidationReport>(
      {
        createWorker: () => new ValidationWorker(),
        toRequest: (req) => ({ id: 1, input: req, options: optionsRef.current }),
        sizeOf: tokenCount,
        minSize: OFFLOAD_THRESHOLD,
        runSync: (req) => validate(req, optionsRef.current),
        signal: controller.signal,
      },
      input,
    )
      .then((outcome) => {
        if (controller.signal.aborted) return;
        setState({ report: outcome.result, pending: false, error: null, mode: outcome.mode });
      })
      .catch((err: unknown) => {
        // 取消（AbortError）静默忽略，等待新任务。
        if (err instanceof Error && err.name === "AbortError") return;
        setState({
          report: null,
          pending: false,
          error: err instanceof Error ? err.message : String(err),
          mode: null,
        });
      });
    return () => controller.abort();
  }, [input]);

  return state;
}
