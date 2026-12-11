// CUS-08-02 §6.6 / CUS-05-01：主题数据契约（DTO）。
// @experimental CUS-08-01 §7.4
import type { ColorDTO } from "./color-dto";
import type { TonalProfileDTO } from "./tonal-dto";
import type { RelationshipGraphDTO } from "./relationship-dto";
import type { SchemaMetadata } from "./schema";

export type ThemeModeId = "light" | "dark";

/** 语义令牌：解析到具体颜色，或引用另一令牌。 */
export interface SemanticTokenDTO {
  name: string;
  /** 直接颜色值（与 ref 二选一或并存，ref 优先解析）。 */
  color?: ColorDTO;
  /** 引用的语义令牌名（组件令牌 → 语义令牌）。 */
  ref?: string;
}

/** 组件令牌：仅引用语义令牌（CUS-05-01 组件引用完整性）。 */
export interface ComponentTokenDTO {
  name: string;
  ref: string;
}

/** 单模式主题视图。 */
export interface ThemeModeDTO {
  mode: ThemeModeId;
  semantic: Record<string, SemanticTokenDTO>;
  component: Record<string, ComponentTokenDTO>;
}

/** 主题 DTO：承载模式集合与其派生的层次/关系画像（可选，用于诊断/导出）。 */
export interface ThemeDTO {
  id: string;
  modes: Partial<Record<ThemeModeId, ThemeModeDTO>>;
  tonal?: Partial<Record<ThemeModeId, TonalProfileDTO>>;
  relationships?: Partial<Record<ThemeModeId, RelationshipGraphDTO>>;
  metadata?: SchemaMetadata;
}
