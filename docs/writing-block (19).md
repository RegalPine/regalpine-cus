# CUS-04-02 色彩分析与诊断引擎规范

| 文档属性 | 内容 |
|---|---|
| 规范编号 | CUS-04-02 |
| 文档名称 | 色彩分析与诊断引擎规范 |
| 所属系列 | CUS-04 色彩智能与生成引擎 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 规范级别 | 核心引擎规范 |
| 上游规范 | CUS-01、CUS-02、CUS-03、CUS-04-01 |
| 下游规范 | CUS-04-03、CUS-04-04、CUS-04-05 |

---

## 1. 目的与范围

### 1.1 目的

定义 CUS 分析引擎与诊断引擎的职责、处理流程、数据模型、算法接口和质量要求。

分析引擎回答：

- 当前设计对象具有什么颜色特征？
- 色调结构如何分布？
- 颜色之间具有什么关系？
- 视觉层级如何形成？
- 当前对象呈现出什么风格特征？

诊断引擎回答：

- 当前设计是否存在问题？
- 问题出现在哪个对象或区域？
- 问题违反了什么约束？
- 问题可能造成什么影响？
- 判断依据是什么？
- 结论的可信程度如何？

### 1.2 核心原则

**分析负责描述事实，诊断负责判断问题。**

分析结果不能直接等同于设计质量评价。诊断必须基于明确的设计意图、规则、上下文或质量要求。

### 1.3 规范范围

本规范定义：

1. 分析对象与分析范围；
2. 标准分析管线；
3. 分析任务调度；
4. 颜色属性分析；
5. 色调结构分析；
6. 色彩关系分析；
7. 色彩构成分析；
8. 视觉层级分析；
9. 品牌与风格分析；
10. 诊断规则体系；
11. 证据与置信度模型；
12. 问题严重程度；
13. 诊断报告；
14. 分析与诊断 API；
15. 测试和验收要求。

本规范不定义候选颜色生成、优化算法和最终 Theme 输出。这些能力分别由 CUS-04-03、CUS-04-04 和 CUS-05 系列负责。

---

## 2. 分析与诊断的领域边界

### 2.1 Analysis

Analysis 是对设计对象进行可测量、可观察和可推导特征提取的过程。

分析结果包括：

- 原始数据；
- 统计特征；
- 感知属性；
- 关系结构；
- 区域信息；
- 分析发现；
- 不确定性；
- 证据来源。

### 2.2 Diagnosis

Diagnosis 是根据分析结果与目标要求之间的关系，识别潜在缺陷、约束违反、结构冲突和设计偏差的过程。

诊断结果必须关联：

- 分析结果；
- 规则或设计意图；
- 适用上下文；
- 判断逻辑；
- 证据；
- 影响；
- 置信度。

### 2.3 Evaluation

Evaluation 是对对象是否达到指定质量标准进行评价。

它与 Diagnosis 有联系，但职责不同。

例如：

| 类型 | 示例 |
|---|---|
| Analysis | 两种颜色的对比度为 3.1:1 |
| Diagnosis | 该颜色组合不满足指定的普通文本 AA 对比度要求 |
| Evaluation | 当前 Theme 的文本可访问性验证未通过 |

### 2.4 Recommendation

Recommendation 是针对问题提出的处理建议。

它不能与诊断结论混合。

例如：

- 诊断：正文文字与背景的对比度低于要求；
- 建议：提高文字与背景的亮度差，或调整背景颜色；
- 执行：由后续策略规划和生成引擎完成。

---

## 3. 分析对象与范围模型

### 3.1 AnalysisSubject

分析对象可以是：

- Color；
- Palette；
- Theme；
- Design Token Set；
- UI Component；
- UI Page；
- Screenshot；
- Image；
- Brand Color System；
- Custom Design Object。

### 3.2 AnalysisScope

分析范围决定哪些数据参与分析。

```typescript
interface AnalysisScope {
  subjectId: string;

  regionIds?: string[];

  includeHidden?: boolean;

  includeTransparent?: boolean;

  includeDisabledStates?: boolean;

  includeInteractionStates?: boolean;

  includeDecorativeElements?: boolean;

  semanticRoles?: string[];

  samplingStrategy?: SamplingStrategy;

  exclusions?: AnalysisExclusion[];
}
```

范围必须具有明确边界。

不能在分析结果中只写“分析了整个页面”，却无法确定页面中哪些区域实际参与了计算。

### 3.3 Scope Completeness

定义分析覆盖程度：

```typescript
interface AnalysisCoverage {
  totalElements?: number;

  analyzedElements?: number;

  excludedElements?: number;

  unsupportedElements?: number;

  coveredAreaRatio?: number;

  semanticCoverage?: number;

  spatialCoverage?: number;

  completeness: "complete" | "partial" | "limited";

  limitations: string[];
}
```

覆盖率不能被直接解释为分析准确率。

### 3.4 采样策略

支持：

| 策略 | 说明 |
|---|---|
| Full Sampling | 全量采样 |
| Uniform Sampling | 均匀采样 |
| Stratified Sampling | 分层采样 |
| Region Sampling | 按视觉区域采样 |
| Semantic Sampling | 按语义角色采样 |
| Weighted Sampling | 按明确权重采样 |
| Adaptive Sampling | 根据分析目标调整采样 |

每种策略必须记录参数和适用范围。

---

## 4. 标准分析管线

### 4.1 分析流程

```mermaid
flowchart TB
    A[Analysis Request] --> B[Scope Resolution]
    B --> C[Input Normalization]
    C --> D[Data Extraction]
    D --> E[Color Attribute Analysis]
    D --> F[Tonal Structure Analysis]
    D --> G[Color Relationship Analysis]
    D --> H[Composition Analysis]
    D --> I[Hierarchy Analysis]
    E --> J[Feature Aggregation]
    F --> J
    G --> J
    H --> J
    I --> J
    J --> K[Style Profile]
    K --> L[Analysis Snapshot]
    L --> M[Analysis Report]
```

### 4.2 阶段职责

| 阶段 | 职责 | 输出 |
|---|---|---|
| Scope Resolution | 确定分析对象和范围 | Resolved Scope |
| Input Normalization | 标准化输入 | Normalized Input |
| Data Extraction | 提取颜色和区域数据 | Extracted Data |
| Feature Analysis | 执行各类分析 | Feature Results |
| Feature Aggregation | 组织分析特征 | Feature Set |
| Style Analysis | 推导风格画像 | Style Profile |
| Snapshot Creation | 固化本次分析结果 | Analysis Snapshot |
| Report Generation | 输出可读分析报告 | Analysis Report |

### 4.3 并行分析

相互独立的分析任务可以并行执行。

例如颜色属性、色调结构和颜色关系分析可以并行，但必须使用兼容的输入快照和分析上下文。

如果某项分析依赖其他分析结果，必须显式声明依赖关系。

### 4.4 增量分析

支持局部变化后的增量分析。

例如：

- 单个 Token 改变；
- 单个组件颜色改变；
- 某个页面区域改变；
- 某个品牌颜色资产更新。

增量分析必须记录受影响的依赖节点。

如果变化可能影响全局关系或色调结构，则必须重新计算相关分析，不能只更新单个颜色的统计值。

---

## 5. 颜色属性分析子系统

### 5.1 分析维度

颜色属性分析基于 CUS-01 系列。

包括：

- Color Space；
- Lightness；
- Chroma；
- Hue；
- Alpha；
- Gamut；
- Color Difference；
- Contrast。

### 5.2 分析原则

不同颜色空间中的数值必须保留各自的定义。

例如：

- OKLab L 不等于 CIELAB L*；
- OKLCH C 不等于 HSL Saturation；
- WCAG Relative Luminance 不等于感知明度；
- ΔE00 不等于 ΔEOK。

分析引擎不得将这些数值混用。

### 5.3 Color Attribute Result

```typescript
interface ColorAttributeResult {
  colorId: string;

  sourceColor: ColorReference;

  colorSpace: string;

  lightness?: MeasurementResult;

  chroma?: MeasurementResult;

  hue?: MeasurementResult;

  alpha?: MeasurementResult;

  gamutStatus?: GamutStatus;

  metadata: AnalysisMetadata;
}
```

### 5.4 集合统计

对 Palette 或 Theme 进行分析时，支持：

- 均值；
- 中位数；
- 分位数；
- 方差；
- 标准差；
- 极值；
- 分布区间；
- 色相环形统计；
- 色度集中程度。

统计结果必须说明采样方式和权重。

### 5.5 色相统计

色相是环形变量，不能直接使用普通算术平均值。

例如 359° 与 1° 应当被视为相近方向，而不是相差 358°。

应采用环形统计方法，并记录低色度颜色的色相不确定性。

---

## 6. 色调结构分析子系统

### 6.1 依据规范

本子系统执行：

- CUS-02-01 色调理论与领域模型；
- CUS-02-02 色调跨度分析；
- CUS-02-03 色调分布分析；
- CUS-02-04 色调面积比例分析；
- CUS-02-05 UI 视觉层级与色调映射。

### 6.2 分析结果

```typescript
interface TonalAnalysisResult {
  tonalRange: unknown;

  tonalDistribution: unknown;

  tonalProportion: unknown;

  spatialDistribution?: unknown;

  hierarchyMapping?: unknown;

  findings: AnalysisFinding[];
}
```

### 6.3 关键分析问题

- 明度范围是否过度集中？
- 主要明度区域是否清晰？
- 高亮和暗部是否具有明确作用？
- 明度面积比例是否符合设计结构？
- 组件之间是否形成有效层级？
- 重要信息是否获得足够的视觉区分？

### 6.4 诊断限制

整体色调跨度不能代替文本对比度验证。

色调分布的多峰不能直接说明空间区域之间存在独立关系。

像素面积比例不能直接代替视觉重要程度。

---

## 7. 色彩关系分析子系统

### 7.1 分析依据

使用 CUS-03-01 定义的 Color Relationship Model。

### 7.2 关系类型

- Perceptual Attribute Relation；
- Similarity Relation；
- Difference Relation；
- Contrast Relation；
- Harmony Relation；
- Differentiation Relation；
- Semantic Relation；
- Hierarchy Relation；
- Spatial Relation；
- Brand Relation。

### 7.3 关系图

```typescript
interface ColorRelationshipGraph {
  nodes: ColorRelationshipNode[];

  edges: ColorRelationshipEdge[];

  hyperEdges?: ColorRelationshipHyperEdge[];

  context: RelationshipContext;

  metadata: AnalysisMetadata;
}
```

### 7.4 关系分析结果

应包含：

- 关系类型；
- 关系方向；
- 关系强度；
- 关系置信度；
- 关联颜色；
- 关系上下文；
- 判断依据；
- 潜在冲突。

### 7.5 关系异常

例如：

- 强调色与背景缺少必要区分；
- 同一语义角色存在不合理差异；
- 品牌色之间缺少明确的层级关系；
- 功能颜色与品牌颜色产生语义混淆；
- 多种颜色关系在局部区域形成视觉竞争。

关系异常必须基于上下文，不应将所有高对比关系都视为冲突。

---

## 8. 色彩构成分析子系统

### 8.1 目的

分析颜色在整体设计中的使用比例和组织方式。

### 8.2 分析维度

- 颜色类别；
- 颜色数量；
- 面积比例；
- 区域分布；
- 主色与辅助色比例；
- 中性色与彩色比例；
- 强调色占比；
- 功能色占比。

### 8.3 Composition Result

```typescript
interface ColorCompositionResult {
  regions: ColorCompositionRegion[];

  categoryRatios: Record<string, number>;

  dominantColors: string[];

  accentColors: string[];

  neutralRatio?: number;

  unclassifiedRatio?: number;

  measurementContext: AreaMeasurementContext;
}
```

### 8.4 重要边界

颜色数量多不等于色彩复杂度高。

强调色面积小不等于强调效果弱。

主色面积最大不等于视觉权重最高。

面积比例必须和语义、位置、对比度等其他因素结合分析。

---

## 9. UI 视觉层级分析子系统

### 9.1 目的

分析 UI 中颜色与其他视觉属性共同构成的层级结构。

### 9.2 分析因素

- 明度差异；
- 色度差异；
- 色相差异；
- 文本对比度；
- 区域面积；
- 空间位置；
- 字体大小；
- 组件尺寸；
- 边框与形状；
- 交互状态。

### 9.3 Hierarchy Result

```typescript
interface HierarchyAnalysisResult {
  elements: HierarchyElementResult[];

  relations: HierarchyRelationResult[];

  levels: HierarchyLevelResult[];

  conflicts: HierarchyConflict[];

  coverage: AnalysisCoverage;
}
```

### 9.4 交互状态

分析时应考虑：

- Default；
- Hover；
- Focus；
- Active；
- Selected；
- Disabled；
- Loading；
- Error；
- Success。

不同状态之间应保持语义可识别性。

### 9.5 可访问性边界

颜色分析可以提供对比度数据，但最终合规判断必须使用适用的规范和正确的计算上下文。

WCAG 2.x 对比度计算应使用规定的相对亮度方法，不得用 OKLab L 差异代替。

---

## 10. 品牌与风格分析

### 10.1 品牌分析

依据 CUS-03-03。

重点识别：

- 核心品牌色；
- 扩展品牌色；
- 中性色体系；
- 品牌色使用比例；
- 品牌识别保持；
- 品牌资产保护状态。

### 10.2 风格分析

依据 CUS-03-04。

重点识别：

- 色调特征；
- 色彩属性特征；
- 色彩关系特征；
- 色彩构成特征；
- 视觉层级特征；
- 品牌表达特征；
- 场景特征。

### 10.3 风格判断边界

不得从单一特征直接推断整体风格。

例如：

- 高明度不等于轻盈；
- 低色度不等于高级；
- 暖色不等于温馨；
- 高对比度不等于现代；
- 多色不等于活泼。

此类描述只能作为结合上下文的解释性判断。

---

## 11. 统一分析结果模型

### 11.1 AnalysisResult

```typescript
interface AnalysisResult {
  id: string;

  inputId: string;

  scope: AnalysisScope;

  context: DesignContext;

  colorAttributes: ColorAttributeAnalysisResult;

  tonalStructure: TonalAnalysisResult;

  colorRelationships: RelationshipAnalysisResult;

  composition: ColorCompositionResult;

  hierarchy?: HierarchyAnalysisResult;

  brand?: BrandAnalysisResult;

  style?: StyleProfile;

  findings: AnalysisFinding[];

  coverage: AnalysisCoverage;

  confidence: number;

  limitations: string[];

  provenance: Provenance;
}
```

### 11.2 AnalysisFinding

```typescript
interface AnalysisFinding {
  id: string;

  category: string;

  description: string;

  evidence: EvidenceReference[];

  confidence: number;

  scope: string[];
}
```

### 11.3 分析结果不可变性

AnalysisResult 应视为不可变快照。

任何后续调整都必须创建新的分析结果，而不是直接修改旧结果。

这样才能保证诊断、候选生成和验证结果之间具有稳定的引用关系。

---

## 12. Diagnosis Engine：诊断引擎

### 12.1 诊断输入

诊断引擎接收：

- AnalysisResult；
- DesignIntent；
- DesignConstraint；
- DiagnosticRuleSet；
- EvaluationContext。

### 12.2 诊断类别

| 类别 | 说明 |
|---|---|
| Data Issue | 输入数据问题 |
| Color Attribute Issue | 颜色属性问题 |
| Tonal Issue | 色调结构问题 |
| Relationship Issue | 颜色关系问题 |
| Composition Issue | 色彩构成问题 |
| Hierarchy Issue | 视觉层级问题 |
| Semantic Issue | 语义映射问题 |
| Brand Issue | 品牌资产或识别问题 |
| Accessibility Issue | 可访问性问题 |
| Style Deviation | 风格偏差 |
| Context Mismatch | 场景适配问题 |

### 12.3 诊断规则模型

```typescript
interface DiagnosticRule {
  id: string;

  version: string;

  category: string;

  description: string;

  applicability: RuleApplicability;

  condition: RuleCondition;

  severityPolicy: SeverityPolicy;

  evidencePolicy: EvidencePolicy;

  remediationHint?: string;
}
```

规则必须声明适用条件。

不满足适用条件时，规则结果应为 Not Applicable 或 Inconclusive，而不是强行判定通过或失败。

### 12.4 诊断执行流程

```mermaid
flowchart TB
    A[Analysis Result] --> B[Load Design Intent]
    B --> C[Resolve Constraints]
    C --> D[Select Applicable Rules]
    D --> E[Evaluate Rule Conditions]
    E --> F[Collect Evidence]
    F --> G[Determine Severity]
    G --> H[Calculate Confidence]
    H --> I[Deduplicate Findings]
    I --> J[Build Diagnosis Report]
```

---

## 13. 问题严重程度模型

### 13.1 Severity

问题严重程度用于表达诊断问题的影响等级。

建议定义：

| 等级 | 含义 |
|---|---|
| Critical | 关键约束被违反，或存在重大功能影响 |
| High | 明显影响可用性、语义或设计目标 |
| Medium | 对视觉质量或一致性造成可观察影响 |
| Low | 局部或轻微偏差 |
| Info | 提示性发现，不构成明确缺陷 |

### 13.2 Severity 不等于 Confidence

Severity 表示影响程度。

Confidence 表示判断可信程度。

例如：

一个潜在的严重问题可能具有较低置信度。此时应标记为需要进一步检查，而不能将其当作已经确认的 Critical 缺陷。

### 13.3 SeverityPolicy

```typescript
interface SeverityPolicy {
  level: "critical" | "high" | "medium" | "low" | "info";

  impact: string;

  scope: string;

  rationale: string;

  requiredEvidence: string[];
}
```

严重程度必须有依据，不能简单通过某个颜色指标的偏差大小决定。

---

## 14. 证据与置信度模型

### 14.1 Evidence

证据是诊断结论的基础。

```typescript
interface EvidenceReference {
  id: string;

  type:
    | "measurement"
    | "statistical"
    | "relationship"
    | "rule"
    | "semantic"
    | "visual"
    | "human";

  sourceId: string;

  description: string;

  value?: unknown;

  context?: Record<string, unknown>;

  provenance: Provenance;
}
```

### 14.2 Evidence Quality

证据质量需要考虑：

- 来源可靠性；
- 数据完整性；
- 测量精度；
- 上下文完整性；
- 采样覆盖；
- 算法适用性。

### 14.3 Confidence

置信度不能简单理解为算法输出的一个概率。

系统应明确置信度的来源。

建议拆分为：

```typescript
interface ConfidenceAssessment {
  overall: number;

  dataConfidence: number;

  measurementConfidence: number;

  ruleConfidence: number;

  contextConfidence: number;

  uncertainty: string[];
}
```

这些子项不能在没有统计依据的情况下直接通过简单平均得到整体置信度。

### 14.4 不确定性处理

支持：

- Insufficient Data；
- Ambiguous Context；
- Uncertain Measurement；
- Rule Conflict；
- Unsupported Input；
- Human Review Required。

### 14.5 Inconclusive

当证据不足时，应允许返回 Inconclusive。

不能为了让报告完整而强制给出结论。

---

## 15. 问题去重与关联

### 15.1 去重目的

同一个根本问题可能由多个规则发现。

例如：

文字对比度不足可能同时触发：

- 对比度规则；
- 文本可读性规则；
- UI 层级规则。

这些发现可能需要关联，而不一定是三个完全独立的问题。

### 15.2 关联模型

```typescript
interface FindingRelationship {
  sourceFindingId: string;

  targetFindingId: string;

  relation:
    | "duplicate"
    | "caused-by"
    | "related-to"
    | "conflicts-with"
    | "subsumes";
}
```

### 15.3 根因分析

系统可以识别可能的根因，例如：

- 背景颜色选择不合理；
- 语义角色映射错误；
- 色调层级不足；
- 强调色使用过度。

但根因必须标记为推断结果，并保留证据链。

---

## 16. 诊断报告模型

### 16.1 DiagnosisReport

```typescript
interface DiagnosisReport {
  id: string;

  analysisResultId: string;

  findings: DiagnosisFinding[];

  relationships: FindingRelationship[];

  summary: DiagnosisSummary;

  coverage: AnalysisCoverage;

  limitations: string[];

  provenance: Provenance;
}
```

### 16.2 DiagnosisSummary

```typescript
interface DiagnosisSummary {
  totalFindings: number;

  criticalCount: number;

  highCount: number;

  mediumCount: number;

  lowCount: number;

  infoCount: number;

  inconclusiveCount: number;

  majorThemes: string[];
}
```

### 16.3 报告内容

报告至少包括：

1. 分析对象；
2. 分析范围；
3. 输入完整性；
4. 主要分析发现；
5. 诊断问题；
6. 问题严重程度；
7. 证据；
8. 置信度；
9. 可能影响；
10. 建议；
11. 分析限制；
12. 规则和算法版本。

### 16.4 建议的表达结构

```text
问题：
正文文字与背景的对比度不足。

证据：
当前计算结果低于指定的对比度要求。

影响：
可能降低正文信息的可读性。

适用条件：
当前文本类型、字号、背景和显示上下文。

判断：
未通过指定规则。

置信度：
基于已知颜色和背景计算，测量置信度较高。

建议：
调整文字或背景颜色，并重新执行验证。
```

上述示例只说明报告结构，不代表某个具体设计已经完成实际测量。

---

## 17. API 设计

### 17.1 AnalysisService

```typescript
interface AnalysisService {
  analyze(
    request: AnalysisRequest
  ): Promise<AnalysisResult>;

  getSnapshot(
    id: string
  ): Promise<AnalysisResult>;
}
```

### 17.2 AnalyzerRegistry

```typescript
interface AnalyzerRegistry {
  register(
    analyzer: Analyzer
  ): void;

  get(
    id: string
  ): Analyzer | undefined;

  list(): AnalyzerDescriptor[];
}
```

### 17.3 DiagnosisService

```typescript
interface DiagnosisService {
  diagnose(
    request: DiagnosisRequest
  ): Promise<DiagnosisReport>;
}
```

### 17.4 DiagnosticRuleRegistry

```typescript
interface DiagnosticRuleRegistry {
  register(
    rule: DiagnosticRule
  ): void;

  resolve(
    context: EvaluationContext
  ): DiagnosticRule[];

  get(
    id: string,
    version?: string
  ): DiagnosticRule | undefined;
}
```

### 17.5 AnalysisRequest

```typescript
interface AnalysisRequest {
  input: DesignInput;

  scope: AnalysisScope;

  analyzers?: string[];

  options?: Record<string, unknown>;

  executionBudget?: ExecutionBudget;
}
```

### 17.6 DiagnosisRequest

```typescript
interface DiagnosisRequest {
  analysisResultId: string;

  intent?: DesignIntent;

  constraints: DesignConstraint[];

  ruleSetIds?: string[];

  options?: DiagnosisOptions;
}
```

### 17.7 同步与异步执行

小型颜色和 Palette 分析可以提供同步 API。

页面截图分析、大型 Theme 分析和复杂诊断应支持异步任务。

任务状态必须能够查询、取消和恢复。

---

## 18. 扩展机制

### 18.1 Analyzer Plugin

分析器可以通过插件形式扩展。

例如：

- Custom Brand Analyzer；
- Accessibility Analyzer；
- Chart Color Analyzer；
- Data Visualization Analyzer；
- Image Color Analyzer。

### 18.2 Diagnostic Rule Plugin

规则插件可以定义：

- 规则元数据；
- 适用条件；
- 判断逻辑；
- 证据要求；
- 严重程度策略；
- 建议模板。

### 18.3 扩展约束

插件不得：

- 修改历史分析快照；
- 绕过数据校验；
- 隐藏规则失败；
- 未声明适用条件；
- 覆盖核心规则的含义。

扩展必须具有唯一标识和版本。

---

## 19. 测试规范

### 19.1 颜色属性分析测试

覆盖：

- 不同颜色空间；
- 不同编码；
- 不同白点；
- 低色度色相不确定性；
- 超出色域颜色；
- Alpha 合成；
- 环形色相统计。

### 19.2 色调结构测试

覆盖：

- 宽色调范围；
- 窄色调范围；
- 单峰分布；
- 多峰分布；
- 明暗不均；
- 小面积高亮；
- 多区域 UI。

### 19.3 颜色关系测试

覆盖：

- 高相似关系；
- 高区分关系；
- 对比关系；
- 色相关系；
- 语义冲突；
- 品牌色关系；
- 多颜色关系冲突。

### 19.4 诊断测试

覆盖：

- 硬约束违反；
- 软偏好偏离；
- 证据不足；
- 规则不适用；
- 规则冲突；
- 多规则重复发现；
- 严重程度不同；
- 低置信度高影响问题。

### 19.5 稳定性测试

覆盖：

- 相同输入重复分析；
- 不同算法版本；
- 不同采样策略；
- 局部输入变化；
- 增量分析；
- 规则版本变化；
- 历史快照引用。

---

## 20. 分阶段实施计划

### Phase 1：分析数据模型

- AnalysisSubject；
- AnalysisScope；
- AnalysisCoverage；
- AnalysisResult；
- AnalysisFinding；
- EvidenceReference；
- AnalysisSnapshot。

验收：所有分析结果具有统一结构和来源信息。

### Phase 2：基础分析器

- Color Attribute Analyzer；
- Tonal Analyzer；
- Relationship Analyzer；
- Composition Analyzer。

验收：能够完成颜色、色调、关系和构成的独立分析。

### Phase 3：UI、品牌与风格分析

- UI Hierarchy Analyzer；
- Brand Analyzer；
- Style Analyzer；
- Context Analyzer。

验收：能够结合设计上下文形成完整分析画像。

### Phase 4：诊断规则系统

- DiagnosticRule；
- Rule Registry；
- Rule Applicability；
- Evidence Collection；
- Severity Policy。

验收：可以配置、执行和解释诊断规则。

### Phase 5：诊断报告与根因分析

- Finding Relationship；
- Finding Deduplication；
- Root Cause Inference；
- Diagnosis Report；
- Human Review。

验收：可以输出证据充分、可解释的问题诊断报告。

### Phase 6：增量分析与性能优化

- 增量分析；
- 依赖图；
- 并行执行；
- 缓存；
- 异步任务；
- 资源预算。

验收：能够在局部变化后正确更新受影响的分析结果。

---

## 21. 总体验收标准

1. 支持多种设计对象分析。
2. 分析范围和覆盖率明确。
3. 不同颜色空间的数据不会被错误混用。
4. 支持颜色属性、色调结构和色彩关系分析。
5. 支持色彩构成和 UI 视觉层级分析。
6. 支持品牌与风格画像分析。
7. 分析结果具有证据和来源信息。
8. 分析结果能够形成不可变快照。
9. 诊断规则具有适用条件。
10. 能够区分问题、偏好和未知情况。
11. 诊断结论具有证据链。
12. 严重程度和置信度相互独立。
13. 支持规则冲突和证据不足处理。
14. 支持诊断发现去重和根因关联。
15. 能够输出完整诊断报告。
16. 支持扩展分析器和诊断规则。
17. 支持增量分析和异步任务。
18. 不会在分析和诊断阶段直接修改原始设计对象。

---

## 22. 冻结性设计结论

1. Analysis 与 Diagnosis 是两个独立领域能力。
2. Analysis 描述设计对象的实际特征，Diagnosis 判断对象与目标要求之间的差距。
3. 所有分析任务必须明确分析对象、范围、上下文和覆盖率。
4. 颜色属性、色调结构、颜色关系、色彩构成、视觉层级、品牌和风格分析必须保持独立的分析职责。
5. 不同颜色空间的指标不能混用。
6. 分析结果必须具有证据、置信度、不确定性和来源信息。
7. AnalysisResult 应作为不可变快照管理。
8. 诊断规则必须声明适用条件和证据要求。
9. 问题、偏好和信息不足必须明确区分。
10. Severity 与 Confidence 必须分开表达。
11. 诊断发现必须支持关联、去重和根因推断。
12. 证据不足时允许返回 Inconclusive。
13. 分析与诊断不得直接修改原始颜色。
14. 推荐策略与候选生成由后续引擎负责。
15. 本规范定义目标能力和接口，不代表现有实现已经完成。

---

**文档结束**