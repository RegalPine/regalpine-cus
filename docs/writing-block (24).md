# CUS-05-02 色调结构到 Theme 的映射规范

- **规范编号**：CUS-05-02
- **规范名称**：色调结构到 Theme 的映射规范
- **英文名称**：Tonal Structure to Theme Mapping Specification
- **所属系列**：CUS-05 Theme & Design Tokens
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：领域映射规范 / 色调设计规范

---

## 1. 规范目的

本规范定义如何将 CUS 色调分析领域产生的分析结果、视觉层级和色调约束，映射为 Theme 中可执行的色调配置。

CUS-02 已经建立了完整的色调分析体系：

- CUS-02-01：色调理论与领域模型
- CUS-02-02：色调层次跨度分析
- CUS-02-03：色调层次分布分析
- CUS-02-04：色调层次面积比例分析
- CUS-02-05：UI 视觉层级与色调映射

本规范进一步解决工程落地问题：

1. 如何将分析得到的色调结构转换为设计约束？
2. 如何将 UI 视觉层级映射为 Theme 色调角色？
3. 如何在不同 Theme Mode 中维持视觉层级？
4. 如何控制色调跨度、分布和面积比例？
5. 如何避免固定明度阶梯导致的机械化设计？
6. 如何验证映射结果是否保留原始设计意图？

本规范不重新定义色调分析算法，也不直接生成最终颜色。

## 2. 核心设计原则

### 2.1 分析结果不等于设计配置

色调分析描述的是现有视觉对象的客观或近似结构。

Theme 色调配置表达的是设计系统希望实现的目标结构。

二者必须分离：

```text
Existing Visual Object
        │
        ▼
Tonal Analysis
        │
        ▼
Observed Tonal Structure
        │
        ▼
Design Intent Interpretation
        │
        ▼
Target Tonal Structure
        │
        ▼
Theme Tonal Mapping
        │
        ▼
Theme Configuration
```

Observed Tonal Structure 不应直接覆盖 Target Tonal Structure。

例如，分析发现某个页面具有较大的暗色区域，并不意味着新 Theme 必须保留相同暗色面积。

必须结合设计意图判断该结构是：

- 应当保留的视觉特征；
- 需要调整的视觉问题；
- 当前页面内容造成的偶然结果；
- 特定品牌风格的表达。

### 2.2 色调结构不是固定色板

色调结构不应被简单表达为：

```text
L0 = 0
L1 = 10
L2 = 20
...
L10 = 100
```

这类固定数值阶梯可以作为特定调色板的构造工具，但不能成为 CUS 的通用色调模型。

不同 Theme 可能具有：

- 宽色调跨度；
- 窄色调跨度；
- 中间调集中；
- 高明度集中；
- 暗色集中；
- 少量高对比强调；
- 多峰值色调分布。

因此，映射必须优先表达关系、区间、比例和语义。

### 2.3 语义、层级和色调三者分离

三类对象必须保持独立：

| 对象 | 回答的问题 |
|---|---|
| Semantic Role | 这个颜色用于什么？ |
| Visual Hierarchy | 这个元素在视觉上有多重要？ |
| Tonal Role | 这个元素在整体色调结构中承担什么作用？ |

例如：

`Text Primary` 是语义角色。

`H2 Content` 是视觉层级。

`Foreground Tonal Role` 是色调角色。

三者可以关联，但不应合并为一个字段。

### 2.4 关系优先于绝对数值

色调映射优先表达：

- 相对明度顺序；
- 明度差异区间；
- 层级分离程度；
- 主要色调分布；
- 面积比例；
- 局部与整体关系。

绝对数值只有在目标色彩模型、分析上下文和输出约束明确时才有意义。

## 3. 映射总体架构

### 3.1 映射流水线

```text
Tonal Analysis Snapshot
          │
          ▼
Analysis Compatibility Check
          │
          ▼
Tonal Feature Extraction
          │
          ▼
Design Intent Interpretation
          │
          ▼
Hierarchy Context Mapping
          │
          ▼
Target Tonal Structure
          │
          ▼
Semantic Role Association
          │
          ▼
Theme Tonal Configuration
          │
          ▼
Constraint Validation
          │
          ▼
Theme Integration
```

### 3.2 六个核心阶段

| 阶段 | 职责 |
|---|---|
| Analysis Compatibility | 检查分析结果是否适用 |
| Feature Extraction | 提取色调结构特征 |
| Intent Interpretation | 确定目标设计意图 |
| Hierarchy Mapping | 建立视觉层级与色调角色关系 |
| Theme Mapping | 建立 Theme 色调配置 |
| Validation | 验证目标结构和约束 |

每个阶段必须产生可追溯结果。

### 3.3 映射上下文

映射必须指定上下文：

```typescript
interface TonalMappingContext {
  sourceAnalysisId?: string;

  targetThemeId: string;

  targetModeId: string;

  targetScope: TonalMappingScope;

  colorModel: string;

  renderingContext: RenderingContext;

  designIntent: TonalDesignIntent;

  hierarchyModel: UIHierarchyModel;

  constraints: TonalMappingConstraints;

  mappingPolicyVersion: string;
}
```

上下文不完整时，不应声称映射结果具有完整适用性。

## 4. 色调特征提取

### 4.1 输入特征

映射器从色调分析快照中提取：

```typescript
interface TonalFeatureSet {
  range: TonalRangeFeature;

  distribution: TonalDistributionFeature;

  proportion: TonalProportionFeature;

  regionalRelationships: TonalRegionalRelationship[];

  spatialCharacteristics?: TonalSpatialFeature[];

  confidence: TonalFeatureConfidence;

  limitations: string[];
}
```

### 4.2 Range Feature

关注：

- 理论跨度；
- 有效跨度；
- 主要跨度；
- 明度上下边界；
- 边界集中程度；
- 跨度稳定性。

不能只使用理论跨度，因为极少量的极暗或极亮区域可能显著改变理论跨度。

### 4.3 Distribution Feature

关注：

- 明度分布密度；
- 主要集中区间；
- 峰值数量；
- 分布偏态；
- 离散程度；
- 分布连续性。

直方图峰值不等于空间上存在独立区域。

### 4.4 Proportion Feature

关注：

- 各色调区域的面积比例；
- 主要色调区域；
- 小面积强调区域；
- 未分类区域；
- 面积测量模型；
- 语义权重与视觉显著性。

面积比例不能直接代替视觉重要性。

### 4.5 特征可比性

映射前必须确认：

- 色彩模型一致或已转换；
- 明度尺度一致；
- 分析范围一致；
- 采样方法可解释；
- 面积测量模型明确；
- 区域分类方法明确；
- 透明度处理方式明确。

如果这些条件不满足，应降低映射置信度或标记不可比较。

## 5. Target Tonal Structure

### 5.1 目标色调结构模型

目标色调结构是 Theme 设计阶段建立的期望结构。

```typescript
interface TargetTonalStructure {
  id: string;

  scope: TonalMappingScope;

  range: TargetTonalRange;

  distribution: TargetTonalDistribution;

  proportion: TargetTonalProportion;

  hierarchyRelations: TargetHierarchyRelation[];

  intent: TonalDesignIntent;

  constraints: TonalMappingConstraints;

  provenance: Provenance;
}
```

目标结构可以来自：

- 设计师直接定义；
- 对已有 Theme 的分析；
- 品牌视觉规范；
- CUS 推荐策略；
- 用户指定的风格目标；
- 多个参考设计综合分析。

### 5.2 目标范围

```typescript
interface TargetTonalRange {
  preferredSpan?: NumericInterval;

  minimumSpan?: number;

  maximumSpan?: number;

  lowerBoundary?: NumericInterval;

  upperBoundary?: NumericInterval;

  boundaryPolicy: BoundaryPolicy;
}
```

数值必须绑定明确的色彩模型和尺度。

不允许将不同色彩空间中的 Lightness 数值直接比较。

### 5.3 目标分布

```typescript
interface TargetTonalDistribution {
  concentration?: TonalConcentrationTarget;

  peaks?: TonalPeakTarget[];

  skewness?: NumericInterval;

  dispersion?: NumericInterval;

  continuity?: TonalContinuityTarget;
}
```

分布目标可以采用描述性约束，也可以采用数值区间。

不要求每个 Theme 都定义全部统计量。

### 5.4 目标面积比例

```typescript
interface TargetTonalProportion {
  regions: TargetTonalRegion[];

  measurementModel: AreaMeasurementModel;

  unclassifiedPolicy: UnclassifiedAreaPolicy;

  completenessRequired: boolean;
}

interface TargetTonalRegion {
  id: string;

  tonalRoleId: string;

  preferredRatio?: NumericInterval;

  minimumRatio?: number;

  maximumRatio?: number;

  semanticWeight?: number;

  importance: "required" | "preferred" | "informational";
}
```

面积比例目标应允许区间，而非要求所有设计都满足一个固定百分比。

## 6. UI 视觉层级映射

### 6.1 层级与色调的关系

UI 视觉层级并非单纯的明度排序。

视觉层级可能由以下因素共同形成：

- 明度差异；
- 色相差异；
- 色度差异；
- 面积；
- 位置；
- 字体；
- 大小；
- 边框；
- 阴影；
- 空间密度；
- 动效。

因此，Tonal Mapping 只能承担视觉层级中的色调部分。

### 6.2 Hierarchy Mapping

```typescript
interface TonalHierarchyMapping {
  hierarchyElementId: string;

  semanticRoleIds: string[];

  tonalRoleId: string;

  relationToParent?: TonalRelationConstraint[];

  relationToSiblings?: TonalRelationConstraint[];

  emphasisPolicy?: EmphasisPolicy;

  stateMappings: TonalStateMapping[];
}
```

### 6.3 层级关系类型

建议支持：

| 关系 | 说明 |
|---|---|
| Lighter Than | 明度高于 |
| Darker Than | 明度低于 |
| Similar Lightness | 明度相近 |
| Separated By | 存在明确明度分离 |
| Nested Within | 处于父级色调范围 |
| Independent | 不要求明度关联 |
| Contextual | 由上下文决定 |

关系必须指定比较对象和适用范围。

### 6.4 层级映射原则

1. 不要求所有子元素都比父元素更亮或更暗。
2. 不要求所有重要元素都具有最高明度。
3. 不要求主要操作始终使用最高色度。
4. 不允许单靠色调承担所有层级表达。
5. 不允许层级关系与可访问性要求发生冲突后静默忽略。

### 6.5 页面与组件层级

应支持两个层级：

**Page-Level Tonal Mapping**

用于页面整体色调组织，例如 Canvas、Surface、Content、Overlay。

**Component-Level Tonal Mapping**

用于组件内部组织，例如按钮前景与背景、输入框边界与内容、卡片表面与悬浮层。

组件局部结构必须与页面整体结构保持兼容。

## 7. Theme Tonal Role 映射

### 7.1 Tonal Role 定义

```typescript
interface ThemeTonalRole {
  id: string;

  name: string;

  description?: string;

  semanticRoleReferences: string[];

  targetLightness?: NumericInterval;

  relationshipConstraints: TonalRelationConstraint[];

  modeId: string;

  importance: "required" | "preferred" | "informational";
}
```

Tonal Role 不是一个具体颜色，也不是一个固定明度数值。

它表达某个设计用途在整体色调结构中的职责。

### 7.2 角色映射示例

| Semantic Role | Tonal Role 示例 |
|---|---|
| Background | Canvas Tonal Role |
| Surface | Surface Tonal Role |
| Text Primary | Primary Foreground Tonal Role |
| Text Secondary | Secondary Foreground Tonal Role |
| Border | Separation Tonal Role |
| Primary Action | Emphasis Tonal Role |
| Focus Ring | Focus Tonal Role |
| Overlay | Overlay Tonal Role |

同一个 Semantic Role 可以根据 Theme Mode、组件上下文和设计意图映射到不同 Tonal Role。

### 7.3 多对一和一对多

映射必须支持：

- 多个语义角色共享同一个色调角色；
- 一个语义角色在不同状态下使用不同色调角色；
- 一个语义角色在不同 Theme Mode 下使用不同色调角色。

不应强制语义角色与色调角色一一对应。

## 8. 色调映射策略

### 8.1 策略模型

```typescript
interface TonalMappingStrategy {
  id: string;

  type: TonalMappingStrategyType;

  sourceFeatures: string[];

  targetFeatures: string[];

  parameters: Record<string, unknown>;

  priority: number;

  explanation: string;
}

type TonalMappingStrategyType =
  | "preserve"
  | "compress"
  | "expand"
  | "redistribute"
  | "reweight"
  | "separate"
  | "merge"
  | "custom";
```

### 8.2 Preserve

保留已有色调结构。

适用场景：

- 品牌视觉延续；
- 已有 Theme 维护；
- 迁移过程中保持视觉一致性。

### 8.3 Compress

压缩色调跨度或缩减层级分布范围。

适用场景：

- 视觉层级过于分散；
- 需要降低整体视觉冲突；
- 目标显示环境限制较大。

压缩不能导致必要文本和交互元素失去可辨识性。

### 8.4 Expand

扩大色调跨度或增加必要的层级分离。

适用场景：

- 层级区分不足；
- 重要区域缺乏视觉分离；
- 深浅模式切换后层级关系丢失。

### 8.5 Redistribute

重新组织色调分布。

适用场景：

- 中间调过度集中；
- 极端明度区域占比不合理；
- 不同语义层级之间缺少适当过渡。

### 8.6 Reweight

调整色调区域的目标面积比例。

必须明确面积权重与语义权重的区别。

### 8.7 Separate

强化指定区域之间的色调差异。

例如：

- 文本与背景；
- 弹出层与页面表面；
- 选中状态与默认状态。

### 8.8 Merge

合并视觉上过度细碎的色调层级。

不能因此丢失重要交互状态、边界和信息结构。

## 9. 映射算法模型

### 9.1 输入

```typescript
interface TonalMappingRequest {
  analysis?: TonalAnalysisSnapshot;

  targetStructure: TargetTonalStructure;

  context: TonalMappingContext;

  strategy: TonalMappingStrategy[];

  semanticRoles: SemanticColorRole[];

  themeMode: ThemeMode;
}
```

### 9.2 映射过程

```text
1. Validate Source Analysis
2. Normalize Tonal Features
3. Resolve Target Intent
4. Construct Hierarchy Relations
5. Associate Semantic Roles
6. Create Tonal Role Constraints
7. Resolve Conflicting Constraints
8. Produce Theme Tonal Configuration
9. Validate Result
10. Generate Explanation
```

### 9.3 关系约束表示

可以使用区间表达相对明度差：

\[
\Delta L_{ij}=L_i-L_j
\]

目标约束：

\[
\Delta L_{ij}\in[a,b]
\]

其中：

- \(L_i\)、\(L_j\) 必须来自同一明度模型；
- \(a\)、\(b\) 是对应模型下的目标区间；
- 区间应依据具体设计上下文定义；
- 不能将其直接解释为 WCAG 对比度。

### 9.4 面积比例约束

\[
P_i=\frac{A_i}{A_{\text{scope}}}
\]

当区域完整、互斥且覆盖范围一致时：

\[
\sum_i P_i=1
\]

如果存在未分类区域、重叠区域或不可见区域，必须记录其处理方式。

### 9.5 多目标映射

映射过程可以考虑：

- 目标色调跨度；
- 分布相似度；
- 面积比例偏差；
- 层级关系满足程度；
- 语义角色完整性；
- 视觉区分程度；
- 可访问性约束；
- 品牌保护约束。

不得将这些目标不加说明地压缩成单一分数。

对于相互冲突的目标，应保留权衡结果和未满足项。

## 10. Theme Mode 映射

### 10.1 模式独立映射

Light、Dark 和 High Contrast 应分别建立目标色调结构。

它们可以共享语义角色和层级模型，但不要求共享具体明度数值。

### 10.2 模式间关系

不同模式应维持：

- 语义角色一致；
- 功能含义一致；
- 重要交互状态可辨识；
- 品牌特征连续；
- 视觉层级可理解。

### 10.3 模式间差异

允许：

- 明度分布不同；
- 面积比例不同；
- 色调跨度不同；
- 中性色体系不同；
- 品牌色适配方式不同。

不允许为了数值对称而破坏视觉意图。

### 10.4 模式适配结果

```typescript
interface CrossModeTonalConsistency {
  themeId: string;

  modeComparisons: ModeTonalComparison[];

  semanticConsistency: ValidationStatus;

  hierarchyConsistency: ValidationStatus;

  brandConsistency: ValidationStatus;

  unresolvedDifferences: TonalMappingIssue[];
}
```

## 11. 映射结果模型

```typescript
interface ThemeTonalMappingResult {
  id: string;

  themeId: string;

  modeId: string;

  targetStructure: TargetTonalStructure;

  tonalRoles: ThemeTonalRole[];

  hierarchyMappings: TonalHierarchyMapping[];

  appliedStrategies: TonalMappingStrategy[];

  constraints: TonalMappingConstraints;

  validation: TonalMappingValidationResult;

  explanation: TonalMappingExplanation;

  provenance: Provenance;
}
```

### 11.1 Explanation

解释内容必须包含：

- 使用了哪些分析结果；
- 采用了什么目标结构；
- 建立了哪些角色映射；
- 应用了哪些策略；
- 保留了哪些原始关系；
- 调整了哪些目标关系；
- 哪些约束未能满足；
- 结果存在什么不确定性。

解释必须基于实际映射数据。

AI 可以辅助组织自然语言，但不能虚构映射证据。

## 12. 映射验证

### 12.1 验证维度

| 维度 | 检查内容 |
|---|---|
| Range | 色调跨度 |
| Distribution | 色调分布 |
| Proportion | 面积比例 |
| Hierarchy | 视觉层级关系 |
| Semantic | 语义角色关联 |
| Relationship | 色彩关系 |
| Mode | 多模式一致性 |
| Accessibility | 适用可访问性约束 |
| Gamut | 输出色域限制 |
| Stability | 映射稳定性 |

### 12.2 验证状态

```typescript
type ValidationStatus =
  | "passed"
  | "failed"
  | "warning"
  | "inconclusive"
  | "not-applicable";
```

### 12.3 验证与生成分离

Tonal Mapper 负责产生映射结果。

Tonal Validator 负责独立验证映射结果。

不能因为 Mapper 声称满足约束，就直接判定验证通过。

### 12.4 不可访问性问题

色调映射不能替代完整可访问性验证。

尤其需要注意：

- 文本对比度；
- 非文本 UI 组件对比度；
- Focus Indicator；
- 状态可辨识性；
- 颜色不能作为唯一信息表达方式。

相关正式验证遵循 CUS-06 系列。

## 13. 核心 API

```typescript
interface TonalThemeMapper {
  map(
    request: TonalMappingRequest
  ): Promise<ThemeTonalMappingResult>;
}

interface TonalTargetBuilder {
  build(
    request: TargetTonalStructureRequest
  ): Promise<TargetTonalStructure>;
}

interface TonalMappingValidator {
  validate(
    result: ThemeTonalMappingResult,
    policy: TonalMappingValidationPolicy
  ): Promise<TonalMappingValidationResult>;
}

interface TonalMappingComparator {
  compare(
    source: TonalAnalysisSnapshot,
    target: ThemeTonalMappingResult
  ): Promise<TonalMappingComparison>;
}
```

## 14. 工程模块边界

| 模块 | 职责 |
|---|---|
| `cus-tonal-engine` | 色调分析与特征提取 |
| `cus-theme-engine` | Theme 领域对象 |
| `cus-tonal-mapper` | 色调结构到 Theme 的映射 |
| `cus-hierarchy-engine` | UI 视觉层级分析 |
| `cus-semantic-engine` | 语义角色定义和绑定 |
| `cus-constraint-engine` | 约束解析与冲突识别 |
| `cus-validation-engine` | 映射结果验证 |
| `cus-explainability-engine` | 映射解释与证据记录 |

Tonal Mapper 不应反向依赖 Designer Studio。

UI 交互只调用映射服务，不直接实现领域算法。

## 15. 测试规范

### 15.1 单元测试

- 色调范围映射；
- 色调分布映射；
- 面积比例映射；
- 层级关系映射；
- 语义角色关联；
- 策略执行；
- 约束冲突处理。

### 15.2 边界测试

- 极窄色调跨度；
- 极宽色调跨度；
- 单峰与多峰分布；
- 极端偏态分布；
- 小面积高显著性区域；
- 存在未分类区域；
- 低置信度分析结果；
- 不同色彩模型；
- 不同 Theme Mode。

### 15.3 集成测试

- Analysis → Mapping；
- Mapping → Theme；
- Mapping → Token；
- Mapping → Validation；
- Light → Dark 模式映射；
- Brand System → Theme Mapping。

### 15.4 性质测试

对于同一输入、同一版本和同一参数：

- 映射结果必须确定；
- 不应产生循环引用；
- 必须保留输入来源；
- 硬约束不得被静默放宽；
- 未定义映射必须被报告；
- 不同明度模型不能被混合计算。

## 16. 分阶段实施计划

### Phase 1：色调特征接口

交付：

- TonalFeatureSet；
- TonalRangeFeature；
- TonalDistributionFeature；
- TonalProportionFeature；
- AnalysisCompatibilityCheck。

验收：能够从 CUS-02 分析结果提取标准化特征。

### Phase 2：目标色调结构

交付：

- TargetTonalStructure；
- TargetTonalRange；
- TargetTonalDistribution；
- TargetTonalProportion；
- TonalDesignIntent。

验收：能够定义可计算、可解释的目标色调结构。

### Phase 3：视觉层级映射

交付：

- TonalHierarchyMapping；
- HierarchyRelation；
- SemanticRoleAssociation；
- TonalRole。

验收：能够建立 UI 视觉层级、语义角色与色调角色之间的关系。

### Phase 4：映射策略与执行引擎

交付：

- TonalMappingStrategy；
- TonalThemeMapper；
- Constraint Resolution；
- ThemeTonalMappingResult。

验收：能够生成完整 Theme 色调配置。

### Phase 5：验证与多模式支持

交付：

- TonalMappingValidator；
- TonalMappingComparator；
- CrossModeTonalConsistency；
- Explanation。

验收：能够验证映射质量和不同模式间的结构一致性。

## 17. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-094 | 色调分析结果与目标色调结构分离 |
| CUS-ADR-095 | 色调结构映射不直接生成最终颜色 |
| CUS-ADR-096 | Semantic Role、Hierarchy Role、Tonal Role 三者分离 |
| CUS-ADR-097 | 色调映射以关系、区间和比例为主要表达方式 |
| CUS-ADR-098 | 不采用全局固定明度阶梯作为强制设计规则 |
| CUS-ADR-099 | 页面层级与组件层级分别映射 |
| CUS-ADR-100 | 支持 Preserve、Compress、Expand、Redistribute 等映射策略 |
| CUS-ADR-101 | 面积比例不得直接替代视觉显著性 |
| CUS-ADR-102 | 不同 Theme Mode 分别建立目标色调结构 |
| CUS-ADR-103 | Mapper 与 Validator 独立 |
| CUS-ADR-104 | 映射过程必须保留来源、参数和解释证据 |

## 18. 最终验收标准

- [ ] 能够接收 CUS-02 色调分析结果。
- [ ] 能够识别分析结果的适用性。
- [ ] 能够提取跨度、分布和比例特征。
- [ ] 能够建立 Target Tonal Structure。
- [ ] 能够映射 UI 视觉层级。
- [ ] 能够关联 Semantic Role 与 Tonal Role。
- [ ] 能够支持多种色调映射策略。
- [ ] 能够表达区间和关系约束。
- [ ] 能够支持 Light、Dark 等模式的独立映射。
- [ ] 能够检查映射约束冲突。
- [ ] 能够验证映射结果。
- [ ] 能够生成证据驱动的解释。
- [ ] 能够确定性地重放映射过程。

## 19. 最终规范结论

色调结构到 Theme 的映射，是从色彩认知进入设计系统的关键桥梁。

其本质不是将明度数字复制到 Token，而是将：

- 色调跨度；
- 色调分布；
- 色调面积比例；
- UI 视觉层级；
- 设计语义；
- 品牌约束；
- 模式差异；

转换为一组具有明确语义和关系约束的 Theme 配置。

本规范确立：

**Observed Tonal Structure → Target Tonal Structure → Tonal Role Mapping → Theme Tonal Configuration → Independent Validation**

这一映射链路。

最终目标是使 Theme 具备结构化、可解释、可验证和可演进的色调组织能力，而不是形成僵化的明度阶梯系统。

---

**规范状态：Proposed v1.0.0**