# @cus/studio

Designer Studio 表现层（CUS-00-03 §6 / CUS-07）。Phase 4.1 由空壳 shim 转正，承接自 `@cus/core` 迁出的**渲染实现**，恢复 core 的运行时中立。依赖 `core`。

## 职责
- `viz/renderer.ts`：色彩空间 3D 渲染实现（纯数学模型 `explorer/volume/picker/camera` 仍留在 core）。
- 后续承接 CUS-07 的视口/交互编排。

## 迁出策略（Phase 4.1）
先 re-export 兼容 1 个版本再切断；迁移前后跑 Playwright 视觉回归。
