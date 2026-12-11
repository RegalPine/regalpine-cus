# CUS-07-03 色彩关系与风格探索交互规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-07-03 |
| 规范名称 | 色彩关系与风格探索交互规范 |
| 所属系列 | CUS-07 Designer Studio |
| 版本 | v1.0.0 |
| 状态 | Proposed |
| 规范级别 | Product Interaction / Application Architecture |
| 适用范围 | Designer Studio 色彩关系探索、风格画像分析、候选方案生成与比较 |
| 上游规范 | CUS-03-01、CUS-03-02、CUS-03-03、CUS-03-04、CUS-04-01、CUS-04-03、CUS-04-04、CUS-04-05、CUS-06-01、CUS-06-02、CUS-07-01、CUS-07-02 |

---

## 1. 目的

本规范定义 Designer Studio 中色彩关系与风格探索工作区的产品行为、交互模型、应用服务、领域对象、可视化方式和质量要求。

该工作区用于帮助设计人员理解现有色彩方案的内部关系，识别其风格特征，并在明确设计目标和约束的基础上探索新的设计方向。

它不是传统意义上的调色板编辑器，也不是简单的色轮、配色规则或自动配色工具。

其核心任务包括：

1. 理解当前色彩方案的关系结构。
2. 识别色彩之间的协调、对比、相似与区分关系。
3. 建立可解释的设计风格画像。
4. 比较当前风格、目标风格和参考风格之间的差异。
5. 根据设计目标和约束探索多个候选方案。
6. 对候选方案进行多维比较。
7. 帮助设计人员选择并记录设计方向。

本规范强调：

**色彩关系决定方案的组织方式，色调结构构成视觉骨架，风格画像描述整体视觉倾向，设计探索则是在这些理解基础上进行有约束的方向发现。**

## 2. 核心设计原则

### 2.1 理解先于生成

系统必须优先呈现现有方案的关系结构和风格特征，再提供候选生成能力。

不得将自动生成作为工作区的默认入口。

推荐工作流程：

```text
理解当前方案
    ↓
分析色彩关系
    ↓
识别风格特征
    ↓
确定探索目标
    ↓
建立约束
    ↓
生成候选方案
    ↓
比较候选差异
    ↓
选择设计方向
```

### 2.2 关系优先于孤立颜色

一个颜色的设计价值取决于其使用上下文及其与其他颜色的关系。

系统不得只展示单个颜色的属性，而忽略：

- 与其他颜色的相对差异。
- 与背景的关系。
- 在整体色调结构中的位置。
- 与品牌色和中性色的关系。
- 在语义角色中的职责。
- 在不同主题和组件中的表现。

### 2.3 风格是多维特征，不是固定标签

风格画像应描述一个方案的多维特征。

例如：

- 低色度、高明度。
- 中性颜色占比较高。
- 色调跨度较窄。
- 冷色倾向明显。
- 强调色集中。
- 层级对比相对克制。

这些特征可以共同描述一种视觉倾向，但不能直接等同于某个固定风格名称。

### 2.4 探索不等于优化

探索的目标是发现不同设计可能性，而不只是提高某个评分。

不同候选方案可能分别具有：

- 更强的品牌表达。
- 更清晰的视觉层级。
- 更丰富的色彩表现。
- 更好的可访问性。
- 更高的语义一致性。

系统应呈现这些取舍，而不是把所有维度压缩成一个总分。

### 2.5 人类保留方向决策权

系统可以：

- 分析。
- 解释。
- 提出候选。
- 发现冲突。
- 提供比较证据。

但最终设计方向由用户选择。

自动生成的候选方案不得自动成为正式 Theme 或覆盖当前设计资产。

## 3. 功能边界

### 3.1 本规范负责

- 色彩关系探索交互。
- 关系图的展示、聚焦与导航。
- 风格画像展示与比较。
- 探索会话管理。
- 探索目标与约束配置。
- 候选方案生成与管理。
- 候选方案多维比较。
- 设计方向选择与决策记录。
- 探索历史和过程追踪。

### 3.2 本规范不负责

| 能力 | 所属规范 |
|---|---|
| 色彩关系的数学定义 | CUS-03-01 |
| 色彩协调与区分策略的理论模型 | CUS-03-02 |
| 品牌色与中性色关系模型 | CUS-03-03 |
| 风格画像的领域定义 | CUS-03-04 |
| 候选方案生成算法 | CUS-04-03 |
| 色彩关系推导与优化算法 | CUS-04-04 |
| 确定性生成机制 | CUS-04-05 |
| Theme 领域模型 | CUS-05-01 |
| Theme 生成和映射 | CUS-05-02 |
| 质量评价计算 | CUS-06-01 |
| 色调与关系一致性验证 | CUS-06-02 |
| 色彩与色调基础分析 | CUS-07-02 |

Designer Studio 负责组织这些能力并提供一致的交互体验，不重复实现底层领域算法。

## 4. 工作区总体结构

### 4.1 信息架构

色彩关系与风格探索工作区建议划分为六个主要区域：

```text
Exploration Workspace
│
├── Context Panel
│   ├── Design Context
│   ├── Current Scheme
│   └── Exploration Objective
│
├── Relationship Explorer
│   ├── Relationship Graph
│   ├── Relationship Inspector
│   └── Relationship Filters
│
├── Style Profile Explorer
│   ├── Current Profile
│   ├── Target Profile
│   ├── Reference Profile
│   └── Profile Comparison
│
├── Exploration Controls
│   ├── Constraints
│   ├── Locked Attributes
│   └── Generation Settings
│
├── Candidate Workspace
│   ├── Candidate Gallery
│   ├── Candidate Inspector
│   └── Candidate Comparison
│
└── Decision Panel
    ├── Direction Selection
    ├── Decision Rationale
    └── Exploration History
```

### 4.2 布局原则

工作区采用分析与探索相结合的布局。

建议：

- 主区域：关系图、风格画像和候选方案。
- 左侧或可折叠区域：上下文、目标和约束。
- 右侧检查器：当前选中对象的详细信息。
- 底部或独立面板：候选比较和决策记录。

不应把所有功能同时展开。

用户可以在关系分析、风格探索、候选比较之间切换，但必须保留探索会话状态。

### 4.3 工作模式

定义三种工作模式：

| 模式 | 目的 | 允许操作 |
|---|---|---|
| Analyze | 理解当前方案 | 查看、筛选、比较、诊断 |
| Explore | 探索设计可能性 | 创建约束、生成候选、修改候选 |
| Decide | 确定设计方向 | 比较、选择、记录理由 |

模式切换不得隐式改变当前正式设计资产。

## 5. Color Relationship Explorer

### 5.1 设计目标

Relationship Explorer 用于以结构化方式呈现色彩之间的关系。

其目的不是简单展示颜色之间的距离，而是帮助用户理解：

- 哪些颜色承担主要视觉角色。
- 哪些颜色构成相似关系。
- 哪些颜色形成对比。
- 哪些颜色形成层级。
- 哪些颜色负责功能区分。
- 哪些关系在特定上下文中成立。
- 哪些关系存在冲突或不稳定。

### 5.2 关系图模型

关系图采用：

\[
G=(V,E,H)
\]

其中：

- \(V\)：颜色或色彩组节点。
- \(E\)：节点之间的关系边。
- \(H\)：关系适用的上下文与附加约束。

节点可以表示：

- 单个颜色。
- 颜色组。
- 品牌色组。
- 中性色组。
- 语义颜色组。
- 设计资产中的颜色集合。

边表示节点之间的关系。

关系类型必须复用 CUS-03-01 定义的领域语义，不得在 Studio 层重新定义一套关系分类。

交互层可以根据展示目的，将关系映射为：

- Similarity。
- Contrast。
- Harmony。
- Hierarchy。
- Differentiation。
- Semantic Association。
- Contextual Dependency。

这些展示名称不构成新的领域关系类型。

### 5.3 节点视觉编码

节点至少需要表达：

- 对应颜色或颜色组。
- 节点名称或语义角色。
- 节点类别。
- 当前选中状态。
- 是否存在诊断问题。
- 是否受到探索约束。

节点大小可以表达颜色组规模、使用频率或其他具有明确数据定义的指标。

不得在没有明确指标定义的情况下，用节点大小表达主观重要程度。

颜色本身不能作为节点唯一识别方式。必须提供名称、标签或其他非颜色标识。

### 5.4 关系边视觉编码

关系边可以通过以下方式表达：

- 线型：区分关系类别。
- 线宽：表达经过定义的关系强度。
- 方向：表达有向关系。
- 标记：表达异常或冲突。
- 标签：显示关系名称或简要解释。

关系强度必须来自领域计算或明确的用户定义。

不得将未经定义的线宽变化解释为真实关系强度。

### 5.5 交互行为

| 操作 | 行为 |
|---|---|
| 选择节点 | 高亮关联关系并打开节点检查器 |
| 选择关系边 | 聚焦关系并显示关系解释 |
| 双击节点 | 展开对应颜色组或详细属性 |
| 悬停节点 | 显示简要信息 |
| 聚焦关系 | 淡化无关节点和边 |
| 多选节点 | 比较节点之间的关系 |
| 筛选关系类型 | 仅显示指定类型的关系 |
| 切换局部视图 | 仅展示选中节点附近的关系 |
| 切换全局视图 | 展示完整关系网络 |
| 重置视图 | 恢复默认布局和缩放 |

所有交互必须保留当前设计上下文。

### 5.6 局部与全局视图

系统至少支持：

**Global View**

用于理解整个方案的关系结构。

**Local View**

用于研究某个颜色、颜色组或关系附近的局部结构。

**Focused View**

用于突出用户指定的关系，降低其他关系的视觉干扰。

视图切换只改变展示范围，不得改变原始关系数据。

### 5.7 关系检查器

选中节点或关系边后，展示详细信息。

节点检查器包括：

- 节点身份。
- 颜色属性。
- 语义角色。
- 所属颜色组。
- 使用上下文。
- 关联关系。
- 相关诊断。
- 来源和证据。

关系检查器包括：

- 关系类型。
- 关系参与者。
- 关系方向。
- 关系强度及其定义。
- 适用上下文。
- 关系依据。
- 约束状态。
- 相关 Finding。

关系解释必须能够追溯到底层分析结果。

## 6. 色彩协调与区分探索

### 6.1 设计目标

系统应支持用户理解色彩方案中协调性与区分性的平衡。

协调性和区分性不是互相排斥的目标。

一个设计方案可能在整体上保持协调，同时在关键交互元素、品牌表达和状态提示上保持足够区分。

### 6.2 评价维度

至少支持以下观察维度：

| 维度 | 关注内容 |
|---|---|
| Harmony | 色彩之间是否形成协调关系 |
| Contrast | 重要元素之间是否具有必要对比 |
| Similarity | 哪些颜色在感知上接近 |
| Differentiation | 颜色是否能承担不同角色 |
| Hierarchy | 是否形成明确的视觉层级 |
| Context Fitness | 关系是否适用于实际使用场景 |

这些维度是独立观察维度，不应被直接合并为一个未经解释的 Harmony Score。

### 6.3 关系探索操作

允许用户：

- 查看特定颜色组之间的协调关系。
- 比较两个颜色组的差异。
- 查看颜色之间的相似关系。
- 定位对比不足的关系。
- 查看语义角色之间的颜色区分。
- 探索保持品牌色不变时的其他关系变化。

系统必须明确指出关系变化对其他颜色和上下文的影响。

### 6.4 关系冲突

当多个关系要求无法同时满足时，应产生显式冲突信息。

例如：

- 两个语义角色需要明显区分，但现有品牌约束限制了可用色域。
- 中性色体系要求保持稳定，但目标风格要求更高的色彩丰富度。
- 对比度要求与特定风格方向之间存在张力。

冲突结果应包括：

- 冲突涉及的对象。
- 冲突约束。
- 冲突原因。
- 影响范围。
- 可行的调整方向。
- 需要用户决策的事项。

系统不得通过静默删除约束来制造表面上的可行结果。

## 7. Style Profile Explorer

### 7.1 设计目标

Style Profile Explorer 用于展示和比较设计方案的风格特征。

风格画像是一个可分析、可比较、可追踪的多维特征描述。

它不是：

- 固定的风格分类标签。
- 预设配色模板。
- 单一风格评分。
- 对设计质量的最终判断。

### 7.2 风格画像组成

风格画像至少可以包含以下特征组：

| 特征组 | 特征示例 |
|---|---|
| Hue Characteristics | 色相分布、色相集中程度、色相跨度 |
| Chroma Characteristics | 色度范围、色度分布、色彩丰富度 |
| Perceptual Lightness | 感知明度分布、明度重心 |
| Tonal Structure | 色调跨度、层次分布、面积比例 |
| Temperature Tendency | 冷暖倾向及其分布 |
| Color Relationships | 相似、对比、协调和区分关系 |
| Color Density | 色彩数量、分组密度、强调色集中度 |
| Brand Expression | 品牌色参与程度、品牌表达稳定性 |
| Contextual Characteristics | 设计领域、使用场景、交互状态和主题条件 |

实际使用的特征必须具有明确的计算定义、适用条件和数据来源。

### 7.3 特征与标签的区别

系统可以根据特征组合提供描述性标签，例如：

- Muted。
- High Contrast。
- Neutral Dominant。
- Cool Tendency。
- Low Chroma。
- Broad Tonal Range。

但标签必须被视为辅助解释。

标签不能代替底层特征数据，也不能成为不可编辑的风格分类体系。

同一个方案可以同时具有多个描述性特征。

### 7.4 当前、目标与参考画像

系统支持四种画像角色：

| 画像角色 | 说明 |
|---|---|
| Current Profile | 当前设计方案的画像 |
| Target Profile | 用户希望达到的目标画像 |
| Reference Profile | 用于理解或借鉴的参考画像 |
| Candidate Profile | 某个候选方案的画像 |

Reference Profile 不应被直接视为必须复制的目标。

用户可以从参考画像中选择部分特征作为目标，而不是复制其全部色彩结构。

### 7.5 画像可视化

支持以下展示方式：

- Feature Summary：关键特征摘要。
- Distribution View：特征分布。
- Tonal Profile：色调结构画像。
- Relationship Profile：关系特征摘要。
- Profile Comparison：画像差异比较。
- Evidence View：特征计算依据。

雷达图可以作为辅助视图，但不得作为唯一的画像表达方式。

使用雷达图时必须注意：

- 特征归一化规则必须明确。
- 不同特征不能未经说明直接放在同一尺度。
- 缺失值不得伪装成零值。
- 特征维度的排列不能暗示未经定义的因果关系。
- 不能让面积大小代替实际特征差异的解释。

### 7.6 风格画像解释

每个画像特征应支持展开查看：

- 特征名称。
- 当前值或区间。
- 特征定义。
- 计算方法。
- 适用上下文。
- 置信度。
- 数据来源。
- 关联 Finding。

如果特征无法可靠计算，应显示 Unknown 或 Inconclusive，而不是生成猜测值。

## 8. Style Comparison

### 8.1 比较目标

Style Comparison 用于识别两个或多个设计方案在风格特征上的差异。

支持：

- Current vs Target。
- Current vs Reference。
- Current vs Candidate。
- Candidate vs Candidate。
- Target vs Reference。

### 8.2 比较内容

比较结果至少包括：

1. 特征相同或接近的部分。
2. 特征差异明显的部分。
3. 目标未满足的部分。
4. 参考画像中未被采纳的特征。
5. 可能影响整体视觉风格的结构性变化。
6. 需要进一步判断的模糊特征。

### 8.3 差异表达

差异必须区分：

- Directional Difference：变化方向不同。
- Magnitude Difference：变化幅度不同。
- Structural Difference：整体结构不同。
- Contextual Difference：适用上下文不同。
- Semantic Difference：语义职责不同。
- Uncertain Difference：证据不足以判断。

不得将所有差异简单表示为百分比。

### 8.4 多维比较原则

画像比较不应只给出相似度百分比。

系统应同时展示：

- 特征级差异。
- 关键结构差异。
- 关系差异。
- 上下文差异。
- 证据充分程度。

当某个重要特征出现显著差异时，不得让其他大量微小相似特征在平均值中掩盖它。

## 9. Exploration Session

### 9.1 定义

Exploration Session 表示一次具有明确目标、上下文、约束和历史记录的设计探索活动。

每次探索都必须能够追溯：

- 从哪个设计方案开始。
- 基于什么上下文。
- 希望解决什么问题。
- 使用了哪些约束。
- 使用了哪个算法版本。
- 生成了哪些候选。
- 候选经过哪些修改。
- 最终选择了什么方向。

### 9.2 生命周期

```text
Created
   ↓
Configured
   ↓
Exploring
   ↓
Comparing
   ↓
Decision Pending
   ↓
Decided
   ↓
Archived
```

状态说明：

| 状态 | 含义 |
|---|---|
| Created | 会话已创建 |
| Configured | 目标和约束已配置 |
| Exploring | 正在探索和生成候选 |
| Comparing | 正在比较候选 |
| Decision Pending | 等待方向决策 |
| Decided | 已记录设计方向 |
| Archived | 会话已归档 |

允许从 Decided 状态创建新的探索分支，但不得直接覆盖原始会话记录。

### 9.3 会话输入

Exploration Session 至少记录：

- Project Reference。
- Design Context。
- Source Scheme。
- Current Style Profile。
- Exploration Objective。
- Exploration Constraints。
- Reference Profiles。
- Algorithm Version。
- Generation Configuration。
- Session Owner。
- Created At。

### 9.4 探索目标

探索目标应支持结构化表达。

例如：

- 提高整体视觉层级清晰度。
- 保持品牌色不变，探索更丰富的中性色体系。
- 降低整体色彩刺激程度。
- 在保持色调结构的情况下调整色相关系。
- 形成更适合深色主题的视觉方向。

自然语言目标可以辅助输入，但最终应转化为可检查的结构化目标或约束。

系统应明确区分：

- 用户原始描述。
- 解析后的目标。
- 系统推导的约束。
- 用户确认的约束。

未经确认的推导约束不得被当作用户明确要求。

## 10. Exploration Constraints

### 10.1 约束分类

约束分为硬约束与软约束。

**Hard Constraint**

必须满足的约束。

例如：

- 指定品牌色不得改变。
- 特定语义角色必须满足对比度要求。
- 某些颜色不得进入候选方案。
- 指定的主题适配条件必须满足。

**Soft Constraint**

希望尽可能满足的设计目标。

例如：

- 尽量保持原有风格。
- 尽量降低整体色度。
- 尽量保持中性色比例。
- 尽量减少颜色数量。
- 尽量接近目标风格画像。

### 10.2 可锁定对象

至少支持：

| 锁定对象 | 说明 |
|---|---|
| Color | 锁定指定颜色值 |
| Color Group | 锁定整个颜色组 |
| Brand Color | 锁定品牌色 |
| Neutral Palette | 锁定中性色体系 |
| Tonal Range | 锁定指定色调范围 |
| Relationship | 锁定特定关系 |
| Semantic Role | 锁定语义角色 |
| Context | 锁定设计上下文 |
| Token | 锁定指定设计令牌 |

锁定对象必须能够追溯到原始设计资产。

### 10.3 约束状态

约束状态至少包括：

- Active。
- Satisfied。
- Violated。
- Conflicting。
- Unsupported。
- Disabled。

Disabled 必须由明确的用户操作产生，并保留操作记录。

### 10.4 约束冲突处理

发生冲突时：

1. 保留全部约束定义。
2. 识别冲突约束集合。
3. 分析冲突原因。
4. 展示冲突影响范围。
5. 提供可行的调整建议。
6. 要求用户确认是否调整约束。

不得静默降低硬约束优先级。

### 10.5 约束与候选生成

候选生成服务必须接收完整约束集合及其版本。

候选结果必须携带约束验证结果。

如果无法满足全部硬约束，候选必须标记为不可直接采用，并说明具体违反项。

## 11. Candidate Generation and Management

### 11.1 候选方案定义

Candidate Scheme 是探索过程中产生的独立设计方案。

候选可以来源于：

- 用户手动创建。
- 基于规则的生成。
- 基于算法的生成。
- 从现有方案派生。
- 从参考方案导入后调整。

系统必须记录候选来源，不得把不同来源混为一谈。

### 11.2 候选方案内容

每个候选至少包含：

- Candidate ID。
- Candidate Name。
- Source Scheme。
- Generation Method。
- Generation Parameters。
- Algorithm Version。
- Color Set。
- Color Relationships。
- Tonal Structure。
- Style Profile。
- Constraint Results。
- Quality Evaluation。
- Explanation。
- Evidence。
- Created At。
- Revision。

### 11.3 候选状态

| 状态 | 含义 |
|---|---|
| Draft | 草稿 |
| Generated | 已生成 |
| Modified | 已人工修改 |
| Evaluated | 已完成评价 |
| Shortlisted | 已进入候选短名单 |
| Selected | 已选为设计方向 |
| Rejected | 已被明确放弃 |
| Archived | 已归档 |

候选状态不代表其质量高低。

### 11.4 候选生成操作

用户可以：

- 生成单个候选。
- 生成多个候选。
- 基于现有候选派生。
- 锁定部分属性后重新生成。
- 修改候选参数。
- 将两个候选作为新的探索起点。

候选数量应由用户设置或系统资源策略限制。

系统应在生成前展示：

- 生成目标。
- 使用约束。
- 生成策略。
- 预期候选数量。
- 已知限制。

### 11.5 候选解释

每个算法生成的候选必须提供解释信息：

- 生成依据。
- 主要变化。
- 保持不变的属性。
- 变化影响的关系。
- 色调结构变化。
- 风格画像变化。
- 约束满足情况。
- 潜在风险。

候选生成成功不等于候选质量合格。

## 12. Candidate Comparison

### 12.1 比较目标

Candidate Comparison 用于帮助用户理解候选之间的结构性差异，而不是只展示颜色块。

至少支持以下比较维度：

| 比较维度 | 主要内容 |
|---|---|
| Color Set | 颜色集合变化 |
| Color Relationships | 色彩关系变化 |
| Tonal Structure | 色调结构变化 |
| Style Profile | 风格画像差异 |
| Semantic Roles | 语义角色变化 |
| Constraints | 约束满足与违反 |
| Quality | 多维质量评价 |
| Context | 上下文适配差异 |

### 12.2 比较视图

至少提供：

**Side-by-Side View**

并排展示候选方案。

**Relationship Comparison**

对比候选之间的关系结构。

**Tonal Comparison**

对比色调跨度、分布与面积比例。

**Style Comparison**

对比风格画像及其关键差异。

**Quality Comparison**

展示多维质量评价和硬约束结果。

**Difference Summary**

汇总候选之间最重要的变化。

### 12.3 比较规则

- 候选必须使用相同或可解释的设计上下文。
- 使用不同上下文时必须标明不可直接比较的部分。
- 色彩数值比较必须明确颜色空间。
- 感知属性比较必须明确使用的度量体系。
- 缺失特征不得默认按零值处理。
- 不得用单一总分作为默认排序依据。
- 重要约束违反必须显著呈现。

### 12.4 多维质量表达

候选比较应使用质量向量，而不是默认生成一个排行榜。

质量维度可以复用 CUS-06-01：

- Color Integrity。
- Tonal Structure。
- Color Relationships。
- Visual Hierarchy。
- Semantic Expression。
- Brand Consistency。
- Accessibility。
- Contextual Fitness。

展示时应允许用户查看：

- 各维度评价结果。
- 评价依据。
- 约束失败项。
- 不确定项。
- 候选之间的权衡关系。

### 12.5 Pareto 视图

当多个候选在不同质量维度上具有优势时，可以提供 Pareto 比较视图。

Pareto 视图用于识别不存在明显全面劣势的候选。

不得把 Pareto 前沿解释为质量排名，也不得自动选择其中某个候选。

## 13. Design Direction Decision

### 13.1 决策目标

Design Direction Decision 表示用户从候选方案中选择一个方向，作为后续设计工作的基础。

选择方向不等于发布 Theme，也不等于提交正式设计资产。

### 13.2 决策内容

每个方向决策至少记录：

- Decision ID。
- Exploration Session ID。
- Selected Candidate ID。
- Decision Maker。
- Decision Time。
- Decision Rationale。
- Accepted Trade-offs。
- Rejected Alternatives。
- Known Limitations。
- Follow-up Actions。

### 13.3 决策理由

系统应鼓励用户记录选择理由。

理由可以是：

- 更符合品牌表达。
- 更符合目标风格。
- 具有更清晰的色调层级。
- 在可访问性方面表现更好。
- 更适合当前产品场景。

系统可以提供结构化理由建议，但不能替代用户决策。

### 13.4 进入工作副本

用户选择方向后，系统可以创建 Design Working Copy。

其行为必须遵守：

1. 原始设计资产保持不变。
2. 候选方案保留原始版本。
3. 工作副本具有独立版本标识。
4. 方向决策与工作副本建立关联。
5. 用户可以继续修改工作副本。
6. 工作副本后续进入 Theme 流程时遵循 CUS-05 系列规范。

### 13.5 Apply 与 Commit 边界

Apply 表示将候选应用到当前工作副本。

Commit 表示将工作副本作为正式设计资产版本提交。

两者必须是独立操作。

未经明确确认，不得将候选自动提交为正式 Theme 或覆盖已有资产。

## 14. Exploration History

### 14.1 历史记录目标

探索过程本身是设计知识的一部分。

系统必须保存：

- 探索目标变化。
- 约束变化。
- 候选生成记录。
- 候选修改记录。
- 候选比较记录。
- 方向决策记录。
- 算法和规则版本。
- 用户操作及其时间。

### 14.2 历史呈现

建议使用时间线展示：

```text
Exploration Started
       ↓
Objective Defined
       ↓
Constraints Configured
       ↓
Candidates Generated
       ↓
Candidate Modified
       ↓
Comparison Completed
       ↓
Direction Selected
       ↓
Working Copy Created
```

### 14.3 可追溯性

任何候选必须能够追溯到：

- 所属探索会话。
- 原始方案。
- 输入约束。
- 生成参数。
- 算法版本。
- 生成时间。

任何方向决策必须能够追溯到被选择的候选及其比较依据。

## 15. 可视化与交互要求

### 15.1 视觉编码

关系、状态和差异不能仅通过颜色表达。

至少应结合：

- 线型。
- 图标。
- 文本标签。
- 形状。
- 位置。
- 轮廓。
- 交互状态。

对于色觉差异用户，应提供不依赖颜色辨别的替代信息。

### 15.2 键盘交互

关系图和候选比较必须支持键盘操作。

至少包括：

- 节点导航。
- 关系边聚焦。
- 当前对象选择。
- 检查器打开和关闭。
- 候选切换。
- 比较视图切换。
- 约束启用和禁用。
- 对话框确认与取消。

键盘焦点必须具有清晰的视觉指示。

### 15.3 屏幕阅读器

关键图形对象必须提供语义描述。

关系图应提供可访问的结构化替代视图，例如：

- 节点列表。
- 关系列表。
- 关系说明。
- 当前选择状态。
- 诊断信息。

不得要求用户必须通过视觉关系图才能获取关系数据。

### 15.4 交互反馈

对于生成、比较和分析等耗时操作，应明确呈现：

- Pending。
- Running。
- Completed。
- Failed。
- Cancelled。

失败时应提供可理解的错误信息和恢复建议。

### 15.5 状态持久化

工作区应保存：

- 当前探索会话。
- 当前工作模式。
- 当前选中节点。
- 关系图筛选条件。
- 当前画像比较对象。
- 候选选择状态。
- 比较视图配置。
- 当前约束配置。

重新打开工作区时，应尽可能恢复上次工作状态。

## 16. 领域模型

### 16.1 RelationshipExplorerState

```ts
interface RelationshipExplorerState {
  viewMode: "global" | "local" | "focused";

  selectedNodeIds: string[];
  selectedRelationshipIds: string[];

  relationshipFilters: string[];

  focusedNodeId?: string;
  focusedRelationshipId?: string;

  inspectorTarget?: {
    type: "node" | "relationship";
    id: string;
  };
}
```

### 16.2 StyleProfileViewModel

```ts
interface StyleProfileViewModel {
  id: string;

  role:
    | "current"
    | "target"
    | "reference"
    | "candidate";

  name: string;

  contextId: string;

  features: StyleFeatureView[];

  descriptiveLabels: string[];

  evidenceReferences: string[];

  confidence?: number;

  version: string;
}
```

### 16.3 StyleFeatureView

```ts
interface StyleFeatureView {
  id: string;

  category: string;

  name: string;

  value?: number | string | number[];

  range?: {
    min?: number;
    max?: number;
  };

  unit?: string;

  definition: string;

  calculationMethod?: string;

  confidence?: number;

  status:
    | "available"
    | "unknown"
    | "inconclusive"
    | "not-applicable";

  evidenceReferences: string[];
}
```

### 16.4 ExplorationSession

```ts
interface ExplorationSession {
  id: string;

  projectId: string;

  sourceSchemeId: string;

  contextId: string;

  objective: ExplorationObjective;

  constraints: ExplorationConstraint[];

  referenceProfileIds: string[];

  candidateIds: string[];

  status:
    | "created"
    | "configured"
    | "exploring"
    | "comparing"
    | "decision-pending"
    | "decided"
    | "archived";

  algorithmVersion?: string;

  generationConfiguration?: Record<string, unknown>;

  createdAt: string;

  updatedAt: string;

  revision: number;
}
```

### 16.5 ExplorationObjective

```ts
interface ExplorationObjective {
  id: string;

  originalDescription: string;

  normalizedDescription?: string;

  targetFeatureIds: string[];

  targetProfileId?: string;

  confirmedByUser: boolean;
}
```

### 16.6 ExplorationConstraint

```ts
interface ExplorationConstraint {
  id: string;

  type: string;

  targetId: string;

  mode: "hard" | "soft";

  operator?: string;

  value?: unknown;

  status:
    | "active"
    | "satisfied"
    | "violated"
    | "conflicting"
    | "unsupported"
    | "disabled";

  source:
    | "user"
    | "system"
    | "imported";

  confirmedByUser: boolean;

  description?: string;
}
```

### 16.7 CandidateScheme

```ts
interface CandidateScheme {
  id: string;

  sessionId: string;

  name: string;

  sourceType:
    | "manual"
    | "rule-generated"
    | "algorithm-generated"
    | "derived"
    | "imported";

  sourceCandidateId?: string;

  sourceSchemeId: string;

  generationMethod?: string;

  algorithmVersion?: string;

  generationParameters?: Record<string, unknown>;

  colorSetReference: string;

  relationshipReference: string;

  tonalStructureReference: string;

  styleProfileId?: string;

  constraintResultReference?: string;

  qualityEvaluationReference?: string;

  explanationReference?: string;

  status:
    | "draft"
    | "generated"
    | "modified"
    | "evaluated"
    | "shortlisted"
    | "selected"
    | "rejected"
    | "archived";

  revision: number;

  createdAt: string;
}
```

### 16.8 CandidateComparison

```ts
interface CandidateComparison {
  id: string;

  sessionId: string;

  candidateIds: string[];

  contextId: string;

  comparisonDimensions: string[];

  featureDifferences: FeatureDifference[];

  relationshipDifferences: string[];

  tonalDifferences: string[];

  constraintDifferences: string[];

  qualityDifferences: string[];

  summaryReference?: string;

  createdAt: string;
}
```

### 16.9 FeatureDifference

```ts
interface FeatureDifference {
  featureId: string;

  candidateValues: Record<string, unknown>;

  differenceType:
    | "directional"
    | "magnitude"
    | "structural"
    | "contextual"
    | "semantic"
    | "uncertain";

  significance?: string;

  explanation?: string;

  evidenceReferences: string[];
}
```

### 16.10 DirectionDecision

```ts
interface DirectionDecision {
  id: string;

  sessionId: string;

  selectedCandidateId: string;

  decisionMaker: string;

  rationale: string;

  acceptedTradeoffs: string[];

  rejectedAlternatives: string[];

  knownLimitations: string[];

  workingCopyId?: string;

  createdAt: string;
}
```

### 16.11 ExplorationHistoryEntry

```ts
interface ExplorationHistoryEntry {
  id: string;

  sessionId: string;

  eventType: string;

  actor: string;

  targetId?: string;

  previousValue?: unknown;

  newValue?: unknown;

  algorithmVersion?: string;

  description: string;

  createdAt: string;
}
```

## 17. 应用服务与 API

### 17.1 RelationshipExplorerService

负责关系图数据和交互查询。

```ts
interface RelationshipExplorerService {
  loadGraph(
    contextId: string,
    schemeId: string
  ): Promise<RelationshipGraphView>;

  inspectNode(
    nodeId: string
  ): Promise<RelationshipNodeDetail>;

  inspectRelationship(
    relationshipId: string
  ): Promise<RelationshipDetail>;

  queryLocalGraph(
    nodeId: string,
    depth: number
  ): Promise<RelationshipGraphView>;

  filterRelationships(
    filters: RelationshipFilter[]
  ): Promise<RelationshipGraphView>;
}
```

### 17.2 StyleProfileService

负责风格画像查询和比较。

```ts
interface StyleProfileService {
  getProfile(
    profileId: string
  ): Promise<StyleProfileViewModel>;

  analyzeProfile(
    schemeId: string,
    contextId: string
  ): Promise<StyleProfileViewModel>;

  compareProfiles(
    profileIds: string[]
  ): Promise<StyleProfileComparison>;
}
```

### 17.3 ExplorationApplicationService

负责探索会话生命周期。

```ts
interface ExplorationApplicationService {
  createSession(
    request: CreateExplorationRequest
  ): Promise<ExplorationSession>;

  configureSession(
    sessionId: string,
    request: ConfigureExplorationRequest
  ): Promise<ExplorationSession>;

  getSession(
    sessionId: string
  ): Promise<ExplorationSession>;

  archiveSession(
    sessionId: string
  ): Promise<void>;

  getHistory(
    sessionId: string
  ): Promise<ExplorationHistoryEntry[]>;
}
```

### 17.4 CandidateGenerationService

负责候选生成和派生。

```ts
interface CandidateGenerationService {
  generate(
    request: CandidateGenerationRequest
  ): Promise<CandidateGenerationResult>;

  derive(
    candidateId: string,
    request: CandidateDerivationRequest
  ): Promise<CandidateScheme>;

  cancel(
    generationId: string
  ): Promise<void>;
}
```

### 17.5 CandidateComparisonService

负责候选比较。

```ts
interface CandidateComparisonService {
  compare(
    request: CandidateComparisonRequest
  ): Promise<CandidateComparison>;

  getComparison(
    comparisonId: string
  ): Promise<CandidateComparison>;
}
```

### 17.6 DirectionDecisionService

负责设计方向决策。

```ts
interface DirectionDecisionService {
  selectDirection(
    request: DirectionSelectionRequest
  ): Promise<DirectionDecision>;

  createWorkingCopy(
    decisionId: string
  ): Promise<DesignWorkingCopy>;

  getDecision(
    decisionId: string
  ): Promise<DirectionDecision>;
}
```

### 17.7 服务边界

应用服务负责：

- 工作流编排。
- 输入验证。
- 权限检查。
- 状态管理。
- 领域服务调用。
- 结果持久化。
- 历史记录。

领域算法必须由 CUS Core 对应服务提供。

Designer Studio 不得在 UI 组件中直接实现色彩关系推导、风格画像计算或候选优化算法。

## 18. 错误处理与异常状态

系统至少处理以下情况：

| 错误类型 | 处理方式 |
|---|---|
| Invalid Context | 提示上下文缺失或无效 |
| Unsupported Feature | 标记不支持的画像特征 |
| Constraint Conflict | 展示冲突约束 |
| Generation Failed | 保留会话并允许重试 |
| Generation Cancelled | 记录取消事件 |
| Comparison Incompatible | 标记不可直接比较的维度 |
| Evidence Missing | 显示证据缺失 |
| Stale Candidate | 提示候选基于旧版本 |
| Decision Conflict | 要求重新确认决策 |
| Persistence Failed | 不得显示为已保存 |

异常处理不得破坏已有候选和探索历史。

## 19. 安全与数据完整性

### 19.1 版本一致性

候选方案必须关联源方案版本。

当源方案发生变化时：

- 不得自动修改已生成候选。
- 不得静默更新比较结果。
- 应提示候选基于旧版本。
- 用户可以选择重新分析或创建新的探索分支。

### 19.2 不可变记录

以下信息必须保留历史版本：

- 候选生成输入。
- 算法版本。
- 约束配置。
- 候选初始结果。
- 方向决策。
- 决策理由。

### 19.3 操作确认

以下操作需要明确确认：

- 放弃已选候选。
- 禁用硬约束。
- 覆盖工作副本。
- 将候选应用到工作副本。
- 将工作副本提交为正式资产。

## 20. 测试规范

### 20.1 单元测试

覆盖：

- 关系图视图模型映射。
- 节点和边选择状态。
- 画像特征映射。
- 画像比较结果映射。
- 约束状态转换。
- 候选状态转换。
- 方向决策校验。
- 历史记录完整性。

### 20.2 集成测试

覆盖：

- Relationship Explorer 与 CUS Core 集成。
- Style Profile 查询和比较。
- Exploration Session 生命周期。
- 候选生成与约束验证。
- 候选比较与质量评价。
- 方向决策与工作副本创建。

### 20.3 交互测试

覆盖：

- 节点选择和关系聚焦。
- 全局与局部视图切换。
- 关系筛选。
- 风格画像切换。
- 多候选比较。
- 约束编辑和冲突提示。
- 设计方向选择。
- 工作区状态恢复。

### 20.4 可访问性测试

覆盖：

- 键盘完整操作。
- 焦点顺序。
- 屏幕阅读器结构。
- 关系图替代视图。
- 非颜色信息编码。
- 文本对比度。
- 动态状态通知。

### 20.5 回归测试

应建立固定测试数据集，覆盖：

- 高度相似的颜色关系。
- 高对比色彩关系。
- 中性色主导方案。
- 品牌色约束方案。
- 复杂色调结构。
- 多主题设计。
- 存在硬约束冲突的探索任务。
- 不同上下文之间的画像比较。

## 21. 实施计划

### Phase 1：关系探索基础

目标：

- 建立 Relationship Explorer。
- 支持全局和局部关系图。
- 支持节点和关系检查器。
- 接入现有关系分析能力。

交付：

- RelationshipExplorerState。
- RelationshipExplorerService。
- Relationship Graph。
- Node Inspector。
- Relationship Inspector。

验收：

用户能够理解当前方案中的主要颜色关系，并定位到具体关系及其依据。

### Phase 2：风格画像与比较

目标：

- 接入 Style Profile。
- 支持当前、目标和参考画像。
- 支持画像特征比较。
- 展示差异和证据。

交付：

- StyleProfileViewModel。
- StyleProfileService。
- Style Profile Explorer。
- Style Comparison。

验收：

用户能够识别当前方案的主要风格特征，并比较其与目标或参考画像的差异。

### Phase 3：探索会话与约束

目标：

- 建立探索会话。
- 支持目标配置。
- 支持硬约束和软约束。
- 支持约束冲突展示。

交付：

- ExplorationSession。
- ExplorationConstraint。
- ExplorationApplicationService。
- Exploration Controls。

验收：

用户能够创建可追踪的探索任务，并明确控制探索范围。

### Phase 4：候选生成与比较

目标：

- 接入候选生成能力。
- 支持多来源候选。
- 支持候选多维比较。
- 展示质量与约束结果。

交付：

- CandidateScheme。
- CandidateGenerationService。
- CandidateComparisonService。
- Candidate Workspace。

验收：

用户能够生成多个候选，理解候选之间的结构差异和质量权衡。

### Phase 5：设计方向决策

目标：

- 支持候选短名单。
- 支持方向选择。
- 支持决策理由记录。
- 支持创建工作副本。
- 完成探索历史追踪。

交付：

- DirectionDecision。
- DirectionDecisionService。
- Exploration History。
- Design Working Copy Integration。

验收：

用户能够从一次完整探索中选择设计方向，并将其安全地传递到后续 Theme 工作流。

## 22. 验收标准

本规范对应功能必须满足以下要求：

| 编号 | 验收项目 | 验收要求 |
|---|---|---|
| AC-01 | 关系图 | 能够展示当前方案的色彩关系结构 |
| AC-02 | 关系检查 | 能够查看节点、关系和上下文信息 |
| AC-03 | 关系筛选 | 支持关系类型筛选与局部聚焦 |
| AC-04 | 风格画像 | 能够展示多维风格特征 |
| AC-05 | 画像解释 | 关键特征具有定义、来源和证据 |
| AC-06 | 画像比较 | 支持当前、目标、参考和候选画像比较 |
| AC-07 | 探索会话 | 探索过程具有独立会话和生命周期 |
| AC-08 | 约束管理 | 支持硬约束、软约束和锁定对象 |
| AC-09 | 冲突呈现 | 约束冲突不能被静默忽略 |
| AC-10 | 候选管理 | 支持不同来源的候选方案 |
| AC-11 | 候选解释 | 候选能够追溯生成依据和变化影响 |
| AC-12 | 候选比较 | 支持色彩、关系、色调、风格和质量比较 |
| AC-13 | 质量表达 | 不以单一评分替代多维质量信息 |
| AC-14 | 方向决策 | 用户能够选择候选并记录决策理由 |
| AC-15 | 工作副本 | 候选应用与正式资产提交严格分离 |
| AC-16 | 历史追踪 | 探索输入、过程、候选和决策可追溯 |
| AC-17 | 无障碍 | 关键操作不依赖颜色辨识或鼠标操作 |
| AC-18 | 状态恢复 | 工作区能够恢复有效的探索状态 |

## 23. 架构决策建议

以下 ADR 为本规范建议建立的架构决策记录，状态均为 Proposed，需在正式架构评审后确认。

### CUS-ADR-217：关系探索与色彩编辑分离

决策建议：Relationship Explorer 作为独立分析与探索工作区，不直接承担正式色彩资产编辑职责。

理由：

- 保持分析和修改边界清晰。
- 避免用户在探索过程中意外修改正式资产。
- 允许复用关系分析能力。

### CUS-ADR-218：关系图采用领域关系模型

决策建议：关系图数据由 CUS Core 提供，Studio 只负责映射和交互。

理由：

- 避免 UI 层重新定义关系语义。
- 保持关系计算一致性。
- 支持其他产品界面复用。

### CUS-ADR-219：风格画像采用多维特征模型

决策建议：风格画像由多个独立特征组成，不以固定风格分类作为核心模型。

理由：

- 保持风格描述的开放性。
- 避免标签固化。
- 支持不同设计领域扩展。

### CUS-ADR-220：画像比较采用特征级差异

决策建议：优先展示特征级、结构级和上下文级差异，不以单一相似度百分比作为主要结论。

理由：

- 避免平均值掩盖关键差异。
- 提高解释能力。
- 支持专业设计判断。

### CUS-ADR-221：探索会话独立于设计资产

决策建议：Exploration Session 作为独立领域对象管理。

理由：

- 保留完整探索过程。
- 支持分支和多次尝试。
- 防止探索操作污染正式设计资产。

### CUS-ADR-222：硬约束与软约束分离

决策建议：所有探索约束必须明确标记约束强度。

理由：

- 保证生成行为可预测。
- 让冲突具有可解释性。
- 避免系统静默放弃重要要求。

### CUS-ADR-223：候选方案必须携带生成依据

决策建议：算法生成的候选必须携带生成参数、算法版本、约束结果和解释信息。

理由：

- 支持可追溯性。
- 支持重复分析。
- 提高设计决策可信度。

### CUS-ADR-224：候选比较采用多维质量向量

决策建议：候选比较默认展示多维评价，不提供未经用户授权的自动总排名。

理由：

- 不同质量维度可能存在权衡。
- 单一分数可能误导决策。
- 保留用户对设计目标的判断权。

### CUS-ADR-225：设计方向选择与资产提交分离

决策建议：方向选择只创建决策记录，后续通过工作副本和独立提交流程进入正式资产。

理由：

- 避免探索行为直接影响生产资产。
- 保持版本管理完整性。
- 支持设计评审和回退。

### CUS-ADR-226：探索历史采用追加式记录

决策建议：重要探索事件采用可追溯的历史记录，不允许通过覆盖当前状态删除关键决策依据。

理由：

- 保持探索过程完整。
- 支持设计复盘。
- 提高决策透明度。

---

## 24. 规范冻结声明

本规范提出以下产品与架构约束：

1. 色彩关系探索必须基于 CUS 统一关系模型。
2. 风格画像必须采用多维特征表达，不得退化为固定标签集合。
3. 风格比较必须保留特征级差异和上下文信息。
4. 探索会话必须独立于正式设计资产。
5. 探索约束必须区分硬约束和软约束。
6. 约束冲突必须显式呈现。
7. 候选方案必须保留来源、生成参数和解释依据。
8. 候选比较不得依赖单一总分决定设计方向。
9. 方向选择必须由用户确认。
10. Apply 与 Commit 必须保持独立。

以上内容构成本规范 Proposed v1.0.0 的设计基线。

**当前状态：Proposed，尚待正式评审与冻结。**

