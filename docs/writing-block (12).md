# CUS-02-04 色调层次面积比例分析规范

- **规范编号**：CUS-02-04
- **规范名称**：色调层次面积比例分析规范
- **英文名称**：Tonal Proportion Analysis Specification
- **所属系列**：CUS-02 Tonal Structure
- **版本**：1.0.0
- **状态**：Proposed
- **规范类型**：领域分析规范 / 空间统计规范
- **适用范围**：图像分析、UI 页面分析、组件分析、主题分析、视觉结构评价

---

## 1. 概述

### 1.1 编写目的

建立 CUS 对色调层次面积比例（Tonal Proportion）的统一定义、计算方法、领域模型和分析结果表达方式。

色调层次面积比例是色调结构的第三个核心维度。

它关注不同明暗层次在视觉对象中占据的空间份额，以及这些份额之间的相对关系。

本规范重点解决：

1. 不同明暗层次分别占据多少面积？
2. 暗部、中间调和亮部之间具有怎样的面积比例？
3. 主体色调是否由某一明度层次主导？
4. 小面积高亮区域是否形成视觉强调？
5. 不同视觉区域的面积贡献如何汇总？
6. 如何区分几何面积、像素面积、语义权重和视觉显著性？
7. 如何比较两个视觉对象的色调面积结构？

### 1.2 核心定义

**色调层次面积比例（Tonal Proportion）是视觉对象中不同色调层次所占空间面积相对于指定分析范围总面积的比例关系。**

它回答的是：

- 哪种明暗层次占据主要空间；
- 暗部、亮部和中间调分别占据多少面积；
- 不同色调层次之间的空间比例如何组织；
- 哪些区域构成主要视觉面积；
- 哪些区域虽然面积较小，却可能具有较高视觉显著性。

### 1.3 核心原则

1. Area Must Be Measured in a Defined Spatial Scope.
2. Tonal Proportion Is Not Histogram Frequency.
3. Geometric Area and Perceptual Importance Must Be Separated.
4. Semantic Weight Must Not Be Mistaken for Physical Area.
5. Tonal Segmentation Must Be Explicit and Reproducible.
6. Proportion Must Be Interpreted with Range and Distribution.

---

## 2. 领域概念

### 2.1 Visual Area

Visual Area 是视觉对象中参与分析的空间范围。

其测量方式取决于对象类型：

| 对象类型 | 面积测量基础 |
|---|---|
| Raster Image | 有效像素面积 |
| UI Page | 页面坐标系中的区域面积 |
| UI Component | 组件边界或实际绘制区域 |
| Vector Graphic | 几何区域面积 |
| Theme Preview | 预览画布中的可见区域面积 |
| Composite Visual | 多个视觉区域的空间面积 |

面积分析必须明确分析范围。

例如，一个 UI 页面可以按整个视口计算，也可以按主内容区计算。两种范围产生的比例不能混为一谈。

### 2.2 Tonal Region

Tonal Region 是根据明度特征划分的视觉区域。

每个区域具有：

- 空间边界；
- 明度特征；
- 面积；
- 色调类别；
- 所属视觉对象；
- 可能的语义角色。

Tonal Region 可以由像素分割、区域检测、组件边界或用户指定区域产生。

### 2.3 Area Ratio

面积比例描述某个色调区域面积占分析范围总面积的比例。

设分析范围总面积为 \(A\)，某个色调区域的面积为 \(A_i\)，则：

\[
P_i=\frac{A_i}{A}\times100\%
\]

在完整且互斥的区域划分条件下：

\[
\sum_{i=1}^{n}P_i=100\%
\]

如果存在未分类区域、透明区域或不可见区域，必须单独记录其面积，不能强制归入已有色调类别。

### 2.4 Tonal Proportion Profile

Tonal Proportion Profile 是视觉对象的色调面积比例画像。

它描述：

- 各色调层次的面积比例；
- 主导色调层次；
- 层次之间的比例差异；
- 小面积强调区域；
- 未分类区域；
- 面积测量可信度。

### 2.5 Area Contribution

Area Contribution 表示某个视觉区域对整体色调面积结构的贡献。

其基础贡献由区域面积决定。

如果需要表达语义重要性或视觉显著性，必须建立独立的指标，不能直接改变几何面积。

---

## 3. 面积比例分析模型

### 3.1 核心分析维度

CUS 将色调面积比例划分为五个维度：

```text
Tonal Proportion
├── Area Measurement
├── Tonal Segmentation
├── Area Distribution
├── Dominance
└── Visual Contribution
```

| 维度 | 说明 |
|---|---|
| Area Measurement | 测量分析范围及区域面积 |
| Tonal Segmentation | 将视觉区域划分为不同色调层次 |
| Area Distribution | 计算不同层次的面积分布 |
| Dominance | 识别主导面积层次 |
| Visual Contribution | 分析区域对视觉结构的贡献 |

### 3.2 与其他色调维度的关系

| 维度 | 核心问题 | 主要数据 |
|---|---|---|
| Tonal Range | 明度跨度有多大？ | 明度边界 |
| Tonal Distribution | 明度如何分布？ | 明度样本及频率 |
| Tonal Proportion | 各明度层次占据多少面积？ | 空间区域及面积 |

三个维度相互补充，但不能相互替代。

例如：

- 一个页面可以具有较宽的明度跨度；
- 明度样本可以集中在中间调；
- 但页面的最大面积可能由暗色背景构成。

只有联合分析才能完整理解色调结构。

---

## 4. 分析范围与面积测量

### 4.1 Analysis Scope

每次分析必须指定空间范围。

建议支持：

- Full Object：整个对象；
- Viewport：可视视口；
- Region：指定区域；
- Component：组件范围；
- Content Area：内容区域；
- Custom Mask：自定义掩膜区域。

分析范围应具有稳定标识和明确边界。

### 4.2 面积测量方式

#### 4.2.1 像素面积

对于栅格图像，可以通过像素数量估算面积。

\[
A_i=N_i
\]

其中 \(N_i\) 是归属于第 \(i\) 个色调类别的有效像素数量。

当所有像素具有相同空间尺寸时，像素数量可以作为面积比例的计算基础。

#### 4.2.2 几何面积

对于矢量对象或 UI 区域，可以通过几何边界计算面积。

例如矩形区域：

\[
A=w\times h
\]

对于复杂区域，应采用对应几何算法计算其有效面积。

#### 4.2.3 归一化面积

不同对象的绝对尺寸可能不同，因此跨对象比较通常需要使用归一化比例：

\[
P_i=\frac{A_i}{A_{scope}}
\]

归一化面积比例不依赖对象的绝对分辨率，但依赖分析范围和区域划分规则。

### 4.3 可见面积与布局面积

UI 分析必须区分：

- Layout Area：布局占据的几何空间；
- Painted Area：实际绘制内容的空间；
- Visible Area：最终可见空间；
- Effective Area：根据指定分析规则确定的有效面积。

例如：

- 一个透明容器可能具有较大的布局面积，但没有自身绘制面积；
- 一个带圆角的卡片，其矩形边界面积不等于实际背景绘制面积；
- 一个被其他元素遮挡的区域，其布局面积不等于最终可见面积。

系统必须声明采用哪一种面积定义。

不得在同一结果中混用不同面积口径。

---

## 5. 色调区域划分

### 5.1 Tonal Segmentation

色调区域划分是将空间样本映射到明度类别的过程。

划分结果直接影响面积比例。

因此，分割规则必须显式定义并可重复执行。

### 5.2 明度分类策略

建议支持以下策略：

| 策略 | 说明 | 适用场景 |
|---|---|---|
| Fixed Threshold | 固定明度阈值 | 稳定规则比较 |
| Quantile Based | 按分位数划分 | 探索性分布分析 |
| Adaptive Threshold | 自适应阈值 | 内容变化较大的对象 |
| Cluster Based | 聚类分组 | 复杂图像 |
| Region Based | 按已有区域属性划分 | UI 组件分析 |
| User Defined | 用户自定义类别 | 专业分析 |

不同策略产生的比例不一定具有直接可比性。

### 5.3 固定阈值分类

当明度模型具有明确的标准化尺度时，可以设置明度区间。

例如：

| 类别 | 示例区间 |
|---|---|
| Shadow | 低明度区间 |
| Dark | 较低明度区间 |
| Midtone | 中间明度区间 |
| Light | 较高明度区间 |
| Highlight | 高明度区间 |

上述名称是分类语义，不代表统一的固定阈值。

具体边界必须由配置明确指定。

### 5.4 自适应分类

自适应分类可以根据对象本身的明度特征建立类别。

但自适应分类存在一个重要限制：

不同对象可能使用不同类别边界。

因此，不能直接将两个对象的自适应类别面积比例作为同一尺度比较。

如果需要跨对象比较，应提供统一参考分类，或者明确报告分类边界差异。

### 5.5 边界样本处理

当样本明度接近类别边界时，可能出现分类不稳定。

建议支持：

- 硬分类；
- 软分类；
- 边界不确定性记录。

软分类可以将样本贡献分配给多个类别，但必须保证贡献总量守恒。

\[
\sum_{j=1}^{k}w_{ij}=1
\]

其中 \(w_{ij}\) 表示样本 \(i\) 对类别 \(j\) 的归属权重。

软分类有助于减少阈值边界附近的突变，但不能被误认为真实空间区域已经发生分割。

---

## 6. 面积比例计算

### 6.1 基础计算

对于互斥的色调区域：

\[
P_i=\frac{A_i}{A_{scope}}
\]

其中：

- \(P_i\)：第 \(i\) 个色调层次面积比例；
- \(A_i\)：该层次的有效面积；
- \(A_{scope}\)：分析范围总面积。

如果采用百分数表达：

\[
P_i^{\%}=100P_i
\]

### 6.2 加权面积

当区域具有不同的测量有效性时，可以使用面积权重。

\[
A_i^{weighted}=\sum_{r\in R_i}A_r\cdot q_r
\]

其中 \(q_r\) 表示区域测量可信度或有效性权重。

需要注意：

- 可信度权重用于表达测量可靠性；
- 语义权重用于表达业务或设计意义；
- 显著性权重用于表达视觉注意力；
- 三者不是同一个概念。

不得将它们无说明地组合成一个所谓的面积值。

### 6.3 未分类面积

系统必须记录未分类区域。

\[
P_{unclassified}
=
\frac{A_{unclassified}}{A_{scope}}
\]

如果区域划分不完整：

\[
\sum_iP_i+P_{unclassified}=1
\]

如果还存在不适合纳入分析的无效区域，应进一步区分无效面积和未分类面积。

### 6.4 面积守恒

在完整、互斥的区域划分条件下：

\[
\sum_{i=1}^{n}A_i=A_{scope}
\]

如果区域存在重叠，应先定义重叠处理规则，不能重复累计同一空间面积。

面积守恒是面积比例分析的重要质量约束。

---

## 7. 主导层次与比例关系

### 7.1 Dominant Tonal Region

主导色调层次是占据最大有效面积的色调类别。

\[
D=\arg\max_i P_i
\]

主导层次只说明面积占比最大，不代表它一定是视觉焦点。

### 7.2 Dominance Strength

可以通过最大类别比例与次大类别比例的差值描述面积主导程度：

\[
S=P_{max}-P_{second}
\]

也可以使用比例：

\[
R=\frac{P_{max}}{P_{second}}
\]

但当次大类别面积接近零时，比例可能不稳定，因此必须处理零值和小样本情况。

### 7.3 Proportion Balance

比例平衡描述不同色调层次之间的面积分配情况。

可以分析：

- 是否由单一层次主导；
- 是否由两个主要层次构成；
- 是否由多个层次共同分担；
- 是否存在极小面积的辅助层次。

面积比例平衡不等于视觉平衡。

视觉平衡还涉及位置、形状、颜色、对比度和语义重要性。

### 7.4 Small Area Contribution

小面积区域可能具有重要视觉作用。

例如：

- 少量高亮文本；
- 关键操作按钮；
- 小面积品牌强调色；
- 状态指示符；
- 装饰性高光。

因此，面积比例分析必须保留小面积类别，不应为了简化结果而自动合并或删除。

---

## 8. 几何面积与视觉显著性

### 8.1 两种不同的度量

CUS 必须区分：

**Geometric Area**

描述空间占据比例。

**Visual Salience**

描述区域吸引视觉注意力的程度。

两者可能存在明显差异。

例如，一个面积很小但对比度很高的按钮，可能比大面积背景更容易吸引注意力。

### 8.2 视觉贡献模型

如果需要评价视觉贡献，可以独立建立：

- Area Contribution；
- Contrast Contribution；
- Position Contribution；
- Semantic Contribution；
- Salience Contribution。

这些指标可以共同参与视觉结构分析，但不能直接覆盖基础面积比例。

### 8.3 视觉贡献计算约束

如果系统提供综合视觉贡献分数，必须：

1. 明确各维度的含义；
2. 明确归一化方法；
3. 明确权重；
4. 保留各维度原始结果；
5. 解释评分的适用范围；
6. 避免将综合分数标记为实际面积比例。

本规范不冻结任何通用视觉显著性公式。

---

## 9. 特殊场景处理

### 9.1 透明区域

透明区域需要区分：

- 源对象自身的透明度；
- 与背景合成后的最终呈现；
- 是否参与分析范围；
- 是否计入有效面积。

如果分析最终视觉呈现，应先按照明确的合成上下文得到有效颜色，再执行明度分类。

如果分析源对象，则应保留透明度信息，不能假定其已经与某个背景合成。

### 9.2 渐变区域

渐变区域具有连续变化的明度。

处理时应：

- 保留局部明度变化；
- 使用空间采样计算面积；
- 允许多个明度类别共同覆盖渐变；
- 避免将整个渐变区域归入单一明度类别。

### 9.3 图片与纹理

对于图片和纹理：

- 按有效像素或指定空间采样测量；
- 记录采样分辨率；
- 保留纹理中的明度变化；
- 不因纹理复杂而自动合并所有局部层次。

### 9.4 阴影

阴影可能形成独立的暗部区域。

应区分：

- 阴影实际绘制区域；
- 阴影影响范围；
- 阴影透明度；
- 背景合成后的最终明度。

CSS 阴影的几何盒子不等于实际阴影绘制面积。

### 9.5 遮挡与裁剪

对于被遮挡或裁剪的区域，必须明确使用：

- 原始几何面积；
- 裁剪后的面积；
- 最终可见面积。

同一分析报告不得混用这些口径。

### 9.6 UI 页面

UI 页面建议区分：

- Background；
- Surface；
- Content；
- Text；
- Border；
- Overlay；
- Shadow；
- Accent Region。

这些是可选的语义区域分类，不应强制绑定固定明度类别。

同一种语义角色在不同主题或设计风格中可以具有不同明度。

---

## 10. 领域数据模型

### 10.1 TonalProportionAnalysis

表示一次完整的色调面积比例分析。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 分析标识 |
| visualObjectId | string | 目标视觉对象 |
| scope | AnalysisScope | 分析范围 |
| areaModel | string | 面积测量模型 |
| segmentation | TonalSegmentation | 色调分割规则 |
| regions | TonalAreaRegion[] | 色调区域集合 |
| proportions | TonalAreaProportion[] | 面积比例集合 |
| dominantRegion | string | 主导区域标识 |
| unclassifiedArea | AreaMeasurement | 未分类面积 |
| coverage | number | 有效覆盖率 |
| confidence | number | 分析置信度 |
| provenance | object | 数据来源及处理过程 |

### 10.2 TonalSegmentation

| 字段 | 类型 | 说明 |
|---|---|---|
| method | string | 分割方法 |
| lightnessModel | string | 明度模型 |
| boundaries | number[] | 类别边界 |
| categoryDefinitions | object[] | 类别定义 |
| boundaryPolicy | string | 边界处理策略 |
| version | string | 分割策略版本 |

### 10.3 TonalAreaRegion

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 区域标识 |
| bounds | object | 空间边界 |
| area | number | 区域面积 |
| areaUnit | string | 面积单位 |
| tonalCategory | string | 色调类别 |
| lightnessStatistics | object | 区域明度统计 |
| semanticRole | string | 可选语义角色 |
| visibility | string | 可见性状态 |
| confidence | number | 区域识别置信度 |

### 10.4 AreaMeasurement

| 字段 | 类型 | 说明 |
|---|---|---|
| value | number | 面积值 |
| unit | string | 面积单位 |
| method | string | 测量方式 |
| effective | boolean | 是否有效 |
| confidence | number | 测量置信度 |

### 10.5 TonalAreaProportion

| 字段 | 类型 | 说明 |
|---|---|---|
| category | string | 色调类别 |
| area | number | 类别面积 |
| ratio | number | 面积比例 |
| percentage | number | 百分比 |
| regionCount | number | 区域数量 |
| contribution | object | 可选视觉贡献分析 |

---

## 11. 分析流程

### 11.1 标准流程

```text
Input Visual Object
        ↓
Resolve Analysis Scope
        ↓
Resolve Area Measurement Model
        ↓
Extract Spatial Regions
        ↓
Resolve Visibility and Compositing
        ↓
Extract Lightness Values
        ↓
Apply Tonal Segmentation
        ↓
Measure Region Areas
        ↓
Calculate Area Proportions
        ↓
Validate Area Conservation
        ↓
Identify Dominant Tonal Regions
        ↓
Analyze Proportion Relationships
        ↓
Generate Tonal Proportion Report
```

### 11.2 分析结果要求

每次分析必须记录：

1. 分析对象；
2. 分析范围；
3. 面积测量方式；
4. 明度模型；
5. 色调分类策略；
6. 类别边界；
7. 区域面积；
8. 面积比例；
9. 未分类面积；
10. 面积守恒检查；
11. 主导层次；
12. 测量置信度及限制。

---

## 12. 与 Tonal Range 和 Tonal Distribution 的联合分析

### 12.1 三维度联合模型

CUS 的色调结构分析由三个相互独立的维度构成：

| 维度 | 关注对象 | 核心结果 |
|---|---|---|
| Tonal Range | 明度跨度 | 层次范围 |
| Tonal Distribution | 明度统计分布 | 分布形态 |
| Tonal Proportion | 空间区域面积 | 面积比例 |

### 12.2 典型分析场景

**场景 A：暗色背景主导**

- 明度跨度较宽；
- 分布存在多个峰值；
- 暗部面积占比较高；
- 少量亮部区域承担文本或操作信息。

**场景 B：中间调主导**

- 明度跨度适中；
- 明度分布集中于中间调；
- 中间调区域占据主要面积；
- 暗部和亮部用于辅助层次表达。

**场景 C：大面积亮色背景**

- 亮部面积占比较高；
- 少量暗部形成文字和边界；
- 明度分布可能具有两个明显聚集区；
- 小面积暗色区域可能具有较高语义重要性。

这些场景仅用于说明三个维度的互补关系，不构成固定风格模板。

### 12.3 综合分析原则

CUS 不应将三个维度简单相加为一个未经解释的色调分数。

应保留各维度的独立结果，并根据具体分析任务进行联合解释。

---

## 13. 分析结果解释

### 13.1 面积结构描述

建议支持以下描述标签：

| 标签 | 含义 |
|---|---|
| Dark Dominant | 暗部占据主要面积 |
| Midtone Dominant | 中间调占据主要面积 |
| Bright Dominant | 亮部占据主要面积 |
| Balanced Proportion | 多个层次面积较为接近 |
| Highly Concentrated | 面积高度集中于少数层次 |
| Distributed Proportion | 面积分配较分散 |
| Small Highlight Region | 存在小面积亮部区域 |
| Small Shadow Region | 存在小面积暗部区域 |
| Unclassified Area Present | 存在未分类面积 |
| Indeterminate | 无法可靠确定 |

这些标签用于描述结构，不直接代表审美评价。

### 13.2 解释边界

不得仅凭面积比例推断：

- 页面是否美观；
- 页面是否具有良好视觉平衡；
- 颜色是否协调；
- 品牌表达是否正确；
- 文字是否易读；
- 交互状态是否清晰。

这些问题需要结合颜色关系、语义、对比度、位置和交互上下文进一步分析。

---

## 14. 分布比较与比例比较

### 14.1 比较前提

两个对象进行面积比例比较时，必须检查：

- 分析范围是否具有可比性；
- 面积测量模型是否一致；
- 明度模型是否一致；
- 色调分类边界是否一致；
- 可见性处理是否一致；
- 未分类区域处理是否一致。

### 14.2 比例差异

对于相同类别：

\[
\Delta P_i=P_i^{target}-P_i^{reference}
\]

结果应同时支持：

- 绝对比例差；
- 相对变化；
- 类别面积变化。

当参考比例为零时，相对变化可能没有定义，应返回适当状态，而不是生成无穷大或任意数值。

### 14.3 面积比例距离

可以使用适合概率分布的距离方法比较类别比例。

例如：

- Total Variation Distance；
- Jensen-Shannon Divergence；
- 其他适用的分布差异指标。

必须记录类别对齐方式、归一化策略和算法定义。

不同指标不能直接混合为一个没有明确含义的差异值。

### 14.4 跨对象比较

跨对象比较应优先使用统一类别边界。

如果对象使用不同自适应类别，必须先建立明确的类别映射，或者声明不可直接比较。

---

## 15. API 设计

以下为目标 API 设计，不代表当前仓库已经实现。

### 15.1 分析请求

```ts
interface TonalProportionRequest {
  visualObject: VisualObject;

  scope: AnalysisScope;

  areaMeasurement: {
    model: string;
    visibilityPolicy: string;
    compositingPolicy?: string;
  };

  segmentation: {
    method: string;
    lightnessModel: string;
    boundaries?: number[];
    parameters?: Record<string, unknown>;
  };

  options: {
    calculateDominance: boolean;
    calculateAreaConservation: boolean;
    includeUnclassified: boolean;
    analyzeVisualContribution: boolean;
  };
}
```

### 15.2 分析接口

```ts
interface TonalProportionAnalyzer {
  analyze(
    request: TonalProportionRequest
  ): TonalProportionAnalysis;
}
```

### 15.3 比较接口

```ts
interface TonalProportionComparison {
  reference: TonalProportionAnalysis;
  target: TonalProportionAnalysis;

  compatibility: {
    comparable: boolean;
    reasons: string[];
  };

  differences: {
    categoryDifferences: object[];
    dominanceChanged: boolean;
    totalVariation?: number;
    divergence?: number;
  };
}
```

### 15.4 API 约束

- 分析范围必须明确；
- 面积测量模型必须明确；
- 色调分割策略必须明确；
- 未分类面积必须可见；
- 面积守恒必须验证；
- 不得将显著性权重写入基础面积比例；
- 不得将不同测量口径的结果直接比较。

---

## 16. 可视化规范

### 16.1 色调面积比例图

建议使用：

- 堆叠面积图；
- 比例条形图；
- 分层色调图；
- 区域覆盖图。

图表必须能够表达类别比例和类别边界。

### 16.2 空间区域映射

对于具有空间信息的对象，应支持：

- 色调区域着色；
- 区域边界显示；
- 面积比例标注；
- 未分类区域标识；
- 区域与类别联动。

### 16.3 三维度联动视图

Studio 可以将三个色调维度放在同一分析界面：

- Range：明度范围；
- Distribution：明度直方图；
- Proportion：空间面积比例。

三者应共享分析对象和必要的上下文，但保留各自独立的统计定义。

### 16.4 小面积区域

可视化不能因为区域面积较小就自动隐藏。

应支持：

- 最小区域标注；
- 局部放大；
- 交互查看；
- 区域列表；
- 面积比例精确值。

---

## 17. 测试与验收

### 17.1 面积测量测试

覆盖：

- 完整矩形区域；
- 不规则区域；
- 多个互斥区域；
- 重叠区域；
- 遮挡区域；
- 裁剪区域；
- 透明区域；
- 渐变区域。

### 17.2 分割测试

覆盖：

- 固定阈值；
- 分位数划分；
- 自适应划分；
- 聚类划分；
- 用户自定义划分；
- 边界样本；
- 软分类。

### 17.3 面积比例测试

必须验证：

- 比例计算正确；
- 归一化正确；
- 面积守恒；
- 未分类面积正确；
- 重叠区域处理正确；
- 小面积区域不会被静默丢弃。

### 17.4 比较测试

覆盖：

- 相同分类规则；
- 不同分类规则；
- 不同面积测量模型；
- 不同分析范围；
- 不同未分类比例；
- 不同区域识别置信度。

### 17.5 验收标准

实现必须能够：

1. 明确指定空间分析范围；
2. 支持多种面积测量方式；
3. 支持多种色调区域划分策略；
4. 计算不同层次的面积比例；
5. 识别主导色调层次；
6. 记录未分类面积；
7. 执行面积守恒验证；
8. 保留小面积区域；
9. 区分面积与视觉显著性；
10. 支持兼容性检查和比例比较。

---

## 18. 实施阶段

### Phase 1：基础面积比例

- 分析范围定义；
- 像素面积测量；
- 几何面积测量；
- 基础色调分类；
- 面积比例计算；
- 面积守恒验证。

### Phase 2：复杂区域处理

- 不规则区域；
- 重叠区域；
- 遮挡与裁剪；
- 透明区域；
- 渐变与纹理；
- 未分类面积管理。

### Phase 3：比例结构分析

- 主导层次识别；
- 面积比例关系；
- 小面积区域识别；
- 区域贡献分析；
- 跨对象比例比较。

### Phase 4：Studio 集成

- 色调区域映射；
- 面积比例可视化；
- Range / Distribution / Proportion 联动；
- UI 组件区域分析；
- 结构化分析报告。

---

## 19. 包职责映射

以下为目标职责划分，不代表当前仓库已经实现全部能力。

| 包 | 目标职责 |
|---|---|
| core | Tonal Proportion 领域模型 |
| color-engine | 明度提取和颜色样本支持 |
| theme-engine | 主题及页面色调比例分析 |
| palette-engine | 调色板明度类别比例分析 |
| validation | 面积结构和比例约束验证 |
| studio | 空间区域、面积比例及联动视图 |

### 19.1 领域边界

- 面积测量不应依赖 Studio。
- 色调分割不应混入主题业务规则。
- 视觉显著性不应覆盖几何面积。
- 面积比例分析不应重复实现颜色空间转换。
- 面积比例分析不应替代明度分布分析。

---

## 20. 冻结的设计原则

本规范确立以下原则：

1. **Tonal Proportion 描述不同色调层次的空间面积比例。**
2. **面积测量必须具有明确的空间范围和测量口径。**
3. **色调分割规则必须显式声明。**
4. **不同类别面积比例必须满足面积守恒约束，或明确记录未分类区域。**
5. **几何面积、语义权重和视觉显著性必须分离。**
6. **小面积区域不能因面积较小而自动丢弃。**
7. **自适应分类结果不能未经对齐直接跨对象比较。**
8. **面积比例不等于视觉平衡或审美质量。**
9. **Tonal Range、Tonal Distribution 和 Tonal Proportion 必须保持独立定义。**

最终设计原则：

**Understand How Much Space Each Tonal Layer Occupies, and How Those Proportions Shape Visual Structure.**

理解每个色调层次占据多少空间，以及这些比例如何共同塑造视觉结构。

---

## 21. 后续规范

| 编号 | 规范名称 | 主要任务 |
|---|---|---|
| CUS-02-01 | 色调理论与领域模型规范 | 建立色调结构基础领域模型 |
| CUS-02-02 | 色调层次跨度分析规范 | 定义明暗范围和有效跨度分析 |
| CUS-02-03 | 色调层次分布分析规范 | 定义明度分布、聚集和连续性分析 |
| CUS-02-04 | 色调层次面积比例分析规范 | 定义不同明暗层次的空间面积比例 |
| CUS-02-05 | UI 视觉层级与色调映射规范 | 将色调结构应用于 UI 视觉层级和主题映射 |