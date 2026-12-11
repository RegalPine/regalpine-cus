# CUS-07-02 色彩与色调分析交互规范

- **规范编号**：CUS-07-02
- **规范名称**：色彩与色调分析交互规范
- **所属系列**：CUS-07 Designer Studio
- **版本**：v1.0.0
- **状态**：Proposed
- **规范级别**：正式交互与可视化规范
- **适用范围**：Designer Studio 中的颜色分析、色调分析、色彩分布、色调层次、颜色检查器及其联动交互

---

## 1. 目的与设计原则

### 1.1 目的

建立 CUS Designer Studio 的色彩与色调分析交互体系，使用户能够通过统一的视觉语言理解设计中的颜色属性、色调结构及其相互作用。

本规范重点定义：

1. 颜色对象的分析与检查方式。
2. 色彩属性的多空间表达。
3. 色调层次的可视化方式。
4. 色调跨度、分布和面积比例的交互方式。
5. 颜色与色调视图之间的联动机制。
6. 分析结果、问题诊断和证据的呈现方式。
7. 从分析结果进入设计探索的交互边界。

### 1.2 核心设计理念

**先观察，再理解；先理解，再判断；最后才调整。**

分析界面不能只提供颜色数值和滑块。

用户应能够依次完成：

- 观察：当前设计中有哪些颜色？
- 识别：这些颜色分别具有怎样的属性？
- 理解：它们形成了怎样的色调结构？
- 判断：结构是否符合设计意图？
- 定位：问题具体发生在哪里？
- 探索：如果需要调整，有哪些可能的方向？

### 1.3 冻结原则

| 原则 | 规范要求 |
|---|---|
| 多空间表达 | 不同颜色空间各自表达其适用的属性 |
| 色彩与色调分离 | 不将色相、色度和色调层次混为一谈 |
| 关系优先 | 重点呈现颜色之间的相对关系 |
| 结构优先 | 色调结构不能退化为简单的颜色列表 |
| 视觉与数据并存 | 图形必须有可读取的数值和文字解释 |
| 证据可追溯 | 分析结论必须能够定位到对应数据 |
| 只读优先 | 分析视图默认不直接修改原始资产 |
| 渐进披露 | 优先呈现重要信息，专业参数按需展开 |

---

## 2. 分析工作区总体架构

### 2.1 功能区域

分析工作区由以下区域组成：

```text
Color & Tonal Analysis Workspace
├── Analysis Header
│   ├── Target Selector
│   ├── Analysis Context
│   └── Analysis Version
│
├── Color Overview
│   ├── Color Inventory
│   ├── Color Groups
│   └── Color Distribution
│
├── Color Inspector
│   ├── Color Preview
│   ├── Color Attributes
│   ├── Color Spaces
│   └── Color Relations
│
├── Tonal Structure
│   ├── Tonal Range
│   ├── Tonal Distribution
│   ├── Tonal Proportion
│   └── Tonal Hierarchy
│
├── Analysis Diagnostics
│   ├── Findings
│   ├── Evidence
│   └── Recommendations
│
└── Context Inspector
    ├── Design Context
    ├── Analysis Profile
    └── Constraints
```

### 2.2 视图组成

核心视图分为五类：

| 视图 | 核心问题 |
|---|---|
| Color Overview | 当前设计使用了哪些颜色？ |
| Color Inspector | 单个颜色具有哪些属性？ |
| Tonal Structure | 整体色调结构是什么样的？ |
| Tonal Distribution | 颜色和色调如何分布？ |
| Diagnostics | 当前设计存在哪些可验证的问题？ |

这些视图共享同一份分析上下文。

### 2.3 分析对象

支持以下分析对象：

- 单个 Color；
- Color Collection；
- Palette；
- UI Component；
- UI Page；
- Theme；
- Token Set；
- Imported Image；
- Extracted Color Set。

不同对象应使用适合其数据结构的分析视图，不得强制将所有对象转换为相同的展示形式。

---

## 3. Color Overview 颜色总览

### 3.1 目标

Color Overview 用于建立当前设计的颜色全景认知。

重点回答：

- 颜色总量是多少？
- 是否存在重复或近似颜色？
- 是否可以识别出主要颜色组？
- 哪些颜色承担主要视觉作用？
- 哪些颜色具有较高的使用比例？
- 是否存在异常或孤立颜色？

### 3.2 颜色卡片

每个颜色卡片至少包含：

- 颜色预览；
- Color ID；
- 主要颜色表示值；
- 颜色来源；
- 使用次数或面积占比（适用时）；
- 所属颜色组；
- 是否具有语义角色。

颜色数值必须注明颜色空间。

例如：

```text
Color
  ├── Preview
  ├── HEX / sRGB
  ├── OKLCH
  ├── Source
  ├── Usage
  └── Semantic Role
```

不得只显示一组没有颜色空间标识的数值。

### 3.3 颜色分组

允许按以下维度组织：

- Hue Group；
- Chroma Group；
- Lightness Group；
- Semantic Group；
- Source Group；
- User-defined Group。

自动分组必须明确标记为分析结果，而不是用户已经确认的语义分类。

### 3.4 近似颜色识别

系统可以识别感知上相近的颜色。

但必须区分：

- 数值相同；
- 在指定颜色空间下差异较小；
- 感知上相近；
- 在当前上下文中承担相同语义角色。

不能因为两个颜色的色差较小，就自动合并它们的语义身份。

### 3.5 交互操作

支持：

- 选择颜色；
- 多选颜色；
- 按属性排序；
- 按颜色组筛选；
- 查看来源；
- 查看使用位置；
- 查看关联 Token；
- 查看关系；
- 加入探索候选。

默认选择操作只改变分析焦点，不修改颜色值。

---

## 4. Color Inspector 颜色检查器

### 4.1 职责

Color Inspector 用于深入理解一个颜色对象。

它必须同时提供：

- 颜色视觉预览；
- 颜色空间属性；
- 颜色来源；
- 颜色关系；
- 使用上下文；
- 分析结果。

### 4.2 颜色属性分组

建议分为：

| 分组 | 属性 |
|---|---|
| Identity | Color ID、名称、来源 |
| RGB | R、G、B |
| Hue | 色相角度 |
| Chroma | 色度 |
| Lightness | 感知明度 |
| Alpha | 透明度 |
| Gamut | 色域状态 |
| Usage | 使用比例与位置 |
| Semantics | 语义角色 |
| Relations | 与其他颜色的关系 |

### 4.3 颜色空间切换

支持：

- sRGB；
- HSL；
- HSV；
- CIELAB；
- CIELCh；
- OKLab；
- OKLCH。

颜色空间切换只改变观察和表达方式，不改变颜色对象本身。

### 4.4 颜色空间的独立性

界面必须避免让用户误认为不同空间的数值具有相同意义。

例如：

- RGB 的通道数值属于设备相关的颜色表示。
- HSL 的 Lightness 不等同于感知明度。
- CIELAB 的 L* 与 OKLab 的 L 不应直接视为相同数值。
- OKLCH 的 C 不能与其他颜色空间的 Chroma 数值直接比较。

每个属性应提供：

- 名称；
- 单位；
- 数值范围；
- 颜色空间；
- 计算或转换说明。

### 4.5 数值精度

显示精度与内部计算精度必须分离。

建议：

- 默认展示适合阅读的有效位数；
- 高级视图允许展开完整数值；
- 复制操作保留指定格式的精度；
- 不因界面显示舍入改变底层颜色数据。

### 4.6 Alpha 透明度

透明颜色必须显示其背景合成上下文。

检查器应支持：

- Alpha 数值；
- 前景颜色；
- 背景颜色；
- 合成结果；
- 合成方式。

透明颜色不能只通过单一色块展示，否则用户无法准确理解其最终视觉效果。

### 4.7 色域状态

对不在目标色域内的颜色，应显示明确状态。

至少区分：

- In Gamut；
- Out of Gamut；
- Gamut Mapped；
- Gamut Status Unknown。

不得静默裁剪颜色通道而不说明转换结果。

---

## 5. Tonal Structure 色调结构视图

### 5.1 设计目标

Tonal Structure 是分析工作区的核心视图之一。

它用于展示整体设计的视觉明暗骨架，而不是简单地按照颜色明度排列色块。

视图必须回答：

- 色调跨度有多大？
- 明度层次如何分布？
- 不同层次占据多少视觉面积？
- 主要视觉焦点在哪里？
- 前景和背景之间如何建立层级？
- 当前层次是否符合设计意图？

### 5.2 三个独立维度

严格区分：

**Tonal Range：色调跨度**

描述设计所使用的明度范围。

**Tonal Distribution：色调分布**

描述不同明度区域中颜色或视觉内容的分布。

**Tonal Proportion：色调面积比例**

描述不同色调区域占据的面积比例。

三者不可合并成单一的明度直方图。

### 5.3 Tonal Range View

建议使用连续明度轴表示色调跨度。

需要展示：

- 最暗区域；
- 最亮区域；
- 主要明度范围；
- 明度分布区间；
- 关键层次边界。

支持：

- 线性明度轴；
- 层次区间；
- 选区；
- 范围比较；
- 与颜色列表联动。

### 5.4 Tonal Distribution View

用于展示明度层次的分布情况。

允许使用：

- Histogram；
- Density Curve；
- Tonal Bands；
- Distribution Map。

不同图表必须标注统计口径。

例如，基于颜色样本数量计算的直方图，与基于图像像素面积计算的直方图并不等价。

### 5.5 Tonal Proportion View

用于表达不同色调区域的视觉面积比例。

建议采用：

- Stacked Area；
- Proportional Bands；
- Region Map；
- Component Proportion。

当数据来自 UI 组件时，应允许按组件区域统计，而不只是像素数量。

### 5.6 Tonal Hierarchy View

用于呈现视觉层级关系。

例如：

```text
Primary Emphasis
  ├── Main Heading
  ├── Primary Action
  └── Key Content

Secondary Emphasis
  ├── Secondary Text
  ├── Supporting Content
  └── Secondary Action

Background Structure
  ├── Main Surface
  ├── Elevated Surface
  └── Deep Background
```

层级应结合语义角色和上下文确定，不能仅根据明度大小自动推断。

---

## 6. 色调分析交互

### 6.1 区间选择

用户选择一个色调区间时，应能够联动：

- 对应颜色集合；
- 颜色卡片；
- 使用位置；
- 相关组件；
- 相关语义 Token；
- 对应分析发现。

### 6.2 范围调整与探索边界

在 Analysis Mode 中：

- 用户可以选择区间；
- 查看该区间中的对象；
- 对比不同区间；
- 查看统计信息。

在 Exploration Mode 中：

- 用户可以尝试调整目标区间；
- 查看调整前后的变化；
- 生成新的候选结构。

不得在 Analysis Mode 中直接修改正式色调结构。

### 6.3 层级对比

用户应能够选择两个或多个色调层级进行对比。

系统显示：

- 明度差；
- 色彩差异；
- 面积比例差；
- 语义角色；
- 层级关系；
- 可能的视觉冲突。

### 6.4 色调结构叠加

允许在同一视图中叠加：

- 原始结构；
- 当前候选结构；
- 目标结构；
- 历史结构。

不同结构必须有明确图例，不得仅依赖颜色区分。

---

## 7. Color 与 Tonal 联动

### 7.1 联动原则

Color 与 Tonal 必须共享同一分析上下文。

用户在任一视图选择对象时，其他视图应同步更新相关焦点。

### 7.2 联动关系

| 操作 | 预期响应 |
|---|---|
| 选择颜色 | 高亮其色调位置 |
| 选择色调区间 | 筛选对应颜色 |
| 选择组件 | 展示组件颜色和色调贡献 |
| 选择 Token | 定位对应颜色及使用位置 |
| 选择色调层级 | 高亮对应语义角色 |
| 选择诊断结果 | 定位相关颜色和区域 |

### 7.3 联动状态

应区分：

- Selection：选择状态；
- Highlight：高亮状态；
- Filter：过滤状态；
- Focus：当前分析焦点；
- Comparison：比较对象。

这些状态不能全部使用同一种视觉表现。

### 7.4 多选行为

多选时应明确区分：

- 单个对象属性；
- 多个对象的共同属性；
- 聚合统计；
- 对象之间的关系。

不允许将多个颜色的平均值伪装成其中某一个颜色的真实属性。

---

## 8. 诊断结果与证据呈现

### 8.1 Finding 展示

每个分析发现应至少包含：

- 标题；
- 问题描述；
- 影响对象；
- 严重程度；
- 证据；
- 置信度；
- 适用上下文；
- 建议操作。

### 8.2 证据定位

点击 Finding 时，应定位到：

- 相关颜色；
- 对应色调区间；
- 相关组件；
- 相关 Token；
- 关系图节点；
- 具体统计区域。

### 8.3 诊断与建议分离

必须区分：

**Finding：系统观察到的问题或偏差。**

**Recommendation：系统建议的处理方向。**

例如：

- Finding：主要正文与背景的对比度未满足当前 Profile 的要求。
- Recommendation：检查正文语义令牌与背景令牌的映射关系。

建议不能被表述为已验证的事实。

### 8.4 置信度

分析结论应根据输入质量、分析方法和证据完整性表达可信度。

置信度不得与设计质量评分混淆。

---

## 9. 分析配置与上下文管理

### 9.1 Analysis Profile

用户可以选择分析 Profile。

Profile 可以包含：

- 目标对象类型；
- 颜色空间；
- 色调分析方法；
- 统计口径；
- 质量评价 Profile；
- 适用约束；
- 结果展示偏好。

### 9.2 分析上下文

分析上下文至少包括：

- 分析对象；
- 输入版本；
- 设计领域；
- 目标平台；
- 目标风格；
- 目标主题；
- 颜色空间；
- 色调模型；
- 分析 Profile；
- 算法版本。

### 9.3 分析结果可重复性

分析结果必须记录足以复现分析的输入和配置。

当 Profile 或算法版本发生变化时，系统应能够识别新旧结果之间的差异。

---

## 10. 核心领域模型

### 10.1 ColorInspectorState

```ts
interface ColorInspectorState {
  selectedColorIds: string[];
  activeColorSpace:
    | "srgb"
    | "hsl"
    | "hsv"
    | "lab"
    | "lch"
    | "oklab"
    | "oklch";

  showAdvancedPrecision: boolean;
  showAlphaComposite: boolean;
  activeTab:
    | "attributes"
    | "relations"
    | "usage"
    | "diagnostics";
}
```

### 10.2 TonalViewState

```ts
interface TonalViewState {
  activeDimension:
    | "range"
    | "distribution"
    | "proportion"
    | "hierarchy";

  selectedRange?: {
    min: number;
    max: number;
  };

  selectedLevels: string[];
  displayMode: string;
  comparisonSnapshotIds: string[];
}
```

### 10.3 AnalysisWorkspaceState

```ts
interface AnalysisWorkspaceState {
  projectId: string;
  analysisSessionId: string;

  selectedTargetId?: string;
  selectedColorIds: string[];
  selectedRegionIds: string[];

  activeView:
    | "overview"
    | "color"
    | "tonal"
    | "diagnostics";

  colorInspector: ColorInspectorState;
  tonalView: TonalViewState;
}
```

### 10.4 ColorAnalysisViewModel

```ts
interface ColorAnalysisViewModel {
  targetId: string;
  analysisSessionId: string;

  colors: ColorSummary[];
  groups: ColorGroupSummary[];

  distributions: {
    hue?: DistributionSummary;
    chroma?: DistributionSummary;
    lightness?: DistributionSummary;
  };

  findings: AnalysisFindingReference[];
  evidence: EvidenceReference[];
}
```

### 10.5 TonalAnalysisViewModel

```ts
interface TonalAnalysisViewModel {
  targetId: string;
  analysisSessionId: string;

  range: TonalRangeSummary;
  distribution: TonalDistributionSummary;
  proportion: TonalProportionSummary;
  hierarchy: TonalHierarchySummary;

  findings: AnalysisFindingReference[];
}
```

### 10.6 AnalysisInteractionEvent

```ts
interface AnalysisInteractionEvent {
  type:
    | "color.selected"
    | "color.deselected"
    | "tonal.range.selected"
    | "tonal.level.selected"
    | "region.selected"
    | "token.selected"
    | "finding.selected";

  sourceView: string;
  targetId: string;
  payload: Record<string, unknown>;
}
```

事件 payload 必须通过具体事件类型进一步约束，正式实现不得长期依赖无约束的 `Record<string, unknown>`。

---

## 11. 组件与交互契约

建议形成以下专用视图组件：

| 组件 | 职责 |
|---|---|
| ColorOverview | 颜色总览 |
| ColorSwatchGrid | 颜色集合 |
| ColorGroupView | 颜色分组 |
| ColorInspector | 颜色属性检查器 |
| ColorSpaceSwitcher | 颜色空间切换 |
| ColorAttributeView | 色彩属性展示 |
| ColorUsageView | 颜色使用情况 |
| TonalRangeView | 色调跨度 |
| TonalDistributionView | 色调分布 |
| TonalProportionView | 色调面积比例 |
| TonalHierarchyView | 色调层级 |
| TonalSelectionOverlay | 色调选择叠加 |
| AnalysisFindingList | 诊断发现 |
| EvidenceInspector | 证据检查器 |
| AnalysisContextPanel | 分析上下文 |

### 11.1 组件职责

视图组件负责：

- 展示；
- 用户输入；
- 交互状态；
- 事件触发；
- 结果定位。

视图组件不负责：

- 颜色空间核心转换；
- 色调分析算法；
- 质量评价计算；
- 关系推导；
- 可访问性判定。

这些能力必须通过 CUS Core 服务获取。

### 11.2 可视化组件要求

所有分析图表必须具备：

- 明确标题；
- 轴与单位；
- 图例；
- 数据来源；
- 交互反馈；
- 无障碍替代信息；
- 空数据状态；
- 错误状态。

图表不得仅依靠颜色传达信息。

---

## 12. API 与应用服务边界

建议建立以下应用服务：

```ts
interface ColorAnalysisApplicationService {
  loadOverview(
    targetId: string,
    sessionId: string
  ): Promise<ColorAnalysisViewModel>;

  inspectColor(
    colorId: string,
    sessionId: string,
    colorSpace: string
  ): Promise<ColorInspectionResult>;

  inspectRelations(
    colorId: string,
    sessionId: string
  ): Promise<ColorRelationResult>;
}
```

```ts
interface TonalAnalysisApplicationService {
  loadTonalStructure(
    targetId: string,
    sessionId: string
  ): Promise<TonalAnalysisViewModel>;

  inspectRange(
    targetId: string,
    sessionId: string,
    min: number,
    max: number
  ): Promise<TonalRangeInspection>;

  compareStructures(
    baselineId: string,
    candidateId: string
  ): Promise<TonalStructureComparison>;
}
```

```ts
interface AnalysisNavigationService {
  locateColor(colorId: string): void;

  locateTonalRange(
    min: number,
    max: number
  ): void;

  locateFinding(findingId: string): void;

  locateToken(tokenId: string): void;

  locateRegion(regionId: string): void;
}
```

上述接口为应用层契约示意，实际返回类型必须复用 CUS Core 的领域模型或明确的应用层 DTO，不应复制核心算法定义。

---

## 13. 交互状态与异常处理

### 13.1 状态

视图至少支持：

- Initial；
- Loading；
- Ready；
- Empty；
- Partial；
- Error；
- Stale。

### 13.2 数据不足

当输入无法支持完整分析时，应明确显示：

- 哪些指标可以计算；
- 哪些指标不可计算；
- 缺少哪些信息；
- 是否需要补充上下文；
- 当前结果的限制。

不能用默认值伪造完整结果。

### 13.3 过期结果

当输入资产发生变化时，原分析结果应标记为 Stale。

系统可以继续展示历史结果，但必须明确提示其对应的资产版本。

### 13.4 选择对象已删除

当当前选择对象被删除或失效时：

- 清除无效选择；
- 保留其他有效选择；
- 更新相关视图；
- 提示对象失效原因；
- 不得使整个工作区崩溃。

---

## 14. 可访问性与专业交互要求

### 14.1 色彩之外的信息表达

颜色分组、色调层次和诊断状态不得仅通过颜色表达。

应同时提供：

- 文本；
- 图形结构；
- 数值；
- 图例；
- 图标或形状；
- 键盘可访问的选择方式。

### 14.2 键盘交互

至少支持：

- Tab 导航；
- 方向键选择；
- Enter 确认；
- Escape 取消；
- 多选状态表达；
- 焦点可见。

### 14.3 精确操作

对需要精确数值的专业操作，应同时提供：

- 可视化操作；
- 数值输入；
- 键盘调整；
- 重置；
- 撤销。

不能只依赖拖动滑块完成精确操作。

### 14.4 信息密度

专业工具需要支持高信息密度，但不能以牺牲理解能力为代价。

建议采用渐进披露：

- 默认视图：关键属性和主要结论；
- 详细视图：完整分析维度；
- 高级视图：算法参数、转换路径和精度数据。

---

## 15. 测试规范

### 15.1 交互测试

覆盖：

- 颜色选择与取消；
- 多选；
- 颜色空间切换；
- 色调区间选择；
- 图表联动；
- Finding 定位；
- Token 定位；
- 区域定位；
- 分析结果过期；
- 空数据与异常状态。

### 15.2 数值测试

验证：

- 颜色空间切换不改变底层颜色；
- 数值显示精度不改变实际值；
- 色调区间边界正确；
- 统计口径明确；
- 颜色聚合不冒充单色属性；
- Alpha 合成上下文正确。

### 15.3 可视化测试

验证：

- 图表数据与领域结果一致；
- 坐标轴和单位正确；
- 选区状态正确；
- 不同主题下图表可读；
- 高对比度模式可用；
- 不依赖颜色传递唯一信息。

### 15.4 联动测试

必须验证：

- Color → Tonal；
- Tonal → Color；
- Finding → Color；
- Finding → Tonal；
- Token → Color；
- Region → Color；
- Component → Tonal。

### 15.5 测试数据

建立固定测试样本，覆盖：

- 单色；
- 多色调色板；
- 低色度体系；
- 高色度体系；
- 宽色调跨度；
- 窄色调跨度；
- 不均匀色调分布；
- 多层级 UI；
- Light/Dark Theme；
- Alpha 和渐变。

---

## 16. 实施阶段

### Phase 1：颜色分析基础视图

实现：

- Color Overview；
- Color Swatch Grid；
- Color Inspector；
- Color Space Switcher；
- 基础颜色分组。

验收：用户能够理解颜色集合及单色属性。

### Phase 2：色调分析视图

实现：

- Tonal Range；
- Tonal Distribution；
- Tonal Proportion；
- Tonal Hierarchy。

验收：用户能够从结构层面理解色调，而非仅查看颜色数值。

### Phase 3：跨视图联动

实现：

- Color/Tonal Selection；
- Region Selection；
- Token Navigation；
- Finding Navigation；
- 多对象比较。

验收：分析对象可以跨视图定位和追踪。

### Phase 4：诊断与证据

实现：

- Analysis Finding；
- Evidence Inspector；
- 分析上下文；
- 历史结果比较；
- Stale State。

验收：分析结论能够追溯到对应数据和证据。

### Phase 5：专业交互完善

实现：

- 高级属性；
- 精度控制；
- 高级统计视图；
- 键盘操作；
- 无障碍适配；
- 交互测试体系。

验收：形成完整的专业色彩与色调分析工作区。

---

## 17. 验收标准

- [ ] Color Overview 能够呈现完整颜色集合。
- [ ] Color Inspector 支持多个颜色空间。
- [ ] 颜色空间切换不会修改底层颜色。
- [ ] 色彩属性具有明确的空间和单位。
- [ ] 支持透明度和背景合成上下文。
- [ ] 支持色域状态展示。
- [ ] Tonal Range、Distribution、Proportion 独立表达。
- [ ] 支持色调层级可视化。
- [ ] Color 与 Tonal 支持双向联动。
- [ ] 支持多选和聚合统计。
- [ ] Finding 可以定位到相关分析对象。
- [ ] 诊断与建议明确分离。
- [ ] 分析结果具有输入和算法版本。
- [ ] 过期结果具有明确标识。
- [ ] 图表具备文本和键盘替代交互。
- [ ] 视图组件不承担核心分析算法。
- [ ] 具备完整的交互与数值测试。

---

## 18. 架构决策记录建议

| ADR | 决策主题 |
|---|---|
| CUS-ADR-205 | Color Overview 视图架构 |
| CUS-ADR-206 | Color Inspector 数据与交互模型 |
| CUS-ADR-207 | 多颜色空间属性表达 |
| CUS-ADR-208 | Tonal Range 可视化模型 |
| CUS-ADR-209 | Tonal Distribution 统计与展示方式 |
| CUS-ADR-210 | Tonal Proportion 可视化模型 |
| CUS-ADR-211 | Tonal Hierarchy 交互模型 |
| CUS-ADR-212 | Color 与 Tonal 跨视图联动 |
| CUS-ADR-213 | Finding 与 Evidence 定位机制 |
| CUS-ADR-214 | Analysis Workspace 状态管理 |
| CUS-ADR-215 | 专业图表可访问性交互 |
| CUS-ADR-216 | 分析结果过期与版本追踪 |

---

## 19. 规范冻结声明

本规范确立以下设计约束：

1. 色彩分析以理解颜色属性及其关系为目标，不以调整控件为中心。
2. 颜色空间必须明确区分，不得混淆属性含义。
3. 色彩属性和色调结构必须分别表达。
4. 色调跨度、分布和面积比例是三个独立分析维度。
5. 色调结构是视觉层级分析的重要基础。
6. Color 与 Tonal 视图必须共享分析上下文。
7. 诊断结论必须能够定位到证据。
8. Analysis Mode 默认不修改正式资产。
9. Exploration Mode 中的修改必须作用于候选方案或工作副本。
10. 可视化组件不负责实现 CUS Core 的核心算法。
11. 专业分析视图必须兼顾数值精度、可读性和可访问性。

**核心设计理念：色彩分析界面的价值不在于展示多少颜色参数，而在于帮助设计师看见颜色背后的结构，理解色调如何组织视觉层级，以及不同颜色如何共同形成设计风格。**