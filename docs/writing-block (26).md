# CUS-05-04 Light/Dark/多主题适配规范

- **规范编号**：CUS-05-04
- **规范名称**：Light/Dark/多主题适配规范
- **英文名称**：Light, Dark and Multi-Theme Adaptation Specification
- **所属系列**：CUS-05 Theme & Design Tokens
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：主题适配规范 / 多模式架构规范 / 运行时规范

---

## 1. 规范目的

本规范定义 CUS 对 Light、Dark、High Contrast、Brand Theme 和 Custom Theme 的统一适配机制。

CUS-05-01 建立 Theme 领域模型。

CUS-05-02 建立色调结构到 Theme 的映射。

CUS-05-03 建立三层语义设计令牌体系。

本规范进一步解决：

1. 如何在不同 Theme Mode 之间保持语义一致性？
2. 如何根据不同模式重构色调结构？
3. 如何保证品牌色在不同模式下的识别连续性？
4. 如何避免 Dark Mode 机械反转 Light Mode？
5. 如何处理 High Contrast 等特殊适配模式？
6. 如何支持系统偏好和用户选择？
7. 如何实现运行时主题切换？
8. 如何管理多个品牌、产品和主题变体？
9. 如何验证不同模式之间的视觉一致性？

本规范建立跨模式适配体系，而不是一套固定的 Light/Dark 颜色转换公式。

## 2. 核心设计原则

### 2.1 语义连续性

不同模式应保持相同的设计语义。

例如：

| Semantic Role | Light | Dark |
|---|---|---|
| Background Canvas | 页面背景 | 页面背景 |
| Surface Default | 内容表面 | 内容表面 |
| Text Primary | 主要文本 | 主要文本 |
| Action Primary | 主要操作 | 主要操作 |
| Feedback Danger | 危险状态 | 危险状态 |

语义含义保持一致，但实际颜色值可以不同。

### 2.2 视觉结构适配

不同模式不必拥有相同的色调结构。

Light Mode 与 Dark Mode 可以采用不同的：

- 色调跨度；
- 明度分布；
- 面积比例；
- 层级分离方式；
- 品牌色适配策略；
- 强调色分配方式。

只要满足设计意图和必要约束，不要求两者数值对称。

### 2.3 关系优先

跨模式适配应优先保持重要关系：

- 主要文本与背景之间的可读性；
- Surface 与 Background 之间的层次；
- 主要操作与普通内容之间的区分；
- 交互状态之间的可辨识性；
- 品牌色与中性色之间的协调。

不能仅通过比较颜色数值判断两个模式是否一致。

### 2.4 模式独立性

每个模式应有独立的目标色调结构和必要的颜色定义。

允许共享：

- 品牌资产；
- 语义角色；
- 设计规则；
- Token Identity；
- 部分稳定颜色值。

不要求共享全部具体颜色值。

### 2.5 约束优先级

模式适配必须遵循：

1. 明确的硬约束；
2. 品牌资产保护；
3. 可访问性要求；
4. 语义一致性；
5. 视觉层级与关系目标；
6. 设计偏好。

如果这些目标存在冲突，必须报告冲突及其影响，不允许静默放宽硬约束。

## 3. Theme Mode 分类

### 3.1 基础模式

CUS 支持以下模式类型：

| 模式 | 定义 |
|---|---|
| Light | 以较亮的整体视觉环境为基础 |
| Dark | 以较暗的整体视觉环境为基础 |
| High Contrast | 强化重要视觉信息的可辨识性 |
| Brand | 根据品牌视觉规范建立的模式 |
| Custom | 用户或产品定义的自定义模式 |

模式类型用于分类，不规定所有产品必须提供全部模式。

### 3.2 Mode Profile

```typescript
interface ThemeModeProfile {
  id: string;

  name: string;

  type: ThemeModeType;

  renderingIntent: RenderingIntent;

  tonalTarget: TargetTonalStructure;

  semanticPolicy: SemanticAdaptationPolicy;

  relationshipPolicy: RelationshipAdaptationPolicy;

  accessibilityPolicy: AccessibilityPolicyReference;

  brandPolicy: BrandAdaptationPolicy;

  constraints: ThemeConstraintSet;
}
```

每个模式都应有明确的适配目标和策略。

### 3.3 Mode 与 Theme Variant

Theme Mode 与 Theme Variant 必须区分。

| 概念 | 说明 | 示例 |
|---|---|---|
| Theme | 完整主题 | Acme Design |
| Mode | 视觉呈现模式 | Light、Dark |
| Variant | 主题变体 | Compact、Expressive、Brand A |

例如：

```text
Acme Theme
├── Light Mode
├── Dark Mode
├── High Contrast Mode
├── Compact Variant
└── Expressive Variant
```

Variant 可以影响 Token 组织、视觉表达和设计配置，但不应被误认为颜色模式。

## 4. 跨模式适配模型

### 4.1 Adaptation Model

```typescript
interface ThemeAdaptationModel {
  sourceThemeId: string;

  sourceModeId: string;

  targetThemeId: string;

  targetModeId: string;

  adaptationStrategy: AdaptationStrategy;

  semanticMappings: SemanticAdaptationMapping[];

  tonalMappings: TonalAdaptationMapping[];

  relationshipMappings: RelationshipAdaptationMapping[];

  brandMappings: BrandAdaptationMapping[];

  constraints: ThemeConstraintSet;

  provenance: Provenance;
}
```

### 4.2 适配流程

```text
Source Theme Mode
        │
        ▼
Source Theme Analysis
        │
        ▼
Semantic Role Extraction
        │
        ▼
Tonal Structure Analysis
        │
        ▼
Color Relationship Analysis
        │
        ▼
Target Mode Intent
        │
        ▼
Target Tonal Structure
        │
        ▼
Color Adaptation
        │
        ▼
Token Resolution
        │
        ▼
Independent Validation
        │
        ▼
Target Theme Mode
```

### 4.3 源模式与目标模式

源模式用于提供：

- 已有设计语义；
- 品牌资产；
- 视觉关系；
- 设计层级；
- 主题结构；
- 现有 Token。

目标模式用于提供：

- 目标色调结构；
- 目标显示环境；
- 可访问性策略；
- 色彩关系约束；
- 品牌适配要求；
- 设计偏好。

源模式不能自动成为目标模式的最终设计答案。

## 5. Light Mode 设计规范

### 5.1 Light Mode 特征

Light Mode 通常以较亮的页面环境组织内容。

但不应简单理解为：

- 所有背景必须是白色；
- 所有文本必须是黑色；
- 所有 Surface 都必须比 Background 更亮；
- 所有强调色必须更深。

Light Mode 可以采用：

- 纯白色背景；
- 暖白色背景；
- 冷色背景；
- 品牌染色背景；
- 低色度中性色背景；
- 多层次表面体系。

### 5.2 色调结构

Light Mode 应明确：

- Canvas 与 Surface 的关系；
- 内容表面的分层；
- 主要文本与次要文本的区分；
- 边界与分隔方式；
- 交互强调区域；
- 小面积高对比区域。

### 5.3 Surface 层次

Surface 层次可以通过以下属性共同表达：

- Lightness；
- Chroma；
- Hue；
- Border；
- Shadow；
- Elevation；
- Spatial Separation。

不要求所有 Surface 只通过明度递增或递减区分。

### 5.4 主要文本

主要文本需要满足目标场景的可读性要求。

次要文本可以降低视觉强调，但不得因此丧失必要的可辨识性。

文本语义角色与文本层级仍然分离。

## 6. Dark Mode 设计规范

### 6.1 Dark Mode 的独立性

Dark Mode 是独立的视觉设计模式。

它不是 Light Mode 的简单反转，也不是将所有颜色的 RGB 通道取反。

### 6.2 暗色环境下的色调组织

Dark Mode 应重新考虑：

- 页面背景；
- 内容表面；
- Surface Elevation；
- 文本层级；
- 边界与分隔；
- 强调区域；
- Overlay；
- Focus Indicator。

### 6.3 Surface 层级

Dark Mode 可以通过多种方法区分 Surface：

- 轻微明度变化；
- 色相偏移；
- 色度变化；
- 边框；
- 阴影；
- 空间关系。

不应机械地为每层 Surface 设置一个固定明度递增阶梯。

### 6.4 品牌色适配

品牌主色在 Dark Mode 中可能需要：

- 保持原值；
- 调整明度；
- 降低或提高色度；
- 进行色域映射；
- 使用独立的深色模式变体。

是否允许调整取决于品牌保护规则。

不能为了提高对比度而未经授权破坏品牌核心资产。

### 6.5 暗色模式的视觉负担

Dark Mode 应评估：

- 高亮文本面积；
- 大面积高色度区域；
- 高对比边界密度；
- 强调色分布；
- 连续阅读场景中的视觉舒适性。

这些属于设计评价维度，不应被转换为未经验证的统一生理结论。

## 7. High Contrast Mode

### 7.1 设计目的

High Contrast Mode 用于强化重要视觉信息的可辨识性。

它不能被简单定义为黑白两色主题。

### 7.2 适配重点

重点关注：

- 文本与背景；
- 控件边界；
- Focus Indicator；
- Selected State；
- Disabled State；
- Error、Warning、Success；
- 图表和数据可视化；
- 图标与非文本视觉信息。

### 7.3 适配原则

1. 提高关键元素之间的可辨识性。
2. 不依赖颜色作为唯一状态信号。
3. 保留必要的组件边界。
4. 不以牺牲语义一致性换取单一对比指标。
5. 对不适用的颜色装饰效果允许简化。
6. 保留系统辅助功能和用户设置的优先权。

### 7.4 操作系统适配

当运行平台提供高对比度偏好时，应用可以选择对应的 Theme Mode。

但应区分：

- CUS Theme Mode；
- 操作系统辅助功能偏好；
- 浏览器强制颜色模式；
- 应用自身的高对比度策略。

应用不得假定所有平台对高对比度模式具有相同的渲染行为。

## 8. Brand Theme 适配

### 8.1 Brand Theme

Brand Theme 表达特定品牌的视觉体系。

品牌身份和 UI 模式是两个不同维度。

例如：

```text
Brand A
├── Light Mode
├── Dark Mode
└── High Contrast Mode

Brand B
├── Light Mode
└── Dark Mode
```

### 8.2 品牌资产保护

```typescript
type BrandAdaptationPolicy =
  | "immutable"
  | "restricted"
  | "adaptable";
```

适配时必须检查：

- 核心品牌色；
- 扩展品牌色；
- 品牌中性色；
- 品牌辅助色；
- 品牌对比要求；
- 允许使用的背景；
- 允许派生的颜色。

### 8.3 品牌适配结果

```typescript
interface BrandAdaptationResult {
  brandSystemId: string;

  sourceAssets: string[];

  adaptedAssets: AdaptedBrandAsset[];

  protectedAssets: string[];

  rejectedTransformations: string[];

  validation: ValidationStatus;

  explanation: string[];
}
```

### 8.4 品牌一致性

跨模式品牌一致性不要求颜色数值完全相同。

应根据品牌规范评价：

- 核心识别色是否保留；
- 允许的颜色变体是否合理；
- 品牌色与中性色是否协调；
- 不同模式是否仍具有品牌识别性；
- 派生颜色是否保留来源和转换记录。

## 9. Multi-Theme 架构

### 9.1 多主题模型

CUS 支持一个产品拥有多个 Theme。

```text
Product
├── Theme A
│   ├── Light
│   └── Dark
├── Theme B
│   ├── Light
│   └── Dark
└── Theme C
    ├── Light
    └── Dark
```

不同 Theme 可以共享：

- 语义 Token Schema；
- 组件 Token Schema；
- 功能色定义；
- 可访问性策略；
- 部分基础色彩资产。

但不得默认共享所有颜色值。

### 9.2 Theme Family

```typescript
interface ThemeFamily {
  id: string;

  name: string;

  themes: ThemeReference[];

  sharedSemanticSchema?: string;

  sharedComponentSchema?: string;

  sharedConstraints?: ThemeConstraintSet;

  version: string;
}
```

Theme Family 用于管理相关主题之间的共同规范。

### 9.3 多品牌主题

对于多品牌产品，可以采用：

```text
Shared Design System
├── Semantic Schema
├── Component Schema
├── Accessibility Policy
└── Brand Themes
    ├── Brand A
    ├── Brand B
    └── Brand C
```

各品牌主题共享结构，不必共享品牌颜色。

### 9.4 多主题隔离

必须保证：

- Token 命名空间清晰；
- Theme ID 独立；
- Mode ID 不冲突；
- 主题覆盖边界明确；
- 组件 Token 不意外泄漏；
- 切换主题不污染其他主题状态。

## 10. Theme Composition

### 10.1 主题组合

Theme Composition 用于将多个来源的设计配置组合成目标 Theme。

例如：

- 基础设计系统；
- 品牌颜色系统；
- 产品专属配置；
- 用户自定义配置；
- 无障碍增强配置。

### 10.2 Composition Model

```typescript
interface ThemeComposition {
  baseTheme: ThemeReference;

  brandTheme?: ThemeReference;

  productOverrides?: ThemeOverride[];

  userOverrides?: ThemeOverride[];

  accessibilityOverrides?: ThemeOverride[];

  compositionPolicy: ThemeCompositionPolicy;
}
```

### 10.3 覆盖优先级

建议采用以下优先级：

1. 强制性平台约束；
2. 明确启用的辅助功能适配；
3. 用户明确选择的主题设置；
4. 产品级主题覆盖；
5. 品牌级配置；
6. 基础 Theme 默认配置。

实际覆盖顺序必须由 Composition Policy 显式声明。

这里的优先级是建议的解析政策，不代表所有属性都允许被高优先级来源覆盖。

例如品牌不可变资产不能因为用户自定义覆盖而被静默修改。

### 10.4 冲突解决

冲突处理必须区分：

- 可覆盖冲突；
- 不可覆盖冲突；
- 语义冲突；
- 颜色空间冲突；
- 约束冲突；
- 模式不兼容。

无法解决时返回明确错误。

不允许通过无记录的覆盖顺序掩盖冲突。

## 11. Theme Selection 与 Preference

### 11.1 Theme Selection

主题选择与 Theme 内容本身分离。

```typescript
interface ThemeSelection {
  themeId: string;

  modePreference: ThemeModePreference;

  variantId?: string;

  source: ThemeSelectionSource;
}
```

### 11.2 Mode Preference

```typescript
type ThemeModePreference =
  | "light"
  | "dark"
  | "system"
  | "high-contrast"
  | "custom";
```

### 11.3 Selection Source

```typescript
type ThemeSelectionSource =
  | "system"
  | "user"
  | "application"
  | "organization"
  | "policy";
```

### 11.4 优先级

建议：

1. 明确的强制策略；
2. 用户明确设置；
3. 操作系统偏好；
4. 应用默认配置。

实际选择策略应考虑平台能力和组织政策。

### 11.5 System Preference

System Preference 只负责提供外部环境信号。

它不能直接修改 Theme 定义。

系统偏好变化时，应重新计算当前选择结果，而不是重新生成 Theme。

## 12. Runtime Theme Resolution

### 12.1 运行时解析模型

```typescript
interface RuntimeThemeContext {
  themeId: string;

  requestedMode: ThemeModePreference;

  resolvedModeId: string;

  variantId?: string;

  renderingTarget: RenderingTarget;

  accessibilityPreferences: AccessibilityPreference[];

  resolutionPolicyVersion: string;
}
```

### 12.2 运行时流程

```text
User / System Preference
          │
          ▼
Theme Selection
          │
          ▼
Mode Resolution
          │
          ▼
Theme Composition
          │
          ▼
Token Resolution
          │
          ▼
Target Adaptation
          │
          ▼
Runtime Theme Snapshot
          │
          ▼
Application Rendering
```

### 12.3 Runtime Theme Snapshot

运行时应使用已解析的快照。

```typescript
interface RuntimeThemeSnapshot {
  themeId: string;

  themeVersion: string;

  modeId: string;

  resolvedTokens: ResolvedToken[];

  renderingTarget: RenderingTarget;

  resolutionFingerprint: string;

  createdAt: string;
}
```

快照用于保证当前渲染周期内的主题一致性。

### 12.4 模式切换

主题切换过程应：

1. 接收用户或系统偏好；
2. 解析目标 Theme Mode；
3. 加载或生成解析快照；
4. 验证必要的 Token；
5. 原子性地更新运行时主题；
6. 通知订阅者；
7. 记录切换结果。

不应在切换过程中出现部分 Token 已更新、部分 Token 仍使用旧模式的混合状态。

### 12.5 切换动画

可以支持颜色过渡动画。

但必须考虑：

- 用户减少动态效果偏好；
- 高对比度模式；
- 页面性能；
- 透明度合成；
- 状态变化的即时性。

动画是可选表现层能力，不属于 Theme 领域模型的强制要求。

## 13. 跨模式一致性验证

### 13.1 验证维度

| 维度 | 检查内容 |
|---|---|
| Semantic Consistency | 语义角色一致 |
| Tonal Consistency | 色调层级可理解 |
| Relationship Consistency | 重要颜色关系 |
| Brand Consistency | 品牌识别连续性 |
| Accessibility | 适用可访问性要求 |
| State Consistency | 状态区分 |
| Gamut Compatibility | 输出色域适配 |
| Runtime Consistency | 运行时解析稳定 |

### 13.2 Semantic Consistency

相同 Semantic Token 在不同模式下必须保留相同的设计含义。

例如 `color.feedback.danger` 在 Dark Mode 中可以变更具体颜色，但不能变成普通装饰色。

### 13.3 Tonal Consistency

不要求 Light 和 Dark 的明度数值一致。

应验证：

- 重要层级是否保留；
- 文本是否可辨识；
- 表面是否可区分；
- 关键区域是否突出；
- 组件状态是否清晰。

### 13.4 Relationship Consistency

需要比较模式间的关系结构，而不是简单比较颜色值。

例如：

```text
Light:
Text Primary > Surface Default
in perceptual lightness

Dark:
Text Primary > Surface Default
in perceptual lightness
```

这里的关系表达仅说明在指定明度模型中的相对关系，不代表对比度合规结论。

### 13.5 Accessibility Consistency

必须针对具体输出模式和渲染环境独立验证。

WCAG 对比度应使用适用的相对亮度算法，而不能用 OKLab Lightness 差值代替。

APCA 等指标如果作为设计辅助信息，应与正式 WCAG 合规结论分开报告。

### 13.6 Validation Report

```typescript
interface CrossModeValidationReport {
  themeId: string;

  comparedModes: string[];

  semanticConsistency: ValidationResult;

  tonalConsistency: ValidationResult;

  relationshipConsistency: ValidationResult;

  brandConsistency: ValidationResult;

  accessibility: ValidationResult;

  stateConsistency: ValidationResult;

  unresolvedIssues: ValidationIssue[];

  provenance: Provenance;
}
```

## 14. 缓存与版本管理

### 14.1 解析缓存

运行时可以缓存解析结果。

缓存键至少包含：

- Theme ID；
- Theme Version；
- Mode ID；
- Variant ID；
- Rendering Target；
- Accessibility Policy Version；
- Resolver Version；
- Composition Policy Version。

### 14.2 缓存失效

以下变化应使相关缓存失效：

- Theme 内容变化；
- Token 变化；
- Mode Override 变化；
- 品牌资产变化；
- 目标色域变化；
- 解析策略变化；
- 辅助功能策略变化。

### 14.3 运行时回退

如果目标模式无法解析，应采取明确的回退策略。

例如：

- 使用预先定义的默认模式；
- 使用最近一次验证通过的快照；
- 返回解析失败；
- 请求应用选择其他可用模式。

回退必须记录原因。

不能静默使用未验证的颜色配置。

## 15. 核心 API

### 15.1 Theme Adapter

```typescript
interface ThemeAdapter {
  adapt(
    request: ThemeAdaptationRequest
  ): Promise<ThemeAdaptationResult>;
}
```

### 15.2 Theme Mode Resolver

```typescript
interface ThemeModeResolver {
  resolve(
    preference: ThemeModePreference,
    availableModes: ThemeMode[]
  ): Promise<ResolvedThemeMode>;
}
```

### 15.3 Theme Composer

```typescript
interface ThemeComposer {
  compose(
    request: ThemeCompositionRequest
  ): Promise<ComposedTheme>;
}
```

### 15.4 Runtime Theme Service

```typescript
interface RuntimeThemeService {
  activate(
    selection: ThemeSelection
  ): Promise<RuntimeThemeSnapshot>;

  switchMode(
    mode: ThemeModePreference
  ): Promise<RuntimeThemeSnapshot>;

  getCurrent(): Promise<RuntimeThemeSnapshot>;
}
```

### 15.5 Cross Mode Validator

```typescript
interface CrossModeValidator {
  validate(
    theme: Theme,
    policy: CrossModeValidationPolicy
  ): Promise<CrossModeValidationReport>;
}
```

## 16. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-theme-engine` | Theme 领域管理 |
| `cus-theme-adapter` | 跨模式适配 |
| `cus-theme-composer` | 多主题组合 |
| `cus-theme-resolver` | Theme Mode 解析 |
| `cus-token-resolver` | Token 解析 |
| `cus-runtime-theme` | 运行时主题管理 |
| `cus-brand-engine` | 品牌适配 |
| `cus-tonal-mapper` | 跨模式色调映射 |
| `cus-validation-engine` | 跨模式验证 |
| `cus-css-adapter` | CSS 输出适配 |

运行时模块不应重新实现颜色生成算法。

Theme Adapter 也不应直接操作 CSS DOM 或绑定某个 UI 框架。

## 17. 测试规范

### 17.1 Mode Adaptation

- Light → Dark；
- Dark → Light；
- Light → High Contrast；
- Brand → Light；
- Brand → Dark；
- Custom → Target Mode。

### 17.2 Semantic Consistency

- 相同语义角色跨模式一致；
- Token ID 稳定；
- 不存在语义错配；
- 组件状态映射完整。

### 17.3 Composition

- 多主题组合；
- 品牌覆盖；
- 产品覆盖；
- 用户覆盖；
- 辅助功能覆盖；
- 冲突检测；
- 优先级解析。

### 17.4 Runtime

- 系统偏好初始化；
- 用户切换；
- 系统偏好变化；
- 模式缺失；
- 快照缓存；
- 缓存失效；
- 原子切换；
- 失败回退。

### 17.5 Visual Regression

必须建立跨模式视觉回归测试。

至少覆盖：

- 页面背景；
- Surface；
- 文本；
- 按钮；
- 输入框；
- 对话框；
- 导航；
- 状态反馈；
- Focus Indicator；
- 图表。

视觉回归结果应与设计规范和可访问性验证结合，不应仅依赖截图像素差异。

## 18. 分阶段实施计划

### Phase 1：模式模型

交付：

- ThemeModeProfile；
- ModePreference；
- ThemeVariant；
- Mode Selection。

验收：能够管理不同模式和模式偏好。

### Phase 2：跨模式适配

交付：

- ThemeAdaptationModel；
- SemanticAdaptationMapping；
- TonalAdaptationMapping；
- RelationshipAdaptationMapping。

验收：能够从已有 Theme 建立目标模式配置。

### Phase 3：品牌与多主题组合

交付：

- BrandAdaptationPolicy；
- ThemeFamily；
- ThemeComposition；
- ThemeComposer。

验收：能够管理多品牌和多产品主题体系。

### Phase 4：运行时解析

交付：

- ThemeModeResolver；
- RuntimeThemeService；
- RuntimeThemeSnapshot；
- Theme Switching；
- Cache Policy。

验收：能够在运行时稳定切换主题。

### Phase 5：跨模式验证

交付：

- CrossModeValidator；
- CrossModeValidationReport；
- Visual Regression Integration；
- Accessibility Validation Integration。

验收：能够验证不同模式之间的语义、结构、关系和可访问性一致性。

## 19. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-122 | Theme Mode 是独立的视觉设计配置 |
| CUS-ADR-123 | Dark Mode 不采用 Light Mode 简单反转 |
| CUS-ADR-124 | 不同模式可以拥有独立目标色调结构 |
| CUS-ADR-125 | 跨模式优先保持语义与重要关系 |
| CUS-ADR-126 | 品牌资产遵循明确保护策略 |
| CUS-ADR-127 | Theme Mode 与 Theme Variant 分离 |
| CUS-ADR-128 | Theme Family 用于管理相关主题 |
| CUS-ADR-129 | Theme Composition 必须使用显式优先级策略 |
| CUS-ADR-130 | Theme Selection 与 Theme 定义分离 |
| CUS-ADR-131 | 支持 System、User、Application 等模式选择来源 |
| CUS-ADR-132 | Runtime Theme 使用确定性解析快照 |
| CUS-ADR-133 | 主题切换必须保证原子性 |
| CUS-ADR-134 | 跨模式验证独立于适配过程 |
| CUS-ADR-135 | 缓存键必须包含影响解析结果的版本和上下文 |
| CUS-ADR-136 | 模式解析失败必须执行显式回退策略 |

## 20. 最终验收标准

- [ ] 支持 Light Mode。
- [ ] 支持 Dark Mode。
- [ ] 支持 High Contrast Mode。
- [ ] 支持 Brand Mode。
- [ ] 支持 Custom Mode。
- [ ] 区分 Theme Mode 与 Theme Variant。
- [ ] 支持跨模式语义映射。
- [ ] 支持独立目标色调结构。
- [ ] 支持品牌资产保护。
- [ ] 支持 Theme Family。
- [ ] 支持多品牌主题。
- [ ] 支持 Theme Composition。
- [ ] 支持明确覆盖优先级。
- [ ] 支持系统偏好。
- [ ] 支持用户主题选择。
- [ ] 支持运行时主题解析。
- [ ] 支持原子化模式切换。
- [ ] 支持运行时缓存。
- [ ] 支持跨模式一致性验证。
- [ ] 支持视觉回归测试。
- [ ] 支持适用可访问性验证。

## 21. 最终规范结论

CUS 的多主题适配能力不是颜色反转算法，而是一套围绕语义连续性、色调重构、关系保持、品牌保护和运行时解析建立的主题适配体系。

本规范确立：

**Theme Family → Theme → Theme Mode → Adaptation Model → Token Resolution → Runtime Theme Snapshot**

这一完整链路。

其中：

- Theme Family 管理相关主题；
- Theme 管理完整设计配置；
- Theme Mode 表达独立视觉模式；
- Adaptation Model 负责模式间结构适配；
- Token Resolver 负责最终颜色解析；
- Runtime Theme Service 负责应用运行时主题管理；
- Cross Mode Validator 独立检查适配结果。

最终目标是让 CUS 能够支持单品牌、多品牌、多产品、多模式的主题系统，同时保留色彩科学基础、设计语义、色调结构和工程确定性。

---

**规范状态：Proposed v1.0.0**