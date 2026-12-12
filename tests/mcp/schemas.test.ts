// schema 契约回归（§13 / D-4）
//
// 两件事必须被机器守住：
// 1. tool 侧枚举取值 ≡ 域常量集合（任一侧改动即红，杜绝「页面支持但 tool 少一档」）；
// 2. `apps/mcp` 内不出现新的字面量枚举 / 字面量类型联合（红线 #2），
//    也不出现 fs / 网络 / 子进程 / env 依赖（红线 #5，§1.2 边界）。
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import {
  ARTIFACT_KINDS,
  CICD_TARGETS,
  CONTRAST_STATUSES,
  CVD_SIMULATION_MODES,
  CVD_TYPES,
  EXPORT_FORMATS,
  GAMUT_KEYS,
  GAMUT_POLICIES,
  MAPPING_STRATEGIES,
  NAMING_CONVENTIONS,
  PRESET_EXPORT_FORMATS,
  PRESET_FAMILIES,
  PRESET_FAMILY_FILTERS,
  QUALITY_DIMENSIONS,
  RGB_SPACES,
  SEMANTIC_PROFILE_STRATEGIES,
  SEMANTIC_ROLES,
  SLICE_AXES,
  THEME_MODES,
} from "@cus/application";
import { describe, expect, it } from "vitest";
import { artifactKindSchema, cicdTargetSchema, contrastStatusSchema, cvdModeSchema, gamutKeySchema, mappingStrategySchema, presetExportFormatSchema, presetFamilyFilterSchema, rgbSpaceSchema, semanticRoleSchema, semanticStrategySchema, sliceAxisSchema, themeModeSchema } from "../../apps/mcp/src/schemas/gamut.ts";
import { exportFormatSchema, exportOptionsSchema } from "../../apps/mcp/src/schemas/export.ts";
import { TOOLS } from "../../apps/mcp/src/tools/index.ts";

const MCP_SRC = resolve(__dirname, "../../apps/mcp/src");

/** zod v4 的 ZodEnum 把取值挂在 `.options` 上。 */
function options(schema: unknown): readonly string[] {
  return (schema as { options: readonly string[] }).options;
}

/** 剥掉 `.optional()` / `.nullable()` 包装，取回内层 schema。 */
function unwrap(schema: unknown): unknown {
  const holder = schema as { unwrap?: () => unknown };
  return typeof holder.unwrap === "function" ? holder.unwrap() : schema;
}

describe("apps/mcp · 枚举值集合与域常量锁定", () => {
  const pairs: Array<[string, unknown, readonly string[]]> = [
    ["gamutKeySchema", gamutKeySchema, GAMUT_KEYS],
    ["rgbSpaceSchema", rgbSpaceSchema, RGB_SPACES],
    ["themeModeSchema", themeModeSchema, THEME_MODES],
    ["sliceAxisSchema", sliceAxisSchema, SLICE_AXES],
    ["cvdModeSchema", cvdModeSchema, CVD_SIMULATION_MODES],
    ["contrastStatusSchema", contrastStatusSchema, CONTRAST_STATUSES],
    ["artifactKindSchema", artifactKindSchema, ARTIFACT_KINDS],
    ["cicdTargetSchema", cicdTargetSchema, CICD_TARGETS],
    ["presetFamilyFilterSchema", presetFamilyFilterSchema, PRESET_FAMILY_FILTERS],
    ["presetExportFormatSchema", presetExportFormatSchema, PRESET_EXPORT_FORMATS],
    ["semanticRoleSchema", semanticRoleSchema, SEMANTIC_ROLES],
    ["semanticStrategySchema", semanticStrategySchema, SEMANTIC_PROFILE_STRATEGIES],
    ["exportFormatSchema", exportFormatSchema, EXPORT_FORMATS],
  ];

  it.each(pairs)("%s 的取值与域常量逐一相等", (_name, schema, domain) => {
    expect([...options(schema)]).toEqual([...domain]);
  });

  it("CVD 覆盖域类型全量并含页面 lowlight（D-7）", () => {
    for (const type of CVD_TYPES) expect(CVD_SIMULATION_MODES).toContain(type);
    expect(CVD_SIMULATION_MODES).toContain("lowlight");
    expect(CVD_SIMULATION_MODES.length).toBe(CVD_TYPES.length + 1);
    expect(options(cvdModeSchema)).toContain("lowlight");
  });

  it("预设色系筛选 = all + 全部家族", () => {
    expect([...PRESET_FAMILY_FILTERS]).toEqual(["all", ...PRESET_FAMILIES]);
  });

  it("数值型 MappingStrategy 的区间由域常量推导，不写死上下界", () => {
    for (const strategy of MAPPING_STRATEGIES) {
      expect(mappingStrategySchema.safeParse(strategy).success).toBe(true);
    }
    expect(mappingStrategySchema.safeParse(Math.max(...MAPPING_STRATEGIES) + 1).success).toBe(false);
    expect(mappingStrategySchema.safeParse(Math.min(...MAPPING_STRATEGIES) - 1).success).toBe(false);
    expect(mappingStrategySchema.safeParse(0.5).success).toBe(false);
  });

  it("export.ts 的命名 / 色域策略枚举同样锁定", () => {
    const shape = exportOptionsSchema.shape;
    expect([...options(unwrap(shape.namingConvention))]).toEqual([...NAMING_CONVENTIONS]);
    expect([...options(unwrap(shape.gamutPolicy))]).toEqual([...GAMUT_POLICIES]);
    expect([...options((unwrap(shape.modes) as { element: unknown }).element)]).toEqual([...THEME_MODES]);
    expect([...options(exportFormatSchema)]).toEqual([...EXPORT_FORMATS]);
  });

  it("QUALITY_DIMENSIONS 在 cus_ci_generate 的 checks 上逐项可用", () => {
    const def = TOOLS.find((tool) => tool.name === "cus_ci_generate")!;
    expect(def.input.safeParse({ targets: ["github"], checks: [...QUALITY_DIMENSIONS] }).success).toBe(true);
    expect(def.input.safeParse({ targets: ["github"], checks: ["__not-a-dimension__"] }).success).toBe(false);
  });
});

describe("apps/mcp · 无字面量枚举 / 无越界依赖（红线扫描）", () => {
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = resolve(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith(".ts")) files.push(full);
    }
  };
  walk(MCP_SRC);

  /** 确无单一来源的白名单：`cus_gamut_map` 的 `source` 是 tool 自有判别式。 */
  const ENUM_LITERAL_ALLOWLIST = ["tools/gamut-map.ts"];

  it("源码文件已被扫到", () => {
    expect(files.length).toBeGreaterThanOrEqual(30);
  });

  it("除白名单外不出现 z.enum([字面量])", () => {
    for (const file of files) {
      const rel = file.slice(MCP_SRC.length + 1).replace(/\\/g, "/");
      const hits = linesMatching(file, /z\.enum\(\s*\[/);
      if (ENUM_LITERAL_ALLOWLIST.includes(rel)) continue;
      expect(hits, `${rel} 出现了字面量枚举，应改为 import 域常量`).toEqual([]);
    }
  });

  it("不出现字符串字面量类型联合断言（改用域类型派生）", () => {
    for (const file of files) {
      const rel = file.slice(MCP_SRC.length + 1).replace(/\\/g, "/");
      const hits = linesMatching(file, /\bas\s+"[a-z]/);
      expect(hits, `${rel} 存在字面量联合断言`).toEqual([]);
    }
  });

  it("不触碰 fs / 网络 / 子进程 / env（§1.2 边界）", () => {
    const forbidden = /\bnode:(fs|net|http|https|child_process|os|worker_threads)\b|from "fs"|require\(|child_process|process\.env|fetch\(|XMLHttpRequest/;
    for (const file of files) {
      const rel = file.slice(MCP_SRC.length + 1).replace(/\\/g, "/");
      const hits = linesMatching(file, forbidden);
      expect(hits, `${rel} 越界使用宿主能力`).toEqual([]);
    }
  });
});

function linesMatching(file: string, pattern: RegExp): string[] {
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => pattern.test(line) && !line.trim().startsWith("//") && !line.trim().startsWith("*"))
    .map(({ line, index }) => `${index + 1}: ${line.trim()}`);
}
