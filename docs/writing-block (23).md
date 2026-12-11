# CUS-05-01 Theme 领域模型规范

- **规范编号**：CUS-05-01
- **规范名称**：Theme 领域模型规范
- **英文名称**：Theme Domain Model Specification
- **所属系列**：CUS-05 Theme & Design Tokens
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：领域模型规范 / 核心架构规范

---

## 1. 规范目的

本规范定义 CUS Theme 的核心领域概念、对象模型、职责边界及其关联关系。

Theme 是 CUS 色彩理解和设计决策最终进入设计系统的重要载体。

它不仅是颜色集合，还需要表达：

- 设计系统的视觉基础；
- 色彩语义；
- 色调组织；
- 颜色之间的关系；
- 主题模式；
- 组件状态；
- 设计约束；
- 品牌识别；
- 设计令牌；
- 输出平台和运行环境。

本规范的目标是建立一个稳定、可扩展、与具体前端框架解耦的 Theme 领域模型。

核心原则：

> **Theme 是设计系统视觉决策的结构化表达，而不是颜色变量的简单集合。**

## 2. 领域边界

### 2.1 Theme 与其他领域概念的区别

| 概念 | 定义 | 职责 |
|---|---|---|
| Color | 单个颜色对象 | 表达颜色值及属性 |
| Palette | 相关颜色组成的集合 | 表达颜色组及其结构 |
| Color System | 完整色彩体系 | 管理颜色资产、关系与规则 |
| Design Intent | 设计意图 | 表达设计目标与偏好 |
| Theme | 主题定义 | 表达完整的视觉设计配置 |
| Theme Mode | 主题模式 | 表达 Light、Dark 等模式 |
| Design Token | 设计决策的命名化表达 | 供设计和工程系统消费 |
| Component Token | 组件级设计令牌 | 表达组件视觉属性 |
| Style Profile | 设计风格画像 | 描述视觉风格特征 |

这些概念之间有关联，但不能互相替代。

### 2.2 Theme 不等于 Palette

Palette 主要关注颜色集合及颜色关系。

Theme 还需要处理：

- 语义角色；
- 视觉层级；
- 组件状态；
- 主题模式；
- 交互状态；
- 中性色分配；
- 功能色；
- 设计令牌映射。

因此，一个 Palette 可以成为 Theme 的输入，但不能直接等同于 Theme。

### 2.3 Theme 不等于 Design Tokens

Design Tokens 是设计决策的结构化表达和交付形式。

Theme 是比 Token 更高层的领域对象。

例如：

```text
Theme
├── Identity
├── Brand System
├── Theme Modes
│   ├── Light
│   └── Dark
├── Semantic Color System
├── Tonal Structure
├── Relationship Constraints
├── Component Visual System
└── Token Definitions
```

Token 是 Theme 的重要组成部分，但 Theme 还需要保留设计意图、语义、约束和来源信息。

## 3. Theme 核心领域模型

### 3.1 Theme

Theme 是一个完整的主题定义。

```typescript
interface Theme {
  id: string;

  name: string;

  description?: string;

  identity: ThemeIdentity;

  brandSystem?: BrandSystemReference;

  modes: ThemeMode[];

  defaultMode: string;

  semanticColorSystem: SemanticColorSystem;

  tonalSystem?: TonalSystem;

  relationshipModel?: ColorRelationshipGraph;

  componentSystem?: ComponentVisualSystem;

  tokenSet: TokenSet;

  constraints: ThemeConstraintSet;

  metadata: ThemeMetadata;

  version: ThemeVersion;
}
```

Theme 必须具有独立身份和版本。

不同 Theme 可以共享同一个品牌色彩资产，但不应因此被视为同一个 Theme。

### 3.2 ThemeIdentity

```typescript
interface ThemeIdentity {
  themeId: string;

  name: string;

  namespace: string;

  owner?: string;

  description?: string;

  tags?: string[];
}
```

Identity 用于区分主题身份与视觉内容。

主题重命名不应导致其内部所有 Token 标识发生不必要的变化。

### 3.3 ThemeVersion

```typescript
interface ThemeVersion {
  major: number;

  minor: number;

  patch: number;

  schemaVersion: string;

  createdAt: string;

  updatedAt: string;

  changelogReference?: string;
}
```

必须区分：

- Theme 内容版本；
- Theme Schema 版本；
- Token Schema 版本；
- 导出格式版本。

这些版本承担不同的兼容性责任。

## 4. Theme Mode 模型

### 4.1 ThemeMode

Theme Mode 表示同一个 Theme 下的视觉呈现模式。

常见模式包括：

- Light；
- Dark；
- High Contrast；
- Brand；
- Custom。

```typescript
interface ThemeMode {
  id: string;

  name: string;

  type: ThemeModeType;

  description?: string;

  semanticColorBindings: SemanticColorBinding[];

  tonalConfiguration?: TonalConfiguration;

  tokenOverrides?: TokenOverride[];

  constraints?: ThemeConstraintSet;

  metadata?: Record<string, unknown>;
}

type ThemeModeType =
  | "light"
  | "dark"
  | "high-contrast"
  | "brand"
  | "custom";
```

### 4.2 Theme Mode 的独立性

Light 和 Dark 是同一主题的不同视觉表达。

它们应保持语义一致性，但不要求颜色数值对称。

例如：

- Primary Action 在两种模式中都表达主要操作。
- Surface 在两种模式中都承担内容承载功能。
- Text Primary 在两种模式中都表达主要文本。
- Success 在两种模式中都表达成功语义。

但具体颜色值、明度、色度和面积比例可以不同。

### 4.3 多模式一致性

多模式一致性包括：

1. 语义一致性。
2. 品牌识别一致性。
3. 组件状态一致性。
4. 视觉层级一致性。
5. 关系结构一致性。
6. 可访问性一致性。

不能简单通过 Light 颜色反转生成 Dark 主题。

### 4.4 模式继承

建议支持三种模式组织方式：

| 模式 | 说明 |
|---|---|
| Independent | 每个模式完整定义 |
| Shared Base | 多模式共享基础定义 |
| Base + Override | 基础定义加模式覆盖 |

推荐采用 Base + Override。

但继承必须有明确解析规则，避免多层覆盖导致结果不可预测。

## 5. Semantic Color System

### 5.1 语义色彩系统

Semantic Color System 将颜色与设计语义建立稳定联系。

```typescript
interface SemanticColorSystem {
  roles: SemanticColorRole[];

  bindings: SemanticColorBinding[];

  roleGroups: SemanticRoleGroup[];

  schemaVersion: string;
}
```

语义角色描述颜色的用途，而不是规定其固定色值。

### 5.2 语义角色分类

建议基础角色分类：

| 角色组 | 角色示例 |
|---|---|
| Background | Background、Canvas |
| Surface | Surface、Surface Elevated |
| Text | Text Primary、Text Secondary、Text Muted |
| Border | Border、Border Strong |
| Action | Primary Action、Secondary Action |
| Accent | Accent、Accent Subtle |
| Feedback | Success、Warning、Danger、Info |
| Focus | Focus Ring |
| Overlay | Overlay、Scrim |

以上为基础角色建议，不构成封闭枚举。

### 5.3 SemanticColorRole

```typescript
interface SemanticColorRole {
  id: string;

  name: string;

  category: SemanticRoleCategory;

  description?: string;

  usageGuidance?: string[];

  constraints?: SemanticRoleConstraint[];

  required: boolean;
}
```

角色定义必须与具体颜色值分离。

例如 `text-primary` 不意味着必须使用某个固定的深色。

### 5.4 SemanticColorBinding

```typescript
interface SemanticColorBinding {
  roleId: string;

  colorReference: string;

  modeId: string;

  state?: UIState;

  provenance: Provenance;
}
```

一个语义角色可以在不同模式下绑定不同颜色。

一个颜色也可以在不同语境中承担不同角色，但必须明确记录其使用范围。

### 5.5 角色与状态

状态是语义角色的重要上下文。

例如：

```text
Primary Action
├── Default
├── Hover
├── Focus
├── Active
├── Disabled
└── Loading
```

状态不能简单视为颜色明度阶梯。

状态表达还可以依靠：

- 边框；
- 阴影；
- 透明度；
- 图标；
- 文字；
- 动画；
- 形状变化。

CUS 应当允许颜色与非颜色视觉属性共同表达状态。

## 6. Tonal System

### 6.1 定义

Tonal System 是 Theme 中用于组织和约束色调结构的领域对象。

它将 CUS-02 的色调理论应用于主题设计。

```typescript
interface TonalSystem {
  model: string;

  roles: TonalRole[];

  distributions?: TonalDistributionProfile[];

  proportions?: TonalProportionProfile[];

  hierarchyMappings?: TonalHierarchyMapping[];

  constraints?: TonalConstraint[];
}
```

### 6.2 色调角色

Tonal Role 表达主题中的色调职责。

例如：

- Canvas Tonal Role；
- Surface Tonal Role；
- Elevated Surface Tonal Role；
- Primary Text Tonal Role；
- Secondary Text Tonal Role；
- Border Tonal Role；
- Emphasis Tonal Role。

这些角色是分析与设计对象，不是固定的明度等级。

### 6.3 色调与语义角色的关系

语义角色回答：

**这个颜色用于什么？**

色调角色回答：

**这个颜色在整体明度结构中承担什么作用？**

两者必须分离。

例如：

- Text Primary 是语义角色。
- Dark Foreground 是色调角色。

一个语义角色在不同主题模式下可以对应不同的色调角色配置。

### 6.4 色调约束

Theme 可以定义：

- 主要明度范围；
- 色调层级关系；
- 色调分布特征；
- 色调面积比例；
- 重要语义角色之间的色调关系。

这些约束应允许按主题和组件场景调整。

不允许将一个固定明度阶梯作为所有 Theme 的强制规则。

## 7. Brand System

### 7.1 品牌体系引用

Theme 可以引用独立的品牌色彩资产。

```typescript
interface BrandSystemReference {
  brandSystemId: string;

  version: string;

  protectionPolicy: BrandProtectionPolicy;

  bindings: BrandColorBinding[];
}
```

品牌资产与主题模式之间应当通过明确的映射建立联系。

### 7.2 品牌颜色保护

品牌颜色应当支持：

- Immutable：不可变；
- Restricted：受限调整；
- Adaptable：允许适配。

具体保护规则遵循 CUS-03-03。

### 7.3 品牌身份与语义用途

Brand Primary 不自动等于 Primary Action。

品牌主色可以用于：

- Logo；
- 品牌标识；
- 装饰性强调；
- 关键操作；
- 数据展示。

实际用途由设计系统和语义绑定决定。

不能将品牌资产的身份直接转换为 UI 语义角色。

## 8. Component Visual System

### 8.1 定义

Component Visual System 表达组件视觉属性及其与主题系统的关系。

```typescript
interface ComponentVisualSystem {
  components: ComponentDefinition[];

  stateDefinitions: ComponentStateDefinition[];

  tokenBindings: ComponentTokenBinding[];

  schemaVersion: string;
}
```

### 8.2 Component Definition

```typescript
interface ComponentDefinition {
  id: string;

  name: string;

  description?: string;

  semanticRoles: string[];

  states: string[];

  tokenReferences: string[];

  constraints?: ComponentVisualConstraint[];
}
```

### 8.3 组件状态

组件状态应支持：

- Default；
- Hover；
- Focus；
- Active；
- Selected；
- Disabled；
- Loading；
- Error；
- Success。

不同组件可以声明不同状态集合。

不要求每个组件都实现全部状态。

### 8.4 组件 Token

组件 Token 用于表达组件级视觉决策。

例如：

```text
button.primary.background
button.primary.foreground
button.primary.border
button.primary.focus-ring

input.background
input.foreground
input.border
input.border-focus
input.border-error
```

组件 Token 应尽量引用语义 Token，而不是复制底层颜色值。

## 9. Design Token 领域模型

### 9.1 Token

Token 是经过命名、分类和语义化的设计决策。

```typescript
interface DesignToken<T = unknown> {
  id: string;

  name: string;

  path: string[];

  category: TokenCategory;

  value: T;

  description?: string;

  references?: TokenReference[];

  scope: TokenScope;

  metadata?: Record<string, unknown>;
}
```

### 9.2 Token 分类

建议采用分层模型：

| 层级 | 类型 | 职责 |
|---|---|---|
| Foundation | Foundation Token | 基础设计值 |
| Semantic | Semantic Token | 语义用途 |
| Component | Component Token | 组件级用途 |

颜色 Token 可以使用类似结构：

```text
Foundation
├── color.blue.500
├── color.gray.100
└── color.gray.900

Semantic
├── color.text.primary
├── color.surface.default
└── color.action.primary

Component
├── button.primary.background
├── button.primary.foreground
└── input.border.default
```

### 9.3 Token 引用

Token 可以引用其他 Token。

```typescript
interface TokenReference {
  tokenId: string;

  resolutionType:
    | "direct"
    | "alias"
    | "derived";
}
```

引用必须支持循环依赖检测。

### 9.4 Token 值与领域对象

Token 可以表达颜色、尺寸、字体、阴影等设计值。

CUS 当前重点负责颜色及色调相关 Token。

其他类型的 Token 应通过扩展机制接入，不应强行把 CUS 扩展成完整的通用设计系统管理平台。

## 10. Theme Constraint Model

### 10.1 定义

Theme Constraint 表达主题必须遵守的设计约束。

```typescript
interface ThemeConstraintSet {
  constraints: ThemeConstraint[];

  policyVersion: string;
}
```

### 10.2 约束类别

| 类型 | 示例 |
|---|---|
| Semantic | 语义角色映射完整 |
| Brand | 品牌色保护 |
| Tonal | 色调层级关系 |
| Relationship | 颜色关系 |
| Accessibility | 适用对比度要求 |
| Gamut | 输出色域限制 |
| State | 状态区分 |
| Theme Mode | 多模式一致性 |
| Token | Token 引用完整性 |
| Component | 组件视觉约束 |

### 10.3 约束优先级

约束应区分：

- Hard Constraint；
- Soft Constraint；
- Advisory Constraint。

Hard Constraint 不允许被普通偏好覆盖。

Soft Constraint 允许在优化中权衡。

Advisory Constraint 用于提示和指导。

约束的来源、适用范围、理由和版本必须可追溯。

### 10.4 约束冲突

如果 Theme 无法同时满足全部硬约束，应标记为 Infeasible。

不得通过自动放宽约束制造虚假的成功结果。

## 11. Theme 生命周期

### 11.1 生命周期模型

```text
Draft
  │
  ▼
Analyzed
  │
  ▼
Designed
  │
  ▼
Generated
  │
  ▼
Validated
  │
  ▼
Published
  │
  ▼
Deprecated
  │
  ▼
Archived
```

### 11.2 状态说明

| 状态 | 说明 |
|---|---|
| Draft | 初始主题 |
| Analyzed | 已完成输入和现状分析 |
| Designed | 已形成主题设计决策 |
| Generated | 已生成主题候选 |
| Validated | 已完成规定的验证 |
| Published | 已发布，可被消费 |
| Deprecated | 已弃用，但仍可查询 |
| Archived | 已归档 |

生命周期状态不能仅根据是否存在 Token 决定。

### 11.3 发布条件

Theme 发布前应完成：

- 语义角色检查；
- Token 引用检查；
- 颜色空间检查；
- 色域检查；
- 适用可访问性检查；
- 色调结构检查；
- 关系一致性检查；
- 多模式检查；
- 组件状态检查；
- 输出格式检查。

验证要求应由发布策略配置。

## 12. Theme 与 CUS 智能引擎集成

### 12.1 输入来源

Theme 可以由以下来源创建：

- 手工设计；
- 已有设计系统；
- 品牌颜色体系；
- 现有 UI 截图或设计稿分析；
- Palette；
- CUS 候选生成；
- 已发布 Theme 的派生版本。

### 12.2 集成流程

```text
Design Input
     │
     ▼
Color Analysis
     │
     ▼
Design Intent
     │
     ▼
Relationship Model
     │
     ▼
Semantic Mapping
     │
     ▼
Theme Construction
     │
     ▼
Token Resolution
     │
     ▼
Theme Validation
     │
     ▼
Theme Publication
```

### 12.3 Theme Construction

Theme 构建器负责组合已有领域对象。

不负责重新实现色彩分析、关系推导和颜色优化算法。

### 12.4 Theme Resolution

Theme Resolver 负责：

- 解析默认模式；
- 解析模式覆盖；
- 解析语义 Token；
- 解析组件 Token；
- 解析 Token 引用；
- 检测循环依赖；
- 生成最终解析结果。

解析过程必须可重复。

## 13. 核心服务接口

### 13.1 ThemeRepository

```typescript
interface ThemeRepository {
  save(theme: Theme): Promise<void>;

  get(id: string): Promise<Theme | undefined>;

  list(
    query: ThemeQuery
  ): Promise<ThemePage>;

  getVersion(
    id: string,
    version: string
  ): Promise<Theme | undefined>;
}
```

### 13.2 ThemeBuilder

```typescript
interface ThemeBuilder {
  create(
    request: ThemeCreateRequest
  ): Promise<Theme>;

  update(
    theme: Theme,
    command: ThemeUpdateCommand
  ): Promise<Theme>;
}
```

### 13.3 ThemeResolver

```typescript
interface ThemeResolver {
  resolve(
    theme: Theme,
    modeId: string
  ): Promise<ResolvedTheme>;
}
```

### 13.4 ThemeValidator

```typescript
interface ThemeValidator {
  validate(
    theme: Theme,
    policy: ThemeValidationPolicy
  ): Promise<ThemeValidationResult>;
}
```

### 13.5 ResolvedTheme

```typescript
interface ResolvedTheme {
  themeId: string;

  themeVersion: string;

  modeId: string;

  resolvedTokens: ResolvedToken[];

  semanticBindings: SemanticColorBinding[];

  resolutionMetadata: ResolutionMetadata;
}
```

ResolvedTheme 是可消费的解析结果，不应替代完整 Theme 领域对象。

## 14. 数据一致性要求

### 14.1 引用一致性

所有引用必须能够解析：

- Semantic Role；
- Color Reference；
- Brand Asset；
- Token Reference；
- Component Definition；
- Theme Mode。

### 14.2 循环依赖

Token 引用必须检测循环。

例如：

```text
Token A → Token B
Token B → Token C
Token C → Token A
```

该结构必须判定为无效。

### 14.3 缺失值

系统必须区分：

- Required Missing；
- Optional Missing；
- Inherited；
- Unresolved；
- Not Applicable。

不能将所有缺失值自动替换成默认颜色。

### 14.4 不可变性

已经发布的 Theme 应采用版本化修改。

对已发布版本的修改必须产生新版本或新的派生主题。

## 15. 测试规范

### 15.1 领域模型测试

- Theme 身份唯一。
- Theme Mode 标识唯一。
- 语义角色与颜色值分离。
- 品牌引用有效。
- Token 引用有效。
- 组件状态有效。
- 约束引用完整。

### 15.2 Resolver 测试

- 默认模式解析正确。
- 模式覆盖优先级正确。
- Token 别名解析正确。
- 循环依赖检测正确。
- 缺失引用能够准确报告。
- 同样输入得到相同解析结果。

### 15.3 Theme 验证测试

- 语义角色完整性。
- 色调结构一致性。
- 关系约束。
- 色域约束。
- 可访问性要求。
- 多模式一致性。
- 组件状态覆盖。
- 发布状态控制。

### 15.4 回归测试

Theme Schema 或 Resolver 升级后，应使用历史 Theme 数据进行回归验证。

必须识别：

- 字段兼容变化；
- Token 解析变化；
- 模式覆盖变化；
- 颜色映射变化；
- 导出结果变化。

## 16. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-core` | Theme 核心领域模型 |
| `cus-theme-engine` | Theme 构建与管理 |
| `cus-theme-resolver` | 模式及 Token 解析 |
| `cus-semantic-engine` | 语义颜色系统 |
| `cus-tonal-engine` | 色调系统 |
| `cus-token-engine` | Token 定义和引用 |
| `cus-component-adapter` | 组件视觉模型适配 |
| `cus-validation-engine` | Theme 验证 |
| `cus-brand-engine` | 品牌体系集成 |
| `cus-export-engine` | Theme 输出与序列化 |

这些是逻辑职责，不代表必须拆分为同名独立 Package。

## 17. 分阶段实施计划

### Phase 1：Theme 核心模型

交付：

- Theme；
- ThemeIdentity；
- ThemeVersion；
- ThemeMode；
- ThemeMetadata；
- ThemeRepository。

验收：能够创建、查询、保存和版本化管理 Theme。

### Phase 2：语义色彩系统

交付：

- SemanticColorSystem；
- SemanticColorRole；
- SemanticColorBinding；
- SemanticRoleGroup；
- Theme Mode Binding。

验收：能够将语义角色与具体颜色、模式建立明确绑定。

### Phase 3：色调与品牌集成

交付：

- TonalSystem；
- TonalRole；
- TonalConstraint；
- BrandSystemReference；
- BrandColorProtection。

验收：能够在 Theme 中表达品牌资产和色调结构。

### Phase 4：Token 与组件系统

交付：

- DesignToken；
- TokenSet；
- TokenReference；
- ComponentVisualSystem；
- ComponentTokenBinding。

验收：能够建立 Foundation、Semantic、Component 三层 Token 关系。

### Phase 5：Theme 生命周期与验证

交付：

- ThemeBuilder；
- ThemeResolver；
- ThemeValidator；
- ThemeLifecycle；
- ThemePublicationPolicy。

验收：能够完成主题构建、解析、验证和版本化发布。

## 18. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-080 | Theme 是完整的设计系统视觉配置对象 |
| CUS-ADR-081 | Theme 不等于 Palette |
| CUS-ADR-082 | Theme 不等于 Design Tokens |
| CUS-ADR-083 | Theme Mode 是 Theme 的独立视觉模式 |
| CUS-ADR-084 | Light/Dark 不采用简单颜色反转 |
| CUS-ADR-085 | 语义角色与颜色值分离 |
| CUS-ADR-086 | 语义角色与色调角色分离 |
| CUS-ADR-087 | 品牌身份与 UI 语义角色分离 |
| CUS-ADR-088 | Token 采用 Foundation、Semantic、Component 分层 |
| CUS-ADR-089 | Token 引用必须支持循环依赖检测 |
| CUS-ADR-090 | Theme 支持 Hard、Soft、Advisory 三类约束 |
| CUS-ADR-091 | 已发布 Theme 通过版本化方式修改 |
| CUS-ADR-092 | Theme Resolver 必须具有确定性 |
| CUS-ADR-093 | Theme 构建不重复实现色彩智能算法 |

## 19. 最终验收标准

- [ ] 建立完整 Theme 领域模型。
- [ ] 区分 Color、Palette、Color System 和 Theme。
- [ ] 建立 Theme Mode 模型。
- [ ] 支持多模式主题。
- [ ] 建立语义色彩系统。
- [ ] 建立色调系统。
- [ ] 支持品牌体系引用。
- [ ] 支持组件视觉系统。
- [ ] 建立 Token 分层模型。
- [ ] 支持 Token 引用和解析。
- [ ] 支持主题约束。
- [ ] 支持主题生命周期。
- [ ] 支持 Theme Resolver。
- [ ] 支持 Theme Validator。
- [ ] 支持版本化发布。
- [ ] 支持确定性解析。

## 20. 最终规范结论

CUS 的 Theme 必须作为独立领域对象进行建模。

它不仅承载颜色值，还承载设计语义、色调结构、关系约束、组件状态、主题模式和 Token 映射。

本规范确立以下基本架构：

**Theme → Theme Mode → Semantic Color System → Tonal System → Component Visual System → Token Set**

同时通过品牌引用、关系模型和约束体系维持整体一致性。

Theme 是 CUS 从色彩理解与智能生成走向真实设计系统工程交付的核心领域边界。

---

**规范状态：Proposed v1.0.0**