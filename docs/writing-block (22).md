# CUS-04-05 确定性生成与可解释性规范

- **规范编号**：CUS-04-05
- **规范名称**：确定性生成与可解释性规范
- **英文名称**：Deterministic Generation and Explainability Specification
- **所属系列**：CUS-04 Color Intelligence & Generation Engine
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：核心架构规范 / 算法治理规范 / 可审计性规范

---

## 1. 规范目的

本规范定义 CUS 色彩智能引擎如何保证生成过程具有确定性、可复现性、可解释性和可审计性。

CUS 不应只是一个能够生成颜色的工具，还应当能够回答：

1. 为什么生成这些颜色？
2. 使用了什么输入和设计意图？
3. 哪些约束参与了生成？
4. 使用了什么算法和参数？
5. 为什么选择这个候选？
6. 相同输入能否重新生成相同结果？
7. 不同版本的算法为什么产生不同结果？
8. 如何证明生成结果满足约束？
9. 如何定位生成过程中的错误？
10. 如何复现历史设计方案？

核心原则：

> **每一个生成结果都应当能够解释其来源，每一次关键变换都应当能够追踪，每一个重要结论都应当能够验证。**

## 2. 核心设计原则

### 2.1 结果与过程分离

最终颜色结果不等于生成过程。

生成结果必须保留其输入、约束、策略、算法版本、变换历史和评价证据。

```text
Generation Input
       │
       ▼
Intent Resolution
       │
       ▼
Constraint Resolution
       │
       ▼
Strategy Selection
       │
       ▼
Candidate Generation
       │
       ▼
Candidate Optimization
       │
       ▼
Independent Validation
       │
       ▼
Final Result
       │
       ▼
Generation Record
```

### 2.2 确定性优先

对于相同的规范化输入、算法版本、配置、运行环境和随机种子，在声明支持确定性模式的范围内，系统应当产生可复现结果。

确定性不能仅依赖随机数种子。

还必须考虑：

- 浮点计算；
- 算法实现版本；
- 颜色空间转换；
- 数据排序；
- 并行执行；
- 候选筛选顺序；
- 色域映射策略；
- 依赖库版本；
- 运行环境差异。

### 2.3 解释必须有证据

可解释性不是生成一段自然语言说明。

每一条解释必须关联：

- 输入事实；
- 分析结果；
- 约束；
- 算法操作；
- 评价指标；
- 最终结果。

语言模型可以帮助组织解释，但不能凭空创造算法证据。

### 2.4 生成与验证独立

生成算法不能自行宣布生成结果符合所有约束。

必须由独立验证流程重新评价结果。

### 2.5 版本必须可追踪

颜色结果应当关联完整的规范、算法、配置和数据版本。

不能只记录一个生成器名称或软件版本号。

## 3. 确定性模型

### 3.1 Determinism

确定性是指在明确规定的输入与执行条件下，系统输出满足预先声明的可重复性要求。

需要区分三个层次：

| 层次 | 定义 |
|---|---|
| Exact Determinism | 输出数据完全一致 |
| Numerical Determinism | 数值结果在规定精度和容差内一致 |
| Semantic Determinism | 输出方案的语义关系和设计约束结果一致 |

例如：

- Exact：生成记录中的规范化颜色值完全一致。
- Numerical：浮点中间结果允许规定误差。
- Semantic：候选颜色存在微小数值差异，但语义角色关系和约束结果保持一致。

必须明确具体操作支持哪一种确定性。

### 3.2 确定性执行上下文

```typescript
interface DeterministicExecutionContext {
  executionMode:
    | "exact"
    | "numerical"
    | "semantic"
    | "best-effort";

  randomSeed?: number;

  algorithmVersion: string;

  configurationVersion: string;

  colorModelVersion: string;

  numericPrecision: NumericPrecision;

  orderingPolicy: OrderingPolicy;

  parallelismPolicy: ParallelismPolicy;

  environmentFingerprint?: string;
}
```

### 3.3 输入规范化

输入规范化是确定性生成的基础。

规范化应包括：

- 统一颜色空间标识；
- 统一颜色值表示；
- 明确 Alpha 语义；
- 明确白点和色彩配置；
- 统一单位；
- 统一数值精度策略；
- 统一对象排序；
- 明确缺失值处理；
- 明确默认配置；
- 规范化约束顺序。

不得在规范化过程中静默改变用户输入的设计含义。

### 3.4 浮点计算

颜色转换和优化通常涉及浮点运算。

系统必须定义：

- 内部数值精度；
- 输入和输出精度；
- 比较容差；
- 舍入方式；
- 中间结果保留策略；
- 边界值处理。

不能在所有计算阶段都过早舍入。

推荐：

1. 内部计算保留足够精度。
2. 评价阶段采用明确的数值容差。
3. 最终序列化阶段执行规定精度的舍入。
4. 保存原始输入与最终输出。
5. 对边界条件进行专门测试。

## 4. 随机性与可复现性

### 4.1 随机数种子

随机探索必须支持显式种子。

```typescript
interface RandomnessConfig {
  enabled: boolean;

  seed?: number;

  generator: string;

  generatorVersion: string;
}
```

在确定性模式下：

- 必须提供种子，或采用明确声明的默认种子策略。
- 随机数生成器及版本必须固定。
- 随机数消费顺序必须可控。
- 不允许依赖系统当前时间作为隐式种子。

### 4.2 并行计算

并行执行可能导致结果顺序或浮点累积顺序变化。

建议支持：

```typescript
type ParallelismPolicy =
  | "serial"
  | "deterministic-parallel"
  | "best-effort-parallel";
```

`deterministic-parallel` 必须保证：

- 任务分区规则稳定；
- 结果合并顺序稳定；
- 聚合操作顺序可控；
- 随机数流分配可复现。

如果底层计算库不能保证这些条件，应降级声明为 best-effort，而不能虚假标记为 exact。

### 4.3 确定性边界

系统应记录确定性保证范围。

例如：

```text
Color conversion:
  Numerical Determinism

Rule-based generation:
  Exact Determinism

Evolutionary optimization:
  Numerical Determinism

AI intent parsing:
  Best-effort Determinism

Final token serialization:
  Exact Determinism
```

不同算法可以有不同确定性等级。

不得将整个智能引擎笼统标记为完全确定。

## 5. 生成版本体系

### 5.1 Generation Version

生成结果必须绑定多个版本维度。

```typescript
interface GenerationVersionSet {
  cusVersion: string;

  generatorVersion: string;

  algorithmVersion: string;

  constraintSchemaVersion: string;

  semanticRoleVersion: string;

  colorModelVersion: string;

  metricRegistryVersion: string;

  gamutMappingVersion?: string;

  serializationVersion: string;

  aiModelReference?: string;
}
```

这些版本各自表达不同的兼容性边界。

不得用一个统一的应用版本号替代所有算法版本。

### 5.2 版本变更类型

| 变更类型 | 示例 | 影响 |
|---|---|---|
| Patch | 修复不改变既有结果的错误 | 通常不改变输出 |
| Minor | 增加新的关系规则 | 可能增加候选能力 |
| Major | 修改核心算法语义 | 可能改变历史结果 |
| Metric Change | 修改评价指标实现 | 评价结果可能改变 |
| Model Change | 修改颜色模型定义 | 数值结果可能改变 |
| Policy Change | 修改默认约束策略 | 候选选择可能改变 |

算法版本和软件包版本必须分别管理。

### 5.3 历史版本复现

历史生成结果应记录：

- 输入快照；
- 约束快照；
- 算法版本；
- 配置快照；
- 依赖版本；
- 随机种子；
- 运行环境；
- 生成记录；
- 验证结果。

当历史算法已经不可执行时，系统应明确标记：

- Historical Reproducible：可以重新执行历史算法。
- Historical Verifiable：无法完全重新执行，但可以验证已保存结果。
- Historical Reference Only：仅保留结果与元数据。
- Reproduction Unavailable：无法复现。

不得使用当前算法重新生成的结果冒充历史结果。

## 6. 生成记录模型

### 6.1 GenerationRecord

每一次生成都应创建独立记录。

```typescript
interface GenerationRecord {
  id: string;

  requestId: string;

  status: GenerationStatus;

  inputSnapshot: InputSnapshotReference;

  intentSnapshot: IntentSnapshotReference;

  constraintSnapshot: ConstraintSnapshotReference;

  executionContext: DeterministicExecutionContext;

  versions: GenerationVersionSet;

  strategy: GenerationStrategy;

  candidateSetId?: string;

  selectedCandidateId?: string;

  validationRecordId?: string;

  explanationRecordId?: string;

  timestamps: GenerationTimestamps;

  provenance: Provenance;
}
```

### 6.2 GenerationStatus

```typescript
type GenerationStatus =
  | "pending"
  | "running"
  | "completed"
  | "partial"
  | "failed"
  | "cancelled"
  | "infeasible";
```

### 6.3 InputSnapshot

输入快照必须是不可变的引用或内容快照。

应当包含：

- 原始颜色集合；
- 分析结果；
- 设计意图；
- 语义角色绑定；
- 设计上下文；
- 用户明确指定的参数。

如果输入引用的是外部文件，还应记录文件标识、版本和内容摘要。

仅保存外部文件路径不足以保证历史复现。

### 6.4 Snapshot Integrity

建议对规范化快照生成内容摘要。

```typescript
interface SnapshotIntegrity {
  algorithm: string;

  digest: string;

  canonicalizationVersion: string;

  createdAt: string;
}
```

内容摘要用于检测快照是否发生变化，不应被描述为数字签名或完整身份认证机制。

## 7. 变换历史

### 7.1 Transformation Record

每一次重要颜色变换都必须留下记录。

```typescript
interface TransformationRecord {
  id: string;

  targetColorId: string;

  operation: string;

  sourceValue: ColorValue;

  resultValue: ColorValue;

  workingColorSpace: string;

  parameters: Record<string, unknown>;

  reason: string;

  relatedConstraints: string[];

  affectedRelationships: string[];

  algorithmVersion: string;

  sequence: number;
}
```

### 7.2 变换顺序

变换顺序可能影响最终结果。

例如：

```text
Hue Adjustment
     ↓
Chroma Adjustment
     ↓
Lightness Adjustment
     ↓
Gamut Mapping
```

与：

```text
Gamut Mapping
     ↓
Lightness Adjustment
     ↓
Hue Adjustment
```

不能假设两种顺序结果相同。

因此，变换历史必须记录真实执行顺序。

### 7.3 变换撤销

建议支持基于历史记录的撤销和重放。

要求：

- 原始输入不可变；
- 变换记录不可被静默覆盖；
- 撤销生成新的状态或操作记录；
- 重放使用原始算法和配置；
- 重新验证受影响关系。

## 8. 可解释性体系

### 8.1 Explainability

CUS 的可解释性分为五个层次：

| 层次 | 内容 |
|---|---|
| Input Explainability | 为什么使用这些输入 |
| Intent Explainability | 如何理解设计意图 |
| Constraint Explainability | 为什么建立这些约束 |
| Algorithm Explainability | 为什么采用这些算法操作 |
| Result Explainability | 为什么选择这个结果 |

这五个层次必须可以独立追踪。

### 8.2 Explanation Evidence

```typescript
interface ExplanationEvidence {
  id: string;

  type:
    | "input"
    | "analysis"
    | "constraint"
    | "relationship"
    | "transformation"
    | "metric"
    | "validation";

  sourceReference: string;

  description: string;

  value?: unknown;

  provenance: Provenance;
}
```

解释结论必须关联一个或多个证据。

### 8.3 Explanation Decision

```typescript
interface ExplanationDecision {
  id: string;

  decisionType: string;

  summary: string;

  evidenceIds: string[];

  alternatives: DecisionAlternative[];

  rationale: string;

  confidence?: number;
}
```

例如：

```text
决策：
调整 Text Secondary，而不是修改 Surface。

依据：
1. Surface 被声明为品牌背景保护对象。
2. Text Secondary 属于可调整属性。
3. 调整 Text Secondary 可以改善文本对比度。
4. 该调整不会改变主要表面色调结构。

结果：
采用 Text Secondary 的候选变换。
```

这类解释应由实际约束和变换记录生成。

### 8.4 解释等级

建议提供：

- Summary：简要说明。
- Designer：面向设计者的说明。
- Technical：面向工程师的技术说明。
- Audit：完整决策和证据记录。

不同等级可以展示不同细节，但必须指向相同的底层事实。

## 9. 可解释性与 AI 的边界

### 9.1 AI 可以做什么

- 将技术证据转换为自然语言。
- 汇总多个候选之间的差异。
- 解释专业色彩术语。
- 将用户目标与算法结果联系起来。
- 生成面向设计者的调整说明。

### 9.2 AI 不可以做什么

- 编造不存在的约束。
- 虚构评价结果。
- 修改生成记录。
- 将推断描述成事实。
- 将不确定结果描述成确定结论。
- 将未验证候选描述为合规结果。
- 使用没有证据支持的理由解释算法行为。

### 9.3 解释生成架构

```text
Generation Record
       │
       ▼
Evidence Extraction
       │
       ▼
Decision Reconstruction
       │
       ▼
Explanation Model
       │
       ▼
Optional AI Narration
       │
       ▼
Explanation Validation
       │
       ▼
Explanation Report
```

AI 输出必须经过事实校验。

当无法从记录中找到证据时，应明确说明信息不足。

## 10. 独立验证体系

### 10.1 Validator Independence

验证器应与生成器保持逻辑独立。

例如：

- 生成器可以使用某种策略搜索对比度合格的颜色。
- 验证器应重新读取最终颜色和上下文，独立计算对比度。
- 生成器不能将自己的内部搜索状态作为验证成功的唯一证据。

### 10.2 ValidationRecord

```typescript
interface ValidationRecord {
  id: string;

  generationRecordId: string;

  candidateId: string;

  validatorVersion: string;

  validationPolicyVersion: string;

  checks: ValidationCheck[];

  status:
    | "passed"
    | "failed"
    | "partial"
    | "inconclusive";

  createdAt: string;
}
```

### 10.3 验证类别

- Schema Validation
- Color Space Validation
- Gamut Validation
- Constraint Validation
- Relationship Validation
- Tonal Validation
- Semantic Validation
- Accessibility Validation
- Theme Consistency Validation
- Determinism Validation

具体指标和适用条件分别遵循对应的 CUS 规范。

### 10.4 验证失败

如果候选验证失败：

1. 标记候选状态。
2. 记录失败约束。
3. 保存实际测量结果。
4. 分析失败是否由变换引入。
5. 决定是否重新优化。
6. 不得将失败结果直接标记为最终合格结果。

## 11. 可审计性与治理

### 11.1 Audit Trail

审计记录应包含：

- 操作主体；
- 操作时间；
- 操作类型；
- 输入版本；
- 约束版本；
- 算法版本；
- 生成结果；
- 人工决策；
- 变换历史；
- 验证结果。

### 11.2 人工决策记录

设计者可以：

- 接受候选；
- 拒绝候选；
- 调整候选；
- 锁定某个颜色；
- 修改偏好；
- 调整约束；
- 选择不同优化策略。

这些操作必须记录为独立决策事件。

```typescript
interface HumanDecisionRecord {
  id: string;

  actorReference?: string;

  action:
    | "accept"
    | "reject"
    | "modify"
    | "lock"
    | "unlock"
    | "change-constraint"
    | "change-preference";

  targetReference: string;

  before?: unknown;

  after?: unknown;

  rationale?: string;

  timestamp: string;
}
```

人工接受候选不等于候选通过了全部自动验证。

### 11.3 审计数据完整性

建议采用追加式事件记录。

关键生成记录不应通过普通更新操作覆盖。

更正历史错误时，应新增更正记录并保留原始记录。

### 11.4 隐私与数据最小化

生成记录只应保留完成复现、审计和解释所需的数据。

如果设计输入包含业务机密或个人数据：

- 应限制访问范围；
- 应支持数据保留策略；
- 应支持敏感字段脱敏；
- 应避免将完整业务内容发送给外部 AI 服务；
- 应明确 AI 数据处理边界。

## 12. 生成记录查询与复现接口

### 12.1 GenerationRecordRepository

```typescript
interface GenerationRecordRepository {
  save(record: GenerationRecord): Promise<void>;

  get(id: string): Promise<GenerationRecord | undefined>;

  list(
    query: GenerationRecordQuery
  ): Promise<GenerationRecordPage>;
}
```

### 12.2 ReproductionService

```typescript
interface ReproductionService {
  reproduce(
    recordId: string,
    options?: ReproductionOptions
  ): Promise<ReproductionResult>;

  compare(
    originalRecordId: string,
    reproducedRecordId: string
  ): Promise<ReproductionComparison>;
}
```

### 12.3 ReproductionOptions

```typescript
interface ReproductionOptions {
  mode:
    | "historical"
    | "current-version"
    | "compatibility";

  executionContext?: DeterministicExecutionContext;

  allowVersionSubstitution: boolean;
}
```

模式说明：

| 模式 | 说明 |
|---|---|
| Historical | 尽可能使用历史算法和配置 |
| Current Version | 使用当前算法重新执行 |
| Compatibility | 使用兼容实现重放历史输入 |

版本替换必须明确记录。

### 12.4 ReproductionComparison

```typescript
interface ReproductionComparison {
  originalRecordId: string;

  reproducedRecordId: string;

  comparisonLevel:
    | "exact"
    | "numerical"
    | "semantic";

  differences: ReproductionDifference[];

  conclusion:
    | "identical"
    | "equivalent"
    | "different"
    | "inconclusive";
}
```

比较不能只比较最终 RGB 值。

还应比较：

- 语义角色；
- 关系图；
- 色调结构；
- 约束评价；
- 候选选择；
- 变换历史；
- 验证结果。

## 13. 确定性与可解释性测试

### 13.1 确定性测试

必须覆盖：

1. 相同输入重复生成。
2. 相同种子重复生成。
3. 不同种子候选差异。
4. 并行与串行计算。
5. 不同机器环境。
6. 不同依赖版本。
7. 不同算法版本。
8. 不同序列化版本。

测试报告必须标明测试的确定性等级。

### 13.2 可解释性测试

必须验证：

- 每条结论具有证据引用。
- 每次重要颜色变换具有记录。
- 每项约束具有评价结果。
- 每个候选具有生成来源。
- 每个推荐具有决策依据。
- 不确定内容不会被表述成事实。
- AI 解释不能超出底层证据。

### 13.3 验证器测试

应通过独立测试数据证明：

- 验证器与生成器的实现没有共享导致错误结论的关键逻辑。
- 边界条件正确。
- 失败结果能够准确报告。
- 重新验证能够发现生成后发生的颜色修改。

### 13.4 回归测试

建立版本化测试基线。

当算法升级导致结果变化时，应当：

1. 识别变化的算法版本。
2. 比较历史输入。
3. 分析差异来源。
4. 检查硬约束是否仍满足。
5. 判断是否属于预期行为变化。
6. 更新测试基线并记录决策。

不得为了通过测试而无解释地修改历史基线。

## 14. 性能与存储策略

### 14.1 记录分层

建议将生成数据划分为：

| 数据层 | 内容 | 建议策略 |
|---|---|---|
| Snapshot | 输入和约束快照 | 不可变 |
| Execution | 执行参数和算法信息 | 不可变 |
| Transformation | 颜色变换记录 | 追加式 |
| Candidate | 候选结果 | 不可变版本 |
| Validation | 验证结果 | 追加式 |
| Explanation | 解释报告 | 可重新生成但保留版本 |
| Audit | 人工操作记录 | 追加式 |

### 14.2 内容寻址

对规范化输入和配置生成内容摘要，可以实现：

- 快照去重；
- 历史引用；
- 完整性检查；
- 复现输入定位；
- 缓存命中。

摘要算法和规范化版本必须记录。

### 14.3 存储保留

系统应允许配置：

- 生成记录保留周期；
- 候选详细数据保留周期；
- 审计记录保留周期；
- 快照归档策略；
- 历史算法保留策略。

保留策略不得破坏必须长期保存的审计和合规数据。

## 15. 系统集成边界

### 15.1 与 CUS-04-01 的关系

总体架构负责工作流编排。

本规范提供确定性执行、生成记录、解释和审计能力。

### 15.2 与 CUS-04-02 的关系

分析引擎提供分析快照和诊断证据。

本规范要求将其作为生成过程的可追溯输入。

### 15.3 与 CUS-04-03 的关系

语义约束与候选生成负责建立约束并产生候选。

本规范负责记录生成过程、验证候选并支持历史复现。

### 15.4 与 CUS-04-04 的关系

关系推导与优化算法负责优化关系结构。

本规范负责保证算法执行和优化决策可追踪、可复现。

### 15.5 与 CUS-05 的关系

Theme 系统消费经过验证的候选结果。

Theme 映射过程也应保留映射版本和结果来源。

### 15.6 与 CUS-06 的关系

质量评价系统提供独立的质量评价。

生成引擎不能替代最终质量验证。

## 16. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-core` | 统一领域模型 |
| `cus-generation-engine` | 生成流程 |
| `cus-execution-engine` | 确定性执行上下文 |
| `cus-reproducibility-engine` | 历史复现与结果比较 |
| `cus-explainability-engine` | 证据整理与解释 |
| `cus-validation-engine` | 独立验证 |
| `cus-audit-engine` | 生成与人工决策审计 |
| `cus-storage` | 快照、记录和历史数据存储 |
| `cus-ai-adapter` | 受证据约束的自然语言解释 |
| `cus-theme-engine` | Theme 映射与来源追踪 |

以上是逻辑模块，不要求立即拆分为独立 Package。

## 17. 分阶段实施计划

### Phase 1：确定性基础

交付：

- Execution Context。
- 输入规范化。
- 数值精度策略。
- 随机数种子管理。
- 确定性等级。
- 基础重复生成测试。

验收：

- 支持的生成器能够声明并验证自己的确定性等级。
- 相同输入和配置在声明范围内能够复现。

### Phase 2：生成记录与版本管理

交付：

- GenerationRecord。
- Snapshot Integrity。
- GenerationVersionSet。
- TransformationRecord。
- 生成历史查询。

验收：

- 每次生成都有完整的输入、版本和变换记录。
- 历史记录不能被静默覆盖。

### Phase 3：解释与证据链

交付：

- ExplanationEvidence。
- ExplanationDecision。
- 多层级解释报告。
- 解释证据校验。
- 候选差异解释。

验收：

- 关键生成决策能够关联实际证据。
- 解释不能超出生成记录和评价结果。

### Phase 4：独立验证与历史复现

交付：

- ValidationRecord。
- ReproductionService。
- 历史版本复现。
- 结果差异比较。
- 验证回归测试。

验收：

- 能够复现历史生成过程或明确报告无法复现的原因。
- 验证器独立检查最终结果。

### Phase 5：审计与治理

交付：

- Audit Trail。
- Human Decision Record。
- 追加式记录策略。
- 权限控制。
- 数据保留策略。
- 完整审计报告。

验收：

- 关键生成、人工决策和验证操作均可追踪。
- 能够从最终结果追溯到原始输入和全部关键变换。

## 18. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-066 | 生成结果必须关联完整生成记录 |
| CUS-ADR-067 | 确定性必须区分 Exact、Numerical、Semantic 和 Best-effort |
| CUS-ADR-068 | 确定性不能仅依赖随机数种子 |
| CUS-ADR-069 | 算法、配置、指标和颜色模型版本必须独立记录 |
| CUS-ADR-070 | 生成输入和约束快照必须不可变 |
| CUS-ADR-071 | 关键颜色变换必须保留执行顺序 |
| CUS-ADR-072 | 生成器与验证器必须保持逻辑独立 |
| CUS-ADR-073 | 解释结论必须关联可追溯证据 |
| CUS-ADR-074 | AI 不得编造生成事实和验证结论 |
| CUS-ADR-075 | 历史复现必须明确算法版本替换行为 |
| CUS-ADR-076 | 人工决策必须作为独立事件记录 |
| CUS-ADR-077 | 关键审计记录采用追加式治理 |
| CUS-ADR-078 | 生成记录应支持内容完整性检查 |
| CUS-ADR-079 | 历史结果不得由当前算法结果冒充 |

## 19. 最终验收标准

- [ ] 支持多级确定性声明。
- [ ] 支持规范化输入快照。
- [ ] 支持随机种子管理。
- [ ] 支持算法和配置版本追踪。
- [ ] 支持完整生成记录。
- [ ] 支持颜色变换历史。
- [ ] 支持证据关联的解释。
- [ ] 支持候选决策追踪。
- [ ] 支持独立结果验证。
- [ ] 支持历史结果复现。
- [ ] 支持不同版本结果比较。
- [ ] 支持人工决策审计。
- [ ] 支持数据完整性检查。
- [ ] 支持确定性回归测试。
- [ ] 支持 AI 解释事实校验。

## 20. 最终规范结论

CUS 的智能生成能力必须同时具备生成能力与工程可信度。

本规范确立：

1. 确定性是可复现工程能力，而不是简单设置随机数种子。
2. 每次生成必须记录输入、约束、算法、参数和执行环境。
3. 算法和配置版本必须独立治理。
4. 每次重要颜色变换必须保留历史记录。
5. 可解释性必须建立在真实证据之上。
6. 生成器不能替代独立验证器。
7. 历史复现必须区分完全复现、数值等价和语义等价。
8. AI 可以组织解释，但不能创造生成事实。
9. 人工决策也是设计系统的重要治理记录。
10. 最终结果必须能够追溯到原始设计意图。

最终形成：

**Versioned Input → Deterministic Execution → Traceable Transformation → Independent Validation → Evidence-based Explanation → Auditable Result**

---

**规范状态：Proposed v1.0.0**

**CUS-04 系列进度：5 / 5，已完成。**