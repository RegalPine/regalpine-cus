// CUS-05-02 Theme 映射：把品牌 Palette 映射为 primitive/semantic/component 三层 Token。
// 领域映射逻辑（无 UI 依赖）；对比相关的原色选取内聚于此（CUS-05-02/03）。
// @experimental CUS-08-01 §7.4
import {
  SEMANTIC_ROLES,
  type BrandProfile,
  type V2Color,
  type V2Palette,
  type ThemeMode,
  type ThemeOptions,
  type ThemeTokens,
} from "@cus/core";
import {
  createOklchColor,
  transformOklchState,
  colorDesign,
  colorOutput,
  minimumContrast,
  outputPair,
} from "@cus/color";
import { COMPONENT_REFERENCES, OVERLAY_REDUCTION } from "./model";
import { semanticToken } from "./semantic";

// scrim 色取自品牌中性深色家族（Light）或纯黑（Dark），alpha 由目标亮度削减反解。
function overlayScrim(
  brand: BrandProfile,
  base: V2Color,
  mode: ThemeMode,
): V2Color {
  const design = { l: mode === "dark" ? 0 : 0.1, c: 0, h: null };
  const desired =
    colorOutput(base).rendered.xyz.y * (1 - OVERLAY_REDUCTION[mode]);
  let low = 0,
    high = 1;
  for (let i = 0; i < 24; i++) {
    const alpha = (low + high) / 2;
    const probe = createOklchColor(design, alpha);
    const y = outputPair(probe, base, "srgb").foreground.xyz.y;
    if (y > desired) low = alpha;
    else high = alpha;
  }
  return createOklchColor(design, high, {
    id: `${mode}.overlay.scrim`,
    source: JSON.stringify(brand.input),
    mode,
    family: "overlay",
    step: "scrim",
    parameters: { reduction: OVERLAY_REDUCTION[mode], alpha: high },
  });
}
// 前景墨色按实际背景对比度选择白或最深的品牌中性色。
function pickInk(background: V2Color, neutral: V2Palette["neutral"]): string {
  const white = minimumContrast(neutral[0], background);
  const black = minimumContrast(neutral[950], background);
  return white >= black ? "neutral.0" : "neutral.950";
}
// CUS-THEME-01 §30：border.strong 基于 surface.default 对比度动态解析。
// 遍历 neutral 阶，选择首个对 surface.default 满足 non-text ≥3 对比度的阶。
function pickBorderStrong(neutral: V2Palette["neutral"], dark: boolean): string {
  const surfaceDefault = neutral[dark ? 950 : 50];
  const candidates = dark ? [500, 600, 400, 700] : [500, 400, 600, 300];
  for (const step of candidates) {
    if (minimumContrast(neutral[step as keyof typeof neutral], surfaceDefault) >= 3)
      return `neutral.${step}`;
  }
  return "neutral.500";
}
export function makeTheme(
  brand: BrandProfile,
  palette: V2Palette,
  mode: ThemeMode,
  options: ThemeOptions = {},
): ThemeTokens {
  const dark = mode === "dark";
  const high = options.contrast === "high";
  const primitive: Record<string, V2Color> = {};
  for (const scale of ["primary", "secondary", "accent"] as const)
    for (const [step, color] of Object.entries(palette[scale]))
      primitive[`${scale}.${step}`] = color;
  // V1.3 §16：Neutral 0..1000 全层级进入 primitive，供表面/墨色引用。
  for (const [step, color] of Object.entries(palette.neutral))
    primitive[`neutral.${step}`] = color;
  // V1.3 §20：Feedback Palette 50..950 进入 primitive（success.500 等）。
  for (const role of SEMANTIC_ROLES)
    for (const [step, color] of Object.entries(palette.feedback[role]))
      primitive[`${role}.${step}`] = color;
  // V1.4 §11/§12：原始品牌色保留在 primary 家族命名空间，与算法生成的
  // primary.500 分离；CSS 变量输出为 --cus-color-primary-brand。
  primitive["primary.brand"] = createOklchColor(brand.oklch, brand.alpha, {
    id: `${mode}.primary.brand`,
    source: JSON.stringify(brand.input),
    mode,
    family: "primary",
    step: "brand",
  });
  primitive["overlay.scrim"] = overlayScrim(
    brand,
    palette.neutral[dark ? 950 : 50],
    mode,
  );
  // Reference Theme V1.0 §21：Ghost 按钮的静止背景为完全透明。
  primitive["transparent"] = createOklchColor({ l: 0, c: 0, h: null }, 0, {
    id: `${mode}.transparent`,
    source: JSON.stringify(brand.input),
    mode,
    family: "transparent",
    step: "default",
  });
  const chooseStep = (scale: V2Palette["primary"], preferred: number) => {
    const ink = palette.neutral[dark ? 950 : 0];
    const steps = Object.keys(scale)
      .map(Number)
      .sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
    return (steps.find((step) => {
      const base = scale[step as keyof typeof scale];
      return [0, 0.04, 0.08].every((delta) => {
        const state = delta
          ? transformOklchState(colorDesign(base), {
              deltaL: dark ? delta : -delta,
              chromaScale: delta === 0.04 ? 0.98 : 0.95,
            })
          : base;
        return (
          minimumContrast(ink, state) >= 4.5 &&
          [
            palette.neutral[dark ? 900 : 0],
            palette.neutral[dark ? 950 : 100],
          ].every((bg) => minimumContrast(state, bg) >= 3)
        );
      });
    }) ?? preferred) as keyof typeof scale;
  };
  // 主操作按钮取比标度更深一档作为基准（light 700 / dark 400），secondary/accent
  // 仍锚定 600/300——保证实心 primary 按钮在白字下留足 AA 余量（Reference §16/§22，
  // golden theme-2457c5: action.primary=primary.700、action.secondary=secondary.600）；
  // 高对比再压深一档（800/300），维持 high.l < normal.l 明度排序。
  const actionStep = chooseStep(
    palette.primary,
    dark ? (high ? 300 : 400) : high ? 800 : 700,
  );
  const secondaryStep = chooseStep(palette.secondary, dark ? 300 : 600);
  const accentStep = chooseStep(palette.accent, dark ? 300 : 600);
  const actionSource = palette.primary[actionStep];
  const secondarySource = palette.secondary[secondaryStep];
  const accentSource = palette.accent[accentStep];
  // 状态派生参数必须与 provenance.parameters（L295-304）及 chooseStep 的对比度
  // 校验（L116-120）保持一致：hover ΔL=0.04/C×0.98，active ΔL=0.08/C×0.95。
  // 此前生成用 0.03/0.05、0.99/0.97，与记录参数不符，导致 okvalidation 依
  // provenance 复算 state.parent 时坐标不一致而误报 FAIL（CUS-05-02 / TCK v2）。
  primitive["state.hover"] = transformOklchState(colorDesign(actionSource), {
    deltaL: dark ? 0.04 : -0.04,
    chromaScale: 0.98,
  });
  primitive["state.active"] = transformOklchState(colorDesign(actionSource), {
    deltaL: dark ? 0.08 : -0.08,
    chromaScale: 0.95,
  });
  primitive["state.secondary.hover"] = transformOklchState(
    colorDesign(secondarySource),
    {
      deltaL: dark ? 0.04 : -0.04,
      chromaScale: 0.98,
    },
  );
  primitive["state.secondary.active"] = transformOklchState(
    colorDesign(secondarySource),
    {
      deltaL: dark ? 0.08 : -0.08,
      chromaScale: 0.95,
    },
  );
  // V1.5 §24：Link 状态色基于 text.link 源阶派生（与 text.link 引用阶一致：
  // light primary.700 / dark primary.300，deltaL 朝远离背景方向，保证对比度只增不减）。
  const linkSource = palette.primary[dark ? 300 : 700];
  primitive["state.link.hover"] = transformOklchState(colorDesign(linkSource), {
    deltaL: dark ? 0.04 : -0.04,
    chromaScale: 0.98,
  });
  primitive["state.link.active"] = transformOklchState(
    colorDesign(linkSource),
    {
      deltaL: dark ? 0.08 : -0.08,
      chromaScale: 0.95,
    },
  );
  const feedback = palette.semantic;
  for (const role of SEMANTIC_ROLES) {
    for (const [part, color] of Object.entries(feedback[role]))
      primitive[`feedback.${role}.${part}`] = color;
  }
  const focusStep = dark ? (high ? 200 : 300) : high ? 700 : 600;
  const refs: Record<string, string> = {
    // CUS-THEME-01 §16/§28：标准键名（surface.default 与 background 同义）。
    "surface.default": dark ? "neutral.950" : "neutral.50",
    background: dark ? "neutral.950" : "neutral.50",
    // V2.4 §28：surface.canvas 与 surface.default 同源，作为页面背景基准。
    "surface.canvas": dark ? "neutral.950" : "neutral.50",
    "surface.raised": dark ? "neutral.900" : "neutral.0",
    // CUS-THEME-01 §16：surface.elevated 与 surface.raised 同义。
    "surface.elevated": dark ? "neutral.900" : "neutral.0",
    "surface.sunken": dark ? "neutral.1000" : "neutral.100",
    // V1.4 §18：标准六项 Surface（overlay 复用 V1.3 §28 的动态 scrim）。
    "surface.overlay": "overlay.scrim",
    "surface.brand": dark ? "primary.900" : "primary.100",
    "surface.inverse": dark ? "neutral.50" : "neutral.950",
    "text.primary": dark ? "neutral.50" : "neutral.950",
    "text.secondary": dark ? "neutral.300" : "neutral.600",
    // CUS-THEME-01 §31：text.muted（原 text.tertiary）。
    "text.muted": dark ? "neutral.400" : "neutral.600",
    "text.disabled": dark ? "neutral.500" : "neutral.400",
    "text.inverse": dark ? "neutral.950" : "neutral.0",
    "text.link": dark ? "primary.300" : "primary.700",
    // V1.5 §24：Link 状态语义键（visited 用同家族更深/更浅阶，确保可区分；
    // disabled 与 text.disabled 同源 primitive——语义层不可间接引用）。
    "link.hover": "state.link.hover",
    "link.active": "state.link.active",
    "link.visited": dark ? "primary.200" : "primary.800",
    "link.disabled": dark ? "neutral.500" : "neutral.400",
    "border.default": dark ? "neutral.700" : "neutral.300",
    // V1.4 §19：subtle/default/strong 按 ΔL 递增；danger 引用语义家族实色。
    "border.subtle": dark ? "neutral.800" : "neutral.200",
    // CUS-THEME-01 §30：border.strong 基于 surface.default 对比度动态解析。
    "border.strong": pickBorderStrong(palette.neutral, dark),
    "border.danger": dark ? "danger.400" : "danger.600",
    // V1.5 §23：交互边框 hover 强调（light 加深 / dark 提亮）。
    "border.hover": dark ? "neutral.500" : "neutral.400",
    "action.primary": `primary.${actionStep}`,
    "action.foreground": pickInk(actionSource, palette.neutral),
    "action.hover": "state.hover",
    "action.active": "state.active",
    "action.disabled": dark ? "neutral.800" : "neutral.100",
    "action.loading": `primary.${actionStep}`,
    "action.secondary": `secondary.${secondaryStep}`,
    "action.secondary.hover": "state.secondary.hover",
    "action.secondary.active": "state.secondary.active",
    "action.secondary.foreground": pickInk(secondarySource, palette.neutral),
    "accent.solid": `accent.${accentStep}`,
    "accent.foreground": pickInk(accentSource, palette.neutral),
    "icon.primary": dark ? "neutral.200" : "neutral.700",
    "icon.secondary": dark ? "neutral.400" : "neutral.600",
    "focus.ring": `primary.${focusStep}`,
    // V1.4 §21：Focus 三件套（ring 外圈 / border 边框 / background 底色）。
    "focus.border": dark ? "primary.400" : "primary.700",
    "focus.background": dark ? "primary.900" : "primary.100",
    // Reference Theme V1.0 §32/§22：浅光环（Input focusRing 专用；与
    // focus.border 组合承担可见性，自身不设 non-text 硬约束）。
    "focus.ringSoft": dark ? "primary.500" : "primary.200",
    // CUS-THEME-01 §32：Focus 语义键（default/invalid/success）。
    "focus.default": `primary.${focusStep}`,
    "focus.invalid": dark ? "danger.400" : "danger.600",
    "focus.success": dark ? "success.400" : "success.600",
    // CUS-THEME-01 §6/§33：Brand 语义命名空间。
    "brand.primary": `primary.${actionStep}`,
    "brand.primary.hover": "state.hover",
    "brand.primary.active": "state.active",
    "brand.primary.subtle": dark ? "primary.900" : "primary.100",
    "brand.primary.on": pickInk(actionSource, palette.neutral),
    "brand.primary.muted": dark ? "primary.900" : "primary.100",
    "brand.primary.strong": `primary.${actionStep}`,
    "brand.primary.contrast": pickInk(actionSource, palette.neutral),
    // Reference Theme V1.0 §34/§35：表格行与导航项的品牌连续性悬停底。
    "table.hover": dark ? "primary.950" : "primary.50",
    "navigation.hover": dark ? "primary.900" : "primary.50",
    "navigation.active": dark ? "primary.950" : "primary.50",
    // Reference Theme V1.0 §21：Ghost 按钮背景三态（悬停/按下用品牌浅底）。
    "ghost.background": "transparent",
    "ghost.hoverBackground": dark ? "primary.900" : "primary.50",
    "ghost.activeBackground": dark ? "primary.800" : "primary.100",
    "selection.background": dark ? "primary.900" : "primary.100",
    "selection.foreground": dark ? "primary.100" : "primary.900",
    "overlay.scrim": "overlay.scrim",
  };
  const components = { ...COMPONENT_REFERENCES };
  for (const role of SEMANTIC_ROLES) {
    // CUS-THEME-01 §24/§25/§26：feedback 家族含 base/soft/strong/foreground/border/on。
    for (const part of ["base", "soft", "foreground", "border"])
      refs[`feedback.${role}.${part}`] = `feedback.${role}.${part}`;
    // CUS-THEME-01 §24：strong 变体（更深阶，引用 primitive ${role}.700）。
    refs[`feedback.${role}.strong`] = `${role}.700`;
    // CUS-THEME-01 §25/§26：On-Color 键（引用 pickInk 计算结果）。
    refs[`feedback.${role}.on`] = pickInk(feedback[role].base, palette.neutral);
    for (const kind of ["badge", "alert"]) {
      components[`${kind}.${role}.background`] = `feedback.${role}.soft`;
      components[`${kind}.${role}.foreground`] = `feedback.${role}.foreground`;
      components[`${kind}.${role}.border`] = `feedback.${role}.border`;
    }
    // V1.5 §25：alert 四子项含 icon（用语义主色，non-text 对 soft 背景）。
    components[`alert.${role}.icon`] = `feedback.${role}.base`;
  }
  for (const [key, color] of Object.entries(primitive)) {
    if (key.startsWith("state.") && color.provenance) {
      color.provenance = {
        ...color.provenance,
        id: `${mode}.${key}`,
        source: JSON.stringify(brand.input),
        mode,
        family: key.includes("secondary")
          ? "secondary"
          : key.includes("link")
            ? "link"
            : "primary",
        step: key.endsWith("active") ? "active" : "hover",
        parent: key.includes("secondary")
          ? secondarySource.provenance?.id
          : key.includes("link")
            ? linkSource.provenance?.id
            : actionSource.provenance?.id,
        parameters: {
          ...colorDesign(color),
          deltaL: (dark ? 1 : -1) * (key.endsWith("active") ? 0.08 : 0.04),
          chromaScale: key.endsWith("active") ? 0.95 : 0.98,
        },
      };
    }
  }
  return {
    mode,
    primitive,
    semantic: Object.fromEntries(
      Object.entries(refs).map(([k, ref]) => [k, semanticToken(k, ref, mode)]),
    ),
    component: Object.fromEntries(
      Object.entries(components).map(([k, ref]) => [k, { ref }]),
    ),
  };
}
