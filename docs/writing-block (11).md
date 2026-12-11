# CUS-02-03 色调层次分布分析规范

- **规范编号**：CUS-02-03
- **规范名称**：色调层次分布分析规范
- **英文名称**：Tonal Distribution Analysis Specification
- **所属系列**：CUS-02 Tonal Structure
- **版本**：1.0.0
- **状态**：Proposed
- **规范类型**：分析算法规范 / 色调结构子领域规范
- **适用范围**：图像分析、UI 视觉分析、调色板分析、主题分析、视觉层次评价

---

## 1. 概述

### 1.1 编写目的

建立 CUS 对色调层次分布（Tonal Distribution）的统一定义、分析维度、统计方法、数据模型和结果表达方式。

层次分布是色调结构的第二个核心维度，用于描述视觉对象内部不同明度值的分布形态。

本规范重点解决：

1. 明度样本主要集中在哪些区域？
2. 明度分布是否具有明显的峰值？
3. 分布是否偏向亮部、暗部或中间调？
4. 明度变化是连续的还是呈现明显断层？
5. 是否存在多个相对独立的明度聚集区？
6. 如何区分明度统计分布与空间面积比例？
7. 如何根据分布特征解释整体色调结构？

### 1.2 核心定义

**色调层次分布（Tonal Distribution）是视觉对象中明度数据在指定明度范围内的统计组织形态，描述明度样本的集中程度、峰值结构、偏态、离散程度及连续性。**

它回答的是：

- 明度主要出现在哪里；
- 明度值如何聚集；
- 不同明度区间之间如何过渡；
- 明度分布是否具有明显结构。

### 1.3 核心原则

1. Distribution Describes the Shape of Lightness Data.
2. Peaks Reveal Tonal Concentration.
3. Continuity Must Be Evaluated Separately.
4. Statistical Distribution Is Not Spatial Structure.
5. Sampling Strategy Changes Distribution Results.
6. Distribution Must Be Interpreted with Tonal Range and Proportion.

---

## 2. 领域概念

### 2.1 Lightness Distribution

明度分布是明度样本在指定数值范围内的统计分布。

设明度样本集合为：

\[
L=\{L_1,L_2,\ldots,L_n\}
\]

每个样本代表一个明度观测值。

分析目标是理解这些样本在明度轴上的分布形态，而不是仅计算最大值、最小值或平均值。

### 2.2 Distribution Frequency

分布频率描述某个明度区间内出现的样本数量或相对频率。

将明度范围划分为若干区间：

\[
B=\{B_1,B_2,\ldots,B_k\}
\]

第 \(j\) 个区间的样本数量为：

\[
n_j = \#\{L_i \mid L_i \in B_j\}
\]

相对频率为：

\[
f_j=\frac{n_j}{n}
\]

满足：

\[
\sum_{j=1}^{k}f_j=1
\]

这里的频率取决于样本采集策略。

如果样本来自图像全部有效像素，那么频率通常与像素面积比例相关；如果样本来自区域抽样、语义抽样或均匀抽样，则不能直接解释为视觉面积比例。

### 2.3 Distribution Shape

分布形态描述明度数据的整体统计特征。

包括：

- 集中程度；
- 分布峰值；
- 偏态；
- 离散程度；
- 尾部特征；
- 多峰结构；
- 连续性。

### 2.4 Tonal Peak

色调峰值是明度分布中具有较高样本密度的局部区域。

峰值可能表示：

- 大面积区域使用相近明度；
- 多个视觉区域具有相近的明度；
- 视觉对象存在明显的明度聚集；
- 采样策略造成的统计集中。

峰值本身不能直接解释为一个独立的视觉层次或语义区域。

### 2.5 Tonal Valley

色调低谷是两个相对高密度明度区域之间的低密度区域。

低谷可以作为识别明度分布分组的参考，但不能单独证明两个区域在空间上彼此分离。

### 2.6 Distribution Continuity

分布连续性描述明度数据在数值范围内是否形成连续或近似连续的分布。

它主要关注：

- 明度区间是否存在明显空缺；
- 相邻明度区间之间是否存在显著频率变化；
- 分布是否由多个分离的聚集区构成；
- 是否存在明显的明度断层。

统计连续性不等于空间连续性。

---

## 3. 层次分布的分析维度

CUS 将层次分布划分为六个主要分析维度。

```text
Tonal Distribution
├── Frequency
├── Concentration
├── Peak Structure
├── Skewness
├── Dispersion
└── Continuity
```

### 3.1 Frequency：分布频率

描述明度样本在不同明度区间中的出现情况。

主要分析：

- 各区间样本数量；
- 各区间相对频率；
- 主要明度区间；
- 低频明度区间；
- 明度分布覆盖情况。

频率统计必须声明区间划分方式和采样策略。

### 3.2 Concentration：集中程度

描述明度样本是否集中于较窄的明度范围。

例如：

- 样本集中在中间调；
- 样本集中在暗部；
- 样本集中在亮部；
- 样本分布相对均匀；
- 样本集中于多个不同区域。

集中程度不能只通过平均值判断。

### 3.3 Peak Structure：峰值结构

描述明度分布中局部高密度区域的数量、位置和显著程度。

主要类型：

| 类型 | 含义 |
|---|---|
| Single Peak | 单峰分布 |
| Multiple Peaks | 多峰分布 |
| Broad Peak | 宽峰分布 |
| Flat Distribution | 峰值不明显 |
| Indeterminate | 无法可靠识别 |

峰值数量受到直方图区间宽度、平滑方法和样本量影响。

因此，峰值识别结果必须记录算法参数。

### 3.4 Skewness：偏态

偏态描述明度分布相对于中心位置的不对称程度。

可以辅助判断：

- 明度是否主要集中于暗部；
- 明度是否主要集中于亮部；
- 分布尾部是否向某一侧延伸。

偏态的正负方向必须遵循具体统计实现的定义。

报告中应使用明确的文字描述，例如：

- Brightness-side tail；
- Darkness-side tail；
- Approximately symmetric。

不得只输出一个偏态数值而不解释其方向语义。

### 3.5 Dispersion：离散程度

离散程度描述明度样本围绕中心位置的分散情况。

可使用：

- 方差；
- 标准差；
- 四分位距；
- 中位绝对偏差；
- 其他稳健统计量。

不同统计量具有不同的异常值敏感性。

应根据样本特征选择，不得默认单一统计量适用于所有对象。

### 3.6 Continuity：连续性

连续性描述明度分布在数值轴上的连续程度。

重点识别：

- 明度区间空缺；
- 局部低频区域；
- 明度断层；
- 多个分离的分布区域；
- 由采样或量化造成的离散现象。

连续性分析必须考虑采样精度、量化精度和统计区间设置。

---

## 4. 分布统计基础

### 4.1 明度直方图

明度直方图是 CUS 的基础分布表达方式。

将明度范围划分为 \(k\) 个区间：

\[
B_1,B_2,\ldots,B_k
\]

计算各区间的样本数量：

\[
H_j = n_j
\]

归一化频率：

\[
f_j=\frac{H_j}{\sum_{i=1}^{k}H_i}
\]

直方图可以帮助识别：

- 主要明度集中区域；
- 局部峰值；
- 明度低谷；
- 明度分布的整体趋势。

### 4.2 区间划分策略

区间划分方式会影响直方图形态。

CUS 应支持可配置的区间策略：

- Fixed Width：固定区间宽度；
- Fixed Count：固定区间数量；
- Quantile Based：基于分位数划分；
- Adaptive Binning：自适应区间划分。

不同策略不能在没有说明的情况下直接比较结果。

对于跨对象比较，必须使用兼容的明度尺度和区间配置，或提供明确的标准化比较方法。

### 4.3 平滑分布估计

在适当情况下，可以使用核密度估计等方法辅助观察连续分布。

但平滑结果依赖：

- 核函数；
- 带宽；
- 样本数量；
- 边界处理；
- 明度尺度。

平滑曲线属于估计结果，不是原始样本的真实分布。

必须保留原始直方图或样本统计作为依据。

### 4.4 样本量约束

样本数量不足时：

- 峰值识别可能不稳定；
- 分布形态可能受到少量样本影响；
- 平滑估计可能产生误导；
- 偏态和离散程度可能缺乏代表性。

系统应能够表达样本不足，而不是强制给出确定的分布分类。

---

## 5. 集中程度分析

### 5.1 基础统计量

建议提供以下统计量：

**均值**

\[
\mu=\frac{1}{n}\sum_{i=1}^{n}L_i
\]

**中位数**

\[
Median(L)
\]

**方差**

\[
\sigma^2=
\frac{1}{n}
\sum_{i=1}^{n}(L_i-\mu)^2
\]

**标准差**

\[
\sigma=\sqrt{\sigma^2}
\]

**四分位距**

\[
IQR=Q_{0.75}-Q_{0.25}
\]

以上统计量分别描述中心位置和离散程度。

其中，均值和方差对极端样本较敏感；中位数和四分位距通常具有更好的稳健性。

### 5.2 集中程度解释

CUS 可以结合多个统计量判断分布集中程度。

例如：

- 标准差较小且四分位距较小，可能表示明度集中；
- 标准差较大且有效范围较宽，可能表示明度分散；
- 标准差较大但四分位距较小，可能表示主体集中而尾部存在极端值；
- 多峰分布可能具有较大的总体离散程度，但各局部峰值内部仍然高度集中。

不得使用单一标准差直接判断分布结构。

### 5.3 集中区间

系统应能够识别主要集中区间。

可以使用：

- 中心分位数区间；
- 指定明度范围；
- 直方图主要峰值区间；
- 用户定义的明度区间。

集中区间必须记录确定方式。

---

## 6. 峰值结构分析

### 6.1 峰值识别

峰值识别可以基于：

- 直方图局部极大值；
- 平滑密度曲线；
- 局部密度比较；
- 多峰统计模型。

不同算法产生的峰值数量可能不同。

因此，峰值结果必须保留算法及参数。

### 6.2 峰值属性

每个峰值建议记录：

| 字段 | 说明 |
|---|---|
| position | 峰值所在明度 |
| density | 峰值密度 |
| prominence | 峰值显著性 |
| width | 峰值宽度 |
| lowerBoundary | 峰值左侧边界 |
| upperBoundary | 峰值右侧边界 |
| confidence | 识别置信度 |

### 6.3 单峰分布

单峰分布表示明度样本主要集中于一个高密度区域。

它可能表现为：

- 集中于暗部；
- 集中于中间调；
- 集中于亮部；
- 宽范围内的平缓单峰。

单峰分布并不意味着视觉对象只有一个色调层次。

### 6.4 多峰分布

多峰分布表示明度数据中存在多个相对明显的聚集区。

可能原因：

- 页面包含不同明度的区域；
- 图像具有明显的明暗分区；
- UI 中背景、表面和文本形成多个明度群；
- 视觉对象包含不同光照或材质区域。

多峰分布不能自动解释为多个空间上独立的区域。

需要结合 VisualRegion 和 TonalRegion 进一步判断。

### 6.5 平坦分布

当明度样本在较大范围内分散，且不存在明显局部峰值时，可以将其描述为平坦或峰值不显著的分布。

但平坦分布不代表层次均匀，也不代表视觉结构良好。

---

## 7. 偏态与尾部分析

### 7.1 偏态

偏态用于描述分布相对于中心位置的不对称程度。

常见统计表达：

\[
Skewness =
\frac{
\frac{1}{n}\sum_{i=1}^{n}(L_i-\mu)^3
}{
\sigma^3
}
\]

该表达使用总体矩形式定义。

如果采用样本偏态修正公式，必须记录实现约定。

### 7.2 尾部分析

尾部分析用于识别少量明度样本向某一方向延伸的情况。

需要区分：

- 亮度侧长尾；
- 暗度侧长尾；
- 双侧长尾；
- 尾部不明显。

尾部样本可能来自：

- 小面积高光；
- 深色文本；
- 阴影；
- 边框；
- 局部装饰；
- 异常采样。

尾部不能简单视为噪声。

### 7.3 偏态与视觉解释

偏态只能描述统计形态。

例如，亮度侧长尾可能意味着少量高明度样本远离主体分布，但不能据此认定这些样本具有视觉强调作用。

需要进一步结合区域面积和语义角色进行解释。

---

## 8. 连续性与断层分析

### 8.1 连续性定义

CUS 将明度分布连续性定义为：

**明度样本在指定分析范围内形成连续或近似连续统计覆盖的程度。**

连续性是统计分布属性，不等同于视觉区域之间的空间连续性。

### 8.2 空缺区间

空缺区间是指定明度区间中没有有效样本的区域。

系统应记录：

- 空缺区间起点；
- 空缺区间终点；
- 空缺宽度；
- 周围明度密度；
- 样本数量；
- 区间划分策略。

### 8.3 明度断层

明度断层是相邻明度区间之间出现显著分布变化的情况。

需要区分：

- 真实设计产生的明度分区；
- 渐变或图像量化造成的分布变化；
- 样本采集不足产生的假性断层；
- 直方图区间划分导致的统计假象。

不能将所有低频区间都解释为断层。

### 8.4 连续性分析方法

可以组合以下方法：

- 空缺区间检测；
- 相邻区间频率变化；
- 分布平滑度；
- 峰谷显著性；
- 明度样本间隔统计。

不同方法的结果应分别记录，不得将其合并成没有明确含义的连续性分数。

---

## 9. 分布与空间结构的区别

### 9.1 统计分布不表达空间位置

直方图只表达明度样本在数值轴上的分布。

它无法直接回答：

- 暗部位于页面哪个位置；
- 亮部是否集中在主体内容；
- 两个相同明度的区域是否相邻；
- 不同明度区域是否具有组件语义；
- 明暗层次是否形成空间分组。

### 9.2 相同分布，不同空间组织

两个页面可能具有相同的明度直方图，但空间组织完全不同。

例如：

- 页面 A：暗色区域集中在底部；
- 页面 B：暗色区域均匀分布在整个页面。

如果两者具有相同的明度样本数量，其直方图可能完全相同。

因此，分布分析必须与区域识别和空间关系分析结合。

### 9.3 分布与面积比例

当使用完整像素采样时，明度频率可以近似反映对应明度样本的像素面积占比。

但是：

- 区域均匀抽样不等于像素面积抽样；
- 语义加权不等于几何面积；
- 视觉显著性权重不等于面积比例；
- 明度直方图区间不一定等同于设计人员定义的色调层次。

因此，CUS 必须明确分布统计中的权重语义。

CUS-02-04 将进一步建立明确的空间面积比例模型。

---

## 10. 采样与权重策略

### 10.1 采样模式

CUS 应支持以下采样模式：

| 模式 | 说明 | 适用场景 |
|---|---|---|
| Pixel Sampling | 按有效像素采样 | 图像整体分布 |
| Uniform Sampling | 对区域均匀采样 | 多区域比较 |
| Region Sampling | 按视觉区域采样 | UI 页面分析 |
| Semantic Sampling | 按语义区域采样 | 组件和主题分析 |
| Weighted Sampling | 按指定权重采样 | 任务相关评价 |

### 10.2 权重定义

设明度样本为 \(L_i\)，权重为 \(w_i\)。

加权相对频率：

\[
f_j^{w}
=
\frac{
\sum_{i:L_i\in B_j}w_i
}{
\sum_{i=1}^{n}w_i
}
\]

权重必须具有明确含义。

建议区分：

- areaWeight；
- semanticWeight；
- salienceWeight；
- customWeight。

不同权重不能未经定义直接相加或相乘。

### 10.3 结果可比性

不同采样模式产生的分布结果不一定可直接比较。

比较时必须检查：

- 明度模型是否一致；
- 明度尺度是否一致；
- 采样策略是否兼容；
- 权重语义是否一致；
- 区间划分是否兼容；
- 样本覆盖率是否足够。

不满足条件时应返回不可直接比较的说明。

---

## 11. 领域数据模型

### 11.1 TonalDistributionAnalysis

表示一次完整的层次分布分析。

建议字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 分析标识 |
| visualObjectId | string | 目标对象 |
| scope | AnalysisScope | 分析范围 |
| lightnessModel | string | 明度模型 |
| samplingStrategy | object | 采样策略 |
| histogram | TonalHistogram | 明度直方图 |
| concentration | DistributionConcentration | 集中程度 |
| peaks | TonalPeak[] | 峰值集合 |
| skewness | SkewnessAnalysis | 偏态分析 |
| dispersion | DispersionAnalysis | 离散程度 |
| continuity | ContinuityAnalysis | 连续性分析 |
| confidence | number | 分析置信度 |
| metadata | object | 分析元数据 |

### 11.2 TonalHistogram

| 字段 | 类型 | 说明 |
|---|---|---|
| bins | HistogramBin[] | 明度区间 |
| binningMethod | string | 区间划分方式 |
| sampleCount | number | 样本数量 |
| validCount | number | 有效样本数量 |
| normalized | boolean | 是否归一化 |
| weightingMethod | string | 权重方法 |

### 11.3 HistogramBin

| 字段 | 类型 | 说明 |
|---|---|---|
| lowerBound | number | 区间下界 |
| upperBound | number | 区间上界 |
| count | number | 样本数量 |
| frequency | number | 相对频率 |
| weightedFrequency | number | 加权频率 |
| density | number | 频率密度 |

### 11.4 DistributionConcentration

| 字段 | 类型 | 说明 |
|---|---|---|
| mean | number | 均值 |
| median | number | 中位数 |
| standardDeviation | number | 标准差 |
| interquartileRange | number | 四分位距 |
| concentrationIntervals | object[] | 集中区间 |
| method | string | 分析方法 |

### 11.5 TonalPeak

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 峰值标识 |
| position | number | 峰值位置 |
| density | number | 峰值密度 |
| prominence | number | 峰值显著性 |
| width | number | 峰值宽度 |
| lowerBoundary | number | 峰值下界 |
| upperBoundary | number | 峰值上界 |
| confidence | number | 置信度 |

### 11.6 SkewnessAnalysis

| 字段 | 类型 | 说明 |
|---|---|---|
| value | number | 偏态值 |
| direction | enum | left / right / symmetric / indeterminate |
| method | string | 计算方法 |
| interpretation | string | 解释说明 |

方向定义必须与所采用的明度坐标方向保持一致。

### 11.7 DispersionAnalysis

| 字段 | 类型 | 说明 |
|---|---|---|
| variance | number | 方差 |
| standardDeviation | number | 标准差 |
| interquartileRange | number | 四分位距 |
| medianAbsoluteDeviation | number | 中位绝对偏差 |
| method | string[] | 使用的统计方法 |

### 11.8 ContinuityAnalysis

| 字段 | 类型 | 说明 |
|---|---|---|
| gaps | object[] | 空缺区间 |
| valleys | object[] | 分布低谷 |
| discontinuities | object[] | 疑似断层 |
| coverage | number | 明度覆盖率 |
| method | string[] | 分析方法 |
| confidence | number | 置信度 |

---

## 12. 分析流程

### 12.1 标准流程

```text
Input Visual Object
        ↓
Resolve Analysis Scope
        ↓
Collect Color Samples
        ↓
Resolve Lightness Model
        ↓
Extract Lightness Values
        ↓
Validate Samples
        ↓
Resolve Sampling and Weighting
        ↓
Build Histogram
        ↓
Analyze Concentration
        ↓
Detect Peaks and Valleys
        ↓
Analyze Skewness and Dispersion
        ↓
Analyze Distribution Continuity
        ↓
Generate Distribution Findings
        ↓
Produce Tonal Distribution Report
```

### 12.2 分析结果组织

分析结果至少包含：

1. 原始样本统计；
2. 明度直方图；
3. 主要集中区间；
4. 峰值结构；
5. 偏态分析；
6. 离散程度；
7. 连续性分析；
8. 采样和权重说明；
9. 不确定性及限制。

### 12.3 与跨度分析联动

层次分布分析应引用 CUS-02-02 的跨度分析结果。

通过联合观察：

- 理论跨度；
- 有效跨度；
- 主要跨度；
- 明度分布；
- 分布峰值；
- 明度空缺；

可以解释整体明度范围内部的组织方式。

但两个分析引擎应保持独立。

---

## 13. 分析结果解释

### 13.1 分布描述类型

建议使用以下描述标签：

| 标签 | 含义 |
|---|---|
| Dark Concentrated | 主要集中于暗部 |
| Midtone Concentrated | 主要集中于中间调 |
| Bright Concentrated | 主要集中于亮部 |
| Broad Distribution | 分布范围较广 |
| Narrow Distribution | 分布范围较集中 |
| Single Peak | 单峰结构 |
| Multi Peak | 多峰结构 |
| Approximately Uniform | 近似均匀分布 |
| Asymmetric | 非对称分布 |
| Discontinuous | 存在明显分布空缺 |
| Indeterminate | 无法可靠确定 |

标签可以组合使用。

例如：

- Midtone Concentrated + Single Peak；
- Dark Concentrated + Bright-side Tail；
- Broad Distribution + Multi Peak。

标签用于描述数据特征，不直接表示设计优劣。

### 13.2 不得进行的推断

系统不得仅凭分布标签推断：

- 设计是否高级；
- 页面是否具有足够视觉层次；
- 主题是否符合品牌风格；
- 明度分布是否满足可访问性；
- 颜色是否具有良好协调性。

这些判断需要其他分析维度提供证据。

### 13.3 分析发现

每项发现必须提供：

- 发现类型；
- 目标明度区间；
- 对应统计证据；
- 使用的算法和参数；
- 置信度；
- 解释限制。

---

## 14. API 设计

以下接口为目标设计，不代表当前仓库已经实现。

### 14.1 分析请求

```ts
interface TonalDistributionRequest {
  visualObject: VisualObject;
  scope: AnalysisScope;

  lightnessModel: string;

  sampling: {
    method: string;
    weightingMethod?: string;
    parameters?: Record<string, unknown>;
  };

  histogram: {
    binningMethod: string;
    binCount?: number;
    parameters?: Record<string, number>;
  };

  analysisOptions: {
    concentration: boolean;
    peakDetection: boolean;
    skewness: boolean;
    dispersion: boolean;
    continuity: boolean;
  };
}
```

### 14.2 分析接口

```ts
interface TonalDistributionAnalyzer {
  analyze(
    request: TonalDistributionRequest
  ): TonalDistributionAnalysis;
}
```

### 14.3 比较接口

```ts
interface TonalDistributionComparison {
  reference: TonalDistributionAnalysis;
  target: TonalDistributionAnalysis;

  compatibility: {
    comparable: boolean;
    reasons: string[];
  };

  differences: {
    histogramDifference?: number;
    concentrationDifference?: object;
    peakStructureDifference?: object;
    skewnessDifference?: number;
    dispersionDifference?: object;
    continuityDifference?: object;
  };
}
```

### 14.4 API 约束

- 明度模型必须显式声明；
- 采样策略必须显式声明；
- 权重语义必须明确；
- 直方图区间策略必须记录；
- 峰值算法必须记录版本和参数；
- 不允许静默忽略无效样本；
- 不允许把统计频率自动解释为面积比例；
- 不允许将分布特征直接转换为风格结论。

---

## 15. 可视化规范

### 15.1 明度分布直方图

必须能够展示：

- 明度横轴；
- 样本频率纵轴；
- 明度区间；
- 分布峰值；
- 低谷；
- 集中区间；
- 理论跨度和有效跨度边界。

### 15.2 分布密度曲线

可以提供平滑分布曲线作为辅助观察。

应允许用户查看：

- 原始直方图；
- 平滑曲线；
- 峰值位置；
- 平滑参数；
- 不同采样策略的结果。

不得只展示平滑曲线而隐藏原始统计结果。

### 15.3 多峰结构展示

应能够标识多个峰值及其区间。

用户应能够：

- 查看峰值位置；
- 查看峰值宽度；
- 查看峰值显著性；
- 定位相关视觉区域；
- 比较不同对象的峰值结构。

### 15.4 区域联动

当分析对象包含空间区域信息时，应支持从明度分布中的峰值或区间定位到对应视觉区域。

如果无法建立可靠的空间映射，应明确显示无法定位，而不是生成虚假的区域关联。

---

## 16. 测试与验收

### 16.1 基础分布测试

必须覆盖：

- 单一明度值；
- 均匀分布；
- 单峰分布；
- 双峰分布；
- 多峰分布；
- 左偏分布；
- 右偏分布；
- 明显长尾；
- 存在空缺区间的分布。

### 16.2 统计计算测试

必须验证：

- 直方图样本数量与输入样本一致；
- 归一化频率之和符合预期；
- 加权频率计算正确；
- 均值和中位数计算正确；
- 方差及标准差计算正确；
- 四分位距计算正确；
- 偏态方向解释一致。

### 16.3 峰值测试

必须覆盖：

- 单峰识别；
- 多峰识别；
- 宽峰；
- 平缓分布；
- 峰值距离较近；
- 峰值显著性不足；
- 不同区间划分下的峰值变化；
- 不同平滑参数下的峰值变化。

### 16.4 连续性测试

必须覆盖：

- 完全连续的样本；
- 存在空缺区间的样本；
- 存在多个分离聚集区的样本；
- 量化造成的离散分布；
- 采样不足造成的假性空缺；
- 不同直方图区间策略的影响。

### 16.5 采样测试

必须验证：

- Pixel Sampling；
- Uniform Sampling；
- Region Sampling；
- Semantic Sampling；
- Weighted Sampling。

不同采样方式产生的结果应能够明确区分。

### 16.6 验收标准

实现必须能够：

1. 生成明度直方图；
2. 计算相对频率；
3. 分析集中程度；
4. 识别峰值和低谷；
5. 分析偏态和离散程度；
6. 分析明度连续性；
7. 记录采样和权重策略；
8. 识别分布分析的不确定性；
9. 支持不同对象的兼容性比较；
10. 区分统计分布与空间面积比例。

---

## 17. 实施阶段

### Phase 1：基础统计分布

- 明度样本接口；
- 直方图生成；
- 区间划分策略；
- 相对频率计算；
- 基础统计量。

### Phase 2：分布形态分析

- 集中程度分析；
- 峰值和低谷识别；
- 偏态计算；
- 离散程度分析；
- 结果解释模型。

### Phase 3：连续性分析

- 明度空缺检测；
- 分布断层分析；
- 多峰结构分析；
- 采样敏感性分析；
- 结果置信度。

### Phase 4：空间联动和比较

- 分布区间与视觉区域关联；
- 多对象分布比较；
- 不同采样策略比较；
- 明度分布可视化；
- 结构化分析报告。

---

## 18. 包职责映射

以下为目标职责划分，不代表当前仓库已经实现全部能力。

| 包 | 目标职责 |
|---|---|
| color-engine | 明度提取及基础统计支持 |
| core | 分布分析领域模型 |
| palette-engine | 调色板明度分布分析 |
| theme-engine | 主题级明度分布分析 |
| validation | 分布特征与目标约束比较 |
| studio | 直方图、密度曲线、峰值和区域联动 |

### 18.1 领域边界

- 基础颜色转换不得在分布引擎中重复实现。
- 分布引擎不得依赖 Studio 的可视化组件。
- 峰值检测不能替代空间区域识别。
- 统计频率不能默认等同于语义重要性。
- 分布分析不能替代面积比例分析。

---

## 19. 冻结的设计原则

本规范确立以下原则：

1. **层次分布描述明度数据的统计形态。**
2. **频率、集中程度、峰值、偏态、离散程度和连续性必须分别表达。**
3. **直方图区间策略必须显式声明。**
4. **峰值识别必须记录算法和参数。**
5. **统计连续性不等于空间连续性。**
6. **采样策略和权重会影响分布结果。**
7. **统计频率不能自动解释为视觉面积比例。**
8. **分布特征不能直接决定视觉质量。**
9. **分析结果必须保留原始统计证据和不确定性。**

最终设计原则：

**Understand Where Lightness Concentrates, How It Spreads, and Where It Changes.**

理解明度集中在哪里、如何扩散，以及在什么位置发生变化。

---

## 20. 后续规范

| 编号 | 规范名称 | 主要任务 |
|---|---|---|
| CUS-02-01 | 色调理论与领域模型规范 | 建立色调结构基础领域模型 |
| CUS-02-02 | 色调层次跨度分析规范 | 定义明暗范围和有效跨度分析 |
| CUS-02-03 | 色调层次分布分析规范 | 定义明度分布、聚集和连续性分析 |
| CUS-02-04 | 色调层次面积比例分析规范 | 定义不同明暗层次的空间面积比例 |
| CUS-02-05 | UI 视觉层级与色调映射规范 | 将色调结构应用于 UI 视觉层级和主题映射 |

**下一篇：CUS-02-04《色调层次面积比例分析规范》**