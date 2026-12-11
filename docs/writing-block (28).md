# CUS-06-02 色调与关系一致性验证规范

- **规范编号**：CUS-06-02
- **规范名称**：色调与关系一致性验证规范
- **英文名称**：Tonal and Color Relationship Consistency Validation Specification
- **所属系列**：CUS-06 Quality Evaluation & Validation
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：结构验证规范 / 关系验证规范 / 一致性规则规范

---

## 1. 规范目的

本规范定义 CUS 对色彩系统中的色调结构、颜色关系及其跨对象一致性进行验证的模型、规则、算法接口、结果契约和工程要求。

本规范建立在以下规范之上：

- CUS-02-01：色调理论与领域模型；
- CUS-02-02：色调层次跨度分析；
- CUS-02-03：色调层次分布分析；
- CUS-02-04：色调层次面积比例分析；
- CUS-02-05：UI 视觉层级与色调映射；
- CUS-03-01：色彩关系模型；
- CUS-03-02：色彩协调与区分策略；
- CUS-03-03：品牌色与中性色关系；
- CUS-03-04：设计风格与风格画像；
- CUS-04-04：色彩关系推导与优化；
- CUS-05-01 至 CUS-05-04：Theme 与多模式体系；
- CUS-06-01：色彩设计质量评价模型。

本规范主要回答：

1. 如何验证一组颜色的色调层级是否一致？
2. 如何判断局部色调关系是否破坏整体结构？
3. 如何验证颜色关系是否符合目标关系模型？
4. 如何发现跨组件、跨页面的关系冲突？
5. 如何验证 Light、Dark 和其他 Theme Mode 的结构连续性？
6. 如何区分真实问题、合理例外和上下文不适用？
7. 如何提供可追溯、可解释的验证结果？

本规范不负责重新生成颜色，也不负责直接修改 Theme 或 Token。

---

## 2. 核心概念与验证边界

### 2.1 Consistency

Consistency 指在明确设计意图、评价范围和使用上下文下，多个色彩对象之间的结构、关系、语义或行为符合预期规则的程度。

一致性不等于所有颜色都相似，也不等于所有颜色都遵循统一的明度排序。

例如：

- 强调色与背景色可以具有较大差异；
- Danger 与 Success 必须具有足够的功能区分；
- 品牌色与中性色可以具有明显色度差异；
- Disabled 状态可以降低视觉显著性；
- Dark Mode 可以改变色调组织，但仍然保持语义连续性。

因此，一致性验证必须针对预先定义的关系目标。

### 2.2 Validation 与 Evaluation

二者必须分离。

| 概念 | 主要职责 | 典型输出 |
|---|---|---|
| Analysis | 描述当前结构 | 分析快照 |
| Validation | 检查是否满足规则 | Pass / Fail / Inconclusive |
| Evaluation | 判断设计质量表现 | 多维质量结果 |
| Diagnosis | 解释问题及其原因 | Finding |
| Recommendation | 提出改进方向 | 改进建议 |
| Optimization | 搜索改进方案 | Candidate |

Validation 回答：

> 当前设计是否满足指定的一致性规则？

Evaluation 回答：

> 当前设计在目标场景下表现得如何？

Validation 不应自动把规则失败解释成设计质量全面不合格。

### 2.3 验证对象

支持以下对象：

- Color Set；
- Palette；
- Tonal Structure；
- Color Relationship Graph；
- Semantic Token Set；
- Component Theme；
- Theme；
- Theme Mode；
- Theme Family；
- Design System。

### 2.4 验证层次

CUS 将一致性验证分为五个层次：

1. Attribute Consistency：颜色属性一致性；
2. Tonal Consistency：色调结构一致性；
3. Relationship Consistency：颜色关系一致性；
4. Semantic Consistency：语义一致性；
5. Cross-Context Consistency：跨上下文一致性。

---

## 3. 验证总体架构

### 3.1 架构

```text
Validation Request
       │
       ▼
Context Normalization
       │
       ▼
Scope Resolution
       │
       ▼
Analysis Snapshot Loading
       │
       ▼
Validation Rule Selection
       │
       ├───────────────┐
       ▼               ▼
Tonal Validator   Relationship Validator
       │               │
       ▼               ▼
Semantic Validator Cross-Context Validator
       │               │
       └───────┬───────┘
               ▼
       Conflict Detection
               │
               ▼
       Evidence Aggregation
               │
               ▼
       Validation Report
```

### 3.2 独立性要求

验证引擎：

- 不直接修改颜色值；
- 不直接修改 Token；
- 不直接修改 Theme；
- 不依赖生成器的内部成功状态；
- 不允许未声明的规则自动生效；
- 不允许静默忽略硬性规则失败。

### 3.3 验证结果必须可复现

每次验证应记录：

- 输入对象版本；
- 分析快照版本；
- 规则集版本；
- 指标定义版本；
- 颜色模型；
- 评价上下文；
- 采样策略；
- 验证算法版本。

---

## 4. 一致性验证模型

### 4.1 Consistency Model

```typescript
interface ConsistencyModel {
  id: string;

  scope: ValidationScope;

  context: ValidationContext;

  dimensions: ConsistencyDimension[];

  targetRelations: TargetRelation[];

  rules: ValidationRuleReference[];

  exceptions: ValidationException[];

  version: string;
}
```

### 4.2 Target Consistency 与 Actual Consistency

必须区分：

- Target Consistency：设计期望的一致性关系；
- Actual Consistency：当前实际测量得到的关系。

验证的核心是比较两者。

但两者不一定能转换成统一的数值差。

例如：

- 目标关系为“强调色明显区别于背景”；
- 实际关系为“强调色与背景对比不足”。

此类关系应通过明确的关系规则判定，而不是任意设置一个统一差值。

### 4.3 一致性状态

```typescript
type ValidationStatus =
  | "pass"
  | "fail"
  | "warning"
  | "inconclusive"
  | "not-applicable";
```

状态定义：

| 状态 | 定义 |
|---|---|
| Pass | 已有充分证据证明满足规则 |
| Fail | 已有充分证据证明违反规则 |
| Warning | 存在偏差，但是否违反规则取决于上下文 |
| Inconclusive | 证据不足，无法可靠判定 |
| Not Applicable | 当前对象不适用该规则 |

不得将 Warning、Inconclusive 或 Not Applicable 自动转换为 Pass。

---

## 5. 色调结构一致性验证

### 5.1 验证目标

色调结构一致性验证关注：

- 明度层级是否符合预期；
- 色调跨度是否满足设计意图；
- 色调分布是否发生异常；
- 色调面积比例是否合理；
- 不同区域之间是否存在结构冲突；
- 不同组件是否保持必要的层级连续性。

### 5.2 三个基础维度

必须分别验证：

| 维度 | 验证对象 |
|---|---|
| Tonal Range | 色调跨度 |
| Tonal Distribution | 色调数值分布 |
| Tonal Proportion | 色调区域面积比例 |

不得用单一的明度均值代替三者。

### 5.3 Tonal Range Validation

验证内容：

- 理论跨度；
- 有效跨度；
- 主要跨度；
- 明度边界；
- 极端值集中；
- 与目标跨度的偏差。

验证规则示例：

```typescript
interface TonalRangeRule {
  id: string;

  targetRange?: {
    min: number;
    max: number;
  };

  effectiveRangePolicy?: string;

  primaryRangePolicy?: string;

  boundaryPolicy?: string;

  tolerance?: number;
}
```

目标范围必须由设计 Profile 或规则配置提供。

CUS 不应为所有产品类型定义一个通用的最佳明度跨度。

### 5.4 Tonal Distribution Validation

验证内容：

- 明度分布集中程度；
- 多峰结构；
- 分布偏斜；
- 分布连续性；
- 关键明度区间的缺失；
- 相对于参考分布的偏差。

可以采用：

- Histogram Distance；
- Wasserstein Distance；
- Jensen-Shannon Divergence；
- 统计量差异；
- 目标区间规则。

比较时必须保证分箱、归一化和采样方式兼容。

分布存在多个峰值，不意味着存在多个空间上独立的视觉区域。

### 5.5 Tonal Proportion Validation

验证内容：

- 各色调区域的面积比例；
- 主导色调比例；
- 次要色调比例；
- 强调区域比例；
- 面积比例变化；
- 未分类区域比例。

必须区分：

- 几何面积；
- 像素面积；
- 可见面积；
- 语义权重；
- 视觉显著性。

面积最大的区域不一定是视觉焦点。

### 5.6 Tonal Hierarchy Validation

针对 UI 场景，验证：

- Canvas 与 Surface 的关系；
- Surface 与 Elevated Surface 的关系；
- Text 与 Background 的关系；
- Primary Action 与周围区域的区分；
- Focus 与 Default 状态的区分；
- Disabled 与 Enabled 状态的区分。

这些关系由语义角色和具体上下文决定。

不得直接规定某个语义角色必须具有固定的 OKLab L 值。

---

## 6. 色彩关系一致性验证

### 6.1 Relationship Graph

采用关系图表达多颜色之间的关系：

\[
G=(V,E,H)
\]

其中：

- \(V\)：颜色节点；
- \(E\)：二元关系；
- \(H\)：多元关系。

关系图必须保留：

- 关系类型；
- 方向性；
- 关系目标；
- 实际测量值；
- 适用上下文；
- 证据；
- 置信度。

### 6.2 关系分类

| 关系类别 | 验证内容 |
|---|---|
| Attribute Relation | 明度、色度、色相关系 |
| Contrast Relation | 前景与背景的区分 |
| Harmony Relation | 色彩协调目标 |
| Differentiation Relation | 对象区分能力 |
| Hierarchy Relation | 视觉层级 |
| Semantic Relation | 功能与状态语义 |
| Brand Relation | 品牌色与辅助色关系 |
| Spatial Relation | 邻接区域与空间关系 |

### 6.3 关系规则

```typescript
interface RelationshipValidationRule {
  id: string;

  relationType: string;

  sourceRole?: string;

  targetRole?: string;

  expectedDirection?: string;

  targetConstraint?: RelationshipConstraint;

  contextPredicate: string;

  tolerancePolicy?: string;

  severity: ValidationSeverity;
}
```

### 6.4 关系方向性

关系验证必须保留方向性。

例如：

- Text 对 Background；
- Foreground 对 Surface；
- Focus Indicator 对 Surrounding Surface。

这些关系不能简单反转。

对于对称关系，例如两种颜色之间的色差，则应明确其对称性质。

### 6.5 局部关系与全局关系

必须同时支持：

**Local Consistency**

验证相邻颜色或直接相关对象之间的关系。

**Global Consistency**

验证整个 Palette、Theme 或 Design System 的关系网络。

局部关系合格并不代表全局结构合格。

例如，每个组件的 Primary Action 都具有足够对比度，但整个页面中存在多个相互竞争的强调色，可能导致全局视觉层级失衡。

### 6.6 关系冲突

当一个颜色同时参与多个关系时，可能出现冲突。

例如：

- 品牌识别要求保持高色度；
- Dark Mode 适配要求降低局部视觉负担；
- 文本可读性要求调整前景与背景差异；
- 功能语义要求状态色之间保持区分。

验证引擎应报告冲突及其涉及的关系，不得静默修改颜色。

---

## 7. 跨对象一致性验证

### 7.1 验证范围

支持：

- 同一组件内部；
- 同一页面组件之间；
- 同一产品不同页面；
- 同一 Design System 不同组件；
- 同一品牌不同产品；
- 同一 Theme 不同 Mode；
- 同一 Theme Family 不同主题。

### 7.2 跨组件一致性

主要检查：

- 同一语义 Token 是否保持统一定义；
- 相同状态是否具有可识别的视觉含义；
- 相同组件类型是否遵循统一关系规则；
- 相同层级是否出现无意的视觉冲突；
- 局部覆盖是否破坏全局约束。

跨组件一致性不意味着所有组件必须使用相同颜色。

### 7.3 跨页面一致性

应允许页面级设计差异。

验证重点是：

- 共享语义是否保持稳定；
- 品牌表达是否一致；
- 相同功能是否保持一致识别；
- 页面特定视觉策略是否有明确声明。

### 7.4 变体与例外

支持显式例外：

```typescript
interface ValidationException {
  id: string;

  ruleId: string;

  targetScope: ValidationScope;

  reason: string;

  approvedBy?: string;

  expiresAt?: string;

  version: string;
}
```

例外必须：

- 有明确适用范围；
- 有原因；
- 有审批或来源；
- 可追踪；
- 可撤销；
- 必要时设置有效期。

例外不应修改规则定义本身。

---

## 8. 多主题模式一致性验证

### 8.1 验证目标

Light、Dark、High Contrast 和 Custom Mode 不要求颜色数值相同。

它们应保持必要的语义连续性和关系连续性。

### 8.2 核心验证维度

| 维度 | 验证内容 |
|---|---|
| Semantic Continuity | 同一语义角色含义是否稳定 |
| Hierarchy Continuity | 视觉层级是否保持设计意图 |
| Relationship Continuity | 关键颜色关系是否保持 |
| Brand Continuity | 品牌识别是否保留 |
| Functional Continuity | 状态表达是否一致 |
| Accessibility Continuity | 各模式是否独立满足适用要求 |
| Gamut Compatibility | 输出是否适配目标色域 |

### 8.3 结构连续性不等于数值相等

例如：

```text
Light Mode:
Canvas → Surface → Elevated Surface

Dark Mode:
Canvas → Surface → Elevated Surface
```

两种模式可能采用不同的颜色值和明度组织方式，但仍应维持目标层级关系。

验证的是关系是否符合目标，而不是颜色值是否相等。

### 8.4 Mode Mapping Validation

```typescript
interface CrossModeValidationRequest {
  themeId: string;

  sourceMode: string;

  targetMode: string;

  semanticMappings: SemanticMappingReference[];

  relationshipPolicies: RelationshipPolicyReference[];

  validationProfile: ValidationProfileReference;
}
```

### 8.5 多模式差异报告

报告必须区分：

- 预期差异；
- 合理适配；
- 非预期偏差；
- 语义断裂；
- 品牌识别退化；
- 可访问性问题；
- 目标设备不兼容。

不能将所有模式之间的数值变化都报告为一致性错误。

---

## 9. 验证规则体系

### 9.1 Rule Definition

```typescript
interface ValidationRule {
  id: string;

  name: string;

  category: ValidationCategory;

  scope: ValidationScopeType[];

  applicability: ApplicabilityRule;

  preconditions: RulePrecondition[];

  condition: RuleCondition;

  severity: ValidationSeverity;

  evidencePolicy: EvidencePolicy;

  version: string;
}
```

### 9.2 严重程度

| 等级 | 定义 |
|---|---|
| Critical | 破坏关键功能或违反不可接受约束 |
| High | 重要结构或关系严重失衡 |
| Medium | 明显影响设计一致性 |
| Low | 局部偏差或轻微不一致 |
| Info | 提示性发现 |

严重程度与置信度必须分开。

### 9.3 规则分类

建议建立：

- TONAL-RANGE；
- TONAL-DISTRIBUTION；
- TONAL-PROPORTION；
- TONAL-HIERARCHY；
- RELATION-CONTRAST；
- RELATION-HARMONY；
- RELATION-DIFFERENTIATION；
- RELATION-SEMANTIC；
- RELATION-BRAND；
- CROSS-COMPONENT；
- CROSS-PAGE；
- CROSS-MODE；
- CROSS-THEME。

### 9.4 规则执行策略

规则执行应支持：

- Mandatory；
- Conditional；
- Advisory；
- Experimental。

实验规则不得直接影响正式合规状态。

### 9.5 规则依赖

某些规则需要先完成前置分析。

例如：

```text
Tonal Proportion Validation
          │
          ▼
Requires Segmentation Result

Cross-Mode Validation
          │
          ▼
Requires Theme Mode Resolution

Semantic Relationship Validation
          │
          ▼
Requires Semantic Role Mapping
```

前置条件未满足时，应返回 Inconclusive 或 Not Applicable，而不是 Fail。

---

## 10. 一致性偏差与冲突诊断

### 10.1 Deviation Model

```typescript
interface ConsistencyDeviation {
  id: string;

  category: string;

  targetRelation: string;

  actualRelation: string;

  deviationType:
    | "missing"
    | "excessive"
    | "reversed"
    | "inconsistent"
    | "conflicting"
    | "unstable";

  severity: ValidationSeverity;

  evidence: EvidenceReference[];
}
```

### 10.2 偏差分类

**Missing**

缺少必要的视觉或色彩关系。

**Excessive**

某项差异或强调超过目标范围。

**Reversed**

关系方向与目标相反。

**Inconsistent**

相同语义在不同位置表达不一致。

**Conflicting**

多个设计约束或关系互相冲突。

**Unstable**

不同上下文或模式下关系表现不稳定。

### 10.3 根因关联

一个偏差可能导致多个后续问题。

例如：

```text
Primary Surface Token Changed
          │
          ├── Text Contrast Degraded
          ├── Card Hierarchy Changed
          ├── Border Differentiation Reduced
          └── Dark Mode Relationship Broken
```

系统应支持根因关联，避免将多个派生问题误判为独立原因。

### 10.4 不自动修复

验证引擎只负责发现、解释和记录。

如果需要修复：

1. 生成 Finding；
2. 创建 Recommendation；
3. 提交给策略规划器；
4. 由生成或优化引擎创建候选；
5. 对候选重新执行完整验证。

---

## 11. 数据模型

### 11.1 Validation Request

```typescript
interface ConsistencyValidationRequest {
  target: EvaluationTarget;

  scope: ValidationScope;

  context: ValidationContext;

  profile: ValidationProfileReference;

  analysisSnapshot?: string;

  options?: ValidationOptions;
}
```

### 11.2 Validation Context

```typescript
interface ValidationContext {
  colorModel: string;

  renderingTarget?: string;

  themeMode?: string;

  semanticRoles?: string[];

  designIntent?: string;

  brandProfile?: string;

  samplingPolicy?: string;

  referenceDesign?: string;
}
```

### 11.3 Validation Result

```typescript
interface ConsistencyValidationResult {
  validationId: string;

  target: EvaluationTarget;

  profile: ValidationProfileReference;

  tonalResults: TonalValidationResult[];

  relationshipResults: RelationshipValidationResult[];

  semanticResults: SemanticValidationResult[];

  crossContextResults: CrossContextValidationResult[];

  deviations: ConsistencyDeviation[];

  conflicts: ValidationConflict[];

  status: ValidationStatus;

  coverage: ValidationCoverage;

  confidence: ConfidenceAssessment;

  limitations: string[];

  provenance: Provenance;
}
```

### 11.4 Validation Coverage

```typescript
interface ValidationCoverage {
  totalTargets: number;

  evaluatedTargets: number;

  skippedTargets: number;

  applicableRules: number;

  executedRules: number;

  inconclusiveRules: number;

  notApplicableRules: number;

  coverageRatio: number;
}
```

Coverage Ratio 必须说明其计算口径。

不能将规则未执行的对象计入已通过数量。

---

## 12. API 设计

### 12.1 Tonal Validator

```typescript
interface TonalConsistencyValidator {
  validate(
    request: TonalValidationRequest
  ): Promise<TonalValidationResult>;
}
```

### 12.2 Relationship Validator

```typescript
interface RelationshipConsistencyValidator {
  validate(
    request: RelationshipValidationRequest
  ): Promise<RelationshipValidationResult>;
}
```

### 12.3 Cross-Context Validator

```typescript
interface CrossContextConsistencyValidator {
  validate(
    request: CrossContextValidationRequest
  ): Promise<CrossContextValidationResult>;
}
```

### 12.4 Rule Registry

```typescript
interface ValidationRuleRegistry {
  register(rule: ValidationRule): Promise<void>;

  get(
    ruleId: string,
    version?: string
  ): Promise<ValidationRule | undefined>;

  resolve(
    profile: ValidationProfile
  ): Promise<ValidationRule[]>;
}
```

### 12.5 Validation Orchestrator

```typescript
interface ConsistencyValidationService {
  validate(
    request: ConsistencyValidationRequest
  ): Promise<ConsistencyValidationResult>;
}
```

---

## 13. 与其他规范的边界

| 规范 | 责任 |
|---|---|
| CUS-02-01 | 色调结构领域模型 |
| CUS-02-02 | 色调跨度分析 |
| CUS-02-03 | 色调分布分析 |
| CUS-02-04 | 色调比例分析 |
| CUS-02-05 | UI 视觉层级与色调映射 |
| CUS-03-01 | 色彩关系模型 |
| CUS-03-02 | 协调与区分策略 |
| CUS-03-03 | 品牌色与中性色关系 |
| CUS-04-04 | 关系推导与优化 |
| CUS-05-02 | 色调结构到 Theme 映射 |
| CUS-05-04 | 多主题模式适配 |
| CUS-06-01 | 综合质量评价 |
| CUS-06-02 | 色调与关系一致性验证 |
| CUS-06-03 | 可访问性与对比度验证 |
| CUS-06-04 | 视觉回归与主题稳定性 |

CUS-06-02 可以调用上述分析能力，但不得重新定义这些领域的基础模型。

---

## 14. 测试规范

### 14.1 Tonal Tests

覆盖：

- 目标跨度满足；
- 目标跨度超限；
- 分布异常；
- 面积比例偏差；
- 明度层级反转；
- 极端值干扰；
- 采样不完整。

### 14.2 Relationship Tests

覆盖：

- 关系满足；
- 关系缺失；
- 关系反转；
- 局部冲突；
- 全局冲突；
- 关系网络冗余；
- 低色度导致色相判断不可靠。

### 14.3 Cross-Component Tests

覆盖：

- 相同语义 Token；
- 不同组件实例；
- 局部覆盖；
- 组件状态差异；
- 页面级差异；
- 合理例外。

### 14.4 Cross-Mode Tests

覆盖：

- Light 与 Dark 语义连续性；
- 品牌色适配；
- 关键关系变化；
- 高对比度模式；
- 不同模式独立约束；
- 缺失模式映射。

### 14.5 Reliability Tests

覆盖：

- 规则重复执行；
- 规则版本变化；
- 采样变化；
- 颜色空间变化；
- 证据不完整；
- 结果可追溯；
- 不同模块结果一致性。

---

## 15. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-validation-core` | 验证领域模型 |
| `cus-validation-engine` | 验证流程编排 |
| `cus-tonal-validator` | 色调结构验证 |
| `cus-relationship-validator` | 颜色关系验证 |
| `cus-semantic-validator` | 语义一致性验证 |
| `cus-cross-context-validator` | 跨对象与跨模式验证 |
| `cus-validation-rules` | 规则定义与注册 |
| `cus-validation-conflict` | 冲突检测 |
| `cus-validation-evidence` | 证据管理 |
| `cus-validation-report` | 验证报告 |

模块为逻辑边界，实际物理包结构由 CUS-08-01 统一约束。

---

## 16. 分阶段实施计划

### Phase 1：统一验证模型

交付：

- ValidationContext；
- ValidationScope；
- ValidationRule；
- ValidationResult；
- ValidationCoverage。

验收：可以定义、执行和记录基础验证任务。

### Phase 2：色调一致性验证

交付：

- Tonal Range Validator；
- Tonal Distribution Validator；
- Tonal Proportion Validator；
- Tonal Hierarchy Validator。

验收：可以识别色调结构偏差并提供证据。

### Phase 3：颜色关系验证

交付：

- Relationship Graph Validator；
- Pairwise Relationship Validator；
- Group Relationship Validator；
- Local / Global Consistency Validator；
- Relationship Conflict Detector。

验收：可以验证局部和整体颜色关系。

### Phase 4：跨上下文验证

交付：

- Cross-Component Validator；
- Cross-Page Validator；
- Cross-Theme Validator；
- Cross-Mode Validator；
- Exception Registry。

验收：可以验证完整 Theme Family 的结构和关系连续性。

### Phase 5：报告和质量评价集成

交付：

- Deviation Report；
- Conflict Report；
- Root Cause Reference；
- Quality Evaluation Integration；
- Regression Test Dataset。

验收：验证结果可以被 CUS-06-01 质量评价体系消费。

---

## 17. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-153 | 一致性验证必须绑定目标上下文 |
| CUS-ADR-154 | Target Consistency 与 Actual Consistency 分离 |
| CUS-ADR-155 | 色调跨度、分布、比例分别验证 |
| CUS-ADR-156 | 局部关系与全局关系分别验证 |
| CUS-ADR-157 | 关系方向性必须保留 |
| CUS-ADR-158 | 一致性验证不得修改输入设计 |
| CUS-ADR-159 | 多模式验证以语义和关系连续性为核心 |
| CUS-ADR-160 | 允许显式声明、可追溯的验证例外 |
| CUS-ADR-161 | 验证状态支持 Pass、Fail、Warning、Inconclusive、Not Applicable |
| CUS-ADR-162 | 严重程度与置信度分离 |
| CUS-ADR-163 | 支持根因与派生问题关联 |
| CUS-ADR-164 | 规则必须版本化 |
| CUS-ADR-165 | 实验规则不得直接改变正式验证结论 |
| CUS-ADR-166 | 验证结果必须保留完整证据链 |

---

## 18. 最终验收标准

- [ ] 建立统一一致性验证模型。
- [ ] 建立验证上下文和范围模型。
- [ ] 建立色调跨度验证。
- [ ] 建立色调分布验证。
- [ ] 建立色调比例验证。
- [ ] 建立色调层级验证。
- [ ] 建立颜色关系验证。
- [ ] 支持局部与全局关系验证。
- [ ] 支持关系方向性。
- [ ] 支持多颜色关系网络验证。
- [ ] 支持语义一致性验证。
- [ ] 支持跨组件验证。
- [ ] 支持跨页面验证。
- [ ] 支持跨 Theme 验证。
- [ ] 支持跨 Mode 验证。
- [ ] 支持显式例外管理。
- [ ] 支持关系冲突识别。
- [ ] 支持根因关联。
- [ ] 支持证据追踪。
- [ ] 支持不确定性和覆盖率表达。
- [ ] 支持历史结果复现。

---

## 19. 最终规范结论

CUS-06-02 将色调与颜色关系从分析结果提升为可验证的设计结构。

本规范确立：

**Tonal Structure → Relationship Graph → Consistency Rules → Deviation Detection → Evidence → Validation Report**

核心原则：

1. 一致性是上下文相关的，不是颜色数值相同。
2. 色调跨度、分布、比例必须分别验证。
3. 局部关系和全局关系必须同时考虑。
4. 多模式一致性以语义与关系连续性为核心。
5. 合理差异不应被误判为不一致。
6. 验证只能发现问题，不应暗中修改设计。
7. 每项正式结论必须保留规则、上下文和证据。

最终目标是使 CUS 能够验证一个完整色彩系统是否在其设计目标下保持结构合理、关系清晰、语义稳定和跨场景一致。

---

**规范状态：Proposed v1.0.0**