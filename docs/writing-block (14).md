# CUS-03-01 色彩关系模型规范

| 文档属性 | 内容 |
|---|---|
| 规范编号 | CUS-03-01 |
| 文档名称 | 色彩关系模型规范 |
| 所属系列 | CUS-03 色彩关系与设计风格 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 规范级别 | 核心领域规范 |
| 上游规范 | CUS-00、CUS-01、CUS-02 |
| 下游规范 | CUS-03-02、CUS-03-03、CUS-03-04、CUS-04 |

---

## 1. 目的与范围

### 1.1 目的

建立统一的色彩关系（Color Relationship）领域模型，使系统能够理解、描述、分析、比较和验证多个颜色之间的关系。

本规范解决以下问题：

1. 如何描述两个或多个颜色之间的感知关系？
2. 如何区分颜色属性、颜色差异、色彩关系与色彩协调？
3. 如何将局部颜色关系组织成完整的调色板关系结构？
4. 如何表达颜色关系的方向性、强度、置信度和上下文？
5. 如何识别调色板中的关系冲突、冗余和结构不一致？
6. 如何将颜色关系分析结果转化为后续协调策略和生成约束？

### 1.2 核心原则

**颜色关系不是颜色自身的属性，而是多个颜色在特定上下文中的相互关系。**

一个颜色的明度、色度和色相可以独立描述；但它是否突出、是否协调、是否与背景形成足够对比，取决于其他颜色以及具体使用环境。

因此：

- 单色分析回答：这个颜色是什么？
- 颜色差异分析回答：两个颜色相差多少？
- 颜色关系分析回答：两个或多个颜色之间形成了什么关系？
- 色彩协调分析回答：这些关系是否符合设计意图？
- 调色板分析回答：整体颜色集合是否形成一致、合理的结构？

### 1.3 适用范围

本规范适用于：

- 双颜色关系分析；
- 多颜色关系分析；
- 调色板结构分析；
- 品牌色与中性色关系分析；
- UI 语义色关系分析；
- Light/Dark 主题关系分析；
- 色彩协调与区分分析；
- 色彩生成和优化的关系约束；
- 设计风格分析的关系特征提取。

本规范不负责定义具体的颜色空间转换算法、色调结构算法、最终协调策略或 Theme 生成流程。

---

## 2. 核心领域概念

### 2.1 Color Relationship

Color Relationship 是两个或多个颜色在特定感知模型、观察条件、空间布局、语义角色和设计意图下形成的可描述关系。

一个关系至少需要明确：

- 参与关系的颜色；
- 关系类型；
- 关系方向；
- 关系成立的上下文；
- 关系判断依据；
- 关系强度或描述结果；
- 置信度；
- 证据来源。

形式化表达：

\[
R = f(C_1,C_2,\ldots,C_n,K,M,E)
\]

其中：

- \(C_i\)：参与关系的颜色；
- \(K\)：关系上下文；
- \(M\)：关系分析模型；
- \(E\)：设计意图和评价目标。

关系结果不能脱离上下文独立解释。

### 2.2 相关概念边界

| 概念 | 核心问题 | 主要对象 |
|---|---|---|
| Color Attribute | 颜色具有什么属性？ | 单个颜色 |
| Color Difference | 两个颜色相差多少？ | 颜色对 |
| Color Relationship | 颜色之间是什么关系？ | 两个或多个颜色 |
| Color Harmony | 关系组合是否协调？ | 颜色集合及上下文 |
| Palette Structure | 颜色如何组织？ | 调色板 |
| Semantic Role | 颜色承担什么设计语义？ | 颜色及设计对象 |
| Style Profile | 整体呈现什么视觉风格？ | 完整设计对象 |

这些概念相互关联，但不能互相替代。

例如：

两个颜色的 ΔE 较小，只能说明它们在指定色差模型下比较接近，不能直接证明它们在 UI 中具有良好的区分度。

两个颜色在色相环上相对，也不能直接证明它们构成了视觉上协调的互补色方案。

### 2.3 关系与属性的区别

颜色属性属于颜色节点：

- Lightness；
- Chroma；
- Hue；
- RGB 通道；
- 色域状态。

颜色关系属于节点之间的连接：

- 明度高低；
- 色度差异；
- 色相接近；
- 前景与背景对比；
- 品牌色与中性色协调；
- 强调色与辅助色区分。

禁止将关系计算结果直接写入单色属性，造成领域语义混淆。

---

## 3. 关系分析上下文

### 3.1 Relationship Context

关系分析必须使用明确的上下文。

```typescript
interface RelationshipContext {
  colorModel: ColorModelReference;

  viewingConditions?: ViewingConditions;

  background?: ColorReference;

  spatialContext?: SpatialContext;

  semanticContext?: SemanticContext;

  designIntent?: DesignIntent;

  targetGamut?: GamutReference;

  themeMode?: ThemeMode;

  evaluationProfile?: EvaluationProfile;
}
```

上述类型是目标领域模型示意，不代表当前仓库已经实现。

### 3.2 感知上下文

需要明确：

- 使用哪一种颜色空间；
- 使用哪一种色差模型；
- 是否执行颜色适应；
- 是否考虑背景影响；
- 是否考虑透明度合成；
- 是否存在渐变或图像背景；
- 是否考虑显示设备和色域。

不能将不同颜色空间下的数值直接进行关系比较。

### 3.3 空间上下文

颜色关系可能受空间位置影响。

例如：

- 相邻颜色；
- 前景与背景；
- 父级容器与子级容器；
- 嵌套 Surface；
- 图标与文字；
- 边框与表面；
- 选中状态与默认状态。

空间关系会改变颜色的实际视觉作用。

同一组颜色在不同布局下可能形成不同的视觉关系。

### 3.4 语义上下文

颜色可能承担不同的设计角色：

- Brand；
- Primary；
- Secondary；
- Accent；
- Neutral；
- Success；
- Warning；
- Danger；
- Info；
- Surface；
- Background；
- Border；
- Text。

语义角色是设计系统中的功能定义，不是颜色空间中的数学属性。

不能因为两个颜色分别属于 Primary 和 Secondary，就自动推断它们具有某种特定的感知关系。

---

## 4. 色彩关系分类体系

### 4.1 分类总览

建立以下关系分类：

| 分类 | 英文名称 | 描述 |
|---|---|---|
| 属性关系 | Attribute Relation | 明度、色度、色相等属性之间的关系 |
| 差异关系 | Difference Relation | 两个颜色的感知差异 |
| 对比关系 | Contrast Relation | 在指定使用条件下形成的视觉对比 |
| 协调关系 | Harmony Relation | 多个颜色之间的协调程度 |
| 分组关系 | Grouping Relation | 颜色之间的相似、归属和聚类 |
| 区分关系 | Separation Relation | 颜色之间是否足以形成视觉区分 |
| 层级关系 | Hierarchy Relation | 颜色之间的强调、主次和视觉权重 |
| 语义关系 | Semantic Relation | 不同颜色承担的语义角色及其关系 |
| 空间关系 | Spatial Relation | 颜色在视觉布局中的位置和作用关系 |

分类之间允许重叠，但必须保持各自评价目标清晰。

### 4.2 属性关系

属性关系主要分析：

#### 明度关系

- Higher Lightness；
- Lower Lightness；
- Similar Lightness；
- Lightness Separation。

表达：

\[
\Delta L = L_1-L_2
\]

注意：

\[
\Delta L \neq WCAG\ Contrast
\]

OKLab L 差异不能替代 WCAG 相对亮度对比度。

#### 色度关系

- Higher Chroma；
- Lower Chroma；
- Similar Chroma；
- Chroma Separation。

\[
\Delta C=C_1-C_2
\]

色度差异较大不一定意味着视觉层级更强，还需要考虑明度、色相、面积和背景。

#### 色相关系

- Hue Similarity；
- Hue Separation；
- Hue Opposition；
- Hue Offset。

色相是环形变量，不能使用普通线性减法作为最终色相差异。

\[
\Delta h =
\min(|h_1-h_2|,360^\circ-|h_1-h_2|)
\]

当色度接近零时，色相可能不稳定或没有可靠定义。

此时不得强行生成精确的色相关系。

#### 冷暖关系

可以支持冷暖倾向分析，但必须注意：

- 冷暖不是独立、普适的精确物理量；
- 颜色的冷暖感受与色相、背景、邻接颜色和文化语境有关；
- 不得仅凭固定色相区间得出绝对冷暖判断。

冷暖关系应作为带有模型说明和置信度的描述性结果。

### 4.3 差异关系

差异关系回答两个颜色在指定评价模型下有多大差别。

允许使用：

- ΔE76；
- ΔE94；
- ΔE00；
- ΔEOK；
- ΔL；
- ΔC；
- Δh。

这些指标不能混合为一个没有单位和模型说明的差异数值。

每个差异结果必须记录：

```typescript
interface ColorDifference {
  metric: DifferenceMetric;

  value: number;

  unit: string;

  colorModel: string;

  referenceConditions?: string;

  interpretation?: string;
}
```

特别要求：

- ΔE00 与 ΔEOK 不可直接互换；
- ΔL、ΔC、Δh 不代表总色差；
- 色差较小不等于适合用于文字和背景；
- 色差较大不等于具有良好的视觉协调性。

### 4.4 对比关系

Contrast Relation 描述颜色在指定前景、背景和呈现条件下形成的视觉对比。

对比关系具有方向性。

例如：

```text
Foreground → Background
Text → Surface
Icon → Surface
Border → Surface
```

WCAG 对比度：

\[
CR=\frac{L_1+0.05}{L_2+0.05}
\]

其中 \(L_1\) 和 \(L_2\) 是经过排序的相对亮度。

必须明确：

- 前景颜色；
- 背景颜色；
- 透明度合成方式；
- 实际渲染颜色；
- 对比度算法；
- 适用的 WCAG 要求。

不得把任意两个颜色的色差值当成对比度。

### 4.5 协调关系

Harmony Relation 描述一组颜色是否形成符合设计目标的协调关系。

协调性不能简化成单一的色相角度规则。

需要联合考虑：

- 色相关系；
- 明度结构；
- 色度分布；
- 颜色比例；
- 颜色之间的区分程度；
- 空间布局；
- 语义角色；
- 使用场景；
- 设计意图。

色相几何关系可以用于形成候选方案，但不能单独作为最终协调结论。

### 4.6 分组与区分关系

分组关系关注颜色是否在感知上具有归属感。

区分关系关注颜色是否能够承担不同的视觉识别职责。

二者可能存在冲突。

例如：

- 两种颜色过于相似，容易形成同一视觉分组；
- 两种颜色差异太大，可能破坏同一组件内部的协调；
- 两种语义颜色需要明确区分，但仍然属于同一品牌视觉体系。

因此需要分别分析：

1. 感知相似性；
2. 语义归属；
3. 视觉区分；
4. 设计系统一致性。

### 4.7 层级关系

层级关系描述颜色对整体视觉注意力和层级结构的贡献。

例如：

- Primary 与 Secondary；
- Accent 与 Neutral；
- Foreground 与 Background；
- Selected 与 Default；
- Active 与 Disabled。

层级不能只由颜色明度或色度决定。

还需要考虑面积、位置、字体、尺寸、形状、密度和交互状态。

本规范只定义颜色关系部分，完整 UI 层级模型遵循 CUS-02-05。

### 4.8 语义关系

语义关系描述颜色角色之间的设计意图。

例如：

- 品牌色与中性色之间的关系；
- 成功色与危险色之间的区分；
- 主色与强调色之间的关系；
- 文本色与表面色之间的关系。

语义关系必须和感知关系分开记录。

语义上不同的颜色可能在视觉上非常接近；语义上相同的颜色也可能因主题模式而具有不同数值。

---

## 5. 色相几何关系模型

### 5.1 几何关系

支持常见色相几何描述：

- Monochromatic；
- Analogous；
- Complementary；
- Split Complementary；
- Triadic；
- Tetradic。

这些方案描述的是色相空间中的几何布局，不代表天然协调。

### 5.2 几何关系的使用限制

例如，互补色方案虽然具有较大的色相角度差异，但如果两种颜色同时具有高色度、大面积和相近的视觉权重，可能产生强烈甚至不适宜的视觉竞争。

因此：

```text
Hue Geometry
    ↓
Candidate Relationship
    ↓
Perceptual Evaluation
    ↓
Contextual Evaluation
    ↓
Design Suitability
```

色相几何仅用于候选关系识别。

### 5.3 色相有效性

每个色相关系必须考虑 HueValidity：

```typescript
type HueValidity =
  | "reliable"
  | "unstable"
  | "undefined";
```

当某个颜色色度过低时：

- 不应将其视为具有可靠色相；
- 不应强制参与互补色、类似色等几何判断；
- 可以将其作为中性色参与明度、对比和协调分析。

---

## 6. 双颜色关系与多颜色关系

### 6.1 Pairwise Relationship

双颜色关系用于分析两个颜色之间的局部关系。

```typescript
interface PairwiseRelationship {
  id: string;

  sourceColorId: string;

  targetColorId: string;

  relationTypes: RelationType[];

  directionality: Directionality;

  measurements: RelationshipMeasurement[];

  context: RelationshipContext;

  confidence: number;
}
```

注意：sourceColorId 和 targetColorId 的顺序不能被默认解释为前景与背景。方向语义必须由关系类型明确规定。

### 6.2 Group Relationship

多颜色关系用于描述三个或更多颜色构成的整体结构。

例如：

- 三色协调结构；
- 品牌色与中性色组合；
- 主色、辅助色和强调色组合；
- 多状态语义色组合；
- 多层 Surface 色彩结构。

```typescript
interface GroupRelationship {
  id: string;

  participantColorIds: string[];

  relationType: GroupRelationType;

  measurements: RelationshipMeasurement[];

  context: RelationshipContext;

  confidence: number;
}
```

某些整体关系不能通过简单组合两两关系完整表达。

例如，三个颜色分别两两协调，不代表三者组合后必然协调。

### 6.3 局部关系与全局关系

必须同时支持：

- Local Relationship：局部颜色对关系；
- Group Relationship：局部颜色集合关系；
- Global Relationship：整个调色板的全局关系。

不能仅根据所有颜色对的平均差异推断调色板质量。

---

## 7. Color Relationship Graph

### 7.1 图模型

将调色板中的颜色作为节点，将颜色关系作为边，建立 Color Relationship Graph。

```text
Color Relationship Graph

        C1
       /  \
      R1  R2
     /      \
    C2 --R3-- C3
     \        /
      R4    R5
        \  /
         C4
```

图模型能够表达：

- 颜色之间的直接关系；
- 颜色分组；
- 关系强弱；
- 关系冲突；
- 关系冗余；
- 调色板整体结构。

### 7.2 节点模型

```typescript
interface ColorNode {
  id: string;

  color: ColorReference;

  semanticRoles?: SemanticRole[];

  tonalAttributes?: TonalAttributes;

  metadata?: Record<string, unknown>;
}
```

节点只保存颜色身份及其相关引用，不重复定义 CUS-01 中的颜色空间和属性模型。

### 7.3 边模型

```typescript
interface RelationshipEdge {
  id: string;

  sourceId: string;

  targetId: string;

  relationType: RelationType;

  directionality: Directionality;

  strength?: RelationshipStrength;

  measurements: RelationshipMeasurement[];

  confidence: number;

  evidence: RelationshipEvidence[];

  context: RelationshipContext;

  provenance: Provenance;

  validity: RelationshipValidity;
}
```

### 7.4 超边模型

当关系无法被合理分解成独立颜色对时，应支持 Group Relationship 或 Hyperedge。

例如：

- 三色整体协调；
- 多颜色语义分组；
- 品牌色体系整体一致性。

不应为了维持简单图结构而丢失多颜色关系的原始语义。

### 7.5 关系图的完整性

关系图必须支持：

- 节点引用有效性；
- 边引用有效性；
- 关系类型有效性；
- 方向语义有效性；
- 上下文完整性；
- 关系证据追溯；
- 失效关系识别；
- 图结构版本管理。

---

## 8. 方向性与关系强度

### 8.1 方向性

```typescript
type Directionality =
  | "symmetric"
  | "asymmetric"
  | "undirected";
```

解释：

| 类型 | 含义 | 示例 |
|---|---|---|
| symmetric | 交换颜色顺序不改变关系含义 | 色差 |
| asymmetric | 交换角色会改变关系含义 | 前景与背景对比 |
| undirected | 只表达存在关系，不定义角色方向 | 颜色聚类 |

注意：undirected 表示关系不指定方向，不等于所有指标都具有对称性。

### 8.2 关系强度

关系强度必须具有明确的关系类型和评价模型。

```typescript
interface RelationshipStrength {
  value: number;

  scale: string;

  interpretation: string;

  modelId: string;
}
```

禁止建立没有明确语义的全局 Relationship Score。

例如：

- 色相接近度；
- 明度分离程度；
- 对比度；
- 颜色相似度；
- 协调性评价。

这些结果不应被强行压缩为同一个数值。

### 8.3 置信度

置信度表示分析结果的可信程度，而不是关系强度。

影响因素包括：

- 输入颜色数据完整性；
- 颜色空间转换可靠性；
- 色相稳定性；
- 背景信息完整性；
- 空间上下文完整性；
- 采样质量；
- 分析模型适用性。

置信度必须独立记录。

---

## 9. 关系观察、约束与偏好

### 9.1 三种关系表达

系统必须区分：

**Observation**

已经观察到的关系。

例如：两个颜色具有明显的明度差异。

**Constraint**

设计必须满足的关系条件。

例如：文字与背景必须达到适用的 WCAG 对比度要求。

**Preference**

设计希望实现的关系倾向。

例如：主色和辅助色保持一定的色相接近程度。

### 9.2 约束模型

```typescript
interface RelationshipConstraint {
  id: string;

  relationType: RelationType;

  participants: string[];

  operator: string;

  targetValue?: number;

  tolerance?: number;

  priority: "hard" | "soft";

  rationale: string;

  context: RelationshipContext;
}
```

### 9.3 约束冲突

当多个约束无法同时满足时：

- 必须报告冲突；
- 必须指出冲突涉及的关系；
- 必须保留原始约束；
- 不得自动降低 Hard Constraint 优先级；
- 可以提出可解释的替代方案。

---

## 10. 调色板关系结构分析

### 10.1 Palette Relationship Analysis

调色板分析不应停留在逐对颜色比较。

必须进一步理解：

1. 是否存在主要颜色分组；
2. 是否存在关系异常的颜色；
3. 是否存在过度相似的颜色；
4. 是否存在不必要的色相冲突；
5. 是否存在关系结构断裂；
6. 是否存在语义与视觉关系不一致；
7. 是否存在整体协调与局部区分之间的冲突。

### 10.2 关系拓扑

可以通过关系图识别：

- Cluster：颜色关系聚类；
- Bridge：连接不同颜色分组的颜色；
- Outlier：关系异常颜色；
- Redundancy：关系冗余；
- Conflict：关系冲突；
- Isolation：关系孤立。

这些是结构分析结果，不应自动解释成设计缺陷。

例如，一个高对比强调色可能是有意设置的孤立节点。

### 10.3 局部一致性与全局一致性

局部一致性关注颜色对是否符合局部设计要求。

全局一致性关注整套颜色关系是否形成统一结构。

必须避免：

- 局部都合理，但整体结构混乱；
- 整体平均分较高，但个别关键关系失败；
- 颜色聚类合理，但语义角色不清晰；
- 颜色高度协调，却无法满足必要的视觉区分。

### 10.4 关系冗余

当多个颜色在指定使用条件下承担几乎相同的视觉职责时，可以识别为潜在冗余。

冗余判断应结合：

- 感知相似度；
- 语义角色；
- 使用位置；
- 状态差异；
- 设计意图。

不能仅凭 ΔE 较小就删除颜色。

---

## 11. 核心领域数据模型

### 11.1 RelationshipType

```typescript
type RelationType =
  | "lightness"
  | "chroma"
  | "hue"
  | "temperature"
  | "difference"
  | "similarity"
  | "contrast"
  | "harmony"
  | "grouping"
  | "separation"
  | "hierarchy"
  | "semantic"
  | "spatial";
```

实际实现时，关系类型应支持扩展注册，不应依赖无限增长的硬编码联合类型。

### 11.2 RelationshipMeasurement

```typescript
interface RelationshipMeasurement {
  metricId: string;

  value: number | string;

  unit?: string;

  modelId: string;

  interpretation?: string;

  metadata?: Record<string, unknown>;
}
```

### 11.3 RelationshipEvidence

```typescript
interface RelationshipEvidence {
  evidenceType:
    | "measurement"
    | "observation"
    | "constraint"
    | "semantic"
    | "spatial";

  description: string;

  referenceIds?: string[];

  metadata?: Record<string, unknown>;
}
```

### 11.4 RelationshipValidity

```typescript
type RelationshipValidity =
  | "valid"
  | "insufficient_context"
  | "incomparable"
  | "unstable"
  | "invalid";
```

### 11.5 ColorRelationshipGraph

```typescript
interface ColorRelationshipGraph {
  id: string;

  version: string;

  nodes: ColorNode[];

  edges: RelationshipEdge[];

  groupRelationships: GroupRelationship[];

  context: RelationshipContext;

  analysisMetadata: {
    algorithmVersion: string;
    analyzedAt: string;
    source: string;
  };
}
```

---

## 12. 关系推导与分析流程

### 12.1 标准流程

```text
Input Colors
     ↓
Resolve Color References
     ↓
Build Analysis Context
     ↓
Validate Color Models
     ↓
Extract Color Attributes
     ↓
Analyze Pairwise Relations
     ↓
Analyze Group Relations
     ↓
Build Relationship Graph
     ↓
Analyze Graph Topology
     ↓
Evaluate Constraints
     ↓
Generate Findings
     ↓
Produce Explanation
```

### 12.2 分析阶段

**阶段一：输入解析**

- 解析颜色引用；
- 解析语义角色；
- 识别颜色空间；
- 验证颜色数据。

**阶段二：上下文建立**

- 读取设计场景；
- 读取背景和空间关系；
- 读取目标色域；
- 读取设计意图。

**阶段三：局部关系分析**

- 计算属性关系；
- 计算颜色差异；
- 计算对比关系；
- 推导候选关系类型。

**阶段四：整体关系分析**

- 分析多颜色关系；
- 构建关系图；
- 识别颜色分组；
- 识别潜在冲突和冗余。

**阶段五：约束验证**

- 验证硬约束；
- 评估软偏好；
- 识别约束冲突；
- 生成诊断结果。

**阶段六：结果解释**

- 输出关系结构；
- 输出证据；
- 输出置信度；
- 输出适用范围；
- 输出不确定性。

### 12.3 分析与优化分离

关系分析阶段不能自动修改颜色。

推荐流程：

```text
Analyze
   ↓
Diagnose
   ↓
Define Intent
   ↓
Plan Adjustment
   ↓
Generate Candidates
   ↓
Validate
   ↓
Compare
```

分析结果必须可独立保存和复用。

---

## 13. API 设计

以下接口为目标 API 设计。

### 13.1 ColorRelationshipAnalyzer

```typescript
interface ColorRelationshipAnalyzer {
  analyzePair(
    request: PairwiseRelationshipRequest
  ): PairwiseRelationshipResult;

  analyzeGroup(
    request: GroupRelationshipRequest
  ): GroupRelationshipResult;

  analyzePalette(
    request: PaletteRelationshipRequest
  ): PaletteRelationshipResult;
}
```

### 13.2 PairwiseRelationshipRequest

```typescript
interface PairwiseRelationshipRequest {
  source: ColorReference;

  target: ColorReference;

  context: RelationshipContext;

  requestedRelations?: RelationType[];
}
```

### 13.3 GroupRelationshipRequest

```typescript
interface GroupRelationshipRequest {
  colors: ColorReference[];

  context: RelationshipContext;

  requestedRelations?: string[];
}
```

### 13.4 PaletteRelationshipRequest

```typescript
interface PaletteRelationshipRequest {
  paletteId: string;

  colors: ColorReference[];

  semanticRoles?: SemanticRole[];

  constraints?: RelationshipConstraint[];

  context: RelationshipContext;
}
```

### 13.5 PaletteRelationshipResult

```typescript
interface PaletteRelationshipResult {
  graph: ColorRelationshipGraph;

  clusters: RelationshipCluster[];

  findings: RelationshipFinding[];

  constraintResults: ConstraintValidationResult[];

  summary: RelationshipSummary;

  limitations: string[];
}
```

### 13.6 设计要求

- API 不得隐式修改输入颜色；
- 分析结果必须包含模型标识；
- 不同算法的输出不得冒充同一种指标；
- 必须支持局部关系和全局关系；
- 必须保留原始输入和上下文；
- 相同输入、相同上下文和相同算法版本应产生确定性结果；
- 对外 API 不应暴露内部算法的临时数据结构。

---

## 14. 质量与验证要求

### 14.1 数据质量

必须验证：

- 颜色引用完整；
- 颜色空间明确；
- 关系参与者有效；
- 上下文符合分析要求；
- 色相有效性已处理；
- 关系方向符合类型定义。

### 14.2 可比性

两个关系结果只有在评价条件足够兼容时才能直接比较。

需要考虑：

- 颜色空间；
- 色差模型；
- 观察条件；
- 背景；
- 目标色域；
- 关系类型；
- 语义角色；
- 采样策略。

不兼容的结果应标记为 Incomparable，而不是强行排序。

### 14.3 可复现性

结果必须记录：

- 算法版本；
- 指标版本；
- 输入颜色；
- 分析上下文；
- 计算精度；
- 约束版本；
- 时间信息；
- 来源信息。

### 14.4 异常情况

以下情况必须产生明确的分析状态：

- 缺少背景；
- 颜色空间不明确；
- 色相不稳定；
- 色域转换失败；
- 输入颜色数量不足；
- 关系模型不适用；
- 颜色关系证据不足；
- 不同评价条件不可比较。

不能将无法判断解释成关系正常。

---

## 15. 典型反模式

### 15.1 仅通过色相角度判断协调

错误：

> 两个颜色色相相差 180°，所以它们一定协调。

正确：

色相角度只能识别互补色几何关系，协调性还需要考虑明度、色度、比例、背景和使用场景。

### 15.2 将色差等同于视觉对比

错误：

> ΔE 很大，所以文字与背景具有足够对比度。

正确：

文本对比度应使用适用的相对亮度对比度模型进行验证。

### 15.3 将语义差异等同于视觉差异

错误：

> Success 和 Danger 是不同语义，所以它们必然能够被区分。

正确：

语义角色不同并不能保证视觉可区分性，还需要分析实际颜色及使用场景。

### 15.4 只分析颜色对，不分析整体关系

错误：

> 所有颜色对都通过局部规则，所以调色板整体合理。

正确：

必须分析群组结构、关系冲突、冗余和全局一致性。

### 15.5 用单一总分代替关系解释

错误：

> 调色板关系评分为 87 分，因此质量良好。

正确：

应分别展示色相关系、明度关系、色度关系、对比关系、协调关系及其证据。

### 15.6 将关系分析与颜色生成耦合

错误：

分析发现关系不合理，立即修改输入颜色。

正确：

分析只产生诊断和调整建议，修改由独立的候选生成与优化流程完成。

---

## 16. 与其他规范的关系

| 规范 | 关系 |
|---|---|
| CUS-01-01 | 提供色彩认知与分析方法论 |
| CUS-01-02 | 提供颜色空间和转换基础 |
| CUS-01-03 | 提供明度、色度、色相属性模型 |
| CUS-01-04 | 提供色域边界和映射模型 |
| CUS-01-05 | 提供色差和对比度评价指标 |
| CUS-02-01 | 提供色调结构基础 |
| CUS-02-02 | 提供色调跨度分析 |
| CUS-02-03 | 提供色调分布分析 |
| CUS-02-04 | 提供色调面积比例分析 |
| CUS-02-05 | 提供 UI 视觉层级与色调映射 |
| CUS-03-02 | 基于关系模型定义协调和区分策略 |
| CUS-03-03 | 定义品牌色与中性色关系 |
| CUS-03-04 | 将关系结构用于风格画像 |
| CUS-04 | 将关系模型用于分析、推导和生成 |

本规范负责建立关系模型，不重复定义颜色空间、色调结构和评价指标。

---

## 17. 工程模块映射

以下为目标架构映射，不代表当前代码已经实现对应模块。

| 模块 | 目标职责 |
|---|---|
| `core` | 关系领域基础类型、引用和上下文契约 |
| `color` | 颜色属性与颜色引用 |
| `color-engine` | 属性关系、色差及基础关系计算 |
| `palette` | 调色板和颜色集合模型 |
| `palette-engine` | 调色板关系图、分组和拓扑分析 |
| `semantic` | 语义角色与语义关系 |
| `semantic-engine` | 语义关系分析 |
| `validation` | 关系约束、可比性和有效性验证 |
| `theme-engine` | Theme 中的颜色关系分析 |
| `studio` | 关系图可视化和分析报告 |
| `ui` | 关系分析交互组件 |

### 17.1 依赖原则

- `core` 不依赖具体关系分析算法；
- `color-engine` 不承担完整调色板管理；
- `palette-engine` 可以组合底层颜色关系能力；
- `semantic-engine` 不得将语义判断伪装成色差计算；
- `validation` 不得隐式修改关系分析输入；
- `studio` 不应包含核心关系推导算法。

---

## 18. 测试规范

### 18.1 单元测试

覆盖：

- 明度关系；
- 色度关系；
- 色相环形距离；
- 色相稳定性；
- 对称关系；
- 非对称关系；
- 对比度计算引用；
- 关系强度解释；
- 置信度计算。

### 18.2 领域测试

覆盖：

- 双颜色关系；
- 三颜色关系；
- 多颜色关系；
- 品牌色与中性色关系；
- 主色与强调色关系；
- 语义状态颜色关系；
- Light/Dark 模式关系；
- 调色板关系图。

### 18.3 边界测试

覆盖：

- 低色度中性色；
- 色相跨越 0°/360°；
- 极端明度；
- 接近色域边界；
- 缺失背景；
- 透明颜色；
- 不兼容颜色模型；
- 关系冲突；
- 关系孤立节点。

### 18.4 性能测试

重点测量：

- 双颜色关系计算；
- N 个颜色的两两关系计算；
- 关系图构建；
- 聚类和拓扑分析；
- 多约束验证；
- 大规模调色板分析。

完整两两关系的数量为：

\[
E=\frac{N(N-1)}{2}
\]

因此，随着颜色数量增加，必须考虑关系筛选、候选边生成、增量分析和缓存机制，避免不必要的全量关系计算。

---

## 19. 分阶段实施计划

### Phase 1：基础关系模型

- 定义 RelationshipType；
- 定义关系上下文；
- 定义双颜色关系模型；
- 复用现有颜色属性和色差能力；
- 实现基础关系结果。

### Phase 2：关系图模型

- 定义 Color Relationship Graph；
- 实现节点和边；
- 支持多颜色关系；
- 支持关系证据和置信度；
- 实现关系图序列化。

### Phase 3：调色板结构分析

- 实现颜色分组；
- 实现异常关系识别；
- 实现冗余识别；
- 实现关系冲突分析；
- 实现局部与全局一致性分析。

### Phase 4：设计约束与 Studio

- 支持 Hard/Soft Relationship Constraint；
- 支持关系分析报告；
- 支持关系图交互；
- 支持关系对比；
- 为 CUS-03-02 和 CUS-04 提供稳定接口。

---

## 20. 验收标准

本规范对应的目标能力应满足：

1. 可以独立描述颜色属性和颜色关系。
2. 可以计算和解释双颜色关系。
3. 可以分析三个或更多颜色构成的整体关系。
4. 可以构建调色板关系图。
5. 可以区分对称与非对称关系。
6. 可以区分关系强度与分析置信度。
7. 可以区分观察结果、硬约束和软偏好。
8. 可以识别关系冲突、冗余和异常节点。
9. 可以识别色相不稳定造成的分析限制。
10. 可以保留关系分析的上下文、证据和来源。
11. 可以验证结果的可比性和可复现性。
12. 不会将色差、对比度、协调性和语义角色混为一谈。
13. 不会因为局部关系通过就直接认定整体调色板合理。
14. 不会在分析阶段自动修改输入颜色。

---

## 21. 冻结性设计结论

以下结论作为 CUS 色彩关系模型的核心设计约束：

1. 色彩关系是多颜色之间的上下文关系，不是单色属性。
2. 颜色差异、颜色对比、颜色协调和语义关系必须分离建模。
3. 同时支持 Pairwise Relationship 与 Group Relationship。
4. 通过 Color Relationship Graph 组织调色板关系。
5. 支持关系方向性、强度、置信度、证据和有效性。
6. 色相几何方案只代表候选关系，不直接代表协调结论。
7. 关系分析必须同时考虑局部一致性和全局一致性。
8. 关系观察、硬约束和软偏好必须分离。
9. 不建立缺乏明确语义的统一关系评分。
10. 分析与生成必须保持职责分离。
11. 关系模型必须支持上下文追溯和确定性分析。
12. 所有工程模块映射均属于目标架构，不能据此宣称已有实现。

---

**文档结束**

下一篇：**CUS-03-02《色彩协调与区分策略规范》**

重点解决如何从色彩关系模型进一步建立协调策略、区分策略、局部与全局权衡，以及可供智能引擎使用的关系优化规则。