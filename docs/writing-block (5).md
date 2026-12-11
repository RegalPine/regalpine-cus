# CUS-01-02 色彩空间与转换体系规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-01-02 |
| 规范名称 | 色彩空间与转换体系规范 |
| 英文名称 | Color Spaces and Conversion System Specification |
| 所属系列 | CUS-01 色彩科学与感知基础 |
| 版本 | 1.0.0 |
| 状态 | Proposed |
| 创建日期 | 2026-12-11 |
| 适用范围 | 色彩领域模型、色彩空间、色彩转换、色域管理及序列化 |
| 上游规范 | CUS-00-01、CUS-00-03、CUS-00-04、CUS-01-01 |
| 下游规范 | CUS-01-03、CUS-01-04、CUS-01-05、CUS-04 系列 |

---

## 1. 规范目的

本规范定义 CUS 对色彩空间、色彩表示、色彩编码、色彩转换和色域管理的统一处理原则。

CUS 不应将某一种色彩空间等同于色彩本身，也不应将某一种空间的坐标直接当作跨空间通用的色彩值。

系统必须能够：

1. 识别不同色彩空间及其坐标语义。
2. 区分设备相关色彩表示与设备无关的参考表示。
3. 正确处理传递函数、RGB 原色、白点和色度适应。
4. 在不同色彩空间之间建立可追踪的转换路径。
5. 保留超出目标色域的色彩信息。
6. 支持 OKLab、OKLCH 等感知分析空间。
7. 为主题生成、色彩分析、色彩优化和设计器提供统一的色彩数据基础。
8. 保证转换结果具有明确的精度、误差和可重复性。

本规范属于基础色彩科学与工程规范，不负责定义具体的色彩设计策略、色彩关系算法和主题生成规则。

## 2. 核心设计原则

### 2.1 色彩值必须具有空间语义

任何色彩坐标都必须能够明确回答：

- 它属于哪个色彩空间？
- 各分量分别代表什么？
- 是否经过传递函数编码？
- 使用什么参考白点？
- 是否包含 Alpha？
- 是否关联设备或 ICC Profile？
- 是否处于目标设备的可显示色域内？

禁止将没有空间标识的 RGB、Lab 或其他数值三元组当作完整的领域色彩对象。

### 2.2 色彩表示与色彩感知分离

色彩空间是对色彩进行数学表示的框架。

色彩感知是人类对色彩属性及其关系的观察和判断。

两者相关，但不能互相替代。

CUS 必须允许：

- 同一个色彩在多个空间中表示。
- 同一个色彩在不同空间中进行不同类型的分析。
- 同一个色彩在不同设备色域中具有不同的可呈现结果。
- 同一组空间坐标在不同参考条件下具有不同解释。

### 2.3 转换过程必须显式

色彩转换不是简单的坐标替换。

转换过程必须考虑：

- 源空间定义。
- 源编码方式。
- 传递函数解码。
- RGB 原色与矩阵变换。
- 参考白点。
- 色度适应。
- 目标空间定义。
- 目标编码。
- 色域状态。

禁止在缺少必要元数据时静默假定转换条件。

### 2.4 不得隐式丢失色彩信息

系统必须区分：

- 数值转换。
- 色域检测。
- 色域映射。
- 色彩裁剪。
- 输出编码。

这些是不同的操作，不应合并成一个不透明的转换函数。

### 2.5 色彩空间应当可扩展

CUS 当前以 OKLCH 作为重要的设计与分析空间，但领域模型不得绑定 OKLCH。

未来可以扩展：

- sRGB。
- Display P3。
- XYZ。
- CIELAB。
- CIELCh。
- OKLab。
- OKLCH。
- ICC Profile 驱动的色彩空间。
- 其他具有明确数学定义的色彩空间。

## 3. 基础概念与术语

### 3.1 Color Model：色彩模型

色彩模型描述色彩如何通过一组数学变量进行表示。

例如：

- RGB。
- CMYK。
- XYZ。
- HSL。
- HSV。

色彩模型定义变量结构和基本解释，但不一定完整描述设备、编码及参考条件。

### 3.2 Color Space：色彩空间

色彩空间是在特定定义条件下，对色彩坐标及其含义进行约束的体系。

一个可用于工程转换的色彩空间定义通常需要包含：

- 坐标模型。
- 坐标范围。
- 参考条件。
- 原色或变换定义。
- 白点。
- 传递函数（如果适用）。
- 转换规则。

例如，RGB 是一种色彩模型，而 sRGB 和 Display P3 是具有不同原色及色域定义的 RGB 色彩空间。

### 3.3 Color Encoding：色彩编码

色彩编码描述色彩数据如何以数值形式存储或传输。

例如：

- 线性 RGB。
- 非线性编码 RGB。
- 整数 RGB。
- 浮点 RGB。

同样的 RGB 数值，如果编码方式不同，不能直接认为代表相同的光强或色彩。

### 3.4 Transfer Function：传递函数

传递函数描述数值编码与线性光强之间的映射关系。

典型操作包括：

- Encode：线性值转换为编码值。
- Decode：编码值转换为线性值。

RGB 矩阵运算通常需要在线性 RGB 上进行，而不能直接对经过非线性传递函数编码的 RGB 数值执行线性矩阵变换。

sRGB 与 Display P3 通常采用相同或兼容的 sRGB 类传递曲线，但两者的原色及色域不同，因此不能混为同一个色彩空间。

### 3.5 White Point：白点

白点用于描述参考条件下的无彩色点。

常见参考白点包括：

- D50。
- D65。

白点是 XYZ、Lab 等空间解释的重要条件。

在色彩空间转换过程中，如果源空间与目标空间的参考白点不同，必须根据转换目标判断是否需要执行色度适应。

### 3.6 RGB Primaries：RGB 原色

RGB 原色定义红、绿、蓝三个基色的色度坐标。

不同 RGB 空间的原色不同，会形成不同的色域边界。

因此：

- sRGB 与 Display P3 的 RGB 三元组不能直接互换。
- RGB 数值相同不意味着色彩相同。
- RGB 空间转换必须考虑原色定义。

### 3.7 Chromatic Adaptation：色度适应

色度适应是不同参考白点之间的变换过程。

常见方法包括：

- Bradford。
- CAT02。
- CAT16。

CUS 应将色度适应作为独立转换步骤，而不是隐藏在普通 RGB 转换逻辑中。

具体采用何种方法，应由转换策略明确指定。

### 3.8 Rendering Intent：呈现意图

呈现意图描述源色域中的颜色如何映射到目标色域。

它与普通数学空间转换不同。

本规范要求将色域映射作为独立处理阶段，避免在基础空间转换中隐式执行。

### 3.9 Gamut：色域

色域表示某个色彩空间或设备能够表示或呈现的色彩范围。

必须区分：

- 数学空间的坐标定义域。
- 色彩空间的有效色域。
- 设备实际可呈现色域。
- 特定输出条件下的可用色域。

## 4. CUS 色彩空间分类

### 4.1 设备相关 RGB 空间

典型代表：

| 空间 | 特征 | 主要用途 |
|---|---|---|
| sRGB | Web 与常见显示设备的基础色彩空间 | Web、UI、通用输出 |
| Display P3 | 比 sRGB 更宽的显示色域 | 广色域显示与设计 |
| 其他 RGB Profile | 由原色、白点和传递函数定义 | 专业设备及扩展输出 |

设备相关空间的转换必须考虑其完整空间定义，不能只依赖 RGB 三个分量。

### 4.2 CIE XYZ 参考空间

CIE XYZ 是色度学中的重要参考空间。

其作用包括：

- 作为不同色彩空间之间的转换基础。
- 表达基于标准观察者与参考条件的色度信息。
- 为 Lab 等空间提供基础转换输入。

XYZ 不是简单的设备 RGB 空间。

其数值解释依赖观察者、照明体和参考条件等定义。

CUS 应将 XYZ 作为重要的连接空间，但不能因此将所有转换路径强制限制为 XYZ 中转。

### 4.3 CIELAB 与 CIELCh

CIELAB 以参考白点为基础建立近似感知均匀的色彩表示。

主要坐标：

- L*：明度。
- a*：红绿方向。
- b*：黄蓝方向。

CIELCh 将 Lab 转换为柱坐标：

- L*：明度。
- C*：彩度。
- h：色相角。

CIELAB 并非在所有色彩区域都具有严格均匀的感知差异，其感知均匀性存在局限。

CUS 不得将 Lab 的数值差异直接等同于所有条件下的视觉差异。

### 4.4 OKLab 与 OKLCH

OKLab 是面向感知均匀性设计的色彩表示空间。

OKLCH 是 OKLab 的柱坐标表达。

| 空间 | 坐标 | 主要用途 |
|---|---|---|
| OKLab | L、a、b | 感知相关色彩分析 |
| OKLCH | L、C、h | 明度、彩度和色相控制 |

OKLCH 是 CUS 当前重点支持的设计空间，适合：

- 色阶构建。
- 明度分析。
- 彩度控制。
- 色相关系分析。
- 主题色生成。
- 设计色彩调整。

但必须明确以下限制：

1. OKLab 并不是与 CIE XYZ 完全同类的物理参考空间。
2. OKLab 的标准定义与线性 sRGB/D65 约定相关，其他空间需要通过明确的转换路径进入。
3. OKLCH 的 L、C、h 不是线性物理量。
4. 接近无彩色区域时，色相角可能不稳定或没有明确意义。
5. OKLCH 中数学上有效的坐标不一定落在 sRGB 或 Display P3 的可用色域内。
6. 不能仅凭 OKLCH 数值判断最终显示设备的呈现能力。

## 5. 色彩空间注册体系

### 5.1 注册目标

CUS 应建立统一的 Color Space Registry。

该注册体系负责：

- 管理已支持的色彩空间。
- 描述空间坐标语义。
- 管理空间之间的转换能力。
- 提供空间元数据。
- 查询空间兼容性。
- 支持未来扩展。

### 5.2 ColorSpaceDefinition

建议采用以下领域结构：

```ts
interface ColorSpaceDefinition {
  id: string;
  name: string;
  model: string;

  components: ColorComponentDefinition[];

  referenceWhite?: WhitePointDefinition;
  primaries?: RGBPrimariesDefinition;
  transferFunction?: TransferFunctionDefinition;

  connectionSpace?: string;
  gamutDefinition?: GamutDefinition;

  category:
    | "device-rgb"
    | "connection"
    | "perceptual"
    | "device-profile"
    | "other";

  version: string;
}
```

其中：

- `id`：空间唯一标识。
- `name`：空间名称。
- `model`：坐标模型。
- `components`：坐标分量定义。
- `referenceWhite`：参考白点。
- `primaries`：RGB 原色。
- `transferFunction`：编码函数。
- `connectionSpace`：关联的连接空间。
- `gamutDefinition`：色域定义。
- `category`：空间分类。
- `version`：空间定义版本。

以上是目标领域模型，不意味着当前 `color` 包已经实现该接口。

### 5.3 注册规则

每个注册空间必须：

1. 具有稳定且唯一的标识。
2. 明确坐标数量和顺序。
3. 明确坐标单位及范围。
4. 明确适用的参考条件。
5. 明确是否存在传递函数。
6. 明确转换所需的其他参数。
7. 提供有效性验证规则。
8. 提供至少一种可验证的转换路径，或明确声明暂不支持转换。

不得通过名称猜测空间定义。

## 6. 色彩领域模型

### 6.1 ColorValue

CUS 的 ColorValue 必须携带空间标识。

建议结构：

```ts
interface ColorValue {
  spaceId: string;

  components: number[];

  alpha?: number;

  encoding?: string;

  metadata?: ColorMetadata;
}
```

基本约束：

- `spaceId` 必须有效。
- `components` 的长度必须符合空间定义。
- `alpha` 不属于色彩空间坐标本身，应作为独立属性处理。
- `encoding` 必须与空间定义兼容。
- `metadata` 用于保存转换所需的参考条件或来源信息。

### 6.2 ColorMetadata

```ts
interface ColorMetadata {
  referenceWhite?: string;

  profileId?: string;

  observer?: string;

  illuminant?: string;

  source?: string;

  provenance?: string;
}
```

元数据字段应按实际需要使用，不应为了形式完整而填入没有依据的默认值。

### 6.3 ColorReference

ColorReference 用于描述色彩值所依赖的参考条件。

例如：

- 参考白点。
- 标准观察者。
- 光源条件。
- ICC Profile。
- 转换来源。

它可以由空间定义提供，也可以由具体色彩数据覆盖。

### 6.4 ColorTransform

```ts
interface ColorTransform {
  sourceSpaceId: string;

  targetSpaceId: string;

  operations: ColorTransformOperation[];

  precision: ColorPrecisionPolicy;

  chromaticAdaptation?: string;

  gamutPolicy: GamutPolicy;

  version: string;
}
```

该结构用于描述一次明确的转换计划，而不是仅仅记录最终的目标空间。

### 6.5 GamutStatus

```ts
type GamutStatus =
  | "in-gamut"
  | "out-of-gamut"
  | "near-boundary"
  | "indeterminate";
```

色域状态必须与目标色彩空间或目标设备关联。

不能脱离目标空间给一个色彩值赋予绝对的“越界”属性。

## 7. 统一色彩转换架构

### 7.1 转换总体流程

```mermaid
flowchart TD
    A["输入 ColorValue"] --> B["解析源空间定义"]
    B --> C["验证坐标与元数据"]
    C --> D["解析源编码"]
    D --> E["传递函数解码"]
    E --> F["源空间基础转换"]
    F --> G["连接空间或中间空间"]
    G --> H["必要时执行色度适应"]
    H --> I["转换到目标空间"]
    I --> J["目标空间有效性检查"]
    J --> K["色域状态检测"]
    K --> L{"是否要求色域映射"}
    L -->|否| M["保留原始目标坐标及状态"]
    L -->|是| N["执行显式色域映射"]
    N --> O["记录映射结果"]
    M --> P["返回转换结果"]
    O --> P
```

### 7.2 转换阶段职责

| 阶段 | 职责 |
|---|---|
| 输入解析 | 识别源色彩空间与编码 |
| 数据验证 | 检查坐标、范围及必要元数据 |
| 解码 | 将非线性编码转换为线性表示 |
| 基础转换 | 执行矩阵或空间定义规定的转换 |
| 白点处理 | 按需要执行色度适应 |
| 目标转换 | 计算目标空间坐标 |
| 色域检测 | 判断目标空间或设备是否可呈现 |
| 色域映射 | 按明确策略处理超出目标色域的色彩 |
| 输出编码 | 根据目标空间编码要求生成输出数据 |

### 7.3 转换路径选择

CUS 应支持转换图（Color Transform Graph）。

转换图由注册空间及其可用转换操作构成。

转换路径选择应考虑：

- 转换是否数学有效。
- 所需元数据是否完整。
- 是否需要色度适应。
- 是否经过不必要的中间空间。
- 数值精度和误差。
- 是否引入不可逆操作。
- 是否发生色域信息损失。

系统不得仅根据转换步骤数量最少来判断路径最优。

### 7.4 转换操作类型

建议至少支持：

```ts
type ColorTransformOperation =
  | "transfer-decode"
  | "transfer-encode"
  | "matrix-transform"
  | "chromatic-adaptation"
  | "perceptual-transform"
  | "profile-transform"
  | "gamut-check"
  | "gamut-map";
```

每种操作必须具有明确的输入、输出和适用条件。

## 8. 关键转换规则

### 8.1 RGB 转换

RGB 空间转换必须考虑：

- RGB 原色。
- 白点。
- 传递函数。
- 目标空间。
- 必要的色度适应。

典型的 RGB 转换流程：

1. 解析源 RGB 空间。
2. 对编码 RGB 执行传递函数解码。
3. 获得线性 RGB。
4. 转换至 XYZ 或其他定义明确的连接空间。
5. 根据需要执行色度适应。
6. 转换至目标线性 RGB。
7. 执行目标色域检测。
8. 根据要求执行色域映射。
9. 对目标线性 RGB 执行传递函数编码。

### 8.2 XYZ 转换

XYZ 转换必须明确：

- 使用的标准观察者。
- 参考白点。
- 输入数据的归一化约定。
- 与目标空间的关系。

如果转换过程需要跨越不同参考白点，必须显式处理色度适应。

### 8.3 Lab 转换

Lab 转换必须提供对应参考白点。

不得在没有参考白点的情况下，将 Lab 数值当作具有唯一解释的通用色彩值。

### 8.4 OKLab 转换

OKLab 转换应使用经过验证的数学实现。

当输入不是标准线性 sRGB/D65 约定时，必须先建立正确的转换路径。

不得直接将 Display P3 的编码 RGB 数值送入仅接受线性 sRGB 的 OKLab 转换实现。

### 8.5 OKLCH 色相处理

OKLCH 的色相角必须采用明确的角度约定。

建议：

- 统一使用角度制。
- 统一规范化到 `[0, 360)`。
- 色相插值采用圆周角度运算。
- 处理跨越 0°/360° 的情况。
- 对低彩度区域的色相不稳定性进行特殊处理。

当彩度接近零时，色相可能没有可靠的感知意义。

此时不得将数值噪声产生的色相变化误判为真实色彩关系变化。

## 9. 色域检测与映射

### 9.1 色域检测

色域检测必须针对明确的目标空间。

例如：

- 是否在 sRGB 色域内。
- 是否在 Display P3 色域内。
- 是否满足某个设备 Profile 的可呈现范围。

系统应返回：

- 目标空间标识。
- 色域状态。
- 检测方法。
- 必要的误差或容差。
- 检测结果的可信程度。

### 9.2 不得隐式裁剪

禁止在普通色彩转换函数内部默认执行：

```ts
component = Math.max(0, Math.min(1, component));
```

这种处理可能改变色彩的明度、彩度和色相关系。

如果调用者要求输出必须符合某个 RGB 色域，系统必须明确执行：

1. 色域检测。
2. 色域映射策略选择。
3. 映射操作。
4. 映射结果验证。

### 9.3 色域映射策略

色域映射可以包含：

- Channel Clipping。
- Chroma Reduction。
- Perceptual Gamut Mapping。
- 基于目标色域边界的映射。
- Profile 驱动的映射。

不同策略会产生不同的视觉结果。

CUS 应将策略作为独立配置，并保留映射前后的色彩数据。

具体的色域边界与映射算法由 CUS-01-04 进一步定义。

### 9.4 映射结果记录

建议记录：

```ts
interface GamutMappingResult {
  original: ColorValue;

  mapped: ColorValue;

  targetSpaceId: string;

  strategy: string;

  gamutStatusBefore: GamutStatus;

  gamutStatusAfter: GamutStatus;

  informationLoss?: string;
}
```

不得用映射后的值覆盖原始输入值。

## 10. 数值精度与确定性

### 10.1 内部精度

内部计算应优先使用浮点数。

关键转换阶段不得过早执行整数化或小数位截断。

### 10.2 精度策略

建议区分：

| 场景 | 精度原则 |
|---|---|
| 内部空间转换 | 保留足够的浮点精度 |
| 多步转换 | 避免中间阶段重复舍入 |
| 色域检测 | 使用明确的容差 |
| 视觉分析 | 结合算法误差与感知指标 |
| CSS 输出 | 按目标语法和输出要求进行序列化 |
| 数据持久化 | 保留必要精度与空间元数据 |

### 10.3 舍入原则

舍入应尽量发生在最终输出阶段。

内部转换结果不得因为 UI 显示格式而被提前截断。

### 10.4 确定性

在相同输入、空间定义、转换策略和算法版本下，转换结果应具有可重复性。

如果算法版本、Profile 或转换策略发生变化，必须能够识别结果差异的来源。

### 10.5 缓存

转换结果可以缓存。

缓存键至少应考虑：

- 输入坐标。
- 源空间标识。
- 目标空间标识。
- 相关参考条件。
- 转换算法版本。
- 色度适应策略。
- 色域映射策略。

不能只用 RGB 三元组作为转换缓存键。

## 11. CSS 与 Web 输出兼容

### 11.1 输出原则

CUS 的内部色彩领域模型不应直接依赖 CSS 字符串。

CSS 应作为外部序列化目标之一。

### 11.2 序列化职责

输出模块负责：

- 选择目标 CSS 色彩语法。
- 确定目标空间。
- 执行必要的转换。
- 判断浏览器与目标语法的兼容性。
- 处理输出精度。
- 保留或显式处理 Alpha。

### 11.3 广色域输出

对于 Display P3 等广色域输出，必须明确目标环境和输出格式。

不得在缺少目标空间声明时，将广色域数值直接写入 sRGB 输出。

### 11.4 兼容性边界

色彩转换核心不负责判断所有浏览器、操作系统和显示设备的实际色彩呈现能力。

这些属于输出环境与运行时兼容性问题。

## 12. API 设计建议

### 12.1 空间注册

```ts
interface ColorSpaceRegistry {
  register(definition: ColorSpaceDefinition): void;

  get(spaceId: string): ColorSpaceDefinition | undefined;

  has(spaceId: string): boolean;

  list(): ColorSpaceDefinition[];
}
```

### 12.2 色彩转换

```ts
interface ColorConversionService {
  convert(
    color: ColorValue,
    targetSpaceId: string,
    options?: ColorConversionOptions
  ): ColorConversionResult;
}
```

### 12.3 转换选项

```ts
interface ColorConversionOptions {
  chromaticAdaptation?: string;

  gamutPolicy?: GamutPolicy;

  precision?: ColorPrecisionPolicy;

  preserveOutOfGamut?: boolean;
}
```

### 12.4 转换结果

```ts
interface ColorConversionResult {
  color: ColorValue;

  sourceSpaceId: string;

  targetSpaceId: string;

  transformPath: string[];

  gamutStatus: GamutStatus;

  diagnostics: ColorConversionDiagnostic[];
}
```

### 12.5 错误分类

建议至少包括：

- `UNKNOWN_COLOR_SPACE`
- `INVALID_COMPONENT_COUNT`
- `INVALID_COMPONENT_VALUE`
- `MISSING_REFERENCE_WHITE`
- `MISSING_PROFILE`
- `UNSUPPORTED_TRANSFORM`
- `INVALID_TRANSFER_FUNCTION`
- `CHROMATIC_ADAPTATION_FAILED`
- `GAMUT_MAPPING_FAILED`
- `PRECISION_LIMIT_EXCEEDED`

错误必须包含足够的上下文，帮助定位输入数据、转换路径和失败阶段。

## 13. 与现有 Monorepo 的职责映射

以下为目标架构建议，不代表所有职责已经在当前仓库中完整实现。

| 包 | 建议职责 |
|---|---|
| `color` | 基础色彩值、空间标识及基础类型 |
| `color-engine` | 空间转换、传递函数、色度适应及转换路径 |
| `core` | 公共基础类型、错误和通用约束 |
| `validation` | 色彩数据、空间定义和转换结果验证 |
| `export` | CSS 等目标格式的序列化与输出 |
| `palette` | 基于色彩领域模型的调色板表达 |
| `palette-engine` | 调色板生成与色彩策略计算 |

### 13.1 关键边界

`color` 不应承担所有转换算法。

`color-engine` 不应承担主题设计策略。

`export` 不应重新实现一套独立的色彩转换体系。

`palette-engine` 不应绕过统一色彩领域模型，直接混用不同空间的坐标。

所有需要跨空间转换的业务，应通过统一转换服务完成。

## 14. 测试规范

### 14.1 空间定义测试

验证：

- 空间标识唯一。
- 坐标分量定义正确。
- 白点与原色定义完整。
- 传递函数定义正确。
- 空间注册与查询稳定。

### 14.2 转换测试

必须覆盖：

- sRGB 与 XYZ。
- Display P3 与 XYZ。
- XYZ 与 Lab。
- XYZ 与 OKLab 的正确转换路径。
- OKLab 与 OKLCH。
- sRGB 与 Display P3。
- 不同白点之间的色度适应。

### 14.3 数值测试

必须验证：

- 已知参考样例。
- 正向与反向转换误差。
- 多次转换的误差累积。
- 浮点精度边界。
- 色相角跨越边界。
- 低彩度区域的稳定性。

往返转换不要求所有空间都达到数学上的绝对相等，但必须定义可接受的误差范围。

### 14.4 色域测试

必须覆盖：

- 目标色域内的色彩。
- 明确超出目标色域的色彩。
- 接近色域边界的色彩。
- 不同目标色域之间的状态变化。
- 显式色域映射。
- 禁止隐式裁剪。

### 14.5 确定性测试

相同输入及转换条件重复执行时，应获得一致结果。

不同算法版本应具有独立测试基线。

## 15. 验收标准

本规范进入 Accepted 状态前，至少满足：

1. 所有色彩值都具有明确的空间标识。
2. 色彩空间注册体系能够管理空间定义。
3. RGB 传递函数与线性 RGB 处理正确。
4. RGB 转换能够识别不同原色与白点。
5. XYZ、Lab、OKLab 和 OKLCH 具有明确的转换路径。
6. 不同白点之间的转换能够显式执行色度适应。
7. 色域检测与色域映射相互独立。
8. 默认转换不发生静默裁剪。
9. 转换结果能够追踪源空间、目标空间和转换路径。
10. 内部计算与输出舍入相互独立。
11. 转换算法具有可重复的测试结果。
12. 现有 `color` 与 `color-engine` 包能够逐步迁移到统一领域模型。

## 16. 实施阶段建议

### Phase 1：领域模型统一

- 定义 ColorValue。
- 定义 ColorSpaceDefinition。
- 定义 ColorMetadata。
- 建立空间注册机制。
- 梳理现有空间标识和坐标类型。

### Phase 2：转换引擎统一

- 统一传递函数处理。
- 统一 RGB 与 XYZ 转换。
- 建立白点及色度适应机制。
- 统一 Lab、OKLab、OKLCH 转换入口。

### Phase 3：色域管理

- 建立目标色域检测。
- 分离色域检测和映射。
- 建立映射结果记录。
- 消除不透明的隐式裁剪。

### Phase 4：业务迁移

- 迁移 Palette。
- 迁移 Theme。
- 迁移 Semantic。
- 迁移 Export。
- 清理重复的空间转换逻辑。

### Phase 5：验证与稳定化

- 建立参考色彩测试集。
- 建立转换误差基线。
- 建立空间转换性能基准。
- 建立版本兼容策略。

## 17. 禁止事项

以下实现方式不符合本规范：

1. 使用没有空间标识的通用 RGB 三元组作为领域色彩对象。
2. 将 sRGB 与 Display P3 当作同一种 RGB 空间。
3. 对非线性编码 RGB 直接执行线性矩阵变换。
4. 忽略 Lab 转换所需的参考白点。
5. 将 OKLCH 视为不受色域限制的显示格式。
6. 在色彩转换中隐式执行通道裁剪。
7. 将色域映射与基础空间转换混为一体。
8. 在内部计算阶段过早舍入。
9. 在多个业务包中重复实现不同版本的色彩转换。
10. 将 CSS 字符串作为唯一的内部色彩数据结构。

## 18. 与其他规范的关系

| 规范 | 关系 |
|---|---|
| CUS-00-01 | 产品定位与核心设计原则 |
| CUS-00-03 | 架构决策与设计约束 |
| CUS-00-04 | 核心术语与领域词汇 |
| CUS-01-01 | 色彩认知与分析方法论 |
| CUS-01-03 | 感知明度、彩度与色相分析 |
| CUS-01-04 | 色域边界与色域映射 |
| CUS-01-05 | 色差、对比度与感知评价指标 |
| CUS-04 系列 | 色彩分析、优化与生成引擎 |
| CUS-05 系列 | 主题与设计 Token 系统 |

## 19. 最终设计结论

CUS 必须建立一个空间无关、语义明确、转换可追踪的色彩领域模型。

OKLCH 是重要的设计和分析空间，但不是整个系统唯一的色彩表示基础。

色彩空间转换必须成为独立、统一、可验证的基础设施，而不能散落在调色板、主题、语义色彩和导出模块中。

本规范确立以下工程原则：

- Color Is Not Just a Triple.
- Every Color Has a Space.
- Conversion Must Be Explicit.
- Gamut Mapping Must Be Intentional.
- Preserve Before Transforming.

**核心结论：先建立正确的色彩语义，再执行色彩计算；先保留色彩信息，再决定如何呈现。**