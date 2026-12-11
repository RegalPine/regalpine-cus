# CUS-07-01 Designer Studio 总体架构规范

- **规范编号**：CUS-07-01
- **规范名称**：Designer Studio 总体架构规范
- **所属系列**：CUS-07 Designer Studio
- **版本**：v1.0.0
- **状态**：Proposed
- **规范级别**：正式产品与系统架构规范
- **适用范围**：CUS Designer Studio 产品、交互工作流、应用架构、领域模块及其与 CUS 核心引擎的集成

---

## 1. 产品定位

### 1.1 产品定义

CUS Designer Studio 是建立在 Color Understanding System 核心能力之上的专业色彩设计工作环境。

它不是简单的调色板编辑器、Theme 编辑器或颜色选择器，而是将色彩认知、色调分析、色彩关系、风格探索、设计约束、质量评价和主题管理整合为统一的设计工作空间。

其核心目标是帮助设计师完成：

1. 理解当前设计中的色彩与色调结构。
2. 发现色彩系统中的结构性问题。
3. 分析颜色之间的关系及其语义。
4. 探索不同设计风格和视觉方向。
5. 建立和维护语义化色彩体系。
6. 生成可解释、可验证的主题方案。
7. 对设计变化进行质量评价与回归验证。
8. 将分析结果转化为可交付的设计资产。

### 1.2 核心理念

冻结以下产品理念：

**分析比调整重要，理解先于生成。**

Designer Studio 的交互不能以不断调整颜色数值作为唯一核心体验。

应当先帮助用户回答：

- 当前色彩体系是什么样的？
- 色调层次是否合理？
- 色彩关系是否协调？
- 视觉层级是否清晰？
- 哪些颜色承担什么语义角色？
- 当前设计与目标风格之间存在什么差距？
- 某项调整会影响哪些组件和主题？
- 调整后是否满足设计约束？

只有建立足够的理解和分析结果之后，才进入方案探索、生成和优化。

### 1.3 产品定位边界

Designer Studio 应当具备独立的工作空间和交互能力，但不应重复实现 CUS 核心引擎中的算法。

| 能力 | 所属层 |
|---|---|
| 色彩空间转换 | CUS Core |
| 感知色彩分析 | CUS Core |
| 色调结构分析 | CUS Core |
| 色彩关系推导 | CUS Core |
| 设计风格分析 | CUS Core |
| 质量评价 | CUS Core |
| 一致性验证 | CUS Core |
| 可访问性验证 | CUS Core |
| 视觉回归 | CUS Core |
| 设计工作区 | Designer Studio |
| 分析结果呈现 | Designer Studio |
| 用户交互与操作流程 | Designer Studio |
| 方案探索与对比 | Designer Studio |
| 工作项目管理 | Designer Studio |
| 设计资产管理 | Designer Studio |
| 报告与交付 | Designer Studio |

---

## 2. 用户与使用场景

### 2.1 目标用户

| 用户角色 | 主要需求 |
|---|---|
| UI/UX Designer | 分析和调整界面色彩体系 |
| Visual Designer | 探索色彩关系与视觉风格 |
| Design System Designer | 建立和治理语义色彩令牌 |
| Brand Designer | 管理品牌色及其扩展关系 |
| Frontend Engineer | 理解并验证主题实现 |
| Design Lead | 评价设计方案并审核质量 |
| Design System Maintainer | 管理版本、主题和设计规范 |

### 2.2 核心使用场景

#### 场景 A：现有设计分析

用户导入现有色彩集合、Theme 或界面截图，系统分析：

- 颜色分布；
- 感知明度；
- 色调层次；
- 色彩关系；
- 语义角色；
- 风格特征；
- 潜在设计问题。

#### 场景 B：设计质量诊断

用户选择一个设计对象，系统识别：

- 明度层级混乱；
- 中性色比例不合理；
- 品牌色与功能色冲突；
- 颜色区分不足；
- 语义令牌映射错误；
- 主题模式之间关系不稳定。

#### 场景 C：设计方向探索

用户设置目标风格和设计约束，系统提供多个候选方案。

用户能够查看：

- 色彩方案；
- 色调结构；
- 色彩关系；
- 风格画像；
- 质量评价；
- 约束满足情况。

#### 场景 D：Theme 构建

用户将已分析和确认的色彩体系映射到语义令牌，构建 Light、Dark 和其他主题模式。

#### 场景 E：主题质量验证

用户验证主题在组件、页面和不同视口中的表现，查看：

- 视觉差异；
- 质量变化；
- 可访问性问题；
- 主题稳定性；
- 回归风险。

---

## 3. 核心工作流

### 3.1 工作流总览

Designer Studio 采用以设计问题为中心的工作流，而不是以功能菜单为中心的工作流。

```mermaid
flowchart TD
    A[创建或导入设计项目] --> B[选择分析对象]
    B --> C[建立设计上下文]
    C --> D[色彩与色调分析]
    D --> E[色彩关系与风格分析]
    E --> F[质量评价与问题诊断]
    F --> G{是否需要调整}
    G -->|需要| H[探索设计方案]
    H --> I[候选方案比较]
    I --> J[确认设计方向]
    G -->|不需要| J
    J --> K[构建 Theme 与 Tokens]
    K --> L[质量与可访问性验证]
    L --> M[视觉回归与主题稳定性]
    M --> N[版本化与交付]
```

### 3.2 工作流阶段

| 阶段 | 名称 | 主要产物 |
|---|---|---|
| W1 | Project Setup | Design Project |
| W2 | Context Definition | Design Context |
| W3 | Color Analysis | Color Analysis Result |
| W4 | Tonal Analysis | Tonal Structure |
| W5 | Relationship Analysis | Relationship Graph |
| W6 | Style Exploration | Style Profile |
| W7 | Quality Diagnosis | Findings |
| W8 | Candidate Exploration | Candidate Schemes |
| W9 | Theme Construction | Theme Definition |
| W10 | Quality Validation | Validation Report |
| W11 | Regression Testing | Regression Report |
| W12 | Release & Delivery | Design Artifact Package |

### 3.3 非线性工作流

工作流不是强制的单向流水线。

用户可以：

- 从 Theme 直接进入质量诊断；
- 从截图直接进入色调分析；
- 从现有 Token 进入语义关系检查；
- 从回归报告返回方案探索；
- 从候选方案重新执行质量评价；
- 从品牌色直接开始关系分析。

系统应支持工作流节点之间的回溯和重新执行。

但每次分析和生成都必须保留输入版本及上下文，避免结果失去可追溯性。

---

## 4. 产品信息架构

### 4.1 顶层信息架构

Designer Studio 建议划分为以下一级工作区域：

```text
Designer Studio
├── Home
│   ├── Recent Projects
│   ├── Recent Analyses
│   └── Quick Actions
│
├── Projects
│   ├── Project Overview
│   ├── Project Assets
│   ├── Project History
│   └── Project Settings
│
├── Analyze
│   ├── Color Analysis
│   ├── Tonal Analysis
│   ├── Relationship Analysis
│   ├── Style Analysis
│   └── Quality Diagnosis
│
├── Explore
│   ├── Color Exploration
│   ├── Tonal Exploration
│   ├── Relationship Exploration
│   ├── Style Exploration
│   └── Candidate Comparison
│
├── Themes
│   ├── Theme Library
│   ├── Theme Editor
│   ├── Token Mapping
│   ├── Theme Modes
│   └── Theme Preview
│
├── Validate
│   ├── Quality Evaluation
│   ├── Consistency Validation
│   ├── Accessibility Validation
│   └── Visual Regression
│
├── Reports
│   ├── Analysis Reports
│   ├── Quality Reports
│   ├── Comparison Reports
│   └── Validation Reports
│
└── Settings
    ├── Preferences
    ├── Color Configuration
    ├── Analysis Profiles
    ├── Export Configuration
    └── System Configuration
```

### 4.2 信息架构原则

1. 分析与编辑应当保持清晰边界。
2. 方案探索应当能够关联原始分析结果。
3. Theme 管理应当独立于单次分析任务。
4. 验证结果应当关联具体版本。
5. 报告应当能够追溯到产生它的输入和算法版本。
6. 系统设置不得与设计项目配置混为一体。

---

## 5. 核心领域模型

### 5.1 Design Project

Design Project 是 Designer Studio 的顶层工作容器。

它用于管理：

- 设计上下文；
- 输入资产；
- 分析结果；
- 候选方案；
- Theme；
- Token；
- 验证结果；
- 版本历史。

项目是资产和工作过程的组织单位，不是所有领域对象的共同父类。

### 5.2 Design Context

Design Context 描述设计任务的实际环境和目标。

包括：

- Design Domain；
- Product Type；
- Target Platform；
- Audience Context；
- Brand Context；
- Visual Intent；
- Accessibility Requirements；
- Technical Constraints；
- Theme Requirements。

上下文应允许逐步补充，不要求用户在项目创建时填写全部信息。

### 5.3 Analysis Session

Analysis Session 表示一次具有明确输入、参数和版本的分析过程。

其属性包括：

- 分析对象；
- 输入资产版本；
- 分析配置；
- 颜色空间设置；
- 分析算法版本；
- 分析上下文；
- 执行时间；
- 分析结果；
- 可信度和证据。

相同输入与相同配置可以产生可比较的分析结果。

### 5.4 Exploration Session

Exploration Session 表示用户围绕某个设计目标进行方案探索的过程。

包含：

- 源分析结果；
- 目标风格；
- 设计约束；
- 生成参数；
- 候选方案；
- 候选之间的关系；
- 用户选择；
- 方案修改历史。

探索过程不应覆盖原始分析结果。

### 5.5 Design Candidate

Design Candidate 是一次具体的候选设计方案。

包含：

- 候选标识；
- 来源分析；
- 色彩集合；
- 色调结构；
- 色彩关系；
- 风格画像；
- 质量评价；
- 约束验证；
- 创建方式；
- 用户操作记录。

候选方案可以由用户手动创建，也可以由 CUS 引擎生成。

### 5.6 Design Artifact

Design Artifact 是可以独立管理、复用和交付的设计资产。

例如：

- Color Palette；
- Tonal Structure；
- Relationship Graph；
- Style Profile；
- Theme；
- Token Set；
- Validation Report；
- Visual Snapshot。

Artifact 必须具有明确的类型和版本，不能使用一个无类型的通用 JSON 对象代替领域模型。

---

## 6. 核心交互架构

### 6.1 工作空间布局

建议采用以下工作空间结构：

```text
┌────────────────────────────────────────────────────┐
│ Application Header                                  │
├──────────────┬──────────────────────┬──────────────┤
│              │                      │              │
│ Navigation   │ Main Workspace       │ Inspector    │
│              │                      │              │
│ Projects     │ Analysis View        │ Properties   │
│ Analysis     │ Exploration View     │ Constraints  │
│ Explore      │ Theme Preview        │ Diagnostics  │
│ Themes       │ Comparison View      │ Evidence     │
│ Validate     │                      │              │
│              │                      │              │
├──────────────┴──────────────────────┴──────────────┤
│ Context / Status / Activity                         │
└────────────────────────────────────────────────────┘
```

布局仅作为结构原则，不要求所有页面固定使用三栏布局。

### 6.2 工作区职责

| 区域 | 职责 |
|---|---|
| Application Header | 项目、全局操作和工作状态 |
| Navigation | 工作区域和项目资源导航 |
| Main Workspace | 核心分析、探索与预览 |
| Inspector | 当前对象属性和约束 |
| Diagnostics | 问题、评价和验证信息 |
| Evidence | 分析依据和证据 |
| Status Area | 保存、运行和同步状态 |

### 6.3 Inspector 模型

Inspector 必须是上下文感知的。

选择不同对象时，显示不同属性：

- Color：颜色空间、色相、色度、明度；
- Palette：颜色分组、色彩关系、比例；
- Tonal Structure：层次、跨度、分布；
- Theme：模式、令牌映射；
- Token：语义角色、引用关系；
- Candidate：质量评价和约束结果。

Inspector 不能成为所有业务功能的堆积区域。

### 6.4 证据优先的交互

系统在呈现诊断结论时，应支持从结论定位到依据。

例如：

```text
Finding
  ├── Problem
  ├── Affected Object
  ├── Affected Region
  ├── Metric
  ├── Evidence
  ├── Confidence
  └── Suggested Action
```

建议操作不能替代原始分析证据。

---

## 7. 分析与探索的交互边界

### 7.1 Analysis Mode

Analysis Mode 用于理解当前设计。

允许：

- 查看分析数据；
- 切换分析视图；
- 查看关系图；
- 检查色调结构；
- 查看质量诊断；
- 比较历史分析。

默认不直接修改原始输入。

### 7.2 Exploration Mode

Exploration Mode 用于探索可能的设计变化。

允许：

- 调整设计参数；
- 修改候选颜色；
- 调整色调比例；
- 调整颜色关系；
- 设置设计约束；
- 生成候选方案；
- 比较候选方案。

所有修改必须作用于候选方案或工作副本，不得隐式覆盖原始设计资产。

### 7.3 Apply 与 Commit

必须区分：

- Apply：将候选变化应用到当前工作副本。
- Commit：将经过确认的结果保存为新的正式资产版本。

不得将拖动颜色滑块等交互直接解释为正式资产变更。

---

## 8. CUS Core 集成架构

### 8.1 分层结构

```mermaid
flowchart TB
    A[Designer Studio UI] --> B[Application Layer]
    B --> C[Workflow Orchestration]
    C --> D[Designer Domain Services]
    D --> E[CUS Core Facade]
    E --> F[Color Science]
    E --> G[Tonal Structure]
    E --> H[Color Relationships]
    E --> I[Intelligence Engine]
    E --> J[Theme System]
    E --> K[Quality Validation]
    D --> L[Project and Artifact Repository]
    C --> M[Task and Execution Management]
```

### 8.2 集成原则

Designer Studio 通过稳定的 CUS Core Facade 使用核心能力。

不得：

- 直接依赖核心模块内部实现；
- 在 UI 中重复实现色彩算法；
- 将算法中间状态作为永久业务资产；
- 将核心算法结果直接绑定到某个页面组件；
- 让 UI 组件承担领域规则判断。

### 8.3 分析任务执行

耗时分析应通过任务执行机制管理。

任务状态建议：

- Pending；
- Queued；
- Running；
- Completed；
- Failed；
- Cancelled。

任务结果应具备：

- Task ID；
- Input Snapshot；
- Configuration Snapshot；
- Algorithm Version；
- Execution Status；
- Result Reference；
- Error Details。

对于可重复执行的分析任务，应支持结果缓存，但缓存键必须包含影响结果的输入和配置版本。

---

## 9. 状态管理与数据流

### 9.1 状态分层

建议将应用状态分为：

| 状态类型 | 内容 | 生命周期 |
|---|---|---|
| Application State | 全局配置、用户偏好 | 应用级 |
| Project State | 当前项目及项目配置 | 项目级 |
| Workspace State | 当前视图、选中对象 | 会话级 |
| Analysis State | 分析任务和结果引用 | 任务级 |
| Exploration State | 候选修改和探索历史 | 会话及项目级 |
| Artifact State | 已保存设计资产 | 持久化 |
| Validation State | 验证任务和报告 | 任务及项目级 |

### 9.2 数据流原则

- 输入数据必须保留来源。
- 分析结果必须关联输入版本。
- 候选方案必须关联来源分析。
- 验证结果必须关联被验证的资产版本。
- 预览结果不得替代正式资产。
- 页面状态不得成为领域数据的唯一存储位置。

### 9.3 自动保存

允许工作区自动保存，但必须区分：

- UI Session State；
- Working Copy；
- Committed Artifact。

自动保存工作副本不等于自动发布正式资产。

---

## 10. 可扩展性与插件边界

### 10.1 扩展能力

Designer Studio 应支持以下扩展方向：

- 自定义分析视图；
- 自定义质量评价 Profile；
- 自定义设计约束；
- 自定义主题导入器；
- 自定义资产导出器；
- 自定义可视化面板；
- 自定义报告模板。

### 10.2 扩展契约

扩展必须遵守：

1. 明确声明能力标识。
2. 声明支持的数据模型版本。
3. 声明输入和输出契约。
4. 不得绕过核心约束验证。
5. 不得直接修改正式基线。
6. 扩展错误不得破坏项目资产。
7. 扩展执行必须可追踪。

### 10.3 扩展与核心的关系

核心领域模型、颜色空间、色调结构和验证规则属于 CUS 的稳定能力。

插件只扩展能力，不得重新定义核心概念的含义。

---

## 11. 数据持久化与项目管理

### 11.1 持久化对象

至少支持：

- Project；
- DesignContext；
- Asset；
- AnalysisSession；
- ExplorationSession；
- DesignCandidate；
- Theme；
- TokenSet；
- ValidationReport；
- VisualSnapshot；
- ArtifactVersion。

### 11.2 版本管理

应支持：

- 项目版本；
- 设计资产版本；
- Theme 版本；
- TokenSet 版本；
- 分析配置版本；
- 验证策略版本。

分析结果和报告应保存对输入版本的引用，避免后续资产变化导致历史报告无法解释。

### 11.3 存储边界

业务对象、分析结果、图像资源和临时计算数据应采用不同的存储策略。

不要求所有内容都存入同一个数据库表或同一种文件格式。

---

## 12. 非功能性要求

### 12.1 可解释性

关键分析结果必须支持：

- 指标定义；
- 计算依据；
- 输入来源；
- 算法版本；
- 置信度；
- 适用范围；
- 结果限制。

### 12.2 响应性

交互操作应尽可能即时反馈。

耗时任务不得阻塞主界面。

建议将任务分为：

- 即时交互计算；
- 短时分析任务；
- 后台分析任务；
- 大型批量任务。

具体性能目标由 CUS-08-03 基准测试规范确定，不在本规范中提前设定未经测量的硬性数值。

### 12.3 可恢复性

应用应支持：

- 项目恢复；
- 工作副本恢复；
- 分析任务状态恢复；
- 失败任务重试；
- 版本回退；
- 历史报告查询。

### 12.4 可访问性

Designer Studio 自身也必须满足界面可访问性要求。

不能因为它是一款专业色彩工具，就忽略：

- 键盘操作；
- 焦点管理；
- 文本可读性；
- 图表替代信息；
- 色彩之外的状态表达；
- 高对比度模式。

---

## 13. 推荐技术架构约束

本规范不冻结具体前端框架，但提出以下工程约束：

1. UI 层与领域逻辑分离。
2. 核心分析能力通过稳定接口调用。
3. 复杂工作流采用独立应用服务编排。
4. 可视化组件只负责呈现和交互，不承担分析算法。
5. 项目资产必须具有明确的类型和版本。
6. 长时间运行的任务必须支持状态管理。
7. 设计候选与正式资产必须分离。
8. 所有重要操作必须保留可追溯信息。

如果采用 React 作为 UI 技术，应优先建立可复用的领域视图组件，而不是让页面直接依赖具体算法实现。

Radix UI 等基础组件体系可以用于构建交互基础，但色彩分析图表、关系图、色调结构视图和主题比较视图应作为 Designer Studio 的专用可视化能力设计。

---

## 14. 实施阶段

### Phase 1：Studio 基础框架

实现：

- Application Shell；
- Project Management；
- Design Context；
- Asset Management；
- Workspace Layout；
- 基础导航；
- 项目持久化。

验收：能够创建、打开和管理设计项目。

### Phase 2：分析工作区

实现：

- Color Analysis View；
- Tonal Analysis View；
- Relationship Analysis View；
- Style Analysis View；
- Quality Diagnosis View；
- Evidence Inspector。

验收：用户能够围绕现有设计完成系统性分析。

### Phase 3：探索工作区

实现：

- Exploration Session；
- Candidate Management；
- 候选比较；
- 设计约束；
- 方案应用；
- 工作副本管理。

验收：用户能够在不破坏原始资产的前提下探索方案。

### Phase 4：Theme 工作区

实现：

- Theme Library；
- Theme Editor；
- Token Mapping；
- 多模式管理；
- Theme Preview。

验收：用户能够构建和管理语义化 Theme。

### Phase 5：验证与交付

实现：

- Quality Evaluation；
- Consistency Validation；
- Accessibility Validation；
- Visual Regression；
- Reports；
- Artifact Export；
- 版本治理。

验收：形成从分析到交付的完整工作闭环。

---

## 15. 验收标准

- [ ] Designer Studio 与 CUS Core 职责边界清晰。
- [ ] 支持独立设计项目管理。
- [ ] 支持 Design Context。
- [ ] 支持 Analysis Session。
- [ ] 支持 Exploration Session。
- [ ] 支持 Design Candidate。
- [ ] 支持 Design Artifact。
- [ ] 分析与探索具有明确的交互边界。
- [ ] 支持工作副本与正式资产区分。
- [ ] 支持项目和资产版本管理。
- [ ] 支持多主题分析工作流。
- [ ] 支持质量评价和验证能力集成。
- [ ] 支持证据追溯。
- [ ] 支持耗时任务管理。
- [ ] 支持历史结果恢复和查询。
- [ ] 具备扩展能力边界。
- [ ] Designer Studio 自身符合可访问性要求。

---

## 16. 架构决策记录建议

| ADR | 决策主题 |
|---|---|
| CUS-ADR-193 | Designer Studio 产品边界 |
| CUS-ADR-194 | 工作流与应用导航架构 |
| CUS-ADR-195 | Design Project 与 Design Context 模型 |
| CUS-ADR-196 | Analysis Session 与 Exploration Session 模型 |
| CUS-ADR-197 | Design Candidate 与 Design Artifact 模型 |
| CUS-ADR-198 | 分析与探索交互边界 |
| CUS-ADR-199 | CUS Core Facade 集成机制 |
| CUS-ADR-200 | 工作空间与 Inspector 架构 |
| CUS-ADR-201 | 应用状态与持久化边界 |
| CUS-ADR-202 | 任务执行与结果缓存机制 |
| CUS-ADR-203 | Studio 扩展机制 |
| CUS-ADR-204 | 项目及资产版本治理 |

---

## 17. 规范冻结声明

本规范确立以下架构约束：

1. Designer Studio 是专业色彩理解与设计工作环境，不是简单调色板编辑器。
2. 产品体验遵循“分析比调整重要，理解先于生成”。
3. Designer Studio 不重复实现 CUS Core 的核心算法。
4. 分析、探索、验证和交付具有明确的职责边界。
5. 原始设计资产、工作副本、候选方案和正式资产版本必须区分。
6. 设计分析结果必须保留输入、上下文和算法版本。
7. 核心交互应支持证据追溯。
8. 主题构建和质量验证必须使用统一的 CUS 领域模型。
9. Designer Studio 应支持非线性工作流。
10. 扩展能力不得绕过 CUS 核心领域约束。

**最终定位：Designer Studio 是 CUS 的设计认知与决策工作空间。它的价值不在于提供更多颜色调整控件，而在于帮助设计师理解色彩系统、判断设计问题、探索合理方案，并将经过验证的设计成果转化为可维护的设计资产。**