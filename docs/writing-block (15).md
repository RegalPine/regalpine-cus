# CUS-03-02 色彩协调与区分策略规范

| 文档属性 | 内容 |
|---|---|
| 规范编号 | CUS-03-02 |
| 文档名称 | 色彩协调与区分策略规范 |
| 所属系列 | CUS-03 色彩关系与设计风格 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 规范级别 | 核心设计策略规范 |
| 上游规范 | CUS-00、CUS-01、CUS-02、CUS-03-01 |
| 下游规范 | CUS-03-03、CUS-03-04、CUS-04、CUS-05、CUS-06 |

---

## 1. 目的与范围

### 1.1 目的

建立统一的色彩协调与区分策略模型，使 CUS 不仅能够识别颜色之间的关系，还能够判断这些关系是否符合设计意图，并提出可解释、可验证的调整策略。

本规范重点解决：

1. 什么是色彩协调？
2. 什么是色彩区分？
3. 协调和区分为什么可能发生冲突？
4. 如何建立适用于不同设计场景的协调策略？
5. 如何在局部关系和全局关系之间进行权衡？
6. 如何将设计意图转化为可执行的关系约束？
7. 如何在不破坏原有风格的前提下优化颜色关系？

### 1.2 核心原则

**协调不是让所有颜色变得相似，区分也不是让所有颜色变得不同。**

优秀的色彩系统需要在统一性与差异性之间建立有目的的结构。

协调负责建立整体联系。

区分负责维持必要的识别边界。

两者共同服务于设计意图，而不是追求某个孤立的颜色指标。

### 1.3 适用范围

本规范适用于：

- 调色板协调；
- 品牌色体系设计；
- 中性色体系设计；
- 语义色体系设计；
- UI 主题色彩关系；
- Light/Dark 主题关系；
- 颜色层级优化；
- 强调色和辅助色配置；
- 多状态颜色区分；
- 色彩关系智能优化。

本规范不负责定义底层颜色空间、色差算法和调色板关系图结构。

---

## 2. 核心概念与边界

### 2.1 Color Harmony

Color Harmony（色彩协调）是指多个颜色在指定设计上下文中形成具有可接受统一性、关联性和视觉秩序的关系结构。

协调性不是颜色自身的固定属性，而是由以下因素共同决定：

- 颜色属性；
- 色调结构；
- 色相关系；
- 色度关系；
- 颜色比例；
- 空间布局；
- 语义角色；
- 使用场景；
- 设计意图。

因此，同一组颜色在不同场景中可能具有不同的协调表现。

### 2.2 Color Differentiation

Color Differentiation（色彩区分）是指通过颜色之间的差异，使不同视觉对象、语义角色、交互状态或信息层级能够被有效识别。

区分可能来自：

- 明度差异；
- 色度差异；
- 色相差异；
- 色差；
- 前景背景对比；
- 面积和空间关系；
- 与其他视觉属性共同形成的差异。

区分不是单纯增加 ΔE。

对于 UI，颜色区分还必须考虑文字可读性、交互状态、非颜色信息提示以及无障碍要求。

### 2.3 三个不同目标

| 目标 | 主要问题 | 评价重点 |
|---|---|---|
| 协调 | 是否形成整体联系？ | 关系一致性 |
| 区分 | 是否能够明确识别？ | 关系分离度 |
| 适用性 | 是否适合实际设计场景？ | 语义、功能与约束 |

三个目标必须分别评价。

### 2.4 协调与区分的关系

```text
                 Design Intent
                       |
             Relationship Requirements
                       |
              +--------+--------+
              |                 |
          Harmony          Differentiation
              |                 |
          Unity             Recognition
              |                 |
              +--------+--------+
                       |
                Design Suitability
```

协调和区分是两个相互影响但不能互相替代的设计目标。

---

## 3. 色彩协调的基本维度

### 3.1 色相关系协调

关注颜色之间的色相关联。

常见关系包括：

- 单色系关系；
- 类似色关系；
- 邻近色关系；
- 互补色关系；
- 分裂互补色关系；
- 三角色关系；
- 四角色关系；
- 自定义色相结构。

这些关系属于色相几何层面的候选结构。

不能直接把色相几何关系等同于协调性。

### 3.2 明度协调

关注颜色在明度轴上的组织方式。

需要考虑：

- 明度跨度；
- 明度分布；
- 明度层次；
- 明度重复；
- 明度过度集中；
- 明度层级冲突。

明度协调应结合 CUS-02 的色调结构模型。

不能只使用两个颜色之间的 ΔL 判断整个调色板的明度协调程度。

### 3.3 色度协调

关注不同颜色的色度分布是否形成适宜的视觉关系。

例如：

- 高色度颜色是否具有足够的视觉区分；
- 高色度颜色是否过度集中；
- 中性色是否承担适当的视觉缓冲作用；
- 强调色是否具有明确的视觉职责；
- 色度层级是否与语义层级一致。

色度协调不是要求所有颜色具有相同色度。

### 3.4 比例协调

颜色的使用面积会影响整体视觉效果。

需要分析：

- 主色占比；
- 辅助色占比；
- 强调色占比；
- 中性色占比；
- 语义色使用面积；
- 不同层级颜色的面积分布。

比例不能仅由调色板中的颜色数量决定。

三个颜色不代表它们在最终设计中各占三分之一。

### 3.5 空间协调

颜色之间的空间位置影响实际感知关系。

例如：

- 相邻颜色之间的协调；
- 嵌套 Surface 的协调；
- 文字与背景的关系；
- 图标与表面的关系；
- 边框与背景的关系。

相同的颜色组合在不同布局下可能产生不同效果。

### 3.6 语义协调

语义协调关注颜色承担的功能是否相互支持。

例如：

- 品牌色是否与中性色体系一致；
- 强调色是否具有明确职责；
- Success 与 Danger 是否能够有效区分；
- 交互状态是否符合用户预期；
- 不同主题模式下语义是否保持稳定。

语义一致性不能由色相相似度自动推断。

---

## 4. 色彩区分的基本维度

### 4.1 属性区分

通过明度、色度和色相差异建立颜色区分。

需要注意：

- 低色度情况下色相区分能力可能不稳定；
- 明度差异不等于 WCAG 对比度；
- 色差较大不保证所有观察条件下都容易区分；
- 色域映射可能改变原始颜色关系。

### 4.2 功能区分

不同语义角色必须具备适当的视觉区分能力。

例如：

- Primary 与 Secondary；
- Selected 与 Default；
- Success 与 Warning；
- Warning 与 Danger；
- Text 与 Surface；
- Border 与 Background。

功能区分应结合语义和使用条件。

### 4.3 层级区分

视觉层级可以通过多个视觉因素建立。

颜色层面重点考虑：

- 明度层次；
- 色度层次；
- 强调色使用；
- 前景背景关系；
- 颜色面积；
- 交互状态变化。

不得将层级区分完全归结为颜色差异。

### 4.4 状态区分

同一组件在不同状态下，需要建立稳定、可识别的视觉变化。

建议至少考虑：

- Default；
- Hover；
- Focus；
- Active；
- Selected；
- Disabled；
- Loading；
- Error；
- Success。

状态颜色不能只依靠色相变化表达。

必要时还应结合边框、图标、文本、形状和其他交互反馈。

### 4.5 无障碍区分

必须遵循适用的无障碍要求。

对于 WCAG 2.2：

- 普通文本对比度通常要求至少 4.5:1；
- 大文本通常要求至少 3:1；
- 适用的非文本 UI 视觉信息通常要求至少 3:1。

具体适用性仍取决于对应成功准则及其例外。

此外：

- 颜色不能作为唯一的信息表达方式；
- 交互状态必须具有足够的可识别性；
- 对比度必须基于实际合成后的前景和背景颜色计算；
- 渐变和图像背景应考虑最不利区域。

---

## 5. 协调与区分的权衡模型

### 5.1 双目标模型

色彩策略需要同时考虑：

\[
\max Harmony
\]

\[
\max Differentiation
\]

并满足：

\[
Constraints \subseteq ValidDesignSpace
\]

这里不是要求两个目标始终达到最大值，而是寻找符合设计意图的合理平衡。

### 5.2 多目标优化

建议使用多目标优化思想，而不是把所有指标简单加权为一个总分。

目标集合：

\[
F(C)=
\{
H(C),
D(C),
S(C),
A(C),
G(C)
\}
\]

其中：

- \(H\)：协调性；
- \(D\)：区分能力；
- \(S\)：语义一致性；
- \(A\)：可访问性；
- \(G\)：色域适配能力。

各目标具有不同的评价依据。

### 5.3 Pareto 最优

当两个目标之间存在冲突时，可以使用 Pareto 最优解集进行候选比较。

如果某个方案在不损害其他目标的情况下改善一个目标，则该方案可能支配另一个方案。

保留多个合理候选，交由设计意图和约束进一步筛选。

不得假设一定存在一个同时在所有目标上最优的方案。

### 5.4 硬约束优先

建议优先级：

1. 数据和颜色模型有效性；
2. 强制性设计约束；
3. 无障碍与功能性要求；
4. 语义角色要求；
5. 设计意图；
6. 协调和区分偏好；
7. 风格优化偏好。

该优先级用于冲突处理的默认策略，不代表所有项目的业务优先级都必须相同。

硬约束不可被普通协调偏好覆盖。

---

## 6. 协调策略体系

### 6.1 Harmony Strategy

协调策略是为特定设计目标选择和组织颜色关系的方法。

```typescript
interface HarmonyStrategy {
  id: string;

  name: string;

  description: string;

  targetRelations: RelationRequirement[];

  constraints: RelationshipConstraint[];

  preferences: RelationshipPreference[];

  applicability: StrategyApplicability;
}
```

### 6.2 单色协调策略

Monochromatic Strategy。

主要使用同一色相方向，通过明度和色度变化形成层次。

适用场景：

- 品牌延展；
- 单一强调色体系；
- 轻量级主题；
- 需要较强色彩统一性的界面。

风险：

- 明度跨度不足；
- 不同语义角色区分不明显；
- 过度依赖单一色相；
- 可能形成视觉单调。

### 6.3 类似色协调策略

Analogous Strategy。

使用相邻或接近的色相构建颜色关系。

适用场景：

- 柔和的品牌体系；
- 需要连续色彩感受的界面；
- 插画和视觉展示。

风险：

- 颜色之间可能缺乏区分；
- 不同语义角色容易混淆；
- 需要通过明度和色度建立层次。

### 6.4 互补色协调策略

Complementary Strategy。

使用色相方向相对的颜色形成明显的色相区分。

适用场景：

- 强调色设计；
- 需要突出重点的视觉场景；
- 品牌视觉对比。

风险：

- 大面积同时使用可能产生强烈竞争；
- 高色度互补色可能造成视觉压力；
- 明度关系不合理时可能影响文字可读性。

### 6.5 分裂互补策略

Split Complementary Strategy。

使用一个主要色相及其互补方向附近的两个色相方向。

优势是能够保留一定的色相差异，同时避免简单互补关系带来的部分强烈冲突。

但仍需进行明度、色度和面积比例分析。

### 6.6 三角色协调策略

Triadic Strategy。

使用三个大致均匀分布的色相方向。

适用场景：

- 多色品牌体系；
- 插画和图形设计；
- 多种视觉角色并存的界面。

必须明确主次关系，避免三个色相方向同时成为主要视觉焦点。

### 6.7 中性色协调策略

Neutral Harmony Strategy。

以中性色承担大面积基础结构，通过有限的强调色建立视觉重点。

重点关注：

- 中性色之间的明度层级；
- 冷暖倾向；
- 背景与 Surface 关系；
- 边框与文本关系；
- 强调色的使用比例；
- 品牌色与中性色的融合程度。

### 6.8 自定义协调策略

系统必须允许用户定义新的策略。

不得将有限的传统色相几何方案作为协调策略的全部。

策略应支持：

- 自定义关系条件；
- 自定义评价模型；
- 自定义约束；
- 适用范围；
- 设计意图；
- 版本管理。

---

## 7. 区分策略体系

### 7.1 Differentiation Strategy

区分策略用于明确颜色之间应当建立何种程度和形式的视觉分离。

```typescript
interface DifferentiationStrategy {
  id: string;

  name: string;

  targetPairs: string[];

  requiredDifferences: RelationRequirement[];

  semanticRequirements: SemanticRequirement[];

  constraints: RelationshipConstraint[];
}
```

### 7.2 明度优先区分

Lightness Separation。

通过明度差异建立清晰的层级。

适用于：

- 文本与背景；
- Surface 层级；
- 组件边界；
- 信息层级。

注意：明度差异不能直接代替 WCAG 对比度验证。

### 7.3 色相优先区分

Hue Separation。

通过色相方向建立不同角色之间的识别。

适用于：

- 图表系列；
- 分类标签；
- 品牌辅助色；
- 多类别视觉标记。

低色度颜色应谨慎使用色相区分。

### 7.4 色度优先区分

Chroma Separation。

通过色度层级建立强调与弱化关系。

适用于：

- 强调色；
- 辅助色；
- 中性色与品牌色区分；
- 视觉重点设计。

色度优先不意味着所有强调色都必须使用最高色度。

### 7.5 复合区分

Composite Differentiation。

同时使用明度、色度和色相差异建立区分。

适用于：

- 多状态 UI；
- 数据可视化；
- 多类别信息体系；
- 复杂调色板。

### 7.6 非颜色辅助区分

当颜色差异不足以承担识别任务时，必须允许引入其他视觉方式：

- 图标；
- 文本；
- 边框；
- 形状；
- 纹理；
- 位置；
- 交互反馈。

这是 UI 场景下的重要约束：不能通过无限增加颜色差异解决所有识别问题。

---

## 8. 颜色比例与视觉权重

### 8.1 面积比例

协调策略必须考虑颜色实际使用面积。

例如：

```text
Base Colors       主要承担视觉基础
Supporting Colors 辅助建立关系
Accent Colors     建立局部重点
Semantic Colors   承担功能语义
```

上述分类不是固定面积比例。

具体比例由设计对象和使用场景决定。

### 8.2 视觉权重

面积不等于视觉权重。

一个小面积、高色度的强调色可能比大面积中性色更容易吸引注意。

建议区分：

- Geometric Area；
- Visible Area；
- Semantic Weight；
- Visual Salience；
- Functional Importance。

### 8.3 面积与协调的关系

调整颜色比例时，应同步观察：

- 整体色调分布；
- 色彩关系密度；
- 视觉焦点；
- 颜色之间的邻接关系；
- 语义角色的重要程度。

不能仅通过调色板颜色数量推断视觉比例。

---

## 9. 设计场景策略配置

### 9.1 场景模型

```typescript
interface DesignScenario {
  id: string;

  type:
    | "brand"
    | "dashboard"
    | "content"
    | "data_visualization"
    | "marketing"
    | "editorial"
    | "application";

  intent: DesignIntent;

  constraints: RelationshipConstraint[];

  preferences: RelationshipPreference[];

  evaluationProfile: EvaluationProfile;
}
```

### 9.2 品牌设计

重点：

- 品牌色识别；
- 品牌色与中性色协调；
- 辅助色体系；
- 强调色使用；
- 跨媒介适配；
- 品牌关系一致性。

### 9.3 信息密集型界面

重点：

- 文本可读性；
- 视觉层级；
- 状态区分；
- Surface 关系；
- 低干扰色彩；
- 信息密度下的颜色稳定性。

### 9.4 数据可视化

重点：

- 分类可区分；
- 数值连续性；
- 色盲可识别性；
- 多系列关系；
- 图表背景与数据颜色关系；
- 极端值和重点数据的视觉表达。

### 9.5 内容与阅读界面

重点：

- 背景与文本关系；
- 长时间阅读舒适性；
- 章节和信息层级；
- 链接与交互状态；
- 深色模式下的亮度控制。

### 9.6 营销与展示页面

重点：

- 品牌识别；
- 视觉焦点；
- 强调色关系；
- 大面积颜色关系；
- 情绪和风格表达。

---

## 10. 策略决策流程

### 10.1 标准决策流程

```text
Design Context
      ↓
Define Design Intent
      ↓
Identify Semantic Roles
      ↓
Analyze Existing Relationships
      ↓
Determine Harmony Requirements
      ↓
Determine Differentiation Requirements
      ↓
Resolve Constraint Conflicts
      ↓
Select Strategy Candidates
      ↓
Evaluate Candidates
      ↓
Produce Strategy Decision
      ↓
Validate Result
```

### 10.2 决策输入

至少包含：

- 原始颜色集合；
- 颜色关系图；
- 色调结构分析；
- 语义角色；
- 设计场景；
- 设计意图；
- 硬约束；
- 软偏好；
- 目标输出色域；
- 主题模式。

### 10.3 决策输出

```typescript
interface ColorStrategyDecision {
  id: string;

  scenario: DesignScenario;

  selectedStrategies: string[];

  relationshipRequirements: RelationRequirement[];

  constraints: RelationshipConstraint[];

  alternatives: StrategyAlternative[];

  rationale: StrategyRationale[];

  unresolvedConflicts: StrategyConflict[];
}
```

### 10.4 决策可解释性

每一个策略决策必须能够解释：

1. 为什么需要协调；
2. 哪些颜色需要区分；
3. 哪些关系需要保留；
4. 哪些关系需要调整；
5. 哪些约束不可违反；
6. 为什么选择当前策略；
7. 为什么没有选择其他候选策略。

---

## 11. 关系优化模型

### 11.1 优化目标

优化不是无条件地提高协调程度。

目标是寻找满足设计意图和约束的关系结构。

\[
C^* = \arg\max_{C \in \Omega} U(C)
\]

其中：

- \(C\)：候选颜色集合；
- \(\Omega\)：满足硬约束的可行解空间；
- \(U(C)\)：基于明确设计目标的评价体系。

### 11.2 多目标候选评价

建议分别输出：

| 维度 | 评价内容 |
|---|---|
| Harmony | 整体协调性 |
| Differentiation | 必要的视觉区分 |
| Hierarchy | 主次关系 |
| Semantic Consistency | 语义一致性 |
| Accessibility | 可访问性 |
| Gamut Compatibility | 色域适配 |
| Tonal Consistency | 色调结构一致性 |

不要求所有维度具有统一权重。

### 11.3 调整变量

允许调整：

- Lightness；
- Chroma；
- Hue；
- Alpha；
- Color Proportion；
- Semantic Assignment；
- Relationship Constraint。

但是否允许调整某个变量，必须由具体设计任务授权。

### 11.4 保护原始意图

优化过程中必须保留：

- 原始品牌色；
- 固定语义角色；
- 用户指定颜色；
- 不可修改的颜色约束；
- 已确认的设计偏好。

不能为了优化某个关系而静默改变受保护的颜色。

### 11.5 候选方案

候选方案应包括：

- 原始方案；
- 最小修改方案；
- 协调优先方案；
- 区分优先方案；
- 平衡方案。

只有当设计任务允许时，才生成这些候选。

候选方案必须附带变化说明和约束验证结果。

---

## 12. 核心数据模型

### 12.1 RelationshipPreference

```typescript
interface RelationshipPreference {
  id: string;

  relationType: string;

  participants: string[];

  preferredValue?: number | string;

  tolerance?: number;

  importance: number;

  rationale?: string;
}
```

### 12.2 RelationRequirement

```typescript
interface RelationRequirement {
  id: string;

  relationType: string;

  participants: string[];

  requirement:
    | "preserve"
    | "increase"
    | "decrease"
    | "separate"
    | "harmonize"
    | "maintain";

  priority: "hard" | "soft";

  rationale: string;
}
```

### 12.3 StrategyAlternative

```typescript
interface StrategyAlternative {
  id: string;

  strategyIds: string[];

  expectedBenefits: string[];

  potentialTradeoffs: string[];

  constraintStatus: string;

  explanation: string;
}
```

### 12.4 StrategyConflict

```typescript
interface StrategyConflict {
  id: string;

  participants: string[];

  conflictingRequirements: string[];

  conflictType:
    | "harmony_vs_differentiation"
    | "accessibility_vs_preference"
    | "semantic_vs_perceptual"
    | "local_vs_global"
    | "gamut_vs_design_intent";

  severity: string;

  resolutionOptions: string[];
}
```

---

## 13. API 设计

以下为目标 API 设计。

### 13.1 HarmonyStrategyEngine

```typescript
interface HarmonyStrategyEngine {
  recommend(
    request: HarmonyStrategyRequest
  ): HarmonyStrategyResult;

  evaluate(
    request: HarmonyEvaluationRequest
  ): HarmonyEvaluationResult;
}
```

### 13.2 DifferentiationStrategyEngine

```typescript
interface DifferentiationStrategyEngine {
  recommend(
    request: DifferentiationStrategyRequest
  ): DifferentiationStrategyResult;

  evaluate(
    request: DifferentiationEvaluationRequest
  ): DifferentiationEvaluationResult;
}
```

### 13.3 ColorStrategyPlanner

```typescript
interface ColorStrategyPlanner {
  plan(
    request: ColorStrategyPlanningRequest
  ): ColorStrategyDecision;

  compare(
    alternatives: StrategyAlternative[]
  ): StrategyComparisonResult;
}
```

### 13.4 API 职责边界

- Analyzer：分析当前关系；
- Strategy Engine：推导策略；
- Planner：组织决策；
- Generator：生成候选颜色；
- Optimizer：优化候选方案；
- Validator：验证结果。

禁止把上述职责全部放入一个无法解释的 `generatePalette()` 方法。

---

## 14. 质量验证

### 14.1 协调性验证

检查：

- 色相关系是否符合目标；
- 明度结构是否合理；
- 色度分布是否协调；
- 颜色比例是否符合意图；
- 是否存在局部关系冲突；
- 整体关系是否一致。

### 14.2 区分性验证

检查：

- 关键颜色是否可区分；
- 语义角色是否明确；
- 状态变化是否可识别；
- 文字和背景是否满足适用要求；
- 是否过度依赖颜色作为唯一信息通道。

### 14.3 约束验证

检查：

- 硬约束是否全部满足；
- 软偏好是否得到合理满足；
- 是否存在无法解决的冲突；
- 优化是否修改了受保护颜色；
- 是否出现色域映射引起的关系退化。

### 14.4 回归验证

修改一个颜色后，需要重新检查受到影响的关系。

例如：

```text
Change Color C1
     ↓
Find Related Edges
     ↓
Recalculate Pairwise Relations
     ↓
Reevaluate Group Relations
     ↓
Check Palette Constraints
     ↓
Update Strategy Result
```

不得只更新单个颜色的数值而忽略它对整个调色板关系结构的影响。

---

## 15. 典型反模式

### 15.1 所有颜色都追求协调

错误：让所有颜色尽可能接近。

问题：导致语义角色、交互状态和视觉层级无法区分。

### 15.2 所有颜色都追求差异

错误：通过扩大色相、色度和明度差异提高区分度。

问题：破坏整体统一性，造成视觉噪声。

### 15.3 将色相公式当作设计规则

错误：使用固定色相角度自动判断最终协调性。

问题：忽略明度、色度、比例和实际使用上下文。

### 15.4 只优化平均指标

错误：所有颜色关系的平均得分达到目标就判定通过。

问题：关键文字、交互状态或品牌关系可能仍然失败。

### 15.5 为了协调破坏语义

错误：为了让 Success 和 Danger 更协调而使它们在视觉上过于接近。

问题：牺牲功能识别能力。

### 15.6 为了区分破坏品牌一致性

错误：给每个语义角色分配完全不同的高饱和颜色。

问题：造成视觉体系碎片化。

### 15.7 自动修改原始品牌色

错误：优化算法直接调整用户指定的品牌主色。

问题：破坏品牌资产和用户意图。

---

## 16. 与其他规范的关系

| 规范 | 关系 |
|---|---|
| CUS-01-03 | 提供颜色属性基础 |
| CUS-01-05 | 提供色差和对比度评价指标 |
| CUS-02-01 | 提供色调结构模型 |
| CUS-02-02 | 提供明度跨度分析 |
| CUS-02-03 | 提供明度分布分析 |
| CUS-02-04 | 提供颜色面积比例分析 |
| CUS-02-05 | 提供 UI 层级与语义角色映射 |
| CUS-03-01 | 提供颜色关系模型 |
| CUS-03-03 | 定义品牌色与中性色关系 |
| CUS-03-04 | 提供风格画像 |
| CUS-04 | 实现策略推导与智能优化 |
| CUS-05 | 将策略转化为 Theme 和 Design Tokens |
| CUS-06 | 验证最终色彩设计质量 |

---

## 17. 工程模块映射

以下属于目标架构设计。

| 模块 | 目标职责 |
|---|---|
| `core` | 策略基础类型、约束和决策契约 |
| `color-engine` | 属性关系和基础指标 |
| `palette` | 调色板结构 |
| `palette-engine` | 协调和区分策略推导 |
| `semantic` | 语义角色模型 |
| `semantic-engine` | 语义区分策略 |
| `theme-engine` | Theme 场景中的策略应用 |
| `validation` | 策略约束验证 |
| `studio` | 策略对比和可视化 |
| `ui` | 策略配置与交互组件 |

### 17.1 架构原则

1. 策略模型不依赖 UI。
2. 协调策略和区分策略应保持独立。
3. 两类策略可以由统一 Planner 组合。
4. 策略推导不能直接修改颜色。
5. 所有调整必须经过独立生成和验证流程。
6. 策略应支持扩展、注册和版本管理。

---

## 18. 测试规范

### 18.1 协调策略测试

覆盖：

- 单色系；
- 类似色；
- 互补色；
- 分裂互补；
- 三角色；
- 中性色；
- 自定义策略。

### 18.2 区分策略测试

覆盖：

- 明度区分；
- 色相区分；
- 色度区分；
- 复合区分；
- 语义区分；
- 状态区分。

### 18.3 权衡测试

覆盖：

- 协调与区分冲突；
- 语义与感知冲突；
- 局部与全局冲突；
- 可访问性与偏好冲突；
- 色域映射与原始意图冲突。

### 18.4 回归测试

验证：

- 单色修改后的关系更新；
- 调色板增删颜色后的关系更新；
- Light/Dark 模式切换后的策略稳定性；
- 算法版本升级后的结果差异；
- 受保护颜色不被修改。

---

## 19. 分阶段实施计划

### Phase 1：策略领域模型

- 建立 Harmony Strategy；
- 建立 Differentiation Strategy；
- 建立 Relation Requirement；
- 建立 Strategy Conflict；
- 建立策略注册机制。

### Phase 2：基础策略推导

- 实现常见协调策略；
- 实现基础区分策略；
- 关联 CUS-03-01 关系图；
- 输出可解释的策略建议。

### Phase 3：多目标决策

- 引入多目标候选评价；
- 支持 Pareto 候选集；
- 支持硬约束和软偏好；
- 支持策略冲突分析。

### Phase 4：智能优化集成

- 对接 CUS-04；
- 支持候选颜色调整；
- 支持增量关系分析；
- 支持优化前后对比；
- 对接 CUS-06 质量验证。

---

## 20. 验收标准

目标实现必须满足：

1. 能够分别分析协调性和区分能力。
2. 能够根据设计场景选择协调策略。
3. 能够根据语义角色选择区分策略。
4. 能够处理协调与区分之间的冲突。
5. 能够同时考虑颜色属性、色调结构和面积比例。
6. 能够区分色相几何关系与实际协调性。
7. 能够识别语义区分不足的问题。
8. 能够识别局部关系和全局关系的不一致。
9. 能够保护用户指定的颜色和设计意图。
10. 能够输出多个可比较的策略候选。
11. 能够解释策略选择及其权衡。
12. 能够对策略结果执行独立验证。
13. 不会将所有关系压缩为单一无解释分数。
14. 不会在策略分析阶段自动修改原始颜色。

---

## 21. 冻结性设计结论

1. 协调与区分是两个独立但相互影响的设计目标。
2. 协调的本质是建立有目的的视觉统一性。
3. 区分的本质是建立必要的识别边界。
4. 两者必须服从设计意图和功能要求。
5. 色相几何方案只是协调策略的候选来源。
6. 明度、色度、色相、比例和空间关系必须联合分析。
7. 颜色面积不等于视觉权重。
8. 必须支持局部与全局关系评价。
9. 必须支持硬约束、软偏好和冲突分析。
10. 优化应支持多目标候选，而不是依赖单一总分。
11. 用户指定颜色和品牌资产必须具有保护机制。
12. 策略分析与颜色生成、优化、验证保持职责分离。
13. 所有工程模块映射属于目标架构，不代表现有实现。

---

**文档结束**

下一篇：CUS-03-03《品牌色与中性色关系规范》。

重点建立品牌色、中性色、辅助色和强调色之间的结构关系，定义品牌识别、视觉统一、主题扩展和中性色体系的协同机制。