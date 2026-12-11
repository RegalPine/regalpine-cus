# CUS-07-04 主题预览、诊断与解释报告规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-07-04 |
| 规范名称 | 主题预览、诊断与解释报告规范 |
| 所属系列 | CUS-07 Designer Studio |
| 版本 | v1.0.0 |
| 状态 | Proposed |
| 规范级别 | Product Interaction / Application Architecture |
| 适用范围 | Theme 预览、跨上下文诊断、分析报告、设计评审与交付 |
| 上游规范 | CUS-05-01、CUS-05-02、CUS-05-03、CUS-05-04、CUS-06-01、CUS-06-02、CUS-06-03、CUS-06-04、CUS-07-01、CUS-07-02、CUS-07-03 |

---

## 1. 目的

本规范定义 Designer Studio 中 Theme Preview、Theme Diagnostics 和 Explanation Report 的产品能力、交互行为、数据模型、服务接口、报告结构和验收标准。

本规范解决三个核心问题：

1. **主题在真实设计环境中表现如何？**
2. **当前主题存在哪些质量问题、结构问题和上下文适配问题？**
3. **系统为什么得出这些诊断结论，设计人员应该如何理解和处理？**

Theme Preview 用于将主题从抽象的色彩与令牌结构映射到具体设计场景。

Theme Diagnostics 用于识别主题在不同视觉、语义、交互和可访问性条件下的问题。

Explanation Report 用于将分析结果、诊断发现、质量评价、约束状态和设计建议组织成可阅读、可比较、可追溯的报告。

本规范强调：

**主题不能只在色板中被评价，必须在真实上下文中被理解；诊断不能只给出问题结论，必须解释问题依据；报告不能只是结果截图，必须能够表达设计判断的证据链。**

## 2. 核心设计原则

### 2.1 从颜色预览走向主题预览

传统色板预览主要回答：

- 颜色是什么？
- 颜色之间是否协调？
- Light 和 Dark 是否具有差异？

Designer Studio 的主题预览必须进一步回答：

- 颜色在具体组件中如何发挥作用？
- 语义令牌是否被正确使用？
- 视觉层级是否清晰？
- 交互状态是否可辨识？
- 不同页面和组件是否保持一致？
- 不同主题模式之间是否维持语义连续性？

因此，Theme Preview 的基本对象不是单个颜色，而是：

\[
Preview = Theme + Context + Components + States + Environment
\]

### 2.2 预览与诊断分离

预览用于观察实际表现。

诊断用于根据明确规则、指标和上下文判断是否存在问题。

不得将视觉预览中的主观观感直接作为正式诊断结果。

例如：

- 用户认为某个界面过于沉闷，属于主观观察。
- 某个文本与背景的 WCAG 对比度不足，属于可验证诊断。
- 某个强调色使用范围过大，可能属于需要结合设计规范判断的结构性问题。

三者应分别表达。

### 2.3 诊断与质量评价分离

诊断结果不等于质量总分。

一个主题可能：

- 可访问性合规，但品牌表达不足。
- 色彩关系协调，但语义层级不清晰。
- 色调结构完整，但在深色模式中表现不稳定。

系统必须保留各维度的独立结论。

### 2.4 结论必须具有证据

每个重要诊断结果必须能够追溯到：

- 被检查的对象。
- 检查时的上下文。
- 使用的规则或指标。
- 实际测量结果。
- 预期条件。
- 诊断判断。
- 规则版本。
- 生成时间。

不能提供依据的内容只能作为建议或待确认事项，不得标记为确定性问题。

### 2.5 预览结果不等于生产环境结果

Designer Studio 的预览用于设计评估，不自动代表所有浏览器、设备、操作系统和真实用户环境中的最终表现。

报告必须记录渲染环境和预览限制。

## 3. 功能边界

### 3.1 本规范负责

- Theme Preview 工作区。
- 多主题模式预览。
- 组件和页面场景预览。
- 交互状态预览。
- 主题上下文切换。
- Theme Diagnostics。
- 诊断结果管理。
- 诊断证据展示。
- 诊断结果解释。
- 设计建议展示。
- Explanation Report 生成。
- 报告版本与导出。
- 诊断结果和设计决策之间的追踪。

### 3.2 本规范不负责

| 能力 | 所属规范 |
|---|---|
| Theme 领域模型 | CUS-05-01 |
| 色调结构映射到 Theme | CUS-05-02 |
| 语义设计令牌定义 | CUS-05-03 |
| Light/Dark/多主题模型 | CUS-05-04 |
| 色彩质量评价模型 | CUS-06-01 |
| 色调与关系一致性验证 | CUS-06-02 |
| 可访问性与对比度验证 | CUS-06-03 |
| 视觉回归与主题稳定性 | CUS-06-04 |
| 色彩与色调分析交互 | CUS-07-02 |
| 色彩关系与风格探索 | CUS-07-03 |

Designer Studio 负责组织这些能力，提供统一的主题预览、诊断与报告工作流。

## 4. Theme Preview 总体架构

### 4.1 预览模型

主题预览必须基于完整的预览上下文。

```ts
interface ThemePreviewRequest {
  themeId: string;

  themeVersion: string;

  mode: ThemeMode;

  contextId: string;

  componentSetId?: string;

  scenarioId?: string;

  viewport: PreviewViewport;

  environment: PreviewEnvironment;

  previewOptions: PreviewOptions;
}
```

其中：

- Theme：待预览主题。
- Mode：Light、Dark 或其他已定义模式。
- Context：设计上下文。
- Component Set：参与预览的组件集合。
- Scenario：预览场景。
- Viewport：视口条件。
- Environment：渲染环境。
- Preview Options：预览参数。

任何预览结果都必须能够追溯其输入条件。

### 4.2 预览工作区

建议包含以下区域：

```text
Theme Preview Workspace
│
├── Theme Selector
│   ├── Theme
│   ├── Theme Version
│   └── Theme Mode
│
├── Preview Context
│   ├── Design Context
│   ├── Component Set
│   ├── Scenario
│   └── Viewport
│
├── Preview Canvas
│   ├── Component Preview
│   ├── Page Preview
│   ├── State Preview
│   └── Responsive Preview
│
├── Theme Inspector
│   ├── Semantic Tokens
│   ├── Resolved Values
│   ├── Token Usage
│   └── Context Mapping
│
├── Diagnostics Panel
│   ├── Findings
│   ├── Severity
│   ├── Evidence
│   └── Recommendations
│
└── Report Panel
    ├── Summary
    ├── Quality Evaluation
    ├── Diagnostics
    └── Export
```

### 4.3 预览模式

至少支持以下预览模式：

| 模式 | 目的 |
|---|---|
| Token Preview | 观察语义令牌及其实际解析值 |
| Component Preview | 观察单个组件及其状态 |
| Composition Preview | 观察多个组件组合 |
| Page Preview | 观察完整页面结构 |
| Multi-Mode Preview | 比较不同主题模式 |
| Responsive Preview | 比较不同视口下的主题表现 |
| Comparison Preview | 比较两个或多个主题版本 |

### 4.4 预览与正式资产隔离

Preview 必须运行于独立的预览上下文。

预览过程不得：

- 修改正式 Theme。
- 覆盖 Design Tokens。
- 自动提交设计资产。
- 修改项目的默认主题。
- 改变其他用户正在使用的设计版本。

用户可以在预览中创建工作副本，但必须明确区分：

- Preview。
- Working Copy。
- Committed Theme。

## 5. Theme Context 管理

### 5.1 上下文定义

Theme Context 表示主题被应用和评价时所处的设计环境。

上下文可以包含：

- 产品类型。
- 设计系统。
- 页面类型。
- 组件类型。
- 交互场景。
- 品牌约束。
- 用户界面密度。
- 主题模式。
- 目标平台。
- 可访问性要求。

同一个 Theme 在不同上下文中可能产生不同的评价结果。

### 5.2 上下文类型

建议支持：

| 上下文类型 | 示例 |
|---|---|
| Design System | 企业级设计系统 |
| Application | Web 应用、桌面应用 |
| Product Interface | 管理后台、数据分析平台 |
| Component Library | 组件库 |
| Brand System | 品牌视觉体系 |
| Marketing Interface | 营销页面 |
| Data Visualization | 数据可视化界面 |

### 5.3 上下文配置

每个预览上下文必须记录：

- Context ID。
- Context Name。
- Context Type。
- Platform。
- Component Scope。
- Theme Requirements。
- Accessibility Requirements。
- Brand Constraints。
- Supported Modes。
- Version。

上下文配置发生变化时，旧的预览结果不得被视为自动更新。

### 5.4 上下文适用性

系统应判断 Theme 是否适用于当前上下文。

适用性结果：

- Applicable。
- Partially Applicable。
- Incompatible。
- Unknown。

例如，一个只定义 Light Mode 的 Theme 不应被描述为完整支持 Light/Dark 双模式。

## 6. Component Preview

### 6.1 设计目标

Component Preview 用于观察语义令牌在具体组件中的实际作用。

组件预览必须覆盖：

- 组件视觉结构。
- 前景与背景关系。
- 边框和分隔关系。
- 文字层级。
- 交互状态。
- 禁用状态。
- 焦点状态。
- 反馈状态。

### 6.2 组件类型

建议覆盖：

| 组件类别 | 示例 |
|---|---|
| Basic | Button、Input、Label |
| Navigation | Navigation、Tabs、Breadcrumb |
| Feedback | Alert、Toast、Badge |
| Data Display | Table、Card、List |
| Overlay | Dialog、Popover、Tooltip |
| Form | Checkbox、Radio、Select |
| Visualization | Chart、Graph、Metric |
| Layout | Sidebar、Panel、Container |

组件清单可以通过预览适配器扩展。

### 6.3 组件预览契约

每个预览组件应提供：

- Component ID。
- Component Name。
- Component Version。
- Supported States。
- Required Tokens。
- Optional Tokens。
- Semantic Role Mapping。
- Preview Renderer。
- Accessibility Metadata。

组件必须声明其依赖的语义令牌。

如果必要令牌缺失，应显示明确的缺失状态，不得静默回退到任意颜色。

### 6.4 语义令牌检查

用户选择组件后，应能够查看：

- 当前组件使用了哪些 Token。
- Token 对应的实际颜色值。
- Token 所属语义角色。
- Token 是否来自当前 Theme。
- 是否使用默认值或回退值。
- Token 的引用关系。

例如：

```text
Button / Primary
│
├── Background
│   └── action.primary
│
├── Foreground
│   └── text.on-action
│
├── Border
│   └── border.action
│
├── Hover
│   └── action.primary.hover
│
└── Focus
    └── focus.ring
```

该结构仅用于展示映射关系，实际 Token 名称由 CUS-05-03 定义。

### 6.5 组件状态预览

至少支持：

- Default。
- Hover。
- Focus。
- Active。
- Selected。
- Disabled。
- Loading。
- Error。
- Success。
- Warning。

组件不支持的状态必须明确标注 Not Supported。

不得通过人为模拟颜色变化来伪装组件具有真实交互状态。

### 6.6 状态间一致性

系统应检查同一组件不同状态之间的关系：

- 状态是否具有足够区分度。
- 交互反馈是否清晰。
- 文本与背景对比是否符合要求。
- Disabled 是否与正常状态保持适当差异。
- Focus 是否能够被识别。
- Error、Warning、Success 是否具有清晰语义区分。

## 7. Page Preview 与 Composition Preview

### 7.1 设计目标

单个组件预览不足以评价完整主题。

Composition Preview 和 Page Preview 用于观察多个组件组合后的整体视觉效果。

### 7.2 Composition Preview

Composition Preview 用于展示：

- 多个组件之间的层级关系。
- 容器与内容的视觉关系。
- 卡片和面板的区分。
- 主次操作的视觉差异。
- 不同语义区域之间的颜色组织。

### 7.3 Page Preview

Page Preview 应支持典型页面场景。

建议提供：

- Dashboard。
- Data Table。
- Form Page。
- Settings Page。
- Detail Page。
- Analytics Page。
- Navigation Layout。

这些页面是预览场景，不构成对特定业务产品的限制。

### 7.4 场景数据

预览场景必须使用可控测试数据。

场景数据应：

- 可重复。
- 不包含真实用户敏感信息。
- 支持多种内容长度。
- 支持异常和边界状态。
- 支持不同数据密度。

### 7.5 页面结构与主题评价

页面预览应关注：

- 整体色调层次。
- 页面视觉重心。
- 组件间关系。
- 主要操作的突出程度。
- 语义角色一致性。
- 页面不同区域的色彩密度。
- 信息层级。
- 背景与容器层级。

不得将页面截图的整体平均颜色作为主题质量的充分依据。

## 8. Multi-Mode Preview

### 8.1 设计目标

Multi-Mode Preview 用于比较同一 Theme 在不同模式下的表现。

至少支持：

- Light。
- Dark。

如果 Theme 定义了其他模式，可以通过扩展机制加入。

### 8.2 并排预览

支持不同模式并排展示。

例如：

```text
┌──────────────────┬──────────────────┐
│ Light Mode       │ Dark Mode        │
│                  │                  │
│ Component A      │ Component A      │
│ Component B      │ Component B      │
│ Component C      │ Component C      │
└──────────────────┴──────────────────┘
```

两个模式应尽可能保持：

- 相同组件。
- 相同内容。
- 相同布局。
- 相同交互状态。
- 相同视口条件。

以减少无关变量。

### 8.3 模式切换比较

支持切换模式观察同一场景。

切换过程中应保留：

- 当前组件。
- 当前选中 Token。
- 当前检查器对象。
- 当前诊断定位。
- 当前预览场景。

### 8.4 跨模式一致性

跨模式一致性不是要求数值相等。

系统应检查：

- 语义角色是否保持一致。
- 主要视觉层级是否连续。
- 交互状态是否可识别。
- 品牌表达是否保持。
- 重要信息是否仍然突出。
- 可访问性要求是否继续满足。

跨模式诊断必须复用 CUS-05-04 和 CUS-06-02 的领域定义。

### 8.5 模式缺失

当 Theme 缺少某个模式时：

- 显示缺失模式。
- 明确标记不可预览。
- 不得静默使用另一个模式替代。
- 可以提供基于现有模式的临时映射预览，但必须标记为模拟结果。

## 9. Responsive Preview

### 9.1 设计目标

Responsive Preview 用于观察 Theme 在不同视口条件下的视觉表现。

至少支持：

- Narrow。
- Medium。
- Wide。

具体视口尺寸由项目上下文或用户配置决定。

### 9.2 预览条件

每次响应式预览必须记录：

- Viewport Width。
- Viewport Height。
- Device Pixel Ratio。
- Rendering Engine。
- Browser Version。
- Font Configuration。
- Theme Mode。
- Component Set。

### 9.3 评价维度

重点观察：

- 不同布局下的视觉层级。
- 颜色在不同面积比例下的表现。
- 强调色是否产生过度占比。
- 组件密度变化是否影响辨识度。
- 文本与背景关系是否稳定。
- 主题是否依赖特定尺寸才能保持合理表现。

### 9.4 边界条件

响应式预览不得仅通过缩放同一张截图实现。

应使用真实布局变化或明确标注的模拟方式。

## 10. Theme Diagnostics

### 10.1 诊断目标

Theme Diagnostics 用于识别主题在具体上下文中的设计问题。

诊断不是单纯检查颜色值，而是综合分析：

- 色彩属性。
- 色调结构。
- 色彩关系。
- 语义令牌。
- 组件使用。
- 页面层级。
- 主题模式。
- 可访问性。
- 渲染环境。

### 10.2 诊断分类

建议采用以下诊断分类：

| 分类 | 主要内容 |
|---|---|
| Color Integrity | 颜色定义、转换和色域问题 |
| Tonal Structure | 色调跨度、分布和比例问题 |
| Relationship Consistency | 色彩关系不一致或冲突 |
| Semantic Token | 语义令牌缺失或映射错误 |
| Visual Hierarchy | 视觉层级不清晰 |
| Component Consistency | 组件之间使用不一致 |
| Cross-Mode Consistency | 不同主题模式之间不连续 |
| Accessibility | 对比度及其他色彩相关可访问性问题 |
| Context Fitness | 主题与上下文不适配 |
| Rendering Stability | 渲染差异和视觉回归 |

诊断分类应保持可扩展。

### 10.3 诊断执行流程

```text
Theme Diagnostics
       │
       ▼
Resolve Theme Version
       │
       ▼
Resolve Design Context
       │
       ▼
Collect Preview Evidence
       │
       ▼
Run Diagnostic Rules
       │
       ▼
Evaluate Constraints
       │
       ▼
Classify Findings
       │
       ▼
Build Evidence Chain
       │
       ▼
Generate Recommendations
       │
       ▼
Produce Diagnostic Report
```

### 10.4 诊断执行条件

每次诊断必须记录：

- Theme ID。
- Theme Version。
- Context ID。
- Preview Scenario。
- Theme Mode。
- Component Scope。
- Rule Set Version。
- Evaluation Profile Version。
- Rendering Environment。
- Execution Time。

不同条件下的诊断结果不得直接当作同一次检查的结果。

## 11. Diagnostic Finding

### 11.1 Finding 定义

Diagnostic Finding 是一次诊断过程中发现的具体问题、风险、偏差或待确认事项。

Finding 必须具有独立身份和可追踪生命周期。

### 11.2 Finding 分类

建议采用：

- Defect：明确缺陷。
- Violation：违反约束或标准。
- Inconsistency：结构不一致。
- Risk：潜在风险。
- Observation：客观观察。
- Improvement Opportunity：优化机会。
- Inconclusive：证据不足，无法得出明确结论。

不得将所有 Finding 都视为缺陷。

### 11.3 严重程度

采用统一严重程度：

| 等级 | 含义 |
|---|---|
| S0 Critical | 关键问题，阻断使用或交付 |
| S1 High | 严重问题，需要优先处理 |
| S2 Medium | 明显问题，需要计划处理 |
| S3 Low | 轻微问题，可以择机处理 |
| S4 Informational | 信息提示或观察结果 |

严重程度与质量评分分离。

不得通过调整评分掩盖 S0 或 S1 问题。

### 11.4 Finding 生命周期

```text
Open
  ↓
Acknowledged
  ↓
In Progress
  ↓
Resolved
  ↓
Verified
  ↓
Closed
```

补充状态：

- Rejected。
- Deferred。
- False Positive。
- Cannot Reproduce。

状态变化必须保留记录。

### 11.5 Finding 内容

每个 Finding 至少包含：

- Finding ID。
- Category。
- Type。
- Severity。
- Title。
- Description。
- Affected Objects。
- Context。
- Evidence References。
- Rule Reference。
- Expected Condition。
- Actual Condition。
- Recommendation References。
- Confidence。
- Status。
- Created At。

### 11.6 Finding 去重

相同问题可能在多个组件或页面出现。

系统可以提供聚合视图，但不得丢失具体受影响对象。

例如：

- 一个 Token 对比度问题影响 12 个组件。
- 一个语义令牌映射问题影响 4 个页面。

聚合 Finding 必须保留具体影响范围和每个实例的证据。

## 12. Evidence Chain

### 12.1 设计目标

诊断结论必须能够解释其来源。

证据链是 Designer Studio 可信诊断能力的基础。

### 12.2 证据类型

至少支持：

| 证据类型 | 内容 |
|---|---|
| Color Evidence | 色彩数值和空间转换结果 |
| Tonal Evidence | 色调分布、跨度和面积比例 |
| Relationship Evidence | 关系图和关系计算结果 |
| Token Evidence | 语义令牌映射 |
| Component Evidence | 组件状态和实际使用值 |
| Contrast Evidence | 对比度测量 |
| Visual Evidence | 截图、区域和渲染结果 |
| Rule Evidence | 规则定义和执行结果 |
| Context Evidence | 设计上下文和约束 |
| Historical Evidence | 历史版本和变化记录 |

### 12.3 证据链结构

```text
Finding
   │
   ├── Diagnostic Rule
   │
   ├── Evaluation Context
   │
   ├── Actual Measurement
   │
   ├── Expected Condition
   │
   ├── Affected Object
   │
   └── Evidence References
```

### 12.4 证据完整性

系统必须区分：

- Direct Evidence：直接测量或实际观察。
- Derived Evidence：由其他证据计算得出。
- Inferred Evidence：根据模型或规则推导。
- User Evidence：用户提供的说明或判断。

不得把推导结论标记为直接测量结果。

### 12.5 证据查看器

用户选中 Finding 后，应能够：

1. 定位受影响对象。
2. 查看相关组件或页面。
3. 查看实际 Token。
4. 查看测量值。
5. 查看预期条件。
6. 查看诊断规则。
7. 查看规则版本。
8. 查看计算或推导说明。

证据查看器应支持从报告反向定位到预览工作区。

## 13. Recommendation Engine

### 13.1 建议与诊断分离

Finding 描述问题或观察。

Recommendation 描述可以采取的行动。

两者必须保持独立。

一个 Finding 可以对应多个 Recommendation。

一个 Recommendation 也可能同时解决多个 Finding。

### 13.2 建议类型

建议类型包括：

- Adjust Color。
- Adjust Tonal Structure。
- Adjust Relationship。
- Replace Token Mapping。
- Modify Semantic Role。
- Adjust Component Usage。
- Revise Theme Mode Mapping。
- Improve Accessibility。
- Review Design Context。
- Request Human Review。

### 13.3 建议内容

每个 Recommendation 至少包含：

- Recommendation ID。
- Related Finding IDs。
- Action Type。
- Description。
- Expected Impact。
- Affected Objects。
- Constraint Impact。
- Risk。
- Confidence。
- Optional Candidate Reference。

### 13.4 建议优先级

建议优先级应考虑：

- Finding Severity。
- 影响范围。
- 是否违反硬约束。
- 是否阻断交付。
- 修改成本。
- 潜在副作用。

建议优先级不应仅根据系统推导的质量分值确定。

### 13.5 建议执行

系统可以提供：

- 查看建议。
- 创建修改候选。
- 在工作副本中应用建议。
- 忽略建议。
- 标记为待评审。

系统不得未经确认直接修改正式 Theme。

## 14. Explanation Report

### 14.1 报告定位

Explanation Report 是 Designer Studio 的正式分析与解释交付物。

它不只是诊断列表，也不是简单的截图集合。

报告必须回答：

1. 检查了什么？
2. 在什么上下文中检查？
3. 使用了哪些规则和指标？
4. 得到了什么结果？
5. 发现了哪些问题？
6. 这些结论有什么证据？
7. 哪些问题需要处理？
8. 哪些设计取舍需要人工决策？

### 14.2 报告类型

至少支持：

| 报告类型 | 目的 |
|---|---|
| Theme Overview Report | 主题总体情况 |
| Color Analysis Report | 色彩与色调分析 |
| Relationship Report | 色彩关系分析 |
| Accessibility Report | 色彩相关可访问性分析 |
| Theme Consistency Report | 主题一致性诊断 |
| Cross-Mode Report | 多模式比较 |
| Visual Regression Report | 视觉回归结果 |
| Exploration Report | 设计探索结果 |
| Comprehensive Report | 综合分析报告 |

### 14.3 报告结构

综合报告建议采用：

```text
Theme Explanation Report
│
├── 1. Executive Summary
│
├── 2. Inspection Scope
│
├── 3. Theme Information
│
├── 4. Design Context
│
├── 5. Preview Environment
│
├── 6. Color Analysis
│
├── 7. Tonal Structure
│
├── 8. Relationship Analysis
│
├── 9. Semantic Token Analysis
│
├── 10. Component Preview
│
├── 11. Cross-Mode Analysis
│
├── 12. Accessibility Results
│
├── 13. Quality Evaluation
│
├── 14. Diagnostic Findings
│
├── 15. Evidence and Explanations
│
├── 16. Recommendations
│
├── 17. Limitations
│
└── 18. Appendix
```

### 14.4 Executive Summary

摘要应展示：

- 主题名称和版本。
- 检查范围。
- 主要质量结论。
- 关键 Finding 数量。
- 严重问题。
- 硬约束违反情况。
- 重要优势。
- 需要人工决策的事项。

摘要不得只展示一个总分。

### 14.5 Quality Summary

质量摘要复用 CUS-06-01 的评价模型。

展示：

- 质量维度。
- 评价结果。
- 约束结果。
- 置信度。
- 证据完整性。

不同评价维度应独立呈现。

### 14.6 Finding Summary

应支持：

- 按严重程度分组。
- 按诊断类别分组。
- 按组件分组。
- 按页面分组。
- 按主题模式分组。
- 按处理状态分组。

### 14.7 Explanation Section

每项重要诊断必须包含：

**问题描述**

说明发现了什么。

**影响范围**

说明涉及哪些主题、组件、页面或状态。

**实际证据**

展示测量结果、截图或结构数据。

**预期条件**

说明依据什么判断存在偏差。

**诊断原因**

说明问题形成的可能原因。

**建议措施**

提供可执行的处理方向。

**不确定性**

说明哪些判断仍需人工验证。

### 14.8 Limitations

报告必须明确声明检查限制，例如：

- 未覆盖全部浏览器。
- 未覆盖所有设备。
- 某些组件没有可用预览适配器。
- 某些画像特征无法可靠计算。
- 某些视觉判断需要人工评审。
- 测试字体与生产字体不完全一致。
- 动态状态未全部覆盖。

不得将未检查的内容描述为已通过验证。

## 15. Report Generation 与版本管理

### 15.1 报告生成方式

支持：

- 即时生成。
- 基于指定诊断结果生成。
- 基于指定 Theme 版本生成。
- 基于多个主题版本生成比较报告。
- 基于探索会话生成报告。
- 基于设计评审生成报告。

### 15.2 报告状态

| 状态 | 含义 |
|---|---|
| Draft | 草稿 |
| Generating | 正在生成 |
| Generated | 已生成 |
| Reviewed | 已完成评审 |
| Approved | 已批准 |
| Superseded | 已被新版本替代 |
| Archived | 已归档 |

### 15.3 报告不可变性

已生成的报告必须保留其生成时的：

- Theme Version。
- Context Version。
- Rule Set Version。
- Evaluation Profile Version。
- Rendering Environment。
- Diagnostic Results。
- Evidence References。

报告重新生成时，应产生新的报告版本。

不得静默覆盖历史报告。

### 15.4 报告比较

支持不同报告之间的比较。

例如：

- 修改前与修改后。
- Light 与 Dark。
- 版本 A 与版本 B。
- 初始方案与探索方案。

报告比较应展示：

- 新增 Finding。
- 已解决 Finding。
- 仍然存在的 Finding。
- 严重程度变化。
- 质量维度变化。
- 约束变化。
- 证据变化。

## 16. 导出与交付

### 16.1 导出格式

建议支持：

| 格式 | 使用场景 |
|---|---|
| Markdown | 技术评审、版本管理、文档协作 |
| HTML | 在线查看和交互报告 |
| PDF | 正式评审与归档 |
| JSON | 系统集成和自动化处理 |

格式支持应采用独立导出适配器。

### 16.2 导出要求

导出结果必须：

- 保留报告元数据。
- 保留诊断分类。
- 保留严重程度。
- 保留证据引用。
- 保留上下文和版本。
- 标明生成时间。
- 标明规则和指标版本。
- 标明报告限制。

### 16.3 截图与视觉证据

截图必须记录：

- 来源预览场景。
- Theme Version。
- Theme Mode。
- Viewport。
- Render Environment。
- 截图时间。

截图不能替代底层测量数据。

### 16.4 报告签署

Approved 报告可以记录：

- Reviewer。
- Approval Time。
- Review Comment。
- Approval Scope。

批准报告只代表指定范围内的评审结论，不自动代表整个产品或全部生产环境已经通过验证。

## 17. 领域模型

### 17.1 ThemePreviewSession

```ts
interface ThemePreviewSession {
  id: string;

  themeId: string;

  themeVersion: string;

  contextId: string;

  mode: string;

  scenarioId?: string;

  componentSetId?: string;

  viewport: PreviewViewport;

  environment: PreviewEnvironment;

  status:
    | "created"
    | "rendering"
    | "completed"
    | "failed"
    | "cancelled";

  createdAt: string;

  completedAt?: string;
}
```

### 17.2 PreviewViewport

```ts
interface PreviewViewport {
  width: number;

  height: number;

  devicePixelRatio: number;

  orientation?: "portrait" | "landscape";
}
```

### 17.3 PreviewEnvironment

```ts
interface PreviewEnvironment {
  browser?: string;

  browserVersion?: string;

  renderingEngine?: string;

  operatingSystem?: string;

  fontConfiguration?: string[];

  colorProfile?: string;

  locale?: string;

  platform?: string;

  rendererVersion?: string;
}
```

### 17.4 PreviewScenario

```ts
interface PreviewScenario {
  id: string;

  name: string;

  category:
    | "component"
    | "composition"
    | "page"
    | "interaction"
    | "responsive";

  componentIds: string[];

  stateDefinitions: Record<string, string[]>;

  dataFixtureId?: string;

  requiredTokens: string[];

  supportedModes: string[];
}
```

### 17.5 ThemeDiagnosticRun

```ts
interface ThemeDiagnosticRun {
  id: string;

  themeId: string;

  themeVersion: string;

  contextId: string;

  previewSessionIds: string[];

  ruleSetVersion: string;

  evaluationProfileVersion: string;

  findings: DiagnosticFinding[];

  qualityEvaluationReference?: string;

  status:
    | "pending"
    | "running"
    | "completed"
    | "failed"
    | "cancelled";

  createdAt: string;

  completedAt?: string;
}
```

### 17.6 DiagnosticFinding

```ts
interface DiagnosticFinding {
  id: string;

  category: string;

  type:
    | "defect"
    | "violation"
    | "inconsistency"
    | "risk"
    | "observation"
    | "improvement-opportunity"
    | "inconclusive";

  severity: "S0" | "S1" | "S2" | "S3" | "S4";

  title: string;

  description: string;

  affectedObjectIds: string[];

  contextId: string;

  ruleReference?: string;

  expectedCondition?: unknown;

  actualCondition?: unknown;

  evidenceReferences: string[];

  recommendationIds: string[];

  confidence?: number;

  status: string;

  createdAt: string;
}
```

### 17.7 DiagnosticEvidence

```ts
interface DiagnosticEvidence {
  id: string;

  type:
    | "color"
    | "tonal"
    | "relationship"
    | "token"
    | "component"
    | "contrast"
    | "visual"
    | "rule"
    | "context"
    | "historical";

  sourceObjectId?: string;

  sourceVersion?: string;

  measurement?: unknown;

  description: string;

  evidenceOrigin:
    | "direct"
    | "derived"
    | "inferred"
    | "user";

  provenance: string[];

  createdAt: string;
}
```

### 17.8 DiagnosticRecommendation

```ts
interface DiagnosticRecommendation {
  id: string;

  relatedFindingIds: string[];

  actionType: string;

  description: string;

  affectedObjectIds: string[];

  expectedImpact?: string;

  constraintImpact?: string[];

  risks?: string[];

  confidence?: number;

  candidateReference?: string;

  status:
    | "proposed"
    | "accepted"
    | "rejected"
    | "deferred"
    | "applied";
}
```

### 17.9 ExplanationReport

```ts
interface ExplanationReport {
  id: string;

  title: string;

  reportType: string;

  themeId: string;

  themeVersion: string;

  contextId: string;

  diagnosticRunIds: string[];

  evaluationProfileVersion?: string;

  ruleSetVersion?: string;

  sections: ReportSection[];

  limitations: string[];

  status:
    | "draft"
    | "generating"
    | "generated"
    | "reviewed"
    | "approved"
    | "superseded"
    | "archived";

  revision: number;

  createdAt: string;

  createdBy: string;
}
```

### 17.10 ReportSection

```ts
interface ReportSection {
  id: string;

  title: string;

  contentType:
    | "text"
    | "table"
    | "chart"
    | "image"
    | "finding-list"
    | "evidence-list";

  contentReference?: string;

  evidenceReferences: string[];

  order: number;

  visible: boolean;
}
```

### 17.11 ReportApproval

```ts
interface ReportApproval {
  id: string;

  reportId: string;

  reviewer: string;

  decision:
    | "approved"
    | "rejected"
    | "revision-required";

  comment?: string;

  approvedScope: string[];

  createdAt: string;
}
```

## 18. 应用服务与 API

### 18.1 ThemePreviewService

```ts
interface ThemePreviewService {
  createPreview(
    request: ThemePreviewRequest
  ): Promise<ThemePreviewSession>;

  getPreview(
    sessionId: string
  ): Promise<ThemePreviewSession>;

  renderScenario(
    sessionId: string,
    scenarioId: string
  ): Promise<PreviewRenderResult>;

  compareModes(
    request: MultiModePreviewRequest
  ): Promise<MultiModePreviewResult>;

  compareViewports(
    request: ResponsivePreviewRequest
  ): Promise<ResponsivePreviewResult>;

  cancelPreview(
    sessionId: string
  ): Promise<void>;
}
```

### 18.2 ThemeDiagnosticService

```ts
interface ThemeDiagnosticService {
  runDiagnostics(
    request: ThemeDiagnosticRequest
  ): Promise<ThemeDiagnosticRun>;

  getDiagnosticRun(
    runId: string
  ): Promise<ThemeDiagnosticRun>;

  getFinding(
    findingId: string
  ): Promise<DiagnosticFinding>;

  updateFindingStatus(
    findingId: string,
    status: string
  ): Promise<void>;

  getEvidence(
    evidenceId: string
  ): Promise<DiagnosticEvidence>;
}
```

### 18.3 RecommendationService

```ts
interface RecommendationService {
  generateRecommendations(
    findingIds: string[]
  ): Promise<DiagnosticRecommendation[]>;

  getRecommendation(
    recommendationId: string
  ): Promise<DiagnosticRecommendation>;

  updateRecommendationStatus(
    recommendationId: string,
    status: string
  ): Promise<void>;
}
```

### 18.4 ExplanationReportService

```ts
interface ExplanationReportService {
  generateReport(
    request: ExplanationReportRequest
  ): Promise<ExplanationReport>;

  getReport(
    reportId: string
  ): Promise<ExplanationReport>;

  compareReports(
    reportIds: string[]
  ): Promise<ReportComparison>;

  approveReport(
    request: ReportApprovalRequest
  ): Promise<ReportApproval>;

  archiveReport(
    reportId: string
  ): Promise<void>;
}
```

### 18.5 ReportExportService

```ts
interface ReportExportService {
  exportMarkdown(
    reportId: string
  ): Promise<ExportArtifact>;

  exportHTML(
    reportId: string
  ): Promise<ExportArtifact>;

  exportPDF(
    reportId: string
  ): Promise<ExportArtifact>;

  exportJSON(
    reportId: string
  ): Promise<ExportArtifact>;
}
```

### 18.6 服务边界

Preview、Diagnostics、Recommendation 和 Report 必须保持独立的应用服务边界。

```text
Designer Studio
       │
       ▼
Application Facade
       │
       ├── ThemePreviewService
       │
       ├── ThemeDiagnosticService
       │
       ├── RecommendationService
       │
       ├── ExplanationReportService
       │
       └── ReportExportService
                │
                ▼
              CUS Core
                │
                ├── Theme Engine
                ├── Color Analysis
                ├── Tonal Analysis
                ├── Relationship Engine
                ├── Quality Evaluation
                ├── Accessibility Validation
                └── Visual Regression
```

Studio 不得复制实现 CUS Core 的算法能力。

## 19. 性能与稳定性要求

### 19.1 预览性能

预览系统应区分：

- 首次渲染。
- 缓存命中渲染。
- 主题切换渲染。
- 组件状态切换。
- 页面重新布局。
- 多模式并行预览。

建议目标：

| 操作 | 建议目标 |
|---|---:|
| 已缓存组件预览切换 | P95 ≤ 200 ms |
| 普通组件首次预览 | P95 ≤ 1 s |
| 常规页面预览 | P95 ≤ 3 s |
| 诊断结果加载 | P95 ≤ 1 s |
| 已生成报告打开 | P95 ≤ 2 s |

这些数值是初始工程目标，应通过实际设备和测试场景验证后冻结。

### 19.2 缓存策略

预览缓存键必须包含：

- Theme Version。
- Context Version。
- Scenario Version。
- Component Version。
- Mode。
- Viewport。
- Rendering Environment。

任一关键条件发生变化，都应重新评估缓存有效性。

### 19.3 诊断稳定性

相同输入、相同规则版本和相同环境下，确定性诊断结果应保持一致。

对于依赖图像处理或非确定性分析的结果，必须记录算法版本和必要的执行参数。

### 19.4 异常恢复

预览失败不能导致：

- Theme 数据丢失。
- 诊断历史丢失。
- 报告被错误标记为成功。
- 未完成报告被错误批准。

## 20. 安全与数据保护

### 20.1 预览数据

预览场景应优先使用合成数据或经过处理的测试数据。

不得默认将真实用户数据复制到预览环境。

### 20.2 访问控制

应根据项目权限控制：

- Theme 查看。
- Theme 预览。
- 诊断执行。
- Finding 状态修改。
- Recommendation 应用。
- 报告生成。
- 报告批准。
- 报告导出。

### 20.3 报告完整性

报告生成后应能够验证：

- 报告身份。
- Theme 版本。
- 诊断结果版本。
- 证据引用完整性。
- 规则版本。
- 导出版本。

如果证据引用失效，应明确提示，不得伪装为完整报告。

## 21. 测试规范

### 21.1 单元测试

覆盖：

- Preview Request 验证。
- Context 解析。
- Theme Mode 映射。
- Component Token 解析。
- Preview 状态转换。
- Finding 分类。
- Finding 严重程度。
- Evidence Chain 映射。
- Recommendation 关联。
- Report Section 组织。
- Report Version 管理。

### 21.2 集成测试

覆盖：

- Theme Engine 集成。
- Component Preview Adapter 集成。
- Multi-Mode Preview。
- Responsive Preview。
- Diagnostic Rule Engine。
- Quality Evaluation。
- Accessibility Validation。
- Visual Regression。
- Report Generation。
- Report Export。

### 21.3 端到端测试

至少包含以下完整流程：

**流程 A：主题预览**

```text
选择 Theme
  → 选择 Context
  → 选择 Mode
  → 选择 Component Set
  → 执行 Preview
  → 查看 Token Mapping
```

**流程 B：主题诊断**

```text
选择 Theme
  → 配置诊断范围
  → 执行 Diagnostics
  → 查看 Findings
  → 查看 Evidence
  → 查看 Recommendations
```

**流程 C：报告生成**

```text
选择 Diagnostic Run
  → 生成 Explanation Report
  → 检查 Summary
  → 检查 Findings
  → 检查 Evidence
  → 导出 Markdown/PDF
```

**流程 D：修改后复查**

```text
选择 Finding
  → 创建 Working Copy
  → 修改 Theme
  → 重新 Preview
  → 重新 Diagnostics
  → Compare Reports
  → 确认问题是否解决
```

### 21.4 可访问性测试

必须覆盖：

- 预览工作区键盘操作。
- 诊断列表键盘导航。
- Finding 严重程度的非颜色表达。
- 图表替代文本。
- 报告阅读顺序。
- 屏幕阅读器对动态诊断结果的通知。
- 导出文档的结构化标题和表格语义。

## 22. 实施计划

### Phase 1：Theme Preview 基础

目标：

- 建立 Preview Workspace。
- 支持 Theme 和 Mode 选择。
- 支持基础组件预览。
- 支持 Token Inspector。
- 建立预览上下文模型。

交付：

- ThemePreviewSession。
- PreviewScenario。
- ThemePreviewService。
- Component Preview。
- Token Inspector。

验收：

用户能够选择 Theme、上下文和模式，观察语义令牌在组件中的实际表现。

### Phase 2：页面与多模式预览

目标：

- 支持 Composition Preview。
- 支持 Page Preview。
- 支持 Light/Dark 并排比较。
- 支持 Responsive Preview。
- 记录渲染环境。

交付：

- Page Preview。
- Multi-Mode Preview。
- Responsive Preview。
- Preview Environment Tracking。

验收：

用户能够在相同场景下比较不同主题模式，并观察不同视口下的表现。

### Phase 3：Theme Diagnostics

目标：

- 建立统一诊断工作流。
- 接入质量评价和可访问性验证。
- 支持 Finding 管理。
- 支持 Evidence Chain。

交付：

- ThemeDiagnosticService。
- DiagnosticFinding。
- DiagnosticEvidence。
- Diagnostics Panel。

验收：

系统能够产生可追溯的诊断结果，用户能够定位具体问题和检查依据。

### Phase 4：Recommendation 与 Explanation

目标：

- 建立 Recommendation 管理。
- 建立报告结构。
- 支持报告生成。
- 支持报告比较。

交付：

- RecommendationService。
- ExplanationReportService。
- Report Builder。
- Report Comparison。

验收：

用户能够从诊断结果生成具有完整解释和证据引用的报告。

### Phase 5：报告交付与评审

目标：

- 支持 Markdown、HTML、PDF、JSON 导出。
- 支持报告审批。
- 支持报告版本。
- 支持修改前后比较。
- 完成完整工作流集成。

交付：

- ReportExportService。
- Report Approval。
- Report Versioning。
- End-to-End Workflow。

验收：

用户能够将主题分析和诊断结果作为正式设计评审材料交付，并在后续版本中追踪问题变化。

## 23. 验收标准

| 编号 | 验收项目 | 验收要求 |
|---|---|---|
| AC-01 | Theme Preview | 能够基于指定 Theme 和上下文执行预览 |
| AC-02 | Component Preview | 能够预览组件及其支持的状态 |
| AC-03 | Token Inspector | 能够追踪组件使用的语义令牌 |
| AC-04 | Page Preview | 能够预览典型页面组合 |
| AC-05 | Multi-Mode | 支持不同主题模式的比较 |
| AC-06 | Responsive | 支持不同视口条件下的预览 |
| AC-07 | Environment | 能够记录渲染环境 |
| AC-08 | Diagnostics | 能够执行主题诊断 |
| AC-09 | Finding | 能够展示问题类别和严重程度 |
| AC-10 | Evidence | 重要诊断具有可追溯证据 |
| AC-11 | Recommendation | 能够为 Finding 提供独立建议 |
| AC-12 | Quality | 质量评价与诊断结论保持分离 |
| AC-13 | Report | 能够生成结构化 Explanation Report |
| AC-14 | Report Version | 历史报告不可被静默覆盖 |
| AC-15 | Report Comparison | 能够比较不同版本的诊断结果 |
| AC-16 | Export | 支持定义的报告导出格式 |
| AC-17 | Approval | 支持报告评审与审批 |
| AC-18 | Accessibility | 预览、诊断和报告均满足基本无障碍要求 |
| AC-19 | Traceability | 能够追踪 Theme、Context、Rules 和 Evidence |
| AC-20 | Asset Isolation | 预览和诊断不得直接修改正式 Theme |

## 24. 架构决策建议

以下 ADR 为建议建立的架构决策，均处于 Proposed 状态。

### CUS-ADR-227：Preview Context 独立建模

决策建议：Theme Preview 必须使用独立的 Preview Context。

理由：

- 避免预览条件隐式变化。
- 支持结果复现。
- 支持不同设计场景比较。

### CUS-ADR-228：Preview 与正式资产隔离

决策建议：预览必须运行在独立工作环境，不得直接修改正式 Theme。

理由：

- 防止误操作。
- 保证设计资产完整性。
- 支持安全的探索工作流。

### CUS-ADR-229：组件预览采用 Adapter 模型

决策建议：Component Preview 使用统一预览适配器协议。

理由：

- 降低组件类型耦合。
- 支持外部组件库接入。
- 统一 Token 和状态检查。

### CUS-ADR-230：预览环境必须可追踪

决策建议：每次正式预览均记录环境元数据。

理由：

- 支持问题复现。
- 区分设计问题与环境差异。
- 提高诊断可信度。

### CUS-ADR-231：诊断 Finding 独立建模

决策建议：诊断问题作为独立领域对象管理，不与报告内容耦合。

理由：

- 支持跨报告复用。
- 支持 Finding 生命周期。
- 支持问题追踪和回归检查。

### CUS-ADR-232：诊断必须建立 Evidence Chain

决策建议：重要诊断结果必须引用明确证据。

理由：

- 提高解释能力。
- 避免黑箱结论。
- 支持人工复核。

### CUS-ADR-233：Recommendation 与 Finding 分离

决策建议：建议作为独立对象管理，一个 Finding 可以对应多个建议。

理由：

- 诊断与解决方案具有不同生命周期。
- 支持多种处理策略。
- 支持设计人员自主选择。

### CUS-ADR-234：报告采用不可变版本

决策建议：已生成报告不得被静默覆盖，重新生成必须创建新版本。

理由：

- 保持历史记录。
- 支持版本比较。
- 保证评审依据完整。

### CUS-ADR-235：报告结构采用可组合 Section

决策建议：Explanation Report 采用可组合的结构化章节模型。

理由：

- 支持不同报告类型。
- 允许扩展新的分析维度。
- 便于多格式导出。

### CUS-ADR-236：报告审批与主题发布分离

决策建议：报告审批只确认指定范围内的分析结论，不自动触发 Theme 发布。

理由：

- 避免评审和发布流程耦合。
- 明确治理边界。
- 保持发布权限独立。

---

## 25. 规范冻结声明

本规范提出以下设计基线：

1. Theme Preview 必须基于明确的 Theme、Context 和 Environment。
2. Preview、Diagnostics 和 Report 必须保持独立的职责边界。
3. 主题预览必须覆盖组件、页面、状态和多模式场景。
4. 语义 Token 的实际使用情况必须能够追踪。
5. 诊断结果必须区分问题、观察、风险和待确认事项。
6. 诊断结论必须具有证据链。
7. Finding 与 Recommendation 必须独立建模。
8. 质量评价与诊断结果必须保持分离。
9. Explanation Report 必须记录检查范围、版本、规则和环境。
10. 已生成报告必须具有版本和不可变历史。
11. 报告导出必须保留关键元数据与证据引用。
12. 报告审批不得自动等同于 Theme 发布。

以上内容构成本规范 Proposed v1.0.0 的设计基线。

**当前状态：Proposed，尚待正式评审与冻结。**

