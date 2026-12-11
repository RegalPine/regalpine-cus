import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import type {
  V2Color,
  V2ColorSpace,
  GeneratedTheme,
  OKLCH,
  Oklab,
  RGBSpace,
  ThemeMode,
} from "@cus/core";
import type {
  PalettePreview,
  ProjectionMode,
  SliceDefinition,
  ViewMode,
  ColorAnchor,
} from "@cus/core";
import { STEPS } from "@cus/core";
import {
  createColorExplorer,
  createColorAnchor,
  sampleColorVolume,
  volumePointAt,
  volumePointCount,
  VolumeCache,
  type VolumeSamplerDeps,
} from "@cus/core";
import {
  colorDesign,
  colorOutput,
  evaluateDirtyZone,
  gamutStatus,
  isInGamut,
  labToLch,
  labToXyz,
  lchToLab,
  mapOklchToGamut,
  oklabToOklch,
  oklabToXyz,
  oklchToOklab,
  oklchToRgb,
  renderColor,
  xyzToLab,
  xyzToOklab,
} from "@cus/color";
import { dirtyZoneStatus, generateOklchPalette, qualityEnvelope } from "@cus/palette";
import {
  SLICE_DEFAULTS,
  SliceView,
  colorRgb,
  luminanceOf,
  type SliceState,
} from "./SliceView";
import { OklabSliceView } from "./OklabSliceView";
import { usePreviewSpace } from "./PreviewSpace";
import { ColorSpace3D } from "./ColorSpace3D";
import {
  CusCheckbox,
  CusSelect,
  CusSelectTrigger,
  CusSelectContent,
  CusSelectItem,
  CusSwitch,
} from "@cus/ui";
import { useT } from "../i18n";

type Point = [number, number, number];

// Phase 4.5 · CUS-UX-04：Volume 缓存提升为模块级共享，跨 ColorSpaceView 实例复用，
// 避免每个面板实例各自采样（原 per-instance `useRef(new VolumeCache(8))`）。
// rawCache 存采样后的 TypedArray 点云；derivedCache 存「按视角投影 + 逐点展开」后的
// 渲染数据，命中即直接返回，跳过对 count 次 volumePointAt 的 JS 对象展开（零拷贝复用）。
const sharedVolumeCache = new VolumeCache(16);
type VolumeRenderPoint = {
  pos: Point;
  lab: Oklab;
  displayColor: string;
  gamut: "IN_GAMUT" | "NEAR_BOUNDARY" | "OUT_OF_GAMUT";
  dirty: "CLEAR" | "WARNING" | "DIRTY";
};
const derivedVolumeCache = new Map<string, VolumeRenderPoint[]>();
type Triangle = [Point, Point, Point];
// UX-01 §8：Designer 提供的四个工作空间（复用 core ColorSpace 成员）。
type WorkSpace = Extract<V2ColorSpace, "oklab" | "oklch" | "lab" | "lch">;

// §8：切换空间仅改变投影方式，不改变颜色本身（OKLCH 设计坐标恒为基准）。
function position(color: OKLCH, viewSpace: WorkSpace): Point {
  if (viewSpace === "lab") {
    const lab = xyzToLab(oklabToXyz(oklchToOklab(color)));
    return [lab.a / 125, lab.b / 125, lab.l / 100 - 0.5];
  }
  if (viewSpace === "lch") {
    const lch = labToLch(xyzToLab(oklabToXyz(oklchToOklab(color))));
    const rad = ((lch.h ?? 0) * Math.PI) / 180;
    return [
      (lch.c * Math.cos(rad)) / 125,
      (lch.c * Math.sin(rad)) / 125,
      lch.l / 100 - 0.5,
    ];
  }
  const p = oklchToOklab(color);
  return [p.a * 2, p.b * 2, p.l - 0.5];
}

const boundaryCache = new Map<string, Triangle[]>();
// 21 档明度、36 个色相；边界为引擎采样近似，不用于精确色域判断。
// 缓存键含视图空间（投影切换不重建颜色，但投影点随空间变化）。
function boundary(viewSpace: WorkSpace, space: RGBSpace): Triangle[] {
  const key = `${viewSpace}|${space}`;
  const cached = boundaryCache.get(key);
  if (cached) return cached;
  const rows = Array.from({ length: 21 }, (_, i) =>
    Array.from({ length: 36 }, (_, j) =>
      position(mapOklchToGamut({ l: i / 20, c: 1, h: j * 10 }, space), viewSpace),
    ),
  );
  const triangles: Triangle[] = [];
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 36; j++) {
      const k = (j + 1) % 36;
      triangles.push(
        [rows[i][j], rows[i + 1][j], rows[i][k]],
        [rows[i][k], rows[i + 1][j], rows[i + 1][k]],
      );
    }
  boundaryCache.set(key, triangles);
  return triangles;
}

const GAMUT_LABEL_KEYS: Record<string, string> = {
  IN_GAMUT: "space.inGamut",
  NEAR_GAMUT_BOUNDARY: "space.nearBoundary",
  OUT_OF_GAMUT: "space.outOfGamut",
};
const badgeClass = (status: string) =>
  status === "IN_GAMUT"
    ? "badge badge-ok"
    : status === "NEAR_GAMUT_BOUNDARY"
      ? "badge badge-warn"
      : "badge badge-fail";
const cssOk = (o: OKLCH) =>
  `oklch(${o.l.toFixed(4)} ${Math.max(0, o.c).toFixed(4)} ${(o.h ?? 0).toFixed(2)})`;

export function ColorSpaceView({
  result,
  mode,
  onSelect,
  candidate,
  onCandidate,
  onCommit,
  background,
}: {
  result: GeneratedTheme;
  mode: ThemeMode;
  onSelect: (name: string, color: V2Color) => void;
  /** 空间选色产生的候选锚点（可越界探索；§20 提交约束由 App 执行）。 */
  candidate: ColorAnchor | null;
  onCandidate: (anchor: ColorAnchor | null) => void;
  /** §20：提交候选主色（mapFirst = 先映射到色域再提交）。 */
  onCommit: (mapFirst: boolean) => void;
  /** 对比参考的背景 token（surface.default 等），缺省隐藏对比参考。 */
  background?: V2Color;
}) {
  const t = useT();
  const space = usePreviewSpace();
  const [viewMode, setViewMode] = useState<ViewMode>("space");
  const [model, setModel] = useState<WorkSpace>("oklab");
  const [rotation, setRotation] = useState({ yaw: 0.6, pitch: 0.35 });
  const [zoom, setZoom] = useState(1.6);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [family, setFamily] = useState("primary");
  const [surfaces, setSurfaces] = useState({ srgb: true, "display-p3": true });
  // §44：六个图层开关。
  const [layers, setLayers] = useState({
    hueRing: true,
    lightnessGrid: true,
    gamutBoundary: true,
    dirtyZone: false,
    paletteTrail: true,
    contrastRef: false,
  });
  const [slice, setSlice] = useState<SliceState>({
    axis: "l",
    value: SLICE_DEFAULTS.l,
  });
  // §7：3D 截面（当前切片值 ±0.05 带外点降透明度 + 截面导向线）。
  const [crossSection, setCrossSection] = useState(false);
  // ── CUS-UX-02 状态（§25/§29/§31/§37）──────────────────────────────────────
  // §25：投影模式默认 Orthographic（色彩空间分析需要几何稳定性）。
  const [projection, setProjection] = useState<ProjectionMode>("ORTHOGRAPHIC");
  // §31：OKLab 正交切片（L/a/b），默认 L=0.62（§21）。
  const [oklabSlice, setOklabSlice] = useState<SliceDefinition>({
    axis: "L",
    value: 0.62,
  });
  // §5–§8：Volume 点云层（默认关闭以避免遮挡既有 palette 轨迹与视觉基线）。
  const [showVolume, setShowVolume] = useState(false);
  // 2D 视图切片种类：OKLCH（L/C/H，UX-01 默认）或 OKLab（L/a/b，UX-02 §20）。
  const [sliceKind, setSliceKind] = useState<"oklch" | "oklab">("oklch");
  // §43：选色来源追踪（3D_PICK / SLICE_PICK / PARAMETER）。
  const [selectionSource, setSelectionSource] = useState<
    "3D_PICK" | "SLICE_PICK" | "PARAMETER" | null
  >(null);
  const hoverLabelRef = useRef<HTMLSpanElement>(null);
  const commitMapRef = useRef(false);
  // §45 / Phase 4.5：Volume 采样缓存改为模块级共享（sharedVolumeCache），
  // 这里仅保留渐进细化的当前分辨率（32 → 64 → 96，空闲时逐级提升）。
  const [volumeResolution, setVolumeResolution] = useState<32 | 48 | 64 | 96>(32);
  // ── 全屏模式 ──────────────────────────────────────────────────────────
  const panelRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const toggleFullscreen = useCallback(() => {
    const el = panelRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);
  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // ── §32：Color Explorer（依赖注入引擎函数；事件驱动组件状态）──────────────
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const brandRef = useRef(result.brand);
  brandRef.current = result.brand;
  const onCandidateRef = useRef(onCandidate);
  onCandidateRef.current = onCandidate;
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;
  const explorer = useMemo(
    () =>
      createColorExplorer({
        // §16：Lab/LCH 等非 OKLCH 空间坐标经逆变换回到感知锚点。
        coordinateToAnchor: (coordinate) => {
          if (coordinate.space === "lab") {
            const ok = oklabToOklch(
              xyzToOklab(
                labToXyz({
                  l: coordinate.x * 100,
                  a: coordinate.y * 125,
                  b: coordinate.z * 125,
                }),
              ),
            );
            return createColorAnchor({ l: ok.l, c: ok.c, h: ok.h });
          }
          if (coordinate.space === "lch") {
            const ok = oklabToOklch(
              xyzToOklab(
                labToXyz(
                  lchToLab({
                    l: coordinate.x * 100,
                    c: coordinate.y * 125,
                    h: coordinate.z,
                  }),
                ),
              ),
            );
            return createColorAnchor({ l: ok.l, c: ok.c, h: ok.h });
          }
          const ok = oklabToOklch({
            l: coordinate.x + 0.5,
            a: coordinate.y / 2,
            b: coordinate.z / 2,
          });
          return createColorAnchor({ l: ok.l, c: ok.c, h: ok.h });
        },
        gamutStatusOf: (anchor, target) =>
          gamutStatus({ l: anchor.l, c: anchor.c, h: anchor.h }, target),
        dirtyZoneOf: (anchor) =>
          dirtyZoneStatus(
            { l: anchor.l, c: anchor.c, h: anchor.h },
            { role: "primary", theme: modeRef.current },
          ) === "DIRTY",
        // §22–§24：候选锚点的 Palette 轨迹（generateOklchPalette 实时预览）。
        paletteOf: (anchor) => {
          const oklch: OKLCH = { l: anchor.l, c: anchor.c, h: anchor.h };
          const brand = brandRef.current;
          if (!brand) return { anchor, steps: [] };
          const palette = generateOklchPalette(
            { ...brand, oklch, oklab: oklchToOklab(oklch), input: { lch: oklch } },
            modeRef.current,
          );
          return {
            anchor,
            steps: STEPS.map((step) => {
              const design = colorDesign(palette.primary[step]);
              return {
                step,
                anchor: createColorAnchor({
                  l: design.l,
                  c: design.c,
                  h: design.h,
                }),
              };
            }),
          };
        },
      }),
    [],
  );
  // 小型发射器：UI 交互派发标准事件，状态由订阅端驱动（§37–§39）。
  useEffect(
    () =>
      explorer.events.subscribe((event) => {
        switch (event.type) {
          case "SPACE_CHANGE":
            setModel(event.payload.to as WorkSpace);
            break;
          case "SLICE_CHANGE":
            setSlice({ axis: event.payload.fixed, value: event.payload.value });
            break;
          case "GAMUT_CHANGE":
            setSurfaces((s) => ({
              ...s,
              [event.payload.target]: event.payload.visible,
            }));
            break;
          case "DIRTY_ZONE_TOGGLE":
            setLayers((l) => ({ ...l, dirtyZone: event.payload.visible }));
            break;
          case "CONTEXT_CHANGE": {
            const context = event.payload.context;
            if (context.startsWith("family:")) setFamily(context.slice(7));
            // mode 由父组件控制，不再本地切换
            break;
          }
          case "COLOR_SELECT":
          case "COLOR_DRAG":
            onCandidateRef.current(createColorAnchor({
              l: event.payload.coordinate.l,
              c: event.payload.coordinate.c,
              h: event.payload.coordinate.h,
            }));
            break;
          case "COLOR_COMMIT":
            onCommitRef.current(commitMapRef.current);
            break;
          case "COLOR_HOVER":
            if (hoverLabelRef.current)
              hoverLabelRef.current.textContent = event.payload
                ? `L ${event.payload.coordinate.l.toFixed(3)} · C ${event.payload.coordinate.c.toFixed(3)} · H ${(event.payload.coordinate.h ?? 0).toFixed(0)}°`
                : t("space.hoverCoords");
            break;
          case "PALETTE_UPDATE":
            // Palette 预览由 candidate 派生；事件面供契约与外部监听。
            break;
        }
      }),
    [explorer],
  );
  const changeSpace = (to: WorkSpace) =>
    explorer.events.dispatch({ type: "SPACE_CHANGE", payload: { from: model, to } });
  const changeSlice = (next: SliceState) =>
    explorer.events.dispatch({
      type: "SLICE_CHANGE",
      payload: {
        fixed: next.axis,
        value: next.value,
        horizontal: next.axis === "h" ? "C" : "H",
        vertical: next.axis === "l" ? "C" : "L",
      },
    });
  const toggleSurface = (target: "srgb" | "display-p3", visible: boolean) =>
    explorer.events.dispatch({
      type: "GAMUT_CHANGE",
      payload: { target, visible },
    });
  const toggleDirtyZone = (visible: boolean) =>
    explorer.events.dispatch({
      type: "DIRTY_ZONE_TOGGLE",
      payload: { visible },
    });
  // UX-02 §42：Color Selection Pipeline——统一 3D/切片/参数三来源为候选锚点。
  const pickFromOklch = (
    color: OKLCH,
    isDrag: boolean,
    source: "3D_PICK" | "SLICE_PICK" | "PARAMETER" = "SLICE_PICK",
  ) => {
    const anchor = explorer.select({
      space: "oklch",
      x: color.l,
      y: color.c,
      z: color.h ?? 0,
    });
    setSelectionSource(source);
    explorer.events.dispatch({
      type: isDrag ? "COLOR_DRAG" : "COLOR_SELECT",
      payload: { space: "oklch", coordinate: { l: anchor.l, c: anchor.c, h: anchor.h } },
    });
    explorer.events.dispatch({ type: "PALETTE_UPDATE", payload: { anchor } });
  };
  // UX-02 §19/§20：OKLab 切片拾取——连续 OKLab 坐标 → OKLCH 候选。
  const pickFromOklab = (
    lab: { l: number; a: number; b: number },
    isDrag: boolean,
  ) => {
    const ok = oklabToOklch(lab);
    pickFromOklch({ l: ok.l, c: ok.c, h: ok.h }, isDrag, "SLICE_PICK");
  };
  const pick = (color: OKLCH, isDrag: boolean) =>
    pickFromOklch(color, isDrag, "SLICE_PICK");
  const commit = (mapFirst: boolean) => {
    if (!candidate) return;
    commitMapRef.current = mapFirst;
    const validation = explorer.validate(candidate);
    explorer.events.dispatch({
      type: "COLOR_COMMIT",
      payload: {
        anchor: candidate,
        validation: {
          gamut: validation.gamut,
          contrast: validation.contrast,
          dirtyZone: validation.dirtyZone,
          palette: validation.palette,
        },
      },
    });
  };

  const tokens = result.theme[mode] ?? result.theme.light ?? result.theme.dark!;
  const families = [
    "primary",
    "secondary",
    "accent",
    "neutral",
    "success",
    "warning",
    "danger",
    "info",
    "feedback",
  ];
  const colors = Object.entries(tokens.primitive).filter(([key]) =>
    family === "all"
      ? families.some((f) => key.startsWith(`${f}.`))
      : key.startsWith(`${family}.`),
  );
  const meshes = useMemo(
    () => ({
      srgb: boundary(model, "srgb"),
      "display-p3": boundary(model, "display-p3"),
    }),
    [model],
  );
  const surfaceTriangles = (["srgb", "display-p3"] as const).map(
    (target) => ({ target, triangles: meshes[target] }),
  );
  // §7：截面带外判定（L/C 轴 ±0.05，H 轴 ±18°）。
  const sectionDistant = (oklch: OKLCH) => {
    if (!crossSection) return false;
    if (slice.axis === "h")
      return Math.abs((oklch.h ?? 0) - slice.value) > 18;
    return Math.abs(oklch[slice.axis] - slice.value) > 0.05;
  };
  // §7：截面导向线 3D 点数组（WebGL 渲染器使用）。
  const sectionGuide3D = useMemo<Point[]>(() => {
    if (!crossSection) return [];
    if (slice.axis === "l")
      return Array.from({ length: 73 }, (_, i) =>
        position({ l: slice.value, c: 0.3, h: i * 5 }, model),
      );
    if (slice.axis === "h")
      return Array.from({ length: 21 }, (_, i) => {
        const l = 1 - i / 20;
        return position({ l, c: 0.3 * l, h: slice.value }, model);
      });
    return Array.from({ length: 73 }, (_, i) =>
      position({ l: 0.55, c: slice.value, h: i * 5 }, model),
    );
  }, [crossSection, slice.axis, slice.value, model]);
  // §44：3D 内的 Dirty Zone 元素——引擎包络与 sRGB 容量之间的脏带点阵。
  const dirtyDots = useMemo(() => {
    if (!layers.dirtyZone) return [];
    const dots: { key: string; point: Point }[] = [];
    for (let i = 1; i < 20; i++)
      for (let j = 0; j < 36; j++) {
        const l = i / 20,
          h = j * 10;
        try {
          const env = qualityEnvelope(l, h, "primary", mode);
          const cap = mapOklchToGamut({ l, c: 2, h }, "srgb").c;
          if (env.max < cap - 1e-6)
            dots.push({
              key: `${i}-${j}`,
              point: position(
                { l, c: Math.min((env.max + cap) / 2, cap), h },
                model,
              ),
            });
        } catch {
          /* 采样失败跳过 */
        }
      }
    return dots;
  }, [layers.dirtyZone, mode, model]);
  // §44：3D 内的对比参考元素——与背景对比不足 4.5:1 的设计点加光环。
  const haloKeys = useMemo(() => {
    if (!layers.contrastRef || !background) return new Set<string>();
    let bgY: number;
    try {
      bgY = luminanceOf(colorRgb(background));
    } catch {
      return new Set<string>();
    }
    const set = new Set<string>();
    for (const [key, color] of colors) {
      try {
        const y = luminanceOf(oklchToRgb(colorDesign(color), "srgb"));
        const ratio = (Math.max(y, bgY) + 0.05) / (Math.min(y, bgY) + 0.05);
        if (ratio < 4.5) set.add(key);
      } catch {
        /* 采样失败跳过 */
      }
    }
    return set;
    // colors 派生自 result 与 mode。
  }, [layers.contrastRef, background, result, mode]);

  // ── 候选条（§20/§21）：徽标 + Palette 预览 + 提交 ─────────────────────────
  const candidateInfo = useMemo(() => {
    if (!candidate) return null;
    const oklch: OKLCH = { l: candidate.l, c: candidate.c, h: candidate.h };
    let mapped: OKLCH | null = null;
    try {
      mapped = mapOklchToGamut(oklch, "srgb");
    } catch {
      mapped = null;
    }
    return {
      oklch,
      srgb: gamutStatus(oklch, "srgb"),
      p3: gamutStatus(oklch, "display-p3"),
      dirty: dirtyZoneStatus(oklch, { role: "primary", theme: mode }),
      mapped,
    };
  }, [candidate, mode]);
  const preview: PalettePreview | null = useMemo(
    () => (candidate ? explorer.preview(candidate) : null),
    // explorer.preview 经 refs 读取 brand/mode；显式依赖触发重算。
    [candidate, explorer, mode, result],
  );
  const slicePaletteSteps = useMemo<OKLCH[]>(() => {
    if (candidate && preview)
      return preview.steps.map((s) => ({
        l: s.anchor.l,
        c: s.anchor.c,
        h: s.anchor.h,
      }));
    try {
      const palette = generateOklchPalette(result.brand, mode);
      return STEPS.map((step) => colorDesign(palette.primary[step]));
    } catch {
      return [];
    }
  }, [candidate, preview, result.brand, mode]);
  // ── CUS-UX-02 §5–§8：Volume 采样（懒加载 + 缓存，Renderer 不自行计算颜色）──
  // 采样密度由性能配置决定（§7）；Designer 默认 12³ + 自适应边界细化（§8），
  // 仅在 Volume 图层开启时计算，结果按 space:gamut:resolution 缓存（§45）。
  const volumeSamplerDeps = useMemo<VolumeSamplerDeps>(
    () => ({
      toOklch: (lab: Oklab) => oklabToOklch(lab),
      gamutOf: (lab: Oklab, target) => {
        // 廉价三态判定：直接 isInGamut + 一次色度探针，避免 gamutStatus
        // 对域外点的二分搜索（Volume 采样需对数千点调用，性能敏感）。
        const ok = oklabToOklch(lab);
        if (ok.l <= 0 || ok.l >= 1 || ok.c < 1e-7) return "IN_GAMUT";
        if (!isInGamut(oklchToRgb(ok, target))) return "OUT_OF_GAMUT";
        const probe = oklchToRgb(
          { l: ok.l, c: ok.c + Math.max(0.005, ok.c * 0.02), h: ok.h },
          target,
        );
        return isInGamut(probe) ? "IN_GAMUT" : "NEAR_BOUNDARY";
      },
      dirtyOf: (lab: Oklab) => {
        try {
          const ok = oklabToOklch(lab);
          return evaluateDirtyZone({ l: ok.l, c: ok.c, h: ok.h ?? 0 }).status;
        } catch {
          return "CLEAR";
        }
      },
      displayOf: (lab: Oklab) => {
        try {
          const ok = oklabToOklch(lab);
          const mapped = mapOklchToGamut(
            { l: ok.l, c: ok.c, h: ok.h },
            "srgb",
          );
          return oklchToRgb(mapped, "srgb");
        } catch {
          return { r: 0.5, g: 0.5, b: 0.5 };
        }
      },
    }),
    [],
  );
  // 采样依赖变化时清空共享缓存并推进代次，避免旧点云脏命中（Phase 4.5 正确性护栏）。
  const samplerGenRef = useRef(0);
  const prevDepsRef = useRef(volumeSamplerDeps);
  if (prevDepsRef.current !== volumeSamplerDeps) {
    prevDepsRef.current = volumeSamplerDeps;
    samplerGenRef.current += 1;
    derivedVolumeCache.clear();
    sharedVolumeCache.clear();
  }
  const samplerGen = samplerGenRef.current;

  // 渐进细化：开启 Volume 后，空闲时逐级提升采样密度（32 → 64 → 96）。
  // 每级都命中 sharedVolumeCache/derivedVolumeCache，避免重复采样；组件卸载或
  // 关闭图层时取消待执行的空闲任务（cleanup），杜绝残留定时器/回调。
  useEffect(() => {
    if (!showVolume) return;
    setVolumeResolution(32);
    const tiers: (32 | 48 | 64 | 96)[] = [64, 96];
    let cancelled = false;
    let idx = 0;
    let handle: number | ReturnType<typeof setTimeout> | null = null;
    const ric =
      typeof requestIdleCallback === "function"
        ? requestIdleCallback
        : (cb: IdleRequestCallback) =>
            setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 16 } as IdleDeadline), 200);
    const cic =
      typeof cancelIdleCallback === "function"
        ? cancelIdleCallback
        : (h: number) => clearTimeout(h as unknown as ReturnType<typeof setTimeout>);
    const step: IdleRequestCallback = () => {
      if (cancelled || idx >= tiers.length) return;
      setVolumeResolution(tiers[idx++]);
      handle = ric(step, { timeout: 800 });
    };
    handle = ric(step, { timeout: 800 });
    return () => {
      cancelled = true;
      if (handle != null) cic(handle as unknown as number);
    };
  }, [showVolume, samplerGen]);

  const volumePointsData = useMemo(() => {
    if (!showVolume) return undefined;
    const resolution = volumeResolution;
    // 派生结果命中 → 直接返回，跳过 count 次 volumePointAt 的逐点 JS 对象展开。
    const derivedKey = `${samplerGen}:${model}:${resolution}`;
    const cachedDerived = derivedVolumeCache.get(derivedKey);
    if (cachedDerived) return cachedDerived;
    const key = {
      space: "OKLAB" as const,
      gamut: ["srgb", "display-p3"] as ("srgb" | "display-p3")[],
      resolution,
    };
    let points = sharedVolumeCache.get(key);
    if (!points) {
      points = sampleColorVolume(volumeSamplerDeps, {
        resolution,
        adaptive: true,
        refinementLevels: 1,
      });
      sharedVolumeCache.set(key, points);
    }
    // CUS-IMPLEMENTATION-04 §9：从 ColorVolumeData TypedArray 转为渲染数据。
    const renderData: VolumeRenderPoint[] = [];
    const count = volumePointCount(points);
    for (let i = 0; i < count; i++) {
      const p = volumePointAt(points, i);
      const oklch = p.oklch;
      const rgb = p.displayColor;
      const displayColor = `rgb(${Math.round(rgb.r * 255)},${Math.round(rgb.g * 255)},${Math.round(rgb.b * 255)})`;
      renderData.push({
        pos: position(oklch, model) as Point,
        lab: p.lab,
        displayColor,
        gamut: p.gamut.srgb,
        dirty: p.dirtyZone,
      });
    }
    derivedVolumeCache.set(derivedKey, renderData);
    return renderData;
  }, [showVolume, volumeSamplerDeps, model, volumeResolution, samplerGen]);
  // ── §5：WebGL 3D 渲染数据 ────────────────────────────────────────────────
  const webglData = useMemo(
    () => ({
      gamutMeshes: surfaceTriangles.map((s) => ({
        triangles: s.triangles,
        target: s.target,
      })),
      colorPoints: colors.map(([key, color]) => {
        const design = colorDesign(color);
        const mappedOklch = colorOutput(color, space).mapped;
        return {
          key,
          color,
          designPos: position(design, model) as Point,
          mappedPos: position(mappedOklch, model) as Point,
          designColor: renderColor(color),
          mappedColor: renderColor(color, space),
          sectionDistant: sectionDistant(design),
        };
      }),
      dirtyDots: dirtyDots.map((d) => ({ key: d.key, pos: d.point as Point })),
      paletteTrails: families.map((f) => {
        const familyColors = colors.filter(([key]) =>
          new RegExp(`^${f}\\.\\d+$`).test(key),
        );
        return {
          family: f,
          points: familyColors.map(([, c]) =>
            position(colorDesign(c), model),
          ) as Point[],
        };
      }),
      sectionGuide: sectionGuide3D as Point[],
      candidatePos:
        candidateInfo && viewMode === "space"
          ? (position(candidateInfo.oklch, model) as Point)
          : null,
      candidateColor: candidateInfo
        ? cssOk(candidateInfo.oklch)
        : "transparent",
    }),
    [
      surfaceTriangles,
      colors,
      dirtyDots,
      families,
      sectionGuide3D,
      candidateInfo,
      viewMode,
      model,
      space,
    ],
  );
  return (
    <section ref={panelRef} className={`space-panel${fullscreen ? " space-panel-fullscreen" : ""}`}>
      <div className="space-controls" role="group" aria-label={t("space.ariaViewMode")}>
        <button
          type="button"
          className="outline-button"
          aria-pressed={viewMode === "space"}
          onClick={() => setViewMode("space")}
        >
          {t("space.view3D")}
        </button>
        <button
          type="button"
          className="outline-button"
          aria-pressed={viewMode === "slice"}
          onClick={() => setViewMode("slice")}
        >
          {t("space.view2D")}
        </button>
        <button
          type="button"
          className="outline-button fullscreen-button"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? t("space.exitFullscreen") : t("space.fullscreen")}
          title={fullscreen ? t("space.exitFullscreen") : t("space.fullscreen")}
        >
          {fullscreen ? t("space.exitFullscreenIcon") : t("space.fullscreenIcon")}
        </button>
        <span>{t("space.spaceLabel")}{" "}</span>
        <CusSelect
          value={model}
          disabled={viewMode === "slice"}
          onValueChange={(v) => changeSpace(v as WorkSpace)}
        >
          <CusSelectTrigger aria-label={t("space.ariaCoordSpace")} title={viewMode === "slice" ? t("space.sliceOnlyOkLCH") : undefined}>
            {{ oklab: "Oklab", oklch: "OKLCH", lab: "CIELab (D65)", lch: "CIELCh (D65)" }[model] ?? model}
          </CusSelectTrigger>
          <CusSelectContent>
            <CusSelectItem value="oklab">Oklab</CusSelectItem>
            <CusSelectItem value="oklch">OKLCH</CusSelectItem>
            <CusSelectItem value="lab">CIELab (D65)</CusSelectItem>
            <CusSelectItem value="lch">CIELCh (D65)</CusSelectItem>
          </CusSelectContent>
        </CusSelect>
        <span>{t("space.familyLabel")}{" "}</span>
        <CusSelect
          value={family}
          onValueChange={(v) =>
            explorer.events.dispatch({
              type: "CONTEXT_CHANGE",
              payload: { context: `family:${v}` },
            })
          }
        >
          <CusSelectTrigger aria-label={t("space.ariaFamilyFilter")}>
            {family}
          </CusSelectTrigger>
          <CusSelectContent>
            {["all", ...families].map((f) => (
              <CusSelectItem key={f} value={f}>{f}</CusSelectItem>
            ))}
          </CusSelectContent>
        </CusSelect>
        {/* UX-02 §25/§38：投影模式 ToggleGroup（默认 Orthographic）。 */}
        {viewMode === "space" && (
          <>
            <span>{t("space.projectionLabel")}{" "}</span>
            <ToggleGroup.Root
              type="single"
              className="segmented"
              aria-label={t("space.ariaProjection")}
              value={projection}
              onValueChange={(v) => {
                if (v === "ORTHOGRAPHIC" || v === "PERSPECTIVE")
                  setProjection(v);
              }}
            >
              <ToggleGroup.Item value="ORTHOGRAPHIC">{t("space.orthographic")}</ToggleGroup.Item>
              <ToggleGroup.Item value="PERSPECTIVE">{t("space.perspective")}</ToggleGroup.Item>
            </ToggleGroup.Root>
          </>
        )}
        {/* UX-02 §20/§38：2D 切片种类（OKLab L/a/b 或 OKLCH L/C/H）。 */}
        {viewMode === "slice" && (
          <>
            <span>{t("space.sliceLabel")}{" "}</span>
            <ToggleGroup.Root
              type="single"
              className="segmented"
              aria-label={t("space.ariaSliceKind")}
              value={sliceKind}
              onValueChange={(v) => {
                if (v === "oklab" || v === "oklch") setSliceKind(v);
              }}
            >
              <ToggleGroup.Item value="oklab">{t("slice.axisLAB")}</ToggleGroup.Item>
              <ToggleGroup.Item value="oklch">{t("slice.axisLCH")}</ToggleGroup.Item>
            </ToggleGroup.Root>
          </>
        )}
      </div>
      <div className="space-controls" data-testid="layer-toggles">
        <label>
          <CusCheckbox
            checked={layers.hueRing}
            onCheckedChange={(v) =>
              setLayers({ ...layers, hueRing: !!v })
            }
          />
          {t("space.layerHueRing")}
        </label>
        <label>
          <CusCheckbox
            checked={layers.lightnessGrid}
            onCheckedChange={(v) =>
              setLayers({ ...layers, lightnessGrid: !!v })
            }
          />
          {t("space.layerLightnessGrid")}
        </label>
        <label>
          <CusCheckbox
            checked={layers.gamutBoundary}
            onCheckedChange={(v) =>
              setLayers({ ...layers, gamutBoundary: !!v })
            }
          />
          {t("space.layerGamutBoundary")}
        </label>
        {/* UX-02 §38：Dirty Zone → Switch（不自行实现基础交互）。 */}
        <label className="switch-label">
          <CusSwitch
            checked={layers.dirtyZone}
            onCheckedChange={(v) => toggleDirtyZone(!!v)}
            aria-label={t("space.ariaDirtyZone")}
          />
          {t("space.layerDirtyZone")}
        </label>
        {/* UX-02 §5–§8：Volume 点云层（仅 3D + OKLab 空间可用）。 */}
        {viewMode === "space" && model === "oklab" && (
          <label className="switch-label">
            <CusSwitch
              checked={showVolume}
              onCheckedChange={(v) => setShowVolume(!!v)}
              aria-label={t("space.ariaVolume")}
            />
            {t("space.layerVolume")}
          </label>
        )}
        <label>
          <CusCheckbox
            checked={layers.paletteTrail}
            onCheckedChange={(v) =>
              setLayers({ ...layers, paletteTrail: !!v })
            }
          />
          {t("space.layerPaletteTrail")}
        </label>
        <label>
          <CusCheckbox
            checked={layers.contrastRef}
            onCheckedChange={(v) =>
              setLayers({ ...layers, contrastRef: !!v })
            }
          />
          {t("space.layerContrastRef")}
        </label>
        {(["srgb", "display-p3"] as const).map((target) => (
          <label key={target}>
            <CusCheckbox
              checked={surfaces[target]}
              onCheckedChange={(v) => toggleSurface(target, !!v)}
            />
            {target}{t("space.boundarySuffix")}
          </label>
        ))}
        {viewMode === "space" && (
          <label>
            <CusCheckbox
              aria-label={t("space.ariaCrossSection")}
              checked={crossSection}
              onCheckedChange={(v) => setCrossSection(!!v)}
            />
            {t("space.layerCrossSection")}
          </label>
        )}
      </div>
      <p className="muted">
        {viewMode === "space"
          ? t("space.hint3D")
          : t("space.hint2D")}
      </p>
      {viewMode === "space" ? (
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            // CUS-IMPLEMENTATION-04 §59：键盘交互——Arrow 微调锚点，Enter 提交，Escape 取消。
            const step = e.shiftKey ? 5 : 1;
            const chromaStep = e.shiftKey ? 0.02 : 0.005;
            if (e.key === "Enter") {
              e.preventDefault();
              onCommitRef.current(false);
              return;
            }
            if (e.key === "Escape") {
              e.preventDefault();
              onCandidateRef.current(null);
              return;
            }
            if (e.key.startsWith("Arrow") && candidate) {
              e.preventDefault();
              const oklch = { l: candidate.l, c: candidate.c, h: candidate.h ?? 0 };
              if (e.key === "ArrowLeft") oklch.h = (oklch.h - step + 360) % 360;
              if (e.key === "ArrowRight") oklch.h = (oklch.h + step) % 360;
              if (e.key === "ArrowUp") oklch.c = Math.max(0, oklch.c + chromaStep);
              if (e.key === "ArrowDown") oklch.c = Math.max(0, oklch.c - chromaStep);
              pickFromOklch(oklch, false, "PARAMETER");
            }
          }}
        >
          <ColorSpace3D
            {...webglData}
            model={model}
            layers={layers}
            surfaces={surfaces}
            crossSection={crossSection}
            rotation={rotation}
            zoom={zoom}
            pan={pan}
            haloKeys={haloKeys}
            projection={projection}
            volumePoints={volumePointsData}
            slice={model === "oklab" ? oklabSlice : null}
            onVolumePick={(_lab, oklch) => {
              // UX-02 §18–§19/§43：3D 拾取产生连续坐标候选（source=3D_PICK）。
              pickFromOklch(
                { l: oklch.l, c: oklch.c, h: oklch.h },
                false,
                "3D_PICK",
              );
            }}
            onSelect={(name, color) =>
              onSelect(`${tokens.mode}.${name}`, color)
            }
          />
        </div>
      ) : sliceKind === "oklab" ? (
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            // CUS-IMPLEMENTATION-04 §59：切片视图键盘交互。
            const step = e.shiftKey ? 5 : 1;
            const chromaStep = e.shiftKey ? 0.02 : 0.005;
            if (e.key === "Enter") { e.preventDefault(); onCommitRef.current(false); return; }
            if (e.key === "Escape") { e.preventDefault(); onCandidateRef.current(null); return; }
            if (e.key.startsWith("Arrow") && candidate) {
              e.preventDefault();
              const oklch = { l: candidate.l, c: candidate.c, h: candidate.h ?? 0 };
              if (e.key === "ArrowLeft") oklch.h = (oklch.h - step + 360) % 360;
              if (e.key === "ArrowRight") oklch.h = (oklch.h + step) % 360;
              if (e.key === "ArrowUp") oklch.c = Math.max(0, oklch.c + chromaStep);
              if (e.key === "ArrowDown") oklch.c = Math.max(0, oklch.c - chromaStep);
              pickFromOklch(oklch, false, "PARAMETER");
            }
          }}
        >
        <OklabSliceView
          anchor={result.brand.oklch}
          slice={oklabSlice}
          mode={tokens.mode}
          background={background}
          layers={{
            dirtyZone: layers.dirtyZone,
            contrast: layers.contrastRef,
          }}
          onPick={(lab) => {
            setSelectionSource("SLICE_PICK");
            pickFromOklab(lab, false);
          }}
          onDrag={(lab) => {
            setSelectionSource("SLICE_PICK");
            pickFromOklab(lab, true);
          }}
          onSlice={setOklabSlice}
          onHover={(lab) => {
            if (hoverLabelRef.current)
              hoverLabelRef.current.textContent = lab
                ? `L ${lab.l.toFixed(3)} · a ${lab.a.toFixed(3)} · b ${lab.b.toFixed(3)}`
                : t("space.hoverCoords");
          }}
        />
        </div>
      ) : (
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 5 : 1;
            const chromaStep = e.shiftKey ? 0.02 : 0.005;
            if (e.key === "Enter") { e.preventDefault(); onCommitRef.current(false); return; }
            if (e.key === "Escape") { e.preventDefault(); onCandidateRef.current(null); return; }
            if (e.key.startsWith("Arrow") && candidate) {
              e.preventDefault();
              const oklch = { l: candidate.l, c: candidate.c, h: candidate.h ?? 0 };
              if (e.key === "ArrowLeft") oklch.h = (oklch.h - step + 360) % 360;
              if (e.key === "ArrowRight") oklch.h = (oklch.h + step) % 360;
              if (e.key === "ArrowUp") oklch.c = Math.max(0, oklch.c + chromaStep);
              if (e.key === "ArrowDown") oklch.c = Math.max(0, oklch.c - chromaStep);
              pickFromOklch(oklch, false, "PARAMETER");
            }
          }}
        >
        <SliceView
          anchor={result.brand.oklch}
          slice={slice}
          mode={tokens.mode}
          background={background}
          paletteSteps={slicePaletteSteps}
          layers={{
            dirtyZone: layers.dirtyZone,
            contrast: layers.contrastRef,
            palettePath: layers.paletteTrail,
          }}
          onPick={(color) => pick(color, false)}
          onDrag={(color) => pick(color, true)}
          onSlice={changeSlice}
          onHover={(color) =>
            explorer.events.dispatch({
              type: "COLOR_HOVER",
              payload: color
                ? {
                    space: "oklch",
                    coordinate: { l: color.l, c: color.c, h: color.h ?? 0 },
                  }
                : null,
            })
          }
        />
        </div>
      )}
      {candidate && candidateInfo && (
        <div className="candidate-bar" data-testid="candidate-bar">
          <span
            className="candidate-swatch"
            style={{ background: cssOk(candidateInfo.oklch) }}
            aria-hidden="true"
          />
          <div className="candidate-info">
            <div className="candidate-badges">
              <span
                className={badgeClass(candidateInfo.srgb)}
                data-gamut-status={candidateInfo.srgb}
              >
                sRGB {t(GAMUT_LABEL_KEYS[candidateInfo.srgb] as Parameters<typeof t>[0])}
              </span>
              <span
                className={badgeClass(candidateInfo.p3)}
                data-gamut-status={candidateInfo.p3}
              >
                P3 {t(GAMUT_LABEL_KEYS[candidateInfo.p3] as Parameters<typeof t>[0])}
              </span>
              <span
                className={
                  candidateInfo.dirty === "DIRTY"
                    ? "badge badge-warn"
                    : "badge badge-ok"
                }
                data-dirty-status={candidateInfo.dirty}
              >
                {candidateInfo.dirty === "DIRTY"
                  ? t("space.dirtyZone")
                  : t("space.cleanZone")}
              </span>
              {/* UX-02 §43：选色来源标记（3D_PICK / SLICE_PICK / PARAMETER）。 */}
              {selectionSource && (
                <span
                  className="badge badge-source"
                  data-selection-source={selectionSource}
                >
                  {t("space.sourceLabel")}
                  {selectionSource === "3D_PICK"
                    ? t("space.source3DPick")
                    : selectionSource === "SLICE_PICK"
                      ? t("space.sourceSlicePick")
                      : t("space.sourceParam")}
                </span>
              )}
              <span className="muted" ref={hoverLabelRef}>
                {t("space.hoverCoords")}
              </span>
            </div>
            {preview && preview.steps.length > 0 && (
              <div
                className="candidate-preview"
                data-testid="candidate-palette"
                aria-label={t("space.ariaCandidatePalette")}
              >
                {preview.steps.map(({ step, anchor }) => (
                  <span
                    key={step}
                    className="candidate-step"
                    style={{
                      background: cssOk({
                        l: anchor.l,
                        c: anchor.c,
                        h: anchor.h,
                      }),
                    }}
                    title={`primary.${step}`}
                  >
                    {step}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="candidate-actions">
            <button
              type="button"
              className="primary-button"
              disabled={candidateInfo.srgb === "OUT_OF_GAMUT"}
              onClick={() => commit(false)}
            >
              {t("space.submitPrimary")}
            </button>
            {candidateInfo.srgb === "OUT_OF_GAMUT" && (
              <button
                type="button"
                className="outline-button"
                onClick={() => commit(true)}
              >
                {t("space.mapThenSubmit")}
              </button>
            )}
            <button
              type="button"
              className="text-button"
              onClick={() => onCandidate(null)}
            >
              {t("space.abandon")}
            </button>
          </div>
        </div>
      )}
      {viewMode === "space" && (
        <div className="space-controls">
          <button
            onClick={() => setRotation((r) => ({ ...r, yaw: r.yaw - 0.2 }))}
          >
            {t("space.rotateLeft")}
          </button>
          <button
            onClick={() => setRotation((r) => ({ ...r, yaw: r.yaw + 0.2 }))}
          >
            {t("space.rotateRight")}
          </button>
          <button onClick={() => setZoom((z) => Math.min(2, z + 0.1))}>
            {t("space.zoomIn")}
          </button>
          <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}>
            {t("space.zoomOut")}
          </button>
          <button onClick={() => setPan((p) => ({ x: p.x - 20, y: 0 }))}>
            {t("space.panLeft")}
          </button>
          <button onClick={() => setPan((p) => ({ x: p.x + 20, y: 0 }))}>
            {t("space.panRight")}
          </button>
          <button
            onClick={() => {
              setRotation({ yaw: 0.6, pitch: 0.35 });
              setZoom(1.6);
              setPan({ x: 0, y: 0 });
            }}
          >
            {t("space.resetView")}
          </button>
        </div>
      )}
      <details>
        <summary>{t("space.accessibleTable", { count: colors.length })}</summary>
        <div className="token-table">
          <table>
            <thead>
              <tr>
                <th>{t("space.colColor")}</th>
                <th>{t("space.colDesignOklch")}</th>
                <th>{t("space.colMappedOklch", { space })}</th>
              </tr>
            </thead>
            <tbody>
              {colors.map(([key, c]) => (
                <tr key={key}>
                  <td>
                    <button
                      onClick={() => onSelect(`${tokens.mode}.${key}`, c)}
                    >
                      {key}
                    </button>
                  </td>
                  <td>
                    {Object.values(colorDesign(c))
                      .map((v) => v?.toFixed(5) ?? t("space.notApplicable"))
                      .join(" / ")}
                  </td>
                  <td>
                    {Object.values(colorOutput(c, space).mapped)
                      .map((v) => v?.toFixed(5) ?? t("space.notApplicable"))
                      .join(" / ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
