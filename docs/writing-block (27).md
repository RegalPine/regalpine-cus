# CUS-06-01 色彩设计质量评价模型规范

- **规范编号**：CUS-06-01
- **规范名称**：色彩设计质量评价模型规范
- **英文名称**：Color Design Quality Evaluation Model Specification
- **所属系列**：CUS-06 Quality Evaluation & Validation
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：质量模型规范 / 评价指标规范 / 评价结果契约规范

---

## 1. 规范目的

本规范定义 CUS 对色彩设计质量进行评价的理论基础、评价维度、指标体系、约束机制、评分模型、结果表达和工程实现要求。

CUS-01 至 CUS-05 已建立：

- 色彩认知与色彩科学基础；
- 色调结构分析；
- 色彩关系与设计风格分析；
- 色彩智能分析与生成；
- Theme 与 Design Token 体系。

本规范进一步回答：

1. 什么是色彩设计质量？
2. 如何将主观设计目标与客观测量结合？
3. 如何评价色调结构、颜色关系和设计语义？
4. 如何区分质量指标与合规约束？
5. 如何避免不同维度的分数相互抵消？
6. 如何表达评价结果的不确定性？
7. 如何建立可解释、可比较、可复现的质量评价体系？
8. 如何将评价结果反馈给分析、诊断和优化流程？

本规范不负责具体的 WCAG 对比度计算、色调关系一致性算法或视觉回归算法的完整实现。这些能力由 CUS-06 后续规范细化。

## 2. 质量评价的基本定义

### 2.1 Color Design Quality

Color Design Quality 是指在明确的设计目标、使用场景、视觉对象和约束条件下，色彩系统在可辨识性、结构组织、关系协调、语义表达、品牌一致性及使用适配性等方面的综合表现。

色彩设计质量不是颜色本身的固有属性。

同一组颜色可能：

- 在某个品牌系统中表现良好；
- 在另一个品牌系统中不符合品牌规范；
- 在静态插图中表现良好；
- 在交互界面中无法清楚表达状态；
- 在 Light Mode 中满足要求；
- 在 Dark Mode 中产生层级问题。

因此，任何质量结论都必须绑定评价上下文。

### 2.2 Quality 与 Preference

必须区分：

| 概念 | 定义 | 评价方式 |
|---|---|---|
| Quality | 在明确目标下的设计质量 | 证据与指标 |
| Preference | 用户或设计师偏好 | 偏好匹配程度 |
| Compliance | 对正式规范的符合程度 | 规则判定 |
| Consistency | 内部结构与关系的一致性 | 结构和关系验证 |
| Aesthetic Judgment | 审美判断 | 证据支持的专业评价 |

用户喜欢某种颜色，不代表它满足可访问性要求。

符合可访问性要求，也不代表它一定具有良好的品牌表达或视觉美感。

### 2.3 Quality 与 Generation

质量评价必须独立于颜色生成过程。

```text
Design Input
     │
     ▼
Generation / Optimization
     │
     ▼
Candidate Design
     │
     ▼
Independent Evaluation
     │
     ├── Quality Metrics
     ├── Constraint Validation
     ├── Context Evaluation
     └── Evidence Collection
              │
              ▼
       Evaluation Report
```

生成引擎不能自行宣布生成结果合格。

评价器不能依赖生成器内部未经验证的评分结果作为最终质量证据。

## 3. 评价模型总体架构

### 3.1 六层评价模型

CUS 采用六层质量评价结构：

1. Evaluation Context：评价上下文；
2. Evaluation Dimensions：评价维度；
3. Metric System：指标体系；
4. Constraint System：约束体系；
5. Judgment Model：判定模型；
6. Evidence and Report：证据与报告。

```text
Evaluation Context
        │
        ▼
Evaluation Dimensions
        │
        ▼
Metric System
        │
        ├──────────────┐
        ▼              ▼
Quality Metrics   Hard Constraints
        │              │
        ▼              ▼
Dimension Scores  Constraint Results
        │              │
        └──────┬───────┘
               ▼
        Judgment Model
               │
               ▼
       Evidence & Report
```

### 3.2 评价边界

质量评价的对象可以是：

- 单个颜色；
- 颜色组合；
- Palette；
- 品牌色彩系统；
- 页面或界面；
- UI 组件；
- Theme；
- Theme Mode；
- 完整设计系统；
- 生成候选方案；
- 设计变更前后的结果。

评价对象必须明确其范围，不能将局部颜色评价直接等同于整个设计系统评价。

### 3.3 评价过程

```text
Define Scope
     ↓
Establish Context
     ↓
Load Evaluation Policy
     ↓
Collect Analysis Evidence
     ↓
Evaluate Metrics
     ↓
Validate Hard Constraints
     ↓
Aggregate Dimensions
     ↓
Determine Quality Status
     ↓
Generate Explanation
     ↓
Produce Evaluation Report
```

## 4. 评价上下文模型

### 4.1 Evaluation Context

```typescript
interface EvaluationContext {
  evaluationId: string;

  target: EvaluationTarget;

  designIntent: DesignIntentReference;

  environment: EvaluationEnvironment;

  renderingTarget?: RenderingTarget;

  themeContext?: ThemeContextReference;

  brandContext?: BrandContextReference;

  accessibilityPolicy?: AccessibilityPolicyReference;

  qualityProfile: QualityProfileReference;

  scope: EvaluationScope;

  provenance: Provenance;
}
```

### 4.2 评价环境

评价环境至少需要明确：

- 颜色空间；
- 白点和观察条件；
- 目标色域；
- 显示设备或渲染目标；
- 背景及透明度合成条件；
- UI 状态；
- Theme Mode；
- 采样范围；
- 评价策略版本。

如果必要上下文缺失，应降低评价置信度，或将相关指标标记为 Inconclusive。

### 4.3 评价对象

```typescript
interface EvaluationTarget {
  id: string;

  type:
    | "color"
    | "palette"
    | "brand-system"
    | "ui-component"
    | "ui-page"
    | "theme"
    | "theme-mode"
    | "design-system";

  version?: string;

  sourceReference: string;
}
```

### 4.4 Evaluation Scope

Scope 定义评价的边界。

例如：

- 整个页面；
- 某个组件；
- 某组语义 Token；
- 某个 Theme Mode；
- 指定组件及其状态；
- 某个品牌色彩子系统。

评价结果必须说明覆盖范围。

不得将部分采样结果表述为完整对象的确定性结论。

## 5. 质量评价维度

### 5.1 维度体系

CUS 建立以下八个一级评价维度：

| 编号 | 评价维度 | 核心问题 |
|---|---|---|
| QD-01 | Color Integrity | 颜色属性与数据是否正确 |
| QD-02 | Tonal Structure | 色调结构是否合理 |
| QD-03 | Color Relationships | 颜色关系是否协调 |
| QD-04 | Visual Hierarchy | 视觉层级是否清晰 |
| QD-05 | Semantic Expression | 颜色语义是否准确 |
| QD-06 | Brand Consistency | 品牌表达是否一致 |
| QD-07 | Accessibility | 可访问性是否满足要求 |
| QD-08 | Contextual Fitness | 是否适合实际使用场景 |

这八个维度用于组织评价，不代表每个对象都必须启用全部维度。

### 5.2 QD-01 Color Integrity

评价颜色数据及其属性的正确性。

主要检查：

- 颜色空间声明；
- 颜色编码；
- 色彩转换正确性；
- 色域状态；
- Alpha 信息；
- 颜色来源；
- 颜色精度；
- 颜色值完整性。

该维度主要用于排除错误数据和错误转换造成的设计问题。

颜色数据正确不代表设计质量优秀。

### 5.3 QD-02 Tonal Structure

评价色调结构是否符合设计目标。

主要检查：

- Tonal Range；
- Tonal Distribution；
- Tonal Proportion；
- 关键色调层级；
- 区域之间的明度组织；
- 色调结构稳定性；
- 色调层次与设计意图的一致性。

具体分析分别引用 CUS-02-01 至 CUS-02-05。

不能仅凭明度跨度或平均明度判定色调结构质量。

### 5.4 QD-03 Color Relationships

评价颜色之间的关系是否符合设计意图。

主要检查：

- 明度关系；
- 色度关系；
- 色相关系；
- 色彩区分；
- 色彩协调；
- 强调与弱化关系；
- 品牌色与中性色关系；
- 功能色关系；
- 多颜色关系网络的一致性。

关系评价应使用对应的颜色空间和指标。

不能把所有关系压缩为一个 Delta E 数值。

### 5.5 QD-04 Visual Hierarchy

评价颜色在整体视觉层级中的作用。

主要检查：

- 页面主次关系；
- 内容与背景区分；
- 操作入口可识别性；
- 重点信息突出程度；
- 组件内部层级；
- 交互状态区分；
- 颜色与非颜色视觉属性的协同。

视觉层级不是单纯的明度排序。

### 5.6 QD-05 Semantic Expression

评价颜色是否准确表达其承担的设计语义。

例如：

- Primary Action 是否清晰；
- Danger 是否具有明确的危险语义；
- Success 是否容易识别；
- Disabled 是否与可操作状态区分；
- Background、Surface、Text 是否符合各自角色；
- 不同状态之间是否存在语义冲突。

必须区分语义定义与颜色偏好。

### 5.7 QD-06 Brand Consistency

评价颜色体系是否符合品牌规范。

主要检查：

- 品牌核心色保护；
- 品牌扩展色使用；
- 中性色与品牌色关系；
- 品牌色在不同模式下的识别连续性；
- 品牌色使用比例；
- 品牌色与产品视觉语言的一致性；
- 品牌变体的授权情况。

品牌资产的合法性和保护要求可以构成硬约束。

### 5.8 QD-07 Accessibility

评价色彩设计是否满足适用的可访问性要求。

主要检查：

- 文本对比度；
- 非文本 UI 视觉信息对比度；
- 焦点指示；
- 状态区分；
- 颜色非唯一信号；
- 图表信息辨识；
- 透明度合成后的有效对比度。

该维度的正式计算与判定由 CUS-06-03 进一步定义。

### 5.9 QD-08 Contextual Fitness

评价色彩系统是否适合目标环境。

例如：

- 桌面端与移动端；
- 信息密集型界面；
- 数据可视化；
- 内容阅读；
- 操作控制台；
- 品牌营销页面；
- 不同 Theme Mode；
- 不同显示设备和色域。

相同颜色系统在不同使用场景下可能具有不同的适配表现。

## 6. Metric System 指标体系

### 6.1 指标分类

CUS 将评价指标分为五类：

| 类型 | 说明 | 示例 |
|---|---|---|
| Measurement | 直接测量 | 对比度、ΔE、明度跨度 |
| Structural | 结构指标 | 色调层级、面积比例 |
| Relational | 关系指标 | 明度差异、色相关系 |
| Compliance | 规范指标 | WCAG 对比度要求 |
| Interpretive | 解释性指标 | 风格匹配、视觉协调 |

不同指标的数学性质和证据强度不同，不得混用。

### 6.2 Metric Definition

```typescript
interface QualityMetricDefinition {
  id: string;

  name: string;

  category: MetricCategory;

  targetDimension: QualityDimension;

  applicableTargets: EvaluationTargetType[];

  measurementModel: string;

  direction:
    | "higher-is-better"
    | "lower-is-better"
    | "target-range"
    | "categorical";

  normalizationPolicy?: string;

  applicabilityPolicy: string;

  version: string;
}
```

### 6.3 Metric Result

```typescript
interface QualityMetricResult {
  metricId: string;

  rawValue?: number | string;

  normalizedValue?: number;

  status:
    | "pass"
    | "fail"
    | "warning"
    | "inconclusive"
    | "not-applicable";

  threshold?: MetricThreshold;

  evidence: EvidenceReference[];

  confidence: ConfidenceAssessment;

  limitations: string[];
}
```

### 6.4 原始值与标准化值

必须同时保留：

- Raw Value；
- Normalized Value；
- Normalization Method；
- Metric Version；
- Evaluation Context。

标准化值仅用于特定评价模型中的比较和聚合。

不能丢弃原始测量值。

### 6.5 指标可比性

只有在下列条件相容时，指标结果才适合直接比较：

- 指标定义一致；
- 算法版本兼容；
- 颜色空间一致或有明确转换；
- 评价上下文兼容；
- 采样范围一致；
- 标准化策略一致。

否则应明确标记为不可直接比较。

## 7. Constraint System 约束体系

### 7.1 质量指标与硬约束分离

质量指标用于描述设计表现。

硬约束用于判断是否满足不可违反的要求。

例如：

| 类型 | 示例 |
|---|---|
| 质量指标 | 颜色协调程度 |
| 质量指标 | 色调层级清晰程度 |
| 硬约束 | 指定文本对比度要求 |
| 硬约束 | 品牌核心色不可修改 |
| 硬约束 | 目标设备色域限制 |
| 硬约束 | 必须存在 Focus Indicator |

### 7.2 Constraint Definition

```typescript
interface QualityConstraint {
  id: string;

  category: ConstraintCategory;

  severity: "blocking" | "major" | "minor";

  scope: EvaluationScope;

  condition: ConstraintCondition;

  applicability: ApplicabilityRule;

  source: ConstraintSource;

  version: string;
}
```

### 7.3 约束状态

```typescript
type ConstraintStatus =
  | "satisfied"
  | "violated"
  | "inconclusive"
  | "not-applicable";
```

不能将 Inconclusive 直接转换为 Satisfied。

### 7.4 约束优先级

当多个约束发生冲突时：

1. 识别约束来源；
2. 识别适用范围；
3. 判断是否存在规范层级；
4. 判断是否存在不可覆盖约束；
5. 生成冲突报告；
6. 要求显式决策。

不能通过降低某项约束权重的方式让冲突消失。

## 8. 评分模型

### 8.1 评分目标

评分用于：

- 同一评价体系下的方案比较；
- 识别质量短板；
- 追踪设计改进；
- 支持候选方案排序；
- 生成质量报告。

评分不是设计质量的绝对真值。

### 8.2 指标标准化

对于具有明确上下限的指标，可以采用：

\[
S(x)=\frac{x-x_{\min}}{x_{\max}-x_{\min}}
\]

对于越低越好的指标，可以采用：

\[
S(x)=1-\frac{x-x_{\min}}{x_{\max}-x_{\min}}
\]

对于目标区间型指标，可以采用基于目标区间的分段函数。

实际实现必须处理：

- 上下限相等；
- 超出区间；
- 缺失数据；
- 不适用指标；
- 不确定测量；
- 非线性评价关系。

标准化公式不能代替领域指标本身的定义。

### 8.3 维度评分

设某一维度具有 \(n\) 个有效指标：

\[
Q_d=\frac{\sum_{i=1}^{n}w_iS_i}
{\sum_{i=1}^{n}w_i}
\]

其中：

- \(S_i\)：指标标准化得分；
- \(w_i\)：指标权重；
- \(Q_d\)：维度评分。

必须记录权重来源、权重版本和缺失指标处理规则。

### 8.4 总体评分

在允许聚合的情况下：

\[
Q=\sum_{d=1}^{m}W_dQ_d
\]

其中：

- \(Q_d\)：维度得分；
- \(W_d\)：维度权重；
- \(m\)：参与聚合的维度数。

必须满足：

\[
\sum_{d=1}^{m}W_d=1
\]

但总体评分仅是辅助性摘要。

不得通过高分维度抵消关键硬约束失败。

### 8.5 非补偿性判定

CUS 必须支持 Non-compensatory Evaluation。

例如：

```text
Color Harmony:       92
Tonal Structure:     88
Brand Consistency:   95
Accessibility:       FAIL
```

即使总体评分很高，也不能判定为整体合格。

因此：

- 硬约束独立判定；
- 关键维度可以设置最低门槛；
- 总体评分不能覆盖阻断问题；
- 评分与最终状态分开输出。

### 8.6 Pareto 评价

对于多个设计目标，可以使用 Pareto 分析。

例如：

- 色彩协调；
- 品牌识别；
- 可读性；
- 视觉强调；
- 色调层次。

不同方案可能存在不同权衡。

CUS 应保留 Pareto 候选集，而不是强制所有目标归并成单一最优值。

## 9. Quality Profile

### 9.1 定义

Quality Profile 用于描述特定评价场景采用的评价维度、指标、约束和权重。

### 9.2 模型

```typescript
interface QualityProfile {
  id: string;

  name: string;

  targetTypes: EvaluationTargetType[];

  dimensions: QualityDimensionConfig[];

  metrics: MetricReference[];

  constraints: ConstraintReference[];

  aggregationPolicy: AggregationPolicy;

  minimumDimensionScores?: Record<string, number>;

  version: string;
}
```

### 9.3 Profile 示例

可以建立：

- General UI Quality Profile；
- Brand Color Quality Profile；
- Dashboard Quality Profile；
- Data Visualization Quality Profile；
- Dark Theme Quality Profile；
- Accessibility-focused Profile。

不同 Profile 可以使用不同指标集合。

### 9.4 Profile 版本

评价配置必须版本化。

历史报告应保留当时使用的 Profile 版本。

更新权重或指标阈值后，不应自动修改历史评价结论。

## 10. Confidence 与 Uncertainty

### 10.1 评价置信度

评价置信度用于描述评价结论的证据可靠程度。

它不是质量分数。

### 10.2 置信度维度

```typescript
interface ConfidenceAssessment {
  dataConfidence: number;

  measurementConfidence: number;

  contextConfidence: number;

  modelConfidence: number;

  evidenceCoverage: number;

  limitations: string[];
}
```

这些数值的计算方法必须由各分析模块定义，不能默认采用简单平均。

### 10.3 不确定性来源

可能包括：

- 图像采样不足；
- 色彩空间未知；
- 显示设备未知；
- 背景合成条件缺失；
- UI 语义识别不确定；
- 视觉区域分割不准确；
- 设计意图不明确；
- 指标模型适用性有限。

### 10.4 不确定性处理

当证据不足时：

- 返回 Inconclusive；
- 降低结论置信度；
- 明确缺失上下文；
- 保留原始数据；
- 避免生成过度确定的质量判断。

不能把数据缺失自动当作质量缺陷，也不能把未发现问题当作已经证明合格。

## 11. Evaluation Result

### 11.1 结果模型

```typescript
interface QualityEvaluationResult {
  evaluationId: string;

  target: EvaluationTarget;

  context: EvaluationContext;

  profile: QualityProfileReference;

  dimensionResults: DimensionEvaluationResult[];

  metricResults: QualityMetricResult[];

  constraintResults: ConstraintEvaluationResult[];

  overallScore?: number;

  overallStatus: QualityStatus;

  findings: QualityFinding[];

  confidence: ConfidenceAssessment;

  limitations: string[];

  provenance: Provenance;
}
```

### 11.2 质量状态

```typescript
type QualityStatus =
  | "excellent"
  | "good"
  | "acceptable"
  | "needs-improvement"
  | "unacceptable"
  | "inconclusive";
```

状态映射应由 Quality Profile 配置。

不能在所有设计场景下使用相同分数区间。

### 11.3 结果与评分分离

一个完整结果必须同时提供：

- 总体状态；
- 各维度表现；
- 关键指标；
- 约束判定；
- 主要问题；
- 证据；
- 置信度；
- 限制说明。

不允许只返回一个 `score: 85`。

## 12. Quality Finding

### 12.1 Finding 模型

```typescript
interface QualityFinding {
  id: string;

  dimension: QualityDimension;

  category: string;

  severity: "critical" | "high" | "medium" | "low" | "info";

  status: "confirmed" | "suspected" | "inconclusive";

  title: string;

  description: string;

  evidence: EvidenceReference[];

  affectedElements: string[];

  recommendation?: RecommendationReference;
}
```

### 12.2 Finding 与 Recommendation

Finding 描述发现的问题。

Recommendation 描述可能的改进措施。

两者必须分离。

例如：

Finding：

```text
主要文本与背景的对比度未达到当前配置要求。
```

Recommendation：

```text
调整文本颜色或背景颜色，并重新执行合成后的对比度验证。
```

推荐措施不能反向修改原始评价证据。

### 12.3 Finding 关联

支持：

- Root Cause；
- Related Finding；
- Duplicate Finding；
- Cascading Impact；
- Conflicting Finding。

避免将一个根因拆成大量重复问题。

## 13. 评价证据体系

### 13.1 Evidence

```typescript
interface QualityEvidence {
  id: string;

  type:
    | "measurement"
    | "analysis"
    | "rule"
    | "visual"
    | "semantic"
    | "reference";

  source: string;

  targetReference: string;

  metricReference?: string;

  rawValue?: unknown;

  description: string;

  context: Record<string, unknown>;

  provenance: Provenance;
}
```

### 13.2 Evidence 原则

1. 重要结论必须关联证据。
2. 证据必须可追溯。
3. 证据必须保留评价上下文。
4. 测量结果与主观解释分开。
5. 证据不足时不得输出确定性结论。
6. 不允许仅凭 AI 生成的文字解释作为正式测量证据。

### 13.3 Evidence Chain

```text
Original Design
      │
      ▼
Analysis Snapshot
      │
      ▼
Metric Measurement
      │
      ▼
Constraint Evaluation
      │
      ▼
Dimension Judgment
      │
      ▼
Quality Finding
      │
      ▼
Quality Evaluation Result
```

## 14. 对比评价与变化追踪

### 14.1 Comparison Model

支持：

- 两个候选方案比较；
- 修改前后比较；
- 不同 Theme Mode 比较；
- 不同 Theme Version 比较；
- 不同设计系统比较。

### 14.2 可比性条件

比较前必须确认：

- Evaluation Profile 相同或兼容；
- Metric Version 相同或兼容；
- 评价范围一致；
- 上下文一致；
- 采样策略一致；
- 约束版本一致。

### 14.3 Quality Delta

变化报告应分别表达：

- 维度得分变化；
- 指标变化；
- 新增问题；
- 已解决问题；
- 约束状态变化；
- 置信度变化；
- 评价覆盖率变化。

不能仅用总体分数变化表示设计改进。

### 14.4 Regression

如果某次设计调整使原有关键指标恶化，应产生 Regression Finding。

即使总体评分提升，也必须保留退化记录。

## 15. API 设计

### 15.1 Quality Evaluation Service

```typescript
interface QualityEvaluationService {
  evaluate(
    request: QualityEvaluationRequest
  ): Promise<QualityEvaluationResult>;
}
```

### 15.2 Metric Registry

```typescript
interface MetricRegistry {
  register(
    definition: QualityMetricDefinition
  ): Promise<void>;

  get(
    metricId: string,
    version?: string
  ): Promise<QualityMetricDefinition | undefined>;

  list(
    query: MetricQuery
  ): Promise<QualityMetricDefinition[]>;
}
```

### 15.3 Quality Profile Registry

```typescript
interface QualityProfileRegistry {
  register(profile: QualityProfile): Promise<void>;

  get(profileId: string): Promise<QualityProfile | undefined>;

  resolve(
    reference: QualityProfileReference
  ): Promise<QualityProfile>;
}
```

### 15.4 Quality Comparator

```typescript
interface QualityComparator {
  compare(
    baseline: QualityEvaluationResult,
    candidate: QualityEvaluationResult
  ): Promise<QualityComparisonResult>;
}
```

### 15.5 Quality Report Generator

```typescript
interface QualityReportGenerator {
  generate(
    result: QualityEvaluationResult,
    options: QualityReportOptions
  ): Promise<QualityReport>;
}
```

## 16. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-quality-core` | 质量评价领域模型 |
| `cus-quality-engine` | 评价流程编排 |
| `cus-quality-metrics` | 指标定义与计算 |
| `cus-quality-constraints` | 约束验证 |
| `cus-quality-profile` | 评价配置 |
| `cus-quality-aggregation` | 多维度聚合 |
| `cus-quality-evidence` | 证据管理 |
| `cus-quality-comparison` | 方案比较 |
| `cus-quality-report` | 质量报告 |
| `cus-quality-registry` | 指标与 Profile 注册 |

模块为逻辑边界，不要求初期全部独立发布。

### 16.1 与其他模块的依赖

```text
cus-color-engine ───────────┐
cus-tonal-engine ───────────┤
cus-relationship-engine ────┤
cus-theme-engine ───────────┤
cus-token-resolver ─────────┤
                            ▼
                    cus-quality-engine
                            │
                 ┌──────────┼──────────┐
                 ▼          ▼          ▼
              Metrics   Constraints  Evidence
                 │          │          │
                 └──────────┼──────────┘
                            ▼
                     Quality Report
```

质量评价引擎可以消费其他模块的分析结果，但不应成为这些模块的实现依赖。

## 17. 测试规范

### 17.1 Metric Tests

- 指标公式正确性；
- 颜色空间一致性；
- 标准化正确性；
- 边界值处理；
- 缺失数据处理；
- 指标适用性；
- 版本兼容。

### 17.2 Constraint Tests

- 满足约束；
- 违反约束；
- 不确定；
- 不适用；
- 约束冲突；
- 约束优先级。

### 17.3 Aggregation Tests

- 权重归一化；
- 缺失指标；
- 缺失维度；
- 关键维度门槛；
- 硬约束失败；
- 非补偿性判定；
- Pareto 方案比较。

### 17.4 Evidence Tests

- 证据完整性；
- 来源追溯；
- 上下文保留；
- Finding 关联；
- 置信度处理；
- 历史结果复现。

### 17.5 Regression Tests

建立固定评价数据集，覆盖：

- 良好色调结构；
- 结构失衡；
- 颜色关系冲突；
- 语义误用；
- 品牌色破坏；
- 对比度不合格；
- 多模式适配问题；
- 数据不足的情况。

测试数据必须包含已知预期结果和适用范围。

## 18. 分阶段实施计划

### Phase 1：评价领域模型

交付：

- EvaluationContext；
- EvaluationTarget；
- QualityDimension；
- QualityMetricDefinition；
- QualityMetricResult；
- QualityFinding。

验收：能够完整描述一次质量评价任务及其结果。

### Phase 2：指标与约束体系

交付：

- Metric Registry；
- Constraint Registry；
- Metric Applicability；
- Constraint Evaluation；
- Evidence Reference。

验收：能够独立计算指标并判断硬约束状态。

### Phase 3：多维度评分

交付：

- Quality Profile；
- Dimension Aggregation；
- Weight Policy；
- Non-compensatory Evaluation；
- Pareto Comparison。

验收：能够评价多维度质量并避免硬约束失败被总分掩盖。

### Phase 4：报告与对比

交付：

- Quality Evaluation Report；
- Quality Comparison；
- Regression Findings；
- Evidence Chain。

验收：能够解释质量结论和方案差异。

### Phase 5：集成与基准测试

交付：

- CUS-02 集成；
- CUS-03 集成；
- CUS-04 集成；
- CUS-05 集成；
- 固定评价数据集；
- 自动化回归测试。

验收：能够独立评价真实 Theme、Palette 和 UI 设计对象。

## 19. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-137 | 色彩设计质量必须绑定评价上下文 |
| CUS-ADR-138 | Quality、Preference、Compliance 和 Aesthetic Judgment 分离 |
| CUS-ADR-139 | 质量评价独立于颜色生成过程 |
| CUS-ADR-140 | 采用八个一级评价维度 |
| CUS-ADR-141 | 指标体系区分测量、结构、关系、合规和解释性指标 |
| CUS-ADR-142 | 原始指标值与标准化值必须同时保留 |
| CUS-ADR-143 | 硬约束与质量评分独立判定 |
| CUS-ADR-144 | 总体评分不得掩盖关键约束失败 |
| CUS-ADR-145 | 支持非补偿性评价 |
| CUS-ADR-146 | 支持多目标 Pareto 评价 |
| CUS-ADR-147 | Quality Profile 必须版本化 |
| CUS-ADR-148 | Confidence 与 Quality Score 分离 |
| CUS-ADR-149 | 重要评价结论必须具有可追溯证据 |
| CUS-ADR-150 | Finding 与 Recommendation 分离 |
| CUS-ADR-151 | 历史评价结果保留原始 Profile 与算法版本 |
| CUS-ADR-152 | 质量评价结果必须表达覆盖范围和局限性 |

## 20. 最终验收标准

- [ ] 建立质量评价领域模型。
- [ ] 建立评价上下文模型。
- [ ] 建立八个一级评价维度。
- [ ] 建立统一 Metric Definition。
- [ ] 支持指标适用性判定。
- [ ] 支持原始值和标准化值。
- [ ] 建立硬约束体系。
- [ ] 支持约束冲突检测。
- [ ] 支持多维度评分。
- [ ] 支持非补偿性评价。
- [ ] 支持 Pareto 评价。
- [ ] 建立 Quality Profile。
- [ ] 支持置信度与不确定性表达。
- [ ] 建立 Evidence Chain。
- [ ] 建立 Quality Finding。
- [ ] 支持方案比较。
- [ ] 支持质量回归识别。
- [ ] 支持历史评价复现。
- [ ] 建立独立于生成引擎的评价能力。

## 21. 最终规范结论

CUS 的质量评价体系不是一个简单的颜色打分工具。

它是一套基于评价上下文、多维度指标、硬约束、证据链和独立判定机制的质量治理体系。

本规范确立：

**Evaluation Context → Quality Dimensions → Metric System → Constraint System → Judgment Model → Evidence & Report**

这一评价链路。

其最重要的设计约束是：

1. 质量评价与颜色生成分离。
2. 硬约束与软指标分离。
3. 客观测量与主观解释分离。
4. 质量得分与评价置信度分离。
5. 综合评分不得掩盖关键缺陷。
6. 每项重要结论必须可以追溯到证据。

最终目标是使 CUS 能够对颜色、Palette、Theme 和完整 UI 色彩系统进行可解释、可复现、可比较的质量评价。

---

**规范状态：Proposed v1.0.0**