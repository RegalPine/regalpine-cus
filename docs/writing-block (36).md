# CUS-08-02 核心 API、数据契约与扩展规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-08-02 |
| 规范名称 | 核心 API、数据契约与扩展规范 |
| 所属系列 | CUS-08 Engineering Architecture & Release Governance |
| 版本 | v1.0.0 |
| 状态 | Proposed |
| 规范级别 | API Architecture / Data Contract / Extensibility |
| 适用范围 | 公共 API、领域契约、数据交换、序列化、错误处理和扩展机制 |
| 上游规范 | CUS-00 至 CUS-08-01 |

---

## 1. 目的

本规范定义 CUS 核心 API、领域数据契约、跨 Package 数据交换和扩展协议。

CUS 具有多个相互协作但职责不同的领域模块。各模块需要交换颜色、色调、关系、Theme、分析结果、质量评价、诊断发现和报告等数据。

如果缺少统一的数据契约和 API 治理，系统容易出现：

- 不同模块重复定义相同概念。
- 领域模型与 UI 数据结构混合。
- API 参数和返回值缺乏稳定性。
- 不同版本之间无法可靠交换数据。
- 扩展模块直接访问内部实现。
- 错误处理方式不一致。
- 运行时验证不足。
- 数据序列化后无法恢复原始语义。

本规范建立以下基本原则：

**API 表达能力边界，数据契约表达语义边界，版本机制保护兼容性，扩展协议保护系统开放性。**

## 2. 核心设计原则

### 2.1 Domain Model 与 Data Contract 分离

领域模型用于表达领域概念、约束和行为。

数据契约用于跨模块、跨进程、跨运行环境交换数据。

二者可以存在映射关系，但不能默认等同。

例如：

- `Color`：领域颜色对象。
- `ColorDTO`：颜色传输结构。
- `ColorAnalysisRequest`：分析请求契约。
- `ColorAnalysisResult`：分析结果契约。

不得将领域对象的内部实现直接作为永久公共协议。

### 2.2 API First

所有对外能力必须先定义稳定契约，再实现具体逻辑。

API 设计必须说明：

- 能力定位。
- 输入参数。
- 输出结构。
- 前置条件。
- 错误类型。
- 执行特征。
- 版本要求。
- 运行环境要求。

### 2.3 Explicit Contract

禁止依赖隐式约定。

例如：

- 不能通过颜色字符串的长度猜测颜色空间。
- 不能通过空数组猜测未提供或不适用。
- 不能通过 `null` 同时表达未知、缺失和清除。
- 不能通过普通数字字段猜测单位。
- 不能通过对象属性顺序表达语义。

### 2.4 Stable Semantic Identity

领域对象应拥有稳定的语义身份。

名称、展示标签、颜色值和数据库主键不能相互替代。

### 2.5 Explicit Versioning

公共数据契约必须具备版本策略。

不能因为 TypeScript 编译通过，就认为不同版本之间兼容。

### 2.6 Extension Isolation

扩展只能通过正式扩展协议接入。

不得直接依赖其他模块的私有状态、内部类和未声明函数。

## 3. API 分层

### 3.1 API 类型

CUS API 分为五类：

| 类型 | 职责 | 主要消费者 |
|---|---|---|
| Domain API | 领域操作和算法能力 | 领域模块 |
| Application API | 业务用例和工作流 | Studio、应用 |
| Integration API | 跨模块、外部系统数据交换 | 外部集成 |
| Extension API | 插件和扩展能力 | 扩展开发者 |
| Presentation API | UI 展示和交互状态 | Studio UI |

不同 API 类型不能混为一个公共入口。

### 3.2 Domain API

Domain API 应表达纯粹的领域能力。

例如：

```ts
interface ColorConversionService {
  convert(
    input: Color,
    targetSpace: ColorSpaceId
  ): ColorConversionResult;
}
```

领域 API 不应承担：

- 页面状态管理。
- 文件下载。
- UI 通知。
- 用户会话管理。
- 浏览器 DOM 操作。

### 3.3 Application API

Application API 负责组织领域能力。

例如：

```ts
interface ColorAnalysisApplicationService {
  analyze(
    request: ColorAnalysisRequest
  ): Promise<ColorAnalysisResult>;
}
```

Application API 可以处理：

- 用例编排。
- 多领域服务协调。
- 执行上下文。
- 任务状态。
- 结果聚合。

但不能重新实现领域算法。

### 3.4 Integration API

Integration API 面向外部系统和跨模块交互。

必须具备：

- 明确的输入输出结构。
- 稳定的标识符。
- 版本信息。
- 运行时校验。
- 错误契约。
- 兼容性策略。

### 3.5 Extension API

Extension API 是公开的扩展点。

必须定义：

- 扩展身份。
- 扩展版本。
- 能力声明。
- 依赖要求。
- 注册协议。
- 生命周期。
- 错误隔离策略。

### 3.6 Presentation API

Presentation API 为 Studio UI 提供 ViewModel 和交互状态。

不得直接把 Presentation API 当作领域公共 API。

## 4. API 命名规范

### 4.1 命名原则

API 名称应表达领域行为或业务意图。

推荐：

```ts
analyzeColor()
evaluateTheme()
validateAccessibility()
compareRelationships()
generateCandidates()
createExplanationReport()
```

不推荐：

```ts
doColor()
processData()
handleTheme()
execute()
runTask()
```

### 4.2 类型命名

建议采用：

| 类型 | 命名形式 |
|---|---|
| 请求 | `XxxRequest` |
| 响应 | `XxxResult` |
| 选项 | `XxxOptions` |
| 上下文 | `XxxContext` |
| 配置 | `XxxConfig` |
| DTO | `XxxDTO` |
| 错误 | `XxxError` |
| 事件 | `XxxEvent` |
| 快照 | `XxxSnapshot` |
| 版本 | `XxxVersion` |

### 4.3 禁止模糊名称

不得将公共接口命名为：

- `Data`。
- `Info`。
- `Object`。
- `Config`，除非明确限定所属领域。
- `Result`，除非具有明确所属上下文。

## 5. 标识符体系

### 5.1 标识符类型

CUS 应区分：

- Entity ID。
- Value Identity。
- Reference ID。
- Version ID。
- Execution ID。
- Artifact ID。
- Extension ID。

### 5.2 ID 设计

公共 API 不应要求使用者依赖数据库自增 ID。

推荐使用稳定且可序列化的字符串标识符。

```ts
type ColorId = string & {
  readonly __brand: "ColorId";
};

type ThemeId = string & {
  readonly __brand: "ThemeId";
};

type FindingId = string & {
  readonly __brand: "FindingId";
};
```

### 5.3 ID 与值对象区分

Color 的颜色值不能自动等同于 Color ID。

相同颜色值可以存在于多个不同语义上下文中。

例如，同一个颜色值可以分别作为：

- 品牌主色。
- 按钮强调色。
- 图表系列颜色。

因此，值相同不代表领域身份相同。

### 5.4 ID 生成

ID 生成策略必须：

- 避免碰撞。
- 支持序列化。
- 不依赖 UI。
- 不依赖数据库实现。
- 可在不同运行环境中使用。

具体生成算法由工程实现确定。

## 6. 核心数据类型

### 6.1 ColorSpaceId

```ts
type ColorSpaceId =
  | "srgb"
  | "srgb-linear"
  | "display-p3"
  | "hsl"
  | "hsv"
  | "hwb"
  | "xyz-d65"
  | "xyz-d50"
  | "lab"
  | "lch"
  | "oklab"
  | "oklch";
```

空间名称必须具有明确语义。

不同颜色空间中的相同数值不能被视为相同颜色。

### 6.2 ColorDTO

```ts
interface ColorDTO {
  schemaVersion: string;

  space: ColorSpaceId;

  components: number[];

  alpha: number;

  metadata?: Record<string, unknown>;
}
```

要求：

- `space` 必须明确。
- `components` 的长度和范围由对应空间定义。
- `alpha` 必须明确。
- 不得默认所有颜色都是 sRGB。
- 不得在序列化时静默裁剪超出目标色域的值。

### 6.3 ColorConversionResult

```ts
interface ColorConversionResult {
  source: ColorDTO;

  target: ColorDTO;

  conversionMethod: string;

  gamutStatus:
    | "in-gamut"
    | "out-of-gamut"
    | "mapped"
    | "unknown";

  precision: {
    internal: string;
    output: string;
  };

  warnings: string[];
}
```

色域映射和颜色空间转换必须分开表达。

### 6.4 TonalProfileDTO

```ts
interface TonalProfileDTO {
  schemaVersion: string;

  lightnessModel: string;

  range: {
    minimum: number;
    maximum: number;
  };

  distribution: Array<{
    interval: string;
    value: number;
  }>;

  proportions: Array<{
    interval: string;
    ratio: number;
  }>;

  confidence?: number;
}
```

Tonal Range、Distribution 和 Proportion 必须保持独立。

不得将三者合并成单一的 `tonalScore`。

### 6.5 RelationshipGraphDTO

```ts
interface RelationshipGraphDTO {
  schemaVersion: string;

  nodes: Array<{
    id: string;
    colorReference: string;
    role?: string;
  }>;

  edges: Array<{
    id: string;
    source: string;
    target: string;
    relationType: string;
    direction: "directed" | "undirected";
    strength?: number;
    context?: string;
  }>;
}
```

关系图必须保留：

- 节点身份。
- 关系方向。
- 关系类型。
- 关系上下文。

不得将关系图简化为颜色数组。

### 6.6 ThemeDTO

```ts
interface ThemeDTO {
  schemaVersion: string;

  id: string;

  name: string;

  revision: number;

  modes: ThemeModeDTO[];

  metadata?: Record<string, unknown>;
}

interface ThemeModeDTO {
  id: string;

  name: string;

  tokens: Record<string, ThemeTokenDTO>;
}

interface ThemeTokenDTO {
  id: string;

  role: string;

  value: ColorDTO;

  description?: string;
}
```

实际 Theme 结构应以 CUS-05 系列领域模型为准。

本 DTO 仅定义跨模块传输要求。

## 7. 数据契约设计

### 7.1 契约所有权

每个领域模型必须有明确的所有权 Package。

例如：

| 契约 | 所有者 |
|---|---|
| ColorDTO | color-science |
| TonalProfileDTO | tonal |
| RelationshipGraphDTO | relationships |
| ThemeDTO | theme |
| QualityEvaluationResult | evaluation |
| AccessibilityValidationResult | accessibility |
| VisualRegressionResult | visual-regression |
| ExplanationReport | application/reporting |

跨模块使用时，应引用所有者的公共契约，而不是复制定义。

### 7.2 DTO 映射

领域对象与 DTO 之间应具有显式映射。

```ts
interface Mapper<TDomain, TDTO> {
  toDTO(domain: TDomain): TDTO;

  fromDTO(dto: TDTO): TDomain;
}
```

实际映射还必须进行输入验证和版本处理。

### 7.3 契约完整性

任何公共 DTO 必须定义：

- 必填字段。
- 可选字段。
- 字段语义。
- 单位。
- 数值范围。
- 默认值。
- 版本要求。
- 空值语义。
- 序列化方式。

### 7.4 Optional 与 Nullable

必须区分：

```ts
interface Example {
  optionalValue?: string;

  nullableValue: string | null;
}
```

语义：

- Optional：字段可以不存在。
- Nullable：字段存在，但值可以为空。

不得将二者混用。

### 7.5 Unknown 与 Not Applicable

未知值和不适用值必须明确表达。

推荐：

```ts
type MeasurementValue =
  | {
      status: "available";
      value: number;
    }
  | {
      status: "unknown";
      reason?: string;
    }
  | {
      status: "not-applicable";
      reason?: string;
    };
```

禁止使用 `0` 同时表达未知、不适用和真实测量结果。

## 8. 数值与单位契约

### 8.1 数值类型

公共契约必须明确：

- 数值含义。
- 单位。
- 有效范围。
- 精度。
- 是否允许负值。
- 是否允许无穷值。
- 是否允许 NaN。

JSON 传输不得包含 NaN 或 Infinity。

### 8.2 单位显式化

例如：

```ts
interface ViewportDTO {
  width: number;
  height: number;
  unit: "css-px";
}

interface AngleDTO {
  value: number;
  unit: "degree";
}
```

### 8.3 比例与百分比

比例和百分比必须区分。

例如：

- `0.25` 表示比例。
- `25` 表示百分比数值。

不得在没有契约说明的情况下混用。

### 8.4 色彩精度

不得在 API 层统一采用固定小数位作为所有颜色空间的精度标准。

精度策略应由颜色空间、计算用途和序列化要求共同确定。

## 9. API 输入输出规范

### 9.1 请求契约

请求应包含：

- 请求参数。
- 上下文。
- 可选执行选项。
- 兼容版本信息。

示例：

```ts
interface ColorAnalysisRequest {
  requestId?: string;

  input: ColorDTO[];

  context: {
    purpose?: string;
    background?: ColorDTO;
    targetColorSpace?: ColorSpaceId;
  };

  options?: {
    includeTonalAnalysis?: boolean;
    includeRelationshipAnalysis?: boolean;
    includeGamutAnalysis?: boolean;
  };
}
```

### 9.2 响应契约

响应必须区分：

- 成功结果。
- 部分成功。
- 失败。
- 取消。
- 无法判断。

推荐采用显式结果类型：

```ts
type Result<T, E> =
  | {
      ok: true;
      value: T;
    }
  | {
      ok: false;
      error: E;
    };
```

对于异步任务，任务状态应独立建模。

### 9.3 不得隐式吞掉错误

API 不得通过：

- 返回空对象。
- 返回默认颜色。
- 返回空数组。
- 返回固定分数。

来掩盖真实失败。

## 10. 错误模型

### 10.1 错误分类

统一定义以下错误类别：

| 类别 | 含义 |
|---|---|
| Validation Error | 输入验证失败 |
| Domain Error | 违反领域规则 |
| Constraint Error | 违反约束 |
| Compatibility Error | 版本或契约不兼容 |
| Capability Error | 当前模块不支持该能力 |
| Resource Error | 资源不可用 |
| Execution Error | 执行失败 |
| Internal Error | 未预期内部错误 |

### 10.2 Error Contract

```ts
interface CUSError {
  code: string;

  category: string;

  message: string;

  details?: Record<string, unknown>;

  retryable: boolean;

  correlationId?: string;
}
```

### 10.3 错误代码

错误代码必须稳定且具有命名空间。

例如：

```text
CUS.COLOR.INVALID_COMPONENT
CUS.COLOR.UNSUPPORTED_SPACE
CUS.TONAL.INVALID_PROFILE
CUS.THEME.MISSING_TOKEN
CUS.THEME.INVALID_MODE
CUS.EVALUATION.INVALID_CONTEXT
CUS.ACCESSIBILITY.CONTRAST_FAILURE
CUS.EXTENSION.INCOMPATIBLE_VERSION
```

错误代码不能依赖异常类名。

### 10.4 错误信息

错误信息应：

- 适合开发者诊断。
- 能定位错误对象。
- 不包含敏感数据。
- 不将内部堆栈直接暴露给普通使用者。

### 10.5 Partial Failure

对于支持部分结果的批量分析，应明确返回成功项、失败项和整体状态。

不能把部分失败伪装成完整成功。

## 11. API 执行模型

### 11.1 同步 API

适用于：

- 颜色转换。
- 简单数值计算。
- 小规模关系分析。
- 轻量级规则验证。

### 11.2 异步 API

适用于：

- 大规模主题分析。
- 复杂候选生成。
- 多场景预览。
- 视觉回归。
- 综合报告生成。

### 11.3 Execution Context

```ts
interface ExecutionContext {
  executionId: string;

  correlationId?: string;

  cancellationSignal?: AbortSignal;

  deadline?: string;

  metadata?: Record<string, unknown>;
}
```

公共 API 应根据实际运行环境决定是否提供取消和超时能力。

### 11.4 Progress

长任务可以提供进度事件。

```ts
interface ExecutionProgress {
  executionId: string;

  phase: string;

  completed: number;

  total?: number;

  message?: string;
}
```

进度值不能被解释为质量评分或最终完成程度。

### 11.5 Cancellation

取消任务必须具有明确语义。

系统应区分：

- 已取消。
- 已完成。
- 无法取消。
- 取消请求已提交。

不能在尚未停止时提前返回任务已取消。

## 12. 数据序列化与持久化契约

### 12.1 序列化格式

JSON 作为基础交换格式。

需要二进制数据时，应采用独立的二进制载荷协议，不应将大量二进制内容直接编码到普通 DTO。

### 12.2 Schema

正式 DTO 应具有可验证的 Schema。

可使用 JSON Schema 或等价机制描述：

- 字段类型。
- 必填属性。
- 数值范围。
- 枚举值。
- 对象结构。
- 版本标识。

### 12.3 序列化稳定性

序列化必须满足：

- 可预测。
- 可验证。
- 可迁移。
- 可测试。
- 可追踪版本。

不得依赖对象属性的序列化顺序表达语义。

### 12.4 数据迁移

旧版本数据读取时，应经过明确迁移过程。

不得在读取时静默修改原始持久化内容。

迁移应记录：

- 来源版本。
- 目标版本。
- 迁移规则。
- 迁移时间。
- 迁移结果。
- 错误信息。

### 12.5 数据完整性

对 Theme、分析结果和报告等重要资产，应支持完整性检查。

可以使用校验摘要验证数据是否被意外修改。

## 13. API 版本治理

### 13.1 版本维度

必须区分：

- Package Version。
- Public API Version。
- Data Schema Version。
- Extension API Version。
- Algorithm Version。

这几个版本具有不同含义，不应统一混为一个版本号。

### 13.2 Semantic Versioning

正式发布 Package 应遵循 Semantic Versioning。

- MAJOR：不兼容变化。
- MINOR：向后兼容的新能力。
- PATCH：向后兼容的修复。

### 13.3 API 兼容性

以下变化通常属于不兼容变化：

- 删除公共字段。
- 修改字段类型。
- 改变单位。
- 改变默认行为。
- 改变枚举语义。
- 改变错误代码含义。
- 修改接口执行语义。

### 13.4 新增字段

新增字段是否兼容，取决于消费方是否能够忽略未知字段，以及旧数据是否能够继续被解析。

公共协议必须明确这一点。

### 13.5 Deprecation

废弃 API 必须：

1. 标记 Deprecated。
2. 说明替代 API。
3. 提供迁移说明。
4. 给出预计移除版本。
5. 在正式移除前保留兼容窗口。

不得无预告删除已发布公共 API。

## 14. 扩展架构

### 14.1 扩展能力范围

CUS 应支持以下扩展类别：

| 扩展类别 | 示例 |
|---|---|
| Color Space | 新颜色空间 |
| Analysis Algorithm | 新分析算法 |
| Relationship Rule | 新关系规则 |
| Evaluation Metric | 新评价指标 |
| Diagnostic Rule | 新诊断规则 |
| Theme Adapter | 外部主题适配 |
| Preview Adapter | 组件预览适配 |
| Exporter | 报告导出格式 |
| Importer | 外部数据导入 |

### 14.2 Extension Manifest

```ts
interface ExtensionManifest {
  id: string;

  name: string;

  version: string;

  extensionApiVersion: string;

  cusCompatibility: {
    minimum: string;
    maximum?: string;
  };

  capabilities: string[];

  dependencies?: string[];

  runtimeRequirements?: string[];
}
```

### 14.3 Extension Lifecycle

扩展生命周期：

```text
Discovered
   ↓
Validated
   ↓
Registered
   ↓
Activated
   ↓
Running
   ↓
Deactivated
   ↓
Unregistered
```

扩展激活失败必须有明确错误记录。

### 14.4 Registry

```ts
interface ExtensionRegistry {
  register(
    extension: ExtensionManifest,
    implementation: ExtensionImplementation
  ): Promise<void>;

  unregister(
    extensionId: string
  ): Promise<void>;

  get(
    extensionId: string
  ): ExtensionDescriptor | undefined;

  list(): ExtensionDescriptor[];
}
```

Registry 应负责身份、兼容性和能力声明管理。

### 14.5 Capability Registry

能力注册必须包含：

- Capability ID。
- 所属领域。
- 能力版本。
- 输入契约。
- 输出契约。
- 运行环境。
- 优先级或选择策略。
- 扩展来源。

多个扩展提供相同能力时，必须有明确的冲突解决机制。

不得通过最后注册的实现自动覆盖已有实现。

## 15. 扩展执行与安全边界

### 15.1 信任模型

扩展分为：

- Trusted Extension。
- Verified Extension。
- Unverified Extension。

具体分类应由安装来源、签名验证和权限策略确定。

### 15.2 最小权限

扩展只能获得完成声明能力所需的权限。

例如：

- 纯算法扩展不需要文件系统权限。
- 报告导出扩展只需要访问导出所需的数据。
- 外部服务扩展需要显式声明网络访问能力。

### 15.3 执行隔离

不可信扩展不得默认拥有宿主进程的全部权限。

高风险扩展应使用受限执行环境。

### 15.4 资源限制

扩展执行应考虑：

- 执行时间。
- 内存占用。
- 并发数量。
- 输入数据规模。
- 递归深度。
- 资源取消。

### 15.5 扩展失败隔离

扩展异常不得导致：

- Core 领域对象损坏。
- 其他扩展状态丢失。
- Theme 数据被覆盖。
- 历史报告改变。
- Studio 主进程不可恢复。

## 16. API 可观察性

### 16.1 请求关联

跨 Package 调用应支持 Correlation ID。

同一个工作流中的多个执行应能够被关联。

### 16.2 日志

日志应包含：

- Execution ID。
- Correlation ID。
- Package。
- Capability。
- Execution Phase。
- Outcome。
- Duration。

不得默认记录完整用户设计资产或敏感内容。

### 16.3 指标

建议记录：

- API 调用次数。
- 成功率。
- 失败率。
- 执行耗时。
- 任务取消率。
- 扩展异常率。
- 契约验证失败率。

### 16.4 Tracing

复杂应用工作流可以使用分布式或本地调用链追踪模型。

Tracing 应支持定位：

- 哪个模块发起调用。
- 哪个模块执行。
- 哪个模块失败。
- 结果如何传递。

## 17. 测试与契约验证

### 17.1 Schema Tests

每个公共 DTO 必须具备：

- 合法数据测试。
- 非法数据测试。
- 边界值测试。
- 缺失字段测试。
- 版本测试。

### 17.2 Contract Tests

跨模块调用必须验证双方契约一致性。

### 17.3 Serialization Tests

必须测试：

- 序列化。
- 反序列化。
- 往返一致性。
- 版本迁移。
- 非法输入处理。

### 17.4 Compatibility Tests

正式发布前必须检查：

- Public API Diff。
- Schema Diff。
- Extension API Compatibility。
- Deprecated API 使用情况。

### 17.5 Extension Conformance Tests

扩展必须验证：

- Manifest 合法性。
- API 版本兼容性。
- 能力声明正确性。
- 输入输出契约。
- 生命周期。
- 异常隔离。
- 权限约束。

## 18. 实施计划

### Phase 1：核心契约基础

建立：

- ColorDTO。
- TonalProfileDTO。
- RelationshipGraphDTO。
- ThemeDTO。
- CUSError。
- Result。
- ExecutionContext。

完成基础 Schema 和运行时验证。

### Phase 2：领域 API 统一

完成：

- Color Science API。
- Tonal API。
- Relationship API。
- Analysis API。
- Theme API。
- Evaluation API。
- Accessibility API。

明确所有公共 API 和内部 API 边界。

### Phase 3：Application 与 Integration API

建立：

- Application Contracts。
- Integration Contracts。
- 数据映射层。
- 序列化与迁移机制。
- 错误模型统一。

### Phase 4：Extension API

建立：

- Extension Manifest。
- Extension Registry。
- Capability Registry。
- Lifecycle。
- Compatibility Validation。

### Phase 5：API 治理自动化

建立：

- Schema Validation CI。
- API Compatibility CI。
- Contract Tests。
- Extension Conformance Tests。
- API 文档生成。
- 迁移测试。

## 19. 验收标准

| 编号 | 验收项目 | 验收要求 |
|---|---|---|
| AC-01 | API 分类 | 五类 API 具有明确边界 |
| AC-02 | Domain Model | 领域模型与 DTO 分离 |
| AC-03 | Contract Ownership | 每个契约有唯一明确所有者 |
| AC-04 | Identifier | ID 与业务值具有明确区别 |
| AC-05 | Numeric Contract | 数值范围、精度和单位明确 |
| AC-06 | Null Semantics | Optional、Nullable、Unknown、N/A 分离 |
| AC-07 | Runtime Validation | 外部输入具备运行时验证 |
| AC-08 | Error Model | 错误分类和代码统一 |
| AC-09 | Execution Model | 同步、异步和取消语义明确 |
| AC-10 | Serialization | 公共契约可稳定序列化 |
| AC-11 | Schema Version | 数据结构具备版本标识 |
| AC-12 | Migration | 旧版本数据具备迁移机制 |
| AC-13 | API Versioning | 公共 API 遵循兼容性策略 |
| AC-14 | Extension Manifest | 扩展身份与兼容性明确 |
| AC-15 | Extension Lifecycle | 扩展生命周期受控 |
| AC-16 | Capability Registry | 扩展能力能够注册和查询 |
| AC-17 | Security | 扩展具有权限和资源边界 |
| AC-18 | Observability | 执行具有关联标识和必要日志 |
| AC-19 | Contract Tests | 跨模块契约具有自动化测试 |
| AC-20 | Documentation | 正式 API 和契约具有文档 |

## 20. 架构决策建议

以下 ADR 均为 Proposed。

### CUS-ADR-247：领域模型与 DTO 分离

领域对象不直接承担跨模块公共数据协议职责。

### CUS-ADR-248：领域契约由领域 Package 所有

跨模块使用契约时，必须引用其所有者的公共定义。

### CUS-ADR-249：显式表达数值单位和颜色空间

任何跨模块传输的颜色或测量值都必须明确其语义。

### CUS-ADR-250：统一错误契约

所有公共 API 使用统一错误分类、错误代码和关联信息。

### CUS-ADR-251：Result 与异常职责分离

预期业务失败可以通过 Result 表达；不可预期的运行时异常应由异常处理机制负责。

### CUS-ADR-252：数据 Schema 独立版本化

数据结构版本不能简单等同于 Package 版本。

### CUS-ADR-253：扩展通过正式 Registry 注册

扩展不得直接修改其他 Package 的内部状态。

### CUS-ADR-254：能力注册与扩展身份分离

扩展身份和其提供的能力应分别建模。

### CUS-ADR-255：扩展采用最小权限原则

扩展只能获得声明和完成工作所必需的能力。

### CUS-ADR-256：公共 API 兼容性纳入 CI

正式发布前必须执行 API 和 Schema 兼容性检查。

---

## 21. 规范冻结声明

本规范提出以下核心基线：

1. CUS 公共 API 分为 Domain、Application、Integration、Extension 和 Presentation 五类。
2. 领域模型与跨模块 DTO 必须分离。
3. 每个领域契约必须有明确所有者。
4. 公共数据必须显式表达颜色空间、数值单位、精度和空值语义。
5. 所有外部输入必须经过运行时验证。
6. 公共 API 必须使用统一错误模型。
7. 同步、异步、取消和部分失败必须具有明确语义。
8. Package、API、Schema、Algorithm 和 Extension API 版本必须区分。
9. 扩展必须通过正式 Registry 和 Capability Protocol 接入。
10. 扩展必须遵循最小权限、资源限制和异常隔离原则。
11. 公共 API、Schema 和扩展契约必须纳入自动化兼容性测试。
12. API 文档必须与实际公开契约保持一致。

**当前状态：Proposed v1.0.0，尚待正式评审与冻结。**