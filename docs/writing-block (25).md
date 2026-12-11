# CUS-05-03 语义设计令牌规范

- **规范编号**：CUS-05-03
- **规范名称**：语义设计令牌规范
- **英文名称**：Semantic Design Tokens Specification
- **所属系列**：CUS-05 Theme & Design Tokens
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：领域模型规范 / Token 架构规范 / 工程契约规范

---

## 1. 规范目的

本规范定义 CUS 颜色设计令牌（Color Design Tokens）的领域模型、分层结构、命名体系、引用机制、解析规则和输出边界。

CUS-05-01 已经建立 Theme 领域模型。

CUS-05-02 已经建立色调结构到 Theme 的映射机制。

本规范进一步解决 Theme 如何将颜色设计决策表达为稳定、可复用、可解析、可验证和可交付的 Token。

主要目标：

1. 建立统一的 Color Token 领域模型。
2. 建立 Foundation、Semantic、Component 三层结构。
3. 建立稳定的 Token 命名和标识规则。
4. 建立 Token 引用、别名和派生机制。
5. 建立 Token 类型系统。
6. 建立 Token 解析和依赖管理机制。
7. 建立 Theme Mode 与 Token 的关联机制。
8. 建立 Token 变更、兼容和版本管理机制。
9. 为 CSS、JSON、Design Tool 等输出形式提供统一的数据基础。

本规范只定义 CUS 管理的颜色设计令牌，不试图接管字体、间距、布局、动效等完整设计系统领域。

## 2. 核心概念与边界

### 2.1 Design Token

Design Token 是一个具有稳定标识、明确语义、类型约束和可解析值的设计决策对象。

Token 不只是一个变量名和值。

一个完整 Token 至少需要表达：

- 唯一身份；
- 命名路径；
- 所属层级；
- 值类型；
- 原始值或引用；
- 语义说明；
- 作用域；
- 来源；
- 版本；
- 约束。

### 2.2 Color Token

Color Token 是专门用于表达颜色设计决策的 Token。

其值必须保留颜色空间、颜色编码和必要的来源信息。

```typescript
interface ColorToken {
  id: string;

  name: TokenName;

  layer: TokenLayer;

  value: ColorTokenValue;

  metadata: TokenMetadata;

  scope: TokenScope;
}
```

不能只将颜色 Token 表示为不带上下文的字符串。

例如：

```text
#2563EB
```

可以作为 sRGB Hex 编码的序列化结果，但不足以完整表达 Color Domain Model 中的颜色信息。

### 2.3 Token 与 Color Domain Model

Token 引用或包含 CUS-01 定义的 ColorValue。

两者职责不同：

| 对象 | 职责 |
|---|---|
| ColorValue | 表达颜色及其数学属性 |
| Color Token | 表达设计决策中的颜色值 |
| Palette | 组织相关颜色 |
| Semantic Binding | 建立颜色与设计语义的关系 |
| Theme | 组织完整主题设计 |
| CSS Variable | 提供运行时消费接口 |

Color Token 不应重新实现颜色空间转换和色彩科学计算。

### 2.4 Token 与 Theme

Theme 是 Token 的组织和使用上下文。

一个 Theme 可以包含多个 Token Set。

同一个 Token 定义可以在不同 Theme Mode 下具有不同解析结果。

例如：

```text
Theme
├── Light Mode
│   ├── Semantic Tokens
│   └── Component Tokens
└── Dark Mode
    ├── Semantic Tokens
    └── Component Tokens
```

## 3. Token 三层架构

### 3.1 分层模型

CUS 采用三层 Token 架构：

```text
Foundation Tokens
       │
       ▼
Semantic Tokens
       │
       ▼
Component Tokens
       │
       ▼
Resolved Theme Output
```

三层分别解决不同问题。

| 层级 | 核心问题 | 主要职责 |
|---|---|---|
| Foundation | 颜色资源是什么？ | 定义基础颜色资产 |
| Semantic | 颜色承担什么设计语义？ | 定义语义用途 |
| Component | 颜色如何应用于组件？ | 定义组件视觉绑定 |

三层不是简单的目录分类，而是职责和依赖边界。

### 3.2 Foundation Tokens

Foundation Token 表达基础颜色资源。

例如：

```text
color.blue.50
color.blue.100
color.blue.500
color.blue.700

color.neutral.50
color.neutral.100
color.neutral.500
color.neutral.900
```

Foundation Token 可以来自：

- 品牌色彩资产；
- 中性色体系；
- 色彩生成结果；
- 设计师定义的颜色；
- 外部设计系统导入。

Foundation Token 不应直接承担 UI 语义。

例如：

`color.blue.500` 不应该自动被解释为 Primary Action。

### 3.3 Semantic Tokens

Semantic Token 表达颜色的设计用途。

例如：

```text
color.background.canvas
color.background.default

color.surface.default
color.surface.elevated

color.text.primary
color.text.secondary
color.text.muted

color.border.default
color.border.strong

color.action.primary
color.action.primary-hover

color.feedback.success
color.feedback.warning
color.feedback.danger
```

Semantic Token 是 Theme 语义系统对外最重要的颜色接口之一。

它应尽量稳定，不因底层调色板调整而频繁改变名称。

### 3.4 Component Tokens

Component Token 表达组件内部的颜色决策。

例如：

```text
color.button.primary.background
color.button.primary.foreground
color.button.primary.border

color.input.background
color.input.foreground
color.input.border
color.input.border-focus

color.card.background
color.card.border

color.dialog.background
color.dialog.overlay
```

Component Token 优先引用 Semantic Token。

只有当组件确实存在独立视觉需求时，才允许引入专属 Foundation 或派生值。

### 3.5 分层依赖约束

推荐依赖关系：

```text
Foundation → Semantic → Component
```

允许：

- Semantic Token 引用 Foundation Token；
- Component Token 引用 Semantic Token；
- Component Token 在必要时引用 Foundation Token；
- Token 引用同层 Token，但必须遵循无环依赖规则。

不允许：

- Foundation Token 反向依赖 Semantic Token；
- Foundation Token 依赖 Component Token；
- Semantic Token 依赖 Component Token；
- Theme 的解析结果反向修改 Token 定义。

## 4. Token 类型系统

### 4.1 类型定义

```typescript
type TokenLayer =
  | "foundation"
  | "semantic"
  | "component";

type TokenValueType =
  | "color"
  | "color-reference"
  | "color-derived";
```

CUS 当前版本以颜色 Token 为核心。

未来可以通过独立扩展机制接入其他设计令牌类型。

### 4.2 Color Token Value

```typescript
interface ColorTokenValue {
  kind: TokenValueType;

  color?: ColorValue;

  reference?: TokenReference;

  derivation?: ColorDerivation;
}
```

三种形式分别代表：

- 直接颜色值；
- 对其他 Token 的引用；
- 根据明确规则推导得到的颜色。

一个 Token 在同一版本中只能使用一种主要值形式。

### 4.3 Direct Color Value

```typescript
interface DirectColorValue {
  kind: "color";

  value: ColorValue;

  source: ColorValueSource;
}
```

必须保留：

- Color Space；
- 原始颜色值；
- 编码方式；
- 必要的白点信息；
- 颜色转换记录；
- 色域状态；
- 来源信息。

### 4.4 Reference Value

```typescript
interface TokenReference {
  targetTokenId: string;

  referenceKind: "alias";

  expectedType: "color";

  fallbackPolicy: "none" | "explicit";
}
```

引用必须能够解析到一个存在且类型兼容的 Token。

### 4.5 Derived Color Value

```typescript
interface ColorDerivation {
  sourceTokenIds: string[];

  operation: ColorOperation;

  parameters: Record<string, unknown>;

  algorithmVersion: string;

  workingColorSpace: string;
}
```

派生值必须明确记录：

- 输入 Token；
- 操作类型；
- 工作颜色空间；
- 参数；
- 算法版本；
- 输出精度；
- 色域映射策略。

禁止通过未记录的隐式颜色计算生成 Token。

### 4.6 类型安全

Token 类型检查至少包含：

1. 值类型匹配；
2. 颜色空间合法性；
3. 引用目标存在；
4. 引用类型一致；
5. 派生参数合法；
6. 输出目标支持；
7. 模式解析结果有效。

## 5. Token 命名规范

### 5.1 命名原则

Token 名称必须：

- 具有稳定语义；
- 可理解；
- 可扩展；
- 可组合；
- 避免实现细节泄漏；
- 避免绑定特定框架；
- 避免不必要的缩写。

### 5.2 命名路径

统一采用层级路径。

```text
color.{category}.{role}.{variant}.{state}
```

并非每个部分都必须出现。

例如：

```text
color.neutral.500
color.text.primary
color.surface.elevated
color.action.primary.hover
color.button.primary.background
```

### 5.3 Foundation 命名

推荐：

```text
color.{family}.{scale}
```

例如：

```text
color.blue.500
color.neutral.100
color.neutral.900
color.brand.primary
```

对于非数值阶梯，也允许：

```text
color.brand.core
color.brand.accent
color.brand.extended
```

不应强迫所有颜色集合采用相同阶梯结构。

### 5.4 Semantic 命名

推荐：

```text
color.{semantic-category}.{semantic-role}
```

例如：

```text
color.text.primary
color.text.secondary
color.background.canvas
color.surface.default
color.border.subtle
color.action.primary
color.feedback.success
```

### 5.5 Component 命名

推荐：

```text
color.{component}.{variant}.{property}.{state}
```

例如：

```text
color.button.primary.background
color.button.primary.foreground
color.button.primary.background.hover

color.input.background.default
color.input.border.focus
color.input.foreground.disabled
```

### 5.6 状态命名

状态应统一：

- default；
- hover；
- focus；
- active；
- selected；
- disabled；
- loading；
- error；
- success。

不应同时使用 `focused`、`focus`、`onFocus` 等不同形式表达同一个状态。

### 5.7 命名禁止事项

不推荐：

```text
color.blue-for-button
color.dark-text
color.light-surface
color.primary-color
color.button-blue
```

原因：

- 把具体颜色与语义混合；
- 将明暗判断写入名称；
- 难以跨 Theme Mode 复用；
- 不利于品牌替换；
- 容易造成语义重复。

## 6. Token Identity 与 Namespace

### 6.1 Token Identity

Token ID 应与 Token Name 分离。

```typescript
interface TokenIdentity {
  id: string;

  namespace: string;

  name: string;

  canonicalPath: string;
}
```

名称可以调整，但稳定 ID 不应因为普通重命名而改变。

### 6.2 Namespace

Namespace 用于区分组织、产品和设计系统。

例如：

```text
regalpine
regalpine.product-a
regalpine.design-system
```

Namespace 不应代替 Token 的语义层级。

### 6.3 Canonical Path

Canonical Path 是 Token 在领域模型中的规范路径。

例如：

```text
color.text.primary
```

不同输出适配器可以转换为不同命名形式：

```text
--color-text-primary
color.text.primary
colorTextPrimary
```

转换后的名称不能反向成为领域模型唯一标识。

## 7. Token Metadata 与 Provenance

### 7.1 Token Metadata

```typescript
interface TokenMetadata {
  description?: string;

  tags?: string[];

  deprecated?: boolean;

  createdAt: string;

  updatedAt: string;

  owner?: string;

  documentationReference?: string;
}
```

### 7.2 Provenance

```typescript
interface TokenProvenance {
  origin:
    | "manual"
    | "imported"
    | "generated"
    | "derived"
    | "migrated";

  sourceReference?: string;

  generationRecordId?: string;

  analysisSnapshotId?: string;

  algorithmVersion?: string;

  transformations?: string[];
}
```

Token 必须支持来源追踪。

尤其对于生成或派生的 Token，应能够追溯其原始输入和计算过程。

### 7.3 生成来源

当 Token 来自 CUS-04 智能引擎时，应关联：

- Design Intent；
- Constraint Set；
- Generation Record；
- Candidate ID；
- Validation Result；
- Algorithm Version。

不能只记录最终颜色值。

## 8. Token Reference 与依赖图

### 8.1 依赖图模型

Token 引用关系可以表示为有向图：

\[
G=(V,E)
\]

其中：

- \(V\)：Token 集合；
- \(E\)：引用关系。

解析前必须确保依赖图不存在循环。

### 8.2 引用示例

```text
color.blue.500
       │
       ▼
color.action.primary
       │
       ▼
color.button.primary.background
```

这种结构允许底层颜色变化，而上层语义和组件接口保持稳定。

### 8.3 循环依赖检测

例如：

```text
A → B
B → C
C → A
```

必须报告 CircularDependency。

不能通过随意选择其中一个值继续解析。

### 8.4 引用完整性

必须检查：

- 目标 Token 存在；
- 目标 Token 可访问；
- 目标 Token 类型兼容；
- 目标 Token 在指定 Mode 下可解析；
- 依赖图无循环；
- 不存在非法跨 Theme 引用；
- 不存在被禁止的跨层引用。

### 8.5 引用影响分析

Token 修改时，系统应能够识别所有下游依赖。

例如修改：

```text
color.neutral.900
```

需要识别受影响的 Semantic Token、Component Token 和 Theme Mode。

影响分析不能仅依赖文本搜索，应基于 Token 依赖图。

## 9. Token Resolution

### 9.1 解析器职责

Token Resolver 负责将 Token 定义解析为实际可消费的颜色值。

```typescript
interface TokenResolver {
  resolve(
    request: TokenResolutionRequest
  ): Promise<TokenResolutionResult>;
}
```

### 9.2 解析上下文

```typescript
interface TokenResolutionRequest {
  themeId: string;

  themeVersion: string;

  modeId: string;

  tokenIds?: string[];

  renderingTarget?: RenderingTarget;

  resolutionPolicy: TokenResolutionPolicy;
}
```

### 9.3 解析流程

```text
Token Definition
       │
       ▼
Identity Validation
       │
       ▼
Type Validation
       │
       ▼
Reference Graph Construction
       │
       ▼
Cycle Detection
       │
       ▼
Dependency Ordering
       │
       ▼
Mode Override Resolution
       │
       ▼
Reference Resolution
       │
       ▼
Derived Value Evaluation
       │
       ▼
Target Color Transformation
       │
       ▼
Resolved Token Set
```

### 9.4 解析优先级

建议采用以下优先级：

1. 明确指定的当前 Mode Override；
2. 当前 Mode 专属定义；
3. Theme Shared Base；
4. 显式配置的继承来源；
5. 显式配置的默认值。

禁止未经声明的隐式回退。

如果最终仍然无法解析，应返回 Unresolved。

### 9.5 Resolution Result

```typescript
interface TokenResolutionResult {
  themeId: string;

  themeVersion: string;

  modeId: string;

  tokens: ResolvedColorToken[];

  errors: TokenResolutionError[];

  warnings: TokenResolutionWarning[];

  dependencyGraph: TokenDependencyGraph;

  resolutionMetadata: TokenResolutionMetadata;
}
```

### 9.6 确定性要求

同样的：

- Theme；
- Theme Version；
- Theme Mode；
- Token Definitions；
- Resolver Version；
- Resolution Policy；
- Rendering Target；

必须得到一致的解析结果。

解析过程应记录必要的版本和配置。

## 10. Theme Mode 与 Token 覆盖

### 10.1 模式覆盖模型

```typescript
interface TokenModeOverride {
  tokenId: string;

  modeId: string;

  value: ColorTokenValue;

  reason?: string;

  provenance: TokenProvenance;
}
```

### 10.2 共享定义

Theme 可以定义共享 Token：

```text
Shared
├── color.brand.core
├── color.feedback.success
└── color.feedback.warning
```

### 10.3 模式专属定义

```text
Light
├── color.background.canvas
├── color.text.primary
└── color.surface.default

Dark
├── color.background.canvas
├── color.text.primary
└── color.surface.default
```

相同 Token ID 在不同模式下可以具有不同值。

### 10.4 覆盖原则

1. 共享值应当真正具有跨模式稳定性。
2. 模式专属值必须明确记录。
3. 不允许覆盖时悄悄改变 Token 语义。
4. 覆盖结果必须保留来源。
5. 覆盖优先级必须确定。
6. 不允许通过模式继承产生循环依赖。

## 11. Color Token 与颜色空间

### 11.1 颜色值保真

Color Token 应保留 Color Domain Model 中的颜色信息。

内部颜色值不应仅依赖 Hex、RGB 或 HSL 字符串。

### 11.2 工作颜色空间

涉及颜色派生、插值、调整和优化时，必须声明工作颜色空间。

例如：

- sRGB；
- Display P3；
- CIELAB；
- CIELCh；
- OKLab；
- OKLCH。

不能把不同空间的相同数字当作相同颜色。

### 11.3 颜色输出

Token Resolution 可以保留原始颜色值，同时为指定输出目标生成适配结果。

例如：

```text
Original Color
     │
     ▼
Resolved Color
     │
     ▼
Target Gamut Mapping
     │
     ▼
Serialized Color
```

输出适配不能覆盖或破坏原始 Token。

### 11.4 Alpha

Alpha 必须作为颜色属性明确管理。

透明颜色的最终视觉效果取决于合成背景。

不能将半透明颜色当作固定的最终显示颜色进行对比度判断。

## 12. Token Serialization

### 12.1 序列化边界

Token Serialization 负责将已解析的 Token 转换为目标格式。

它不负责：

- 色彩分析；
- 色调分析；
- 语义推导；
- 关系优化；
- Theme 设计决策；
- Token 领域模型修改。

### 12.2 CSS Custom Properties

CSS 是一种重要的输出形式。

例如：

```css
:root {
  --color-text-primary: #20242c;
  --color-surface-default: #ffffff;
  --color-action-primary: #315fce;
}

[data-theme="dark"] {
  --color-text-primary: #e7eaf0;
  --color-surface-default: #171a21;
  --color-action-primary: #91adff;
}
```

以上仅用于说明序列化形式，不构成固定颜色规范。

### 12.3 JSON 输出

```json
{
  "theme": "example",
  "mode": "light",
  "tokens": {
    "color.text.primary": {
      "value": "#20242c",
      "type": "color"
    },
    "color.surface.default": {
      "value": "#ffffff",
      "type": "color"
    }
  }
}
```

正式输出应提供 Schema Version。

### 12.4 Design Tool Adapter

未来可以提供：

- Figma Variables；
- W3C Design Tokens 格式；
- CSS Custom Properties；
- SCSS Variables；
- JavaScript / TypeScript 常量；
- 原生平台资源格式。

不同输出格式应由 Adapter 实现。

### 12.5 输出格式与领域模型分离

```text
Color Domain Model
       │
       ▼
Token Domain Model
       │
       ▼
Resolved Token Set
       │
       ▼
Serialization Adapter
       │
       ├── CSS
       ├── JSON
       ├── Design Tokens Format
       └── Design Tool Adapter
```

禁止让 CSS 变量结构反向决定 Theme 领域模型。

## 13. Token 版本与兼容性

### 13.1 Token Schema Version

Token Schema Version 描述 Token 数据结构的版本。

它与 Theme 内容版本分开管理。

### 13.2 Token 变更分类

| 变更 | 兼容性 |
|---|---|
| 新增 Token | 通常兼容 |
| 修改 Token 描述 | 通常兼容 |
| 修改 Token 值 | 视觉行为变化 |
| 重命名 Token | 可能破坏兼容 |
| 删除 Token | 破坏兼容 |
| 修改 Token 类型 | 破坏兼容 |
| 修改引用目标 | 需要影响分析 |
| 修改语义 | 需要重新评估 |

### 13.3 Deprecated Token

```typescript
interface TokenDeprecation {
  deprecated: boolean;

  reason?: string;

  replacementTokenId?: string;

  removalVersion?: string;
}
```

弃用 Token 应允许迁移期保留。

### 13.4 Token Migration

迁移过程应包括：

1. 识别旧 Token；
2. 分析依赖；
3. 确定替代 Token；
4. 生成迁移映射；
5. 更新引用；
6. 运行验证；
7. 生成迁移报告。

禁止未经确认自动删除存在外部引用的 Token。

## 14. 核心 API

### 14.1 Token Registry

```typescript
interface TokenRegistry {
  register(token: ColorToken): Promise<void>;

  get(tokenId: string): Promise<ColorToken | undefined>;

  find(query: TokenQuery): Promise<ColorToken[]>;

  remove(tokenId: string): Promise<void>;
}
```

### 14.2 Token Resolver

```typescript
interface TokenResolver {
  resolve(
    request: TokenResolutionRequest
  ): Promise<TokenResolutionResult>;
}
```

### 14.3 Token Validator

```typescript
interface TokenValidator {
  validate(
    tokens: ColorToken[],
    policy: TokenValidationPolicy
  ): Promise<TokenValidationResult>;
}
```

### 14.4 Token Dependency Analyzer

```typescript
interface TokenDependencyAnalyzer {
  analyze(
    tokens: ColorToken[]
  ): Promise<TokenDependencyAnalysis>;

  findDependents(
    tokenId: string
  ): Promise<string[]>;
}
```

### 14.5 Token Serializer

```typescript
interface TokenSerializer {
  serialize(
    result: TokenResolutionResult,
    options: SerializationOptions
  ): Promise<SerializedTokenArtifact>;
}
```

### 14.6 Token Importer

```typescript
interface TokenImporter {
  import(
    artifact: ExternalTokenArtifact,
    options: ImportOptions
  ): Promise<TokenImportResult>;
}
```

Importer 必须保留原始来源，并报告无法无损映射的字段。

## 15. 错误模型

建议定义以下错误类型：

| 错误 | 说明 |
|---|---|
| TokenNotFound | Token 不存在 |
| TokenTypeMismatch | Token 类型不匹配 |
| InvalidTokenName | Token 命名非法 |
| DuplicateTokenIdentity | Token 身份重复 |
| CircularDependency | 循环引用 |
| InvalidReference | 引用无效 |
| MissingModeValue | 指定模式缺少值 |
| InvalidColorValue | 颜色值无效 |
| UnsupportedColorSpace | 输出目标不支持颜色空间 |
| GamutMappingRequired | 需要执行色域映射 |
| DeprecatedTokenUsage | 使用已弃用 Token |
| CrossThemeReferenceDenied | 跨 Theme 引用被禁止 |
| ResolutionConflict | 解析规则冲突 |

错误应提供：

- 错误代码；
- Token ID；
- 上下文；
- 依赖链；
- 解决建议；
- 相关版本。

## 16. 测试规范

### 16.1 Token Domain 测试

- Token ID 唯一；
- 命名路径有效；
- 分层规则有效；
- 值类型合法；
- Metadata 完整；
- Provenance 可追溯。

### 16.2 Dependency 测试

- 引用关系完整；
- 无循环依赖；
- 依赖排序正确；
- 下游影响分析正确；
- 跨层引用符合规则。

### 16.3 Resolution 测试

- Shared Token 解析；
- Mode Override 解析；
- Alias 解析；
- Derived Value 解析；
- 缺失值处理；
- 错误传播；
- 确定性解析。

### 16.4 Serialization 测试

- CSS 输出；
- JSON 输出；
- 名称转换；
- 颜色空间转换；
- 色域映射；
- Alpha 处理；
- 精度控制；
- Schema 兼容性。

### 16.5 Migration 测试

- Token 重命名；
- Token 删除；
- Token 类型变化；
- 引用替换；
- 外部 Token 导入；
- 旧版本兼容。

## 17. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-token-core` | Token 领域模型 |
| `cus-token-registry` | Token 注册和查询 |
| `cus-token-resolver` | Token 解析 |
| `cus-token-dependency` | 依赖图分析 |
| `cus-token-validator` | Token 校验 |
| `cus-token-migration` | Token 迁移 |
| `cus-token-importer` | 外部 Token 导入 |
| `cus-token-serializer` | Token 序列化 |
| `cus-css-adapter` | CSS 输出 |
| `cus-design-token-adapter` | Design Tokens 格式适配 |
| `cus-design-tool-adapter` | 设计工具适配 |

以上为逻辑模块划分，不要求一开始就拆成多个独立 Package。

## 18. 分阶段实施计划

### Phase 1：Token 核心模型

交付：

- ColorToken；
- TokenIdentity；
- TokenName；
- TokenMetadata；
- TokenProvenance；
- TokenLayer。

验收：能够创建、保存和查询具有稳定身份的 Color Token。

### Phase 2：三层 Token 体系

交付：

- Foundation Token；
- Semantic Token；
- Component Token；
- Layer Dependency Policy。

验收：能够表达三层设计令牌关系并验证依赖边界。

### Phase 3：引用与解析

交付：

- TokenReference；
- TokenDependencyGraph；
- Circular Dependency Detection；
- TokenResolver；
- Mode Override Resolution。

验收：能够正确解析引用、覆盖和派生值。

### Phase 4：Token 验证与迁移

交付：

- TokenValidator；
- TokenDependencyAnalyzer；
- TokenDeprecation；
- TokenMigration。

验收：能够识别非法结构和不兼容变更。

### Phase 5：序列化与适配

交付：

- TokenSerializer；
- CSS Adapter；
- JSON Adapter；
- Design Token Adapter。

验收：能够从同一领域模型生成不同格式的输出，并保持语义和来源信息。

## 19. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-105 | Token 是具有身份、类型、语义和来源的设计决策对象 |
| CUS-ADR-106 | CUS 采用 Foundation、Semantic、Component 三层颜色 Token 架构 |
| CUS-ADR-107 | Semantic Token 是设计系统颜色语义的稳定接口 |
| CUS-ADR-108 | Component Token 优先引用 Semantic Token |
| CUS-ADR-109 | Token ID 与 Token Name 分离 |
| CUS-ADR-110 | Token 命名采用稳定的层级路径 |
| CUS-ADR-111 | Color Token 保留 Color Domain Model 信息 |
| CUS-ADR-112 | Token 支持直接值、引用值和派生值 |
| CUS-ADR-113 | Token 引用关系必须构成无环依赖图 |
| CUS-ADR-114 | Token Resolver 必须确定性解析 |
| CUS-ADR-115 | Theme Mode 支持明确的 Token Override |
| CUS-ADR-116 | Token 缺失不得通过隐式颜色值静默补齐 |
| CUS-ADR-117 | CSS Variable 仅是输出形式，不是领域模型 |
| CUS-ADR-118 | Token Serialization 与 Token Resolution 分离 |
| CUS-ADR-119 | Token 变更必须支持依赖影响分析 |
| CUS-ADR-120 | Token Schema Version 与 Theme 内容版本分离 |
| CUS-ADR-121 | Token 来源和派生过程必须可追溯 |

## 20. 最终验收标准

- [ ] 建立 Color Token 领域模型。
- [ ] 建立 Foundation、Semantic、Component 三层体系。
- [ ] 建立统一命名规范。
- [ ] 建立稳定 Token Identity。
- [ ] 建立 Namespace 机制。
- [ ] 建立 Token Metadata。
- [ ] 建立 Token Provenance。
- [ ] 支持直接颜色值。
- [ ] 支持 Token 引用。
- [ ] 支持派生颜色值。
- [ ] 支持 Token 依赖图。
- [ ] 支持循环依赖检测。
- [ ] 支持 Token Resolver。
- [ ] 支持 Theme Mode Override。
- [ ] 支持 Token Validator。
- [ ] 支持 Token Migration。
- [ ] 支持多格式序列化。
- [ ] 支持 CSS 和 JSON 输出。
- [ ] 保持颜色空间信息。
- [ ] 保持确定性解析。

## 21. 最终规范结论

CUS 的颜色设计令牌不是 CSS 变量的包装，也不是简单的颜色命名集合。

它是 Color Domain Model、Theme 语义系统和工程消费接口之间的结构化桥梁。

本规范确立：

**Foundation Token → Semantic Token → Component Token → Resolved Token → Serialization Adapter**

这一完整链路。

其中：

- Foundation 负责基础颜色资源；
- Semantic 负责设计语义；
- Component 负责组件级视觉决策；
- Resolver 负责确定性解析；
- Serializer 负责工程交付。

最终目标是使颜色设计决策能够在不同 Theme、不同模式、不同产品和不同工程平台之间稳定复用，同时保持色彩属性、设计语义、来源和约束的完整性。

---

**规范状态：Proposed v1.0.0**