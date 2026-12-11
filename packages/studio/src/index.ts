/**
 * CUS-00-03 §6/§13：Studio 表现层——运行时相关的可视化适配器。
 *
 * Phase 4.1：`renderer.ts` 因引用 DOM（HTMLCanvasElement）从 @cus/core 迁入，
 * 恢复 Foundation 层运行时中立。explorer/volume/picker/camera 为纯数学/领域模型
 * （无 DOM/three/react 依赖），保留在 @cus/core。
 *
 * @experimental CUS-08-01 §7.4
 */
export * from "./viz/renderer";
