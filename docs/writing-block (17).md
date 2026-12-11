# CUS-03-04 设计风格与风格画像规范

| 文档属性 | 内容 |
|---|---|
| 规范编号 | CUS-03-04 |
| 文档名称 | 设计风格与风格画像规范 |
| 所属系列 | CUS-03 色彩关系与设计风格 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 规范级别 | 核心领域模型规范 |
| 上游规范 | CUS-00、CUS-01、CUS-02、CUS-03-01、CUS-03-02、CUS-03-03 |
| 下游规范 | CUS-04、CUS-05、CUS-06、CUS-07 |

---

## 1. 目的与范围

### 1.1 目的

建立 CUS 的设计风格领域模型，使系统能够从颜色、色调、色彩关系和视觉上下文中识别、描述、比较和分析设计风格。

本规范重点解决：

1. 什么是色彩设计风格？
2. 风格与颜色属性、色调结构、颜色关系有什么区别？
3. 如何将复杂的视觉感受转化为结构化风格画像？
4. 如何避免使用简单标签代替真正的风格分析？
5. 如何比较两个设计对象的风格相似性？
6. 如何识别风格一致性和风格冲突？
7. 如何将风格分析结果应用于色彩设计和主题生成？
8. 如何保证风格表达具有可解释性和可追溯性？

### 1.2 核心原则

**风格不是某个颜色的属性，也不是一组固定色值的集合，而是颜色、色调结构、色彩关系和设计上下文共同形成的整体视觉特征。**

风格分析应当从视觉结构出发，而不是从预设标签出发。

系统必须先分析，再归纳风格；不能先选择一个风格标签，再强行调整所有颜色使其符合标签。

### 1.3 适用范围

本规范适用于：

- UI 色彩风格分析；
- 品牌色彩风格识别；
- Theme 风格画像；
- 设计方案风格比较；
- 风格一致性检查；
- 风格迁移辅助；
- 颜色优化目标定义；
- 主题候选生成；
- 设计质量分析报告。

本规范只定义色彩相关的设计风格，不试图完整描述排版、布局、图形、动效、材质等全部视觉设计维度。

---

## 2. 核心领域概念

### 2.1 Design Style

Design Style（设计风格）是设计对象在特定上下文中表现出来的、相对稳定且具有辨识度的视觉组织特征。

在 CUS 中，风格分析重点关注：

- 颜色属性分布；
- 色调结构；
- 色彩关系；
- 颜色使用比例；
- 视觉层级；
- 品牌识别；
- 设计场景；
- 视觉表达意图。

风格具有上下文依赖性。

同一组颜色在不同布局、面积比例和使用场景下，可能形成不同的整体视觉感受。

### 2.2 Style Profile

Style Profile（风格画像）是对设计对象风格特征的结构化描述。

它不是简单的标签集合，而是由多个分析维度、特征值、关系结构、判断结果和证据构成的领域对象。

### 2.3 Style Attribute

Style Attribute（风格属性）用于描述风格画像中的具体特征。

例如：

- 明度倾向；
- 色度倾向；
- 色相倾向；
- 色调跨度；
- 色调集中程度；
- 色彩关系复杂度；
- 中性色占比；
- 强调色突出程度；
- 冷暖倾向；
- 色彩层级清晰度。

属性必须具有明确的定义和计算或判断依据。

### 2.4 Style Dimension

Style Dimension（风格维度）是组织风格属性的上层分类。

建议分为：

| 风格维度 | 关注内容 |
|---|---|
| Tonal Character | 色调特征 |
| Chromatic Character | 色彩属性特征 |
| Color Relationship Character | 色彩关系特征 |
| Visual Hierarchy | 视觉层级特征 |
| Color Composition | 色彩构成特征 |
| Brand Character | 品牌识别特征 |
| Contextual Character | 场景适配特征 |

### 2.5 Style Label

Style Label（风格标签）是对部分风格特征进行便捷描述的表达。

例如：

- Minimal；
- Warm；
- Cool；
- Muted；
- Vivid；
- Soft；
- High Contrast；
- Low Contrast；
- Neutral Dominant；
- Colorful。

这些标签不能替代完整风格画像。

同一个标签可能对应多种不同的颜色结构。

---

## 3. 风格与其他领域对象的边界

### 3.1 风格与颜色属性

颜色属性描述单个颜色的感知特征。

风格画像描述多个颜色及其使用方式形成的整体特征。

例如：

某个颜色具有高色度，不代表整个设计具有高色度风格。

必须考虑其他颜色、使用比例和视觉结构。

### 3.2 风格与色调结构

色调结构描述视觉对象内部的明度组织方式。

风格画像可以引用色调结构分析结果，但不能替代色调结构模型。

例如：

- 色调范围较宽；
- 中间调集中；
- 暗部占比较大；
- 高明度区域较少。

这些是可分析的色调特征，不应直接被等同于某个风格标签。

### 3.3 风格与色彩关系

色彩关系描述两个或多个颜色之间的关系。

风格画像描述这些关系在整体设计中呈现出来的组织特征。

例如：

- 色相关系复杂度较低；
- 品牌色与中性色关系稳定；
- 强调色与基础色形成明确区分；
- 多个语义颜色之间存在局部冲突。

### 3.4 风格与品牌

品牌是具有身份、识别和资产约束的设计主体。

风格是品牌在特定设计上下文中的视觉表现。

品牌可以拥有多个设计风格应用，例如：

- 品牌宣传页面；
- 企业管理系统；
- 移动应用；
- 数据可视化产品。

不能把品牌色体系与品牌的全部视觉风格等同。

### 3.5 风格与主题

Theme 是可以被系统应用和渲染的设计配置。

Style Profile 是描述设计风格特征的分析对象。

两者关系：

```text
Style Profile
      |
      v
Design Intent
      |
      v
Theme Design Constraints
      |
      v
Theme Generation
      |
      v
Theme Validation
```

风格画像可以指导 Theme 生成，但不应直接成为 Theme Token 集合。

---

## 4. 风格分析的基本维度

### 4.1 色调特征

Tonal Character。

分析内容：

- 整体明度倾向；
- 明度跨度；
- 有效明度范围；
- 主要明度区域；
- 暗部和亮部占比；
- 明度集中程度；
- 色调层次数量；
- 色调空间分布。

建议输出描述性特征：

```typescript
interface TonalCharacter {
  lightnessTendency: CharacteristicValue;

  tonalRange: CharacteristicValue;

  tonalDistribution: CharacteristicValue;

  tonalProportion: CharacteristicValue;

  tonalHierarchy: CharacteristicValue;
}
```

不得仅凭平均明度推断风格。

### 4.2 色彩属性特征

Chromatic Character。

分析内容：

- 色相总体倾向；
- 色相分布；
- 色度水平；
- 色度变化；
- 冷暖倾向；
- 中性色特征；
- 色彩丰富程度。

需要区分：

- 单个颜色属性；
- 多颜色集合的统计属性；
- 实际视觉对象的感知属性。

这三者不能混为一谈。

### 4.3 色彩关系特征

Color Relationship Character。

分析内容：

- 色相关系结构；
- 明度关系结构；
- 色度关系结构；
- 对比关系；
- 协调关系；
- 区分关系；
- 关系密度；
- 关系冲突。

关系密度应明确参与颜色数量、关系类型和关系权重。

不能直接使用颜色数量作为关系复杂度。

### 4.4 色彩构成特征

Color Composition。

分析内容：

- 主色占比；
- 中性色占比；
- 辅助色占比；
- 强调色占比；
- 功能色占比；
- 颜色区域分布；
- 视觉焦点；
- 颜色面积层次。

需要结合 CUS-02-04 的面积比例分析。

### 4.5 视觉层级特征

Visual Hierarchy。

分析内容：

- 背景与内容层级；
- 主次信息关系；
- 强调区域；
- 文本层级；
- 组件层级；
- 状态层级；
- 视觉干扰程度。

视觉层级不能仅由颜色决定，还应考虑：

- 位置；
- 尺寸；
- 字体；
- 形状；
- 空间；
- 动效；
- 其他视觉因素。

当这些因素无法获取时，应明确风格画像的分析范围。

### 4.6 品牌特征

Brand Character。

分析内容：

- 品牌核心色识别；
- 品牌色使用比例；
- 品牌色与中性色关系；
- 品牌色在不同主题中的稳定性；
- 品牌色与功能色的协调程度。

品牌特征属于可选分析维度。

非品牌设计对象不应被强制要求具有品牌画像。

### 4.7 场景特征

Contextual Character。

分析内容：

- 产品类型；
- 使用场景；
- 用户任务；
- 信息密度；
- 交互复杂度；
- 目标设备；
- 主题模式；
- 输出色域。

风格判断必须与场景绑定。

脱离上下文的风格评价只能作为有限参考。

---

## 5. 风格属性描述模型

### 5.1 CharacteristicValue

所有风格属性应支持结构化描述。

```typescript
interface CharacteristicValue<T = unknown> {
  value: T;

  normalizedValue?: number;

  descriptor?: string;

  confidence: number;

  evidence: EvidenceReference[];

  limitations?: string[];
}
```

### 5.2 属性来源

属性可以来自：

- 数学计算；
- 统计分析；
- 关系图分析；
- 规则推导；
- 人工标注；
- 用户输入；
- 模型辅助判断。

必须标注来源类型。

### 5.3 属性类型

建议支持：

```typescript
type StyleAttributeType =
  | "continuous"
  | "categorical"
  | "ordinal"
  | "relational"
  | "composite"
  | "contextual";
```

说明：

| 类型 | 示例 |
|---|---|
| continuous | 平均明度、色度分布 |
| categorical | 暖色倾向、冷色倾向 |
| ordinal | 低、中、高 |
| relational | 品牌色与中性色关系 |
| composite | 整体色彩复杂度 |
| contextual | 阅读场景适配程度 |

### 5.4 描述与数值分离

风格属性应同时支持数值和描述。

例如：

```json
{
  "value": 0.72,
  "normalizedValue": 0.72,
  "descriptor": "High Chroma Concentration",
  "confidence": 0.91
}
```

以上数值仅为结构示例，不构成真实分析结果或通用阈值。

不得将描述标签直接用于数值计算。

---

## 6. 风格分类与标签体系

### 6.1 标签体系原则

风格标签必须：

1. 有明确的定义；
2. 有可解释的依据；
3. 支持多个标签同时存在；
4. 支持置信度；
5. 支持场景限制；
6. 允许未知和不确定；
7. 不得代替原始分析数据。

### 6.2 色调标签

建议支持：

- Light Dominant；
- Dark Dominant；
- Midtone Dominant；
- Wide Tonal Range；
- Narrow Tonal Range；
- Compressed Tonal Range；
- High Tonal Separation；
- Low Tonal Separation。

### 6.3 色彩标签

建议支持：

- Neutral Dominant；
- Warm Tendency；
- Cool Tendency；
- High Chroma；
- Low Chroma；
- Muted；
- Vivid；
- Monochromatic；
- Multi-hue。

### 6.4 关系标签

建议支持：

- Analogous Relationship；
- Complementary Relationship；
- High Color Separation；
- Low Color Separation；
- Strong Brand Alignment；
- Accent Dominant；
- Relationship Conflict。

这些标签描述结构特征，不直接代表设计质量。

### 6.5 构成标签

建议支持：

- Minimal Color Composition；
- Neutral Base；
- Accent Focused；
- Multi-color Composition；
- Balanced Distribution；
- Uneven Color Distribution。

### 6.6 风格组合

多个标签可以共同构成风格描述。

例如：

```text
Neutral Dominant
+ Warm Tendency
+ Narrow Tonal Range
+ Accent Focused
+ Clear Visual Hierarchy
```

但不能仅凭这些标签直接推断设计必然具有某种审美风格。

### 6.7 标签注册机制

```typescript
interface StyleLabelDefinition {
  id: string;

  name: string;

  dimension: string;

  description: string;

  detectionRule?: string;

  applicableContexts: string[];

  version: string;
}
```

系统应支持自定义标签，但必须避免同名不同义和版本冲突。

---

## 7. Style Profile 领域模型

### 7.1 核心模型

```typescript
interface StyleProfile {
  id: string;

  version: string;

  subject: StyleAnalysisSubject;

  context: StyleContext;

  dimensions: StyleDimensionProfile[];

  attributes: StyleAttribute[];

  labels: StyleLabel[];

  relationships: StyleRelationshipSummary;

  findings: StyleFinding[];

  confidence: number;

  limitations: string[];

  provenance: Provenance;
}
```

### 7.2 StyleAnalysisSubject

```typescript
interface StyleAnalysisSubject {
  id: string;

  type:
    | "image"
    | "design"
    | "palette"
    | "theme"
    | "brand"
    | "component"
    | "page"
    | "custom";

  reference?: string;

  scope: AnalysisScope;
}
```

### 7.3 StyleContext

```typescript
interface StyleContext {
  designScenario?: string;

  themeMode?: "light" | "dark" | "custom";

  colorSpace: string;

  targetGamut?: string;

  viewingConditions?: ViewingConditions;

  semanticContext?: string[];

  metadata?: Record<string, unknown>;
}
```

### 7.4 StyleDimensionProfile

```typescript
interface StyleDimensionProfile {
  id: string;

  name: string;

  attributes: StyleAttribute[];

  summary: string;

  confidence: number;
}
```

### 7.5 StyleFinding

```typescript
interface StyleFinding {
  id: string;

  severity: "info" | "warning" | "critical";

  dimension: string;

  description: string;

  evidence: EvidenceReference[];

  recommendation?: string;
}
```

---

## 8. 风格画像生成流程

### 8.1 标准分析流程

```text
Input Design Object
        |
        v
Define Analysis Scope
        |
        v
Extract Color Information
        |
        v
Analyze Color Attributes
        |
        v
Analyze Tonal Structure
        |
        v
Analyze Color Relationships
        |
        v
Analyze Color Composition
        |
        v
Analyze Visual Hierarchy
        |
        v
Analyze Context
        |
        v
Build Style Attributes
        |
        v
Infer Style Labels
        |
        v
Build Style Profile
        |
        v
Generate Evidence Report
```

### 8.2 分析范围

必须先确定：

- 分析对象；
- 颜色采样范围；
- 视觉区域划分；
- 主题模式；
- 色彩空间；
- 是否考虑透明度合成；
- 是否具有语义信息；
- 是否具有空间信息。

如果缺少空间或语义信息，不得假装已经完成相应维度分析。

### 8.3 特征提取

从上游规范获取：

| 来源 | 提取内容 |
|---|---|
| CUS-01 | 颜色属性、色差、色域和对比度 |
| CUS-02 | 色调跨度、分布和面积比例 |
| CUS-03-01 | 颜色关系结构 |
| CUS-03-02 | 协调与区分策略 |
| CUS-03-03 | 品牌色与中性色关系 |

### 8.4 标签推导

标签推导应满足：

- 规则可追溯；
- 阈值可配置；
- 上下文明确；
- 置信度可计算或声明；
- 允许多个标签共存；
- 不确定时允许不输出标签。

### 8.5 人工修正

允许设计师：

- 修改标签；
- 补充设计意图；
- 标记特殊颜色；
- 排除不相关区域；
- 修正语义角色；
- 记录人工判断依据。

人工修正不得覆盖原始机器分析结果。

必须保留原始结果、修正结果和操作来源。

---

## 9. 风格相似度与比较

### 9.1 Style Comparison

风格比较用于判断两个设计对象在指定维度上是否具有相似特征。

比较对象可以是：

- 两个调色板；
- 两个 Theme；
- 两个页面；
- 两个品牌；
- 同一设计的不同版本；
- Light 与 Dark 模式。

### 9.2 比较前提

比较之前必须检查：

- 分析范围是否兼容；
- 色彩空间是否可比较；
- 主题模式是否一致；
- 采样策略是否一致；
- 颜色比例模型是否一致；
- 语义角色是否可对齐；
- 设计场景是否具有可比性。

不满足条件时应降低比较置信度或拒绝直接比较。

### 9.3 维度比较

建议分别比较：

\[
D_{style} =
\{
D_{tonal},
D_{chromatic},
D_{relationship},
D_{composition},
D_{hierarchy},
D_{brand}
\}
\]

其中每个维度都应使用适当的比较方法。

不能简单把不同单位的特征直接相加。

### 9.4 维度相似度

可定义：

\[
S_i = f_i(A_i,B_i,C)
\]

其中：

- \(A_i\)：对象 A 的维度特征；
- \(B_i\)：对象 B 的维度特征；
- \(C\)：比较上下文；
- \(f_i\)：该维度对应的比较函数。

每个维度应独立报告结果。

### 9.5 整体相似度

如果需要输出整体相似度，必须：

- 明确纳入的维度；
- 明确权重；
- 明确缺失数据处理；
- 明确归一化方法；
- 明确上下文限制；
- 保留维度级结果。

整体相似度不能代替具体的风格差异报告。

### 9.6 风格差异报告

至少输出：

- 相似维度；
- 差异维度；
- 主要结构变化；
- 关键颜色变化；
- 色调结构变化；
- 关系变化；
- 语义变化；
- 比较限制。

---

## 10. 风格一致性分析

### 10.1 Style Consistency

风格一致性描述同一设计体系内不同对象是否遵循共同的视觉表达原则。

例如：

- 多个页面是否保持相同的色调倾向；
- 不同组件是否具有一致的颜色层级；
- 不同品牌页面是否保持品牌识别；
- Light/Dark 模式是否保持设计意图；
- 不同状态是否保持相同的语义规则。

### 10.2 局部一致性

关注：

- 单个组件内部；
- 相邻组件之间；
- 单个页面内部；
- 同一语义角色的颜色表现。

### 10.3 全局一致性

关注：

- 多页面；
- 多组件；
- 整个产品 Theme；
- 品牌色彩系统；
- 多主题模式；
- 多产品共享设计基础。

### 10.4 一致性冲突

可能出现：

- 局部协调但全局冲突；
- 品牌色一致但功能语义不一致；
- Light 模式一致但 Dark 模式不一致；
- 色调层级一致但强调色分布失衡；
- 相同语义角色在不同页面使用不同颜色。

### 10.5 一致性不是完全相同

一致性不意味着所有页面、组件和状态都使用完全相同的颜色。

系统必须允许基于语义和场景的合理差异。

---

## 11. 风格迁移与设计意图

### 11.1 Style Transfer

在 CUS 中，风格迁移指将目标设计对象的部分风格特征作为参考，指导另一个设计对象的颜色关系调整。

它不等同于简单复制参考对象的颜色。

### 11.2 迁移目标

可以迁移：

- 色调倾向；
- 色度倾向；
- 色相结构；
- 中性色倾向；
- 强调色策略；
- 颜色比例；
- 视觉层级特征。

### 11.3 不应自动迁移的内容

默认不得自动迁移：

- 品牌核心资产；
- 强制语义颜色；
- 无障碍要求；
- 特定业务状态；
- 用户保护颜色；
- 目标对象的固有约束。

### 11.4 迁移过程

```text
Source Style Profile
        |
        v
Select Transfer Dimensions
        |
        v
Define Target Design Intent
        |
        v
Identify Protected Constraints
        |
        v
Build Transfer Requirements
        |
        v
Generate Candidate Changes
        |
        v
Evaluate Target Compatibility
        |
        v
Validate
        |
        v
Produce Transfer Report
```

### 11.5 迁移强度

建议支持：

- Conservative：保守迁移；
- Balanced：平衡迁移；
- Strong：强迁移；
- Custom：自定义迁移。

这些级别用于表达迁移意图，不能直接等同于某个固定的颜色变化百分比。

---

## 12. 风格画像与智能引擎

### 12.1 智能引擎职责

CUS-04 可以消费 Style Profile，用于：

- 理解设计目标；
- 识别当前风格偏差；
- 生成风格约束；
- 推导候选颜色；
- 优化色彩关系；
- 验证风格保持程度。

### 12.2 分析与生成分离

必须保持：

```text
Style Analysis
      |
      v
Style Diagnosis
      |
      v
Design Intent
      |
      v
Strategy Planning
      |
      v
Color Generation
      |
      v
Validation
```

风格分析不能直接修改颜色。

风格诊断不能自动等同于生成任务。

生成任务必须具有明确的用户意图和调整权限。

### 12.3 风格约束

```typescript
interface StyleConstraint {
  id: string;

  dimension: string;

  target: unknown;

  tolerance?: number;

  priority: "hard" | "soft";

  rationale: string;

  sourceProfileId?: string;
}
```

### 12.4 风格保持验证

生成新方案后，应验证：

- 哪些风格属性得到保持；
- 哪些风格属性发生变化；
- 变化是否符合设计意图；
- 是否破坏品牌识别；
- 是否影响功能性和可访问性。

不能要求所有风格属性在优化后都完全不变。

---

## 13. 可解释性与可信度

### 13.1 Evidence-based Style Analysis

每个重要风格判断必须具有证据。

证据可以来自：

- 色彩统计；
- 色调结构；
- 颜色关系；
- 面积比例；
- 语义角色；
- 设计上下文；
- 人工确认。

### 13.2 Confidence

风格画像的置信度应考虑：

- 数据完整性；
- 采样覆盖；
- 分析模型适用性；
- 颜色提取准确性；
- 上下文完整程度；
- 标签推导可靠性。

### 13.3 不确定性

当分析对象不完整时，应明确指出：

- 缺少空间关系；
- 缺少语义信息；
- 无法确定真实显示色；
- 采样范围有限；
- 主题模式未知；
- 输出设备未知。

不得把不完整分析包装成完整风格结论。

### 13.4 结果可追溯

每个风格画像必须保留：

- 分析时间；
- 算法版本；
- 输入数据版本；
- 采样策略；
- 颜色空间；
- 关系分析版本；
- 标签规则版本；
- 人工修正记录。

---

## 14. API 设计

以下为目标 API 设计。

### 14.1 StyleAnalyzer

```typescript
interface StyleAnalyzer {
  analyze(
    request: StyleAnalysisRequest
  ): StyleAnalysisResult;
}
```

负责从设计对象中提取风格特征。

### 14.2 StyleProfileBuilder

```typescript
interface StyleProfileBuilder {
  build(
    analysis: StyleAnalysisResult
  ): StyleProfile;
}
```

负责组织分析结果，生成标准风格画像。

### 14.3 StyleComparator

```typescript
interface StyleComparator {
  compare(
    request: StyleComparisonRequest
  ): StyleComparisonResult;
}
```

负责比较两个或多个风格画像。

### 14.4 StyleConsistencyAnalyzer

```typescript
interface StyleConsistencyAnalyzer {
  analyze(
    request: StyleConsistencyRequest
  ): StyleConsistencyResult;
}
```

负责分析同一设计体系内部的一致性。

### 14.5 StyleTransferPlanner

```typescript
interface StyleTransferPlanner {
  plan(
    request: StyleTransferRequest
  ): StyleTransferPlan;
}
```

负责根据源风格画像和目标设计约束构建迁移计划。

### 14.6 StyleConstraintBuilder

```typescript
interface StyleConstraintBuilder {
  build(
    profile: StyleProfile,
    intent: DesignIntent
  ): StyleConstraint[];
}
```

负责将风格画像转换为后续引擎可消费的设计约束。

---

## 15. 质量验证

### 15.1 分析完整性

检查：

- 是否明确分析范围；
- 是否覆盖可用颜色数据；
- 是否完成适用的色调分析；
- 是否完成颜色关系分析；
- 是否考虑面积比例；
- 是否识别缺失信息。

### 15.2 风格描述准确性

检查：

- 标签是否有证据；
- 数值与描述是否一致；
- 置信度是否合理；
- 是否存在互相矛盾的标签；
- 是否误将颜色属性作为整体风格。

### 15.3 比较可靠性

检查：

- 比较对象是否兼容；
- 比较维度是否对齐；
- 归一化是否合理；
- 缺失值是否正确处理；
- 整体相似度是否可以解释。

### 15.4 一致性可靠性

检查：

- 局部与全局范围是否明确；
- 语义角色是否可比较；
- 主题模式是否一致；
- 差异是否具有业务合理性；
- 是否错误惩罚合理的局部变化。

### 15.5 迁移质量

检查：

- 目标风格是否明确；
- 迁移范围是否明确；
- 品牌保护规则是否生效；
- 语义约束是否保留；
- 生成后风格偏差是否可解释；
- 是否通过独立质量验证。

---

## 16. 典型反模式

### 16.1 仅凭几个颜色判断整体风格

错误：只根据调色板中的几个颜色就给页面贴上完整风格标签。

问题：忽略颜色比例、空间结构、语义和实际视觉层级。

### 16.2 将风格等同于颜色属性

错误：高色度就是活泼，低色度就是高级。

问题：将复杂的设计判断简化为单一属性映射。

### 16.3 使用固定风格模板

错误：为每种风格预设唯一颜色组合。

问题：忽略场景差异、品牌约束和实际视觉结构。

### 16.4 将标签当作评价结果

错误：输出 Minimal、Modern、Elegant 等标签就认为分析完成。

问题：缺少可解释的分析依据。

### 16.5 使用单一相似度评价风格

错误：只输出一个 0—100 的风格相似度。

问题：无法说明具体相似和差异来源。

### 16.6 风格迁移覆盖品牌资产

错误：为了接近参考风格直接修改品牌核心色。

问题：违反品牌资产保护约束。

### 16.7 将风格一致性理解为统一颜色

错误：所有页面和组件必须使用完全相同的颜色。

问题：忽略不同语义角色和场景职责。

---

## 17. 与其他规范的关系

| 规范 | 关系 |
|---|---|
| CUS-01-01 | 提供色彩认知和分析方法论 |
| CUS-01-02 | 提供颜色空间和转换体系 |
| CUS-01-03 | 提供颜色感知属性 |
| CUS-01-04 | 提供色域分析 |
| CUS-01-05 | 提供色差和对比度评价 |
| CUS-02-01 | 提供色调结构领域模型 |
| CUS-02-02 | 提供色调跨度分析 |
| CUS-02-03 | 提供色调分布分析 |
| CUS-02-04 | 提供色调面积比例分析 |
| CUS-02-05 | 提供 UI 视觉层级分析 |
| CUS-03-01 | 提供颜色关系模型 |
| CUS-03-02 | 提供协调与区分策略 |
| CUS-03-03 | 提供品牌色与中性色关系 |
| CUS-04 | 消费风格画像并执行智能分析与生成 |
| CUS-05 | 将风格意图转化为 Theme 约束 |
| CUS-06 | 验证风格一致性和设计质量 |
| CUS-07 | 提供风格分析、比较和交互探索界面 |

---

## 18. 工程模块映射

以下为目标架构设计，不代表当前仓库已经实现对应完整能力。

| 模块 | 目标职责 |
|---|---|
| `core` | 风格画像基础领域类型 |
| `color-engine` | 颜色特征分析 |
| `palette-engine` | 调色板风格特征 |
| `theme-engine` | Theme 风格特征 |
| `semantic-engine` | 语义和风格关系分析 |
| `validation` | 风格一致性和约束验证 |
| `studio` | 风格分析、比较、迁移工作台 |
| `export` | 风格画像和分析报告导出 |

### 18.1 领域边界

1. Style Profile 不依赖具体 UI 实现。
2. Style Analyzer 不负责修改原始颜色。
3. Style Comparator 不负责执行颜色生成。
4. Style Transfer Planner 不负责直接写入 Theme。
5. Style Constraint 必须可以被 CUS-04 消费。
6. Style Profile 必须保留分析证据和来源信息。

---

## 19. 测试规范

### 19.1 风格分析测试

覆盖：

- 单色调设计；
- 多色调设计；
- 中性色主导；
- 高色度设计；
- 低色度设计；
- 高对比度设计；
- 低对比度设计；
- 强调色主导；
- 多品牌色设计。

### 19.2 风格画像测试

覆盖：

- 完整输入；
- 部分输入；
- 缺少语义信息；
- 缺少空间信息；
- 不确定的色相；
- 不完整采样；
- 不同主题模式。

### 19.3 风格比较测试

覆盖：

- 完全相同画像；
- 局部相似画像；
- 色调相似但色相关系不同；
- 颜色相似但面积比例不同；
- 同一品牌不同主题；
- 不同品牌相似视觉风格。

### 19.4 风格一致性测试

覆盖：

- 单页面组件；
- 多页面；
- 多主题；
- 多品牌；
- 多交互状态；
- 合理的局部差异；
- 不合理的全局冲突。

### 19.5 风格迁移测试

覆盖：

- 保守迁移；
- 平衡迁移；
- 强迁移；
- 品牌资产保护；
- 语义约束保护；
- 无障碍约束；
- 色域限制。

---

## 20. 分阶段实施计划

### Phase 1：风格画像基础模型

- 建立 Style Profile；
- 建立 Style Attribute；
- 建立 Style Dimension；
- 建立 Style Label；
- 建立 Evidence 和 Provenance。

### Phase 2：基础风格分析

- 对接 CUS-01；
- 对接 CUS-02；
- 对接 CUS-03-01；
- 对接 CUS-03-02；
- 对接 CUS-03-03；
- 建立规则化风格特征提取。

### Phase 3：比较和一致性分析

- 实现 Style Comparator；
- 实现维度级相似度；
- 实现局部与全局一致性；
- 实现风格差异报告。

### Phase 4：智能引擎集成

- 将 Style Profile 提供给 CUS-04；
- 建立 Style Constraint；
- 实现 Style Transfer Planner；
- 对接候选生成和优化；
- 对接质量验证。

### Phase 5：Studio 集成

- 建立风格画像展示；
- 建立风格维度分析；
- 建立多对象比较；
- 建立风格迁移探索；
- 建立可解释分析报告。

---

## 21. 验收标准

目标实现必须满足：

1. 能够建立结构化 Style Profile。
2. 能够区分颜色属性、色调结构、颜色关系和整体风格。
3. 能够从多个维度分析风格。
4. 能够为风格属性提供证据和置信度。
5. 能够支持多个风格标签同时存在。
6. 能够识别分析范围和信息完整性限制。
7. 能够比较两个或多个设计对象的风格。
8. 能够分别输出维度级相似度和差异。
9. 能够分析局部与全局风格一致性。
10. 能够识别合理差异和不合理冲突。
11. 能够将风格画像转换为设计约束。
12. 能够规划受约束的风格迁移。
13. 不会仅凭单个颜色属性推断整体风格。
14. 不会将固定色相方案当作完整风格模型。
15. 不会使用无证据的单一相似度替代风格分析。
16. 不会在风格迁移中静默修改受保护品牌资产。
17. 能够保留完整的分析来源和版本信息。

---

## 22. 冻结性设计结论

1. 设计风格是颜色、色调结构、色彩关系和设计上下文共同形成的整体视觉特征。
2. Style Profile 是结构化分析结果，不是简单标签集合。
3. 风格分析必须基于证据，不得从单一颜色属性直接推断整体风格。
4. 风格画像必须具有分析范围、上下文、置信度和来源信息。
5. 风格属性、风格维度和风格标签必须分层建模。
6. 风格标签必须支持多标签、不确定和自定义扩展。
7. 风格比较必须支持维度级结果，不能只依赖单一相似度。
8. 风格一致性必须区分局部和全局。
9. 风格一致性不意味着所有颜色和页面完全相同。
10. 风格迁移必须服从品牌、语义、功能和无障碍约束。
11. Style Profile 可以为 CUS-04 提供设计意图和生成约束，但不直接生成 Theme。
12. 风格分析、诊断、策略规划、颜色生成和质量验证必须保持职责分离。
13. 本规范定义的模型、接口和模块映射属于目标架构，不代表现有实现。

---

**文档结束**