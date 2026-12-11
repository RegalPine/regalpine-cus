# CUS-08-03 测试、基准与工程质量规范

| 属性 | 内容 |
|---|---|
| 规范编号 | CUS-08-03 |
| 规范名称 | 测试、基准与工程质量规范 |
| 所属系列 | CUS-08 Engineering Architecture & Release Governance |
| 版本 | v1.0.0 |
| 状态 | Proposed |
| 规范级别 | Engineering Quality / Testing / Performance |
| 适用范围 | CUS 全部 Package、算法、应用、Studio 和扩展 |
| 上游规范 | CUS-00 至 CUS-08-02 |

---

## 1. 目的

本规范定义 CUS 的测试体系、质量评价方法、算法基准、性能基准、视觉回归和工程质量门禁。

CUS 并非普通 UI 组件库。其核心价值依赖于色彩理解、色调结构分析、关系推导、设计质量评价和 Theme 生成等能力的可靠性。

因此，CUS 的工程质量不能仅由代码覆盖率、构建成功率或 UI 截图相似度衡量。

必须同时保证：

1. 领域语义正确。
2. 数学计算正确。
3. 色彩空间转换可靠。
4. 算法输出稳定。
5. 结果具有可解释性。
6. 设计约束能够被验证。
7. UI 展示不引入语义错误。
8. 不同运行环境具有可接受的一致性。
9. 性能满足实际交互要求。
10. 工程发布具有可追溯性。

核心原则：

**测试不仅验证程序是否按预期运行，还必须验证系统是否正确理解和表达色彩。**

## 2. 质量保障总体模型

### 2.1 五个质量维度

CUS 工程质量由五个相互关联的维度组成。

| 维度 | 关注点 | 主要验证方式 |
|---|---|---|
| Domain Correctness | 领域概念与规则正确性 | Domain Tests |
| Numerical Correctness | 数学与色彩计算正确性 | Reference Tests |
| Algorithmic Quality | 算法输出的有效性和稳定性 | Property / Benchmark Tests |
| Visual Quality | 实际视觉呈现和退化情况 | Visual Regression |
| Engineering Reliability | 软件结构、性能、兼容和交付 | CI / Integration Tests |

### 2.2 质量保障层级

测试体系分为：

```text
                 Quality Assurance
                         │
             ┌───────────┴───────────┐
             │                       │
       Functional Quality      Non-functional Quality
             │                       │
      ┌──────┼──────┐          ┌─────┼──────┐
      │      │      │          │     │      │
    Unit   Domain  Contract  Performance Visual Security
      │      │      │          │     │      │
      └──────┴──────┴──────────┴─────┴──────┘
                         │
                  Release Gates
```

### 2.3 质量证据

每项重要质量结论都应具有对应证据：

- 测试用例。
- 测试数据。
- 参考结果。
- 算法版本。
- 执行环境。
- 基准记录。
- 回归记录。
- 评审结论。

不能仅以“人工看起来正常”作为正式质量证明。

## 3. 测试分类体系

### 3.1 Unit Tests

验证单一函数、值对象或算法单元。

适用范围：

- 颜色空间转换。
- 数值归一化。
- 色调区间计算。
- 关系度量。
- 对比度计算。
- 令牌映射。
- 约束检查。

要求：

- 测试应具有确定性。
- 尽量避免外部环境依赖。
- 不依赖真实网络。
- 不依赖真实文件系统。
- 对边界条件具有充分覆盖。

### 3.2 Domain Tests

验证领域概念和业务规则。

例如：

- TonalProfile 的合法性。
- ColorRelationship 的语义约束。
- ThemeMode 的完整性。
- DesignToken 的角色约束。
- QualityVector 的指标定义。
- DiagnosticFinding 的证据完整性。

Domain Tests 不应只验证对象可以创建，还应验证对象所代表的领域规则。

### 3.3 Integration Tests

验证多个 Package 组合后的真实行为。

重点检查：

- 领域模型映射。
- 模块协作。
- 应用用例编排。
- Theme 生成流程。
- 质量评价流程。
- 诊断报告生成。
- 扩展注册与执行。

### 3.4 Contract Tests

验证跨模块和外部接口契约。

必须覆盖：

- Schema。
- 字段语义。
- 版本兼容。
- 错误结构。
- 序列化行为。
- 扩展协议。

### 3.5 End-to-End Tests

验证真实用户工作流。

典型流程：

```text
输入颜色
   ↓
颜色分析
   ↓
色调结构分析
   ↓
色彩关系分析
   ↓
生成候选方案
   ↓
质量评价
   ↓
生成 Theme
   ↓
预览与诊断
   ↓
导出结果
```

E2E 测试必须验证最终产物，不应只验证界面能够完成点击操作。

## 4. 测试分层与执行策略

### 4.1 分层执行

| 测试类型 | 本地开发 | Pull Request | Nightly | Release |
|---|---:|---:|---:|---:|
| Unit | 是 | 是 | 是 | 是 |
| Domain | 是 | 是 | 是 | 是 |
| Contract | 是 | 是 | 是 | 是 |
| Integration | 可选 | 是 | 是 | 是 |
| E2E | 可选 | 核心场景 | 全量 | 全量 |
| Property-based | 抽样 | 核心集合 | 扩展集合 | 全量基线 |
| Performance | 可选 | 关键基准 | 全量 | 全量 |
| Visual Regression | 可选 | 核心场景 | 全量 | 全量 |
| Compatibility | 可选 | 是 | 是 | 是 |
| Security | 可选 | 基础检查 | 全量 | 全量 |

### 4.2 快速反馈

本地测试应优先运行：

1. 当前修改 Package 的 Unit Tests。
2. 相关 Domain Tests。
3. 直接依赖模块的 Contract Tests。
4. 受影响的 Integration Tests。

避免每次修改都强制执行全部视觉回归和大型性能基准。

### 4.3 Nightly Tests

Nightly 测试用于发现：

- 长时间运行问题。
- 数值边界问题。
- 算法稳定性问题。
- 大规模数据性能问题。
- 环境差异。
- 依赖升级导致的退化。

### 4.4 Release Tests

Release 测试必须使用与正式发布相同的构建产物和配置。

不得以开发模式测试结果替代生产构建验证。

## 5. 色彩科学测试体系

### 5.1 颜色空间转换测试

CUS 必须建立颜色空间转换参考测试集。

至少覆盖：

- sRGB。
- Linear sRGB。
- Display-P3。
- XYZ D65。
- XYZ D50。
- CIELAB。
- CIELCH。
- OKLab。
- OKLCH。
- HSL。
- HSV。

测试必须区分：

- 数值表示转换。
- 参考白点转换。
- 色域映射。
- 伽马编码与解码。
- Alpha 处理。

### 5.2 Reference Dataset

参考数据应来自可追溯的标准、权威实现或经过独立验证的计算结果。

每条参考数据应记录：

```ts
interface ColorReferenceCase {
  id: string;

  sourceSpace: string;

  sourceComponents: number[];

  targetSpace: string;

  expectedComponents: number[];

  tolerance: number[];

  referenceSource: string;

  referenceVersion?: string;
}
```

测试不能只依赖被测算法自身生成的预期值，否则可能出现实现和测试共同犯错的问题。

### 5.3 往返转换测试

对于适用的转换路径，应测试：

```text
Color A
   ↓
Convert to Space B
   ↓
Convert back to Space A
   ↓
Compare with Original
```

误差必须在对应空间和转换路径的容差范围内。

不得要求所有转换都实现数学上的精确往返，因为量化、色域裁剪和精度限制可能导致不可逆变化。

### 5.4 色域边界测试

必须覆盖：

- 色域内部颜色。
- 色域边界颜色。
- 色域外颜色。
- 接近边界的颜色。
- 不同映射策略。

特别验证：

- Out-of-Gamut 不被静默隐藏。
- Mapping 状态正确。
- Mapping 不意外改变 Alpha。
- 映射结果符合指定策略。

### 5.5 色差测试

色差算法必须使用独立参考样本验证。

对于 CIEDE2000 等具有复杂数学定义的指标，应建立：

- 标准参考数据。
- 典型样本。
- 边界样本。
- 数值稳定性样本。

不得通过少量随机颜色测试宣称色差算法符合标准。

### 5.6 颜色数值异常

必须验证：

- NaN。
- Infinity。
- 负无穷。
- 超出定义范围的输入。
- 极小数值。
- 极大数值。
- 空组件。
- 组件数量错误。

非法输入必须显式失败或按已声明的输入策略处理。

## 6. 色调结构测试体系

### 6.1 Tonal Range

测试：

- 最小值。
- 最大值。
- 极差。
- 分位数。
- 边界值。
- 异常分布。

### 6.2 Tonal Distribution

测试：

- 单峰分布。
- 多峰分布。
- 均匀分布。
- 偏态分布。
- 高度集中的分布。
- 稀疏分布。

### 6.3 Tonal Proportion

测试：

- 区间面积比例。
- 比例总和。
- 空间划分。
- 采样偏差。
- 分辨率变化。

对于需要满足比例总和的模型，应验证：

\[
\left|\sum_{i=1}^{n}p_i-1\right|\leq \epsilon
\]

其中 \(\epsilon\) 必须由模型精度要求定义。

### 6.4 UI Tonal Mapping

必须测试：

- 页面背景与内容层级。
- 表面层级。
- 边框与分隔线。
- 交互状态。
- 弹出层。
- 深色主题。
- 高对比度场景。

不能只用灰度图证明 UI 色调结构正确。

### 6.5 分辨率稳定性

相同场景在不同采样分辨率下应具有可解释的结果差异。

应测试：

- 低分辨率。
- 标准分辨率。
- 高分辨率。
- 不同采样策略。

如果结果发生显著变化，应识别是采样误差、算法误差还是输入数据本身的变化。

## 7. 色彩关系与风格算法测试

### 7.1 Relationship Tests

测试：

- 关系类型识别。
- 关系方向。
- 关系强度。
- 多色关系。
- 中性色与品牌色关系。
- 相似色与区分策略。
- 关系冲突。

### 7.2 Graph Invariants

关系图应验证：

- 节点 ID 唯一。
- 边引用存在的节点。
- 关系方向合法。
- 关系类型合法。
- 不允许非法自引用，除非具体关系类型明确允许。
- 删除节点时关联边处理符合契约。

### 7.3 Style Profile

风格画像测试必须区分：

- 输入事实。
- 特征提取结果。
- 风格推断。
- 推断置信度。
- 不确定性。

不能将算法推断出的风格标签作为无条件的客观事实。

### 7.4 多因素测试

风格评价不能只测试单个颜色或单个参数。

应建立组合测试，验证色调结构、色彩关系、中性色比例和视觉层级之间的相互作用。

## 8. 智能引擎测试体系

### 8.1 Analysis Engine

必须验证：

- 输入完整性。
- 分析结果完整性。
- 诊断证据。
- 置信度。
- 不支持能力的处理。
- 不确定性表达。

### 8.2 Candidate Generation

候选生成测试必须验证：

- 硬约束不被违反。
- 软约束具有明确权重。
- 相同输入和配置能够产生确定性结果，或明确标注随机策略。
- 候选之间具有有效区分度。
- 不会重复产生大量近似候选。
- 结果可以解释其生成依据。

### 8.3 Optimization Tests

优化算法应测试：

- 初始解。
- 边界条件。
- 收敛行为。
- 约束满足率。
- 局部最优。
- 极端输入。
- 不可行解。

不能只验证优化分数有所提高，还必须验证实际约束和设计目标。

### 8.4 Explainability Tests

每项关键推荐应能追溯到：

- 输入数据。
- 约束条件。
- 算法或规则。
- 评价指标。
- 关键证据。

如果系统无法解释某项推荐，应明确降低其解释完整性，而不是生成未经验证的理由。

## 9. 属性测试与不变量

### 9.1 Property-based Testing

CUS 应使用属性测试补充固定样本测试。

适用范围：

- 颜色转换。
- 数值归一化。
- 色调分布。
- 比例计算。
- 关系图操作。
- Theme 映射。
- Schema 编解码。

### 9.2 核心不变量

建议建立以下通用不变量：

| 编号 | 不变量 |
|---|---|
| INV-01 | 合法颜色值必须具备明确颜色空间 |
| INV-02 | Alpha 必须处于声明范围 |
| INV-03 | 非法数值不能进入有效领域状态 |
| INV-04 | 转换结果必须声明目标颜色空间 |
| INV-05 | 色域外状态必须能够被识别 |
| INV-06 | 关系图引用必须有效 |
| INV-07 | 合法比例集合满足总和约束 |
| INV-08 | Theme Token 必须具有合法角色和值 |
| INV-09 | 质量评价结果必须关联指标定义 |
| INV-10 | 诊断发现必须具有来源证据或明确的证据缺失状态 |
| INV-11 | 序列化往返不得无故丢失关键语义 |
| INV-12 | 相同确定性输入应产生相同确定性结果 |

### 9.3 Metamorphic Testing

部分算法缺乏容易获得的标准答案，可以使用变形测试。

例如：

- 对同一颜色进行等价表示转换，语义结果应保持一致。
- 对输入颜色列表重新排序，不应改变与顺序无关的统计结果。
- 对所有颜色施加同一变换后，某些相对关系应保持预期不变量。
- 对相同数据重复分析，确定性模式下结果应一致。

变形关系必须先明确数学前提，不能把所有算法都假设为具有相同不变性。

## 10. 参考数据集治理

### 10.1 Dataset 分类

建立以下数据集：

| 数据集 | 用途 |
|---|---|
| Color Science Dataset | 颜色空间和转换验证 |
| Tonal Dataset | 色调分析验证 |
| Relationship Dataset | 关系模型验证 |
| Theme Dataset | Theme 映射验证 |
| Accessibility Dataset | 对比度与可访问性验证 |
| Evaluation Dataset | 质量评价验证 |
| Regression Dataset | 历史问题回归 |
| Stress Dataset | 大规模与极端输入测试 |

### 10.2 Dataset 元数据

```ts
interface TestDatasetManifest {
  id: string;

  version: string;

  domain: string;

  description: string;

  source?: string;

  license?: string;

  cases: number;

  checksum: string;

  createdAt: string;
}
```

### 10.3 数据来源

数据集必须记录来源和许可。

不得将来源不明的网络颜色样本作为正式算法正确性标准。

### 10.4 数据集版本

测试数据发生变化时，应升级数据集版本。

不得直接覆盖历史参考数据而不保留变更记录。

## 11. 性能基准体系

### 11.1 性能测试目标

性能测试用于评估：

- 单次算法执行。
- 批量分析。
- 大规模数据处理。
- Theme 生成。
- 质量评价。
- UI 预览。
- 视觉回归。

### 11.2 Benchmark 分类

| 类型 | 主要指标 |
|---|---|
| Micro Benchmark | 单个算法执行时间 |
| Macro Benchmark | 完整用例执行时间 |
| Throughput Benchmark | 单位时间处理量 |
| Memory Benchmark | 内存占用与分配 |
| Startup Benchmark | 初始化时间 |
| Interaction Benchmark | 交互响应延迟 |
| Regression Benchmark | 历史版本性能变化 |

### 11.3 标准指标

至少记录：

- Mean。
- Median。
- P90。
- P95。
- P99，适用于足够规模的样本。
- Throughput。
- Peak Memory。
- Allocation Count，适用时。

不能只使用平均耗时判断性能。

### 11.4 Benchmark Environment

每次基准测试必须记录：

- CPU。
- 内存。
- 操作系统。
- Runtime。
- 浏览器版本，适用时。
- Node.js 版本，适用时。
- Package 版本。
- 构建模式。
- 数据集版本。
- 算法配置。

### 11.5 性能基准数据

```ts
interface BenchmarkRecord {
  id: string;

  benchmarkVersion: string;

  packageName: string;

  packageVersion: string;

  environment: Record<string, string>;

  datasetVersion: string;

  metrics: {
    medianMs?: number;
    p95Ms?: number;
    throughput?: number;
    peakMemoryBytes?: number;
  };

  executedAt: string;
}
```

### 11.6 性能退化判断

性能门禁必须设置基准和容忍范围。

建议：

- 核心算法出现显著性能退化时阻止发布。
- 小幅波动先进行重复测量。
- 环境变化必须重新建立可比基准。
- 不允许通过降低测试数据规模掩盖性能问题。

具体阈值应根据算法类别和目标运行环境确定，不能对所有 Package 使用同一个百分比。

## 12. 视觉回归测试

### 12.1 视觉回归目的

视觉回归用于发现：

- Theme 映射错误。
- Token 变化。
- 色调层级退化。
- 组件状态异常。
- 文字与背景对比度退化。
- 布局变化。
- 不同主题之间的不一致。

### 12.2 测试对象

至少包括：

- Light Theme。
- Dark Theme。
- 品牌主题。
- 中性色主题。
- 高对比度主题。
- 关键组件状态。
- 典型页面。
- 色彩分析报告。
- Theme 预览页面。

### 12.3 Screenshot Baseline

每个视觉基线必须记录：

- 页面或组件标识。
- Viewport。
- Device Pixel Ratio。
- 浏览器。
- 字体环境。
- Theme。
- 数据集。
- 基线版本。

### 12.4 图像差异指标

视觉回归可以使用：

- Pixel Difference。
- Mean Absolute Error。
- Structural Similarity。
- Perceptual Difference。
- 区域级差异。

单一像素差异指标不足以评价完整视觉质量。

### 12.5 色彩回归

色彩相关视觉回归应重点关注：

- 颜色值变化。
- 感知差异。
- 对比度变化。
- 色调层级变化。
- 语义角色变化。

颜色值发生变化不一定意味着质量退化。

必须区分：

- 预期设计变更。
- 无意数值变更。
- 感知显著变化。
- 语义角色错误。

### 12.6 基线更新

更新基线必须：

1. 提交变更说明。
2. 说明修改原因。
3. 检查差异。
4. 获得评审。
5. 保留历史基线。

禁止通过自动接受所有新截图消除视觉回归失败。

## 13. 可访问性质量测试

### 13.1 对比度测试

必须测试：

- 普通文本。
- 大文本。
- 非文本 UI 元素。
- 焦点指示。
- 禁用状态。
- Hover 状态。
- 深色主题。
- Light Theme。

### 13.2 标准依据

应以适用的 WCAG 标准作为对比度验证依据。

需要明确区分：

- 普通文本对比度要求。
- 大文本对比度要求。
- 非文本元素对比度要求。

不得把所有 UI 元素统一套用同一个对比度阈值。

### 13.3 动态状态

可访问性测试不能只检查静态页面。

必须覆盖关键交互状态和组件状态。

### 13.4 测试结果

验证结果应记录：

- 被测对象。
- 前景色。
- 背景色。
- 对比度。
- 适用标准。
- 是否通过。
- 失败原因。

## 14. 跨环境一致性

### 14.1 目标环境

根据实际发布目标验证：

- Node.js。
- Browser。
- Web Worker。
- Desktop Runtime。
- CI Runtime。

### 14.2 数值一致性

应区分：

- 数学定义一致性。
- 算法实现一致性。
- 浮点数结果一致性。
- 视觉渲染一致性。

不同运行环境可能存在浮点实现差异，不能要求所有平台所有结果逐位一致。

### 14.3 确定性要求

确定性算法必须：

- 明确输入。
- 明确配置。
- 避免未声明随机性。
- 控制排序行为。
- 控制环境相关依赖。

随机算法必须记录随机种子或随机策略，以支持复现。

## 15. 安全与健壮性测试

### 15.1 输入安全

必须测试：

- 超大输入。
- 深层嵌套对象。
- 非法 JSON。
- 超长字符串。
- 非法枚举。
- 数组规模异常。
- 恶意扩展输入。

### 15.2 资源耗尽

验证算法是否可能因极端输入造成：

- CPU 长时间占用。
- 内存快速增长。
- 无界递归。
- 无限制并发。
- 无法取消的长任务。

### 15.3 扩展安全

扩展必须验证：

- 权限声明。
- 生命周期异常。
- 执行超时。
- 输入污染。
- 输出不合法。
- 异常隔离。

### 15.4 数据安全

测试日志、错误信息和报告是否意外暴露不应公开的数据。

## 16. 代码质量与静态检查

### 16.1 静态检查

所有正式 Package 应执行：

- TypeScript 类型检查。
- Lint。
- 格式检查。
- 构建检查。
- 公共 API 检查。
- 依赖边界检查。

### 16.2 Type Safety

正式 Package 应启用 TypeScript strict 模式。

不允许通过大规模 `any`、类型断言或忽略检查来掩盖公共契约问题。

### 16.3 Dependency Governance

必须检查：

- 循环依赖。
- 非法跨层依赖。
- 未声明依赖。
- 不必要的运行时依赖。
- 依赖许可证。
- 已知安全漏洞。

### 16.4 Code Review

重要领域算法变更应要求评审：

- 数学依据。
- 领域语义。
- 边界条件。
- 精度影响。
- 性能影响。
- 测试证据。

## 17. 测试覆盖率治理

### 17.1 覆盖率不是质量结论

覆盖率只能衡量代码执行范围，不能证明结果正确。

### 17.2 覆盖率指标

建议记录：

- Line Coverage。
- Branch Coverage。
- Function Coverage。
- Statement Coverage。

### 17.3 覆盖率目标

建议初始工程门槛：

| Package 类型 | Line Coverage 建议值 |
|---|---:|
| Color Science Core | ≥ 90% |
| Tonal Core | ≥ 90% |
| Relationship Core | ≥ 85% |
| Intelligence Core | ≥ 85% |
| Theme Core | ≥ 85% |
| Evaluation Core | ≥ 85% |
| Application | ≥ 80% |
| Studio UI | ≥ 75% |
| Adapters | ≥ 75% |

这些数值是初始工程目标，不是证明质量的充分条件。

对高风险算法，必须进一步检查分支覆盖和关键边界用例。

### 17.4 覆盖率例外

例外必须说明：

- 未覆盖原因。
- 影响范围。
- 风险。
- 补充验证措施。
- 计划完成时间。

## 18. CI/CD 质量门禁

### 18.1 Pull Request Gates

PR 至少执行：

1. Install。
2. Type Check。
3. Lint。
4. Unit Tests。
5. Domain Tests。
6. Contract Tests。
7. Build。
8. Dependency Boundary Check。
9. API Compatibility Check。

### 18.2 Main Branch Gates

主分支必须通过：

- 完整相关测试。
- 关键 Integration Tests。
- 核心 E2E。
- 核心算法回归。
- 关键视觉回归。

### 18.3 Nightly Gates

Nightly 执行：

- 全量测试。
- 扩展属性测试。
- 完整视觉回归。
- 性能基准。
- 安全扫描。
- 跨环境测试。

### 18.4 Release Gates

正式发布前必须完成：

- 版本检查。
- API 兼容性检查。
- Schema 兼容性检查。
- 测试报告。
- 性能报告。
- 安全检查。
- 发布产物检查。
- 变更记录。

### 18.5 Quality Gate Failure

质量门禁失败时：

- 不得自动忽略。
- 不得自动降低门槛。
- 不得仅通过重跑掩盖稳定失败。
- 必须保留失败证据。
- 必须有明确的修复或豁免记录。

## 19. 测试报告与质量追踪

### 19.1 Test Report

```ts
interface TestReport {
  id: string;

  projectVersion: string;

  commit: string;

  environment: Record<string, string>;

  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  };

  suites: Array<{
    name: string;
    status: "passed" | "failed" | "skipped";
    durationMs: number;
  }>;

  generatedAt: string;
}
```

### 19.2 Quality Evidence

质量报告应能够追溯：

- 源代码提交。
- 测试用例版本。
- 数据集版本。
- 算法版本。
- 构建产物。
- 运行环境。

### 19.3 Regression History

重要回归问题必须形成记录。

记录内容：

- 问题编号。
- 影响 Package。
- 影响版本。
- 发现方式。
- 根因。
- 修复方案。
- 回归测试。
- 关闭条件。

### 19.4 Quality Dashboard

建议展示：

- 测试通过率。
- 覆盖率。
- 算法回归情况。
- 性能趋势。
- 视觉回归情况。
- 安全扫描状态。
- 发布质量状态。

仪表盘只能展示证据，不能取代质量评审。

## 20. 质量缺陷分级

| 等级 | 定义 | 发布策略 |
|---|---|---|
| Critical | 核心计算错误、数据损坏、严重安全问题 | 阻止发布 |
| High | 关键领域结果错误、核心流程失效 | 原则上阻止发布 |
| Medium | 局部功能错误或明显质量退化 | 评估后决定 |
| Low | 轻微问题，不影响核心语义 | 可进入后续修复 |

### 20.1 Critical 示例

- OKLab 转换实现错误。
- 色域映射结果发生系统性偏差。
- Theme 生成导致关键语义令牌错误。
- 质量评价产生错误结论。
- 扩展能够破坏核心领域状态。

### 20.2 High 示例

- 核心分析流程不稳定。
- 重要色调分析结果错误。
- 关键组件在 Dark Theme 下不可读。
- 发布版本发生严重性能退化。

## 21. 实施计划

### Phase 1：测试基础设施

建立：

- 测试框架。
- 测试目录约定。
- Unit Tests。
- Domain Tests。
- Contract Tests。
- CI 基础流程。

### Phase 2：领域算法质量

重点建立：

- Color Science Reference Dataset。
- Color Conversion Tests。
- Tonal Analysis Tests。
- Relationship Tests。
- Property-based Tests。
- Metamorphic Tests。

### Phase 3：系统集成质量

建立：

- Integration Tests。
- Application Tests。
- Theme Workflow Tests。
- Evaluation Tests。
- E2E 核心流程。

### Phase 4：视觉与可访问性质量

建立：

- Screenshot Baselines。
- Visual Regression。
- Contrast Validation。
- Multi-theme Regression。
- 关键交互状态测试。

### Phase 5：性能和安全

建立：

- Benchmark Suite。
- Performance Baselines。
- Stress Tests。
- Security Tests。
- Extension Isolation Tests。

### Phase 6：质量治理自动化

建立：

- PR Quality Gates。
- Nightly Quality Pipeline。
- Release Quality Gates。
- Regression Dashboard。
- Quality Evidence Archive。

## 22. 验收标准

| 编号 | 验收项目 | 验收要求 |
|---|---|---|
| AC-01 | 测试分层 | Unit、Domain、Integration、Contract、E2E 分层明确 |
| AC-02 | 数值参考 | 关键颜色算法具有独立参考数据 |
| AC-03 | 转换测试 | 关键颜色空间转换具有边界和往返测试 |
| AC-04 | 色域测试 | 色域内外和映射策略得到验证 |
| AC-05 | 色调测试 | Range、Distribution、Proportion 分别测试 |
| AC-06 | 关系测试 | 关系图结构和语义约束得到验证 |
| AC-07 | 智能引擎测试 | 生成、优化和解释能力得到验证 |
| AC-08 | 属性测试 | 核心领域具备属性测试 |
| AC-09 | 变形测试 | 适用算法具备变形测试 |
| AC-10 | 数据集治理 | 测试数据具有版本、来源和校验信息 |
| AC-11 | 性能基准 | 核心算法具备可复现基准 |
| AC-12 | 视觉回归 | 关键主题和组件具备视觉基线 |
| AC-13 | 可访问性 | 关键状态具备自动化验证 |
| AC-14 | 跨环境测试 | 正式目标环境经过一致性验证 |
| AC-15 | 安全测试 | 输入、资源和扩展安全得到验证 |
| AC-16 | 覆盖率治理 | 覆盖率门槛和例外机制明确 |
| AC-17 | CI 门禁 | PR、Nightly、Release 门禁明确 |
| AC-18 | 质量报告 | 测试和基准结果可追溯 |
| AC-19 | 缺陷分级 | 缺陷级别与发布策略关联 |
| AC-20 | 回归治理 | 重要历史问题具有回归测试 |

## 23. 架构决策建议

以下 ADR 均为 Proposed。

### CUS-ADR-257：多维质量保障模型

CUS 质量必须同时覆盖领域、数值、算法、视觉和工程可靠性。

### CUS-ADR-258：关键数值算法使用独立参考数据

关键色彩科学算法不得仅依赖自身实现生成测试预期值。

### CUS-ADR-259：属性测试作为核心测试手段

对适合建立数学不变量的领域算法，应使用属性测试补充固定样本。

### CUS-ADR-260：建立版本化参考数据集

正式测试数据必须具备来源、版本和完整性信息。

### CUS-ADR-261：视觉回归与数值回归分离

视觉差异和颜色计算差异属于不同质量问题，必须分别验证。

### CUS-ADR-262：性能基准必须记录运行环境

不同环境的基准数据不得在缺少校准的情况下直接比较。

### CUS-ADR-263：关键算法质量不能仅依赖覆盖率

高风险算法必须有参考数据、边界测试和属性测试。

### CUS-ADR-264：质量门禁分层执行

PR、Nightly 和 Release 应采用不同测试范围和严格程度。

### CUS-ADR-265：质量证据可追溯

重要质量结论必须关联源代码、测试数据、算法版本和执行环境。

### CUS-ADR-266：历史缺陷必须形成回归测试

已修复的重要缺陷必须转化为长期有效的回归用例。

---

## 24. 规范冻结声明

本规范提出以下工程质量基线：

1. CUS 必须建立分层测试体系。
2. 色彩科学核心算法必须具有独立参考数据。
3. 色调结构、色彩关系和 Theme 必须分别建立领域测试。
4. 核心算法应使用属性测试和适用的变形测试。
5. 测试数据必须具备来源、版本和完整性信息。
6. 关键算法必须建立性能基准。
7. 视觉回归和数值回归必须分别治理。
8. 关键 UI 状态必须执行可访问性验证。
9. 正式目标运行环境必须进行一致性测试。
10. 扩展必须经过安全、生命周期和异常隔离测试。
11. PR、Nightly 和 Release 必须具有分层质量门禁。
12. 质量证据必须能够追溯到代码、算法、数据集和运行环境。
13. 重要历史缺陷必须形成自动化回归用例。

**当前状态：Proposed v1.0.0，尚待正式评审与冻结。**