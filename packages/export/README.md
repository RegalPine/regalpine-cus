# @cus/export

导出/序列化层（CUS-08-02 / CUS-05）。把 `ThemeResult` 转为 CSS / JSON / 设计工具格式。依赖 `core`、`color`、`theme`。

## 关键导出
- `exportTheme(result, format, options): string`；`ExportFormat`（css/json/…）、`ExportOptions`（类型自本包，经 `@cus/application` 透出）。
