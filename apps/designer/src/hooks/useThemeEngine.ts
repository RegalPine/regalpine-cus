/**
 * useThemeEngine — 核心主题计算引擎（双层渐进验证）。
 *
 * Phase 4.3 下沉：领域工作流全部经 `@cus/application` 唯一入口编排，
 * hook 只保留「React 订阅 + 去抖/取消的状态桥接」，不再直接 import
 * `@cus/theme` / `@cus/validation`（CUS-00-03 §16 阶段四 / CUS-08-02 §4.2）。
 *
 * 双层策略：
 *  - 即时层：`previewTheme`（createTheme 快速路径，无验证）保证拖拽/输入 60fps；
 *  - 停止层：交互停止 150ms 后 `generateTheme`（生成 + 全量验证）补正验证报告。
 * 取消：每次输入变化生成新的 AbortController，作废旧的排队验证，避免过期结果覆盖。
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { BrandInput, GeneratedTheme, ThemeOptions } from "@cus/core";
import {
  generateTheme,
  previewTheme,
  isErr,
  type CUSError,
  type Result,
} from "@cus/application";

export interface ThemeEngineResult {
  /** 当前生效的生成主题（含快速路径 + 全量验证） */
  result: GeneratedTheme;
  /** 全量验证报告（与 result.validation 相同，方便外部直接引用） */
  validation: GeneratedTheme["validation"];
}

/** 解包用例结果；首屏无效输入沿用旧有「向上抛出」语义。 */
function unwrap<T>(r: Result<T, CUSError>): T {
  if (isErr(r)) throw new Error(r.error.message);
  return r.value;
}

export function useThemeEngine(
  interactiveInput: BrandInput | string,
  designOptions: ThemeOptions,
): ThemeEngineResult {
  // 延迟验证的快照：记录上次执行全量验证时的输入 + 选项 + 结果。
  // 惰性初始化保证首屏即有一份完整验证报告（与原实现同步执行等价）。
  const [validated, setValidated] = useState(() => ({
    input: interactiveInput,
    options: designOptions,
    theme: unwrap(generateTheme(interactiveInput, designOptions)),
  }));

  // 停止层：输入/选项变化后去抖 150ms 执行全量验证；AbortController 作废旧任务。
  const controllerRef = useRef<AbortController | null>(null);
  useEffect(() => {
    if (
      interactiveInput === validated.input &&
      designOptions === validated.options
    )
      return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const timer = window.setTimeout(() => {
      const r = generateTheme(interactiveInput, designOptions, {
        cancellation: controller.signal,
      });
      // 被取消或用例失败：保留上次验证快照，不覆盖当前结果。
      if (isErr(r)) return;
      setValidated({ input: interactiveInput, options: designOptions, theme: r.value });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [interactiveInput, designOptions, validated]);

  // 合成结果：命中全量快照直接返回；否则走即时层（previewTheme）+ 沿用上次验证报告。
  const result = useMemo<GeneratedTheme>(
    () =>
      interactiveInput === validated.input &&
      designOptions === validated.options
        ? validated.theme
        : (() => {
            const fast = previewTheme(interactiveInput, designOptions);
            // 即时预览失败（非法输入）时回退到最近一次全量结果，保持渲染稳定。
            if (isErr(fast)) return validated.theme;
            return { ...fast.value, validation: validated.theme.validation };
          })(),
    [interactiveInput, designOptions, validated],
  );

  return { result, validation: result.validation };
}
