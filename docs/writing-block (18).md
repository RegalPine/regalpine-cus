# CUS-04-01 色彩智能引擎总体架构规范

| 文档属性 | 内容 |
|---|---|
| 规范编号 | CUS-04-01 |
| 文档名称 | 色彩智能引擎总体架构规范 |
| 所属系列 | CUS-04 色彩智能与生成引擎 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 规范级别 | 核心架构规范 |
| 上游规范 | CUS-00 至 CUS-03 |
| 下游规范 | CUS-04-02 至 CUS-04-05 |
| 目标实现 | TypeScript / JavaScript 优先，核心领域模型保持平台无关 |

---

## 1. 目的与范围

### 1.1 目的

定义 Color Understanding System（CUS）的智能引擎总体架构，建立从设计对象理解到色彩分析、问题诊断、策略规划、候选生成、优化和质量验证的完整处理体系。

引擎应当能够回答以下问题：

1. 当前设计的颜色结构是什么？
2. 当前设计呈现出怎样的色调与色彩关系？
3. 哪些地方存在设计问题？
4. 问题是否真实存在，还是仅仅偏离了某种审美偏好？
5. 用户希望实现什么设计目标？
6. 在既定约束下有哪些可行的调整策略？
7. 哪些候选方案更符合设计意图？
8. 调整之后是否破坏了原有设计结构？
9. 最终结果是否可以解释、复现和验证？

### 1.2 核心定位

CUS Intelligence Engine 不是简单的 Palette Generator，也不是仅根据自然语言生成颜色的 AI 包装层。

它是一个以色彩认知、感知分析、色调结构、色彩关系、设计上下文和约束推理为基础的智能分析与设计决策引擎。

### 1.3 核心原则

| 原则 | 规范要求 |
|---|---|
| Understanding First | 必须先理解设计对象，再执行生成 |
| Analysis Before Adjustment | 分析和诊断必须先于调整 |
| Diagnosis Before Optimization | 先识别问题，再规划优化 |
| Constraints Before Preferences | 硬约束优先于软偏好 |
| Separation of Concerns | 分析、诊断、规划、生成、验证相互独立 |
| Explainability | 重要结论和决策必须能够解释 |
| Determinism | 相同输入、版本和参数应产生可复现结果 |
| Traceability | 保留输入、算法、参数和决策记录 |
| Human Control | 设计师可以审查、修改、批准和拒绝建议 |
| Context Awareness | 所有分析与生成都必须考虑设计上下文 |

### 1.4 非目标

本系列不试图：

- 构建通用大语言模型；
- 实现完整的图像生成系统；
- 替代设计师的审美判断；
- 将所有设计风格固化成模板；
- 使用单一综合评分自动决定所有设计；
- 将颜色空间算法、Theme 系统和 UI 组件实现混合为一个模块。

---

## 2. 总体架构

### 2.1 架构分层

引擎分为六个逻辑层：

1. Context Layer：上下文与设计意图；
2. Understanding Layer：设计对象理解；
3. Intelligence Layer：分析、诊断与策略推理；
4. Generation Layer：候选生成与优化；
5. Evaluation Layer：独立评价与验证；
6. Orchestration Layer：工作流编排与执行控制。

### 2.2 总体架构图

```mermaid
flowchart TB
    A[Design Input] --> B[Context Layer]
    B --> C[Understanding Layer]

    C --> D[Analysis Engine]
    D --> E[Diagnosis Engine]
    E --> F[Strategy Planner]

    F --> G[Generation Engine]
    G --> H[Optimization Engine]

    H --> I[Evaluation Engine]
    I --> J{Validation Result}

    J -->|Pass| K[Candidate Result]
    J -->|Needs Adjustment| F
    J -->|Reject| L[Rejected Candidate]

    K --> M[Explanation & Report]
    L --> M

    N[Orchestration Engine] -.-> B
    N -.-> C
    N -.-> D
    N -.-> E
    N -.-> F
    N -.-> G
    N -.-> H
    N -.-> I
```

### 2.3 架构关系

各层之间通过明确的数据契约交互。

引擎不允许出现以下情况：

- Generation Engine 直接修改原始输入；
- Analysis Engine 根据生成目标擅自修改分析结果；
- Optimization Engine 绕过约束验证；
- Evaluation Engine 依赖生成器内部评分来证明生成结果合格；
- Orchestration Engine 包含具体色彩算法；
- LLM 输出未经验证直接进入 Theme 或 Token。

---

## 3. 引擎核心领域对象

### 3.1 DesignInput

统一设计输入对象。

```typescript
interface DesignInput {
  id: string;

  type:
    | "color"
    | "palette"
    | "theme"
    | "component"
    | "page"
    | "image"
    | "design-system"
    | "custom";

  payload: unknown;

  context: DesignContext;

  metadata: InputMetadata;
}
```

### 3.2 DesignContext

```typescript
interface DesignContext {
  scenario?: string;

  platform?: string;

  colorSpace: string;

  targetGamut?: string;

  themeMode?: "light" | "dark" | "custom";

  semanticRoles?: SemanticRole[];

  brandConstraints?: BrandConstraint[];

  accessibilityRequirements?: AccessibilityRequirement[];

  designIntent?: DesignIntent;

  environment?: Record<string, unknown>;
}
```

上下文可以不完整，但必须显式记录缺失信息。

### 3.3 DesignIntent

设计意图与分析结果必须分离。

```typescript
interface DesignIntent {
  id: string;

  goals: DesignGoal[];

  preferences: DesignPreference[];

  protectedProperties: ProtectedProperty[];

  description?: string;

  source: "user" | "designer" | "system" | "imported";
}
```

### 3.4 AnalysisSnapshot

```typescript
interface AnalysisSnapshot {
  id: string;

  inputId: string;

  colorAnalysis: unknown;

  tonalAnalysis: unknown;

  relationshipAnalysis: unknown;

  styleProfile: unknown;

  hierarchyAnalysis?: unknown;

  context: DesignContext;

  coverage: AnalysisCoverage;

  provenance: Provenance;
}
```

该对象用于保存某次分析的完整结果。

后续诊断和生成必须引用明确的 AnalysisSnapshot，避免在不同阶段悄然使用不同的输入状态。

### 3.5 DesignConstraint

```typescript
interface DesignConstraint {
  id: string;

  category: string;

  target: unknown;

  priority: "hard" | "soft";

  scope: string[];

  source: string;

  rationale: string;
}
```

### 3.6 Candidate

```typescript
interface DesignCandidate {
  id: string;

  parentCandidateId?: string;

  inputSnapshotId: string;

  payload: unknown;

  appliedStrategies: string[];

  constraintStatus: ConstraintStatus;

  generationMetadata: GenerationMetadata;
}
```

候选方案不可覆盖原始设计输入。

---

## 4. Understanding Layer：设计理解层

### 4.1 职责

理解层负责将输入数据转化为可供分析引擎使用的标准化设计对象。

主要任务：

- 输入格式识别；
- 颜色提取；
- 设计区域识别；
- 语义信息解析；
- 透明度处理；
- 空间关系提取；
- 颜色编码标准化；
- 输入质量检查。

### 4.2 输入适配器

建议支持：

| 输入类型 | 处理能力 |
|---|---|
| 单个颜色 | 颜色解析与元数据提取 |
| Palette | 颜色集合与角色识别 |
| CSS Variables | CSS 变量解析 |
| Design Tokens | Token 解析 |
| Theme Object | Theme 结构解析 |
| SVG | SVG 颜色与区域提取 |
| Raster Image | 像素采样与区域分析 |
| UI Screenshot | 视觉区域与颜色结构分析 |
| Custom Object | 扩展适配器 |

### 4.3 输入质量

输入质量至少应记录：

- 解析成功率；
- 颜色数据覆盖率；
- 语义信息完整度；
- 空间信息完整度；
- 颜色空间明确程度；
- Alpha 合成条件；
- 不支持的数据类型。

### 4.4 输入标准化

所有颜色输入都必须明确：

- 原始颜色值；
- 原始颜色空间；
- 编码方式；
- Alpha；
- 转换路径；
- 目标颜色空间；
- 转换精度。

不允许把输入的 CSS 颜色字符串直接当作统一的内部颜色表示。

---

## 5. Analysis Engine：色彩分析引擎

### 5.1 职责

分析引擎负责理解设计对象的现有颜色特征，不负责修改颜色。

### 5.2 分析子系统

| 子系统 | 主要职责 |
|---|---|
| Color Attribute Analyzer | 明度、色度、色相分析 |
| Tonal Structure Analyzer | 色调跨度、分布、面积比例 |
| Color Relationship Analyzer | 颜色之间的关系分析 |
| Color Composition Analyzer | 色彩构成与比例 |
| UI Hierarchy Analyzer | UI 视觉层级 |
| Brand Analyzer | 品牌色彩结构 |
| Style Analyzer | 风格画像分析 |
| Context Analyzer | 设计上下文适配分析 |

### 5.3 分析结果

分析结果必须包含：

- 分析对象；
- 分析范围；
- 特征数据；
- 统计信息；
- 关系结构；
- 分析发现；
- 置信度；
- 不确定性；
- 数据来源；
- 算法版本。

### 5.4 分析与评价分离

分析描述当前对象是什么样。

评价判断当前对象是否满足某些要求。

例如：

- “文字颜色与背景的 WCAG 对比度为 3.2:1”是测量结果；
- “该组合不满足指定的普通文本 AA 要求”是基于适用规则的评价；
- “该颜色看起来不够优雅”则属于需要上下文和设计目标支持的审美判断。

---

## 6. Diagnosis Engine：设计问题诊断引擎

### 6.1 职责

诊断引擎负责识别设计对象与目标要求之间的差距。

诊断不能只根据数值异常判断问题。

必须结合：

- 分析证据；
- 设计上下文；
- 用户意图；
- 约束规则；
- 目标质量标准。

### 6.2 诊断类别

| 类别 | 示例 |
|---|---|
| Attribute Issue | 色度分布不符合预期 |
| Tonal Issue | 明度层级混乱 |
| Relationship Issue | 主色与强调色关系冲突 |
| Composition Issue | 强调色占比过高 |
| Hierarchy Issue | 主次信息区分不足 |
| Semantic Issue | 功能语义颜色混淆 |
| Brand Issue | 品牌核心色被错误替代 |
| Accessibility Issue | 文本对比度不满足要求 |
| Context Issue | 色彩结构不适合目标使用场景 |
| Style Issue | 当前风格偏离设计意图 |

### 6.3 Finding 模型

```typescript
interface DiagnosisFinding {
  id: string;

  category: string;

  severity: "info" | "warning" | "critical";

  subject: string[];

  description: string;

  evidence: EvidenceReference[];

  violatedConstraints?: string[];

  impact?: string;

  confidence: number;
}
```

### 6.4 问题与偏好

必须严格区分：

**设计问题：**

- 违反明确约束；
- 语义错误；
- 对比度不满足要求；
- 组件状态无法区分；
- 品牌资产受到破坏。

**设计偏好：**

- 希望更温暖；
- 希望更克制；
- 希望更明亮；
- 希望更有活力；
- 希望更接近某种风格。

偏好不是错误，偏离偏好也不自动构成缺陷。

---

## 7. Strategy Planner：策略规划引擎

### 7.1 职责

策略规划引擎根据诊断结果和设计意图，推导可能的调整方向。

它不直接修改颜色。

### 7.2 策略类别

| 策略 | 作用 |
|---|---|
| Tonal Adjustment | 调整色调结构 |
| Chroma Adjustment | 调整色度 |
| Hue Adjustment | 调整色相 |
| Relationship Adjustment | 调整颜色关系 |
| Proportion Adjustment | 调整颜色面积比例 |
| Neutral Adjustment | 调整中性色体系 |
| Brand Adaptation | 在保护品牌资产前提下进行适配 |
| Hierarchy Adjustment | 改善视觉层级 |
| Gamut Adaptation | 适配目标色域 |
| Semantic Mapping | 调整语义角色映射 |

### 7.3 策略规划输入

```typescript
interface StrategyPlanningRequest {
  snapshot: AnalysisSnapshot;

  findings: DiagnosisFinding[];

  intent: DesignIntent;

  constraints: DesignConstraint[];

  preferences: DesignPreference[];
}
```

### 7.4 策略规划结果

```typescript
interface StrategyPlan {
  id: string;

  objectives: string[];

  strategies: Strategy[];

  protectedProperties: ProtectedProperty[];

  tradeoffs: StrategyTradeoff[];

  expectedEffects: ExpectedEffect[];

  validationPlan: ValidationPlan;
}
```

### 7.5 多策略冲突

例如：

- 提高文本对比度可能改变整体色调关系；
- 增强品牌色识别可能增加视觉强调程度；
- 降低色度可能损失品牌辨识度；
- 增加色彩区分可能破坏整体协调感。

策略规划必须显式描述冲突和取舍。

不能通过静默降低硬约束来实现软偏好。

---

## 8. Generation Engine：候选生成引擎

### 8.1 职责

根据策略计划生成一个或多个颜色候选方案。

生成引擎只负责生成，不负责自行证明结果合格。

### 8.2 生成输入

- 原始 AnalysisSnapshot；
- StrategyPlan；
- DesignIntent；
- DesignConstraint；
- GenerationOptions；
- 目标颜色空间；
- 目标色域。

### 8.3 生成模式

建议支持：

| 模式 | 说明 |
|---|---|
| Single Candidate | 单个候选 |
| Multi Candidate | 多候选探索 |
| Controlled Generation | 按指定约束生成 |
| Reference Guided | 根据参考风格生成 |
| Local Adjustment | 仅调整指定区域 |
| Theme Generation | 面向 Theme 的整体生成 |

### 8.4 生成原则

1. 保留原始设计输入。
2. 保护不可修改的品牌资产。
3. 保留明确的语义约束。
4. 显式指定颜色空间。
5. 显式指定色域处理策略。
6. 记录生成参数。
7. 记录随机种子（适用时）。
8. 生成结果必须进入独立验证流程。

### 8.5 候选数量

候选数量应由任务复杂度、搜索空间和性能预算决定。

不得将候选数量固定为所有场景统一的常量。

---

## 9. Optimization Engine：候选优化引擎

### 9.1 职责

优化引擎负责在多个目标和约束之间改进候选方案。

它与生成引擎不同：

- Generation 负责产生候选；
- Optimization 负责改进候选；
- Evaluation 负责独立判断候选质量。

### 9.2 优化目标

可能包含：

- 色调结构保持；
- 色彩关系改善；
- 风格偏差降低；
- 品牌识别保持；
- 视觉层级改善；
- 对比度满足要求；
- 色域适配；
- 色彩复杂度控制。

### 9.3 多目标优化

优化问题可以抽象为：

\[
\min \mathbf{F}(x)
=
\left[
f_1(x),
f_2(x),
\dots,
f_n(x)
\right]
\]

约束：

\[
g_i(x) \leq 0
\]

\[
h_j(x) = 0
\]

其中：

- \(x\) 表示候选设计；
- \(f_i\) 表示不同优化目标；
- \(g_i\)、\(h_j\) 表示约束。

不同目标之间可能存在冲突。

因此应支持 Pareto 候选集，而不是强行压缩成一个不透明的总分。

### 9.4 优化算法扩展

根据任务选择：

- 规则搜索；
- 局部搜索；
- 网格搜索；
- 参数搜索；
- 遗传算法；
- 多目标优化；
- 贝叶斯优化；
- 其他可验证的优化方法。

算法必须通过独立接口接入，不能将某一种算法写死为系统核心。

### 9.5 优化边界

优化器不得：

- 绕过硬约束；
- 修改保护属性；
- 删除诊断证据；
- 隐藏目标冲突；
- 将未知结果伪装为确定结果。

---

## 10. Evaluation Engine：独立评价与验证引擎

### 10.1 职责

评价引擎独立验证生成和优化结果。

它不得直接复用生成器内部的成功标志作为质量结论。

### 10.2 评价维度

| 维度 | 验证内容 |
|---|---|
| Color Validity | 颜色数据合法性 |
| Gamut Validity | 目标色域合法性 |
| Tonal Consistency | 色调结构一致性 |
| Relationship Consistency | 颜色关系一致性 |
| Style Consistency | 风格意图保持 |
| Brand Compliance | 品牌约束 |
| Semantic Compliance | 语义约束 |
| Accessibility | 可访问性 |
| Theme Consistency | 主题一致性 |
| Determinism | 可复现性 |

### 10.3 评价结果

```typescript
interface EvaluationResult {
  id: string;

  candidateId: string;

  status:
    | "passed"
    | "passed-with-warnings"
    | "failed"
    | "inconclusive";

  findings: EvaluationFinding[];

  constraintResults: ConstraintResult[];

  metricResults: MetricResult[];

  summary: string;

  provenance: Provenance;
}
```

### 10.4 验证优先级

建议顺序：

1. 数据合法性；
2. 硬约束；
3. 品牌和语义约束；
4. 可访问性；
5. 色域约束；
6. 色调和关系一致性；
7. 风格目标；
8. 软偏好。

高优先级失败不能被低优先级得分抵消。

### 10.5 评价与优化循环

当候选不满足要求时：

- 生成诊断信息；
- 将问题反馈给策略规划；
- 重新生成或优化；
- 再次执行独立验证。

循环次数、时间和计算预算必须可配置。

---

## 11. Orchestration Engine：工作流编排引擎

### 11.1 职责

编排引擎负责管理各子系统的执行顺序、状态、数据引用和失败处理。

它不负责实现具体的颜色算法。

### 11.2 标准工作流

```mermaid
stateDiagram-v2
    [*] --> Input
    Input --> Understanding
    Understanding --> Analysis
    Analysis --> Diagnosis
    Diagnosis --> Planning
    Planning --> Generation
    Generation --> Optimization
    Optimization --> Evaluation

    Evaluation --> Completed: Passed
    Evaluation --> Planning: Retry
    Evaluation --> Failed: Rejected
    Evaluation --> Inconclusive: Insufficient Data

    Completed --> [*]
    Failed --> [*]
    Inconclusive --> [*]
```

### 11.3 工作流状态

```typescript
type WorkflowStatus =
  | "created"
  | "running"
  | "waiting-for-review"
  | "completed"
  | "failed"
  | "cancelled";
```

每个阶段还应具有独立的执行状态。

### 11.4 人工审查节点

支持：

- 审查分析结果；
- 确认诊断；
- 修改设计意图；
- 批准策略计划；
- 选择候选；
- 批准最终方案。

自动化程度必须可配置。

---

## 12. AI 与规则引擎的职责边界

### 12.1 确定性算法

适合由确定性算法实现：

- 颜色空间转换；
- 色差计算；
- 对比度计算；
- 色域检测；
- 色调统计；
- 面积比例；
- 颜色关系的基础度量；
- 硬约束验证。

### 12.2 规则引擎

适合由规则系统实现：

- 明确的设计规范；
- 品牌资产保护；
- 语义映射；
- 约束冲突识别；
- 设计规则检查；
- 固定策略选择。

### 12.3 AI 辅助能力

适合 AI 辅助：

- 自然语言意图解析；
- 视觉风格描述；
- 模糊偏好理解；
- 设计方案解释；
- 多种策略的文字说明；
- 非结构化输入信息提取。

### 12.4 LLM 输出约束

LLM 不得直接：

- 替代确定性色彩计算；
- 自行宣布 WCAG 合规；
- 自行决定品牌资产可以被修改；
- 输出未经验证的最终颜色；
- 绕过约束验证；
- 修改原始分析快照。

LLM 输出应先转换为结构化对象，再经过规则校验。

### 12.5 混合决策

建议采用：

```text
User Intent
    |
    v
AI Intent Interpretation
    |
    v
Structured Intent
    |
    v
Rule Validation
    |
    v
Deterministic Analysis
    |
    v
Strategy Planning
    |
    v
Candidate Generation
    |
    v
Independent Validation
```

AI 提供理解与解释能力，确定性算法提供可测量和可复现的计算能力。

---

## 13. 统一数据契约

### 13.1 核心数据流

```text
DesignInput
    |
    v
NormalizedDesign
    |
    v
AnalysisSnapshot
    |
    v
DiagnosisReport
    |
    v
StrategyPlan
    |
    v
DesignCandidate[]
    |
    v
OptimizationResult[]
    |
    v
EvaluationResult[]
    |
    v
FinalDesignResult
```

### 13.2 FinalDesignResult

```typescript
interface FinalDesignResult {
  id: string;

  sourceInputId: string;

  sourceSnapshotId: string;

  selectedCandidateId: string;

  evaluationResultId: string;

  appliedStrategies: string[];

  changes: DesignChange[];

  explanation: ExplanationReport;

  provenance: Provenance;
}
```

### 13.3 版本化原则

以下对象必须支持版本化：

- 输入数据契约；
- 分析结果；
- 风格画像；
- 约束；
- 策略；
- 候选；
- 评价结果；
- 算法实现；
- 规则集。

当算法版本发生变化时，不应覆盖历史分析结果。

---

## 14. 异常处理与降级

### 14.1 异常类别

- 输入无法解析；
- 色彩空间未知；
- 颜色转换失败；
- 语义信息缺失；
- 采样不完整；
- 约束相互冲突；
- 无可行候选；
- 优化超时；
- 验证失败；
- AI 输出格式错误。

### 14.2 降级原则

当某个分析维度不可用时：

1. 保留已完成的分析；
2. 标记缺失维度；
3. 降低结论置信度；
4. 不推测不存在的证据；
5. 禁止将部分结果标记为完整结果。

### 14.3 无可行解

当硬约束之间发生冲突时，应输出：

- 冲突约束；
- 冲突来源；
- 受影响对象；
- 无解原因；
- 可选的人工处理建议。

不得静默删除约束以制造一个表面成功的结果。

---

## 15. 安全性与资源治理

### 15.1 输入安全

外部设计文件、CSS、SVG、JSON 和图像均应视为不可信输入。

必须实施：

- 输入大小限制；
- 文件格式校验；
- 解析深度限制；
- 资源使用限制；
- 非法结构拒绝；
- 外部资源访问限制。

### 15.2 执行预算

工作流应支持：

- 时间预算；
- 内存预算；
- 候选数量预算；
- 优化迭代预算；
- AI 调用预算；
- 并发任务限制。

### 15.3 可取消性

长时间分析和优化任务必须支持取消。

取消操作不得破坏已经完成的分析快照和历史结果。

---

## 16. 工程模块与依赖边界

### 16.1 目标模块

```text
packages/
├── core/
├── color-engine/
├── tonal-engine/
├── relationship-engine/
├── style-engine/
├── analysis-engine/
├── diagnosis-engine/
├── strategy-engine/
├── palette-engine/
├── generation-engine/
├── optimization-engine/
├── evaluation-engine/
├── validation/
├── workflow-engine/
├── ai-adapter/
├── theme-engine/
├── studio/
└── export/
```

### 16.2 模块职责

| 模块 | 职责 |
|---|---|
| core | 基础领域模型、类型和数据契约 |
| color-engine | 颜色空间与颜色属性计算 |
| tonal-engine | 色调结构分析 |
| relationship-engine | 色彩关系分析 |
| style-engine | 风格画像 |
| analysis-engine | 分析任务组合 |
| diagnosis-engine | 问题诊断 |
| strategy-engine | 策略规划 |
| palette-engine | 调色板领域能力 |
| generation-engine | 候选生成 |
| optimization-engine | 多目标优化 |
| evaluation-engine | 独立评价 |
| validation | 约束验证 |
| workflow-engine | 工作流编排 |
| ai-adapter | AI 能力接入 |
| theme-engine | Theme 结构与映射 |
| studio | 设计工作台 |
| export | 报告和数据导出 |

### 16.3 依赖原则

- `core` 不依赖任何业务引擎；
- 基础色彩算法不依赖 AI；
- Analysis 不依赖 Generation；
- Diagnosis 消费 Analysis；
- Strategy 消费 Diagnosis 和 Design Intent；
- Generation 消费 Strategy；
- Optimization 消费 Candidate；
- Evaluation 独立验证 Candidate；
- Workflow 通过接口编排各个引擎；
- Studio 通过公开应用服务访问领域能力。

### 16.4 不允许的依赖

```text
color-engine -> ai-adapter
analysis-engine -> generation-engine
evaluation-engine -> generation-engine.internal
core -> studio
core -> theme-engine
```

---

## 17. 可观测性与审计

每个工作流至少记录：

- Workflow ID；
- Input ID；
- Analysis Snapshot ID；
- 执行阶段；
- 算法版本；
- 规则版本；
- AI 模型及配置（适用时）；
- 运行时间；
- 资源消耗；
- 候选数量；
- 验证结果；
- 人工干预记录。

### 17.1 审计事件

建议事件类型：

```typescript
type EngineEventType =
  | "input.accepted"
  | "input.normalized"
  | "analysis.completed"
  | "diagnosis.completed"
  | "strategy.planned"
  | "candidate.generated"
  | "candidate.optimized"
  | "evaluation.completed"
  | "review.approved"
  | "workflow.completed"
  | "workflow.failed";
```

事件记录应可用于问题追踪和结果复现。

---

## 18. 测试与质量要求

### 18.1 单元测试

覆盖各基础算法和领域对象。

### 18.2 集成测试

覆盖：

- 分析到诊断；
- 诊断到策略；
- 策略到生成；
- 生成到优化；
- 优化到验证；
- 完整工作流。

### 18.3 不变量测试

必须验证：

1. 原始输入不可被生成流程覆盖。
2. 硬约束失败不能被软偏好得分抵消。
3. 不完整分析不得标记为完整。
4. 评价结果必须关联具体候选版本。
5. 相同确定性输入与配置应具有可复现结果。
6. AI 输出必须经过结构校验。
7. 不同颜色空间的数据不得未经转换直接比较。
8. 历史结果必须保留其算法和规则版本。

### 18.4 性能测试

分别测量：

- 单色分析；
- Palette 分析；
- Theme 分析；
- 图像采样；
- 页面分析；
- 多候选生成；
- 多目标优化；
- 完整工作流。

性能基准必须注明硬件、数据规模、运行环境和测试配置。

---

## 19. 分阶段实施计划

### Phase 1：核心领域模型

目标：

- 建立统一输入模型；
- 建立上下文模型；
- 建立设计意图；
- 建立约束模型；
- 建立候选模型；
- 建立评价结果模型。

验收：领域对象可独立创建、序列化和校验。

### Phase 2：分析与诊断

目标：

- 集成 CUS-01、CUS-02、CUS-03；
- 实现 AnalysisSnapshot；
- 实现 DiagnosisFinding；
- 实现基础诊断规则。

验收：能够从输入生成可解释的分析与诊断报告。

### Phase 3：策略与生成

目标：

- 建立 Strategy Planner；
- 建立策略注册机制；
- 实现基础 Palette Candidate Generator；
- 实现多候选管理。

验收：策略可以被独立审查，生成结果能够关联策略来源。

### Phase 4：优化与评价

目标：

- 建立多目标优化接口；
- 实现约束验证；
- 实现独立评价；
- 建立优化反馈循环。

验收：候选可以在约束下优化，且结果能够独立验证。

### Phase 5：工作流与 AI 接入

目标：

- 实现工作流编排；
- 实现人工审查节点；
- 接入自然语言意图解析；
- 建立 AI 结构化输出校验；
- 建立审计与复现能力。

验收：完整工作流可执行、可中断、可恢复、可审计。

### Phase 6：Theme 与 Studio 集成

目标：

- 对接 CUS-05；
- 对接 CUS-06；
- 对接 CUS-07；
- 实现分析、诊断、生成和验证的一体化交互。

验收：能够在设计工作台完成从理解到验证的闭环。

---

## 20. 总体验收标准

CUS Intelligence Engine 的总体实现必须满足：

1. 能够接收多种设计输入。
2. 能够标准化颜色数据和设计上下文。
3. 能够独立执行颜色、色调、关系和风格分析。
4. 能够区分客观问题和主观偏好。
5. 能够生成具有证据的诊断结果。
6. 能够根据意图和约束规划调整策略。
7. 能够生成多个候选设计。
8. 能够执行多目标优化。
9. 能够独立验证候选设计。
10. 能够处理约束冲突和无可行解情况。
11. 能够记录完整工作流和决策历史。
12. 能够在必要阶段引入人工审查。
13. 能够接入 AI，但不依赖 AI 执行基础色彩计算。
14. 能够保证历史结果可追溯。
15. 能够为 Theme 和 Designer Studio 提供稳定服务接口。

---

## 21. 冻结性架构结论

1. CUS Intelligence Engine 是色彩理解、分析、诊断、规划、生成、优化和验证的完整智能引擎。
2. 引擎采用分层、模块化和工作流编排架构。
3. Understanding、Analysis、Diagnosis、Strategy、Generation、Optimization、Evaluation 必须保持职责分离。
4. Analysis 不修改原始颜色，Generation 不覆盖原始输入。
5. 硬约束优先于软偏好。
6. 设计问题与设计偏好必须分开处理。
7. 多目标优化必须支持目标冲突和 Pareto 候选。
8. Evaluation 必须独立于 Generation。
9. AI 主要负责意图理解、辅助推理和解释，不替代确定性色彩计算和硬约束验证。
10. 所有关键结果必须可解释、可追溯、可复现。
11. Workflow Engine 只负责编排，不实现具体色彩算法。
12. Theme 和 Studio 是引擎的消费方，不应成为核心领域模型的依赖。
13. 本规范定义的是目标架构，不代表现有仓库已具备这些模块。

---

**文档结束**