# CUS-08-04 版本兼容、迁移与发布规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-08-04 |
| 规范名称 | 版本兼容、迁移与发布规范 |
| 所属系列 | CUS-08 Engineering Architecture & Release Governance |
| 版本 | v1.0.0 |
| 状态 | Proposed |
| 规范级别 | Version Governance / Compatibility / Release Engineering |
| 适用范围 | 全部 CUS Package、API、Schema、算法、扩展及发布产物 |
| 上游规范 | CUS-00 至 CUS-08-03 |

---

## 1. 目的

本规范定义 CUS 的版本体系、兼容性规则、数据迁移机制、发布流程和生命周期管理。

CUS 不是单一运行时程序，而是由多个领域 Package、算法模块、Theme 系统、评价引擎、Studio 和扩展协议共同构成的工程体系。

不同模块具有不同的演进速度：

- 颜色科学算法可能需要修正数学实现。
- 色调分析模型可能需要调整指标定义。
- Theme 数据结构可能增加新的语义角色。
- 质量评价模型可能引入新的维度。
- Studio 可能调整交互和展示结构。
- Extension API 可能增加新的扩展能力。

如果所有变化都只依赖一个 Package 版本号，就无法准确表达兼容性和迁移风险。

本规范建立独立的版本维度，并确保：

1. 变化可追溯。
2. 兼容性可判断。
3. 迁移可执行。
4. 失败可恢复。
5. 发布可验证。
6. 旧数据可管理。
7. 算法结果可复现。
8. 扩展生态具有稳定边界。

核心原则：

**版本不仅标识软件发布状态，还必须表达数据语义、算法行为和兼容性边界。**

## 2. 版本治理总体模型

### 2.1 版本维度

CUS 必须区分以下版本：

| 版本维度 | 标识对象 | 主要用途 |
|---|---|---|
| Product Version | 产品整体 | 产品发布与产品能力识别 |
| Package Version | 独立 Package | 包级依赖和发布 |
| Public API Version | 公共 API | API 兼容性管理 |
| Schema Version | 数据契约 | 数据序列化与迁移 |
| Algorithm Version | 算法实现 | 计算结果追踪和复现 |
| Extension API Version | 扩展协议 | 插件兼容性 |
| Dataset Version | 参考数据集 | 测试与基准可复现性 |
| Report Format Version | 报告结构 | 报告读取与导出兼容性 |

这些版本可以独立演进。

### 2.2 版本关系

```text
CUS Product
    │
    ├── Package Versions
    │      ├── Color Science
    │      ├── Tonal
    │      ├── Relationships
    │      ├── Intelligence
    │      ├── Theme
    │      └── Evaluation
    │
    ├── Public API Versions
    │
    ├── Schema Versions
    │      ├── Color Schema
    │      ├── Theme Schema
    │      ├── Analysis Schema
    │      └── Report Schema
    │
    ├── Algorithm Versions
    │
    ├── Extension API Versions
    │
    └── Dataset Versions
```

### 2.3 版本独立性

以下情况允许出现：

- Package 版本升级，但 Schema 不变。
- Schema 版本升级，但算法不变。
- 算法版本升级，但 API 不变。
- Extension API 版本不变，但新增可选扩展能力。
- Dataset 版本升级，但产品版本不变。

不得强制所有版本同步递增。

## 3. Semantic Versioning 规范

### 3.1 基本格式

正式发布的 Package 应采用：

```text
MAJOR.MINOR.PATCH
```

例如：

```text
1.0.0
1.1.0
1.1.1
2.0.0
```

### 3.2 MAJOR

以下变化原则上需要升级 MAJOR：

- 删除公共 API。
- 修改公共 API 的不兼容参数。
- 修改公开类型结构导致消费者无法兼容。
- 改变既有字段的语义。
- 修改既有字段的单位。
- 修改既有枚举的语义。
- 修改既有 API 的执行行为。
- 删除已公开扩展能力。
- 改变不兼容的数据格式。

### 3.3 MINOR

以下变化通常升级 MINOR：

- 新增公共 API。
- 新增可选字段。
- 新增可选扩展能力。
- 新增算法实现选项。
- 新增 Theme Token 类型。
- 新增兼容的导入导出能力。

但新增字段只有在消费者能够安全忽略未知字段、生产者能够正确处理缺省值时，才可视为向后兼容。

### 3.4 PATCH

以下变化通常升级 PATCH：

- 修复不符合已声明契约的实现缺陷。
- 修复运行时异常。
- 修复性能问题。
- 修复类型定义错误。
- 修复文档与实现不一致。

### 3.5 算法修正的特殊规则

算法修正不能只依据代码改动规模决定版本。

如果修正导致既有输入产生不同结果，应评估：

- 是否修复了明确的计算错误。
- 是否改变既有算法定义。
- 是否影响历史结果比较。
- 是否影响下游评价。
- 是否需要保留旧算法版本。

算法版本必须独立记录。

### 3.6 预发布版本

采用标准预发布标识：

```text
1.0.0-alpha.1
1.0.0-beta.1
1.0.0-rc.1
```

语义：

- Alpha：内部功能验证。
- Beta：能力基本完整，进行广泛测试。
- RC：候选正式发布版本。

预发布版本不得被描述为稳定正式版本。

## 4. Package 版本治理

### 4.1 Package 独立版本

各 Package 可以独立发布。

例如：

```text
@regalpine/cus-color-science 1.2.0
@regalpine/cus-tonal 1.1.0
@regalpine/cus-theme 1.0.1
@regalpine/cus-evaluation 1.0.0
```

### 4.2 内部依赖

内部 Package 依赖必须声明兼容范围。

不得使用无法解释的宽泛依赖范围掩盖潜在不兼容。

### 4.3 依赖更新

依赖更新必须经过：

- 类型检查。
- 单元测试。
- 契约测试。
- 相关集成测试。
- 构建验证。

涉及核心算法依赖时，还必须执行参考数据集回归。

### 4.4 Release Group

对于必须共同发布的 Package，可以定义 Release Group。

例如：

- Core Group。
- Theme Group。
- Evaluation Group。
- Studio Group。

Release Group 不意味着所有 Package 必须共享完全相同的版本号，而是要求协调发布和兼容性验证。

## 5. Public API 兼容性

### 5.1 API 稳定等级

公共 API 分为：

| 等级 | 含义 |
|---|---|
| Stable | 正式稳定接口 |
| Experimental | 实验接口 |
| Deprecated | 已废弃但仍保留 |
| Internal | 内部接口 |

### 5.2 Stable API

Stable API 必须具有：

- 明确语义。
- 类型定义。
- 参数约束。
- 返回值契约。
- 错误语义。
- 文档。
- 兼容性测试。

### 5.3 Experimental API

Experimental API 可以快速演进，但必须：

- 显式标记。
- 提供风险说明。
- 不承诺长期兼容。
- 避免被核心稳定模块无约束依赖。

### 5.4 Deprecated API

废弃 API 必须标明：

- 废弃原因。
- 替代接口。
- 迁移方式。
- 最早移除版本。

### 5.5 Internal API

Internal API 不构成外部兼容承诺。

即使内部 API 在某个版本中可以被消费者访问，也不能因此认定其为稳定公共能力。

## 6. Schema 版本治理

### 6.1 Schema 独立版本

每种持久化或跨模块交换结构必须拥有自己的 Schema 版本。

例如：

```text
color.schema
theme.schema
tonal-profile.schema
analysis-result.schema
evaluation-result.schema
report.schema
```

### 6.2 Schema Version

推荐使用：

```ts
interface SchemaMetadata {
  schemaId: string;

  schemaVersion: string;

  producerVersion?: string;

  createdAt?: string;
}
```

`schemaVersion` 用于标识数据结构版本，`producerVersion` 用于追踪生成该数据的 Package 或应用版本。

### 6.3 Schema 变更分类

| 变更 | 兼容性判断 |
|---|---|
| 新增可选字段 | 通常兼容 |
| 新增必填字段 | 通常不兼容 |
| 删除字段 | 不兼容 |
| 修改字段类型 | 不兼容 |
| 修改字段单位 | 不兼容 |
| 新增可忽略枚举值 | 取决于消费者策略 |
| 修改字段语义 | 不兼容 |
| 新增可选元数据 | 通常兼容 |

### 6.4 Unknown Fields

读取数据时，应允许在安全条件下忽略未知扩展字段。

但核心语义字段未知时，不能静默忽略。

例如，未知的颜色空间标识不能被当成 sRGB 处理。

### 6.5 Schema Validation

所有外部输入、文件导入和跨版本数据必须执行 Schema 验证。

验证通过不等于领域规则全部满足，还必须执行领域层验证。

## 7. 数据迁移架构

### 7.1 Migration Layer

数据迁移应独立于领域算法和 UI。

推荐结构：

```text
packages/
└── cus-migrations/
    ├── schemas/
    ├── migrations/
    ├── registry/
    ├── validators/
    ├── compatibility/
    └── index.ts
```

### 7.2 Migration Contract

```ts
interface MigrationContext {
  sourceSchemaVersion: string;

  targetSchemaVersion: string;

  artifactId?: string;

  dryRun?: boolean;

  metadata?: Record<string, unknown>;
}

interface MigrationResult<T> {
  success: boolean;

  data?: T;

  errors: string[];

  warnings: string[];

  sourceVersion: string;

  targetVersion: string;
}
```

正式实现应进一步使用 CUS-08-02 定义的统一错误契约。

### 7.3 Migration Function

```ts
interface Migration<TSource, TTarget> {
  id: string;

  sourceVersion: string;

  targetVersion: string;

  migrate(
    source: TSource,
    context: MigrationContext
  ): MigrationResult<TTarget>;
}
```

迁移函数应尽可能保持确定性。

### 7.4 Migration Registry

迁移注册表负责：

- 查询迁移路径。
- 检查源版本。
- 检查目标版本。
- 验证迁移链。
- 执行迁移。
- 记录迁移结果。

### 7.5 Migration Chain

例如：

```text
Theme Schema 1.0
       │
       ▼
Theme Schema 1.1
       │
       ▼
Theme Schema 1.2
       │
       ▼
Theme Schema 2.0
```

系统可以选择：

- 逐版本迁移。
- 直接迁移到目标版本。

如果存在直接迁移路径，应通过等价性测试验证其结果。

### 7.6 Migration Idempotency

迁移系统必须明确是否支持重复执行。

推荐迁移操作具有幂等性。

如果某项迁移不具备幂等性，则必须记录执行状态，并阻止重复执行造成数据破坏。

### 7.7 Dry Run

高风险迁移必须支持 Dry Run。

Dry Run 应返回：

- 预计修改对象。
- 预计变更字段。
- 潜在数据损失。
- 不兼容项。
- 迁移警告。

Dry Run 不得修改原始数据。

## 8. 数据迁移安全

### 8.1 原始数据保护

迁移不得默认覆盖唯一的原始数据。

正式执行前应具备可恢复策略。

### 8.2 数据备份

对于重要 Theme、分析结果和设计资产，应支持：

- 原始数据备份。
- 迁移前校验。
- 迁移后校验。
- 失败恢复。
- 迁移日志。

### 8.3 Lossy Migration

如果迁移无法保留全部信息，必须明确标记。

例如：

- 丢失不再支持的字段。
- 精度降低。
- 颜色空间元数据缺失。
- 旧算法结果无法重算。
- 原有语义无法映射。

不能静默丢弃信息。

### 8.4 Migration Report

```ts
interface MigrationReport {
  migrationId: string;

  artifactId: string;

  sourceVersion: string;

  targetVersion: string;

  status:
    | "success"
    | "partial"
    | "failed"
    | "skipped";

  warnings: string[];

  errors: string[];

  lossy: boolean;

  executedAt: string;
}
```

### 8.5 Rollback

必须区分：

- 代码回滚。
- 数据迁移回滚。
- 算法回滚。
- 扩展回滚。

代码回滚不意味着数据自动恢复。

如果迁移不可逆，必须依靠备份或补偿迁移恢复。

## 9. 算法版本治理

### 9.1 Algorithm Identity

核心算法必须具有稳定身份。

例如：

```text
cus.color.convert.oklab
cus.color.delta-e-2000
cus.tonal.distribution
cus.relationship.harmony
cus.theme.mapping
cus.evaluation.accessibility
```

### 9.2 Algorithm Version

算法版本必须独立于 Package Version。

```ts
interface AlgorithmMetadata {
  algorithmId: string;

  algorithmVersion: string;

  implementationVersion?: string;

  configurationVersion?: string;
}
```

### 9.3 Algorithm Result Provenance

重要计算结果应记录：

- Algorithm ID。
- Algorithm Version。
- Package Version。
- 输入引用或输入摘要。
- 算法配置。
- 执行上下文。
- 生成时间。
- 随机种子，适用时。

### 9.4 结果可复现性

确定性算法应支持基于输入、配置和版本重现结果。

如果结果受到以下因素影响，必须记录：

- 随机策略。
- 采样策略。
- 运行环境。
- 外部数据。
- 第三方算法。
- 模型版本。

### 9.5 算法升级策略

算法升级分为：

1. 实现优化。
2. 数值误差修正。
3. 数学定义修正。
4. 领域模型升级。
5. 评价标准升级。

不同类型需要不同兼容性策略。

### 9.6 历史结果

历史分析结果不得因为新算法发布而被自动覆盖。

可以采用：

- 保留历史结果。
- 新算法重新计算。
- 新旧结果对比。
- 生成版本差异报告。

## 10. Extension API 兼容性

### 10.1 扩展兼容范围

扩展必须声明支持的 Extension API 版本范围。

### 10.2 Compatibility Check

扩展加载前应验证：

- Extension API 版本。
- CUS 最低版本。
- CUS 最高兼容版本。
- 依赖扩展。
- 能力契约。
- Runtime Requirements。

### 10.3 Extension Migration

扩展自身的持久化数据必须有独立 Schema 版本。

不得要求宿主应用直接理解扩展内部数据结构。

### 10.4 Extension Deprecation

扩展能力废弃时应：

- 公布替代能力。
- 给出迁移指南。
- 提供兼容窗口。
- 明确移除版本。

### 10.5 Compatibility Matrix

应建立：

| CUS Core | Extension API | Extension | 状态 |
|---|---|---|---|
| 1.x | 1.x | 1.x | 兼容性待验证 |
| 1.x | 2.x | 1.x | 不应默认兼容 |
| 2.x | 2.x | 2.x | 兼容性待验证 |

实际兼容关系必须来自真实测试结果，不得仅根据版本号推断。

## 11. 发布策略

### 11.1 发布类型

CUS 支持：

- Internal Release。
- Alpha Release。
- Beta Release。
- Release Candidate。
- Stable Release。
- Patch Release。

### 11.2 发布周期

建议采用：

- 核心 Package 按需发布。
- 重要能力按功能里程碑发布。
- 修复版本按需发布。
- 兼容性重大变化集中发布。

不要求所有 Package 使用完全相同的发布周期。

### 11.3 Release Train

对于跨多个 Package 的完整能力，可以使用 Release Train 协调发布。

Release Train 应明确：

- 发布目标。
- Package 清单。
- 依赖版本。
- 兼容性要求。
- 测试范围。
- 发布说明。
- 回滚方案。

### 11.4 发布前冻结

RC 阶段原则上不再引入新功能。

只允许：

- 缺陷修复。
- 文档修正。
- 发布流程修正。
- 必要的兼容性修复。

## 12. 发布流水线

### 12.1 Pipeline

```text
Source Commit
     │
     ▼
Version Validation
     │
     ▼
Dependency Resolution
     │
     ▼
Type Check / Lint
     │
     ▼
Unit / Domain / Contract Tests
     │
     ▼
Integration / E2E Tests
     │
     ▼
API / Schema Compatibility
     │
     ▼
Build Artifacts
     │
     ▼
Package Validation
     │
     ▼
Release Candidate
     │
     ▼
Release Approval
     │
     ▼
Publish
     │
     ▼
Post-release Verification
```

### 12.2 Build Reproducibility

正式发布必须使用可追溯的构建流程。

应记录：

- Git Commit。
- Lockfile。
- Node.js 版本。
- Package Manager 版本。
- 构建配置。
- 构建时间。
- 产物摘要。

### 12.3 Artifact Validation

发布前检查：

- Package 文件清单。
- Public Exports。
- 类型声明。
- 运行时入口。
- 依赖声明。
- License。
- README。
- Changelog。
- 版本号。

### 12.4 Provenance

发布产物应关联源代码提交和构建记录。

重要发布可以进一步提供软件供应链证明和产物签名。

### 12.5 发布权限

发布权限应与日常代码提交权限分离。

正式版本不得仅因合并代码就自动获得未经授权的发布资格。

## 13. Changelog 与变更治理

### 13.1 Changelog

每次正式发布必须提供变更记录。

推荐分类：

```text
Added
Changed
Deprecated
Removed
Fixed
Security
Performance
Migration
```

### 13.2 变更影响分析

每个重要变更应分析：

- 受影响 Package。
- 受影响 API。
- 受影响 Schema。
- 受影响算法。
- 受影响扩展。
- 数据迁移要求。
- 用户工作流影响。

### 13.3 Change Record

建议使用结构化变更记录：

```ts
interface ChangeRecord {
  id: string;

  category: string;

  description: string;

  affectedPackages: string[];

  affectedApis?: string[];

  affectedSchemas?: string[];

  breakingChange: boolean;

  migrationRequired: boolean;

  relatedAdrs?: string[];
}
```

### 13.4 Breaking Change

Breaking Change 必须提供：

- 变更原因。
- 影响范围。
- 替代方案。
- 迁移步骤。
- 迁移示例。
- 移除计划。

### 13.5 ADR 关联

重要架构变化必须关联 ADR。

不能只在 Changelog 中记录重大架构决策。

## 14. 版本兼容矩阵

### 14.1 兼容矩阵

应维护：

- Product 与 Package 兼容矩阵。
- Package 之间依赖矩阵。
- API 与消费者兼容矩阵。
- Schema 与 Reader 兼容矩阵。
- Extension 与 Host 兼容矩阵。
- Algorithm 与历史结果兼容矩阵。

### 14.2 兼容状态

建议使用：

| 状态 | 含义 |
|---|---|
| Compatible | 已验证兼容 |
| Conditionally Compatible | 满足条件时兼容 |
| Incompatible | 不兼容 |
| Deprecated | 已废弃 |
| Unsupported | 不再支持 |
| Unknown | 尚未验证 |

Unknown 不得被视为 Compatible。

### 14.3 兼容矩阵自动化

能够自动验证的兼容关系应纳入 CI。

不能自动验证的部分必须具有明确人工评审证据。

## 15. 生命周期治理

### 15.1 Release Lifecycle

```text
Development
    ↓
Alpha
    ↓
Beta
    ↓
Release Candidate
    ↓
Stable
    ↓
Maintenance
    ↓
Deprecated
    ↓
End of Life
```

### 15.2 Maintenance

Maintenance 阶段主要接受：

- 安全修复。
- 严重缺陷修复。
- 数据完整性修复。
- 关键兼容性修复。

是否接受普通功能增强，应根据具体版本支持政策决定。

### 15.3 End of Life

EOL 必须明确：

- 最终支持版本。
- 停止维护日期。
- 替代版本。
- 数据迁移方式。
- 文档保留策略。

### 15.4 LTS

只有具备稳定用户需求和维护能力的 Package 或 Release Group 才应声明 LTS。

LTS 必须定义：

- 支持周期。
- 安全修复范围。
- 兼容性承诺。
- 迁移政策。

不得仅通过增加 `-lts` 后缀宣称长期支持。

## 16. 版本管理工具与工程约定

### 16.1 Monorepo Versioning

根据 Package 依赖关系采用独立版本与协调发布相结合的策略。

工具选择应满足：

- 版本变更可追踪。
- Changelog 可生成。
- 依赖范围可更新。
- 发布流程可自动化。
- 支持预发布版本。
- 支持变更集审查。

### 16.2 Changesets

建议评估 Changesets 作为 Monorepo 变更管理工具。

每项需要发布的变更应具有明确的版本影响说明。

### 16.3 Git Tags

正式发布应创建稳定 Tag。

建议格式：

```text
@regalpine/cus-color-science@1.0.0
@regalpine/cus-theme@1.1.0
cus-product@1.0.0
```

具体 Tag 命名应与仓库发布工具保持一致。

### 16.4 Release Notes

Release Notes 必须以使用者视角说明：

- 新增能力。
- 修复问题。
- 不兼容变化。
- 数据迁移。
- 算法结果变化。
- 已知限制。

## 17. 发布后治理

### 17.1 Post-release Verification

发布完成后验证：

- Package 是否可以正常安装。
- Public Exports 是否有效。
- 类型声明是否可用。
- 依赖是否完整。
- 基础使用示例是否运行。
- 发布元数据是否正确。

### 17.2 发布问题响应

如果发现严重问题，应：

1. 评估影响范围。
2. 决定停止发布或撤回发布。
3. 发布修复版本。
4. 更新兼容矩阵。
5. 记录问题原因。
6. 补充回归测试。

### 17.3 发布撤回

对于已经被消费者使用的正式版本，不能假设撤回 Package 就能恢复所有使用者状态。

应优先考虑发布修复版本，并明确说明受影响版本。

### 17.4 历史版本保留

重要正式发布应保留：

- Release Tag。
- Release Notes。
- 构建产物。
- 依赖锁定信息。
- 测试报告。
- 兼容矩阵。
- 迁移指南。

## 18. 迁移工具与用户体验

### 18.1 Migration CLI

当数据迁移复杂到不适合手工完成时，可以提供迁移 CLI。

例如：

```text
cus migrate inspect ./project
cus migrate plan ./project --to latest
cus migrate run ./project --to latest
cus migrate verify ./project
```

CLI 应具备：

- 版本识别。
- 迁移计划。
- Dry Run。
- 执行确认。
- 错误报告。
- 结果验证。

### 18.2 Studio Migration Experience

如果 Studio 管理持久化 Theme 和分析资产，应提供清晰的迁移体验。

包括：

- 检测旧版本。
- 展示迁移原因。
- 显示可能的数据影响。
- 允许备份。
- 展示迁移进度。
- 展示迁移结果。

### 18.3 用户控制

非必要的数据破坏性迁移不得在后台静默执行。

重要迁移应保留用户确认和恢复机制。

## 19. 实施计划

### Phase 1：版本基础

建立：

- Package Version。
- Public API Version。
- Schema Version。
- Algorithm Version。
- Extension API Version。
- Dataset Version。

### Phase 2：兼容性规则

建立：

- Semantic Versioning。
- API Stability。
- Schema Compatibility。
- Extension Compatibility。
- Compatibility Matrix。

### Phase 3：数据迁移

建立：

- Migration Registry。
- Migration Chain。
- Migration Validation。
- Dry Run。
- Migration Report。
- Backup / Recovery。

### Phase 4：发布自动化

建立：

- Changesets。
- Release Pipeline。
- Build Provenance。
- Artifact Validation。
- Changelog。
- Release Notes。

### Phase 5：生命周期治理

建立：

- Deprecation Policy。
- Maintenance Policy。
- EOL Policy。
- LTS Policy。
- Historical Release Archive。

### Phase 6：用户迁移体验

根据实际产品形态实现：

- Migration CLI。
- Studio Migration Workflow。
- 数据备份与恢复。
- 迁移结果报告。

## 20. 验收标准

| 编号 | 验收项目 | 验收要求 |
|---|---|---|
| AC-01 | Version Dimensions | 各版本维度独立定义 |
| AC-02 | SemVer | Package 遵循语义化版本 |
| AC-03 | API Stability | 公共 API 具有稳定等级 |
| AC-04 | Schema Versioning | 持久化数据具有独立 Schema 版本 |
| AC-05 | Algorithm Versioning | 核心算法具备独立版本标识 |
| AC-06 | Extension Compatibility | 扩展兼容性可验证 |
| AC-07 | Migration Registry | 迁移注册机制完整 |
| AC-08 | Migration Chain | 支持版本路径识别 |
| AC-09 | Dry Run | 高风险迁移支持预演 |
| AC-10 | Data Safety | 原始数据具备保护措施 |
| AC-11 | Lossy Migration | 有损迁移具有明确标记 |
| AC-12 | Rollback | 迁移失败具备恢复策略 |
| AC-13 | Result Provenance | 重要算法结果可追溯 |
| AC-14 | Release Pipeline | 正式发布流程自动化 |
| AC-15 | Artifact Validation | 发布产物经过完整验证 |
| AC-16 | Changelog | 正式发布具有结构化变更记录 |
| AC-17 | Compatibility Matrix | 关键兼容关系得到维护 |
| AC-18 | Lifecycle | 支持维护、废弃和 EOL 管理 |
| AC-19 | Post-release | 发布后具备验证机制 |
| AC-20 | Migration Experience | 用户能够理解迁移影响和结果 |

## 21. 架构决策建议

以下 ADR 均为 Proposed。

### CUS-ADR-267：多维版本体系

CUS 的产品、Package、API、Schema、算法、扩展和数据集必须具有独立版本维度。

### CUS-ADR-268：Package 采用 Semantic Versioning

正式发布 Package 遵循语义化版本规范。

### CUS-ADR-269：Schema 独立演进

数据 Schema 不与 Package 版本强制绑定。

### CUS-ADR-270：算法版本独立于实现版本

算法定义、算法实现和 Package 发布应具有可区分的版本身份。

### CUS-ADR-271：迁移通过显式 Registry 管理

数据迁移不得散落在领域逻辑或 UI 中。

### CUS-ADR-272：迁移保护原始数据

重要数据迁移必须具有备份、验证和恢复策略。

### CUS-ADR-273：算法结果保留 Provenance

重要分析结果必须能够追溯算法身份、版本和执行配置。

### CUS-ADR-274：扩展兼容性显式验证

扩展不得仅根据宿主版本号推断兼容性。

### CUS-ADR-275：采用协调发布机制

跨 Package 的完整能力允许使用 Release Train 协调发布，但保留 Package 独立版本。

### CUS-ADR-276：发布产物可追溯

正式发布必须关联代码提交、构建环境和产物摘要。

### CUS-ADR-277：重大变化必须提供迁移指南

Breaking Change 和有损 Schema 变化必须提供明确迁移方案。

### CUS-ADR-278：发布生命周期显式管理

正式版本必须具备维护、废弃和终止支持策略。

---

## 22. 规范冻结声明

本规范提出以下版本与发布治理基线：

1. CUS 必须采用多维版本体系。
2. Package 正式版本采用 Semantic Versioning。
3. 公共 API 必须具有明确的稳定等级。
4. Schema 必须独立版本化。
5. 算法身份和算法版本必须独立管理。
6. 扩展必须声明并验证 Extension API 兼容范围。
7. 数据迁移必须通过独立迁移机制执行。
8. 重要迁移必须支持 Dry Run、备份和结果验证。
9. 有损迁移必须显式标记。
10. 历史算法结果不得被新版本静默覆盖。
11. 正式发布必须经过自动化质量门禁。
12. 发布产物必须具有可追溯性。
13. 重大变化必须提供迁移指南。
14. 正式版本必须具有生命周期管理策略。
15. 发布后必须执行产物验证和问题响应。

**当前状态：Proposed v1.0.0，尚待正式评审与冻结。**