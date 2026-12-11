---
id: CUS-00-04
title: 核心术语与领域概念词典
version: 1.0.0
status: Proposed
created: 2026-12-10
updated: 2026-12-10
series: CUS-00
type: domain-glossary
depends_on:
  - CUS-00-01
  - CUS-00-02
  - CUS-00-03
supersedes: []
---

# CUS-00-04 核心术语与领域概念词典

## 1. 文档目的

本文建立 CUS（Color Understanding System）的统一术语体系。

术语词典是整个 CUS 规范体系的共同语言基础，用于统一：

- 产品概念；
- 色彩科学概念；
- 视觉层次概念；
- 色彩关系概念；
- 风格分析概念；
- 智能分析与生成概念；
- 主题设计概念；
- 工程实现概念。

本文不只是术语翻译表，还定义各概念的领域含义、适用范围、上下位关系和禁止混用的情况。

后续规范、源码、API、测试、技术文档和 Designer 界面必须遵循本文的术语约定。

## 2. 术语治理原则

### 2.1 一个概念，一个标准名称

每个核心领域概念必须有唯一的标准英文名称和标准中文名称。

可以存在常见别名，但别名不得取代标准名称。

### 2.2 概念优先于实现

术语定义表达领域含义，不因某个 package、类名、算法或数据结构而改变。

### 2.3 区分观察对象与计算方法

例如：

- Tonal Structure 是被描述的视觉层次结构；
- Tonal Analysis 是分析该结构的过程；
- Tonal Structure Engine 是执行分析和处理的引擎。

三者不得混用。

### 2.4 区分属性、关系与结构

- Attribute：描述对象自身具有的属性。
- Relationship：描述多个对象之间的关系。
- Structure：描述多个元素如何组织。
- Profile：描述一组可识别、可比较的特征。
- Strategy：描述完成某种任务所采用的方法。
- Metric：描述评价或测量的指标。

### 2.5 来源与工程定义分离

课程中的概念和表达方式是 CUS 领域建模的重要思想来源。

CUS 可以为了软件工程需要进一步定义对象、字段、算法和接口，但必须明确哪些是思想来源，哪些是工程化定义。

## 3. 产品与总体领域术语

| 标准英文名称 | 标准中文名称 | 定义 |
|---|---|---|
| Color Understanding System | 色彩理解系统 | 通过色彩属性、层次、关系和风格分析支持设计决策的系统 |
| Color Understanding | 色彩理解 | 对颜色及其组织关系进行识别、分析、描述和解释的过程 |
| Color Thinking | 色彩思维 | 观察、分析和判断色彩及层次关系的方法体系 |
| Color Design | 色彩设计 | 根据设计目标组织颜色、层次和视觉关系的过程 |
| Color Science | 色彩科学 | 研究颜色表示、测量、感知及相关数学模型的基础知识体系 |
| Perceptual Modeling | 感知建模 | 以人的视觉感知特性为依据建立计算和评价模型 |
| Design Intent | 设计意图 | 用户希望设计结果实现的目标、风格和约束 |
| Design Context | 设计上下文 | 设计所处的应用环境、使用场景、设备和交互条件 |
| Design System | 设计系统 | 用于组织视觉语言、设计令牌、组件和使用规则的体系 |
| Design Quality | 设计质量 | 设计结果在目标、约束、感知和使用要求方面的综合表现 |

### 3.1 Color Understanding 与 Color Design

Color Understanding 是分析和理解能力。

Color Design 是应用理解结果进行设计的过程。

二者关系：

- 理解可以独立于设计生成；
- 设计应当能够使用理解结果；
- 设计结果可以再次进入分析流程；
- 理解结果不等于最终设计结果。

### 3.2 Color Thinking

Color Thinking 强调分析方法，而不是某一种颜色调整技巧。

CUS 应将其转化为可表达、可验证的分析能力，而不是简单提供一组固定的颜色参数。

## 4. 色彩属性术语

### 4.1 Color Attributes

**标准中文名称：色彩属性**

定义：描述单个颜色自身特征的一组属性。

核心属性：

| 标准英文名称 | 标准中文名称 | 定义 |
|---|---|---|
| Hue | 色相 | 对颜色类别的感知描述 |
| Chroma | 色度 | 颜色相对于中性灰的色彩强度属性 |
| Lightness | 明度 | 感知模型中的明亮程度属性 |
| Brightness | 亮度感 | 与视觉明亮程度相关的感知概念，具体含义依模型和上下文而定 |
| Saturation | 饱和度 | 描述颜色鲜艳程度的属性，其定义依赖具体色彩模型 |
| Alpha | 透明度通道 | 表示颜色不透明度或透明度的通道参数 |
| Opacity | 不透明度 | 颜色或图形对背景遮蔽程度的属性 |
| Gamut | 色域 | 某个设备或色彩空间能够表示的颜色范围 |
| Color Difference | 色差 | 两个颜色之间的差异度量 |
| Color Appearance | 色貌 | 颜色在特定观察条件下呈现出的视觉外观 |

注意：

- Hue、Chroma、Lightness 是不同属性，不应合并成一个含糊的“颜色强度”。
- Brightness、Lightness 和 Luminance 不得无条件互换。
- Saturation 与 Chroma 不是同一个数学概念。
- Alpha 与 Opacity 在具体数据模型中必须明确采用哪一种表达约定。

### 4.2 Color Representation

**标准中文名称：色彩表示**

定义：用数据结构表达颜色的方式。

包括：

- RGB；
- HSL；
- HSV；
- CIELAB；
- CIELCh；
- OKLab；
- OKLCH；
- 其他色彩空间及设备相关表示。

Color Representation 是数据表达方式，不等同于 Color Attributes。

同一个颜色可以通过不同表示方式表达。

### 4.3 Color Space

**标准中文名称：色彩空间**

定义：通过特定数学模型和参数体系表示颜色的空间。

必须区分：

- RGB 设备相关空间；
- XYZ 等连接空间；
- Lab 类感知相关空间；
- OKLab 类感知相关空间；
- 其他具有明确转换定义的色彩空间。

### 4.4 Perceptual Color Space

**标准中文名称：感知色彩空间**

定义：以一定程度的视觉感知特性为设计目标构建的色彩表示空间。

OKLab 和 OKLCH 是 CUS 的重要基础，但 CUS 不得将所有领域概念绑定到单一色彩空间。

## 5. 层次结构术语

### 5.1 Tonal Structure

**标准中文名称：色彩层次结构**

定义：一个视觉对象中不同明度层次及其组织关系所构成的结构。

Tonal Structure 是 CUS 的一级领域概念。

它不等同于：

- 单纯的明暗；
- 单一明度值；
- 对比度；
- 颜色数量；
- 一组按照明度排序的颜色。

Tonal Structure 的核心分析维度为：

1. Tonal Range；
2. Tonal Distribution；
3. Tonal Proportion。

三者共同描述层次特征。

### 5.2 Tonal Range

**标准中文名称：层次跨度**

定义：视觉对象中层次从较暗区域到较亮区域所覆盖的范围及其整体跨度特征。

关注：

- 最暗层次；
- 最亮层次；
- 中间层次；
- 层次端点；
- 整体跨度；
- 不同层次之间的间隔。

Tonal Range 回答：

**层次覆盖了多大的范围？**

不能将 Tonal Range 简单等同于两个颜色的最大明度差。

实际分析需要考虑层次结构中的多个层次及其分布情况。

### 5.3 Tonal Distribution

**标准中文名称：层次分布**

定义：不同层次在整体视觉范围中的位置和分布形态。

关注：

- 暗部集中程度；
- 中间层次分布；
- 亮部集中程度；
- 层次密集区域；
- 层次稀疏区域；
- 分布连续性；
- 分布偏向。

Tonal Distribution 回答：

**不同层次分布在什么位置，呈现什么形态？**

分布描述的是层次的排列与位置特征，不直接等同于各层次所占面积。

### 5.4 Tonal Proportion

**标准中文名称：层次面积比例**

定义：不同层次区域在整体视觉对象中所占的面积比例。

关注：

- 暗部面积比例；
- 中间层次面积比例；
- 亮部面积比例；
- 各层次区域的相对占比；
- 主要层次与次要层次的面积关系。

Tonal Proportion 回答：

**不同层次分别占据多大面积？**

在图像分析场景中，可以使用像素或区域面积进行估算。

在 UI 设计场景中，可以根据界面区域、组件区域或视觉分区估算面积。

具体估算方法由后续层次分析规范定义。

### 5.5 三要素关系

| 维度 | 关注的问题 | 主要观察对象 |
|---|---|---|
| Tonal Range | 跨度有多大 | 层次覆盖范围 |
| Tonal Distribution | 分布在哪里、如何分布 | 层次位置和分布形态 |
| Tonal Proportion | 各层次占多少 | 层次区域面积 |

三者必须共同参与完整的层次分析。

不得使用其中一个维度代替另外两个维度。

### 5.6 Tonal Level

**标准中文名称：层次级别**

定义：层次结构中用于区分不同明度区域或层次区间的类别。

例如：

- Highlight：高光；
- Light：亮部；
- Midtone：中间调；
- Shadow：阴影；
- Black：黑部。

这些名称是常见的分析表达，不意味着所有图像或界面都必须采用固定五级分区。

### 5.7 Tonal Contrast

**标准中文名称：层次对比**

定义：不同层次之间的明度差异及其形成的视觉对比关系。

Tonal Contrast 是层次关系的一部分，不等于完整的 Tonal Structure。

### 5.8 Tonal Hierarchy

**标准中文名称：层次层级**

定义：不同视觉层次之间形成的主次组织关系。

应与 Tonal Range 区分：

- Range 关注跨度；
- Hierarchy 关注主次和组织顺序。

### 5.9 Tonal Profile

**标准中文名称：层次特征**

定义：通过层次跨度、层次分布和层次面积比例描述的层次特征集合。

Tonal Profile 可以作为 Style Profile 的组成部分。

### 5.10 Tonal Analysis

**标准中文名称：层次分析**

定义：识别和计算视觉对象层次特征的过程。

输出可以包括：

- Tonal Range Analysis；
- Tonal Distribution Analysis；
- Tonal Proportion Analysis；
- Tonal Profile；
- Tonal Diagnostics。

### 5.11 Tonal Structure 与 Color Structure

两者不应混用。

Tonal Structure 聚焦层次关系。

Color Structure 是更宽泛的颜色组织结构概念，可以包括颜色角色、颜色关系和层次组织。

## 6. 色彩关系术语

### 6.1 Color Relationships

**标准中文名称：色彩关系**

定义：两个或多个颜色之间形成的属性差异、视觉联系和组织关系。

关系分析可以涉及：

- Hue Relationship：色相关系；
- Lightness Relationship：明度关系；
- Chroma Relationship：色度关系；
- Contrast Relationship：对比关系；
- Harmony Relationship：协调关系；
- Distinction Relationship：区分关系；
- Semantic Relationship：语义关系。

Color Relationships 回答：

**多个颜色如何相互联系和共同构成视觉表达？**

### 6.2 Hue Relationship

**标准中文名称：色相关系**

定义：多个颜色在色相维度上的相对关系。

可描述：

- 相近；
- 相邻；
- 互补；
- 分裂互补；
- 多色相组合；
- 其他色相组织关系。

固定色相角度只能作为特定分析模型的输入，不能代替完整的色彩关系判断。

### 6.3 Lightness Relationship

**标准中文名称：明度关系**

定义：多个颜色之间在明度维度上的相对差异和组织关系。

明度关系可以参与：

- 视觉层次；
- 文字与背景区分；
- 组件主次；
- 颜色组合评价。

### 6.4 Chroma Relationship

**标准中文名称：色度关系**

定义：多个颜色之间在色度强弱方面形成的相对关系。

可用于分析：

- 主次色度；
- 色度平衡；
- 色度集中；
- 色度对比；
- 中性色与高色度颜色的组织关系。

### 6.5 Color Harmony

**标准中文名称：色彩协调**

定义：多个颜色在特定设计目标和上下文中形成的协调程度。

色彩协调不是固定色相公式的同义词。

协调性应结合色彩属性、层次、使用面积、语义和场景判断。

### 6.6 Color Distinction

**标准中文名称：色彩区分度**

定义：多个颜色在指定上下文中被感知为不同颜色的程度。

区分度需要结合：

- 色相差异；
- 明度差异；
- 色度差异；
- 显示条件；
- 背景；
- 使用尺寸；
- 视觉上下文。

### 6.7 Color Contrast

**标准中文名称：色彩对比**

定义：不同颜色在相关属性或视觉表现方面形成的差异关系。

Color Contrast 可以包含明度、色相和色度等不同维度。

不能将 Color Contrast 与 WCAG Contrast Ratio 视为同一概念。

### 6.8 Color Balance

**标准中文名称：色彩平衡**

定义：多个颜色在属性、比例和视觉作用方面形成的整体协调状态。

颜色数量相等不代表色彩平衡。

### 6.9 Color Relationship Model

**标准中文名称：色彩关系模型**

定义：用于描述、分析和评价多个颜色之间关系的结构化模型。

具体关系类型、数学表示和评价算法由 CUS-03 系列规范定义。

## 7. 风格术语

### 7.1 Style

**标准中文名称：风格**

定义：设计结果在色彩、层次、关系和视觉组织方面呈现出的相对稳定的整体特征。

风格不是某一组固定颜色，也不是某个单独的色相方案。

### 7.2 Style Profile

**标准中文名称：风格特征模型**

定义：通过结构化属性描述某种设计风格的模型。

建议包含：

- Color Attribute Profile；
- Tonal Profile；
- Color Relationship Profile；
- Color Proportion Profile；
- Style Constraints；
- Style Preferences。

Style Profile 用于分析、比较和指导设计生成。

它不等同于：

- Palette；
- Theme；
- Preset；
- Design Template。

### 7.3 Style Constraint

**标准中文名称：风格约束**

定义：某种风格必须满足或不应违反的设计条件。

例如：

- 必须保留特定层次跨度；
- 限制某些颜色关系；
- 避免过度使用高色度颜色。

具体约束必须有明确的定义和判断方式。

### 7.4 Style Preference

**标准中文名称：风格偏好**

定义：某种风格倾向于采用的设计特征。

与 Style Constraint 不同，Preference 不一定是必须满足的硬性条件。

### 7.5 Style Analysis

**标准中文名称：风格分析**

定义：从现有设计对象中识别和描述风格特征的过程。

分析结果不应直接被视为绝对、唯一的风格分类。

## 8. 品牌与语义色彩术语

### 8.1 Brand Color

**标准中文名称：品牌色**

定义：用于表达品牌视觉身份和识别特征的颜色。

品牌色可以包含：

- Primary Brand Color；
- Secondary Brand Color；
- Supporting Brand Color；
- Neutral Brand Color。

具体角色由品牌设计规范定义。

### 8.2 Brand Profile

**标准中文名称：品牌特征模型**

定义：用于描述品牌色彩及其使用约束的结构化模型。

可以包含：

- 品牌基础色；
- 品牌辅助色；
- 品牌色彩约束；
- 允许的色彩变化；
- 品牌背景适配规则。

Brand Profile 不等同于 Style Profile。

### 8.3 Semantic Color

**标准中文名称：语义色**

定义：具有明确界面语义或状态含义的颜色。

常见类别：

- Success：成功；
- Warning：警告；
- Danger：危险；
- Info：信息。

### 8.4 Semantic Role

**标准中文名称：语义角色**

定义：颜色在界面或设计系统中承担的语义职责。

例如：

- Primary；
- Secondary；
- Success；
- Warning；
- Danger；
- Info；
- Muted。

### 8.5 Semantic Token

**标准中文名称：语义令牌**

定义：通过稳定名称表达设计语义的设计令牌。

例如：

- `color-success`
- `color-warning`
- `color-danger`
- `color-info`

实际命名应遵循后续 Semantic Design Tokens 规范。

### 8.6 Semantic Constraint

**标准中文名称：语义约束**

定义：语义色必须满足的设计条件。

例如：

- Danger 不应被误认为 Success；
- Warning 应保持足够的视觉识别性；
- 文本与背景组合必须满足指定的可读性要求。

### 8.7 Semantic Preference

**标准中文名称：语义偏好**

定义：生成语义色时希望尽量满足的设计倾向。

Semantic Constraint 与 Semantic Preference 必须分开建模。

## 9. 调色板术语

### 9.1 Palette

**标准中文名称：调色板**

定义：围绕特定设计目标组织起来的一组颜色及其关系。

Palette 不只是颜色数组。

### 9.2 Palette Candidate

**标准中文名称：调色板候选方案**

定义：由生成或优化过程产生、等待评价或选择的调色板。

### 9.3 Palette Generation

**标准中文名称：调色板生成**

定义：根据设计意图、色彩约束和领域模型产生调色板候选的过程。

### 9.4 Palette Optimization

**标准中文名称：调色板优化**

定义：对已有调色板候选进行调整，以改善指定目标的过程。

### 9.5 Palette Evaluation

**标准中文名称：调色板评价**

定义：依据指定评价维度判断调色板质量的过程。

### 9.6 Palette Profile

**标准中文名称：调色板特征**

定义：用于描述调色板整体色彩属性、层次和关系的特征集合。

## 10. 主题与设计令牌术语

### 10.1 Theme

**标准中文名称：设计主题**

定义：面向特定产品或应用环境的完整设计表达。

Theme 可以包含：

- Palette；
- Semantic Tokens；
- Design Tokens；
- Tonal Structure；
- Theme Modes；
- Color Constraints；
- Target Context。

### 10.2 Theme Mode

**标准中文名称：主题模式**

定义：同一主题体系下的不同显示模式。

例如：

- Light；
- Dark。

### 10.3 Design Token

**标准中文名称：设计令牌**

定义：用于表达可复用设计决策的命名变量。

设计令牌可以表达颜色，也可以表达尺寸、间距、字体等其他设计属性。

### 10.4 Color Token

**标准中文名称：颜色令牌**

定义：表达颜色设计决策的设计令牌。

### 10.5 Semantic Token 与 Primitive Token

| 术语 | 中文名称 | 定义 |
|---|---|---|
| Primitive Token | 基础令牌 | 直接表达基础设计值的令牌 |
| Semantic Token | 语义令牌 | 通过用途和语义表达设计决策的令牌 |
| Component Token | 组件令牌 | 为特定组件定义的令牌 |

三者是不同层级的令牌组织方式，不应混用。

### 10.6 Theme Construction

**标准中文名称：主题构建**

定义：根据 Palette、Semantic Tokens、设计约束和目标环境构建完整 Theme 的过程。

### 10.7 Theme Adaptation

**标准中文名称：主题适配**

定义：使主题适用于不同模式、设备、色域或应用环境的过程。

## 11. 智能分析与生成术语

### 11.1 Analysis

**标准中文名称：分析**

定义：识别对象属性、结构、关系和问题的过程。

### 11.2 Diagnosis

**标准中文名称：诊断**

定义：根据分析结果识别问题、异常或不符合设计目标的情况。

### 11.3 Generation

**标准中文名称：生成**

定义：根据输入意图和约束产生候选设计结果的过程。

### 11.4 Optimization

**标准中文名称：优化**

定义：在既定约束下改善设计结果的过程。

### 11.5 Evaluation

**标准中文名称：评价**

定义：依据指定指标和约束对设计结果进行判断的过程。

### 11.6 Constraint

**标准中文名称：约束**

定义：设计结果必须满足的条件或边界。

### 11.7 Preference

**标准中文名称：偏好**

定义：设计过程中希望尽量满足的倾向性要求。

### 11.8 Metric

**标准中文名称：评价指标**

定义：用于测量或比较某一设计属性的指标。

### 11.9 Score

**标准中文名称：评分**

定义：依据一个或多个指标计算得到的评价结果。

Score 不等同于 Metric。

### 11.10 Diagnostic Finding

**标准中文名称：诊断发现**

定义：分析或评价过程中识别出的具体问题、异常或风险。

### 11.11 Explainability

**标准中文名称：可解释性**

定义：能够说明分析、生成、优化或评价结果所依据的输入、规则和过程的能力。

### 11.12 Deterministic Generation

**标准中文名称：确定性生成**

定义：在相同输入、配置和算法版本条件下，可以重复获得相同生成结果的能力。

### 11.13 Generation Strategy

**标准中文名称：生成策略**

定义：完成特定生成任务所采用的方法和规则组合。

## 12. 色彩质量与验证术语

### 12.1 Perceptual Quality

**标准中文名称：感知质量**

定义：从视觉感知角度评价设计结果的质量。

### 12.2 Accessibility

**标准中文名称：无障碍可访问性**

定义：设计结果对不同能力用户的可感知、可理解和可操作程度。

### 12.3 Contrast Ratio

**标准中文名称：对比度比值**

定义：按照特定标准计算的前景与背景之间的相对亮度比值。

不得将其与所有形式的视觉对比混为一谈。

### 12.4 Gamut Mapping

**标准中文名称：色域映射**

定义：将颜色转换或调整到目标色域可表示范围内的过程。

### 12.5 Color Gamut Clipping

**标准中文名称：色域裁剪**

定义：对超出目标色域范围的颜色进行边界截断处理。

色域裁剪是可能的处理方式之一，不等同于全部色域映射策略。

### 12.6 Color Difference Metric

**标准中文名称：色差指标**

定义：用于量化颜色差异的数学指标。

具体采用何种色差模型，应由色彩科学规范确定。

### 12.7 Validation

**标准中文名称：验证**

定义：检查设计对象是否满足指定规则和约束的过程。

### 12.8 Visual Regression

**标准中文名称：视觉回归**

定义：通过对比不同版本的视觉结果，识别非预期变化的过程。

## 13. 分析对象与设计对象的关系

CUS 必须明确区分以下对象：

| 对象 | 类型 | 核心问题 |
|---|---|---|
| Color | 基础对象 | 这是一个什么颜色？ |
| Color Attributes | 属性集合 | 这个颜色具有什么属性？ |
| Tonal Structure | 结构对象 | 视觉层次如何组织？ |
| Color Relationships | 关系对象 | 多个颜色如何相互联系？ |
| Style Profile | 特征模型 | 整体设计具有什么风格特征？ |
| Palette | 设计对象 | 使用哪些颜色构成组合？ |
| Theme | 交付对象 | 如何形成完整主题？ |
| Semantic Token | 语义对象 | 某个颜色在设计中承担什么用途？ |

上述对象之间可以相互关联，但不能因为某个对象包含另一个对象的数据，就认为两者具有相同的领域职责。

## 14. 禁止混用的术语

以下概念必须严格区分：

| 不得混用的概念 | 区分原则 |
|---|---|
| Hue / Chroma | 色相与色度不同 |
| Chroma / Saturation | 不同模型中的属性定义不同 |
| Lightness / Brightness | 不得无条件互换 |
| Lightness / Luminance | 感知明度与物理或相对亮度概念不同 |
| Tonal Range / Tonal Distribution | 跨度与分布不同 |
| Tonal Distribution / Tonal Proportion | 分布位置与面积占比不同 |
| Tonal Structure / Tonal Contrast | 整体结构与局部对比不同 |
| Color Contrast / Contrast Ratio | 一般色彩对比与标准化对比度比值不同 |
| Color Harmony / Color Similarity | 协调不等于相似 |
| Color / Palette | 单个颜色与组织后的颜色集合不同 |
| Palette / Theme | 调色板与完整主题不同 |
| Style Profile / Theme | 风格特征模型与交付主题不同 |
| Brand Profile / Style Profile | 品牌约束与风格特征不同 |
| Constraint / Preference | 必须满足与倾向满足不同 |
| Metric / Score | 评价指标与评分结果不同 |
| Analysis / Evaluation | 识别特征与判断质量不同 |
| Generation / Optimization | 产生候选与改善候选不同 |

## 15. 标准命名规则

### 15.1 领域类型命名

核心领域类型优先使用具有明确业务意义的名称。

推荐：

- `ColorAttributes`
- `TonalStructure`
- `TonalRange`
- `TonalDistribution`
- `TonalProportion`
- `ColorRelationships`
- `StyleProfile`
- `Palette`
- `Theme`
- `SemanticToken`

避免：

- `ColorData`
- `ColorInfo`
- `TonalData`
- `ThemeObject`
- `CommonColorModel`

除非它们有明确且独立的领域职责。

### 15.2 分析结果命名

推荐：

- `ColorAnalysisResult`
- `TonalAnalysisResult`
- `RelationshipAnalysisResult`
- `StyleAnalysisResult`
- `PaletteEvaluationResult`
- `ThemeValidationResult`

### 15.3 引擎命名

推荐：

- `ColorAnalysisEngine`
- `TonalStructureEngine`
- `ColorRelationshipEngine`
- `StyleProfileEngine`
- `PaletteGenerationEngine`
- `PerceptualOptimizationEngine`
- `QualityEvaluationEngine`

引擎名称应表达职责，不应只表达内部算法名称。

### 15.4 方法命名

建议统一使用：

| 动词 | 适用含义 |
|---|---|
| analyze | 分析 |
| diagnose | 诊断 |
| generate | 生成 |
| optimize | 优化 |
| evaluate | 评价 |
| validate | 验证 |
| convert | 转换 |
| map | 映射 |
| compare | 比较 |
| classify | 分类 |
| describe | 描述 |
| explain | 解释 |

不得使用 `process()`、`handle()` 等过于宽泛的方法名承载核心领域行为，除非上下文足够明确。

## 16. 术语变更治理

### 16.1 标准名称变更

修改核心标准名称时必须：

1. 说明原名称；
2. 说明新名称；
3. 说明变更原因；
4. 检查所有引用规范；
5. 检查源码和公共 API；
6. 提供迁移策略；
7. 更新术语索引。

### 16.2 新增术语

新增核心领域术语必须明确：

- 英文标准名称；
- 中文标准名称；
- 定义；
- 所属领域；
- 与已有概念的关系；
- 是否存在容易混淆的术语；
- 对应规范编号。

### 16.3 废弃术语

废弃术语必须保留历史记录，并标明替代术语。

不得直接删除已经被公共 API 或现有规范引用的核心概念。

## 17. 领域模型建设优先级

后续领域规范应按照以下顺序展开：

### 第一层：基础色彩概念

- Color；
- Color Attributes；
- Color Space；
- Perceptual Color Space；
- Gamut。

### 第二层：层次概念

- Tonal Structure；
- Tonal Range；
- Tonal Distribution；
- Tonal Proportion；
- Tonal Profile。

### 第三层：关系概念

- Color Relationships；
- Hue Relationship；
- Lightness Relationship；
- Chroma Relationship；
- Color Harmony；
- Color Distinction。

### 第四层：风格概念

- Style；
- Style Profile；
- Style Constraint；
- Style Preference。

### 第五层：设计对象

- Brand Profile；
- Palette；
- Semantic Token；
- Theme。

### 第六层：智能处理概念

- Analysis；
- Diagnosis；
- Generation；
- Optimization；
- Evaluation；
- Validation。

## 18. 验收标准

CUS-00-04 完成后，必须满足：

1. 核心领域概念具有唯一标准名称。
2. 中英文术语具有稳定对应关系。
3. Tonal Structure 的三要素具有明确区分。
4. Color Attributes、Color Relationships 和 Tonal Structure 不再混用。
5. Style Profile 与 Palette、Theme 具有明确边界。
6. Constraint 与 Preference 具有明确区分。
7. Analysis、Generation、Optimization、Evaluation 具有明确职责。
8. 核心领域对象具有命名规则。
9. 后续规范可以直接引用本文定义。
10. 术语变更具有正式治理机制。

## 19. 相关规范

- CUS-00-01 产品定位与核心设计原则规范
- CUS-00-02 正式规范文档体系与编写标准
- CUS-00-03 架构决策与设计约束规范
- CUS-01 系列：色彩科学与感知基础
- CUS-02 系列：层次结构体系
- CUS-03 系列：色彩关系与风格体系
- CUS-04 系列：色彩智能分析与生成引擎
- CUS-05 系列：主题与设计令牌体系

---

## 20. 规范结论

CUS 必须建立以统一领域语言为基础的色彩理解体系。

色彩属性描述颜色自身，层次结构描述视觉层次组织，色彩关系描述颜色之间的联系，风格模型描述整体设计特征，Palette 与 Theme 则承载最终的设计组织与交付结果。

其中：

**Tonal Range + Tonal Distribution + Tonal Proportion = Tonal Structure 的核心分析维度。**

这三个维度不能互相替代，也不能被简化成单一明度数值。

CUS 的术语体系必须始终服务于色彩理解，而不是仅仅服务于代码命名。

**A Consistent Vocabulary Enables a Consistent Domain Model.**

---

## Change History

| Version | Date | Description |
|---|---|---|
| 1.0.0 | 2026-12-10 | 建立 CUS 核心术语与领域概念词典初始版本 |