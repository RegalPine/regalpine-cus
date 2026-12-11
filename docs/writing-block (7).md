# CUS-01-04 色域边界与色域映射规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-01-04 |
| 规范名称 | 色域边界与色域映射规范 |
| 英文名称 | Gamut Boundary and Gamut Mapping Specification |
| 所属系列 | CUS-01 色彩科学与感知基础 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 创建日期 | 2026-12-11 |
| 适用范围 | 色域定义、色域边界计算、色域检测、色域映射与输出适配 |
| 上游规范 | CUS-00-01、CUS-00-03、CUS-01-02、CUS-01-03 |
| 下游规范 | CUS-01-05、CUS-04 系列、CUS-05 系列、CUS-06 系列 |

---

## 1. 规范目的

本规范定义 CUS 对色域（Gamut）的领域模型、边界描述、色域检测和色域映射体系。

色彩空间定义了色彩的数学表示方式，而色域描述特定空间或设备能够表示、输出或呈现的色彩范围。

不同色彩空间具有不同的有效色域。即使两个色彩空间采用相同的坐标模型，也可能因为原色、白点、参考条件和设备特性不同而具有不同的色域。

CUS 必须能够回答：

1. 某个色彩是否位于指定目标色域内？
2. 某个色彩距离目标色域边界有多远？
3. 在指定明度和色相条件下，目标色域允许的最大彩度是多少？
4. 一组颜色是否存在色域越界？
5. 从广色域空间转换到窄色域空间时，会损失哪些信息？
6. 如何在尽可能保留原始视觉特征的前提下完成色域映射？
7. 不同映射策略对明度、彩度、色相和颜色关系产生了什么影响？
8. 如何验证映射后的颜色满足目标空间要求？

本规范的目标不是提供一种适用于所有场景的固定色域压缩算法，而是建立统一、可解释、可配置和可验证的色域管理体系。

## 2. 核心设计原则

### 2.1 色域必须关联目标空间

色域不是脱离空间而独立存在的单一属性。

判断一个颜色是否越界，必须明确：

- 目标色彩空间。
- 目标设备或 Profile（如果适用）。
- 参考条件。
- 色彩坐标及其转换条件。
- 检测方法与容差。

同一个颜色可能位于 Display P3 色域内，却超出 sRGB 色域。

因此，CUS 不得使用不带目标空间标识的全局 `isInGamut` 判断。

### 2.2 检测与映射必须分离

色域检测用于判断颜色是否满足目标色域约束。

色域映射用于改变颜色，使其满足目标色域约束或达到预期的呈现效果。

两者具有不同的语义：

| 操作 | 是否改变原始颜色 | 主要目的 |
|---|---:|---|
| Gamut Detection | 否 | 判断是否越界 |
| Gamut Boundary Query | 否 | 查询边界条件 |
| Gamut Mapping | 是 | 生成目标色域中的颜色 |
| Gamut Validation | 否 | 验证映射结果 |

禁止在普通色彩转换过程中隐式执行色域映射。

### 2.3 保留原始色彩

任何色域映射都必须保留原始输入。

系统应同时记录：

- 原始颜色。
- 映射后的颜色。
- 目标色域。
- 映射策略。
- 映射参数。
- 映射结果。
- 可能的信息损失。

不得直接覆盖原始色彩数据。

### 2.4 不存在适用于所有设计场景的最优映射策略

不同映射策略具有不同的视觉目标。

例如：

- 尽可能保持色相。
- 尽可能保持明度。
- 保留彩度层级。
- 保持颜色之间的视觉关系。
- 尽量减少整体感知色差。
- 保持关键品牌色的识别特征。

这些目标可能发生冲突。

CUS 应支持多种映射策略，并允许调用方明确指定优先级。

### 2.5 色域边界必须具有空间语义

色域边界不仅仅是一个 RGB 数值范围。

它可能依赖：

- 色彩空间。
- 设备 Profile。
- 明度。
- 色相。
- 白点。
- 观察条件。
- 输出环境。

因此，CUS 应建立可查询、可验证的色域边界模型。

## 3. 色域基础概念

### 3.1 Gamut：色域

色域描述一个色彩空间、设备或特定输出条件下可表示或呈现的颜色集合。

必须区分以下概念：

| 概念 | 含义 |
|---|---|
| Coordinate Domain | 坐标允许取值范围 |
| Color Space Gamut | 色彩空间所定义的有效色彩集合 |
| Device Gamut | 设备实际能够呈现的色彩集合 |
| Output Gamut | 指定输出条件下可使用的色彩集合 |
| Reference Gamut | 用于比较和评价的参考色域 |

坐标分量处于某个数值范围内，不必然意味着其对应的色彩位于所有目标设备的可呈现色域内。

### 3.2 Source Gamut：源色域

源色域是输入颜色所属的空间或设备所能够表示的色彩范围。

例如：

- sRGB。
- Display P3。
- 特定 ICC Profile 定义的设备空间。

源色域决定输入色彩的原始表示能力。

### 3.3 Target Gamut：目标色域

目标色域是输出场景要求满足的色彩范围。

例如：

- sRGB Web 输出。
- Display P3 显示输出。
- 指定打印设备 Profile。
- 特定品牌资产交付规范。

目标色域是检测与映射的依据。

### 3.4 Gamut Boundary：色域边界

色域边界描述一个色域内部与外部的分界。

对于采用 RGB 立方体定义的色彩空间，其有效坐标范围可以通过转换至目标分析空间后进行检测。

对于 OKLCH 等感知空间，可以将边界理解为明度、色相条件下的最大可用彩度。

### 3.5 Gamut Mapping：色域映射

色域映射是将源色域中的颜色转换为目标色域中可表示或可呈现颜色的过程。

它可能改变：

- 明度。
- 彩度。
- 色相。
- 多个颜色之间的相对关系。

因此，色域映射属于有损或可能有损的设计变换，必须明确记录。

## 4. 色域模型分类

### 4.1 RGB 空间色域

RGB 色域由 RGB 原色、白点及相关空间定义决定。

对于常见 RGB 空间，可以通过将颜色转换到目标 RGB 空间，并检查线性 RGB 坐标是否处于规定的有效范围，进行基础色域检测。

例如：

- sRGB。
- Display P3。

对于通常以 `[0, 1]` 为有效编码范围的 RGB 输出，检测时仍必须区分：

- 编码 RGB。
- 线性 RGB。
- 数值容差。
- 输出序列化规则。

不能在转换阶段直接将越界数值裁剪到 `[0, 1]`，再将结果报告为原始颜色位于目标色域内。

### 4.2 XYZ 色域表达

XYZ 可以作为跨空间转换的连接表示，但不能将 XYZ 的三个分量简单理解为某个设备的完整可呈现色域。

XYZ 本身不等同于设备输出范围。

在进行色域判断时，需要结合目标空间或目标设备的定义。

### 4.3 感知空间中的色域

在 OKLab、OKLCH 等感知空间中，可以将目标 RGB 色域转换为感知空间中的边界。

对于 OKLCH，可将某个明度 L、色相 h 条件下的最大有效彩度描述为：

\[
C_{\max}=f(L,h,G)
\]

其中：

- L：明度。
- h：色相。
- G：目标色域。
- \(C_{\max}\)：对应条件下的最大可用彩度。

该表达是目标色域边界查询模型，不代表所有色域都具有简单、光滑或唯一的边界函数。

对于指定目标空间，CUS 可以通过数值搜索、边界采样或其他经过验证的方法构建边界数据。

### 4.4 ICC Profile 设备色域

对于由 ICC Profile 描述的设备色域，边界可能依赖更复杂的设备转换关系。

CUS 应允许使用 Profile 驱动的色域检测和映射能力。

不得假设所有设备色域都可以通过简单 RGB 矩阵准确表示。

### 4.5 色域模型与设备呈现能力

必须区分理论色彩空间与实际设备呈现能力。

即使某个颜色在 Display P3 空间内，也不能据此断言当前显示器一定能够准确呈现该颜色。

实际呈现还受到：

- 显示设备能力。
- ICC Profile。
- 操作系统色彩管理。
- 浏览器色彩管理。
- 显示模式。
- 观察环境。

等因素影响。

CUS 的色域检测结果必须说明其判断对象，不得将空间内数学有效误认为设备实际呈现保证。

## 5. 色域边界领域模型

### 5.1 GamutDefinition

建议定义：

```ts
interface GamutDefinition {
  id: string;

  name: string;

  colorSpaceId: string;

  kind:
    | "color-space"
    | "device"
    | "profile"
    | "output";

  referenceConditions?: {
    referenceWhite?: string;
    observer?: string;
    profileId?: string;
  };

  boundaryModel:
    | "coordinate-domain"
    | "perceptual-boundary"
    | "profile-based"
    | "custom";

  version: string;
}
```

字段说明：

- `id`：色域唯一标识。
- `name`：色域名称。
- `colorSpaceId`：关联的色彩空间。
- `kind`：色域来源类型。
- `referenceConditions`：参考条件。
- `boundaryModel`：边界模型。
- `version`：定义版本。

### 5.2 GamutBoundary

建议定义：

```ts
interface GamutBoundary {
  gamutId: string;

  analysisSpaceId: string;

  dimensions: string[];

  boundaryData?: unknown;

  resolution?: {
    lightness?: number;
    hue?: number;
  };

  algorithmVersion: string;
}
```

`boundaryData` 应由具体边界实现定义。

不应强制所有色域都使用同一种边界数据结构。

### 5.3 GamutBoundaryPoint

对于采用 OKLCH 进行边界分析的实现，可以定义：

```ts
interface GamutBoundaryPoint {
  lightness: number;

  hue: number;

  maxChroma: number;

  targetGamutId: string;
}
```

该数据描述特定明度与色相条件下的边界采样点。

### 5.4 边界数据版本

边界数据可能因以下因素发生变化：

- 转换算法升级。
- 色彩空间定义变化。
- Profile 更新。
- 边界采样精度变化。
- 数值容差变化。

因此，边界数据必须能够追踪算法版本与目标色域版本。

## 6. 色域检测体系

### 6.1 检测目标

CUS 的色域检测应支持：

1. 单色检测。
2. 多色集合检测。
3. 色彩序列检测。
4. 调色板整体检测。
5. 主题色域检测。
6. 映射结果检测。

### 6.2 检测流程

```mermaid
flowchart TD
    A["输入 ColorValue"] --> B["指定 Target Gamut"]
    B --> C["解析目标空间及参考条件"]
    C --> D["转换到目标空间"]
    D --> E["检查坐标有效性"]
    E --> F["执行边界检测"]
    F --> G["计算边界距离或越界信息"]
    G --> H["生成 GamutStatus"]
    H --> I["输出检测报告"]
```

检测流程不得修改原始 ColorValue。

### 6.3 检测状态

CUS 应统一采用以下状态：

| 状态 | 含义 |
|---|---|
| `in-gamut` | 位于目标色域内 |
| `out-of-gamut` | 超出目标色域 |
| `near-boundary` | 位于边界附近，受检测容差影响 |
| `indeterminate` | 缺少必要信息或无法可靠判断 |

其中 `near-boundary` 不是简单的越界状态，而是需要结合检测容差和边界精度解释的状态。

### 6.4 检测容差

边界检测必须允许设置容差。

原因包括：

- 浮点数计算误差。
- 空间转换误差。
- 边界采样误差。
- Profile 计算误差。

建议定义：

```ts
interface GamutTolerance {
  coordinateTolerance?: number;

  perceptualTolerance?: number;

  boundaryTolerance?: number;
}
```

不同容差不能无条件混用。

例如，坐标数值容差不等于感知色差容差。

### 6.5 边界距离

CUS 应支持边界距离分析。

边界距离可以表达：

- 到最近色域边界的距离。
- 超出边界的程度。
- 在指定方向上的剩余空间。
- 指定明度和色相下的彩度余量。

但不同计算方法具有不同的几何意义。

必须记录：

- 使用的分析空间。
- 距离计算方式。
- 是否为局部边界距离。
- 是否经过归一化。

不能将不同方法得到的边界距离直接比较。

### 6.6 色域检测结果

```ts
interface GamutDetectionResult {
  colorId?: string;

  sourceSpaceId: string;

  targetGamutId: string;

  status: GamutStatus;

  targetCoordinates?: number[];

  boundaryDistance?: number;

  tolerance?: GamutTolerance;

  detectionMethod: string;

  diagnostics: GamutDiagnostic[];
}
```

检测结果必须可追溯到输入颜色、目标色域和检测方法。

## 7. 色域边界查询

### 7.1 查询目标

CUS 应支持根据指定条件查询色域边界。

例如：

- 查询 sRGB 在某个 OKLCH 明度下的色相边界。
- 查询 Display P3 在指定色相方向上的最大彩度。
- 比较 sRGB 与 Display P3 的边界差异。
- 查询当前主题主色距离目标色域边界的余量。

### 7.2 OKLCH 边界查询

对于基于 OKLCH 的边界数据，建议提供：

```ts
interface GamutBoundaryQuery {
  gamutId: string;

  lightness: number;

  hue: number;

  interpolation?: "nearest" | "linear" | "smooth";
}
```

返回：

```ts
interface GamutBoundaryQueryResult {
  gamutId: string;

  lightness: number;

  hue: number;

  maxChroma: number;

  confidence?: number;

  boundaryVersion: string;
}
```

### 7.3 边界插值

如果边界通过离散采样构建，查询过程中可能需要插值。

插值必须考虑：

- 明度维度。
- 色相圆周连续性。
- 边界数据精度。
- 色域边界的局部变化。
- 边界不连续或不稳定区域。

不能将简单线性插值视为对所有色域都可靠。

### 7.4 边界数据验证

边界数据必须经过验证：

1. 采样点应处于有效分析空间。
2. 边界内侧和外侧应能够被检测算法区分。
3. 插值结果不得产生明显无效区域。
4. 采样密度应满足规定误差。
5. 边界版本应可追踪。
6. 不同计算精度下的结果应具有可解释差异。

## 8. 色域映射策略

### 8.1 映射目标

色域映射不是单纯地将所有越界分量限制到目标空间范围。

它需要在目标色域约束下，尽可能保留原始色彩的关键视觉特征。

可能需要保留：

- 明度。
- 色相。
- 彩度层级。
- 色彩间差异。
- 品牌识别特征。
- 整体视觉关系。

不同设计任务需要不同的优先级。

### 8.2 Channel Clipping

通道裁剪将超出目标范围的分量限制在目标坐标范围内。

优点：

- 实现简单。
- 计算成本低。
- 结果确定。

缺点：

- 可能明显改变色相。
- 可能改变彩度。
- 可能造成多个不同颜色映射到相同边界颜色。
- 可能破坏颜色之间的关系。

Channel Clipping 可以作为明确指定的基础策略，但不得作为所有业务的默认映射方式。

### 8.3 Chroma Reduction

彩度压缩通过降低彩度，使颜色进入目标色域。

在 OKLCH 中，可以将目标映射问题描述为：

\[
(L,C,h)\rightarrow(L,C',h)
\]

其中：

\[
C'\leq C
\]

并且映射结果需要满足目标色域约束。

这种方式可以在适用条件下尽量保持明度与色相。

但不能假设固定明度和色相下总能找到理想的映射结果，也不能假设仅降低彩度就能解决所有越界情况。

### 8.4 Perceptual Compression

感知压缩根据目标色域边界，对颜色进行连续压缩。

它可能同时改变：

- 明度。
- 彩度。
- 色相。

其目标是尽量保持整体视觉效果，而非严格保持某个单一属性。

### 8.5 Local Gamut Mapping

局部色域映射根据色彩所在区域和局部边界特征进行处理。

适用于：

- 边界复杂的色域。
- 局部高彩度颜色。
- 对色彩关系敏感的设计对象。

该策略必须定义局部处理范围、连续性和边界条件。

### 8.6 Profile-Based Mapping

对于 ICC Profile 驱动的设备转换，可以使用 Profile 中定义的映射能力及呈现意图。

CUS 必须明确区分：

- 相对色度呈现意图。
- 绝对色度呈现意图。
- 感知呈现意图。
- 饱和度呈现意图。

这些属于 Profile 色彩管理体系中的呈现策略，不应与 CUS 自定义的 OKLCH 彩度压缩算法混为一谈。

具体行为还可能取决于 Profile 和色彩管理模块的实现。

### 8.7 策略比较

| 策略 | 主要特点 | 主要风险 |
|---|---|---|
| Channel Clipping | 简单、直接 | 色相与颜色关系可能发生突变 |
| Chroma Reduction | 主要压缩彩度 | 可能影响色彩鲜明程度 |
| Perceptual Compression | 整体感知优化 | 多维属性可能发生变化 |
| Local Gamut Mapping | 局部适配 | 连续性和复杂度问题 |
| Profile-Based Mapping | 适配设备色彩管理 | 结果依赖 Profile 与实现 |

CUS 应允许根据任务选择策略，而不是将某一种策略定义为普遍最优。

## 9. 映射优先级与设计意图

### 9.1 映射必须具有目标

每次色域映射必须明确目标。

建议支持：

- Preserve Lightness：优先保持明度。
- Preserve Hue：优先保持色相。
- Preserve Chroma：优先保持彩度。
- Preserve Relationships：优先保持颜色关系。
- Minimize Perceptual Difference：尽量减少感知差异。
- Preserve Brand Identity：优先保持品牌色识别特征。

### 9.2 多目标冲突

当多个目标无法同时满足时，必须通过优先级或权重决定取舍。

例如：

- 保持色相可能需要更大幅度地降低彩度。
- 保持明度可能需要同时调整色相和彩度。
- 保持颜色关系可能要求对一组颜色进行联合映射。
- 保持品牌色识别特征可能需要允许一定程度的色差。

CUS 不得隐式决定这些设计取舍。

### 9.3 GamutMappingIntent

建议定义：

```ts
interface GamutMappingIntent {
  primaryObjective:
    | "preserve-lightness"
    | "preserve-hue"
    | "preserve-chroma"
    | "preserve-relationships"
    | "minimize-perceptual-difference"
    | "preserve-brand-identity";

  secondaryObjectives?: string[];

  constraints?: {
    preserveLightness?: boolean;
    preserveHue?: boolean;
    preserveRelationships?: boolean;
  };

  parameters?: Record<string, number | string | boolean>;
}
```

该结构用于描述设计意图，不应直接绑定某个具体算法。

### 9.4 映射对象范围

映射对象可以是：

- 单个颜色。
- 一组相关颜色。
- 调色板。
- 品牌色体系。
- 完整主题。
- 设计资产。

对于具有明确颜色关系的集合，CUS 应支持联合映射，而不是始终逐色独立处理。

## 10. 映射结果模型

### 10.1 GamutMappingResult

建议定义：

```ts
interface GamutMappingResult {
  original: ColorValue;

  mapped: ColorValue;

  targetGamutId: string;

  strategy: string;

  intent: GamutMappingIntent;

  detectionBefore: GamutDetectionResult;

  detectionAfter: GamutDetectionResult;

  perceptualDelta?: {
    lightness: number;
    chroma: number;
    hue: number;
  };

  informationLoss?: InformationLossReport;

  algorithmVersion: string;
}
```

### 10.2 InformationLossReport

建议定义：

```ts
interface InformationLossReport {
  changedDimensions: string[];

  affectedRelationships?: string[];

  perceptualDifference?: number;

  severity:
    | "none"
    | "low"
    | "moderate"
    | "high"
    | "unknown";

  explanation: string[];
}
```

`severity` 是映射影响的分析结果，不应仅凭单一色差数值自动决定。

### 10.3 映射前后比较

映射结果必须支持比较：

- 原始明度与目标明度。
- 原始彩度与目标彩度。
- 原始色相与目标色相。
- 原始色域状态与映射后状态。
- 映射前后的颜色关系。
- 映射策略与参数。

这样可以使色域映射成为可解释的设计决策，而不是不可见的底层处理。

## 11. 多颜色集合的联合映射

### 11.1 联合映射必要性

单色映射只考虑一个颜色与目标色域之间的关系。

但在真实设计中，颜色通常组成一个系统。

例如：

- 品牌主色与辅助色。
- 背景色与前景色。
- 语义色集合。
- 调色板色阶。
- Light/Dark 主题颜色。

逐色独立映射可能导致颜色之间的原有关系发生改变。

### 11.2 联合映射目标

对于颜色集合，CUS 应考虑：

- 颜色间明度差异。
- 颜色间彩度差异。
- 色相关系。
- 颜色排序。
- 颜色角色。
- 关键颜色的识别特征。
- 整体色彩风格。

### 11.3 关系保持

联合映射应能够检查：

1. 映射前后的明度排序是否改变。
2. 主要颜色之间的明度间隔是否发生明显变化。
3. 色相关系是否出现突变。
4. 强调色与辅助色的彩度层级是否被破坏。
5. 语义颜色是否失去必要区分。
6. 品牌色是否出现不可接受的视觉偏移。

关系保持并不意味着所有数值必须保持不变，而是要求关键关系在映射后仍然满足设计意图。

### 11.4 集合映射模型

```ts
interface GamutMappingSetRequest {
  colors: ColorValue[];

  targetGamutId: string;

  intent: GamutMappingIntent;

  relationships?: ColorRelationshipConstraint[];

  mappingScope:
    | "independent"
    | "group"
    | "palette"
    | "theme";
}
```

`mappingScope` 用于明确采用独立映射还是集合级映射。

## 12. 与色彩分析体系的关系

### 12.1 与感知属性分析

CUS-01-03 提供：

- 明度。
- 彩度。
- 色相。
- 三维属性变化。

本规范使用这些数据分析色域边界和映射结果。

映射前后的属性变化必须通过统一分析空间计算。

### 12.2 与色彩关系

CUS-03 系列负责色彩关系建模。

色域映射需要引用这些关系约束，但不应在本规范中重新定义完整的色彩关系理论。

### 12.3 与色彩智能引擎

CUS-04 系列可以调用色域检测和映射能力，实现：

- 候选颜色筛选。
- 目标色域适配。
- 品牌色适配。
- 主题生成。
- 色彩优化。

本规范负责提供基础能力，不决定业务层的最终设计策略。

### 12.4 与主题系统

CUS-05 系列应在主题输出阶段明确目标色域。

例如：

- 默认 sRGB 主题。
- Display P3 扩展主题。
- 多色域主题输出。

主题系统必须能够知道哪些颜色发生过映射，以及映射对语义关系产生了什么影响。

## 13. API 设计建议

### 13.1 色域注册

```ts
interface GamutRegistry {
  register(gamut: GamutDefinition): void;

  get(gamutId: string): GamutDefinition | undefined;

  has(gamutId: string): boolean;

  list(): GamutDefinition[];
}
```

### 13.2 色域检测

```ts
interface GamutDetectionService {
  detect(
    color: ColorValue,
    targetGamutId: string,
    options?: GamutDetectionOptions
  ): GamutDetectionResult;
}
```

### 13.3 边界查询

```ts
interface GamutBoundaryService {
  query(
    request: GamutBoundaryQuery
  ): GamutBoundaryQueryResult;

  validate(
    boundary: GamutBoundary
  ): GamutBoundaryValidationResult;
}
```

### 13.4 色域映射

```ts
interface GamutMappingService {
  map(
    color: ColorValue,
    targetGamutId: string,
    intent: GamutMappingIntent,
    options?: GamutMappingOptions
  ): GamutMappingResult;
}
```

### 13.5 映射策略注册

```ts
interface GamutMappingStrategy {
  id: string;

  name: string;

  map(
    color: ColorValue,
    context: GamutMappingContext
  ): GamutMappingResult;
}
```

映射策略应支持扩展，但必须遵守统一的输入、输出、诊断和验证契约。

## 14. 性能与数据管理

### 14.1 边界计算成本

完整色域边界可能需要大量数值计算。

CUS 应区分：

- 实时边界计算。
- 预计算边界数据。
- 离线边界构建。
- 查询缓存。

对于常用目标色域，可以使用经过验证的预计算边界数据。

### 14.2 边界缓存

缓存键至少应包含：

- 色域标识。
- 分析空间标识。
- 边界算法版本。
- 采样精度。
- 参考条件。
- Profile 版本。

### 14.3 映射缓存

映射缓存必须考虑：

- 原始色彩。
- 目标色域。
- 映射策略。
- 映射意图。
- 算法版本。
- 相关参数。

不能仅使用原始 RGB 数值作为缓存键。

### 14.4 性能边界

对于单色实时调整，应优先保证交互响应。

对于大规模调色板或主题映射，应允许批量计算、缓存和异步处理。

性能优化不得改变算法的定义和结果语义。

## 15. 与现有 Monorepo 的职责映射

以下为目标架构建议，不代表当前仓库已经完整实现。

| 包 | 建议职责 |
|---|---|
| `color` | 色域状态、边界和映射结果基础类型 |
| `color-engine` | 色域检测、边界查询、映射算法 |
| `palette` | 调色板与色域约束关联 |
| `palette-engine` | 多色集合联合映射 |
| `theme` | 主题目标色域与映射结果描述 |
| `theme-engine` | 主题级色域适配 |
| `validation` | 色域状态及映射结果验证 |
| `export` | 输出前色域检查与序列化 |
| `studio` | 色域可视化与映射对比交互 |

### 15.1 关键边界

`color-engine` 负责基础色域算法。

`palette-engine` 负责调色板层面的关系保持。

`theme-engine` 负责主题级色域适配。

`export` 负责输出格式和目标环境约束，不应重复实现独立的色域映射引擎。

`validation` 负责验证结果，不应承担映射策略选择。

## 16. 测试规范

### 16.1 色域检测测试

必须覆盖：

- 明确位于目标色域内的颜色。
- 明确超出目标色域的颜色。
- 接近色域边界的颜色。
- 不同目标色域下的状态变化。
- 不同参考条件下的检测结果。
- 不同数值容差下的状态变化。

### 16.2 边界查询测试

必须覆盖：

- 明度维度边界查询。
- 色相维度边界查询。
- 明度与色相联合查询。
- 边界插值。
- 色相 0°/360° 连续性。
- 边界数据版本变化。
- 采样误差验证。

### 16.3 色域映射测试

必须覆盖：

- Channel Clipping。
- Chroma Reduction。
- Perceptual Compression。
- Profile-Based Mapping。
- 不同映射优先级。
- 原始数据保留。
- 映射后目标色域验证。

### 16.4 关系保持测试

必须覆盖：

- 主色与辅助色。
- 明度色阶。
- 语义颜色。
- 品牌色组合。
- Light/Dark 主题。
- 多色联合映射。

### 16.5 回归测试

必须保存标准映射样例，验证算法升级后：

- 色域检测状态。
- 映射后色彩。
- 感知属性变化。
- 颜色关系变化。
- 映射结果确定性。

如果结果发生变化，必须能够追溯到算法或配置变化。

## 17. 验收标准

本规范进入 Accepted 状态前，至少满足：

1. 色域定义具有明确的目标空间关联。
2. 能够区分空间色域、设备色域和输出色域。
3. 能够检测目标色域内外的颜色。
4. 检测容差具有明确语义。
5. 支持色域边界查询。
6. 支持 OKLCH 明度和色相条件下的彩度边界分析。
7. 支持多种色域映射策略。
8. 检测与映射完全分离。
9. 映射前后的原始色彩均被保留。
10. 映射结果能够追踪策略和算法版本。
11. 能够分析映射前后的感知属性变化。
12. 能够检查多色集合中的关键关系。
13. 能够验证映射结果符合目标色域。
14. 能够向 Theme、Palette、Semantic 和 Export 提供统一接口。

## 18. 实施阶段建议

### Phase 1：色域领域模型

- 定义 GamutDefinition。
- 定义 GamutBoundary。
- 定义 GamutStatus。
- 建立目标色域注册机制。
- 统一检测结果结构。

### Phase 2：基础色域检测

- 实现 sRGB 检测。
- 实现 Display P3 检测。
- 建立参考色彩测试集。
- 建立检测容差机制。

### Phase 3：边界计算

- 建立 OKLCH 边界计算。
- 实现明度与色相边界查询。
- 实现边界采样。
- 建立边界数据缓存与版本机制。

### Phase 4：色域映射

- 实现基础裁剪策略。
- 实现彩度压缩策略。
- 引入多目标映射意图。
- 建立映射结果记录。
- 验证映射后色域状态。

### Phase 5：集合与业务集成

- 实现调色板级映射。
- 实现主题级映射。
- 建立品牌色映射约束。
- 对接 Export。
- 在 Designer Studio 中提供映射对比。

### Phase 6：稳定化

- 建立算法基准集。
- 建立感知变化回归测试。
- 建立性能基准。
- 完善算法版本与兼容性管理。

## 19. 禁止事项

以下实现方式不符合本规范：

1. 将色域等同于 RGB 坐标的简单数值范围。
2. 将 sRGB 与 Display P3 视为相同色域。
3. 使用不带目标空间标识的全局色域判断。
4. 将色域检测与色域映射混为一体。
5. 在普通空间转换中默认裁剪越界颜色。
6. 用映射后的颜色覆盖原始颜色。
7. 将单一色域映射策略定义为所有场景的默认最优方案。
8. 忽略映射对明度、彩度和色相的影响。
9. 对主题和调色板中的颜色始终执行独立映射而不检查关系。
10. 将数学空间内有效等同于设备能够准确呈现。
11. 忽略 ICC Profile 和设备条件对色域的影响。
12. 使用未经验证的边界采样数据作为高精度色域判断依据。

## 20. 最终设计结论

CUS 应将色域管理建设为独立的基础能力。

色域不是色彩转换的附属步骤，而是连接色彩数学表示与实际设计输出的重要约束。

色域检测负责识别限制，色域映射负责处理限制。前者不改变颜色，后者必须明确记录改变。

对于设计系统而言，色域映射尤其不能只关注单个颜色是否进入目标空间，还必须关注颜色集合、色彩层级和设计风格是否得到保留。

本规范确立以下原则：

- Every Gamut Has a Target.
- Detection Is Not Mapping.
- Preserve Original Colors.
- Mapping Must Be Intentional.
- Relationships Matter Beyond Individual Colors.

**核心结论：色域映射不是把颜色强行塞进一个数值范围，而是在明确的输出约束下，尽可能保留色彩本身及其设计关系。**