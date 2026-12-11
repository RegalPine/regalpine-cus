# CUS-08-01 Monorepo 包架构与依赖边界规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-08-01 |
| 规范名称 | Monorepo 包架构与依赖边界规范 |
| 所属系列 | CUS-08 Engineering Architecture & Release Governance |
| 版本 | v1.0.0 |
| 状态 | Proposed |
| 规范级别 | Engineering Architecture |
| 适用范围 | 仓库组织、Package 划分、模块依赖、构建系统与工程边界 |
| 上游规范 | CUS-00 至 CUS-07 全部领域规范 |

---

## 1. 目的

本规范定义 regalpine-cus 的 Monorepo 工程架构、Package 组织方式、模块职责、依赖方向和工程治理要求。

目标是将 CUS 的领域能力转化为具有明确边界的工程模块，使系统能够：

1. 独立演进色彩科学、色调分析、关系分析等领域能力。
2. 将领域算法与 UI、框架和运行环境解耦。
3. 支持 Node.js、Browser 和未来其他运行环境。
4. 支持独立测试、构建和发布。
5. 避免 Studio、Theme、Core 之间形成循环依赖。
6. 支持第三方扩展和外部系统集成。
7. 保持公共 API 稳定，控制内部实现变化的影响范围。

本规范确立以下工程原则：

**领域先于包划分，依赖方向服从领域边界，公共 API 与内部实现分离，工程模块不反向污染领域模型。**

## 2. 工程架构原则

### 2.1 Domain-First Packaging

Package 的划分应以领域能力和职责为基础，而不是简单按照技术文件类型划分。

例如，不建议将所有算法统一放入一个 `utils` 包，也不建议将所有类型定义集中为一个没有领域边界的 `types` 包。

应根据 CUS 的领域模型组织模块：

- Color Science。
- Tonal Structure。
- Color Relationships。
- Intelligence Engine。
- Theme System。
- Quality Evaluation。
- Designer Studio。

### 2.2 Core 与 Application 分离

必须区分：

- Domain Core：领域模型和领域算法。
- Application Layer：应用服务和用例编排。
- Presentation Layer：Studio 与交互界面。
- Infrastructure Layer：存储、渲染、文件和外部适配器。

领域算法不得依赖具体 UI 框架。

### 2.3 Dependency Inversion

高层领域策略不得依赖低层基础设施实现。

例如：

- Theme Domain 不依赖具体 CSS 框架。
- Color Analysis 不依赖浏览器 DOM。
- Quality Evaluation 不依赖某个图表库。
- Designer Studio 通过应用服务访问 Core。
- 存储实现通过接口接入应用层。

### 2.4 Independent Capability

具备独立领域价值的能力应具有明确的 Package 边界。

但 Package 数量不是目标。

如果两个模块之间不存在稳定的独立契约，不应为了形式上的模块化而过度拆分。

### 2.5 Public API Stability

每个对外发布的 Package 必须定义公共 API。

内部实现不得通过偶然的文件路径或未声明入口暴露给使用者。

### 2.6 Runtime Neutrality

领域 Core 应尽可能保持运行环境中立。

不得在领域核心代码中直接使用：

- `window`。
- `document`。
- `HTMLElement`。
- 浏览器存储 API。
- Node.js 文件系统 API。
- 浏览器专属渲染对象。

需要这些能力时，应通过适配器提供。

## 3. 总体工程架构

建议采用 Monorepo 组织方式。

```text
regalpine-cus/
│
├── packages/
│   │
│   ├── color-science/
│   ├── tonal/
│   ├── relationships/
│   ├── analysis/
│   ├── intelligence/
│   ├── theme/
│   ├── evaluation/
│   ├── accessibility/
│   ├── visual-regression/
│   │
│   ├── application/
│   ├── contracts/
│   ├── adapters/
│   │
│   ├── studio-core/
│   ├── studio-ui/
│   ├── studio/
│   │
│   └── shared/
│
├── apps/
│   ├── studio/
│   └── playground/
│
├── examples/
│
├── tests/
│   ├── integration/
│   ├── conformance/
│   └── fixtures/
│
├── docs/
│   ├── specs/
│   ├── architecture/
│   ├── guides/
│   └── api/
│
├── scripts/
├── .changeset/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── vitest.workspace.ts
└── README.md
```

以上为目标架构建议，不代表所有 Package 必须在第一阶段同时实现。

实际 Package 的创建应遵循实施阶段，避免产生大量空壳模块。

## 4. Package 体系

### 4.1 核心领域 Package

| Package | 建议名称 | 职责 |
|---|---|---|
| Color Science | `@regalpine/cus-color-science` | 颜色空间、转换、色域和感知指标 |
| Tonal | `@regalpine/cus-tonal` | 色调结构、跨度、分布和比例 |
| Relationships | `@regalpine/cus-relationships` | 色彩关系、协调、区分和关系图 |
| Analysis | `@regalpine/cus-analysis` | 分析流程、诊断对象和分析结果 |
| Intelligence | `@regalpine/cus-intelligence` | 候选生成、约束推导和优化编排 |
| Theme | `@regalpine/cus-theme` | Theme、Mode、Token 和映射 |
| Evaluation | `@regalpine/cus-evaluation` | 质量评价和质量向量 |
| Accessibility | `@regalpine/cus-accessibility` | 对比度和色彩相关可访问性验证 |
| Visual Regression | `@regalpine/cus-visual-regression` | 视觉快照、比较和主题稳定性 |

### 4.2 Application Package

建议：

`@regalpine/cus-application`

职责：

- 用例编排。
- 应用服务。
- 诊断工作流。
- 主题分析工作流。
- 候选方案工作流。
- 报告生成工作流。
- 领域服务协调。

Application 不应重新实现领域算法。

### 4.3 Contracts Package

建议：

`@regalpine/cus-contracts`

职责：

- 公共请求和响应契约。
- 跨模块数据结构。
- 插件协议。
- 扩展点协议。
- 版本化序列化结构。

注意：Contracts 不应成为所有领域模型的无差别集中存储。

领域专属模型应优先由对应领域 Package 所有。

只有确实跨越多个模块且需要稳定交换的契约才进入此 Package。

### 4.4 Adapters Package

建议：

`@regalpine/cus-adapters`

职责：

- 文件导入和导出。
- 浏览器环境适配。
- Node.js 环境适配。
- 外部设计工具集成。
- 图像和渲染输入适配。
- 持久化适配器。

适配器必须依赖领域接口，而不是让领域依赖具体适配器。

### 4.5 Studio Package

建议拆分：

| Package | 职责 |
|---|---|
| `@regalpine/cus-studio-core` | Studio 状态、交互协调和工作流 |
| `@regalpine/cus-studio-ui` | 通用 Studio UI 组件 |
| `@regalpine/cus-studio` | 完整 Studio 应用入口 |

Studio UI 可以依赖设计系统和 UI 基础设施，但领域 Core 不得依赖 Studio UI。

### 4.6 Shared Package

建议：

`@regalpine/cus-shared`

仅允许放置真正通用、稳定、无领域所有权争议的基础能力。

例如：

- Result 类型。
- 基础错误模型。
- 不可变集合辅助类型。
- 基础标识符接口。
- 通用时间和版本类型。

禁止将领域算法、Theme 模型或业务规则放入 Shared。

Shared 不应成为绕过模块边界的通道。

## 5. 依赖关系

### 5.1 依赖方向

建议采用以下总体依赖关系：

```text
                    Studio Application
                           │
                           ▼
                       Studio Core
                           │
                           ▼
                       Application
                           │
             ┌─────────────┼─────────────┐
             ▼             ▼             ▼
          Theme        Intelligence   Evaluation
             │             │             │
             └─────────────┼─────────────┘
                           ▼
                     Domain Packages
                           │
           ┌───────────────┼────────────────┐
           ▼               ▼                ▼
      Color Science      Tonal        Relationships
```

该图表达职责层次，不意味着所有模块必须按图中顺序直接依赖。

### 5.2 核心依赖规则

1. Domain Core 不依赖 Application。
2. Domain Core 不依赖 Studio。
3. Domain Core 不依赖浏览器 UI 框架。
4. Theme 不依赖 Studio。
5. Evaluation 不依赖报告展示组件。
6. Accessibility 不依赖具体 UI 组件。
7. Visual Regression 不依赖具体 Studio 页面。
8. Adapters 不得成为领域模型的所有者。
9. Shared 不得依赖其他领域 Package。
10. 不允许循环依赖。

### 5.3 领域依赖细化

| 领域模块 | 允许依赖 |
|---|---|
| Color Science | Shared |
| Tonal | Color Science、Shared |
| Relationships | Color Science、Shared |
| Analysis | Color Science、Tonal、Relationships |
| Intelligence | Color Science、Tonal、Relationships、Analysis |
| Theme | Color Science、Tonal、Relationships |
| Evaluation | Color Science、Tonal、Relationships、Theme |
| Accessibility | Color Science、Theme |
| Visual Regression | Theme、Evaluation、Accessibility |
| Application | 上述领域 Package |
| Studio Core | Application、Contracts |
| Studio UI | Studio Core、UI 基础设施 |
| Adapters | 对应领域接口和 Contracts |

具体依赖应以实际公开 API 为准。

如果某个模块只需要某个领域 Package 的少量数据，不应为了方便而引入整个高层模块。

### 5.4 防止循环依赖

必须在 CI 中检查：

- Package 依赖图。
- 源码模块依赖图。
- TypeScript 类型依赖。
- 运行时代码依赖。

禁止通过动态导入、类型重导出或公共入口间接隐藏循环依赖。

## 6. Package 内部结构

领域 Package 推荐采用统一组织方式：

```text
packages/color-science/
│
├── src/
│   ├── domain/
│   │   ├── models/
│   │   ├── values/
│   │   └── rules/
│   │
│   ├── algorithms/
│   │   ├── conversion/
│   │   ├── gamut/
│   │   └── perception/
│   │
│   ├── services/
│   │
│   ├── contracts/
│   │
│   └── index.ts
│
├── tests/
│   ├── unit/
│   ├── property/
│   └── conformance/
│
├── package.json
├── tsconfig.json
└── README.md
```

并非所有 Package 都必须完全采用相同的子目录。

但必须区分：

- 领域模型。
- 领域规则。
- 算法实现。
- 服务接口。
- 公共导出。
- 测试代码。

### 6.1 Domain

存放：

- Entity。
- Value Object。
- Domain Rule。
- Domain Event。
- Domain Error。

### 6.2 Algorithms

存放纯算法实现。

算法应尽可能满足：

- 相同输入得到相同输出。
- 不产生隐藏副作用。
- 不直接访问外部资源。
- 输入输出契约明确。
- 能够独立测试。

### 6.3 Services

存放领域服务和能力协调逻辑。

不应将所有函数简单封装为 Service 类。

### 6.4 Contracts

存放本 Package 对外提供的稳定契约。

不得将内部算法辅助类型全部导出。

### 6.5 Public Entry

`index.ts` 是公共 API 的受控出口。

禁止默认导出整个 `src` 目录。

## 7. Public API 与内部 API

### 7.1 API 分层

每个 Package 应区分：

- Public API。
- Internal API。
- Experimental API。
- Test-only API。

### 7.2 Public API

Public API 是使用者可以依赖的正式接口。

必须：

- 有明确类型。
- 有文档。
- 有兼容性承诺。
- 有测试。
- 有版本治理。

### 7.3 Internal API

Internal API 仅供 Package 内部使用。

不得通过公共入口意外暴露。

### 7.4 Experimental API

实验性 API 可以在明确标记后提供。

例如：

```ts
/** @experimental */
export function experimentalOptimizeScheme(
  input: OptimizeSchemeInput
): OptimizeSchemeResult;
```

实验性 API 不享有与正式 API 相同的兼容承诺。

### 7.5 Test-only API

测试辅助能力不应成为生产 API。

不得为了方便测试而将内部实现长期暴露给使用者。

## 8. TypeScript 工程约束

### 8.1 类型系统

建议启用严格类型检查：

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true
  }
}
```

### 8.2 类型边界

领域对象与传输 DTO 必须区分。

例如：

- Color 是领域对象。
- ColorDTO 是序列化对象。
- ColorAnalysisRequest 是请求契约。
- ColorAnalysisResult 是分析结果契约。

不得为了减少代码量而让领域实体直接承担所有序列化和 UI 展示职责。

### 8.3 Runtime Validation

TypeScript 类型不能代替运行时输入验证。

对于外部输入，必须验证：

- 颜色数值范围。
- 空间标识。
- Theme 结构。
- Token 引用。
- 版本号。
- 约束定义。
- 文件导入内容。

运行时验证库应通过统一边界接入，避免验证技术污染领域核心。

### 8.4 Precision

色彩计算必须明确数值精度策略。

应区分：

- 内部计算精度。
- API 输出精度。
- 序列化精度。
- 显示格式化精度。

禁止在领域计算过程中提前进行面向 UI 的小数位截断。

## 9. Package 导出规范

建议采用显式子路径导出。

```json
{
  "name": "@regalpine/cus-color-science",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./conversion": {
      "types": "./dist/conversion/index.d.ts",
      "import": "./dist/conversion/index.js"
    },
    "./perception": {
      "types": "./dist/perception/index.d.ts",
      "import": "./dist/perception/index.js"
    }
  }
}
```

具体导出路径以最终构建产物为准。

### 9.1 禁止深层导入

外部消费者不得依赖：

```ts
import { internalFunction }
  from "@regalpine/cus-color-science/src/internal/...";
```

应通过公开入口访问。

### 9.2 Tree Shaking

领域算法应尽量保持模块级独立。

不得在导入一个简单颜色转换函数时无条件加载整个 Studio 或报告系统。

### 9.3 Side Effects

如果 Package 无副作用，应明确声明。

如果存在初始化注册、全局状态或其他副作用，不得错误声明 `sideEffects: false`。

## 10. Monorepo 工具链

### 10.1 包管理器

建议采用：

- pnpm。
- pnpm Workspace。
- Lockfile 固定依赖版本。

### 10.2 构建工具

建议优先采用：

- TypeScript。
- tsup 或其他支持多入口和声明文件生成的构建工具。
- Vite 负责 Studio 应用构建。
- Vitest 负责测试。

具体工具可以替换，但不得改变 Package 边界和 API 契约。

### 10.3 Workspace 配置

建议：

```yaml
packages:
  - "packages/*"
  - "apps/*"
  - "examples/*"
```

### 10.4 TypeScript 基础配置

建议建立：

```text
tsconfig.base.json
│
├── tsconfig.domain.json
├── tsconfig.application.json
├── tsconfig.studio.json
└── tsconfig.test.json
```

不同层级可以使用不同编译选项，但必须保持类型安全。

### 10.5 构建编排

构建系统必须理解 Package 依赖关系。

当某个领域 Package 发生变化时，只重新构建受影响模块及其必要依赖。

不能依赖人工维护的固定构建顺序。

## 11. 依赖治理

### 11.1 依赖分类

依赖分为：

- Runtime Dependencies。
- Development Dependencies。
- Peer Dependencies。
- Optional Dependencies。

### 11.2 依赖原则

领域 Core 应尽量减少 Runtime Dependencies。

尤其应避免：

- 引入完整 UI 框架。
- 引入重量级图表库。
- 引入 Node.js 专属库。
- 引入无必要的运行时反射框架。

### 11.3 Peer Dependencies

对于要求消费者提供的框架依赖，应采用 Peer Dependencies。

例如 Studio UI 与 React 版本之间的兼容要求。

### 11.4 依赖审查

CI 必须检查：

- 已知安全漏洞。
- 重复依赖。
- 不必要的依赖。
- 不兼容版本。
- 非法跨层依赖。
- 循环依赖。

## 12. 运行环境与平台适配

### 12.1 运行环境

建议区分：

| 环境 | 支持目标 |
|---|---|
| Node.js | 算法、批处理、自动化 |
| Browser | 交互式分析和预览 |
| Build Environment | 构建与测试 |
| Server Runtime | 后续服务化部署 |

### 12.2 Core Runtime

领域 Core 不应假设运行于某一个特定环境。

需要外部能力时，通过接口注入。

例如：

```ts
interface FileAccessPort {
  readFile(path: string): Promise<Uint8Array>;

  writeFile(
    path: string,
    data: Uint8Array
  ): Promise<void>;
}
```

Core 不直接实现 Node.js 文件访问或浏览器下载。

### 12.3 Rendering Adapter

预览渲染与色彩计算分离。

Renderer 负责将 Theme 映射到具体渲染目标。

领域 Core 不应依赖 DOM 结构或 React Component。

### 12.4 SSR 与 Browser

Studio 相关模块应明确 SSR 和 Browser 的边界。

涉及 DOM 的逻辑必须在浏览器运行阶段执行。

不得在模块顶层无条件访问浏览器全局对象。

## 13. 插件与扩展边界

### 13.1 扩展方向

允许扩展：

- 新颜色空间。
- 新色彩分析方法。
- 新关系规则。
- 新评价指标。
- 新诊断规则。
- 新预览适配器。
- 新报告输出格式。

### 13.2 扩展协议

扩展必须通过明确的接口注册。

例如：

```ts
interface CUSExtension {
  id: string;

  name: string;

  version: string;

  capabilities: string[];

  register(
    registry: CUSExtensionRegistry
  ): void;
}
```

### 13.3 扩展隔离

扩展不得：

- 直接修改其他 Package 内部状态。
- 绕过核心输入验证。
- 静默覆盖系统默认规则。
- 未经声明改变诊断结果。
- 修改已生成报告的历史内容。

### 13.4 扩展版本

扩展必须声明：

- CUS API 兼容范围。
- 自身版本。
- 能力列表。
- 可选依赖。
- 运行环境要求。

## 14. 工程质量门禁

### 14.1 Pull Request 检查

每次 PR 至少执行：

1. 格式检查。
2. Lint。
3. Type Check。
4. Unit Tests。
5. Package Build。
6. Dependency Boundary Check。
7. Circular Dependency Check。
8. Public API Check。

### 14.2 领域专项检查

对于涉及色彩计算的模块，应额外执行：

- 颜色空间转换一致性。
- 边界值测试。
- 属性测试。
- 数值稳定性测试。
- 参考数据集对照。

对于 Theme 模块，应额外执行：

- Token 引用完整性。
- Theme Mode 完整性。
- 序列化兼容性。
- 语义映射验证。

### 14.3 质量门禁原则

任何一个强制门禁失败，都不得被普通测试通过数量抵消。

警告与错误必须区分。

## 15. 测试组织

### 15.1 Package 内测试

每个 Package 必须拥有自己的单元测试。

### 15.2 跨 Package 集成测试

在 `tests/integration/` 中覆盖跨领域工作流。

例如：

```text
Color
  → Tonal
  → Relationships
  → Theme
  → Evaluation
  → Diagnostics
  → Report
```

### 15.3 Conformance Tests

对于稳定的公共 API，应建立契约一致性测试。

外部实现和插件可以通过 Conformance Tests 验证兼容性。

### 15.4 Fixture 管理

测试数据应集中管理可复用部分。

建议包括：

- Color Samples。
- Tonal Samples。
- Relationship Samples。
- Theme Fixtures。
- Accessibility Fixtures。
- Visual Snapshots。

Fixture 必须记录来源和适用范围。

## 16. 文档组织规范

### 16.1 Package README

每个 Package 必须包含 README。

至少说明：

- Package 定位。
- 领域职责。
- 公共 API。
- 使用示例。
- 依赖关系。
- 运行环境。
- 测试方式。
- 兼容性说明。

### 16.2 API 文档

正式公共 API 必须生成 API 文档。

文档必须来自实际公开声明，而不是完全依赖人工复制。

### 16.3 架构文档

仓库应维护：

- 总体架构图。
- Package 依赖图。
- 领域边界图。
- 数据流图。
- 运行环境图。
- ADR 索引。

### 16.4 规范与实现追踪

每个 Package 应标注其实现所依据的规范编号。

例如：

| Package | 对应规范 |
|---|---|
| color-science | CUS-01 |
| tonal | CUS-02 |
| relationships | CUS-03 |
| intelligence | CUS-04 |
| theme | CUS-05 |
| evaluation | CUS-06 |
| studio | CUS-07 |

一个 Package 可以实现多个规范，但必须记录明确的能力映射。

## 17. 工程架构验收标准

| 编号 | 验收项目 | 验收要求 |
|---|---|---|
| AC-01 | Monorepo | 所有正式 Package 纳入统一工作区 |
| AC-02 | Domain Boundary | 领域 Package 具有明确职责 |
| AC-03 | Dependency Direction | 依赖方向符合本规范 |
| AC-04 | Circular Dependency | 不存在循环依赖 |
| AC-05 | Public API | 每个正式 Package 有明确公共出口 |
| AC-06 | Internal API | 内部实现不会被无意公开 |
| AC-07 | Type Safety | 启用严格 TypeScript 检查 |
| AC-08 | Runtime Neutrality | Core 不依赖具体宿主环境 |
| AC-09 | Build | Package 能独立构建 |
| AC-10 | Testing | Package 能独立测试 |
| AC-11 | Integration | 跨领域流程具有集成测试 |
| AC-12 | Dependency Governance | 依赖变化可审查 |
| AC-13 | Extension | 扩展通过正式协议接入 |
| AC-14 | Documentation | 每个 Package 有完整 README |
| AC-15 | Traceability | 实现模块能够追踪到规范 |
| AC-16 | CI | 强制质量门禁进入 CI |
| AC-17 | API Export | 支持受控的子路径导出 |
| AC-18 | Runtime Adapter | 平台相关能力通过适配器提供 |

## 18. 实施计划

### Phase 1：仓库基础治理

- 建立 Monorepo。
- 配置 pnpm Workspace。
- 建立统一 TypeScript 配置。
- 建立 Lint、Format、Test 和 Build 工具链。
- 建立 CI 基础流程。
- 建立 Package 命名规范。

### Phase 2：核心领域拆分

优先建立：

1. `@regalpine/cus-color-science`
2. `@regalpine/cus-tonal`
3. `@regalpine/cus-relationships`
4. `@regalpine/cus-analysis`

完成基础领域对象、公共 API 和测试。

### Phase 3：高级领域能力

建立：

1. `@regalpine/cus-intelligence`
2. `@regalpine/cus-theme`
3. `@regalpine/cus-evaluation`
4. `@regalpine/cus-accessibility`
5. `@regalpine/cus-visual-regression`

完成领域集成和依赖约束。

### Phase 4：Application 与 Studio

建立：

- Application Services。
- Studio Core。
- Studio UI。
- Studio Application。
- Playground。

完成端到端设计工作流。

### Phase 5：工程成熟化

完成：

- Public API 审查。
- Package 独立构建。
- 依赖边界检查。
- Conformance Tests。
- API 文档生成。
- 工程质量门禁。
- 发布流水线准备。

## 19. 架构决策建议

以下 ADR 为 Proposed 决策。

### CUS-ADR-237：采用 Monorepo

建议采用统一 Monorepo 管理 CUS 领域 Package 和 Studio。

理由：共享类型、统一质量门禁、跨模块协作和版本治理更加容易。

### CUS-ADR-238：采用 Domain-First Packaging

Package 按领域职责划分，不按文件类型简单拆分。

### CUS-ADR-239：领域 Core 与 UI 分离

所有领域算法不得依赖 React、DOM 或具体展示框架。

### CUS-ADR-240：采用明确的 Public API

每个正式 Package 必须通过显式公共入口暴露能力。

### CUS-ADR-241：Shared 严格限制职责

Shared 仅容纳真正通用的基础类型和工具，不承担领域模型所有权。

### CUS-ADR-242：采用 Runtime Adapter

浏览器、Node.js、文件系统和渲染环境能力通过适配器接入。

### CUS-ADR-243：统一工程质量门禁

类型检查、测试、构建、依赖边界和 API 检查纳入 CI。

### CUS-ADR-244：支持 Package 独立发布

Monorepo 不意味着所有 Package 必须使用完全相同的发布节奏。

### CUS-ADR-245：规范驱动工程追踪

工程模块必须能够追踪到对应 CUS 规范。

### CUS-ADR-246：避免过度拆分

Package 拆分必须具有真实的领域边界和独立演进价值。

---

## 20. 规范冻结声明

本规范提出以下工程架构基线：

1. CUS 采用 Monorepo 工程组织。
2. Package 按领域能力划分。
3. Domain Core 与 Application、Studio、Infrastructure 分离。
4. 领域依赖方向必须明确且无循环。
5. 每个正式 Package 必须具有受控公共 API。
6. Core 必须尽可能保持运行环境中立。
7. 平台能力通过 Adapter 接入。
8. Shared 不得成为领域代码的无边界集合。
9. 每个 Package 必须具备独立测试和构建能力。
10. 公共 API 和依赖边界必须纳入 CI。
11. 工程模块必须与 CUS 规范建立追踪关系。
12. Package 独立发布应由后续版本治理规范确定。

**当前状态：Proposed v1.0.0，尚待正式评审与冻结。**