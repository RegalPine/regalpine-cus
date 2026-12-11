# CUS-03-03 品牌色与中性色关系规范

| 文档属性 | 内容 |
|---|---|
| 规范编号 | CUS-03-03 |
| 文档名称 | 品牌色与中性色关系规范 |
| 所属系列 | CUS-03 色彩关系与设计风格 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 规范级别 | 核心设计规范 |
| 上游规范 | CUS-00、CUS-01、CUS-02、CUS-03-01、CUS-03-02 |
| 下游规范 | CUS-03-04、CUS-04、CUS-05、CUS-06 |

---

## 1. 目的与范围

### 1.1 目的

建立品牌色与中性色的统一领域模型，规范品牌识别色、辅助色、强调色、中性色和功能性色彩之间的关系。

本规范重点解决：

1. 品牌色如何形成完整的颜色体系？
2. 如何从品牌主色推导辅助色和品牌色阶？
3. 中性色如何与品牌色形成协调关系？
4. 如何避免中性色被简单理解为无色或低饱和颜色？
5. 如何在 Light/Dark 模式下保持品牌识别？
6. 如何处理品牌色与 Success、Warning、Danger 等功能性色彩的关系？
7. 如何保证品牌色体系既具有识别性，又适合实际产品界面？

### 1.2 核心原则

**品牌色负责建立品牌识别，中性色负责建立视觉基础，辅助色负责扩展表达，功能色负责传达状态。**

四者职责不同，但需要形成统一的关系结构。

品牌色不是整个产品界面的唯一颜色。

中性色也不是品牌色的简单灰度版本。

品牌色体系必须从整体设计关系出发，而不是围绕单一主色无限扩展色阶。

### 1.3 适用范围

适用于：

- 品牌色体系建立；
- 产品 Design System；
- UI Theme；
- 品牌辅助色设计；
- 中性色体系设计；
- Light/Dark 主题；
- 多品牌产品；
- 品牌与功能色协调；
- 品牌色阶生成；
- 品牌色彩质量验证。

本规范不负责完整的品牌视觉识别系统，也不定义商标、字体、图形和品牌资产管理流程。

---

## 2. 品牌色彩体系的领域模型

### 2.1 Brand Color System

Brand Color System 是一组具有明确品牌识别职责、视觉层级和使用约束的颜色集合。

建议划分为五个主要组成部分：

| 组成 | 英文 | 核心职责 |
|---|---|---|
| 品牌核心色 | Brand Core Colors | 建立品牌识别 |
| 品牌扩展色 | Brand Extended Colors | 扩展品牌视觉表达 |
| 中性色 | Neutral Colors | 建立界面视觉基础 |
| 强调色 | Accent Colors | 建立局部视觉重点 |
| 功能性色 | Functional Colors | 传达状态和业务语义 |

这些分类描述的是设计职责，不代表颜色之间必须采用固定色相关系。

### 2.2 品牌色与语义色的区别

品牌色回答：

> 这个产品或品牌具有什么视觉识别特征？

语义色回答：

> 这个颜色在当前界面中承担什么功能？

例如：

- 品牌主色可能被用于 Primary Action；
- 品牌主色也可能只用于 Logo 和品牌展示；
- Success 颜色可能与品牌主色完全不同；
- Accent 颜色可能服务于特定业务场景。

不能默认：

```text
Brand Primary = UI Primary Action
Brand Secondary = UI Secondary Action
```

品牌角色和 UI 语义角色应当独立建模，再通过映射规则建立联系。

### 2.3 Brand Identity 与 UI Application

建议分为两个层次：

```text
Brand Color Identity
        |
        v
Brand Color System
        |
        v
Design Context Mapping
        |
        v
UI Semantic Color System
        |
        v
Theme Tokens
```

品牌颜色体系应保持相对稳定，UI 语义映射则允许根据产品场景和主题模式调整。

---

## 3. 品牌核心色模型

### 3.1 Brand Core Color

品牌核心色是品牌视觉识别的主要颜色资产。

核心色可以是：

- 单一品牌色；
- 多个并列品牌色；
- 主色与辅助识别色；
- 具有固定比例关系的品牌组合。

不能假设每个品牌都只有一个主色。

### 3.2 品牌色资产

```typescript
interface BrandColorAsset {
  id: string;

  name: string;

  color: ColorReference;

  role:
    | "primary"
    | "secondary"
    | "tertiary"
    | "signature";

  protection: BrandColorProtection;

  usageContexts: string[];

  metadata?: Record<string, unknown>;
}
```

### 3.3 品牌色保护级别

```typescript
type BrandColorProtection =
  | "immutable"
  | "restricted"
  | "adaptable";
```

定义：

| 级别 | 含义 |
|---|---|
| immutable | 不允许自动修改原始颜色 |
| restricted | 只允许在明确约束下调整 |
| adaptable | 允许按设计任务进行适配 |

保护机制用于区分品牌原始资产和由品牌资产派生的颜色。

### 3.4 品牌色派生

品牌色派生可以生成：

- 明度变体；
- 色度变体；
- 透明度变体；
- 深浅主题变体；
- 交互状态变体；
- 不同输出色域的适配版本。

所有派生颜色必须保留与原始品牌色的来源关系。

派生不意味着原始品牌色发生改变。

### 3.5 品牌色派生约束

品牌色派生应明确：

1. 原始品牌色；
2. 派生目的；
3. 调整变量；
4. 允许的调整范围；
5. 关系保持要求；
6. 色域目标；
7. 适用场景；
8. 验证规则。

不能仅通过对 RGB 通道进行固定百分比增减生成完整品牌色阶。

---

## 4. 中性色体系模型

### 4.1 Neutral Color

中性色是主要承担视觉基础、信息承载和层级组织职责的颜色。

中性色不等于纯灰色。

它可以包含：

- 低色度灰；
- 暖灰；
- 冷灰；
- 带有品牌色倾向的低色度颜色；
- 具有特定明度与色度结构的近中性色。

中性色是否属于中性体系，应根据其设计职责和感知特征判断。

### 4.2 中性色的主要职责

- 页面背景；
- 容器表面；
- 嵌套表面；
- 边框；
- 分隔线；
- 正文文本；
- 次级文本；
- 禁用内容；
- 遮罩；
- 图标基础色。

### 4.3 Neutral Palette

中性色体系不是单一灰色，而是一组具有层级和使用规则的颜色集合。

```typescript
interface NeutralPalette {
  id: string;

  family: NeutralFamily;

  colors: NeutralColorToken[];

  tonalStructure: NeutralTonalStructure;

  relationshipProfile: NeutralRelationshipProfile;

  targetModes: ThemeMode[];
}
```

### 4.4 中性色家族

建议支持：

```typescript
type NeutralFamily =
  | "neutral"
  | "warm"
  | "cool"
  | "brand_tinted"
  | "custom";
```

说明：

- neutral：中性倾向；
- warm：暖色倾向；
- cool：冷色倾向；
- brand_tinted：具有品牌色倾向；
- custom：用户定义的其他体系。

分类是设计语义标签，不是绝对的物理色彩分类。

### 4.5 中性色的冷暖倾向

中性色可能具有微弱色相和色度差异。

这些差异可能影响：

- 页面气质；
- 品牌一致性；
- Surface 之间的关系；
- 长时间阅读体验；
- Light/Dark 模式表现。

冷暖倾向不能仅通过一个固定 Hue 阈值判定。

应结合：

- OKLCH 色相；
- 色度；
- 背景；
- 邻接颜色；
- 实际观察环境。

当色度过低、色相不稳定时，应降低冷暖判断的置信度。

---

## 5. 品牌色与中性色的关系模型

### 5.1 核心关系

品牌色与中性色之间至少需要考虑：

1. 色相关系；
2. 明度关系；
3. 色度关系；
4. 色调结构关系；
5. 使用面积关系；
6. 视觉权重关系；
7. 空间邻接关系；
8. 品牌识别关系。

### 5.2 品牌色与中性色的关系类型

| 关系 | 描述 |
|---|---|
| Brand Alignment | 品牌色与中性色具有一致的视觉倾向 |
| Brand Contrast | 品牌色与中性色形成必要的视觉对比 |
| Brand Integration | 品牌色自然融入中性色体系 |
| Brand Separation | 品牌色能够从中性色背景中被识别 |
| Tonal Compatibility | 两者的明度结构能够共同工作 |
| Chroma Balance | 两者的色度分布具有合理层级 |

这些关系可以同时成立，也可能发生冲突。

### 5.3 品牌色融入中性色

品牌色融入中性色并不意味着把品牌色简单降低饱和度。

可以通过以下方式建立关联：

- 色相倾向；
- 微弱色度偏移；
- 明度结构；
- 背景关系；
- 表面层级；
- 颜色比例。

例如，品牌色为偏蓝的高色度颜色时，中性色可以采用轻微冷色倾向，但不能机械地把整个中性色体系染成品牌蓝。

### 5.4 品牌识别与中性基础的平衡

品牌色应在关键位置保持识别能力。

中性色应承担大部分稳定的内容承载和视觉组织职责。

建议将以下问题作为分析重点：

- 品牌色是否过度占据界面？
- 品牌色是否被中性色稀释？
- 中性色是否过度偏向品牌色？
- 品牌色是否在关键组件中缺乏区分？
- 品牌色是否影响文本和 Surface 的层级？
- 品牌色是否在不同主题模式下失去识别性？

不得预设固定的品牌色与中性色面积比例。

---

## 6. 品牌色阶体系

### 6.1 Brand Scale

品牌色阶是围绕一个或多个品牌核心色构建的派生颜色集合。

色阶不应被视为简单的明度递增列表。

每个颜色都应具有明确的：

- 明度；
- 色度；
- 色相；
- 色域状态；
- 使用职责；
- 派生来源；
- 关系约束。

### 6.2 色阶结构

建议支持：

```text
Brand Color
    |
    +-- Light Variants
    |
    +-- Base Variant
    |
    +-- Dark Variants
    |
    +-- Interaction Variants
    |
    +-- Surface Variants
    |
    +-- Subtle Variants
```

这些是功能分组，不要求所有品牌都生成全部色阶。

### 6.3 色阶生成原则

在 OKLCH 空间中，可以把明度、色度和色相作为独立的候选调整变量。

但不能假设：

- 色相必须完全不变；
- 色度必须单调变化；
- 明度等距变化就具有等感知差异；
- 所有候选颜色都处于目标色域。

每个候选颜色必须经过色域检测。

### 6.4 感知连续性

色阶应避免明显的感知断层。

需要分析：

- 相邻颜色的明度变化；
- 相邻颜色的色度变化；
- 色相漂移；
- 感知差异；
- 色域边界；
- 不同色阶之间的关系稳定性。

连续性是目标之一，但不代表所有色阶必须严格等距。

### 6.5 色阶可用性

生成色阶后还必须验证实际使用效果。

例如：

- 浅色是否适合作为背景；
- 深色是否适合作为文本；
- 中间色是否适合交互；
- Hover 是否具有足够状态变化；
- Disabled 是否仍能被识别；
- Dark 模式是否产生不适当的高亮。

色阶本身不是语义令牌。

必须通过后续映射将其赋予具体设计职责。

---

## 7. 中性色阶设计

### 7.1 Neutral Scale

中性色阶需要覆盖从浅到深的视觉层次。

但不能只依赖固定数值等距生成。

需要同时考虑：

- 明度分布；
- 色度稳定性；
- 冷暖倾向；
- 相邻差异；
- 表面关系；
- 文本对比；
- 目标主题模式。

### 7.2 中性色结构

建议建立以下分析层次：

```text
Neutral Palette
    |
    +-- Background Range
    |
    +-- Surface Range
    |
    +-- Border Range
    |
    +-- Text Range
    |
    +-- Muted Content Range
```

这些是语义用途分组，不意味着它们必须分别使用完全独立的颜色阶梯。

### 7.3 中性色层级

中性色层级可以通过明度差异建立。

例如：

- 页面背景；
- 卡片表面；
- 弹层表面；
- 输入框表面；
- 边框；
- 次级文本；
- 正文文本。

但不能机械地规定所有层级都必须逐级增加或降低明度。

实际层级还受到阴影、边框、空间和组件结构影响。

### 7.4 中性色对比验证

中性色体系必须重点验证：

- 正文文本与背景；
- 次级文本与背景；
- 边框与表面；
- 图标与表面；
- 不同 Surface 之间；
- 禁用内容与背景。

必须使用适用的对比度算法，不得使用 OKLCH 明度差替代 WCAG 对比度。

---

## 8. Light/Dark 模式的品牌关系保持

### 8.1 模式独立性

Light 与 Dark 不是同一组颜色的简单反转。

两种模式应分别建立：

- 背景体系；
- Surface 体系；
- 文本体系；
- 边框体系；
- 品牌色适配；
- 交互状态；
- 强调色适配。

### 8.2 品牌识别保持

品牌色在不同模式下应保持可识别的品牌特征。

允许：

- 调整明度；
- 调整色度；
- 在必要时进行色相微调；
- 使用不同的品牌色变体；
- 为不同背景建立不同适配色。

但必须保留与原始品牌资产的可追溯关系。

### 8.3 跨模式关系约束

Light/Dark 模式之间应保持：

- 品牌角色一致；
- 语义角色一致；
- 关键层级意图一致；
- 必要的对比度要求；
- 交互状态含义一致。

不要求两种模式下所有颜色具有相同的数值差异。

### 8.4 跨模式验证

需要分别验证：

1. Light 模式内部关系；
2. Dark 模式内部关系；
3. 品牌色跨模式识别；
4. 语义色跨模式一致性；
5. 组件状态跨模式一致性；
6. 色域适配后的关系稳定性。

---

## 9. 品牌色与功能性色彩的关系

### 9.1 功能性色彩

功能性色彩用于表达系统状态和业务语义。

建议包括：

- Success；
- Warning；
- Danger；
- Info。

还可以根据产品需要扩展：

- Pending；
- Neutral Status；
- Selected；
- Processing。

### 9.2 品牌色不能覆盖功能色语义

品牌主色可以用于主要操作，但不能因此取代所有功能性色彩。

例如：

- Danger 不应仅因为品牌主色偏红就自动与品牌色合并；
- Success 不应为了品牌协调而失去必要区分；
- Warning 不应因品牌辅助色而难以识别。

### 9.3 功能色协调

功能色与品牌色之间应同时满足：

- 语义明确；
- 视觉可区分；
- 与中性色协调；
- 适用对比度；
- 不破坏品牌整体风格。

功能色不必完全服从品牌色相体系。

### 9.4 功能色与中性色

功能色通常需要通过中性色承载其背景、文字和边界关系。

例如：

```text
Success
  ├── Success Foreground
  ├── Success Background
  ├── Success Border
  └── Success Icon
```

同一功能色角色可以派生不同的使用变体，但不能把所有变体当作相同的颜色。

---

## 10. 多品牌与品牌扩展

### 10.1 Multi-brand System

多品牌系统允许多个品牌共享基础中性色和部分功能性色，同时保持各自的品牌识别。

建议分层：

```text
Shared Design Foundation
       |
       +-- Shared Neutral System
       |
       +-- Shared Functional Colors
       |
       +-- Brand A Colors
       |
       +-- Brand B Colors
       |
       +-- Brand C Colors
```

### 10.2 品牌隔离

每个品牌必须能够独立管理：

- 品牌核心色；
- 品牌扩展色；
- 品牌色阶；
- 品牌保护规则；
- 语义映射；
- 主题适配。

不能因为两个品牌共用基础组件，就强制它们使用同一品牌色体系。

### 10.3 共享中性色

共享中性色可以作为基础设施，但应允许品牌特定的中性偏移。

需要检查：

- 不同品牌的品牌色是否与共享中性色冲突；
- 中性色是否过度偏向某个品牌；
- 是否影响不同品牌的独立识别；
- 是否造成 Light/Dark 模式不一致。

### 10.4 品牌扩展策略

品牌扩展可能发生在：

- 新产品；
- 新业务线；
- 新市场；
- 新主题模式；
- 新设备；
- 新输出色域。

扩展时应优先维护品牌核心关系，而不是简单复制全部颜色数值。

---

## 11. 品牌色分析与推导流程

### 11.1 标准流程

```text
Brand Color Input
       ↓
Validate Original Assets
       ↓
Build Brand Color Profile
       ↓
Analyze Brand Attributes
       ↓
Analyze Tonal Structure
       ↓
Analyze Brand Relationships
       ↓
Define Neutral Direction
       ↓
Generate Neutral Candidates
       ↓
Generate Brand Variants
       ↓
Build Semantic Mapping
       ↓
Validate Light/Dark
       ↓
Validate Accessibility
       ↓
Produce Brand Color System
```

### 11.2 品牌输入

支持：

- 单个品牌颜色；
- 多个品牌核心色；
- 已有品牌色阶；
- 品牌规范文件；
- 用户提供的颜色约束。

### 11.3 品牌分析

需要输出：

- 品牌色属性；
- 色调结构；
- 色彩关系；
- 品牌色之间的协调程度；
- 品牌色与中性色的适配方向；
- 色域风险；
- 不可修改的品牌资产。

### 11.4 中性色推导

中性色候选生成应综合考虑：

- 品牌色相倾向；
- 品牌色度；
- 目标明度结构；
- 背景和 Surface 使用；
- 文字对比度；
- Light/Dark 模式；
- 实际视觉比例。

不得仅根据品牌主色的色相推导整套中性色。

### 11.5 最终输出

应输出：

- Brand Color Profile；
- Brand Color Assets；
- Brand Color Scales；
- Neutral Palette；
- Functional Color Relationships；
- Semantic Mapping；
- Light/Dark Adaptation；
- Validation Report。

---

## 12. 核心数据模型

### 12.1 BrandColorProfile

```typescript
interface BrandColorProfile {
  id: string;

  name: string;

  coreColors: BrandColorAsset[];

  extendedColors: BrandColorAsset[];

  protectionRules: BrandColorProtectionRule[];

  relationshipProfile: BrandRelationshipProfile;

  metadata?: Record<string, unknown>;
}
```

### 12.2 BrandRelationshipProfile

```typescript
interface BrandRelationshipProfile {
  brandColorRelations: RelationshipReference[];

  neutralRelations: RelationshipReference[];

  accentRelations: RelationshipReference[];

  functionalRelations: RelationshipReference[];

  designIntent: string[];
}
```

### 12.3 NeutralColorToken

```typescript
interface NeutralColorToken {
  id: string;

  name: string;

  color: ColorReference;

  family: NeutralFamily;

  intendedRoles: string[];

  tonalPosition?: number;

  sourceBrandColorId?: string;

  provenance: Provenance;
}
```

### 12.4 BrandColorProtectionRule

```typescript
interface BrandColorProtectionRule {
  colorId: string;

  protection: BrandColorProtection;

  allowedOperations: string[];

  forbiddenOperations: string[];

  rationale: string;
}
```

### 12.5 BrandColorSystem

```typescript
interface BrandColorSystem {
  id: string;

  version: string;

  brandProfile: BrandColorProfile;

  brandScales: BrandColorScale[];

  neutralPalette: NeutralPalette;

  functionalPalette?: FunctionalPalette;

  semanticMappings: SemanticColorMapping[];

  themeAdaptations: BrandThemeAdaptation[];

  validationResults: ValidationReference[];
}
```

---

## 13. API 设计

以下为目标 API 设计。

### 13.1 BrandColorAnalyzer

```typescript
interface BrandColorAnalyzer {
  analyze(
    request: BrandColorAnalysisRequest
  ): BrandColorAnalysisResult;
}
```

负责品牌核心色属性、色调结构和关系分析。

### 13.2 BrandColorScaleGenerator

```typescript
interface BrandColorScaleGenerator {
  generate(
    request: BrandColorScaleRequest
  ): BrandColorScaleResult;
}
```

负责生成品牌色阶候选。

### 13.3 NeutralPaletteGenerator

```typescript
interface NeutralPaletteGenerator {
  generate(
    request: NeutralPaletteRequest
  ): NeutralPaletteResult;
}
```

负责根据品牌和设计上下文生成中性色候选。

### 13.4 BrandColorSystemBuilder

```typescript
interface BrandColorSystemBuilder {
  build(
    request: BrandColorSystemRequest
  ): BrandColorSystemResult;
}
```

负责组合品牌色阶、中性色、功能色和语义映射。

### 13.5 BrandColorValidator

```typescript
interface BrandColorValidator {
  validate(
    system: BrandColorSystem,
    context: BrandValidationContext
  ): BrandColorValidationResult;
}
```

负责品牌资产保护、关系一致性、主题适配和质量验证。

---

## 14. 质量验证

### 14.1 品牌识别验证

检查：

- 品牌核心色是否被保留；
- 派生色是否能够追溯；
- 关键使用场景是否具有识别性；
- 品牌色是否被过度弱化；
- 品牌色是否与其他颜色产生不必要的冲突。

### 14.2 中性色验证

检查：

- 中性色层级是否清晰；
- 中性色是否过度偏色；
- 中性色与品牌色是否协调；
- 背景和 Surface 是否有合理关系；
- 文本和边框是否具有足够区分。

### 14.3 色阶验证

检查：

- 明度分布；
- 色度分布；
- 色相漂移；
- 相邻颜色差异；
- 色域状态；
- 实际使用适配性。

### 14.4 主题模式验证

检查：

- Light/Dark 品牌识别；
- 背景与 Surface 关系；
- 文本对比；
- 交互状态；
- 品牌色和功能色关系；
- 输出色域映射后的关系变化。

### 14.5 功能色验证

检查：

- 语义区分；
- 状态可识别性；
- 对比度；
- 非颜色辅助提示；
- 与品牌视觉体系的整体协调。

---

## 15. 典型反模式

### 15.1 所有颜色都由品牌主色推导

错误：将品牌主色作为所有颜色的唯一来源。

问题：功能色可能失去语义独立性，中性色可能产生过度偏色。

### 15.2 中性色全部使用纯灰

错误：所有中性色都采用零色度灰色。

问题：忽略品牌环境、冷暖倾向和实际视觉关系。

### 15.3 中性色全部染成品牌色

错误：将整个中性色体系都调整为品牌色的低饱和版本。

问题：界面可能产生明显色偏，影响长时间阅读和层级稳定性。

### 15.4 通过固定 RGB 比例生成色阶

错误：直接对 RGB 通道进行固定百分比增减。

问题：不具备可靠的感知均匀性，也没有明确的色域处理机制。

### 15.5 将品牌色等同于 Primary Token

错误：品牌主色自动绑定所有 Primary 语义令牌。

问题：品牌识别和组件功能之间失去独立性。

### 15.6 Light/Dark 简单反转

错误：Dark 模式直接反转 Light 模式的明暗数值。

问题：忽略实际显示、色度、品牌识别和层级结构。

### 15.7 为协调牺牲功能色

错误：为了品牌协调，让 Success、Warning 和 Danger 全部接近品牌色。

问题：功能语义和视觉区分受到损害。

---

## 16. 与其他规范的关系

| 规范 | 关系 |
|---|---|
| CUS-01-02 | 提供颜色空间转换基础 |
| CUS-01-03 | 提供颜色属性分析 |
| CUS-01-04 | 提供目标色域适配 |
| CUS-01-05 | 提供色差与对比度评价 |
| CUS-02-01 | 提供色调结构模型 |
| CUS-02-02 | 提供明度跨度分析 |
| CUS-02-03 | 提供明度分布分析 |
| CUS-02-04 | 提供面积比例分析 |
| CUS-02-05 | 提供 UI 语义层级和色调映射 |
| CUS-03-01 | 提供颜色关系模型 |
| CUS-03-02 | 提供协调与区分策略 |
| CUS-03-04 | 使用品牌色关系建立风格画像 |
| CUS-04 | 提供品牌色分析和生成能力 |
| CUS-05 | 将品牌色体系映射为 Theme 和 Tokens |
| CUS-06 | 验证品牌色体系的质量 |

---

## 17. 工程模块映射

以下为目标架构设计，不代表当前仓库已有完整实现。

| 模块 | 目标职责 |
|---|---|
| `core` | 品牌色体系基础领域类型 |
| `color` | 颜色属性与颜色引用 |
| `color-engine` | 品牌色属性、派生色和色域计算 |
| `palette` | 品牌色阶与中性色集合 |
| `palette-engine` | 品牌色阶和中性色推导 |
| `semantic` | 品牌角色与语义角色映射模型 |
| `semantic-engine` | 品牌语义关系分析 |
| `theme` | 品牌主题定义 |
| `theme-engine` | Light/Dark 主题适配 |
| `validation` | 品牌资产和颜色关系验证 |
| `export` | 品牌色系统导出 |
| `studio` | 品牌色和中性色分析工作台 |

### 17.1 模块边界

1. 品牌资产定义不应依赖 Theme 实现。
2. Neutral Palette 不应直接依赖具体 UI 组件。
3. 品牌色阶生成不应直接承担语义映射。
4. 语义映射不应修改品牌原始资产。
5. Theme 只消费已经定义和验证的颜色体系。
6. Export 不应重新计算或修改颜色关系。

---

## 18. 测试规范

### 18.1 品牌色测试

覆盖：

- 单品牌色；
- 多核心色；
- 受保护品牌色；
- 可适配品牌色；
- 色域边界品牌色；
- 高色度品牌色；
- 低色度品牌色。

### 18.2 中性色测试

覆盖：

- 纯灰中性色；
- 暖灰；
- 冷灰；
- 品牌倾向中性色；
- 多级明度结构；
- Light/Dark 中性色体系。

### 18.3 品牌关系测试

覆盖：

- 品牌色与中性色；
- 品牌色与强调色；
- 品牌色与功能色；
- 品牌色与背景；
- 品牌色与 Surface；
- 品牌色与文本。

### 18.4 回归测试

覆盖：

- 品牌色修改后的派生关系更新；
- 中性色变化后的主题验证；
- Light/Dark 切换后的品牌识别；
- 多品牌共享中性色；
- 输出色域变化后的关系退化；
- 品牌资产保护规则。

---

## 19. 分阶段实施计划

### Phase 1：品牌领域模型

- 建立 BrandColorProfile；
- 建立 BrandColorAsset；
- 建立 BrandColorProtection；
- 建立 NeutralPalette；
- 建立品牌关系模型。

### Phase 2：品牌色与中性色推导

- 实现品牌色阶候选生成；
- 实现中性色候选生成；
- 建立色阶关系分析；
- 建立品牌色与中性色协调分析；
- 支持品牌色来源追溯。

### Phase 3：主题与语义映射

- 建立品牌色与 UI 语义角色映射；
- 支持功能色体系；
- 支持 Light/Dark 适配；
- 支持多品牌共享基础体系。

### Phase 4：验证和 Studio 集成

- 建立品牌资产保护验证；
- 建立中性色质量验证；
- 建立品牌关系分析报告；
- 支持多品牌对比；
- 支持主题预览和回归验证。

---

## 20. 验收标准

目标实现必须满足：

1. 能够表示单品牌色和多品牌核心色。
2. 能够明确区分品牌色与 UI 语义色。
3. 能够建立品牌色保护机制。
4. 能够生成具有来源追溯的品牌色阶。
5. 能够建立暖灰、冷灰和品牌倾向中性色体系。
6. 能够分析品牌色与中性色之间的关系。
7. 能够分析品牌色与功能色之间的关系。
8. 能够分别构建 Light/Dark 模式颜色体系。
9. 能够验证品牌识别在主题切换中的稳定性。
10. 能够验证色阶的明度、色度、色相和色域状态。
11. 能够验证文本、Surface 和边框之间的适用对比度。
12. 能够支持多个品牌共享基础中性色体系。
13. 不会强制所有颜色由品牌主色派生。
14. 不会因为品牌协调牺牲功能语义和可访问性。
15. 不会自动修改受到保护的原始品牌资产。

---

## 21. 冻结性设计结论

1. 品牌色体系不是单一主色，而是具有职责和关系的颜色资产集合。
2. 品牌识别与 UI 语义角色必须独立建模。
3. 品牌核心色必须支持保护级别。
4. 派生颜色必须保留原始品牌色来源。
5. 中性色不等于纯灰色。
6. 中性色体系必须具有明确的色调层级和使用职责。
7. 品牌色与中性色必须从关系角度联合分析。
8. 品牌色阶不能只通过固定 RGB 通道比例生成。
9. 品牌色和功能性色彩必须保持语义独立。
10. Light/Dark 模式必须保持设计意图，而不是简单反转。
11. 多品牌系统必须支持品牌隔离和共享基础体系。
12. 品牌色生成、语义映射、Theme 构建和质量验证必须保持职责分离。
13. 本规范中的模型、接口和模块映射均为目标设计，不代表已有实现。

---

**文档结束**

下一篇：CUS-03-04《设计风格与风格画像规范》。

该文档将完成 CUS-03 系列，建立从颜色属性、色调结构、颜色关系到整体设计风格画像的统一表达模型。