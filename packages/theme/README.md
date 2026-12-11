# @cus/theme

主题模型层（CUS-05 系列）。Phase 2.4 将 719 行单文件按职责拆分。依赖 `core`、`color`、`palette`。

## 模块划分
- `model.ts`：`ThemeResult / ThemeOptions / BrandInput` 等领域对象（CUS-05-01）。
- `mapping.ts`：Token 映射（CUS-05-02）。
- `semantic.ts`：语义角色绑定（CUS-05-03）。
- `modes.ts`：明暗模式（CUS-05-04）。
- `index.ts`：barrel 重导出，保持向后兼容。

## 关键函数
`createTheme(source, options): ThemeResult`（即时、无验证的快速路径，供 application 的 `previewTheme` 复用）。
