// 覆盖率回归闸门（AC-11 / §13）
//
// 这是全套 MCP 测试里最重要的一条断言：`tools/list` 的名称集合必须**恰好等于**
// ARCHITECTURE.md §6.4 覆盖矩阵的 27 个 tool。多一个少一个都算红——
// 少一个是页面能力有缺口，多一个是凭空造 tool（矩阵无依据）。
// 期望集合直接从文档表格的「MCP tool」列提取，因此文档一改测试就跟着变，
// 不允许出现「文档说 27、代码给 26」的静默漂移。
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { TOOLS, TOOL_NAMES } from "../../apps/mcp/src/tools/index.ts";

const REPO_ROOT = resolve(__dirname, "../..");
const ARCHITECTURE = relative(REPO_ROOT, resolve(__dirname, "../../docs/mcp/ARCHITECTURE.md")).replace(/\\/g, "/");

/** 从 §6.4 表格的「MCP tool」列解析出被引用的 tool 名（一行可含多个，如 #25）。 */
function matrixToolNames(): string[] {
  const text = readFileSync(resolve(REPO_ROOT, ARCHITECTURE), "utf8");
  const section = text.slice(text.indexOf("### 6.4"), text.indexOf("### 6.5"));
  expect(section.length, "§6.4 小节必须存在").toBeGreaterThan(0);
  const names = new Set<string>();
  for (const line of section.split("\n")) {
    // 只取表格数据行（以 `| <数字> |` 开头）
    if (!/^\|\s*\d+\s*\|/.test(line)) continue;
    const cells = line.split("|").map((cell) => cell.trim());
    // 列序：`|` # `|` 路由 `|` 能力 `|` 算法落点 `|` 用例 `|` tool `|` 状态 `|`
    const toolCell = cells[6];
    if (!toolCell) continue;
    for (const match of toolCell.matchAll(/cus_[a-z]+_[a-z_]+/g)) names.add(match[0]);
  }
  return [...names].sort();
}

describe("apps/mcp · §6.4 覆盖率回归", () => {
  it("注册清单为 27 项且名称唯一", () => {
    expect(TOOLS).toHaveLength(27);
    expect(new Set(TOOL_NAMES).size).toBe(27);
  });

  it("名称集合 ≡ §6.4 矩阵的 tool 列", () => {
    expect([...TOOL_NAMES].sort()).toEqual(matrixToolNames());
  });

  it("矩阵声明的 32 项能力全部落到具体 tool（无「待新增」残留）", () => {
    const text = readFileSync(resolve(REPO_ROOT, ARCHITECTURE), "utf8");
    const section = text.slice(text.indexOf("### 6.4"), text.indexOf("### 6.5"));
    const registered = new Set(TOOL_NAMES);
    for (const line of section.split("\n")) {
      if (!/^\|\s*\d+\s*\|/.test(line)) continue;
      const cells = line.split("|").map((cell) => cell.trim());
      const toolCell = cells[6] ?? "";
      for (const match of toolCell.matchAll(/cus_[a-z]+_[a-z_]+/g)) {
        expect(registered.has(match[0]), `§6.4 引用了未注册的 tool：${match[0]}`).toBe(true);
      }
      // 状态列不得再出现「待新增」
      expect(cells[7] ?? "", `矩阵行仍标「待新增」：${toolCell}`).not.toContain("待新增");
    }
  });

  it("每个 tool 的元数据齐全且命名符合 cus_<域>_<动作>", () => {
    for (const def of TOOLS) {
      expect(def.name, "tool 名需符合 cus_<域>_<动作>").toMatch(/^cus_[a-z]+_[a-z_]+$/);
      expect(def.title.length, `${def.name} 缺 title`).toBeGreaterThan(0);
      expect(def.description.length, `${def.name} 缺 description`).toBeGreaterThan(20);
      expect(def.run, `${def.name} 缺 run`).toBeTypeOf("function");
      expect(def.input, `${def.name} 缺 input schema`).toBeDefined();
    }
  });

  it("input schema 均为对象形，可被 SDK 转为 JSON Schema", () => {
    for (const def of TOOLS) {
      // 不依赖 zod 内部字段名（v3 `_def.typeName` / v4 `_def.type`），看类名最稳。
      expect((def.input as unknown as object).constructor.name, `${def.name} 的 input 不是 z.object()`).toBe("ZodObject");
    }
  });
});
