// CUS-02-01 §色调层次对象 · CUS-07-02 §5：把 Palette / Theme 的色阶投影为
// TonalStructure（对象），供 Tonal Analysis（过程）与 Studio 视图消费。
//
// 分层约束：本文件只做「数据 → 领域对象」的投影与可解释的默认权重假设，
// 跨度 / 分布 / 比例的**计算**仍由 algorithms/analysis 完成（CUS-00-04 §2.3
// 「对象 ≠ 过程 ≠ 执行者」）。视图层不得自行重算。
// @experimental CUS-08-01 §7.4
import {
  STEPS,
  NEUTRAL_STEPS,
  type NeutralScale,
  type ScaleStep,
  type ThemeMode,
  type V2Color,
  type V2Palette,
  type ColorScale,
} from "@cus/core";
import { colorDesign } from "@cus/color";
import {
  createTonalStructure,
  type TonalMember,
  type TonalStructure,
} from "../tonal/model";

/**
 * CUS-02-05 §UI 视觉层级默认面积假设：中性/背景类色阶占据绝大部分画面，
 * 强调色仅在少量焦点区域出现。用作 Proportion 分析缺省权重，
 * 具名导出以便上层用真实测量值（组件面积 / 像素统计）覆盖。
 */
export const DEFAULT_STEP_AREA_WEIGHTS: Readonly<Record<string, number>> = {
  // 中性家族（surface / background 主力）
  "neutral.0": 4,
  "neutral.50": 2,
  "neutral.100": 22,
  "neutral.200": 12,
  "neutral.300": 8,
  "neutral.400": 5,
  "neutral.500": 6,
  "neutral.600": 6,
  "neutral.700": 10,
  "neutral.800": 8,
  "neutral.900": 9,
  "neutral.950": 6,
  "neutral.1000": 2,
};

/** 品牌/强调家族的默认面积权重（按 step 递减的焦点分布）。 */
export const DEFAULT_ACCENT_AREA_WEIGHTS: Readonly<Record<string, number>> = {
  "50": 1.5,
  "100": 1.5,
  "200": 1,
  "300": 1,
  "400": 1,
  "500": 2,
  "600": 2,
  "700": 2.5,
  "800": 1.5,
  "900": 1,
  "950": 0.5,
};

const toMember = (
  id: string,
  step: number,
  role: string,
  color: V2Color,
): TonalMember => {
  const design = colorDesign(color);
  return {
    id,
    step,
    role,
    // OklchColor.h 非可空：无彩色（h=null）按色相无定义归一为 0，
    // 明度/彩度仍真实参与跨度与分布统计。
    oklch: { l: design.l, c: Math.max(0, design.c ?? 0), h: design.h ?? 0 },
  };
};

/**
 * 由单一色阶构造色调层次结构。
 * @param input.scale 色阶（step → V2Color）；缺失档位跳过，全空时抛错交由上层判空。
 */
export function createTonalStructureFromScale(input: {
  id: string;
  role: string;
  mode?: ThemeMode;
  scale: Partial<Record<number, V2Color>> | ColorScale | NeutralScale;
}): TonalStructure {
  const steps =
    input.role === "neutral" ? NEUTRAL_STEPS : (STEPS as readonly ScaleStep[]);
  const members: TonalMember[] = [];
  for (const step of steps) {
    const color = (input.scale as Record<number, V2Color | undefined>)[step];
    if (!color) continue;
    members.push(toMember(`${input.role}.${step}`, step, input.role, color));
  }
  return createTonalStructure({
    id: input.id,
    mode: input.mode,
    members,
  });
}

/**
 * 把整个 Palette 投影为色调层次集合（primary / secondary / accent / neutral +
 * feedback 家族）。返回顺序稳定，供 Studio 侧作为分析对象清单。
 */
export function createTonalStructuresFromPalette(
  palette: V2Palette,
  mode?: ThemeMode,
): TonalStructure[] {
  const structures: TonalStructure[] = [];
  for (const role of ["primary", "secondary", "accent", "neutral"] as const) {
    const scale = palette[role] as unknown as Record<number, V2Color>;
    structures.push(
      createTonalStructureFromScale({
        id: `tonal.${role}${mode ? `.${mode}` : ""}`,
        role,
        mode,
        scale,
      }),
    );
  }
  for (const [role, scale] of Object.entries(palette.feedback)) {
    structures.push(
      createTonalStructureFromScale({
        id: `tonal.feedback.${role}${mode ? `.${mode}` : ""}`,
        role: `feedback.${role}`,
        mode,
        scale: scale as unknown as Record<number, V2Color>,
      }),
    );
  }
  return structures;
}

/**
 * 汇总全部层次的成员面积权重（CUS-02-04 比例分析的输入）。
 * 缺省采用 DEFAULT_STEP_AREA_WEIGHTS / DEFAULT_ACCENT_AREA_WEIGHTS 假设，
 * 调用方可传入真实测量值覆盖（组件面积、像素直方图等）。
 */
export function collectTonalWeights(
  structures: readonly TonalStructure[],
  overrides?: Readonly<Record<string, number>>,
): Record<string, number> {
  const weights: Record<string, number> = {};
  for (const structure of structures) {
    for (const member of structure.members) {
      const preset =
        member.role === "neutral"
          ? DEFAULT_STEP_AREA_WEIGHTS[member.id]
          : DEFAULT_ACCENT_AREA_WEIGHTS[String(member.step)];
      weights[member.id] =
        overrides?.[member.id] ?? preset ?? DEFAULT_ACCENT_AREA_WEIGHTS[String(member.step)] ?? 1;
    }
  }
  return weights;
}
