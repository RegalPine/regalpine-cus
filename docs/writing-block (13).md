# CUS-02-05 UI 视觉层级与色调映射规范

- **规范编号**：CUS-02-05
- **规范名称**：UI 视觉层级与色调映射规范
- **英文名称**：UI Visual Hierarchy and Tonal Mapping Specification
- **所属系列**：CUS-02 Tonal Structure
- **版本**：1.0.0
- **状态**：Proposed
- **规范类型**：设计方法规范 / 领域映射规范
- **适用范围**：UI 页面、组件库、设计系统、主题系统、交互状态、视觉质量分析

---

## 1. 概述

### 1.1 编写目的

建立色调结构与 UI 视觉层级之间的映射关系，使 CUS 能够从色调分析进一步理解 UI 的视觉组织方式，并为主题设计、色彩优化和视觉质量评价提供依据。

本规范解决以下问题：

1. UI 的视觉层级如何通过明度关系建立？
2. 页面背景、表面、内容、文本和边界如何形成层次？
3. 如何使用 Tonal Range、Tonal Distribution 和 Tonal Proportion 分析 UI？
4. 如何判断视觉层级是否清晰？
5. 如何处理组件、页面、主题和交互状态之间的层级关系？
6. 如何在 Light、Dark 和其他主题模式之间保持视觉层级？
7. 如何避免固定明度规则导致设计僵化？
8. 如何将分析结果转化为可解释的主题调整建议？

### 1.2 核心定义

**UI 视觉层级（UI Visual Hierarchy）是通过视觉属性的组织与差异，使用户能够识别界面中不同元素的结构、重要性、关系和操作优先级的设计组织方式。**

**UI 色调映射（UI Tonal Mapping）是将 UI 的语义角色、视觉层级和设计意图映射到适当色调关系的过程。**

色调映射不是将 UI 角色简单映射到固定明度值，而是建立满足上下文约束的相对色调关系。

### 1.3 核心原则

1. Hierarchy Is Relational, Not Absolute.
2. Semantic Role Does Not Fix Lightness.
3. Tonal Structure Supports Visual Hierarchy.
4. Contrast Must Be Evaluated in Context.
5. Component Hierarchy Must Be Consistent with Page Hierarchy.
6. Theme Adaptation Must Preserve Design Intent.
7. Accessibility Constraints Are Not Optional Preferences.
8. Analysis Must Precede Tonal Adjustment.

---

## 2. UI 视觉层级的构成

### 2.1 视觉层级不是单一明度序列

UI 视觉层级由多个视觉因素共同构成。

主要因素包括：

| 维度 | 说明 |
|---|---|
| Lightness | 感知明度关系 |
| Color | 色相、色度及颜色差异 |
| Contrast | 前景与背景之间的对比关系 |
| Area | 视觉元素占据的空间 |
| Position | 元素在页面中的空间位置 |
| Scale | 元素尺寸和视觉比例 |
| Typography | 字体、字重、字号和排版 |
| Shape | 形状、边界和轮廓 |
| Density | 信息密度与空间组织 |
| Motion | 动态变化及交互反馈 |

色调结构是视觉层级的重要组成部分，但不能替代其他视觉因素。

### 2.2 Visual Hierarchy Level

为了描述 UI 元素在视觉组织中的关系，CUS 建立以下抽象层级：

| 层级 | 名称 | 说明 |
|---|---|---|
| H0 | Canvas Level | 页面或应用整体视觉基底 |
| H1 | Structural Level | 页面结构、主要区域和容器 |
| H2 | Content Level | 内容主体和主要信息区域 |
| H3 | Interactive Level | 主要操作和交互元素 |
| H4 | Supporting Level | 辅助信息、次要内容和装饰 |

上述层级用于分析和描述，不构成所有 UI 必须采用的固定设计顺序。

一个元素的语义重要性、操作优先级和视觉突出程度不一定完全一致。

例如，主要内容可能具有较高语义重要性，但某个当前可执行的操作可能需要更强的视觉强调。

### 2.3 Semantic Role 与 Visual Hierarchy 的区别

Semantic Role 表示元素在界面中的功能意义。

Visual Hierarchy 表示元素在视觉组织中的相对关系。

例如：

- Background 是语义角色；
- Surface 是语义角色；
- Primary Action 是语义角色；
- 高于普通正文的视觉突出程度是一种层级关系。

语义角色不能直接决定明度。

同一个 Background 在不同主题、品牌和视觉风格中，可以使用不同的明度。

同一个 Primary Action 也可以通过色相、色度、形状、位置和尺寸建立突出性，而不必始终采用最高明度或最低明度。

---

## 3. UI 色调结构分析模型

### 3.1 分析对象

CUS 将 UI 色调结构分析对象划分为：

- Application；
- Page；
- Layout Region；
- Component；
- Component Group；
- Content Block；
- Interactive Element；
- State Representation。

每个对象应具有明确的分析范围和上下文。

### 3.2 三维度分析

UI 色调结构必须同时考虑三个基础维度。

| 维度 | UI 分析问题 | 典型应用 |
|---|---|---|
| Tonal Range | 页面或组件具有怎样的明度跨度？ | 层次范围、明暗边界 |
| Tonal Distribution | 明度样本如何集中和分布？ | 背景、表面、内容明度组织 |
| Tonal Proportion | 不同明度区域占据多少空间？ | 页面视觉重量、主导区域 |

### 3.3 三维度不能相互替代

例如，一个页面可能：

- 具有较宽的 Tonal Range；
- 明度主要集中在中间调；
- 但页面面积主要由浅色背景占据。

如果只查看明度跨度，就无法理解页面的空间视觉重量。

如果只查看直方图，也无法判断不同明度区域的空间组织。

因此，UI 色调分析必须保留三个维度的独立结果。

### 3.4 分析上下文

每次 UI 色调分析至少应明确：

- 页面或组件标识；
- 视口尺寸；
- 主题模式；
- 交互状态；
- 目标显示颜色空间；
- 背景合成上下文；
- 分析区域；
- 语义角色信息；
- 可见性和遮挡状态。

没有明确上下文的色调分析，不应直接用于主题质量结论。

---

## 4. UI 色调角色体系

### 4.1 角色体系定位

CUS 建立 UI 色调角色体系，用于描述不同界面元素的色调用途。

该体系是分析和映射的领域抽象，不是固定颜色表，也不是设计令牌的最终命名规范。

### 4.2 基础角色分类

| 角色类别 | 典型角色 | 说明 |
|---|---|---|
| Canvas | Application Background | 页面整体背景 |
| Surface | Surface / Elevated Surface | 内容承载表面 |
| Content | Primary Content / Secondary Content | 主要和次要内容区域 |
| Text | Primary Text / Secondary Text | 文本信息 |
| Border | Subtle Border / Strong Border | 边界和分隔 |
| Interactive | Primary Action / Secondary Action | 操作元素 |
| Feedback | Success / Warning / Danger / Info | 状态反馈 |
| Overlay | Dialog Overlay / Scrim | 遮罩和浮层 |
| Decoration | Highlight / Accent / Ornament | 强调和装饰 |

### 4.3 角色不绑定固定明度

以下关系均不得作为强制规则：

- Background 必须最暗；
- Surface 必须比 Background 更亮；
- Primary Text 必须始终使用最高明度；
- Border 必须具有固定明度差；
- Primary Action 必须使用最大色度。

这些选择必须结合主题模式、品牌风格、对比度要求、空间关系和具体视觉意图。

### 4.4 角色与约束

每个角色可以声明：

- 语义身份；
- 视觉层级；
- 目标上下文；
- 允许的颜色范围；
- 目标对比关系；
- 明度关系偏好；
- 色相和色度偏好；
- 可访问性要求；
- 状态变化规则。

角色描述设计意图，不直接决定最终颜色值。

---

## 5. 色调关系与视觉层级

### 5.1 相对关系优先

UI 色调映射应优先分析颜色之间的相对关系，而不是孤立判断单个颜色。

例如：

- 页面背景与内容表面之间的明度关系；
- 表面与浮层之间的明度关系；
- 正文与背景之间的对比关系；
- 边界与相邻表面之间的区分关系；
- 主要操作与周围内容之间的突出关系。

### 5.2 层级关系类型

CUS 建立以下基础关系：

| 关系 | 说明 |
|---|---|
| Separation | 通过色调差异建立区域区分 |
| Emphasis | 通过视觉差异突出目标 |
| Subordination | 降低非重点内容的突出程度 |
| Grouping | 通过相近色调建立元素归组 |
| Containment | 通过表面关系表达内容承载 |
| Boundary | 通过色调差异表达区域边界 |
| State Transition | 通过状态变化表达交互反馈 |

这些关系可以由明度、色相、色度及其他视觉属性共同建立。

### 5.3 色调差异与感知差异

不能将明度差值直接等同于完整的感知差异。

例如：

\[
\Delta L=|L_1-L_2|
\]

该值只描述指定明度模型下的明度差。

如果需要评价整体颜色差异，应使用适当的色差模型。

如果需要评价文本对比度，应遵循适用的对比度计算标准。

### 5.4 层级冲突

当两个元素同时具有较强的视觉突出性时，可能形成层级竞争。

分析应检查：

- 多个主要操作是否同时突出；
- 装饰元素是否压过主要内容；
- 辅助信息是否具有不必要的强调；
- 边界和阴影是否造成过度分层；
- 重要状态是否被普通元素掩盖。

层级冲突是需要结合页面上下文诊断的问题，不能仅凭颜色差异判断。

---

## 6. UI 色调映射方法

### 6.1 映射输入

色调映射至少需要以下输入：

1. UI 语义角色；
2. 目标视觉层级；
3. 设计意图；
4. 页面或组件上下文；
5. 目标主题模式；
6. 品牌色彩约束；
7. 可访问性约束；
8. 色调结构分析结果。

### 6.2 映射过程

```text
UI Semantic Roles
        ↓
Resolve Visual Hierarchy
        ↓
Identify Design Intent
        ↓
Analyze Existing Tonal Structure
        ↓
Resolve Range Constraints
        ↓
Resolve Distribution Characteristics
        ↓
Resolve Area Proportion
        ↓
Define Relational Tonal Constraints
        ↓
Generate Mapping Candidates
        ↓
Evaluate Contrast and Accessibility
        ↓
Evaluate Hierarchy Consistency
        ↓
Produce Tonal Mapping
        ↓
Validate in UI Context
```

### 6.3 映射结果

映射结果应包括：

- 目标语义角色；
- 目标视觉层级；
- 色调关系约束；
- 目标颜色候选；
- 对比度验证结果；
- 层级一致性结果；
- 设计意图解释；
- 约束冲突；
- 不确定性。

### 6.4 映射与生成的区别

Tonal Mapping 是关系定义和约束映射。

Color Generation 是根据约束生成颜色候选。

两者必须保持职责分离。

映射系统不能把某个生成结果直接认定为唯一正确的颜色。

---

## 7. 页面级色调结构

### 7.1 页面级分析

页面级分析关注整体视觉组织。

主要对象包括：

- 页面背景；
- 主内容区域；
- 导航区域；
- 侧边栏；
- 卡片区域；
- 浮层；
- 主要操作区域。

### 7.2 页面级分析维度

#### 7.2.1 背景与表面关系

分析：

- Background 与 Surface 的区分；
- Surface 与 Elevated Surface 的区分；
- 不同容器之间的层次；
- 页面是否依赖阴影建立层次；
- 明度关系是否与设计意图一致。

#### 7.2.2 内容层次

分析：

- 主要内容是否容易识别；
- 次要内容是否适当弱化；
- 内容分组是否具有明确层次；
- 文本与背景是否具有足够对比；
- 页面是否存在过多竞争性强调。

#### 7.2.3 空间比例

结合 Tonal Proportion 分析：

- 大面积背景的色调主导情况；
- 表面区域的空间占比；
- 强调区域的面积；
- 深色和浅色区域的分布；
- 页面是否存在异常的大面积视觉重心。

### 7.3 页面级分析结果

建议形成：

- PageTonalProfile；
- PageHierarchyProfile；
- SurfaceRelationshipProfile；
- ContentEmphasisProfile；
- PageTonalFindings。

---

## 8. 组件级色调结构

### 8.1 组件分析

组件级分析关注组件内部以及组件之间的色调关系。

例如：

- Button；
- Card；
- Input；
- Dialog；
- Dropdown；
- Navigation；
- Tabs；
- Table；
- Alert；
- Tooltip。

### 8.2 组件内部层级

组件内部可以包含：

- Container；
- Content；
- Label；
- Icon；
- Border；
- Background；
- State Indicator。

组件内部色调关系必须结合组件用途和交互语义判断。

### 8.3 组件之间的一致性

同类组件应保持合理的视觉关系。

例如：

- 同级卡片不应无理由具有明显不同的表面层次；
- 同类输入框的边界表现应具有一致性；
- 同类操作按钮应具有一致的强调逻辑；
- 同类反馈状态应具有可识别的视觉语义。

一致性不意味着所有组件必须使用完全相同的颜色。

### 8.4 组件与页面的关系

组件内部层级应与页面整体层级协调。

当组件使用高强度强调色或显著明度差时，应检查它是否破坏页面的整体视觉秩序。

---

## 9. 交互状态的色调映射

### 9.1 状态模型

交互状态可以包括：

- Default；
- Hover；
- Focus；
- Active；
- Selected；
- Disabled；
- Loading；
- Error；
- Success。

具体状态应由组件交互模型决定。

### 9.2 状态变化原则

状态色调映射需要保证：

1. 状态之间具有可识别差异；
2. 状态变化不破坏语义一致性；
3. 文本和非文本信息满足适用的对比度要求；
4. 状态信息不只依赖颜色表达；
5. 键盘焦点具有明确的视觉表现；
6. 禁用状态不会导致必要信息不可辨识。

### 9.3 状态差异

状态变化可以采用：

- Lightness Adjustment；
- Chroma Adjustment；
- Hue Adjustment；
- Border Adjustment；
- Surface Adjustment；
- Opacity Adjustment；
- Shape or Outline Adjustment。

不要求所有状态都只通过明度变化实现。

### 9.4 状态色调分析

应分别分析：

- 状态自身的颜色属性；
- 与组件背景的关系；
- 与页面背景的关系；
- 与文本的对比关系；
- 状态之间的可区分程度。

Focus 状态还应结合焦点指示器的面积、位置、边界和可见性进行评价。

---

## 10. Light / Dark 主题的色调映射

### 10.1 模式转换原则

Light 和 Dark 主题不是简单的颜色反转。

两者应共享语义角色和设计意图，但可以采用不同的色调结构。

### 10.2 需要保持的内容

跨主题模式应优先保持：

- 语义角色一致；
- 主要操作层级一致；
- 内容重要性一致；
- 交互状态语义一致；
- 品牌表达一致；
- 可访问性要求满足。

### 10.3 允许变化的内容

以下属性可以根据模式变化：

- Background 明度；
- Surface 层次；
- Elevated Surface 关系；
- Border 表现；
- 阴影策略；
- 色度分布；
- 明度跨度；
- 色调面积比例。

### 10.4 Dark Mode 的特殊约束

Dark Mode 设计不能简单地将 Light Mode 的每个颜色进行明暗反转。

需要检查：

- 大面积高明度区域是否造成不必要的视觉压力；
- 多层表面是否容易区分；
- 阴影是否仍然具有足够表现力；
- 边界是否过弱；
- 主要操作是否突出；
- 正文是否保持足够可读性；
- 高色度颜色是否产生不适当的视觉强调。

### 10.5 模式一致性

跨模式一致性应评价设计意图和语义关系是否保持，而不是要求颜色数值相同。

---

## 11. 色调映射约束

### 11.1 约束类型

CUS 将映射约束分为：

| 类型 | 说明 |
|---|---|
| Semantic Constraint | 语义角色约束 |
| Hierarchy Constraint | 视觉层级约束 |
| Contrast Constraint | 对比度约束 |
| Brand Constraint | 品牌色彩约束 |
| Tonal Constraint | 色调关系约束 |
| Gamut Constraint | 目标色域约束 |
| Accessibility Constraint | 可访问性约束 |
| Preference Constraint | 风格偏好 |

### 11.2 硬约束与软偏好

硬约束必须满足，软偏好用于候选排序和设计探索。

例如：

- 适用的 WCAG 对比度要求属于必须验证的约束；
- 品牌主色的色相保持程度可能是软偏好，也可能因品牌规范成为硬约束；
- Surface 与 Background 的明度差异通常是关系偏好，不应无条件设为固定硬阈值。

### 11.3 冲突处理

当约束冲突时，系统必须：

1. 识别冲突约束；
2. 说明冲突原因；
3. 标识硬约束与软偏好；
4. 评估可调整的参数；
5. 生成可解释的替代方案；
6. 不得静默放宽硬约束。

### 11.4 不可行状态

如果约束无法同时满足，应返回明确的不可行状态。

不能通过降低对比度要求、改变语义角色或隐式修改品牌约束来制造表面上的成功结果。

---

## 12. UI 色调质量评价

### 12.1 评价维度

建议将 UI 色调质量分为以下评价维度：

| 维度 | 评价内容 |
|---|---|
| Hierarchy Clarity | 层级是否清晰 |
| Tonal Consistency | 色调关系是否一致 |
| Surface Differentiation | 表面层次是否可区分 |
| Content Readability | 内容是否易读 |
| State Distinguishability | 状态是否容易识别 |
| Area Balance | 空间面积比例是否符合设计意图 |
| Theme Coherence | 主题内部是否协调 |
| Cross-Mode Coherence | 不同模式之间是否保持设计意图 |

### 12.2 评价证据

每个评价维度必须有明确证据。

例如：

Hierarchy Clarity 可以结合：

- 语义角色；
- 目标视觉层级；
- 明度关系；
- 对比度；
- 空间比例；
- 组件结构。

不能仅凭颜色差异自动生成层级清晰度结论。

### 12.3 评价结果

建议使用：

- Pass；
- Warning；
- Fail；
- Indeterminate；
- Not Applicable。

每个结果应附带：

- 评价对象；
- 评价维度；
- 依据；
- 相关约束；
- 问题严重程度；
- 置信度；
- 建议措施。

### 12.4 评分边界

本规范不冻结统一的 UI 色调质量总分公式。

如果未来建立综合评分，必须公开：

- 指标定义；
- 指标权重；
- 归一化方法；
- 适用场景；
- 硬约束处理方式；
- 评分解释。

硬约束失败不能被其他维度的高分抵消。

---

## 13. 可访问性与对比度

### 13.1 对比度独立评价

UI 色调映射必须与可访问性验证结合。

OKLab Lightness 差值不能替代 WCAG 相对亮度对比度。

### 13.2 文本对比度

对于适用的 WCAG 2.2 文本对比度要求，应按照相应标准计算。

一般要求包括：

- 普通文本：4.5:1；
- 大文本：3:1。

具体适用条件和例外必须按照对应成功准则判断。

### 13.3 非文本对比度

对于适用的非文本 UI 组件视觉信息，应根据 WCAG 2.2 相关成功准则检查。

通常需要关注 3:1 的对比度要求及其适用条件。

### 13.4 对比度分析上下文

必须考虑：

- 实际前景颜色；
- 实际背景颜色；
- Alpha 合成；
- 渐变背景；
- 图片背景；
- 状态变化；
- 组件边界；
- 实际渲染环境。

### 13.5 非颜色信息

颜色不能成为表达状态、错误、成功或焦点的唯一方式。

还应结合：

- 图标；
- 文本；
- 形状；
- 边框；
- 位置；
- 焦点轮廓。

---

## 14. 领域数据模型

以下模型为目标领域设计，不代表当前仓库已经全部实现。

### 14.1 UIVisualHierarchy

表示 UI 对象的视觉层级结构。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 层级结构标识 |
| visualObjectId | string | UI 对象 |
| parentId | string | 父层级 |
| elements | HierarchyElement[] | 元素集合 |
| context | UIAnalysisContext | 分析上下文 |
| provenance | object | 来源信息 |

### 14.2 HierarchyElement

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 元素标识 |
| semanticRole | string | 语义角色 |
| hierarchyLevel | string | 层级 |
| parentId | string | 父元素 |
| visualProperties | object | 视觉属性 |
| tonalProfile | object | 色调画像 |
| constraints | object[] | 约束集合 |

### 14.3 UITonalRole

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 角色标识 |
| name | string | 角色名称 |
| category | string | 角色类别 |
| semanticMeaning | string | 语义说明 |
| hierarchyIntent | string | 层级意图 |
| tonalPreferences | object | 色调偏好 |
| contrastRequirements | object[] | 对比度要求 |
| stateRules | object[] | 状态规则 |

### 14.4 TonalMapping

表示角色、层级和色调关系之间的映射结果。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 映射标识 |
| sourceRole | string | 源角色 |
| targetContext | object | 目标上下文 |
| hierarchyIntent | string | 层级意图 |
| tonalConstraints | object[] | 色调约束 |
| colorCandidates | object[] | 颜色候选 |
| validationResults | object[] | 验证结果 |
| explanation | string | 映射解释 |

### 14.5 UIAnalysisContext

| 字段 | 类型 | 说明 |
|---|---|---|
| viewport | object | 视口信息 |
| themeMode | string | 主题模式 |
| interactionState | string | 交互状态 |
| colorSpace | string | 输出颜色空间 |
| backgroundContext | object | 背景上下文 |
| visualScope | object | 分析范围 |
| renderingContext | object | 渲染环境 |

### 14.6 UIHierarchyFinding

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 发现标识 |
| targetElementId | string | 目标元素 |
| findingType | string | 问题类型 |
| severity | string | 严重程度 |
| evidence | object[] | 分析证据 |
| explanation | string | 解释 |
| recommendation | object | 建议 |
| confidence | number | 置信度 |

---

## 15. API 设计

以下接口为目标设计。

### 15.1 UI 分析请求

```ts
interface UIHierarchyAnalysisRequest {
  visualObject: VisualObject;

  context: UIAnalysisContext;

  hierarchy: {
    elements: HierarchyElement[];
    relationships: object[];
  };

  tonalAnalysis: {
    range: boolean;
    distribution: boolean;
    proportion: boolean;
  };

  accessibility: {
    validateTextContrast: boolean;
    validateNonTextContrast: boolean;
  };
}
```

### 15.2 UI 层级分析

```ts
interface UIHierarchyAnalyzer {
  analyze(
    request: UIHierarchyAnalysisRequest
  ): UIHierarchyAnalysis;
}
```

### 15.3 色调映射请求

```ts
interface UITonalMappingRequest {
  semanticRole: UITonalRole;

  targetContext: UIAnalysisContext;

  hierarchyIntent: {
    level: string;
    relationships: object[];
  };

  constraints: {
    hard: object[];
    preferences: object[];
  };

  sourceProfile?: {
    tonalRange?: object;
    tonalDistribution?: object;
    tonalProportion?: object;
  };
}
```

### 15.4 色调映射接口

```ts
interface UITonalMapper {
  map(
    request: UITonalMappingRequest
  ): TonalMapping;
}
```

### 15.5 验证接口

```ts
interface UITonalMappingValidator {
  validate(
    mapping: TonalMapping,
    context: UIAnalysisContext
  ): UIHierarchyValidationResult;
}
```

### 15.6 API 约束

- 语义角色与颜色值必须分离；
- 视觉层级与语义重要性必须分离；
- 色调映射必须具有上下文；
- 对比度必须使用正确的评价方法；
- 映射结果必须可解释；
- 约束冲突必须显式返回；
- 不得把单个明度数值当作完整的层级定义。

---

## 16. Designer Studio 交互规范

### 16.1 页面级分析视图

Studio 应能够展示：

- UI 页面整体色调画像；
- Tonal Range；
- Tonal Distribution；
- Tonal Proportion；
- 主要视觉层级；
- 表面关系；
- 层级冲突发现。

### 16.2 组件级分析视图

用户应能够：

- 选择组件；
- 查看语义角色；
- 查看目标视觉层级；
- 查看组件色调结构；
- 查看组件与页面的关系；
- 检查交互状态；
- 比较组件变体。

### 16.3 映射探索

用户应能够：

- 调整色调关系偏好；
- 查看候选颜色；
- 比较候选方案；
- 查看约束满足情况；
- 查看对比度结果；
- 查看映射解释；
- 撤销和恢复调整。

### 16.4 分析与调整分离

Studio 必须区分：

- Analysis View；
- Diagnosis View；
- Mapping View；
- Generation View；
- Validation View。

用户调整颜色时，原始分析结果应保持可追溯。

调整后的对象应重新分析，并与原始结果比较。

---

## 17. 测试与验收

### 17.1 领域模型测试

验证：

- 语义角色与颜色值分离；
- 层级关系可表达；
- 组件层级可以嵌套；
- 页面与组件上下文关联正确；
- 色调映射保留来源信息。

### 17.2 色调分析测试

验证：

- Range 分析正确；
- Distribution 分析正确；
- Proportion 分析正确；
- 三个维度互相独立；
- 分析范围一致；
- 分析结果可以追溯。

### 17.3 映射测试

覆盖：

- Background 映射；
- Surface 映射；
- Text 映射；
- Border 映射；
- Primary Action 映射；
- Feedback 映射；
- Overlay 映射；
- Light / Dark 模式映射。

### 17.4 状态测试

覆盖：

- Default；
- Hover；
- Focus；
- Active；
- Selected；
- Disabled；
- Loading；
- Error；
- Success。

### 17.5 可访问性测试

验证：

- 文本对比度；
- 非文本对比度；
- Alpha 合成；
- 渐变背景；
- 图片背景；
- 焦点指示；
- 不依赖颜色表达的状态信息。

### 17.6 约束冲突测试

必须覆盖：

- 品牌约束与对比度冲突；
- 色域约束与色度偏好冲突；
- 层级要求与面积结构冲突；
- 主题模式与组件状态冲突；
- 多个视觉强调目标之间的冲突。

系统必须准确识别不可行约束，而不是静默降低要求。

### 17.7 验收标准

实现必须能够：

1. 建立 UI 视觉层级模型；
2. 建立语义角色模型；
3. 关联三个色调结构维度；
4. 建立相对色调关系；
5. 支持页面级和组件级分析；
6. 支持交互状态分析；
7. 支持 Light / Dark 映射；
8. 区分硬约束和软偏好；
9. 独立执行可访问性验证；
10. 生成可解释的层级诊断结果。

---

## 18. 实施阶段

### Phase 1：UI 层级领域模型

- UIVisualHierarchy；
- HierarchyElement；
- UITonalRole；
- UIAnalysisContext；
- 基础角色体系；
- 层级关系模型。

### Phase 2：色调分析集成

- Tonal Range 集成；
- Tonal Distribution 集成；
- Tonal Proportion 集成；
- 页面级分析；
- 组件级分析；
- 层级诊断。

### Phase 3：色调映射引擎

- 角色与层级映射；
- 相对色调约束；
- 颜色候选生成接口；
- 约束冲突处理；
- 对比度验证；
- 映射解释。

### Phase 4：主题与状态适配

- Light / Dark 映射；
- 多主题适配；
- 组件状态映射；
- 品牌约束；
- 可访问性集成。

### Phase 5：Designer Studio 集成

- 页面层级分析；
- 组件层级分析；
- 色调关系探索；
- 映射候选比较；
- 诊断与验证报告；
- 分析前后对比。

---

## 19. 包职责映射

以下为目标职责划分，不代表当前仓库已经全部实现。

| 包 | 目标职责 |
|---|---|
| core | UI 层级与色调映射领域模型 |
| color-engine | 颜色属性、明度及色调分析 |
| theme-engine | UI 语义角色和主题映射 |
| semantic-engine | 语义角色及关系约束处理 |
| validation | 层级、对比度和映射约束验证 |
| palette-engine | 颜色候选及调色板关系支持 |
| studio | 页面分析、组件分析、映射探索和报告 |
| ui | 可复用的分析与映射交互组件 |

### 19.1 依赖边界

- core 不依赖 UI 渲染实现；
- 色调分析引擎不依赖主题视觉组件；
- 语义角色不直接存储固定颜色值；
- Theme Engine 不应重复实现颜色空间转换；
- Studio 不应自行实现领域分析算法；
- Validation 不应依赖视觉展示组件。

---

## 20. 冻结的设计原则

本规范确立以下原则：

1. **UI 视觉层级由多个视觉因素共同构成，不能简化为明度序列。**
2. **语义角色与视觉层级必须分离。**
3. **语义角色不绑定固定明度值。**
4. **Tonal Range、Tonal Distribution 和 Tonal Proportion 必须共同参与 UI 色调分析。**
5. **色调映射优先表达相对关系和设计意图。**
6. **页面级层级与组件级层级必须保持合理一致。**
7. **交互状态必须具有可识别的视觉差异。**
8. **Light / Dark 模式应保持设计意图，而不是机械反转颜色。**
9. **可访问性约束必须独立验证。**
10. **分析、诊断、映射、生成和验证必须保持职责分离。**
11. **所有自动调整建议必须具有可解释的分析证据。**
12. **无法满足硬约束时必须明确报告不可行状态。**

最终设计原则：

**Tonal Structure Shapes Visual Hierarchy, but Design Intent Determines How It Should Be Used.**

色调结构塑造视觉层级，而设计意图决定色调应该如何使用。

---

## 21. CUS-02 系列完成情况

| 编号 | 规范名称 | 状态 |
|---|---|---|
| CUS-02-01 | 色调理论与领域模型规范 | Proposed |
| CUS-02-02 | 色调层次跨度分析规范 | Proposed |
| CUS-02-03 | 色调层次分布分析规范 | Proposed |
| CUS-02-04 | 色调层次面积比例分析规范 | Proposed |
| CUS-02-05 | UI 视觉层级与色调映射规范 | Proposed |

### 21.1 系列成果

CUS-02 建立了完整的色调结构分析框架：

```text
Tonal Structure
│
├── Tonal Range
│   └── 明度层次跨度
│
├── Tonal Distribution
│   └── 明度统计分布
│
├── Tonal Proportion
│   └── 明度层次空间面积比例
│
└── UI Visual Hierarchy
    └── 色调结构与 UI 视觉层级映射
```

三个基础维度分别回答：

- **Range：** 明度层次覆盖多大范围？
- **Distribution：** 明度层次如何分布？
- **Proportion：** 不同明度层次占据多少空间？

UI Visual Hierarchy 则将这些分析结果放入具体设计上下文中，形成可解释的视觉层级诊断与映射建议。

---

## 22. 后续规范

CUS-02 系列完成，下一阶段进入 CUS-03 色彩关系与风格体系。

| 编号 | 规范名称 | 主要任务 |
|---|---|---|
| CUS-03-01 | 色彩关系模型规范 | 建立颜色之间的关系领域模型 |
| CUS-03-02 | 色彩协调与区分策略规范 | 定义协调、对比、区分和冲突分析 |
| CUS-03-03 | 品牌色与中性色关系规范 | 建立品牌色、中性色和语义色的关系 |
| CUS-03-04 | 设计风格与风格画像规范 | 建立风格特征、画像和可解释表达 |

**下一篇：CUS-03-01《色彩关系模型规范》**