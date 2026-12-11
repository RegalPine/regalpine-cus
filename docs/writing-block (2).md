---
id: CUS-00-03
title: 架构决策与设计约束规范
version: 1.0.0
status: Proposed
created: 2026-12-10
updated: 2026-12-10
series: CUS-00
type: architecture-governance
depends_on:
  - CUS-00-01
  - CUS-00-02
supersedes: []
---

# CUS-00-03 架构决策与设计约束规范

## 1. 文档目的

本文定义 CUS（Color Understanding System）的总体架构原则、架构分层、模块职责、依赖方向、领域边界和架构决策约束。

CUS 的核心目标不是提供孤立的颜色计算函数，而是建立一个能够理解色彩属性、分析视觉层次、推导色彩关系、构建风格特征、生成主题并评价设计质量的系统。

因此，CUS 的架构必须能够表达从色彩基础计算到设计意图理解的完整能力链条。

本文重点解决：

1. 如何划分色彩基础能力与色彩理解能力。
2. 如何划分领域模型、算法引擎和应用服务。
3. 如何组织现有 color、palette、theme、semantic 等模块。
4. 如何避免算法实现反向定义领域模型。
5. 如何让不同生成策略能够共享统一领域模型。
6. 如何保持核心能力与 Designer 工作台解耦。
7. 如何支持未来增加新的色彩空间、分析方法和设计风格。

## 2. 架构定位

### 2.1 核心架构定义

CUS 采用：

**领域模型驱动、感知计算支撑、分析与生成分离、策略可扩展的分层模块化架构。**

架构的核心不是某一种色彩空间，也不是某一种调色算法，而是统一的色彩理解领域模型。

### 2.2 架构核心原则

| 原则 | 说明 |
|---|---|
| Domain First | 领域模型先于算法实现 |
| Perceptual Foundation | 以感知特性作为色彩评价的重要基础 |
| Analysis Before Generation | 分析与诊断优先于候选生成 |
| Separation of Concerns | 分离领域、算法、应用与展示职责 |
| Strategy Independence | 领域模型不绑定某种生成策略 |
| Deterministic Core | 核心计算尽可能保持确定性 |
| Explainable Decisions | 重要分析和生成结果可以解释 |
| Extensible Architecture | 支持新的模型、策略和输出目标 |
| UI Independence | 核心能力不依赖具体 UI 技术 |
| Traceable Design | 设计决策可以追溯到规则和评价依据 |

## 3. 总体架构

### 3.1 逻辑分层

CUS 采用五个逻辑层次。

1. Color Foundation Layer
2. Color Domain Layer
3. Intelligence Engine Layer
4. Application & Composition Layer
5. Presentation & Integration Layer

```mermaid
flowchart TB
    subgraph L5["Presentation & Integration Layer"]
        Designer["Designer Studio"]
        CLI["CLI / External API"]
        Export["Export Adapters"]
    end

    subgraph L4["Application & Composition Layer"]
        Workflow["Design Workflow"]
        ThemeApp["Theme Application Service"]
        AnalysisApp["Analysis Application Service"]
        Project["Project Management"]
    end

    subgraph L3["Intelligence Engine Layer"]
        Analysis["Color Analysis Engine"]
        Tonal["Tonal Structure Engine"]
        Relationship["Color Relationship Engine"]
        Style["Style Profile Engine"]
        Generation["Palette Generation Engine"]
        Optimization["Perceptual Optimization Engine"]
        Evaluation["Quality Evaluation Engine"]
    end

    subgraph L2["Color Domain Layer"]
        Attributes["Color Attributes"]
        Structure["Tonal Structure"]
        Relations["Color Relationships"]
        Profile["Style Profile"]
        Palette["Palette Model"]
        Theme["Theme Model"]
        Tokens["Semantic Tokens"]
    end

    subgraph L1["Color Foundation Layer"]
        Spaces["Color Spaces"]
        Conversion["Color Conversion"]
        Gamut["Gamut Management"]
        Metrics["Color Metrics"]
        Constraints["Color Constraints"]
    end

    L5 --> L4
    L4 --> L3
    L4 --> L2
    L3 --> L2
    L3 --> L1
    L2 --> L1
```

该图描述逻辑职责和依赖关系，不要求每一层对应一个 npm package。

### 3.2 分层职责

#### Color Foundation Layer

提供可靠的色彩科学和数学计算基础。

负责：

- 色彩空间表示；
- 色彩空间转换；
- 色彩属性计算；
- 色域检测；
- 色域映射；
- 色差计算；
- 对比度计算；
- 数值边界与基础约束。

不负责：

- 设计风格判断；
- 色彩层次结构建模；
- 品牌色选择；
- 主题生成；
- 语义设计决策。

#### Color Domain Layer

定义 CUS 的核心领域知识。

负责：

- Color Attributes；
- Tonal Structure；
- Color Relationships；
- Style Profile；
- Palette；
- Theme；
- Semantic Tokens。

该层定义对象的业务意义、约束和关系。

不负责具体的 UI 展示，也不应直接依赖某一种算法实现。

#### Intelligence Engine Layer

负责领域分析、推导、生成、优化和评价。

主要能力：

- 色彩分析；
- 层次分析；
- 色彩关系推导；
- 风格特征分析；
- 调色板候选生成；
- 感知优化；
- 设计质量评价。

引擎可以调用 Foundation Layer 的计算能力，但必须围绕 Domain Layer 的概念组织输入输出。

#### Application & Composition Layer

负责组合领域模型与引擎能力，形成完整产品用例。

例如：

- 创建主题；
- 分析品牌色；
- 诊断现有调色板；
- 根据设计意图生成主题；
- 生成 Light / Dark 主题；
- 执行主题质量检查；
- 导出主题。

应用层负责工作流编排，不应重新实现底层色彩算法。

#### Presentation & Integration Layer

负责面向用户和外部系统提供能力。

包括：

- Designer Studio；
- CLI；
- 外部 API；
- 文件导入导出；
- 第三方框架适配；
- 可视化和交互。

展示层不得成为核心领域规则的唯一存放位置。

## 4. 核心领域边界

### 4.1 Color Attributes

Color Attributes 表示颜色本身可以被计算、描述和分析的属性。

主要包括：

- Hue；
- Chroma；
- Lightness；
- Alpha；
- Color Space；
- Gamut Membership；
- Perceptual Difference。

该领域回答：

**一个颜色具有什么属性？**

不得将颜色属性与设计用途混为一谈。

例如，某个颜色具有较高的 Chroma，并不意味着它一定适合作为品牌主色或危险状态色。

### 4.2 Tonal Structure

Tonal Structure 表示设计对象内部的视觉层次组织。

核心维度：

- Tonal Range：层次跨度；
- Tonal Distribution：层次分布；
- Tonal Proportion：层次面积比例。

该领域回答：

**一个设计对象如何组织视觉层次？**

必须将层次结构作为独立领域对象处理，不得将其简化为颜色列表或单一明度曲线。

### 4.3 Color Relationships

Color Relationships 表示多个颜色之间的关系。

主要涉及：

- 色相关系；
- 明度关系；
- 色度关系；
- 对比关系；
- 视觉区分关系；
- 协调关系；
- 语义关系。

该领域回答：

**多个颜色组合在一起形成什么关系？**

不得将色彩关系简化为固定色相角度公式。

### 4.4 Style Profile

Style Profile 表示设计风格在色彩与层次方面的结构化特征。

可包含：

- Tonal Range Profile；
- Tonal Distribution Profile；
- Tonal Proportion Profile；
- Color Relationship Profile；
- Color Attribute Profile；
- Style Constraints；
- Style Preferences。

该领域回答：

**设计呈现出怎样的色彩与层次特征？**

Style Profile 是一种可分析、可描述和可比较的领域对象，不等同于预定义主题模板。

### 4.5 Palette

Palette 表示一组具有组织关系的颜色集合。

Palette 不只是数组，还应支持：

- 颜色角色；
- 颜色之间的关系；
- 层次组织；
- 使用约束；
- 候选来源；
- 评价结果；
- 生成上下文。

Palette 可以作为 Theme 的输入，但不应与 Theme 等同。

### 4.6 Theme

Theme 表示面向具体产品或界面环境的完整设计主题。

包括：

- 基础颜色；
- 语义颜色；
- 层次结构；
- 设计令牌；
- 主题模式；
- 色域目标；
- 使用约束。

Theme 负责表达可交付的设计结果，而不是承担全部分析与生成逻辑。

## 5. 分析、生成与评价的边界

### 5.1 分析（Analysis）

分析负责识别现有对象的特征和问题。

输入可以包括：

- 单个颜色；
- 调色板；
- 品牌色；
- 现有主题；
- 设计截图提取的颜色集合；
- 用户提供的设计约束。

输出包括：

- Color Analysis Result；
- Tonal Analysis Result；
- Relationship Analysis Result；
- Style Analysis Result；
- Diagnostic Findings。

分析不得默认修改输入对象。

### 5.2 生成（Generation）

生成负责根据目标、约束和分析结果产生候选设计。

输入包括：

- Design Intent；
- Brand Profile；
- Tonal Structure；
- Color Relationships；
- Style Profile；
- Generation Constraints。

输出包括：

- Palette Candidates；
- Theme Candidates；
- Semantic Color Candidates。

生成应当保留必要的来源信息和约束信息。

### 5.3 优化（Optimization）

优化负责改善候选结果。

优化目标可能包括：

- 感知一致性；
- 层次合理性；
- 色彩区分度；
- 语义适配性；
- 色域可用性；
- 对比度；
- 主题稳定性。

不同优化目标可能相互冲突。

因此，优化引擎必须显式声明目标、约束和评价方式，不得把所有目标压缩成不可解释的单一评分。

### 5.4 评价（Evaluation）

评价负责判断设计结果是否满足既定要求。

评价输出应包含：

- 评价对象；
- 评价维度；
- 评价指标；
- 约束违反情况；
- 评价结果；
- 解释信息。

评价与生成必须分离。

不得通过“生成成功”推断“设计质量合格”。

## 6. 现有工程模块职责映射

本节以当前仓库已识别的 package 结构为基础，定义目标职责边界。

以下映射是架构治理方向，不表示所有目标能力已经实现，也不代表现有代码已经完全符合边界。

| 当前模块 | 目标职责 | 架构层 |
|---|---|---|
| core | 基础类型与公共核心契约 | Foundation |
| color | 色彩属性、空间和基础计算 | Foundation |
| color-engine | 色彩计算与基础处理引擎 | Foundation / Engine |
| palette | Palette 领域模型与基础能力 | Domain |
| palette-engine | 调色板分析与生成算法 | Engine |
| theme | Theme 领域模型 | Domain |
| theme-engine | 主题构建与处理能力 | Engine |
| theme-schema | 主题数据契约与序列化结构 | Domain / Contract |
| semantic | 语义色与语义令牌模型 | Domain |
| semantic-engine | 语义色推导与生成策略 | Engine |
| validation | 约束验证与质量检查 | Engine |
| export | 输出格式与平台适配 | Integration |
| studio | Designer 工作台能力 | Presentation |
| ui | 可复用界面组件 | Presentation |

### 6.1 color 与 color-engine

`color` 应以稳定的色彩基础能力为核心。

`color-engine` 应承担需要组合多个基础计算能力的处理流程。

二者不应共同维护重复的色彩空间转换和属性计算实现。

### 6.2 palette 与 palette-engine

`palette` 应拥有 Palette 的领域定义和基础契约。

`palette-engine` 负责候选生成、分析、优化等算法。

Palette 不应依赖具体候选评分算法。

### 6.3 theme 与 theme-engine

`theme` 定义 Theme 的领域结构。

`theme-engine` 负责根据 Palette、Semantic Tokens 和设计约束构建主题。

主题领域对象不应直接依赖 Designer Studio。

### 6.4 semantic 与 semantic-engine

`semantic` 定义语义角色及其领域含义。

`semantic-engine` 负责语义候选生成、语义约束处理和评价。

语义规则必须区分：

- 硬性约束；
- 软性偏好；
- 评价指标。

不得把三者混合为不可追踪的隐式评分规则。

### 6.5 validation

验证模块应逐步明确不同验证类别：

- 色彩数值合法性；
- 色域合法性；
- 语义约束；
- 层次结构约束；
- 色彩关系约束；
- 无障碍要求；
- 主题一致性。

验证结果应具有结构化表达，不能只返回布尔值或 Toast 消息。

### 6.6 export

Export 负责将内部设计结果转换为外部格式。

不得在导出模块中重新定义主题生成逻辑。

## 7. 依赖方向约束

### 7.1 基本规则

依赖方向必须遵循：

- Foundation 不依赖上层领域和应用；
- Domain 不依赖具体 Engine；
- Engine 依赖 Domain 与 Foundation；
- Application 组合 Domain 与 Engine；
- Presentation 依赖 Application 或公开契约；
- Export 依赖稳定的输出契约。

### 7.2 禁止的依赖

禁止：

1. `color` 依赖 `theme-engine`；
2. `palette` 依赖 Designer Studio；
3. `theme` 依赖 React；
4. `semantic` 直接依赖具体 UI 组件；
5. `validation` 通过 UI 状态决定验证规则；
6. 核心领域模型依赖浏览器 DOM；
7. 核心算法依赖本地存储实现；
8. 领域模型直接依赖某个具体导出格式。

### 7.3 循环依赖

所有核心 package 必须避免循环依赖。

如多个模块存在共同概念，应提取到稳定的公共契约或基础领域模块，而不是通过相互引用解决。

## 8. 核心领域模型与算法解耦

### 8.1 领域模型不得绑定算法

例如：

Tonal Structure 应定义层次结构及其属性。

Tonal Structure Engine 才负责：

- 分析跨度；
- 计算分布；
- 估算面积比例；
- 识别层次异常；
- 比较不同层次结构。

领域模型不应因为某个算法发生变化而被迫改变概念含义。

### 8.2 算法可替换

同一领域能力允许存在多种实现策略。

例如：

- 不同色差模型；
- 不同色域映射算法；
- 不同候选生成算法；
- 不同优化策略；
- 不同层次分析方法。

算法实现必须遵循统一的输入输出契约。

### 8.3 评价与算法分离

算法生成的结果不能自行决定其正确性。

评价模块应独立执行必要的约束验证和质量判断。

## 9. 核心计算约束

### 9.1 色彩空间不可被单一化

OKLab / OKLCH 可以作为重要的感知计算基础，但架构不得将所有色彩概念永久绑定在 OKLCH 数值表达上。

必须区分：

- 原始色彩表示；
- 感知分析坐标；
- 设计决策属性；
- 输出设备色彩表示。

### 9.2 转换过程必须可追踪

涉及色彩空间转换、色域映射和精度处理时，应保留必要的转换上下文。

不能在多个模块中重复执行不同精度策略而不声明。

### 9.3 数值计算与设计判断分离

数值计算结果是设计判断的证据之一，不等于完整设计判断。

例如：

- Delta E 较小不等于两个颜色在所有界面场景中都不可区分；
- 对比度达标不等于视觉层次合理；
- 色相协调不等于语义适合；
- 色域合法不等于设计质量优秀。

## 10. 数据契约约束

### 10.1 稳定契约

跨 package 传递的数据必须具有明确契约。

主要契约包括：

- Color；
- Color Attributes；
- Tonal Structure；
- Color Relationship；
- Style Profile；
- Palette；
- Theme；
- Semantic Token；
- Analysis Result；
- Evaluation Result。

### 10.2 领域对象与传输对象分离

不得因为 JSON 序列化方便而将传输结构直接作为所有领域行为的载体。

领域对象应优先表达业务含义。

传输对象负责外部数据交换。

### 10.3 结果对象包含解释信息

分析、优化和评价结果应根据场景包含：

- 结果；
- 依据；
- 使用的策略；
- 约束；
- 警告；
- 诊断信息；
- 可追溯来源。

不要求每一个底层数值函数都返回完整解释对象。

## 11. 确定性与可重复性

核心算法在相同输入、相同配置和相同版本条件下，应尽可能产生相同结果。

如果算法使用随机搜索或随机采样，应支持明确的随机种子或可复现执行机制。

算法结果应能够关联：

- 算法标识；
- 算法版本；
- 参数配置；
- 输入摘要；
- 约束条件；
- 执行结果。

不能保证确定性的算法必须明确说明其非确定性来源。

## 12. 扩展性约束

架构必须允许以下扩展，而不需要重写核心领域模型：

1. 新增色彩空间；
2. 新增色域；
3. 新增感知评价指标；
4. 新增层次分析方法；
5. 新增色彩关系策略；
6. 新增风格特征；
7. 新增 Palette 生成策略；
8. 新增语义角色；
9. 新增 Theme 输出格式；
10. 新增 Designer 可视化工具。

扩展点必须建立在稳定契约上。

不应为了假设性的未来需求而过早引入复杂插件框架。

## 13. UI 与核心引擎隔离

核心计算和领域模型不得依赖：

- React；
- Zustand；
- Radix UI；
- Tailwind CSS；
- Three.js；
- 浏览器 DOM；
- 特定页面组件。

Designer Studio 可以依赖核心能力，但核心能力不得反向依赖 Designer Studio。

UI 状态、用户交互状态和领域对象状态必须明确区分。

## 14. 错误处理与诊断

核心引擎必须区分：

- Invalid Input；
- Unsupported Color Space；
- Out of Gamut；
- Constraint Violation；
- Optimization Failure；
- Evaluation Failure；
- Unsupported Operation。

错误结果应包含稳定的错误标识和必要上下文。

不应使用异常机制代替所有正常的领域失败结果。

对于可预期的约束违反，应优先提供结构化诊断。

## 15. 架构决策审查

以下变更必须进行架构审查：

- 新增核心 package；
- 修改核心 package 的依赖方向；
- 修改核心领域模型；
- 改变公共 API；
- 引入新的色彩空间抽象；
- 改变主题生成主流程；
- 改变分析、生成和评价之间的职责；
- 引入新的持久化机制；
- 引入新的扩展机制；
- 修改核心计算的确定性策略。

审查至少包含：

1. 变更目的；
2. 影响范围；
3. 现有职责是否可以承载；
4. 是否造成重复抽象；
5. 是否违反依赖方向；
6. 是否影响公共契约；
7. 是否需要迁移；
8. 是否需要 ADR。

## 16. 当前架构演进策略

CUS 不要求立即重写现有 package。

采用渐进式架构治理：

### 阶段一：现有边界确认

- 梳理每个 package 的实际职责；
- 识别重复实现；
- 识别跨层依赖；
- 识别 UI 中的领域逻辑；
- 识别未被正式建模的核心概念。

### 阶段二：领域模型补齐

优先明确：

- Color Attributes；
- Tonal Structure；
- Color Relationships；
- Style Profile；
- Palette；
- Theme；
- Semantic Tokens。

### 阶段三：引擎职责重整

明确分析、生成、优化和评价之间的边界。

逐步消除跨 package 的重复算法和隐式职责。

### 阶段四：应用工作流统一

形成稳定的设计工作流入口，减少 Designer 对底层实现细节的直接依赖。

### 阶段五：工程治理完善

建立依赖检查、契约测试、算法基准、质量回归和版本治理机制。

## 17. 架构验收标准

### 17.1 分层验收

- 五个逻辑层次具有明确职责；
- 核心领域模型不依赖 UI；
- Domain 不依赖具体算法实现；
- Application 不重复实现基础计算；
- Export 不承担主题生成职责。

### 17.2 领域验收

- Color Attributes 独立表达颜色属性；
- Tonal Structure 独立表达视觉层次；
- Color Relationships 独立表达颜色关系；
- Style Profile 独立表达风格特征；
- Palette 与 Theme 具有清晰边界。

### 17.3 引擎验收

- 分析与生成分离；
- 生成与评价分离；
- 约束与偏好分离；
- 算法可替换；
- 关键结果可追溯。

### 17.4 工程验收

- 核心 package 不存在循环依赖；
- 核心 package 不依赖 UI 框架；
- 公共契约具有稳定定义；
- 重要架构决策具有记录；
- 关键领域能力具有测试覆盖。

## 18. 相关规范

- CUS-00-01 产品定位与核心设计原则规范
- CUS-00-02 正式规范文档体系与编写标准
- CUS-00-04 核心术语与领域概念词典
- CUS-01 系列：色彩科学与感知基础
- CUS-02 系列：层次结构体系
- CUS-03 系列：色彩关系与风格体系
- CUS-04 系列：色彩智能分析与生成引擎
- CUS-05 系列：主题与设计令牌体系
- CUS-08 系列：工程架构与发布治理

---

## 19. 规范结论

CUS 的架构中心是色彩理解领域模型，而不是某一个色彩空间、调色算法或 UI 工作台。

色彩科学提供计算基础，领域模型表达设计知识，智能引擎完成分析与推导，应用层组织完整工作流，展示层提供交互和交付。

整个架构必须始终保持：

**Color Science → Color Understanding → Design Intelligence → Design System → Design Experience**

这条能力链路的完整性。

架构演进应优先补齐领域表达能力，而不是通过增加算法数量或 package 数量来制造表面上的复杂度。

**Architecture must preserve the meaning of color, not merely process its values.**