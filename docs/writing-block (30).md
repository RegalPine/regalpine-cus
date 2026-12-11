# CUS-06-04 视觉回归与主题稳定性规范

- **规范编号**：CUS-06-04
- **规范名称**：视觉回归与主题稳定性规范
- **所属系列**：CUS-06 Quality Evaluation & Validation
- **版本**：v1.0.0
- **状态**：Proposed
- **规范级别**：正式技术规范
- **适用范围**：色彩系统、Theme、Design Tokens、UI 组件、页面及设计系统的视觉回归与跨主题稳定性验证

---

## 1. 目的与范围

### 1.1 目的

建立 CUS 的视觉回归测试与主题稳定性验证体系，使系统能够识别色彩设计、色调结构、语义令牌、主题映射和渲染实现发生变化时，对最终视觉结果造成的影响。

本规范重点解决以下问题：

1. 如何建立可信、可追溯的视觉参考基线。
2. 如何区分有意设计变更与意外视觉回归。
3. 如何从像素、感知、色彩、色调、关系和语义等多个层次比较视觉变化。
4. 如何验证 Light、Dark、High Contrast 等主题模式之间的稳定性。
5. 如何定位变化来源，并分析设计令牌和组件之间的影响传播。
6. 如何将视觉回归验证纳入自动化测试和持续集成流程。
7. 如何治理基线，避免未经审核的视觉变化被自动接受。

### 1.2 核心原则

冻结以下设计原则：

| 原则 | 规范要求 |
|---|---|
| 多层次比较 | 不以单一像素差异作为最终判定依据 |
| 语义优先 | 识别变化是否破坏设计意图和语义关系 |
| 基线可信 | 参考基线必须具备来源、环境和审批记录 |
| 确定性 | 相同输入和受控环境应产生可重复结果 |
| 变化可解释 | 每项重要差异必须能够关联到具体证据 |
| 禁止静默更新 | 不允许测试失败后自动覆盖正式基线 |
| 跨主题稳定 | 关注语义和关系连续性，不要求不同主题像素相同 |
| 约束不可掩盖 | 不允许使用全局容差或掩码隐藏真实缺陷 |

### 1.3 非目标

本规范不负责：

- 替代 CUS-06-01 的色彩设计质量评价。
- 替代 CUS-06-02 的色调与关系一致性验证。
- 替代 CUS-06-03 的可访问性与对比度验证。
- 定义具体 UI 组件的业务行为。
- 规定某一种截图工具或浏览器自动化框架。
- 自动决定所有视觉变化是否符合设计意图。

---

## 2. 核心概念与边界

### 2.1 视觉回归测试

Visual Regression Testing 是对两个或多个视觉状态进行系统比较，识别由代码、设计、配置、资源或运行环境变化造成的视觉差异。

视觉变化不等于视觉回归。

例如：

- 修改品牌主色可能是预期的设计升级。
- 修改中性色映射导致正文对比度降低，可能是视觉回归。
- 浏览器字体渲染差异可能是环境噪声。
- Dark Mode 中的语义色彩关系发生反转，可能是主题稳定性缺陷。

因此，视觉回归测试必须结合变化来源、比较上下文和设计约束进行判定。

### 2.2 与其他质量能力的边界

| 能力 | 核心问题 | 主要输出 |
|---|---|---|
| 质量评价 | 当前设计质量如何？ | 质量评价结果 |
| 一致性验证 | 是否满足预期色调与关系约束？ | 一致性验证结果 |
| 可访问性验证 | 是否满足可访问性要求？ | 可访问性验证结果 |
| 视觉回归 | 相对于参考状态发生了什么变化？ | 视觉差异与回归报告 |
| 主题稳定性 | 不同主题和运行上下文是否保持关键设计意图？ | 主题稳定性结果 |

这些能力可以组合使用，但不得将它们合并成一个不可解释的视觉评分。

### 2.3 视觉参考基线

Visual Baseline 是经过审核和批准的参考视觉状态。

基线不仅包含截图，还必须包含足以重现截图的上下文信息。

### 2.4 主题稳定性

Theme Stability 指一个设计系统在不同主题、模式、组件状态和显示环境下，仍能维持预期的：

- 语义表达；
- 视觉层级；
- 色调结构；
- 色彩关系；
- 交互状态区分；
- 可访问性约束；
- 品牌识别特征。

主题稳定性不意味着不同主题之间具有相同的 RGB、OKLCH 数值或像素分布。

---

## 3. 视觉回归测试对象

### 3.1 测试对象分层

| 层级 | 测试对象 | 典型验证内容 |
|---|---|---|
| L1 | Color | 单色及颜色属性变化 |
| L2 | Palette | 调色板关系和分布 |
| L3 | Design Token | 语义令牌及其映射 |
| L4 | Component | 组件及交互状态 |
| L5 | Page | 页面整体视觉结构 |
| L6 | Theme | 主题定义及主题映射 |
| L7 | Design System | 跨组件、跨页面系统级变化 |

测试对象必须声明自身所属层级，允许多个层级组合验证。

### 3.2 测试上下文

每次视觉回归任务至少应记录：

- 测试对象标识；
- 设计系统版本；
- Theme ID；
- Theme Mode；
- 组件状态；
- 视口宽度和高度；
- 设备像素比；
- 浏览器名称及版本；
- 渲染引擎版本；
- 操作系统；
- 字体及字体版本；
- 语言与区域设置；
- 色彩配置文件；
- 应用程序版本；
- 源代码提交标识；
- 资源版本；
- 渲染时间；
- 截图捕获配置。

上下文不完整时，必须降低比较结论的可信度，不得将不可比较的数据直接认定为回归。

---

## 4. 视觉快照与基线管理

### 4.1 快照模型

Visual Snapshot 是一次完整的视觉捕获结果。

其组成包括：

1. 原始图像。
2. 归一化图像。
3. 渲染环境描述。
4. 测试对象描述。
5. Theme 和 Mode 信息。
6. 色彩及色调分析数据。
7. 语义令牌快照。
8. 捕获时间与来源标识。
9. 文件校验信息。

### 4.2 基线生命周期

基线生命周期：

`Draft → Review → Approved → Active → Deprecated → Archived`

状态定义：

| 状态 | 说明 |
|---|---|
| Draft | 新生成，尚未审核 |
| Review | 等待人工或规则审核 |
| Approved | 已获得正式批准 |
| Active | 当前测试使用的正式基线 |
| Deprecated | 不再推荐使用 |
| Archived | 历史归档，不再参与默认比较 |

只有 Approved 状态的基线才允许进入 Active。

### 4.3 基线不可变性

正式基线必须遵守以下要求：

- 已批准基线不得原地覆盖。
- 新基线必须生成新的版本标识。
- 必须保留原始截图和元数据。
- 必须保留批准人、批准时间和变更原因。
- 必须能够追溯到对应的代码提交和设计版本。
- 基线替换必须有明确的版本迁移记录。

禁止以下行为：

- 测试失败后自动更新基线。
- 直接删除历史基线。
- 修改截图而不更新校验信息。
- 将环境变化产生的截图直接作为新基线。
- 通过降低全局比较阈值掩盖真实变化。

### 4.4 基线版本

建议采用以下标识：

`{targetId}/{themeId}/{mode}/{viewport}/{baselineVersion}`

基线版本还应记录：

- Baseline ID；
- Parent Baseline ID；
- Source Commit；
- Design System Version；
- Approval Record；
- Comparison Policy Version。

---

## 5. 渲染确定性与环境归一化

### 5.1 确定性目标

视觉回归需要尽可能减少环境噪声。

在相同输入、相同渲染环境和相同配置下，应获得可重复的渲染结果。

但是，不同平台和渲染引擎不一定能够达到像素级完全一致。

因此必须区分：

- Rendering Determinism：相同环境下的确定性。
- Cross-Environment Comparability：不同环境之间的可比较性。

### 5.2 环境控制

建议固定：

- 浏览器和渲染引擎版本；
- 操作系统镜像；
- 字体文件及字体加载状态；
- 视口尺寸；
- DPR；
- 语言和区域设置；
- 动画状态；
- 时间和随机数据；
- 网络资源加载状态；
- 图片解码完成状态；
- 页面滚动位置；
- 浏览器缩放比例。

### 5.3 环境归一化

归一化允许处理不会改变设计语义的环境差异，例如：

- 截图尺寸对齐；
- 已知的非语义边缘抗锯齿差异；
- 明确声明的时间戳区域；
- 测试数据中的动态内容；
- 特定渲染环境中的字体栅格化差异。

归一化不得：

- 任意改变颜色；
- 自动调整图像亮度；
- 自动拉伸图像以消除布局差异；
- 将显著色彩变化归一化掉；
- 将主题差异转换成不可见差异。

所有归一化操作必须可配置、可审计、可复现。

### 5.4 动态内容控制

对于动画、视频、时间、随机数、实时数据等内容，应采用：

1. 固定测试数据；
2. 固定时间；
3. 冻结动画；
4. 指定捕获帧；
5. 明确声明动态区域；
6. 必要时进行多帧比较。

动态区域不得成为默认忽略区域。

---

## 6. 多层次视觉比较模型

CUS 不采用单一图像差异算法作为视觉回归的最终判定依据。

定义视觉比较向量：

`V = (P, Q, R, C, T, G, S, A, E)`

其中：

| 符号 | 比较维度 |
|---|---|
| P | Pixel Difference |
| Q | Perceptual Difference |
| R | Region Difference |
| C | Color Difference |
| T | Tonal Structure Difference |
| G | Color Relationship Graph Difference |
| S | Semantic Token Difference |
| A | Accessibility Difference |
| E | Environment and Rendering Difference |

### 6.1 像素级差异

Pixel Difference 用于识别图像像素变化。

支持：

- Exact Pixel Diff；
- Threshold Pixel Diff；
- Anti-aliasing-aware Diff；
- Alpha-aware Diff。

基础绝对差异：

`D(x,y,c) = |I₁(x,y,c) - I₂(x,y,c)|`

像素差异可用于定位，但不能独立决定设计质量。

### 6.2 感知级差异

Perceptual Difference 用于衡量图像在视觉感知层面的差异。

允许使用：

- SSIM；
- MS-SSIM；
- 感知特征距离；
- 基于适当颜色表示的感知差异。

规范要求：

- SSIM 不得作为唯一判断依据。
- 不同感知指标必须声明算法版本。
- 不得将感知图像指标直接解释为颜色色差。
- 必须考虑指标对局部缺陷的敏感程度。
- 必须保留原始图像差异证据。

### 6.3 区域级差异

Region Difference 将图像拆分为具有明确意义的区域。

例如：

- Navigation；
- Header；
- Content；
- Sidebar；
- Footer；
- Dialog；
- Button；
- Form；
- Data Visualization。

区域可以通过 DOM、组件标识、设计区域或人工配置建立。

每个区域应具有独立的比较策略。

### 6.4 色彩属性差异

Color Difference 比较颜色属性变化。

支持：

- RGB；
- HSL/HSV；
- CIELAB；
- OKLab；
- OKLCH。

必须遵守 CUS-01-02 的颜色空间转换规范。

禁止直接比较不同颜色空间中的数值。

颜色差异至少应包含：

- 原始颜色；
- 目标颜色；
- 颜色空间；
- 转换路径；
- 属性差值；
- 色域状态；
- 计算方法及版本。

### 6.5 色调结构差异

Tonal Structure Difference 应复用 CUS-02 的色调结构模型。

至少比较：

1. Tonal Range；
2. Tonal Distribution；
3. Tonal Proportion；
4. Tonal Hierarchy；
5. Visual Emphasis；
6. Foreground/Background Structure。

不得仅以平均明度变化代替完整的色调结构分析。

### 6.6 色彩关系图差异

将色彩关系表示为图：

`G = (V, E, H)`

其中：

- V：颜色节点；
- E：颜色之间的关系边；
- H：关系约束及上下文。

比较内容：

- 节点新增和删除；
- 关系新增和删除；
- 关系方向变化；
- 关系强度变化；
- 关系冲突；
- 关系约束违反；
- 跨组件关系变化。

关系变化必须结合语义角色解释。

### 6.7 语义令牌差异

Semantic Token Difference 比较设计系统中的语义令牌变化。

例如：

- `color.text.primary`；
- `color.text.secondary`；
- `color.surface.default`；
- `color.surface.elevated`；
- `color.border.subtle`；
- `color.action.primary`；
- `color.status.success`。

比较内容：

- Token 新增；
- Token 删除；
- Token 值变化；
- Token 引用变化；
- Token 语义角色变化；
- Token 主题映射变化；
- Token 依赖关系变化。

令牌值相同不代表语义关系相同；令牌值不同也不必然意味着设计缺陷。

### 6.8 可访问性差异

视觉变化必须能够关联 CUS-06-03 的验证结果。

重点检测：

- 正文对比度下降；
- 非文本对比度下降；
- 文字与背景关系变化；
- Focus Indicator 可见性变化；
- 状态区分能力变化；
- 仅依赖颜色传递信息的问题。

可访问性硬约束失败不能被图像相似度较高的结果抵消。

### 6.9 渲染与色域差异

需要区分：

- Token 色值变化；
- 颜色空间转换变化；
- 色域映射变化；
- Alpha 合成变化；
- 浏览器颜色管理变化；
- 实际显示结果变化。

对于超出目标色域的颜色，应记录色域映射前后的结果。

不得将不同设备或渲染环境的颜色差异简单归因于设计变更。

---

## 7. 特殊图像内容处理

### 7.1 Alpha 与透明度

透明颜色必须结合实际背景进行比较。

比较时应记录：

- 前景色；
- Alpha；
- 背景色；
- 合成顺序；
- 合成颜色空间；
- 合成结果。

不得将透明颜色与不透明颜色直接比较并据此得出视觉等价结论。

### 7.2 渐变

渐变比较应关注：

- 起止颜色；
- 中间色标；
- 色标位置；
- 插值颜色空间；
- 插值方法；
- 渐变方向；
- 渐变范围；
- 局部过渡差异。

平均颜色不能代表渐变一致性。

### 7.3 图片背景

图片背景需要结合：

- 图片资源版本；
- 图片尺寸；
- 裁剪策略；
- 透明度；
- 遮罩；
- 叠加颜色；
- 背景混合模式。

如果图片资源发生变化，应将资源差异与色彩系统差异分别报告。

### 7.4 字体与抗锯齿

字体差异可能引发大面积像素变化。

必须记录字体及其版本。

在环境允许的情况下，优先使用固定字体资源和固定渲染环境。

不得通过过度放宽像素阈值来掩盖文字布局、字重、颜色或可读性变化。

### 7.5 动画

动画测试必须声明：

- 时间起点；
- 捕获帧；
- 帧率；
- 动画状态；
- 关键帧；
- 是否允许时间连续性比较。

对色彩动画和状态过渡，应支持多帧验证，而不是只验证初始状态。

---

## 8. 比较策略与阈值治理

### 8.1 比较策略

Comparison Policy 应支持按对象、区域、语义角色和主题配置。

例如：

| 对象 | 比较策略 |
|---|---|
| 品牌标识 | 严格像素与资源校验 |
| 正文文字 | 颜色、布局、对比度联合比较 |
| 背景区域 | 感知差异与色调结构比较 |
| 按钮 | 语义色彩、交互状态和对比度比较 |
| 渐变背景 | 色标、插值与局部视觉差异 |
| 图表 | 数据语义、系列颜色及区分能力 |
| 动态区域 | 固定数据或显式掩码 |

### 8.2 阈值分层

阈值至少分为：

- Pixel Threshold；
- Perceptual Threshold；
- Region Threshold；
- Color Difference Threshold；
- Tonal Deviation Threshold；
- Relationship Deviation Threshold；
- Semantic Change Policy；
- Accessibility Hard Constraint。

阈值必须有明确适用范围和版本。

### 8.3 禁止全局阈值掩盖缺陷

不允许通过一个全局差异百分比决定所有测试对象是否通过。

例如，页面整体仅有 0.5% 的像素变化，也可能包含关键按钮文字完全不可读的缺陷。

因此：

- 关键语义区域应单独判定；
- 可访问性约束独立判定；
- 重要色彩关系独立判定；
- 局部缺陷不能被页面整体平均值抵消。

### 8.4 区域掩码

Region Mask 用于声明特定区域不参与某类比较。

掩码必须包含：

- Mask ID；
- 所属测试对象；
- 区域定义；
- 忽略原因；
- 忽略的比较维度；
- 创建者；
- 创建时间；
- 到期时间；
- 审批记录。

掩码只影响明确声明的比较维度。

禁止：

- 无理由的整页掩码；
- 无限期动态区域掩码；
- 将可访问性检测排除在外；
- 通过扩大掩码范围规避测试失败。

---

## 9. 变化分类与回归判定

### 9.1 变化分类

每次比较必须形成一个或多个变化分类。

| 分类 | 定义 |
|---|---|
| Expected Change | 已声明且符合设计意图的变化 |
| Approved Change | 已经过正式审核的变化 |
| Unexpected Regression | 未预期且破坏设计约束的变化 |
| Environment Noise | 由渲染环境造成的非设计性变化 |
| Inconclusive | 证据不足，无法确定变化性质 |
| Improvement | 经评价确认的质量改善 |
| Trade-off | 某些质量维度改善，同时其他维度退化 |

### 9.2 回归严重程度

建议采用以下等级：

| 等级 | 名称 | 判定依据 |
|---|---|---|
| S0 | Critical | 核心语义失效、严重可访问性问题或关键品牌系统破坏 |
| S1 | High | 关键视觉层级、色彩关系或重要组件明显退化 |
| S2 | Medium | 局部组件或页面视觉质量出现显著退化 |
| S3 | Low | 影响有限且不破坏主要设计意图 |
| S4 | Informational | 非缺陷变化或仅需记录的差异 |

严重程度必须结合影响范围、语义重要性、可访问性和用户可见程度综合判断。

### 9.3 变化判定

回归判定应综合：

1. 变化是否符合预期；
2. 是否存在批准记录；
3. 是否违反硬约束；
4. 是否破坏色调结构；
5. 是否改变重要色彩关系；
6. 是否影响语义令牌；
7. 是否影响跨主题稳定性；
8. 是否属于环境噪声；
9. 证据是否充分。

不得直接采用以下逻辑：

`Pixel Difference > Threshold → Regression`

应采用：

`Observed Difference + Context + Constraints + Evidence → Regression Classification`

---

## 10. 主题稳定性验证

### 10.1 主题模式

至少支持：

- Light；
- Dark；
- High Contrast；
- Custom Theme。

允许未来扩展其他主题模式。

### 10.2 稳定性验证维度

| 维度 | 验证目标 |
|---|---|
| Semantic Stability | 语义角色保持一致 |
| Tonal Stability | 视觉层级与色调结构保持预期 |
| Relationship Stability | 关键颜色关系保持合理 |
| Hierarchy Stability | 内容和交互层级保持清晰 |
| Interaction Stability | 状态之间具有足够区分 |
| Accessibility Stability | 不因主题切换破坏可访问性 |
| Brand Stability | 品牌识别特征保持一致 |
| Responsive Stability | 不同视口下设计意图保持合理 |

### 10.3 主题稳定性不等于数值相同

例如：

Light Mode：

- 主文字采用深色；
- 背景采用浅色；
- 主要层级依靠深浅对比建立。

Dark Mode：

- 主文字采用浅色；
- 背景采用深色；
- 主要层级依靠反向明度结构建立。

两者的颜色数值可能明显不同，但可以保持相同的语义角色和视觉层级。

因此，主题稳定性重点比较：

- 角色映射；
- 关系方向；
- 层级关系；
- 交互状态；
- 语义表达；
- 可访问性约束。

### 10.4 跨模式验证矩阵

建议构建：

`Theme × Component × State × Viewport`

例如：

| Theme | Component | State | Viewport |
|---|---|---|---|
| Light | Button | Default | Desktop |
| Light | Button | Hover | Desktop |
| Light | Button | Disabled | Desktop |
| Dark | Button | Default | Desktop |
| Dark | Button | Hover | Desktop |
| Dark | Button | Disabled | Desktop |
| High Contrast | Button | Default | Desktop |

不能仅验证每个主题的默认状态。

### 10.5 主题稳定性结果

主题稳定性验证必须输出：

- 稳定维度；
- 不稳定维度；
- 受影响主题；
- 受影响组件；
- 受影响状态；
- 受影响视口；
- 关系变化；
- 语义变化；
- 可访问性变化；
- 证据及置信度。

---

## 11. 影响分析与根因定位

### 11.1 令牌依赖图

设计令牌应建立依赖关系图：

`Token → Alias → Semantic Token → Component → Page → Theme`

当上游令牌发生变化时，系统应能够识别潜在影响范围。

### 11.2 影响分析

至少支持：

- 直接依赖；
- 间接依赖；
- 受影响组件；
- 受影响页面；
- 受影响主题；
- 受影响模式；
- 受影响交互状态；
- 受影响可访问性规则。

### 11.3 根因关联

回归发现应尽可能关联：

- 代码提交；
- Token 变更；
- Theme 变更；
- 色彩算法变更；
- 组件样式变更；
- 字体或资源变更；
- 渲染环境变化；
- 基线版本变化。

根因分析可以提供候选原因，但不能在缺乏证据时将相关性直接认定为因果关系。

---

## 12. 核心领域模型

### 12.1 VisualRegressionRequest

```ts
interface VisualRegressionRequest {
  id: string;
  targets: VisualTestTarget[];
  environment: RenderEnvironment;
  baseline: BaselineReference;
  policy: ComparisonPolicy;
  themeMatrix?: ThemeTestMatrix;
  captureOptions: CaptureOptions;
}
```

### 12.2 RenderEnvironment

```ts
interface RenderEnvironment {
  browser: {
    name: string;
    version: string;
    engine: string;
    engineVersion: string;
  };

  platform: {
    os: string;
    version?: string;
    architecture?: string;
  };

  viewport: {
    width: number;
    height: number;
    devicePixelRatio: number;
  };

  typography: {
    fontFamilies: string[];
    fontVersions?: Record<string, string>;
  };

  locale: string;
  colorProfile: string;
  applicationVersion: string;
  sourceCommit: string;
}
```

### 12.3 VisualSnapshot

```ts
interface VisualSnapshot {
  id: string;
  targetId: string;

  image: {
    originalUri: string;
    normalizedUri?: string;
    width: number;
    height: number;
    format: string;
    checksum: string;
  };

  context: {
    themeId: string;
    mode: string;
    componentState?: string;
    viewportId: string;
  };

  environment: RenderEnvironment;

  semanticSnapshot?: SemanticSnapshot;
  tonalSnapshot?: TonalSnapshot;
  relationshipSnapshot?: RelationshipGraph;

  capturedAt: string;
}
```

### 12.4 BaselineReference

```ts
interface BaselineReference {
  baselineId: string;
  targetId: string;
  version: string;
  status: BaselineStatus;

  sourceCommit: string;
  designSystemVersion: string;
  policyVersion: string;

  snapshotId: string;
  approvedBy?: string;
  approvedAt?: string;
}
```

### 12.5 ComparisonPolicy

```ts
interface ComparisonPolicy {
  id: string;
  version: string;

  metrics: ComparisonMetricPolicy[];

  regions?: RegionPolicy[];
  masks?: RegionMask[];

  hardConstraints: string[];
  thresholds: ComparisonThresholds;

  environmentPolicy: {
    requireExactMatch: boolean;
    allowedDifferences: string[];
  };
}
```

### 12.6 RegionMask

```ts
interface RegionMask {
  id: string;
  targetId: string;

  region: {
    type: "selector" | "coordinate" | "component";
    value: string;
  };

  excludedMetrics: string[];

  reason: string;
  createdBy: string;
  createdAt: string;
  expiresAt?: string;

  approvalRequired: boolean;
  approvedBy?: string;
}
```

### 12.7 DiffMetricResult

```ts
interface DiffMetricResult {
  metricId: string;
  metricVersion: string;

  scope: {
    targetId: string;
    regionId?: string;
  };

  value: number | string;
  threshold?: number;

  status:
    | "pass"
    | "fail"
    | "warning"
    | "inconclusive"
    | "not_applicable";

  evidence: string[];
}
```

### 12.8 RegressionFinding

```ts
interface RegressionFinding {
  id: string;

  classification:
    | "expected_change"
    | "approved_change"
    | "unexpected_regression"
    | "environment_noise"
    | "inconclusive"
    | "improvement"
    | "trade_off";

  severity: "S0" | "S1" | "S2" | "S3" | "S4";

  affectedTargets: string[];
  affectedThemes: string[];
  affectedTokens: string[];

  violatedConstraints: string[];
  possibleRootCauses: string[];

  evidence: string[];
  confidence: number;
}
```

### 12.9 ThemeStabilityResult

```ts
interface ThemeStabilityResult {
  id: string;
  themeIds: string[];

  dimensions: {
    semantic: ValidationStatus;
    tonal: ValidationStatus;
    relationship: ValidationStatus;
    hierarchy: ValidationStatus;
    interaction: ValidationStatus;
    accessibility: ValidationStatus;
    brand: ValidationStatus;
    responsive: ValidationStatus;
  };

  findings: string[];
  evidence: string[];
}
```

### 12.10 BaselineApproval

```ts
interface BaselineApproval {
  id: string;
  baselineId: string;

  reviewer: string;
  decision: "approved" | "rejected";

  reason: string;
  reviewedAt: string;

  policyVersion: string;
  evidenceReferences: string[];
}
```

### 12.11 RegressionReport

```ts
interface RegressionReport {
  id: string;
  requestId: string;

  baselineId: string;
  candidateSnapshotIds: string[];

  metrics: DiffMetricResult[];
  findings: RegressionFinding[];

  themeStability?: ThemeStabilityResult;

  overallStatus:
    | "pass"
    | "fail"
    | "warning"
    | "inconclusive";

  generatedAt: string;
}
```

---

## 13. 核心服务接口

### 13.1 RenderCaptureService

职责：

- 捕获视觉快照；
- 固定渲染上下文；
- 管理测试状态；
- 生成快照元数据；
- 支持多主题和多视口捕获。

### 13.2 SnapshotNormalizer

职责：

- 图像尺寸归一化；
- 环境差异处理；
- 动态区域处理；
- Alpha 处理；
- 归一化过程记录。

### 13.3 VisualDiffEngine

职责：

- 像素差异；
- 感知差异；
- 区域差异；
- 图像差异证据生成。

### 13.4 SemanticDiffEngine

职责：

- Token 差异；
- 色彩属性差异；
- 色调结构差异；
- 色彩关系图差异；
- 主题语义差异。

### 13.5 BaselineRepository

职责：

- 基线存储；
- 版本管理；
- 状态管理；
- 审批记录；
- 历史查询；
- 基线归档。

### 13.6 RegressionAnalyzer

职责：

- 差异整合；
- 变化分类；
- 严重程度判断；
- 根因候选分析；
- 影响范围分析。

### 13.7 ThemeStabilityValidator

职责：

- 跨主题比较；
- 跨模式比较；
- 组件状态比较；
- 响应式稳定性验证；
- 主题语义连续性分析。

### 13.8 ReportBuilder

职责：

- 生成视觉差异报告；
- 生成区域差异报告；
- 生成主题稳定性报告；
- 生成 CI 质量门禁结果；
- 输出证据引用。

---

## 14. CI/CD 集成规范

### 14.1 基本流程

```mermaid
flowchart TD
    A[提交代码或设计变更] --> B[解析测试目标]
    B --> C[加载正式基线]
    C --> D[构建受控渲染环境]
    D --> E[捕获候选快照]
    E --> F[环境与图像归一化]
    F --> G[像素与感知比较]
    G --> H[色彩与色调比较]
    H --> I[语义与关系比较]
    I --> J[可访问性验证]
    J --> K[主题稳定性验证]
    K --> L[回归分类与影响分析]
    L --> M[生成报告]
    M --> N{质量门禁}
    N -->|通过| O[允许继续流水线]
    N -->|失败| P[阻止合并或发布]
    N -->|不确定| Q[人工审核]
```

### 14.2 质量门禁

支持：

- Pull Request Gate；
- Main Branch Gate；
- Release Gate；
- Design Token Change Gate；
- Theme Change Gate。

门禁必须基于明确的策略版本执行。

### 14.3 不确定结果

当环境不一致、基线缺失或证据不足时，应输出 Inconclusive。

不允许默认将 Inconclusive 转换为 Pass。

### 14.4 不稳定测试

对于可能受到环境噪声影响的测试：

- 可以执行有限次数重试；
- 必须保留每次结果；
- 必须记录重试原因；
- 不得仅保留通过的截图；
- 不得将重试成功直接解释为缺陷不存在。

---

## 15. 测试规范

### 15.1 固定测试样本

建立 Golden Visual Corpus，覆盖：

- 基础色彩；
- 中性色体系；
- 品牌色体系；
- 色彩渐变；
- 透明度；
- 色调层级；
- 语义令牌；
- Light/Dark；
- High Contrast；
- 交互状态；
- 响应式视口。

### 15.2 核心测试矩阵

| 测试类别 | 核心测试 |
|---|---|
| Snapshot | 快照完整性与校验 |
| Baseline | 基线版本与审批状态 |
| Pixel Diff | 像素差异准确性 |
| Perceptual Diff | 感知差异稳定性 |
| Color Diff | 颜色空间比较正确性 |
| Tonal Diff | 色调结构变化检测 |
| Relationship Diff | 关系图变化检测 |
| Semantic Diff | 令牌变化检测 |
| Accessibility Diff | 对比度和约束变化 |
| Theme Stability | 跨主题语义稳定性 |
| Region Mask | 掩码范围和权限控制 |
| Environment | 环境差异识别 |
| CI Gate | 门禁结果正确性 |

### 15.3 必须覆盖的异常测试

1. 缺少正式基线。
2. 基线文件校验失败。
3. 基线与候选环境不兼容。
4. 字体未正确加载。
5. 页面截图尺寸发生变化。
6. 透明背景发生变化。
7. 渐变插值方式发生变化。
8. Token 被错误映射。
9. Dark Mode 语义关系反转。
10. 关键区域被错误掩码。
11. 可访问性约束发生退化。
12. 测试结果出现不稳定波动。
13. 基线被未经授权修改。
14. CI 环境与本地环境不一致。

### 15.4 测试数据与算法校准

阈值必须使用固定样本校准。

每次调整算法或阈值时，应比较：

- 误报率；
- 漏报率；
- 重复运行稳定性；
- 不同区域的敏感性；
- 对关键语义变化的检出能力。

不能仅为了降低 CI 失败率而放宽阈值。

---

## 16. 安全与治理

### 16.1 基线权限

建议区分：

- Snapshot Creator；
- Baseline Reviewer；
- Baseline Approver；
- Policy Administrator；
- Release Maintainer。

### 16.2 审计要求

必须记录：

- 基线创建；
- 基线审批；
- 基线激活；
- 基线废弃；
- 比较策略变更；
- 阈值变更；
- 掩码创建和修改；
- 回归结果人工覆盖；
- 门禁例外。

### 16.3 人工覆盖

允许授权人员对自动化结果进行人工分类，但必须：

- 保留原始自动化结论；
- 记录人工判断；
- 提供理由；
- 记录操作者；
- 保留前后状态；
- 不得删除原始证据。

---

## 17. 工程模块映射

建议采用以下模块职责：

| 模块 | 职责 |
|---|---|
| `snapshot` | 视觉快照模型与捕获管理 |
| `render` | 渲染环境与确定性控制 |
| `normalization` | 图像归一化 |
| `pixel-diff` | 像素差异计算 |
| `perceptual-diff` | 感知差异计算 |
| `region-diff` | 区域比较 |
| `color-diff` | 色彩属性比较 |
| `tonal-diff` | 色调结构比较 |
| `relationship-diff` | 色彩关系图比较 |
| `semantic-diff` | 语义令牌比较 |
| `baseline` | 基线版本与生命周期管理 |
| `regression` | 回归分类和根因分析 |
| `theme-stability` | 主题稳定性验证 |
| `report` | 报告生成 |
| `ci-integration` | 持续集成适配 |

这些是逻辑职责边界，不要求在初期全部拆分为独立 npm 包。

工程实现应遵循 CUS-08 的包架构和依赖治理规范。

---

## 18. 分阶段实施建议

### Phase 1：视觉基线基础

实现：

- VisualSnapshot；
- RenderEnvironment；
- BaselineReference；
- BaselineRepository；
- 基线版本管理；
- 基础像素差异；
- 静态差异报告。

验收目标：能够可靠捕获、保存和比较视觉快照。

### Phase 2：多维视觉比较

实现：

- 感知差异；
- 区域差异；
- 色彩属性差异；
- 色调结构差异；
- 关系图差异；
- 语义令牌差异。

验收目标：从图像变化扩展到设计结构变化。

### Phase 3：主题稳定性

实现：

- 多主题矩阵；
- 多模式矩阵；
- 组件状态矩阵；
- 跨视口比较；
- 主题语义连续性；
- 可访问性结果关联。

验收目标：能够验证主题切换是否维持预期设计意图。

### Phase 4：自动化治理

实现：

- CI/CD 门禁；
- 基线审批；
- 掩码治理；
- 回归严重程度；
- 根因与影响分析；
- 审计报告。

验收目标：形成可治理、可追溯的视觉质量控制体系。

---

## 19. 验收标准

本规范对应能力达到以下条件时，方可认定实现符合规范：

- [ ] 每个视觉快照都具备完整上下文。
- [ ] 正式基线具有明确版本和审批记录。
- [ ] 正式基线不可被静默覆盖。
- [ ] 支持至少像素、感知、区域三种图像比较。
- [ ] 支持色彩、色调、关系和语义差异分析。
- [ ] 能够识别环境不兼容。
- [ ] 支持透明度、渐变和动态内容处理。
- [ ] 支持区域级比较策略。
- [ ] 支持具有审批和有效期的区域掩码。
- [ ] 可访问性硬约束不受整体图像相似度抵消。
- [ ] 能够验证 Light、Dark 和 High Contrast 主题。
- [ ] 能够验证组件状态和响应式视口。
- [ ] 支持变化分类和严重程度。
- [ ] 支持令牌依赖影响分析。
- [ ] 支持 CI/CD 质量门禁。
- [ ] 所有人工覆盖操作可审计。
- [ ] 具备固定视觉测试样本和算法校准机制。

---

## 20. 架构决策记录建议

本规范建议建立以下 ADR：

| ADR | 决策主题 |
|---|---|
| CUS-ADR-181 | 视觉快照与参考基线模型 |
| CUS-ADR-182 | 基线版本及不可变治理机制 |
| CUS-ADR-183 | 确定性渲染与环境归一化策略 |
| CUS-ADR-184 | 多层次视觉差异计算架构 |
| CUS-ADR-185 | 感知差异算法及指标选择 |
| CUS-ADR-186 | 区域比较与动态区域掩码 |
| CUS-ADR-187 | 色彩、色调与关系差异模型 |
| CUS-ADR-188 | 语义令牌差异与依赖分析 |
| CUS-ADR-189 | 跨主题稳定性验证模型 |
| CUS-ADR-190 | 回归分类与严重程度模型 |
| CUS-ADR-191 | CI/CD 质量门禁策略 |
| CUS-ADR-192 | 基线审批与审计机制 |

---

## 21. 规范冻结声明

本规范确立以下正式设计约束：

1. 视觉回归不能简化为像素差异比较。
2. 视觉参考基线必须具备版本、上下文和审批记录。
3. 正式基线禁止静默更新。
4. 色彩、色调、关系、语义和可访问性必须纳入视觉回归体系。
5. 主题稳定性以语义和关系连续性为核心，不以颜色数值相同为目标。
6. 区域掩码必须具备范围、理由和治理记录。
7. 环境噪声与设计回归必须分开处理。
8. 自动化结果必须保留证据和可信度。
9. 不确定结果不得默认通过。
10. 视觉回归必须支持跨主题、跨组件状态和跨视口验证。

**核心设计理念：视觉回归不是寻找两张截图之间所有不同的像素，而是识别设计系统发生了什么变化、这些变化是否符合意图，以及它们是否破坏了系统原有的视觉秩序。**