# CUS-04-04 色彩关系推导与优化算法规范

- **规范编号**：CUS-04-04
- **规范名称**：色彩关系推导与优化算法规范
- **英文名称**：Color Relationship Inference and Optimization Algorithm Specification
- **所属系列**：CUS-04 Color Intelligence & Generation Engine
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：核心算法规范 / 领域规范 / 引擎接口规范

---

## 1. 规范目的

本规范定义 CUS 如何从颜色属性、语义角色、色调结构、设计意图和上下文信息中推导颜色关系，并通过多目标优化改善整体色彩系统。

核心目标包括：

1. 建立可计算的色彩关系表达。
2. 从设计目标推导预期颜色关系。
3. 识别现有关系与目标关系之间的偏差。
4. 将关系约束转化为优化目标。
5. 在硬约束保护下调整颜色系统。
6. 保持局部关系与全局结构的一致性。
7. 生成具有可解释性的优化结果。

核心原则：

> **优化的对象不是孤立颜色，而是颜色之间的关系结构；优化的目标不是数值趋同，而是建立符合设计意图的整体秩序。**

## 2. 规范边界

### 2.1 本规范负责

- 色彩关系图模型。
- 关系推导规则。
- 目标关系建模。
- 关系偏差分析。
- 关系约束转换。
- 关系优化算法。
- 多目标优化策略。
- 优化过程控制。
- 优化结果解释。
- 优化结果与候选生成系统的集成。

### 2.2 本规范不负责

| 能力 | 所属规范 |
|---|---|
| 颜色空间与转换 | CUS-01-02 |
| 感知明度、色度、色相 | CUS-01-03 |
| 色域检测与映射 | CUS-01-04 |
| 色差与对比度计算 | CUS-01-05 |
| 色调结构分析 | CUS-02 |
| 色彩关系基础领域模型 | CUS-03-01 |
| 色彩协调与区分策略 | CUS-03-02 |
| 品牌颜色保护 | CUS-03-03 |
| 风格画像 | CUS-03-04 |
| 设计意图与候选生成 | CUS-04-03 |
| 确定性生成与完整可解释性 | CUS-04-05 |
| 最终质量评价 | CUS-06 |

本规范引用上述规范的领域模型和指标定义，不重新定义已有概念。

## 3. 算法设计原则

### 3.1 关系优先

颜色之间的关系比孤立的数值更能解释整体设计。

例如：

- 两种颜色的明度差是否足以形成层级？
- 品牌色与中性色是否具有协调的色度关系？
- 主操作色与次操作色是否能够区分？
- 背景与文本是否满足可读性要求？
- 多个数据系列是否具有足够的视觉区分？
- Light 与 Dark 模式是否保留相同的语义关系？

优化必须考虑这些关系，而不只是将颜色推向某个预设数值。

### 3.2 局部与全局并重

局部关系正确不意味着整体系统正确。

例如：

- 每一组前景与背景都满足对比度要求；
- 每个按钮状态都有独立颜色；
- 每个品牌色都有对应的中性色。

但整个界面仍可能出现：

- 主次关系混乱；
- 强调色使用过多；
- 中性色温度不一致；
- 整体色调分布失衡。

因此，优化必须同时考虑：

- Pairwise Relationship：两两关系。
- Group Relationship：颜色组关系。
- Global Relationship：全局关系。
- Contextual Relationship：上下文关系。

### 3.3 保护设计意图

优化算法不能为了改善某个指标而破坏品牌识别、语义用途或已确认的设计决策。

所有变换都必须受 CUS-04-03 的约束模型管理。

### 3.4 多目标优化

色彩优化是多目标问题。

禁止默认将所有评价指标压缩成单一分数，并把该分数作为唯一优化依据。

系统必须能够表达目标冲突、权衡和非支配解。

### 3.5 关系不是固定色彩公式

互补色、类似色、三角色等几何关系可以作为候选生成依据，但不能直接证明设计协调。

实际关系还受到以下因素影响：

- 明度；
- 色度；
- 面积比例；
- 空间位置；
- 背景；
- 语义角色；
- 视觉层级；
- 使用场景；
- 品牌要求。

因此，几何色相关系只能作为关系推导的部分证据。

## 4. 关系图模型

### 4.1 Color Relationship Graph

定义颜色关系图：

\[
G=(V,E,H)
\]

其中：

- \(V\)：颜色节点集合。
- \(E\)：两两关系边集合。
- \(H\)：多颜色关系或高阶关系集合。

节点表示颜色或语义颜色对象。

边表示两个颜色之间的关系。

高阶关系表示三个或更多颜色之间的整体关系。

例如：

```text
              Brand Primary
                    │
           ┌────────┼────────┐
           │        │        │
       Contrast   Harmony  Hierarchy
           │        │        │
        Surface   Accent   Secondary
           │
        Text Primary
```

该图只是概念结构，不意味着所有关系都必须构成树形结构。

### 4.2 ColorNode

```typescript
interface ColorNode {
  id: string;

  color: ColorValue;

  semanticRole?: string;

  brandReference?: string;

  scope: string;

  state?: UIState;

  protection?: ProtectedProperty;

  metadata?: Record<string, unknown>;
}
```

节点必须关联明确的颜色空间信息。

语义角色和品牌引用可以同时存在，但不能互相替代。

### 4.3 RelationshipEdge

```typescript
interface RelationshipEdge {
  id: string;

  sourceId: string;
  targetId: string;

  type: RelationshipType;

  directionality: "directed" | "symmetric";

  targetRelation?: TargetRelation;

  actualRelation?: ActualRelation;

  importance: number;

  confidence: number;

  context: RelationshipContext;

  provenance: Provenance;
}
```

方向性必须根据关系语义确定。

例如：

- 前景与背景的对比关系具有方向性。
- 两种颜色之间的色差通常是对称关系。
- 强调关系取决于对象和使用上下文。

### 4.4 高阶关系

部分色彩关系不能通过两两边完整表达。

例如：

- 整个调色板的色度分布。
- 三种数据系列之间的区分结构。
- 多个中性色的温度一致性。
- 整个主题的视觉重心。
- 品牌色、功能色和中性色的整体比例。

建议模型：

```typescript
interface RelationshipHyperedge {
  id: string;

  memberIds: string[];

  type: GroupRelationshipType;

  targetRelation?: unknown;

  actualRelation?: unknown;

  context: RelationshipContext;

  importance: number;

  confidence: number;
}
```

高阶关系不能简单地拆解为若干独立两两关系，否则可能丢失整体结构信息。

## 5. 关系类型体系

建议建立以下关系类别：

| 类别 | 关系 | 主要分析内容 |
|---|---|---|
| Perceptual | Lightness | 明度差异和层级 |
| Perceptual | Chroma | 色度差异和强弱 |
| Perceptual | Hue | 色相关系 |
| Difference | Color Difference | 感知色差 |
| Contrast | Foreground/Background | 对比度 |
| Harmony | Hue Harmony | 色相关系协调 |
| Harmony | Chroma Harmony | 色度分布协调 |
| Harmony | Tonal Harmony | 色调结构协调 |
| Hierarchy | Emphasis | 强调程度 |
| Hierarchy | Priority | 主次顺序 |
| Semantic | Role Consistency | 语义用途一致性 |
| Spatial | Adjacency | 相邻关系 |
| Proportion | Area Balance | 面积比例 |
| Group | Palette Coherence | 调色板整体一致性 |
| Theme | Mode Consistency | 主题模式关系一致性 |

关系类型必须可扩展。

每种关系都应定义：

- 输入要求；
- 计算模型；
- 适用上下文；
- 关系方向性；
- 结果类型；
- 不确定性；
- 解释方式。

## 6. 关系推导模型

### 6.1 推导输入

关系推导应综合以下信息：

```typescript
interface RelationshipInferenceRequest {
  nodes: ColorNode[];

  semanticBindings: SemanticColorBinding[];

  designIntent: DesignIntent;

  tonalStructure?: TonalStructure;

  styleProfile?: StyleProfile;

  context: RelationshipContext;

  inferencePolicy: InferencePolicy;
}
```

### 6.2 推导来源

关系可以来自不同来源：

| 来源 | 示例 |
|---|---|
| Explicit | 用户明确指定两个颜色之间的关系 |
| Semantic | 由语义角色推导 |
| Contextual | 由使用上下文推导 |
| Analytical | 由现有颜色数据分析 |
| Policy | 由项目治理规则定义 |
| Inferred | 由算法推断 |

必须保存关系来源。

不能将算法推断结果伪装成用户明确指定的关系。

### 6.3 关系推导流程

```text
Color Nodes
    │
    ▼
Semantic Role Resolution
    │
    ▼
Context Resolution
    │
    ▼
Attribute Extraction
    │
    ▼
Relationship Rule Selection
    │
    ▼
Pairwise Inference
    │
    ▼
Group Inference
    │
    ▼
Global Relationship Graph
    │
    ▼
Confidence Evaluation
    │
    ▼
Relationship Graph
```

### 6.4 关系推导规则

```typescript
interface RelationshipInferenceRule {
  id: string;

  version: string;

  relationshipType: RelationshipType;

  applicability: RuleApplicability;

  infer(
    context: RelationshipInferenceContext
  ): RelationshipInferenceResult;
}
```

推导规则应采用注册机制，支持扩展。

规则不能仅凭颜色名称推断关系。

例如，不能因为颜色名称是 `primary` 就认定它具有最高视觉优先级。

## 7. 目标关系模型

### 7.1 TargetRelation

目标关系描述设计者期望建立的关系。

```typescript
interface TargetRelation {
  relationshipType: RelationshipType;

  targetValue?: unknown;

  targetRange?: {
    min?: number;
    max?: number;
  };

  qualitativeTarget?: string;

  priority: number;

  hardConstraint: boolean;

  rationale: string;
}
```

目标关系可以是定量或定性的。

例如：

```text
Text Primary 与 Surface：
  目标：满足适用文本对比度要求

Primary Action 与 Secondary Action：
  目标：具备明确的功能区分

Brand Primary 与 Neutral Palette：
  目标：保持品牌协调，同时不过度侵占中性色视觉面积

Hover 与 Default：
  目标：能够被识别为交互状态变化
```

### 7.2 关系目标的来源

目标关系可以来自：

1. 用户设计意图。
2. 语义角色定义。
3. UI 组件状态规范。
4. 品牌设计规范。
5. 可访问性政策。
6. 系统默认策略。
7. 风格探索结果。

必须保留来源和优先级。

### 7.3 关系目标不是固定数值

例如“主次分明”不能直接转换成所有场景统一的明度差。

需要结合：

- 颜色差异；
- 对比度；
- 面积；
- 位置；
- 字体与形状；
- 组件用途；
- 视觉层级。

系统应当先识别适用的关系维度，再确定评价方式。

## 8. 关系偏差分析

### 8.1 Relationship Deviation

定义实际关系与目标关系之间的偏差。

```typescript
interface RelationshipDeviation {
  relationshipId: string;

  target: TargetRelation;

  actual: ActualRelation;

  deviationType:
    | "below-target"
    | "above-target"
    | "direction-mismatch"
    | "inconsistent"
    | "not-applicable"
    | "indeterminate";

  deviationValue?: number;

  severity: "critical" | "high" | "medium" | "low" | "info";

  confidence: number;

  evidence: Evidence[];
}
```

不能假设所有关系都可以通过简单的数值相减得到偏差。

例如：

- 对比度可以与目标范围比较。
- 色相关系需要考虑圆周距离。
- 面积比例需要比较整体分布。
- 风格关系可能只能给出定性或多维评价。

### 8.2 偏差类型

建议区分：

- Insufficient：关系强度不足。
- Excessive：关系强度过高。
- Inconsistent：局部与整体不一致。
- Reversed：关系方向错误。
- Redundant：关系重复。
- Conflicting：关系冲突。
- Uncertain：证据不足。

### 8.3 偏差优先级

偏差优先级应结合：

- 是否违反硬约束；
- 对用户任务的影响；
- 涉及的语义角色；
- 影响范围；
- 可访问性影响；
- 设计意图的重要程度；
- 诊断置信度。

不能仅凭数值差异大小决定修复优先级。

## 9. 关系优化问题定义

### 9.1 优化变量

优化对象是一个颜色系统：

\[
X=\{C_1,C_2,\ldots,C_n\}
\]

其中每个 \(C_i\) 是一个具有明确颜色空间和语义关联的颜色值。

优化变量可以包含：

- Lightness；
- Chroma；
- Hue；
- Alpha；
- 颜色选择；
- 中性色参数；
- 颜色组比例；
- 语义角色映射。

不允许在未声明颜色空间的情况下直接对原始 RGB 分量进行感知优化。

### 9.2 约束集合

\[
H(X)=\{H_1(X),H_2(X),\ldots,H_m(X)\}
\]

其中所有硬约束必须得到满足。

软目标：

\[
F(X)=\{F_1(X),F_2(X),\ldots,F_k(X)\}
\]

系统需要寻找可行解集合：

\[
\Omega=\{X\mid H_i(X)=\text{true},\forall i\}
\]

再从可行解中探索多目标优化结果。

如果 \(\Omega\) 为空，系统应当报告不可满足，而不是伪造优化成功。

### 9.3 典型优化目标

| 目标 | 说明 |
|---|---|
| Relationship Alignment | 接近目标关系 |
| Semantic Consistency | 保持语义角色一致 |
| Brand Preservation | 保持品牌资产 |
| Tonal Consistency | 保持色调结构 |
| Harmony | 改善协调性 |
| Differentiation | 提升必要区分度 |
| Accessibility | 满足适用的可访问性要求 |
| Style Compatibility | 接近目标风格 |
| Transformation Cost | 降低不必要的变换 |
| Gamut Compatibility | 适配目标色域 |

硬性可访问性要求应当作为硬约束处理，而不是普通软目标。

## 10. 多目标优化策略

### 10.1 Pareto Optimization

对于两个候选 \(X_a\) 和 \(X_b\)，如果：

- \(X_a\) 在所有目标上不劣于 \(X_b\)；
- 并且至少一个目标上优于 \(X_b\)；

则 \(X_a\) 支配 \(X_b\)。

未被其他候选支配的解构成 Pareto Front。

CUS 应保留有意义的非支配候选，而不是默认只保留总分最高者。

### 10.2 目标分层

建议采用三层优化：

**第一层：可行性**

- 硬约束满足。
- 保护属性不被违反。
- 输出颜色有效。
- 目标色域适配。

**第二层：关系质量**

- 语义关系。
- 色调关系。
- 色彩协调。
- 视觉区分。
- 主题一致性。

**第三层：设计偏好**

- 风格倾向。
- 色度偏好。
- 变换幅度。
- 候选多样性。

该分层能够避免偏好优化破坏基础约束。

### 10.3 加权优化的适用范围

加权优化可以作为特定场景下的搜索策略：

\[
J(X)=\sum_{i=1}^{k}w_i f_i(X)
\]

但必须：

- 明确权重来源；
- 说明归一化方式；
- 记录目标方向；
- 保留独立目标值；
- 不允许抵消硬约束违反；
- 不将权重分数作为唯一质量结论。

加权结果只是一种候选排序方法，不等于客观的设计质量。

## 11. 颜色变换模型

### 11.1 Transformation Pipeline

```text
Original Color
      │
      ▼
Source Color Space Resolution
      │
      ▼
Perceptual Representation
      │
      ▼
Constraint-aware Transformation
      │
      ▼
Target Color Space Conversion
      │
      ▼
Gamut Detection
      │
      ▼
Explicit Gamut Mapping
      │
      ▼
Relationship Re-evaluation
      │
      ▼
Optimized Color
```

### 11.2 变换策略

建议支持：

| 策略 | 说明 |
|---|---|
| Lightness Adjustment | 明度调整 |
| Chroma Adjustment | 色度调整 |
| Hue Adjustment | 色相调整 |
| Relationship Adjustment | 关系驱动调整 |
| Neutral Rebalancing | 中性色重新平衡 |
| Tonal Rebalancing | 色调结构重新平衡 |
| Palette Reorganization | 调色板结构调整 |
| Joint Gamut Mapping | 颜色组联合色域映射 |

所有变换必须记录：

- 原始颜色；
- 目标颜色；
- 使用的颜色空间；
- 参数；
- 变换理由；
- 约束影响；
- 色域映射信息；
- 变换顺序。

### 11.3 局部与联合优化

局部优化只调整指定颜色或关系。

联合优化考虑多个相关颜色共同变化。

例如，当调整 Primary Action 时，可能需要同步考虑：

- Primary Action Text；
- Surface；
- Focus Ring；
- Hover；
- Active；
- Disabled。

不能在局部优化后假设其他颜色关系仍然正确。

每次重要变换后都应重新评价相关关系边和受影响的高阶关系。

## 12. 优化算法架构

### 12.1 算法组件

```text
Relationship Optimizer
├── Relationship Graph Builder
├── Relationship Inference Engine
├── Target Relation Resolver
├── Deviation Analyzer
├── Constraint Resolver
├── Search Space Builder
├── Candidate Search Engine
├── Objective Evaluator
├── Pareto Selector
└── Optimization Explainer
```

### 12.2 算法接口

```typescript
interface RelationshipOptimizer {
  optimize(
    request: RelationshipOptimizationRequest
  ): Promise<RelationshipOptimizationResult>;
}
```

```typescript
interface RelationshipOptimizationRequest {
  source: CandidateColorSet;

  relationshipGraph: ColorRelationshipGraph;

  targets: TargetRelation[];

  constraints: ConstraintSet;

  strategy: OptimizationStrategy;

  budget: OptimizationBudget;

  reproducibility: {
    deterministic: boolean;
    seed?: number;
  };
}
```

```typescript
interface RelationshipOptimizationResult {
  requestId: string;

  status:
    | "success"
    | "partial"
    | "infeasible"
    | "cancelled"
    | "budget-exceeded";

  candidates: OptimizedCandidate[];

  relationshipDeviations: RelationshipDeviation[];

  constraintSummary: ConstraintSummary;

  paretoSummary?: ParetoSummary;

  optimizationMetadata: OptimizationMetadata;

  explanation: OptimizationExplanation;
}
```

### 12.3 算法策略注册

```typescript
interface OptimizationStrategy {
  id: string;
  version: string;

  supportedObjectives: string[];

  supportedConstraints: string[];

  optimize(
    context: OptimizationContext
  ): Promise<OptimizationResult>;
}
```

不同策略可以组合，但必须明确其执行顺序、输入输出和约束责任。

## 13. 算法策略选择

建议分阶段支持：

### 13.1 Rule-based Optimization

适用于：

- 明确的语义关系。
- 固定品牌保护。
- 基础对比度修复。
- 规则明确的状态差异。

优点是可解释、容易验证。

不足是复杂场景下探索能力有限。

### 13.2 Parameter Search

适用于：

- OKLCH 参数探索。
- 色度与明度范围调整。
- 有界颜色关系优化。

可采用网格搜索、随机搜索、分层搜索等方法。

必须设置搜索预算。

### 13.3 Evolutionary Optimization

适用于：

- 多目标优化。
- 多颜色联合调整。
- 候选多样性探索。
- Pareto 候选集构建。

可考虑 NSGA-II 等多目标进化算法。

采用前必须明确编码方式、约束处理、种群规模、停止条件和可复现性。

### 13.4 Gradient-based Optimization

适用于：

- 目标函数可微或可近似求导。
- 参数空间连续。
- 约束能够被合理处理。

并非所有色彩关系指标都连续、可微或稳定。

例如，离散色域边界、分段规则、语义类别切换和某些阈值判断可能导致优化不稳定。

因此，梯度算法只能作为特定优化器，而不是统一默认方案。

### 13.5 Hybrid Optimization

推荐最终架构采用混合策略：

```text
Constraint Filtering
        │
        ▼
Rule-based Adjustment
        │
        ▼
Parameter Search
        │
        ▼
Multi-objective Optimization
        │
        ▼
Independent Validation
        │
        ▼
Pareto Candidate Selection
```

混合算法由任务配置决定，不应固定为所有场景都执行完整流程。

## 14. 优化稳定性与收敛

### 14.1 停止条件

建议支持：

- 最大迭代次数；
- 最大计算预算；
- 目标偏差满足；
- Pareto Front 稳定；
- 连续若干轮改善低于阈值；
- 用户取消；
- 可行解不存在。

### 14.2 优化稳定性

应当评估：

- 不同随机种子下的候选稳定性；
- 初始颜色微小变化对结果的影响；
- 约束边界附近的数值稳定性；
- 色域映射对关系的影响；
- 优化前后关系图结构变化。

### 14.3 局部最优

优化结果必须说明搜索范围与策略。

不能将一次有限预算的搜索结果描述为全局最优。

推荐状态：

- Feasible Candidate：可行候选。
- Locally Optimized：局部优化结果。
- Pareto Candidate：非支配候选。
- Search Budget Exhausted：预算耗尽。
- Infeasible：不可行。
- Convergence Unconfirmed：尚未确认收敛。

## 15. 关系优化示例

### 15.1 场景

某设计系统存在以下颜色：

```text
Brand Primary
Primary Action
Secondary Action
Surface
Text Primary
Text Secondary
Border
```

发现：

- Primary Action 与 Secondary Action 区分不足。
- Text Secondary 与 Surface 对比不足。
- Brand Primary 在整体中使用比例过高。
- Border 与 Surface 的关系过弱。

### 15.2 推导关系

系统建立：

```text
Primary Action
    ├── Differentiation → Secondary Action
    ├── Contrast → Action Text
    └── Hierarchy → Surface

Text Secondary
    └── Contrast → Surface

Brand Primary
    ├── Harmony → Neutral Palette
    └── Proportion → Overall Palette

Border
    └── Differentiation → Surface
```

### 15.3 目标关系

- 主要操作和次要操作具有可辨识差异。
- 文本与背景满足适用对比度要求。
- 品牌主色保留品牌识别。
- 中性色承担主要界面承载功能。
- 边界具有足够的可识别性，但不压制内容。

### 15.4 优化过程

1. 保持 Brand Primary 的保护策略。
2. 识别 Primary Action 与 Secondary Action 的可调整空间。
3. 对 Text Secondary 和 Surface 进行联合约束分析。
4. 根据组件和区域用途调整 Border。
5. 重新分析整体色调分布与颜色面积比例。
6. 生成多个候选。
7. 验证全部硬约束。
8. 保留不同目标权衡下的 Pareto 候选。

### 15.5 预期结果

系统不应简单输出“将某个颜色变亮 10%”。

而应输出：

- 哪些关系存在问题；
- 为什么需要调整；
- 哪些颜色允许变更；
- 每个候选改变了哪些关系；
- 哪些目标得到改善；
- 哪些目标存在权衡；
- 是否产生新的问题。

## 16. 优化解释模型

```typescript
interface OptimizationExplanation {
  summary: string;

  initialFindings: Evidence[];

  targetRelationships: TargetRelation[];

  modifiedColors: ColorChangeExplanation[];

  preservedColors: string[];

  improvedRelationships: string[];

  degradedRelationships: string[];

  unresolvedRelationships: string[];

  constraintImpact: ConstraintImpact[];

  tradeoffs: OptimizationTradeoff[];

  limitations: string[];
}
```

解释必须能够追溯至：

- 原始分析；
- 关系推导；
- 目标关系；
- 约束集合；
- 优化过程；
- 独立验证结果。

优化算法不应自行生成未经证实的解释结论。

## 17. 性能与资源控制

### 17.1 计算预算

```typescript
interface OptimizationBudget {
  maxIterations?: number;

  maxCandidates?: number;

  maxEvaluationCount?: number;

  maxDurationMs?: number;

  maxMemoryBytes?: number;
}
```

### 17.2 增量优化

当仅修改少量颜色时，允许只重新计算受影响的关系。

但必须维护依赖关系：

```text
Changed Color Node
        │
        ▼
Affected Edges
        │
        ▼
Affected Hyperedges
        │
        ▼
Affected Global Metrics
        │
        ▼
Incremental Evaluation
```

如果依赖关系不完整，则必须执行全量重新评价。

### 17.3 缓存

缓存键至少应包含：

- 颜色值；
- 颜色空间；
- 关系类型；
- 上下文；
- 指标版本；
- 算法版本；
- 参数配置。

禁止仅以两个 RGB 数组作为复杂关系评价的缓存键。

## 18. 测试规范

### 18.1 关系推导测试

- 两两关系方向正确。
- 对称关系保持对称。
- 高阶关系能够正确表达。
- 低色度条件下不误判色相。
- 不同上下文能够产生不同适用结果。
- 推断来源和置信度能够追踪。

### 18.2 优化正确性测试

- 硬约束始终得到保护。
- 不可变颜色不会被修改。
- 优化后相关关系重新评价。
- 优化不会无故破坏无关颜色。
- 不可行问题能够正确报告。
- Pareto 候选符合非支配定义。

### 18.3 稳定性测试

- 相同输入和配置可复现。
- 不同随机种子具有合理探索差异。
- 数值边界行为稳定。
- 优化预算得到遵守。
- 取消操作能够终止计算。
- 增量计算结果与全量计算结果在规定容差内一致。

### 18.4 质量测试

建立固定测试集，覆盖：

1. 单色关系优化。
2. 品牌色与中性色协调。
3. UI 主要操作与次要操作区分。
4. 文本与背景对比度。
5. 多状态颜色优化。
6. 数据可视化颜色关系。
7. Light/Dark 关系一致性。
8. 多目标冲突。
9. 色域边界。
10. 多颜色高阶关系。

## 19. 分阶段实施计划

### Phase 1：关系图与推导

交付：

- ColorRelationshipGraph。
- ColorNode。
- RelationshipEdge。
- RelationshipHyperedge。
- RelationshipInferenceRule。
- 基础关系推导。
- 关系来源和置信度。

验收：能够从颜色节点、语义角色和上下文构建关系图。

### Phase 2：目标关系与偏差分析

交付：

- TargetRelation。
- RelationshipDeviation。
- 关系目标解析。
- 偏差检测。
- 关系冲突报告。

验收：能够识别现有关系与设计目标之间的差异。

### Phase 3：规则与参数优化

交付：

- Rule-based Optimizer。
- Parameter Search。
- 约束感知变换。
- 优化预算。
- 变换记录。

验收：能够对局部颜色组进行可控优化，且不违反硬约束。

### Phase 4：多目标联合优化

交付：

- Multi-objective Optimizer。
- Pareto Front。
- 候选多样性分析。
- 关系图增量更新。
- 联合优化策略。

验收：能够对多颜色系统进行联合优化，保留不同目标之间的权衡。

### Phase 5：混合算法与解释

交付：

- Hybrid Optimization。
- 稳定性分析。
- 完整优化解释。
- 算法注册与扩展。
- 性能基准。
- 优化回归测试。

验收：能够完成可复现、可解释、受约束的色彩关系优化任务。

## 20. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-core` | 关系图与优化领域模型 |
| `cus-relationship-engine` | 关系推导与关系评价 |
| `cus-constraint-engine` | 硬约束和软约束处理 |
| `cus-optimization-engine` | 优化流程与算法调度 |
| `cus-search-engine` | 搜索空间与参数探索 |
| `cus-color-engine` | 颜色空间及感知计算 |
| `cus-tonal-engine` | 色调结构相关计算 |
| `cus-validation-engine` | 优化结果独立验证 |
| `cus-analysis-engine` | 优化前后分析 |
| `cus-ai-adapter` | 设计意图与优化解释辅助 |

这些是逻辑模块建议，不要求立即拆分成独立 Package。

## 21. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-053 | 色彩优化以关系结构为核心对象 |
| CUS-ADR-054 | 关系模型同时支持节点、边和高阶关系 |
| CUS-ADR-055 | 关系推导必须保留来源和上下文 |
| CUS-ADR-056 | 目标关系与实际关系分离 |
| CUS-ADR-057 | 局部关系与全局关系共同参与优化 |
| CUS-ADR-058 | 硬约束优先于软目标 |
| CUS-ADR-059 | 多目标优化保留 Pareto 候选 |
| CUS-ADR-060 | 不使用单一不透明总分替代多维评价 |
| CUS-ADR-061 | 颜色变换必须明确所属颜色空间 |
| CUS-ADR-062 | 联合优化后必须重新评价受影响关系 |
| CUS-ADR-063 | 优化结果必须记录变换历史 |
| CUS-ADR-064 | 有限搜索结果不得宣称全局最优 |
| CUS-ADR-065 | 优化过程必须支持预算、取消与可复现性 |

## 22. 最终验收标准

- [ ] 支持完整的色彩关系图。
- [ ] 支持两两关系和高阶关系。
- [ ] 支持关系来源和上下文。
- [ ] 支持目标关系建模。
- [ ] 支持关系偏差分析。
- [ ] 支持局部与全局关系评价。
- [ ] 支持约束感知颜色变换。
- [ ] 支持多目标优化。
- [ ] 支持 Pareto 候选集。
- [ ] 支持优化预算与停止条件。
- [ ] 支持优化过程确定性配置。
- [ ] 支持优化前后关系比较。
- [ ] 支持优化解释与审计。
- [ ] 支持独立结果验证。
- [ ] 不违反 CUS-04-03 的保护与约束规则。

## 23. 最终规范结论

CUS 的关系优化能力应当从单纯的颜色数值调整升级为基于关系结构的系统优化。

本规范确立以下核心认识：

1. 颜色关系是独立于单色属性的领域对象。
2. 关系推导必须考虑语义、上下文、色调和视觉用途。
3. 关系图需要同时支持两两关系与高阶关系。
4. 目标关系与实际关系必须分离。
5. 优化必须先满足硬约束，再处理软目标。
6. 多目标优化应保留 Pareto 候选和目标权衡。
7. 颜色变换必须考虑相关关系的连锁影响。
8. 优化结果必须具备完整的证据和变换历史。
9. 有限搜索只能声明已找到的可行或非支配候选，不能无依据宣称全局最优。

最终形成：

**Relationship Inference → Relationship Graph → Target Relations → Deviation Analysis → Constraint-aware Optimization → Pareto Candidates → Independent Validation**

这使 CUS 能够从色彩候选生成进一步发展为真正理解和优化色彩系统的智能引擎。

---

**规范状态：Proposed v1.0.0**

**CUS-04 系列进度：4 / 5**

下一篇：**CUS-04-05《确定性生成与可解释性规范》**