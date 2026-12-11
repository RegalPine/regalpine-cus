# CUS-04-03 语义色彩约束与候选生成规范

- **规范编号**：CUS-04-03
- **规范名称**：语义色彩约束与候选生成规范
- **英文名称**：Semantic Color Constraints and Candidate Generation Specification
- **所属系列**：CUS-04 Color Intelligence & Generation Engine
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：核心领域规范 / 算法规范 / 引擎接口规范
- **上游规范**：
  - CUS-00-01 产品定位与核心设计原则
  - CUS-00-03 架构决策与设计约束
  - CUS-00-04 核心术语与领域词汇表
  - CUS-01-02 颜色空间与转换体系
  - CUS-01-03 感知明度、色度与色相分析
  - CUS-01-04 色域边界与色域映射
  - CUS-01-05 色差、对比度与感知评价指标
  - CUS-02-01 色调理论与领域模型
  - CUS-02-05 UI 视觉层级与色调映射
  - CUS-03-01 色彩关系模型
  - CUS-03-02 色彩协调与区分策略
  - CUS-03-03 品牌色与中性色关系
  - CUS-03-04 设计风格与风格画像
  - CUS-04-01 色彩智能引擎总体架构
  - CUS-04-02 色彩分析与诊断引擎

---

## 1. 目的

本规范定义 CUS 如何将设计意图转化为结构化语义色彩约束，并在约束条件下生成一组可验证、可比较、可解释的候选色彩方案。

核心问题不是简单地生成一组颜色，而是：

1. 理解设计者希望实现什么视觉效果。
2. 识别哪些颜色属性和关系必须保留。
3. 确定哪些条件不可违反。
4. 将语义角色、色调结构、品牌规则和视觉关系转化为可计算约束。
5. 在约束范围内探索多个具有合理差异的候选方案。
6. 对候选方案提供约束满足情况、质量特征和生成依据。

本规范确立以下原则：

> **先理解设计意图，再建立约束；先满足约束，再探索候选；先保留设计语义，再优化色彩数值。**

## 2. 核心设计原则

### 2.1 语义先于数值

色彩生成必须以设计语义为出发点。

例如：

- Primary Action：主要交互操作。
- Secondary Action：次要交互操作。
- Canvas：页面整体背景。
- Surface：内容承载表面。
- Text Primary：主要文本。
- Text Muted：弱化文本。
- Border：边界与分隔。
- Success：成功状态。
- Warning：警告状态。
- Danger：危险状态。

这些角色首先表达用途，而不是固定的色相、明度或色度。

禁止建立如下固定绑定：

- Primary Action 必须是蓝色。
- Surface 必须是白色。
- Border 必须是低明度颜色。
- Success 必须使用某一个固定绿色。
- Danger 必须只能使用某一个固定红色。

语义角色可以有默认策略，但默认策略不能成为不可变的颜色定义。

### 2.2 约束与偏好分离

必须区分：

| 类型 | 含义 | 处理方式 |
|---|---|---|
| Hard Constraint | 不允许违反的约束 | 必须满足或报告不可满足 |
| Soft Preference | 希望尽量满足的偏好 | 可以权衡 |
| Design Goal | 设计优化目标 | 用于候选评价 |
| Protected Property | 必须保护的设计资产或属性 | 限制变换范围 |
| Contextual Condition | 特定上下文中的适用条件 | 按上下文判断 |

用户说“必须保持品牌色不变”，应当转换为保护约束。

用户说“希望整体更柔和”，属于设计偏好，不应自动转换成一个未经确认的固定色度阈值。

### 2.3 分析与生成分离

分析结果描述现状，约束定义目标，生成产生候选。

三者不能混为一体：

```text
Analysis Snapshot
       │
       ▼
Design Intent
       │
       ▼
Constraint Modeling
       │
       ▼
Constraint Evaluation
       │
       ▼
Candidate Generation
       │
       ▼
Candidate Evaluation
       │
       ▼
Candidate Set
```

候选生成不得修改原始 Analysis Snapshot。

### 2.4 多目标而非单一评分

候选方案通常需要同时考虑：

- 语义正确性
- 品牌一致性
- 色彩关系
- 色调结构
- 可读性
- 可访问性
- 风格符合度
- 色域适配
- 候选多样性
- 变换幅度

这些目标可能相互冲突。

系统应当保留必要的多目标评价结果，而不是通过一个不透明的总分掩盖设计权衡。

## 3. 领域边界

### 3.1 本规范负责

- 设计意图结构化。
- 语义色彩角色定义。
- 语义角色与设计对象的绑定。
- 色彩约束建模。
- 硬约束与软偏好管理。
- 约束冲突识别。
- 候选生成空间定义。
- 候选生成策略。
- 候选结果结构。
- 生成过程可解释性。
- 候选生成的确定性与可复现性。

### 3.2 本规范不负责

| 能力 | 所属规范 |
|---|---|
| 原始颜色属性分析 | CUS-01 |
| 色调结构分析 | CUS-02 |
| 色彩关系分析 | CUS-03-01 |
| 色彩协调策略 | CUS-03-02 |
| 品牌资产保护规则的完整领域定义 | CUS-03-03 |
| 风格画像分析 | CUS-03-04 |
| 完整优化算法 | CUS-04-04 |
| 最终生成结果评价 | CUS-04-05、CUS-06 |
| Theme 和 Token 输出映射 | CUS-05 |
| CSS 序列化 | 工程实现层 |

本规范定义候选生成所需的约束和接口，不负责实现完整的优化算法。

## 4. 设计意图模型

### 4.1 Design Intent

`DesignIntent` 是对设计者目标、偏好、保护要求和上下文的结构化描述。

建议模型：

```typescript
interface DesignIntent {
  id: string;
  version: string;

  context: DesignContextReference;

  goals: DesignGoal[];
  preferences: DesignPreference[];
  constraints: ColorConstraint[];
  protectedProperties: ProtectedProperty[];

  semanticRoles: SemanticColorRole[];
  targetStyle?: StyleIntent;

  source: IntentSource;
  provenance: Provenance;

  confidence?: IntentConfidence;
}
```

设计意图必须保留来源信息，以区分用户明确表达、系统推断和项目默认规则。

### 4.2 DesignGoal

设计目标描述最终方案希望达到的方向。

```typescript
interface DesignGoal {
  id: string;
  category: DesignGoalCategory;
  description: string;

  target?: unknown;
  priority: number;

  evaluationMetric?: string;
}
```

建议目标类别：

| 类别 | 说明 |
|---|---|
| ImproveReadability | 提升可读性 |
| ImproveHierarchy | 强化视觉层级 |
| PreserveBrandIdentity | 保持品牌识别 |
| ImproveHarmony | 改善整体协调性 |
| ImproveDifferentiation | 提高角色区分度 |
| MatchStyle | 接近目标风格 |
| ReduceVisualNoise | 降低视觉干扰 |
| ImproveAccessibility | 提升可访问性 |
| ImproveThemeConsistency | 提升主题一致性 |

目标不必全部能够转化为单一数值指标。

例如“降低视觉干扰”可以结合色度分布、色彩关系、面积比例和视觉层级进行综合判断。

### 4.3 DesignPreference

```typescript
interface DesignPreference {
  id: string;
  category: PreferenceCategory;

  description: string;

  preferredValues?: unknown;
  priority: number;

  tolerance?: PreferenceTolerance;

  source: IntentSource;
}
```

偏好类别包括：

- HuePreference
- LightnessPreference
- ChromaPreference
- TonalPreference
- HarmonyPreference
- StylePreference
- ContrastPreference
- NeutralTemperaturePreference
- BrandExpressionPreference

偏好可以是定性的，也可以是定量的。

例如：

```text
整体更柔和
降低高饱和色的使用比例
中性色偏暖
主要操作色保持醒目
减少大面积高对比区域
```

定性偏好应先保留为语义表达，再根据上下文转换为候选约束。

### 4.4 IntentSource

每项设计意图都应记录来源。

```typescript
type IntentSource =
  | {
      type: "user-explicit";
      reference?: string;
    }
  | {
      type: "project-policy";
      policyId: string;
      version: string;
    }
  | {
      type: "system-inferred";
      inferenceMethod: string;
      confidence: number;
    }
  | {
      type: "default";
      defaultPolicyId: string;
    };
```

禁止将系统推断的偏好伪装成用户明确要求。

## 5. 语义色彩角色模型

### 5.1 SemanticColorRole

语义色彩角色表示颜色在设计系统中的功能含义。

```typescript
interface SemanticColorRole {
  id: string;
  name: string;

  category: SemanticRoleCategory;

  description: string;

  usageContexts: string[];

  expectedRelationships: RoleRelationship[];

  stateSupport?: UIState[];

  constraints?: string[];
}
```

角色分类：

| 分类 | 示例 |
|---|---|
| Foundation | Canvas、Surface、Overlay |
| Content | Text Primary、Text Secondary、Text Muted |
| Boundary | Border、Divider、Outline |
| Action | Primary Action、Secondary Action、Destructive Action |
| Feedback | Success、Warning、Danger、Info |
| Data Visualization | Series A、Series B、Positive、Negative |
| Brand Expression | Brand Primary、Brand Secondary、Brand Accent |

角色目录必须可扩展。

不得将角色名称与具体颜色空间中的固定坐标绑定。

### 5.2 SemanticColorBinding

角色必须绑定到具体设计对象。

```typescript
interface SemanticColorBinding {
  id: string;

  roleId: string;

  target: {
    type:
      | "token"
      | "component"
      | "region"
      | "state"
      | "theme";
    reference: string;
  };

  state?: UIState;

  scope: string;

  priority: number;
}
```

例如：

```text
Semantic Role: Text Primary
Target: token.color.text.primary
Scope: Global Theme
State: Default
```

```text
Semantic Role: Primary Action
Target: Button.Primary.Background
Scope: Button Component
State: Hover
```

角色绑定不是颜色生成结果，而是后续映射和验证的输入。

### 5.3 角色、品牌与层级的区别

必须区分三个概念：

| 概念 | 回答的问题 |
|---|---|
| Semantic Role | 这个颜色承担什么功能？ |
| Brand Identity | 这个颜色代表什么品牌资产？ |
| Visual Hierarchy | 这个对象在视觉上有多重要？ |

同一颜色可以同时具有品牌属性和语义用途，但两者不能互相替代。

例如品牌主色可以被用于主要操作，但并不意味着所有主要操作都必须使用未经调整的品牌主色。

同样，主要操作的视觉重要性不能仅通过色彩明度确定。

## 6. 色彩约束模型

### 6.1 ColorConstraint

```typescript
interface ColorConstraint {
  id: string;

  category: ConstraintCategory;

  subject: ConstraintSubject;

  level: ConstraintLevel;

  condition: ConstraintCondition;

  priority: number;

  applicability: ConstraintApplicability;

  rationale: string;

  source: IntentSource;

  tolerance?: ConstraintTolerance;
}
```

其中：

- `subject`：约束作用对象。
- `level`：硬约束或软约束。
- `condition`：可计算条件。
- `priority`：同级约束之间的处理优先级。
- `applicability`：约束适用上下文。
- `rationale`：约束存在的原因。
- `tolerance`：允许的测量误差或偏差。

### 6.2 ConstraintCategory

建议支持以下约束类型：

| 类别 | 约束内容 |
|---|---|
| ExactColor | 精确颜色值 |
| BrandProtection | 品牌资产保护 |
| Gamut | 目标色域 |
| Lightness | 明度范围或关系 |
| Chroma | 色度范围或关系 |
| Hue | 色相范围或关系 |
| Contrast | 对比度要求 |
| ColorDifference | 色差要求 |
| TonalRange | 色调跨度 |
| TonalDistribution | 色调分布 |
| TonalProportion | 色调面积比例 |
| ColorRelationship | 颜色之间的关系 |
| SemanticConsistency | 语义角色一致性 |
| StateDifferentiation | 状态之间的区分 |
| StyleCompatibility | 风格兼容性 |
| ThemeConsistency | 主题一致性 |

具体计算方式引用对应的上游规范，不在本规范中重复定义。

### 6.3 Hard Constraint

硬约束是候选方案必须满足的条件。

例如：

```text
品牌核心色必须保持不变。
所有文本与背景组合必须满足适用的对比度要求。
所有输出颜色必须符合目标色域要求。
危险状态不能与成功状态产生不可识别的混淆。
```

硬约束违反时：

- 候选不能标记为完全满足约束。
- 不得通过降低权重将违反行为隐藏。
- 不得自动把硬约束降级为软偏好。
- 应提供冲突证据和不可满足原因。

### 6.4 Soft Constraint

软约束表达希望尽量达到的关系。

例如：

```text
尽量保持品牌色的色相方向。
中性色倾向于暖色。
主要操作与次要操作应有明显区分。
整体色度不宜过高。
```

软约束可以参与多目标评价，但必须保留偏离程度。

### 6.5 ProtectedProperty

保护属性用于限制生成算法可以修改的内容。

```typescript
interface ProtectedProperty {
  id: string;

  target: ConstraintSubject;

  property:
    | "color"
    | "hue"
    | "lightness"
    | "chroma"
    | "relationship"
    | "semantic-role"
    | "brand-identity"
    | "tonal-structure";

  protection:
    | "immutable"
    | "restricted"
    | "adaptable";

  allowedTransformations?: string[];

  rationale: string;
}
```

三种保护级别：

| 级别 | 含义 |
|---|---|
| Immutable | 不允许修改 |
| Restricted | 只允许明确授权的变换 |
| Adaptable | 可以根据目标进行适配 |

品牌资产默认应采用明确声明的保护策略，不应假设所有品牌色都可以自由调整。

## 7. 约束优先级与冲突处理

### 7.1 优先级原则

约束处理遵循：

1. 不可违反的安全与合规要求。
2. 明确声明的不可变资产保护。
3. 用户明确指定的硬约束。
4. 项目治理策略中的硬约束。
5. 用户明确指定的软偏好。
6. 系统推断的偏好。
7. 系统默认优化目标。

该顺序是默认治理策略，不代表所有项目都必须采用完全相同的政策优先级。项目可以定义明确的优先级配置，但不能通过普通权重覆盖不可违反的约束。

### 7.2 ConstraintSet

```typescript
interface ConstraintSet {
  id: string;
  version: string;

  constraints: ColorConstraint[];

  resolutionPolicy: {
    allowSoftTradeoff: boolean;
    allowHardConstraintOverride: false;
    conflictStrategy:
      | "report"
      | "request-clarification"
      | "use-authorized-policy";
  };
}
```

### 7.3 约束冲突

典型冲突包括：

- 品牌色必须精确不变，但目标色域不支持该颜色。
- 文本颜色必须保持品牌色，但与背景无法满足对比度要求。
- 要求两个角色颜色高度接近，同时又要求它们具有明显区分度。
- 要求保持原始色调面积比例，同时又要求显著改变整体视觉重心。

系统必须识别冲突，而不是简单地选择一个条件忽略另一个。

### 7.4 约束可满足性

定义约束评价结果：

```typescript
type ConstraintStatus =
  | "satisfied"
  | "violated"
  | "inapplicable"
  | "indeterminate"
  | "conflicted";
```

```typescript
interface ConstraintEvaluation {
  constraintId: string;

  status: ConstraintStatus;

  actualValue?: unknown;
  expectedValue?: unknown;

  deviation?: number;

  evidence: Evidence[];

  explanation: string;
}
```

对于不可满足的约束集合，应支持 Unsatisfied Core。

```typescript
interface UnsatisfiedCore {
  constraintIds: string[];

  conflictType: string;

  explanation: string;

  suggestedResolutions: ResolutionSuggestion[];
}
```

Unsatisfied Core 应尽量识别导致冲突的最小约束子集，而不是只返回全部约束。

建议分阶段实现：

- 第一阶段：基于规则和成对冲突检测。
- 第二阶段：基于约束依赖图的冲突定位。
- 第三阶段：支持特定约束子集的最小不可满足集合分析。

## 8. 约束求解模型

### 8.1 基本模型

候选生成可以表示为受约束的多目标搜索问题：

```text
Find Candidate X

Subject to:
  H1(X) = satisfied
  H2(X) = satisfied
  ...
  Hn(X) = satisfied

Optimize:
  F1(X)
  F2(X)
  ...
  Fm(X)
```

其中：

- `H` 表示硬约束。
- `F` 表示软目标。
- `X` 表示候选色彩方案。

### 8.2 搜索空间

搜索空间应当以设计对象为基础组织，而不是简单生成大量独立颜色。

建议的搜索对象：

- 单个语义角色。
- 颜色组。
- 品牌与中性色组合。
- 完整 Theme。
- 组件状态颜色集合。
- 数据可视化颜色集合。

例如，生成 Primary Action 时，应同时考虑其与 Surface、Text Primary、Focus Ring 和 Disabled State 的关系。

### 8.3 参数化

候选生成应当优先使用具有明确含义的参数：

- OKLCH Lightness。
- OKLCH Chroma。
- OKLCH Hue。
- 色调层次位置。
- 色彩关系约束。
- 中性色温度倾向。
- 语义角色间的对比关系。
- 色调面积比例目标。

所有参数必须标记所属颜色空间和适用范围。

不得混用：

- OKLab L 与 CIELAB L*。
- OKLCH C 与 HSL Saturation。
- 相对亮度与感知明度。
- ΔE00 与 ΔEOK。

参数转换必须通过 CUS-01-02 定义的明确转换路径。

### 8.4 搜索空间约简

系统应避免无意义的全空间暴力搜索。

建议使用：

1. 语义角色分组。
2. 品牌资产固定或限制。
3. 颜色关系约束。
4. 色调结构范围。
5. 目标色域限制。
6. 角色依赖关系。
7. 用户偏好方向。

先缩小可行搜索空间，再进行候选探索。

## 9. 候选生成策略

### 9.1 生成模式

```typescript
type GenerationMode =
  | "single"
  | "multi"
  | "guided"
  | "local"
  | "theme";
```

| 模式 | 说明 |
|---|---|
| Single | 生成单个候选 |
| Multi | 生成多个差异化候选 |
| Guided | 根据用户指定方向生成 |
| Local | 针对指定角色或局部颜色组生成 |
| Theme | 生成完整主题色彩方案 |

### 9.2 候选生成输入

```typescript
interface CandidateGenerationRequest {
  requestId: string;

  analysisSnapshotId?: string;

  designIntent: DesignIntent;

  constraintSet: ConstraintSet;

  mode: GenerationMode;

  target: GenerationTarget;

  candidateCount: number;

  strategy: GenerationStrategy;

  reproducibility: {
    deterministic: boolean;
    seed?: number;
  };

  budget?: GenerationBudget;
}
```

生成目标：

```typescript
interface GenerationTarget {
  type:
    | "color"
    | "color-group"
    | "semantic-system"
    | "theme"
    | "component";

  references: string[];

  targetColorSpace: string;

  targetGamut?: string;
}
```

### 9.3 生成策略

建议支持：

| 策略 | 说明 |
|---|---|
| PreserveFirst | 优先保持原始颜色与关系 |
| RelationshipDriven | 优先保持颜色关系 |
| TonalDriven | 优先满足色调结构 |
| SemanticDriven | 优先满足语义角色 |
| StyleDriven | 优先接近目标风格 |
| Balanced | 在多项目标之间探索平衡 |
| Exploratory | 扩大候选探索范围 |

策略决定搜索方向，不允许绕过硬约束。

### 9.4 候选多样性

多候选生成不能只是对同一颜色进行微小数值扰动。

应当从不同维度产生可辨别的方案：

- 色相关系不同。
- 色度分布不同。
- 色调结构不同。
- 中性色温度不同。
- 品牌色与功能色的关系不同。
- 视觉层级强调方式不同。

建议使用候选距离与聚类方法识别重复方案。

但候选差异不能只通过 RGB 欧氏距离计算，应当结合感知颜色差异、角色关系、色调结构和语义映射。

候选数量不是多样性的充分条件。

## 10. Candidate 领域模型

### 10.1 Candidate

```typescript
interface Candidate {
  id: string;

  generationRequestId: string;

  colorSet: CandidateColorSet;

  semanticBindings: SemanticColorBinding[];

  relationshipProfile: unknown;

  tonalProfile: unknown;

  constraintEvaluations: ConstraintEvaluation[];

  objectiveEvaluations: ObjectiveEvaluation[];

  generationMetadata: GenerationMetadata;

  explanation: CandidateExplanation;
}
```

### 10.2 CandidateColorSet

```typescript
interface CandidateColorSet {
  id: string;

  colors: CandidateColor[];

  colorSpace: string;

  targetGamut?: string;

  semanticMappingVersion: string;
}
```

```typescript
interface CandidateColor {
  id: string;

  roleId?: string;

  value: ColorValue;

  sourceColorId?: string;

  transformation?: ColorTransformation;

  protectionStatus?: string;
}
```

颜色值必须使用 CUS-01-02 定义的统一 ColorValue 结构，不得另行创造不兼容的颜色数据结构。

### 10.3 GenerationMetadata

```typescript
interface GenerationMetadata {
  generatorId: string;
  generatorVersion: string;

  strategy: GenerationStrategy;

  seed?: number;

  deterministic: boolean;

  generatedAt: string;

  sourceSnapshotId?: string;

  constraintSetVersion: string;

  transformationHistory: ColorTransformation[];
}
```

生成记录应当足以支持审计和复现。

### 10.4 CandidateSet

```typescript
interface CandidateSet {
  id: string;

  requestId: string;

  candidates: Candidate[];

  generationSummary: GenerationSummary;

  constraintSummary: ConstraintSummary;

  diversitySummary: DiversitySummary;

  provenance: Provenance;
}
```

候选集合必须保留候选之间的关系，不能只返回一组没有上下文的颜色数组。

## 11. 品牌资产与原始颜色保护

### 11.1 保护原则

生成过程不得默认覆盖：

- 品牌核心色。
- 用户明确锁定的颜色。
- 原始设计输入。
- 已确认的语义绑定。
- 明确要求保留的色彩关系。

### 11.2 变换授权

允许的变换必须符合 ProtectedProperty 定义。

例如：

```text
Brand Primary:
  Protection: Restricted

Allowed:
  - Target-gamut adaptation
  - Explicitly authorized lightness variant

Forbidden:
  - Arbitrary hue rotation
  - Unapproved brand identity replacement
```

### 11.3 色域映射

当目标色域不包含源颜色时：

1. 保留原始颜色。
2. 检测目标色域状态。
3. 识别颜色保护级别。
4. 选择允许的映射策略。
5. 保存映射前后值。
6. 记录信息损失。
7. 对映射结果重新验证约束。

色域映射不能被当作普通的 RGB 通道裁剪。

完整算法遵循 CUS-01-04。

## 12. 语义角色到主题结构的映射边界

本规范只生成语义色彩方案，不直接生成最终 CSS。

正确的数据流：

```text
Design Intent
      │
      ▼
Semantic Color Roles
      │
      ▼
Color Constraints
      │
      ▼
Candidate Color Set
      │
      ▼
Candidate Evaluation
      │
      ▼
Theme Mapping
      │
      ▼
Design Tokens
      │
      ▼
CSS / Framework Output
```

候选生成结果可以包含：

```text
color.action.primary
color.action.secondary
color.surface.canvas
color.surface.default
color.text.primary
color.text.secondary
color.border.default
color.feedback.success
color.feedback.warning
color.feedback.danger
```

这些是语义角色的示例命名，不构成最终 Token 命名规范。

Token 的层级、命名、继承和输出规则由 CUS-05 定义。

## 13. AI 辅助意图解析

### 13.1 AI 的职责

AI 可以负责：

- 理解自然语言设计描述。
- 提取目标与偏好。
- 识别潜在保护要求。
- 提出可能的语义角色。
- 将模糊描述转换成结构化候选约束。
- 解释候选方案的视觉差异。
- 生成设计调整建议。

### 13.2 AI 的禁止职责

AI 不得：

- 随意创造用户未提供的精确数值阈值。
- 将主观偏好自动提升为硬约束。
- 擅自修改品牌保护级别。
- 伪造 WCAG 合规结果。
- 替代颜色空间转换算法。
- 替代确定性的约束求解和验证。
- 隐瞒不可满足的约束。

### 13.3 意图解析流程

```text
Natural Language Input
          │
          ▼
Intent Extraction
          │
          ▼
Goal / Preference / Constraint Classification
          │
          ▼
Semantic Role Identification
          │
          ▼
Ambiguity Detection
          │
          ▼
Structured Intent
          │
          ▼
Schema Validation
          │
          ▼
Constraint Validation
          │
          ▼
Generation Request
```

当用户表达存在重要歧义时，应当要求澄清，而不是静默采用任意解释。

### 13.4 意图可信度

系统推断结果必须保留：

- 原始描述。
- 结构化解释。
- 解析方式。
- 置信度。
- 尚未确定的内容。
- 是否需要人工确认。

置信度不能替代约束验证。

## 14. 候选解释与可解释性

每个候选至少应回答：

1. 为什么生成这个候选？
2. 它采用了什么生成策略？
3. 满足了哪些硬约束？
4. 哪些软偏好得到满足？
5. 哪些偏好存在偏离？
6. 相比原方案改变了什么？
7. 对品牌色和关键颜色做了什么保护？
8. 是否发生色域映射？
9. 与其他候选的主要区别是什么？
10. 当前仍有哪些风险或不确定性？

建议模型：

```typescript
interface CandidateExplanation {
  summary: string;

  satisfiedConstraints: string[];
  violatedConstraints: string[];
  inapplicableConstraints: string[];

  preferenceTradeoffs: PreferenceTradeoff[];

  preservedProperties: string[];

  transformations: TransformationExplanation[];

  distinguishingFeatures: string[];

  limitations: string[];
}
```

解释内容必须来自真实的生成记录和评价证据，不允许仅由语言模型事后编造。

## 15. 核心服务接口

### 15.1 IntentParser

```typescript
interface IntentParser {
  parse(
    input: NaturalLanguageDesignInput
  ): Promise<IntentParseResult>;
}
```

负责自然语言到结构化设计意图的转换。

### 15.2 SemanticRoleRegistry

```typescript
interface SemanticRoleRegistry {
  get(roleId: string): SemanticColorRole | undefined;

  list(
    category?: SemanticRoleCategory
  ): SemanticColorRole[];

  register(
    role: SemanticColorRole
  ): void;
}
```

负责语义角色定义与扩展。

### 15.3 ConstraintRegistry

```typescript
interface ConstraintRegistry {
  register(
    evaluator: ConstraintEvaluator
  ): void;

  get(
    category: ConstraintCategory
  ): ConstraintEvaluator | undefined;
}
```

负责约束评价器注册。

### 15.4 ConstraintService

```typescript
interface ConstraintService {
  validate(
    constraints: ConstraintSet,
    context: ConstraintEvaluationContext
  ): Promise<ConstraintValidationResult>;

  detectConflicts(
    constraints: ConstraintSet
  ): Promise<ConstraintConflictReport>;

  evaluate(
    candidate: Candidate,
    constraints: ConstraintSet
  ): Promise<ConstraintEvaluation[]>;
}
```

### 15.5 CandidateGenerator

```typescript
interface CandidateGenerator {
  generate(
    request: CandidateGenerationRequest
  ): Promise<CandidateSet>;

  supports(
    mode: GenerationMode
  ): boolean;
}
```

不同生成策略可以通过独立实现或策略组合扩展。

### 15.6 GeneratorRegistry

```typescript
interface GeneratorRegistry {
  register(generator: CandidateGenerator): void;

  resolve(
    strategy: GenerationStrategy
  ): CandidateGenerator;
}
```

注册表不得允许未声明能力的生成器绕过统一约束验证流程。

## 16. 生成质量与候选筛选

### 16.1 候选筛选顺序

```text
Candidate Generation
        │
        ▼
Schema Validation
        │
        ▼
Color Space Validation
        │
        ▼
Hard Constraint Validation
        │
        ▼
Semantic Consistency Evaluation
        │
        ▼
Relationship Evaluation
        │
        ▼
Tonal Structure Evaluation
        │
        ▼
Soft Objective Evaluation
        │
        ▼
Diversity Analysis
        │
        ▼
Candidate Set
```

硬约束不满足的候选可以保留为诊断样本，但不能与完全满足硬约束的候选混为一组。

### 16.2 ObjectiveEvaluation

```typescript
interface ObjectiveEvaluation {
  objectiveId: string;

  value: number;

  normalizedValue?: number;

  direction:
    | "maximize"
    | "minimize"
    | "target";

  explanation: string;

  evidence: Evidence[];
}
```

评价维度应当保持独立。

### 16.3 Pareto 候选集

当多个目标存在权衡时，系统应支持 Pareto 候选集。

例如：

| 候选 | 品牌保持 | 色彩区分 | 风格符合 |
|---|---|---|---|
| A | 高 | 中 | 高 |
| B | 高 | 高 | 中 |
| C | 中 | 高 | 高 |

不能仅凭单一加权总分断言某个候选绝对优于其他候选。

可以提供默认推荐，但必须同时显示推荐依据与权衡。

### 16.4 候选重复处理

建议使用：

- 感知颜色距离。
- 色调结构距离。
- 语义角色映射差异。
- 颜色关系图差异。
- 风格画像差异。

共同识别重复候选。

去重阈值应当由算法配置定义，并记录配置版本。

## 17. 错误与异常模型

建议统一定义：

| 错误代码 | 含义 |
|---|---|
| CUS-GEN-001 | 设计意图结构无效 |
| CUS-GEN-002 | 语义角色不存在 |
| CUS-GEN-003 | 约束定义无效 |
| CUS-GEN-004 | 约束集合冲突 |
| CUS-GEN-005 | 搜索空间为空 |
| CUS-GEN-006 | 目标色域不可满足 |
| CUS-GEN-007 | 保护属性与生成策略冲突 |
| CUS-GEN-008 | 候选生成超出资源预算 |
| CUS-GEN-009 | 候选结果验证失败 |
| CUS-GEN-010 | 生成器不支持请求模式 |
| CUS-GEN-011 | 生成过程不可复现 |
| CUS-GEN-012 | 候选集合为空 |

错误结果应提供：

- 错误代码。
- 失败阶段。
- 相关约束或对象。
- 证据。
- 是否可以恢复。
- 建议处理方式。

## 18. 测试规范

### 18.1 意图解析测试

- 明确目标识别。
- 模糊偏好识别。
- 用户约束与系统推断区分。
- 保护要求识别。
- 多目标冲突识别。
- 缺失上下文处理。

### 18.2 约束测试

- 硬约束不能被软偏好覆盖。
- 约束不可满足时必须报告。
- 不适用约束不能被标记为满足。
- 测量不确定性必须保留。
- 约束优先级必须可追溯。

### 18.3 候选生成测试

- 相同输入和配置在确定性模式下可复现。
- 不同随机种子可以产生不同候选。
- 品牌不可变属性不会被修改。
- 生成结果满足硬约束。
- 候选具有合理多样性。
- 不同生成策略具有可区分的行为。
- 目标色域变化能够触发重新验证。

### 18.4 回归测试

固定测试集应覆盖：

1. 单色生成。
2. 品牌色与中性色生成。
3. 多语义角色生成。
4. 完整 Theme 候选生成。
5. Light/Dark 配对生成。
6. UI 多状态生成。
7. 不可满足约束。
8. 色域边界颜色。
9. 高对比度文本场景。
10. 复杂颜色关系场景。

## 19. 分阶段实现计划

### Phase 1：结构化意图与约束基础

交付：

- DesignIntent。
- DesignGoal。
- DesignPreference。
- SemanticColorRole。
- SemanticColorBinding。
- ColorConstraint。
- ConstraintSet。
- 基础约束验证。
- 约束冲突报告。

验收：

- 能够将明确的设计要求转化为结构化模型。
- 能够区分硬约束和软偏好。
- 能够报告基本约束冲突。

### Phase 2：单色与颜色组候选生成

交付：

- CandidateGenerator。
- GenerationStrategy。
- CandidateColorSet。
- 品牌颜色保护。
- 感知颜色参数化。
- 色域约束。
- 确定性生成基础。

验收：

- 能够根据结构化约束生成单色和颜色组候选。
- 能够保留原始颜色。
- 能够解释生成变换。

### Phase 3：语义系统候选生成

交付：

- 语义角色绑定。
- 多角色候选生成。
- 角色间关系约束。
- 状态区分。
- 色调结构约束。
- 候选集合管理。

验收：

- 能够生成具有语义一致性的颜色系统。
- 不同角色之间的关系可被评价。
- 生成结果不再只是无语义颜色数组。

### Phase 4：多目标候选探索

交付：

- 多目标评价接口。
- Pareto 候选集。
- 候选多样性分析。
- 搜索空间约简。
- Guided / Local / Theme 模式。
- 候选比较与解释。

验收：

- 能够生成多个具有实际设计差异的候选。
- 能够解释不同候选之间的取舍。
- 不使用单一不透明评分掩盖目标冲突。

### Phase 5：智能意图解析

交付：

- AI Intent Parser。
- 自然语言约束提取。
- 意图歧义识别。
- 结构化解析结果校验。
- 人工确认机制。
- 解析与生成审计记录。

验收：

- 自然语言输入能够转换为结构化设计意图。
- AI 不会擅自创造硬性数值阈值。
- 不确定内容能够被识别和确认。

## 20. 工程模块映射建议

| 模块 | 主要职责 |
|---|---|
| `cus-core` | 设计意图、语义角色、约束与候选领域模型 |
| `cus-color-engine` | 颜色空间计算、感知属性和色域操作 |
| `cus-semantic-engine` | 语义角色定义与绑定 |
| `cus-constraint-engine` | 约束验证、冲突检测和可满足性分析 |
| `cus-generation-engine` | 候选生成与生成策略 |
| `cus-optimization-engine` | 多目标优化与候选探索 |
| `cus-analysis-engine` | 分析快照与分析结果 |
| `cus-validation-engine` | 候选结果独立验证 |
| `cus-theme-engine` | 候选方案向 Theme 的映射 |
| `cus-ai-adapter` | AI 意图解析与自然语言解释 |

上述名称是逻辑模块建议，不要求立即拆分为独立 Package。

## 21. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-041 | 设计意图必须先结构化，再参与生成 |
| CUS-ADR-042 | 语义角色与具体颜色值分离 |
| CUS-ADR-043 | 硬约束与软偏好必须分离 |
| CUS-ADR-044 | 硬约束不得被静默降级 |
| CUS-ADR-045 | 品牌资产保护必须显式建模 |
| CUS-ADR-046 | 候选生成以颜色组和语义系统为主要对象 |
| CUS-ADR-047 | 候选生成必须保留来源和变换历史 |
| CUS-ADR-048 | 多目标优化必须保留独立评价维度 |
| CUS-ADR-049 | 候选多样性必须纳入生成质量 |
| CUS-ADR-050 | AI 负责意图解析，不替代确定性计算和验证 |
| CUS-ADR-051 | 候选生成不直接输出 CSS |
| CUS-ADR-052 | 候选方案必须经过独立约束验证 |

## 22. 验收标准

本规范对应的实现至少满足：

- [ ] 设计意图具备统一的数据模型。
- [ ] 设计目标、偏好、约束和保护属性相互分离。
- [ ] 语义色彩角色可以扩展。
- [ ] 语义角色可以绑定到 Token、组件、区域和状态。
- [ ] 约束可以声明适用范围、优先级和来源。
- [ ] 硬约束不能被普通优化权重覆盖。
- [ ] 系统可以识别约束冲突。
- [ ] 系统能够生成结构化候选色彩方案。
- [ ] 候选方案保留生成元数据和变换历史。
- [ ] 候选方案能够独立验证。
- [ ] 品牌保护规则能够约束颜色变换。
- [ ] 候选集合能够表达多样性和多目标权衡。
- [ ] 自然语言解析结果能够进行结构校验。
- [ ] 所有关键结果均具备可解释性。

## 23. 最终规范结论

CUS 的色彩生成不是从一个颜色值推导一组颜色值，而是从设计意图建立语义结构，再通过约束求解探索满足设计目标的候选方案。

本规范冻结以下核心认识：

1. **设计意图是生成的起点，而不是颜色数值。**
2. **语义角色定义用途，不定义固定色值。**
3. **硬约束定义不可越过的边界，软偏好定义可探索的方向。**
4. **品牌资产必须有明确的保护策略。**
5. **生成对象应当是有关系的颜色组和语义系统，而非孤立色值。**
6. **候选方案应保留差异、多目标评价和生成依据。**
7. **AI 可以帮助理解设计语言，但不能替代确定性颜色计算与约束验证。**
8. **候选生成与 Theme、Token、CSS 输出保持职责分离。**

最终形成：

**Design Intent → Semantic Model → Constraint System → Candidate Generation → Candidate Evaluation → Explainable Candidate Set**

这是 CUS 从色彩分析能力进入可控、可解释色彩设计能力的关键环节。

---

**规范状态：Proposed v1.0.0**

**CUS-04 系列进度：3 / 5**

下一篇：**CUS-04-04《色彩关系推导与优化算法规范》**