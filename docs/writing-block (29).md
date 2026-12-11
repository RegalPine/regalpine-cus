# CUS-06-03 可访问性与对比度验证规范

- **规范编号**：CUS-06-03
- **规范名称**：可访问性与对比度验证规范
- **英文名称**：Accessibility and Contrast Validation Specification
- **所属系列**：CUS-06 Quality Evaluation & Validation
- **版本**：v1.0.0
- **状态**：Proposed
- **规范性质**：可访问性验证规范 / 对比度计算规范 / 视觉信息验证规范

---

## 1. 规范目的

本规范定义 CUS 对色彩相关可访问性要求进行分析、测量、验证和报告的统一模型。

主要解决：

1. 如何准确计算前景与背景的对比度？
2. 如何验证文本和非文本视觉信息？
3. 如何处理透明颜色、渐变、图片和复杂背景？
4. 如何验证交互状态和焦点指示？
5. 如何判断颜色是否成为唯一的信息表达方式？
6. 如何在 Light、Dark 和 High Contrast Mode 中独立验证？
7. 如何区分颜色对比度合规与完整 UI 可访问性？
8. 如何为每个验证结论保留规范依据和测量证据？

本规范以 WCAG 2.2 为主要规范依据，采用可配置的标准版本和适用政策。

本规范不宣称 CUS 可以仅凭颜色计算覆盖完整的 WCAG 合规性。

## 2. 核心原则

### 2.1 Accessibility Is Contextual

可访问性判断必须绑定：

- 视觉对象；
- 前景与背景；
- 内容类型；
- 字体属性；
- 交互状态；
- 页面结构；
- 适用规范；
- 渲染环境。

同一颜色组合在不同使用情境下可能具有不同的合规要求。

### 2.2 Contrast Is Not Perceptual Lightness Difference

必须严格区分：

| 指标 | 含义 | 用途 |
|---|---|---|
| OKLab L | 感知明度坐标 | 色调分析 |
| ΔL | 感知明度差 | 明度关系分析 |
| Relative Luminance | 相对亮度 | WCAG 对比度 |
| Contrast Ratio | 对比度比值 | WCAG 2.x 对比度判定 |
| APCA Contrast | APCA 对比度模型结果 | 辅助研究与设计评价 |

不得用 OKLab L 差值代替 WCAG 对比度。

### 2.3 Color Accessibility Is Not Full Accessibility

颜色可访问性是视觉可访问性的一部分。

完整可访问性还涉及：

- 键盘操作；
- 语义结构；
- 辅助技术；
- 文本替代；
- 焦点管理；
- 交互行为；
- 内容可理解性。

CUS 的责任是提供颜色及相关视觉信息的验证能力，并与外部完整可访问性测试体系协作。

### 2.4 Normative Compliance 与 Design Guidance 分离

必须区分：

- 正式规范要求；
- 组织内部标准；
- 产品设计政策；
- 经验性建议；
- 实验性指标。

只有正式规范规则可以形成对应规范版本下的正式合规结论。

---

## 3. 验证范围

### 3.1 支持的验证对象

- 普通文本；
- 大文本；
- 文本背景；
- 图标；
- 控件边界；
- 焦点指示；
- 输入框；
- 按钮；
- 图表；
- 状态标识；
- 交互组件；
- 复杂背景上的文字；
- 多模式 Theme；
- 颜色语义系统。

### 3.2 主要规范依据

本规范以以下 WCAG 2.2 成功准则为主要依据：

| 成功准则 | 主题 | 主要验证范围 |
|---|---|---|
| 1.4.1 | Use of Color | 颜色不能成为唯一信息表达方式 |
| 1.4.3 | Contrast (Minimum) | 文本对比度 |
| 1.4.6 | Contrast (Enhanced) | 增强文本对比度，适用时 |
| 1.4.11 | Non-text Contrast | 必要非文本视觉信息对比度 |
| 2.4.7 | Focus Visible | 焦点可见性 |
| 2.4.11 | Focus Not Obscured (Minimum) | 焦点未被完全遮挡的相关要求 |
| 2.4.13 | Focus Appearance | 增强焦点外观，适用时 |

必须注意：

- 2.4.7 不是单纯的颜色对比度规则；
- 2.4.11 涉及焦点遮挡，而非颜色对比度；
- 2.4.13 属于 WCAG 2.2 AAA 成功准则，不能与 AA 要求混为一谈；
- 每条规则必须记录其适用条件和规范版本。

### 3.3 规范版本管理

```typescript
interface AccessibilityStandardReference {
  standard: "WCAG";

  version: "2.0" | "2.1" | "2.2";

  level: "A" | "AA" | "AAA";

  criterionId: string;

  sourceReference: string;
}
```

标准版本不能只保留在系统全局配置中。

每次正式验证必须记录使用的规范版本。

---

## 4. Accessibility Evaluation Context

### 4.1 上下文模型

```typescript
interface AccessibilityEvaluationContext {
  target: AccessibilityTarget;

  standard: AccessibilityStandardReference;

  foreground?: ColorValue;

  background?: BackgroundDefinition;

  textProperties?: TextProperties;

  interactionState?: InteractionState;

  renderingContext: RenderingContext;

  compositionPolicy: CompositionPolicy;

  scope: AccessibilityScope;

  provenance: Provenance;
}
```

### 4.2 Text Properties

```typescript
interface TextProperties {
  fontSize?: number;

  fontWeight?: number;

  isBold?: boolean;

  textCategory:
    | "normal"
    | "large"
    | "unknown";

  isEssential?: boolean;

  isIncidental?: boolean;
}
```

### 4.3 Large Text 判定

按照 WCAG 2.2 1.4.3：

- Large-scale text：至少 18pt；
- Large-scale bold text：至少 14pt。

换算为 CSS 像素时，必须明确 CSS 单位转换和字体实际样式。

不能仅凭视觉上“看起来很大”判定为 Large Text。

### 4.4 背景定义

```typescript
type BackgroundDefinition =
  | {
      type: "solid";
      color: ColorValue;
    }
  | {
      type: "gradient";
      stops: GradientStop[];
    }
  | {
      type: "image";
      source: string;
      samplingPolicy: string;
    }
  | {
      type: "composite";
      layers: BackgroundLayer[];
    }
  | {
      type: "unknown";
    };
```

背景不明确时，不允许输出确定的对比度合规结论。

---

## 5. WCAG 相对亮度与对比度

### 5.1 相对亮度

WCAG 2.x 的相对亮度计算基于线性化 sRGB。

对于一个归一化的 sRGB 通道值 \(C_{sRGB}\)，线性化函数为：

\[
C_{linear} =
\begin{cases}
\frac{C_{sRGB}}{12.92}, &
C_{sRGB}\leq 0.04045\\
\left(\frac{C_{sRGB}+0.055}{1.055}\right)^{2.4}, &
C_{sRGB}>0.04045
\end{cases}
\]

相对亮度：

\[
L =
0.2126R +
0.7152G +
0.0722B
\]

其中 R、G、B 为线性 sRGB 通道值。

### 5.2 Contrast Ratio

\[
CR =
\frac{L_{lighter}+0.05}
{L_{darker}+0.05}
\]

其中：

- \(L_{lighter}\)：较高相对亮度；
- \(L_{darker}\)：较低相对亮度。

对比度范围为 1:1 至 21:1。

### 5.3 计算约束

1. 必须先转换到 sRGB 的正确计算路径。
2. 必须执行正确的传递函数解码。
3. 不得直接使用编码后的 RGB 值计算相对亮度。
4. 不得使用 OKLab L 替代相对亮度。
5. 不得在未说明条件时使用其他色彩空间的数值直接计算 WCAG 对比度。
6. 计算过程应保留足够精度。
7. 最终判定应基于未提前四舍五入的计算结果。

### 5.4 标准化计算接口

```typescript
interface ContrastCalculationRequest {
  foreground: ColorValue;

  background: ColorValue;

  compositionPolicy: CompositionPolicy;

  algorithmVersion: string;
}

interface ContrastCalculationResult {
  ratio: number;

  foregroundLuminance: number;

  backgroundLuminance: number;

  calculationSpace: "sRGB";

  status: "calculated" | "inconclusive";

  provenance: Provenance;
}
```

---

## 6. 文本对比度验证

### 6.1 WCAG 2.2 AA

根据 1.4.3：

| 文本类型 | 最低对比度 |
|---|---:|
| 普通文本 | 4.5:1 |
| 大文本 | 3:1 |

适用范围和规范中的例外必须由规则定义。

### 6.2 WCAG 2.2 AAA

根据 1.4.6：

| 文本类型 | 最低对比度 |
|---|---:|
| 普通文本 | 7:1 |
| 大文本 | 4.5:1 |

AAA 是增强要求，不应默认作为所有产品的强制标准。

### 6.3 文本验证规则

```typescript
interface TextContrastRule {
  criterion: "1.4.3" | "1.4.6";

  normalTextThreshold: number;

  largeTextThreshold: number;

  applicabilityPolicy: string;

  exceptionPolicy: string;
}
```

### 6.4 文本状态

需要独立处理：

- Default；
- Hover；
- Focus；
- Active；
- Selected；
- Disabled；
- Placeholder；
- Error；
- Success；
- Read-only。

不能因为默认状态通过，就推断所有交互状态都通过。

### 6.5 Disabled Text

某些不可操作的非活动界面组件存在 WCAG 例外。

系统必须判断其适用性，不能将所有 Disabled 文本一律作为普通文本判定，也不能将所有 Disabled 内容默认排除。

### 6.6 Placeholder

Placeholder 是否需要独立满足文本对比度要求，应根据其实际用途、是否传达信息以及适用规范判断。

不能将 Placeholder 统一视为装饰性内容。

---

## 7. 非文本视觉信息验证

### 7.1 验证对象

WCAG 2.2 1.4.11 关注必要的非文本视觉信息，包括：

- 用户界面组件的视觉信息；
- 识别组件及其状态所必需的视觉信息；
- 理解图形对象所必需的视觉信息。

### 7.2 对比度要求

适用对象通常要求与相邻颜色具有至少 3:1 的对比度。

但必须依据具体对象及规范例外进行适用性判断。

### 7.3 验证内容

- 输入框边界；
- 控件轮廓；
- 必要图标；
- 图表关键图形；
- 选中状态；
- 焦点指示；
- 必要的组件状态信息。

### 7.4 非文本验证模型

```typescript
interface NonTextContrastTarget {
  id: string;

  type:
    | "component-boundary"
    | "icon"
    | "state-indicator"
    | "chart-graphic"
    | "focus-indicator"
    | "other";

  foreground: ColorValue;

  adjacentBackgrounds: ColorValue[];

  isRequiredForUnderstanding: boolean;

  applicability: ApplicabilityResult;
}
```

### 7.5 边界与图形

必须识别真正承担识别功能的视觉部分。

例如：

- 输入框边界是必要识别信息时，应验证该边界；
- 装饰性边框不一定属于必须验证的对象；
- 图标内部不同颜色不一定全部需要满足相同规则；
- 图表中的数据系列需要结合信息表达方式判断。

不能对一个组件内所有像素简单执行 3:1 判定。

---

## 8. 透明度与背景合成

### 8.1 基本原则

透明颜色必须先合成，再计算最终有效颜色和对比度。

不能直接对带 Alpha 的原始前景色和背景色计算对比度。

### 8.2 Alpha Compositing

对于简单的不透明背景，标准 Alpha 合成形式为：

\[
C_{out} =
\alpha_f C_f +
(1-\alpha_f)C_b
\]

其中：

- \(C_f\)：前景颜色；
- \(C_b\)：背景颜色；
- \(\alpha_f\)：前景透明度。

对于实际渲染结果，必须明确颜色合成所采用的颜色空间和渲染策略。

### 8.3 合成要求

1. 明确图层顺序；
2. 明确每层透明度；
3. 明确背景不透明度；
4. 明确颜色合成空间；
5. 对最终有效颜色计算相对亮度；
6. 对复杂背景保留采样位置。

### 8.4 复杂合成

支持：

- 多层透明背景；
- 半透明文字或图标；
- 阴影；
- 蒙层；
- 遮罩；
- 背景模糊；
- 渐变叠加；
- 图片与文字混合。

无法可靠重建最终合成结果时，必须返回 Inconclusive。

---

## 9. 渐变、图片与复杂背景

### 9.1 渐变背景

不能只计算渐变起点和终点。

应根据文本或图形实际覆盖区域采样。

### 9.2 图片背景

支持：

- 图片区域采样；
- 文本覆盖区域分析；
- 局部最差对比度；
- 不同视口裁剪；
- 图片缩放与定位；
- 动态图片的不确定性。

### 9.3 最差情况

对于必须持续满足对比度要求的内容，不能只使用平均对比度。

应采用适用区域内的保守判定策略。

建议同时记录：

- 最低有效对比度；
- 代表性对比度；
- 采样分布；
- 低于阈值的区域比例；
- 采样覆盖率。

平均值不能掩盖局部严重失败。

### 9.4 采样策略

```typescript
interface BackgroundSamplingPolicy {
  method:
    | "pixel"
    | "uniform-grid"
    | "adaptive"
    | "region-based";

  targetRegion: string;

  resolution?: number;

  minimumCoverage: number;

  worstCasePolicy:
    | "minimum"
    | "conservative-percentile"
    | "manual-review";
}
```

保守百分位策略属于内部评价策略，不能直接宣称等同于 WCAG 规范定义的通用算法。

---

## 10. Use of Color 验证

### 10.1 核心要求

WCAG 2.2 1.4.1 要求颜色不能成为传达信息、指示操作、提示响应或区分视觉元素的唯一方式。

### 10.2 检查场景

- 错误字段仅使用红色；
- 必填字段仅使用颜色；
- 图表仅通过颜色区分数据系列；
- 链接只通过颜色区分；
- 成功和失败仅通过颜色表达；
- 选中状态仅通过颜色变化表达。

### 10.3 非颜色信号

可结合：

- 文本；
- 图标；
- 形状；
- 边框；
- 纹理；
- 位置；
- 标记；
- 线型；
- 交互反馈。

### 10.4 语义检查模型

```typescript
interface ColorOnlyInformationCheck {
  targetId: string;

  informationType: string;

  colorSignal: boolean;

  alternativeSignals: AlternativeVisualSignal[];

  assessment:
    | "sufficient-alternative"
    | "color-only"
    | "inconclusive";
}
```

这类检查需要结构、语义或人工审查辅助。

仅凭颜色像素无法可靠证明是否存在替代信息表达方式。

---

## 11. Focus 与 Interaction State

### 11.1 验证目标

焦点可见性不是单纯的颜色对比度问题。

需要综合考虑：

- 焦点指示是否存在；
- 是否容易识别；
- 是否与周围内容区分；
- 是否被其他内容遮挡；
- 状态变化是否明确；
- 焦点区域是否符合适用规范。

### 11.2 2.4.7 Focus Visible

应验证键盘焦点是否具有可见指示。

CUS 可以验证相关视觉属性，但不能仅凭截图证明完整键盘交互流程。

### 11.3 2.4.13 Focus Appearance

适用时，应依据 WCAG 2.2 AAA 规则评估焦点指示的面积、变化及对比度等要求。

该规则应独立于 2.4.7 实现，不能把两者合并成一个简单的焦点颜色阈值。

### 11.4 状态验证矩阵

| 状态 | 验证重点 |
|---|---|
| Default | 基础信息可读性 |
| Hover | 状态变化可识别性 |
| Focus | 焦点可见性 |
| Active | 激活反馈 |
| Selected | 选中状态 |
| Disabled | 非活动状态适用性 |
| Error | 错误语义表达 |
| Success | 成功语义表达 |

每个状态都必须结合其实际语义和适用规范进行判断。

---

## 12. APCA 与辅助指标

### 12.1 APCA 定位

APCA（Accessible Perceptual Contrast Algorithm）可以用于研究和辅助设计评价。

它与 WCAG 2.x 对比度算法不是同一个模型。

### 12.2 使用限制

- APCA 结果不得标记为 WCAG 2.2 对比度；
- APCA 结果不得替代 WCAG 2.x 正式判定；
- 必须记录 APCA 算法版本；
- 必须记录文本和背景条件；
- 必须保留其适用范围和局限性。

### 12.3 多指标输出

```typescript
interface ContrastMetricSet {
  wcagContrastRatio?: number;

  apcaLc?: number;

  deltaL?: number;

  deltaE?: number;

  metricMetadata: MetricMetadata[];
}
```

不同指标必须分别解释。

不得将其混合为一个未经定义的“可访问性对比度”。

---

## 13. Accessibility Profile

### 13.1 定义

Accessibility Profile 定义某个产品或设计系统采用的正式标准、等级、例外和内部附加要求。

```typescript
interface AccessibilityProfile {
  id: string;

  standard: AccessibilityStandardReference;

  enabledCriteria: string[];

  internalRequirements: AccessibilityRequirement[];

  exceptionPolicy: ExceptionPolicy;

  targetModes: string[];

  version: string;
}
```

### 13.2 Profile 示例

- WCAG 2.2 AA；
- WCAG 2.2 AAA；
- WCAG 2.2 AA + Internal Requirements；
- Enterprise Accessibility Policy；
- High Contrast Design Policy。

### 13.3 Profile 与规范等级

内部附加规则不得被描述为 WCAG 原生成功准则。

正式报告应分别显示：

- WCAG Conformance；
- Internal Policy Compliance；
- Design Recommendations。

---

## 14. 验证流程

### 14.1 完整流程

```text
Accessibility Validation Request
             │
             ▼
      Context Resolution
             │
             ▼
      Target Classification
             │
             ▼
      Applicability Check
             │
             ▼
      Color Normalization
             │
             ▼
      Background Compositing
             │
             ▼
      Contrast Calculation
             │
             ▼
      Semantic Signal Analysis
             │
             ▼
      Interaction State Analysis
             │
             ▼
      Rule Evaluation
             │
             ▼
      Evidence Collection
             │
             ▼
      Accessibility Report
```

### 14.2 验证原则

- 先确定适用规则，再计算；
- 先完成背景合成，再计算对比度；
- 每个状态独立验证；
- 每个 Theme Mode 独立验证；
- 不适用规则不得报告为失败；
- 证据不足必须保留不确定状态；
- 规范要求与内部建议分开。

---

## 15. 数据模型

### 15.1 Accessibility Validation Request

```typescript
interface AccessibilityValidationRequest {
  target: AccessibilityTarget;

  context: AccessibilityEvaluationContext;

  profile: AccessibilityProfileReference;

  renderingSnapshot?: RenderingSnapshotReference;

  options?: AccessibilityValidationOptions;
}
```

### 15.2 Criterion Result

```typescript
interface AccessibilityCriterionResult {
  criterionId: string;

  standardVersion: string;

  applicability:
    | "applicable"
    | "not-applicable"
    | "undetermined";

  status:
    | "pass"
    | "fail"
    | "inconclusive"
    | "not-applicable";

  measuredValue?: number;

  requiredValue?: number;

  evidence: EvidenceReference[];

  limitations: string[];
}
```

### 15.3 Accessibility Result

```typescript
interface AccessibilityValidationResult {
  validationId: string;

  target: AccessibilityTarget;

  profile: AccessibilityProfileReference;

  criterionResults: AccessibilityCriterionResult[];

  contrastResults: ContrastValidationResult[];

  semanticResults: SemanticAccessibilityResult[];

  interactionResults: InteractionAccessibilityResult[];

  overallStatus:
    | "pass"
    | "fail"
    | "inconclusive";

  coverage: ValidationCoverage;

  confidence: ConfidenceAssessment;

  limitations: string[];

  provenance: Provenance;
}
```

### 15.4 结果解释

整体结果不得只由对比度计算决定。

例如：

- 所有已测量文本对比度通过；
- 但图表仅使用颜色区分系列；
- 因此颜色相关可访问性仍可能失败。

相反，某些不适用的规则也不应影响整体判定。

---

## 16. API 设计

### 16.1 Contrast Calculator

```typescript
interface ContrastCalculator {
  calculate(
    request: ContrastCalculationRequest
  ): Promise<ContrastCalculationResult>;
}
```

### 16.2 Accessibility Validator

```typescript
interface AccessibilityValidator {
  validate(
    request: AccessibilityValidationRequest
  ): Promise<AccessibilityValidationResult>;
}
```

### 16.3 Applicability Resolver

```typescript
interface AccessibilityApplicabilityResolver {
  resolve(
    target: AccessibilityTarget,
    criterion: AccessibilityStandardReference,
    context: AccessibilityEvaluationContext
  ): Promise<ApplicabilityResult>;
}
```

### 16.4 Standard Registry

```typescript
interface AccessibilityStandardRegistry {
  getCriterion(
    standard: AccessibilityStandardReference
  ): Promise<AccessibilityCriterionDefinition>;

  listCriteria(
    profile: AccessibilityProfile
  ): Promise<AccessibilityCriterionDefinition[]>;
}
```

### 16.5 Compositing Engine

```typescript
interface ColorCompositingEngine {
  composite(
    request: CompositingRequest
  ): Promise<CompositingResult>;
}
```

---

## 17. 与其他模块的边界

| 模块或规范 | 职责 |
|---|---|
| CUS-01-02 | 颜色空间和转换 |
| CUS-01-03 | 感知明度、色度和色相 |
| CUS-01-05 | 色差与对比度基础指标 |
| CUS-02 | 色调结构分析 |
| CUS-03 | 颜色关系与语义 |
| CUS-05 | Theme 与 Token |
| CUS-06-01 | 综合质量评价 |
| CUS-06-02 | 色调与关系一致性 |
| CUS-06-03 | 可访问性和对比度验证 |
| CUS-06-04 | 视觉回归与稳定性 |

CUS-06-03 应复用 CUS-01-05 的基础计算能力，但必须以 WCAG 规范要求为独立判定依据。

---

## 18. 测试规范

### 18.1 Contrast Calculation Tests

覆盖：

- 纯黑与纯白；
- 相同颜色；
- 极低对比度；
- 高对比度；
- 不同 RGB 值；
- 色域转换；
- 透明前景；
- 多层背景。

### 18.2 Text Tests

覆盖：

- 普通文本 4.5:1；
- 大文本 3:1；
- AAA 普通文本 7:1；
- AAA 大文本 4.5:1；
- 边界值；
- 非活动组件；
- 不适用情况。

### 18.3 Non-text Tests

覆盖：

- 输入框边界；
- 控件图标；
- 状态标识；
- 焦点指示；
- 图表图形；
- 装饰性元素；
- 复杂组件。

### 18.4 Complex Background Tests

覆盖：

- 渐变；
- 图片；
- 多层透明；
- 阴影；
- 蒙层；
- 局部最差情况；
- 采样覆盖不足。

### 18.5 Semantic Tests

覆盖：

- 颜色唯一表达；
- 颜色与图标组合；
- 颜色与文本组合；
- 图表多系列区分；
- 状态语义冲突；
- 证据不足。

### 18.6 Standard Conformance Tests

应建立已知 WCAG 测试向量，并对每个规范版本进行独立回归测试。

算法精度、边界值和阈值判定必须经过自动化测试。

---

## 19. 工程模块映射

| 模块 | 职责 |
|---|---|
| `cus-accessibility-core` | 可访问性领域模型 |
| `cus-contrast-engine` | WCAG 对比度计算 |
| `cus-color-compositor` | 颜色透明度与背景合成 |
| `cus-accessibility-rules` | 正式规范规则 |
| `cus-accessibility-profile` | 可访问性 Profile |
| `cus-accessibility-validator` | 验证流程 |
| `cus-semantic-accessibility` | 颜色非唯一信号检查 |
| `cus-focus-validator` | 焦点视觉检查 |
| `cus-accessibility-report` | 合规报告 |
| `cus-accessibility-registry` | 标准与规则注册 |

---

## 20. 分阶段实施计划

### Phase 1：基础对比度计算

交付：

- WCAG 相对亮度；
- Contrast Ratio；
- sRGB 计算路径；
- 测试向量；
- 标准化计算 API。

验收：已知测试向量的结果准确且可重复。

### Phase 2：文本与非文本验证

交付：

- 1.4.3；
- 1.4.6；
- 1.4.11；
- 文本分类；
- 非文本目标分类；
- 适用性判定。

验收：能够根据上下文执行不同规则。

### Phase 3：复杂背景与状态

交付：

- Alpha Compositing；
- Gradient Sampling；
- Image Sampling；
- Interaction State Validation；
- Focus Visual Validation。

验收：支持常见复杂 UI 背景和交互状态的验证。

### Phase 4：语义与跨模式验证

交付：

- 1.4.1 检查；
- Light/Dark 验证；
- High Contrast 验证；
- Semantic Accessibility；
- Theme Family Validation。

验收：能够识别颜色唯一表达和跨模式可访问性问题。

### Phase 5：报告与质量评价集成

交付：

- Accessibility Report；
- Evidence Chain；
- Profile Registry；
- WCAG 规范版本管理；
- CUS-06-01 集成。

验收：可生成包含规范依据、指标、状态、证据和局限性的完整报告。

---

## 21. 架构决策冻结建议

| 编号 | 决策 |
|---|---|
| CUS-ADR-167 | WCAG 2.x 相对亮度以线性 sRGB 为计算基础 |
| CUS-ADR-168 | WCAG Contrast Ratio 与 OKLab ΔL 严格分离 |
| CUS-ADR-169 | 对比度计算前必须完成透明度合成 |
| CUS-ADR-170 | 文本和非文本视觉信息分别验证 |
| CUS-ADR-171 | 文本大小分类必须基于明确的字体和单位条件 |
| CUS-ADR-172 | 交互状态必须独立验证 |
| CUS-ADR-173 | 渐变和图片背景必须考虑局部最差情况 |
| CUS-ADR-174 | 颜色唯一信息表达必须独立检查 |
| CUS-ADR-175 | 焦点可见性不能简化为单一颜色对比度规则 |
| CUS-ADR-176 | APCA 不得作为 WCAG 2.x 合规结果 |
| CUS-ADR-177 | Accessibility Profile 必须版本化 |
| CUS-ADR-178 | 正式规范要求与内部设计建议分开 |
| CUS-ADR-179 | 不适用和不确定规则不得默认视为通过 |
| CUS-ADR-180 | 每个正式判定必须保留标准版本与证据 |

---

## 22. 最终验收标准

- [ ] 建立 Accessibility Evaluation Context。
- [ ] 建立 WCAG 标准与版本注册机制。
- [ ] 正确实现线性 sRGB 相对亮度计算。
- [ ] 正确实现 WCAG Contrast Ratio。
- [ ] 支持普通文本与大文本分类。
- [ ] 支持 AA 和 AAA 规则配置。
- [ ] 支持非文本视觉信息验证。
- [ ] 支持透明度与背景合成。
- [ ] 支持渐变背景采样。
- [ ] 支持图片背景采样。
- [ ] 支持局部最差对比度分析。
- [ ] 支持颜色唯一信息表达检查。
- [ ] 支持交互状态验证。
- [ ] 支持焦点视觉检查。
- [ ] 支持 Light/Dark/High Contrast 验证。
- [ ] 支持 APCA 等辅助指标但不混淆合规结果。
- [ ] 支持适用性判断。
- [ ] 支持不确定性表达。
- [ ] 支持证据链与报告。
- [ ] 支持历史验证复现。

---

## 23. 最终规范结论

CUS-06-03 将色彩可访问性从设计建议转化为具有正式规则依据、测量过程和证据链的验证能力。

本规范确立：

**Accessibility Context → Applicability → Color Compositing → Contrast Calculation → Semantic Validation → Rule Evaluation → Evidence → Report**

核心原则：

1. 对比度必须基于正确的计算模型。
2. 透明颜色必须先合成。
3. 文本与非文本视觉信息分别验证。
4. 复杂背景必须考虑实际覆盖区域。
5. 颜色不能成为唯一的信息表达方式。
6. 焦点与交互状态需要独立检查。
7. 每种 Theme Mode 都必须独立验证。
8. 颜色可访问性不能替代完整 UI 可访问性审查。

最终目标是让 CUS 能够可靠地验证色彩系统在实际 UI 使用环境中的可访问性，并为设计改进提供准确、可追溯的依据。

---

**规范状态：Proposed v1.0.0**