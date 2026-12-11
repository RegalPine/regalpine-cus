// CUS-04-04 §17/§18：增量失效传播与依赖图。命名统一为 ChangeSet / InvalidationScope，
// 严禁复用 `dirty-zone` 词汇（那是 CUS-01 的感知脏色区评估，语义完全不同）。
// 不变式：增量结果必须与全量重算在容差内等价；依赖图不完整时强制退回全量。
// @experimental CUS-08-01 §7.4

export interface ColorNode {
  id: string;
  /** 依赖的上游节点（本节点的值由这些节点派生）。 */
  dependsOn: string[];
  /** 标记为部分已知（依赖未完全登记）——触发全量退回。 */
  partial?: boolean;
}

export interface Edge {
  from: string;
  to: string;
}

/** 超边：多输入 → 单输出（如合成色由前景+背景+alpha 共同决定）。 */
export interface Hyperedge {
  id: string;
  inputs: string[];
  output: string;
}

/** 全局指标：跨多节点的聚合（如对比矩阵、色域覆盖率、ΔE 分布）。 */
export interface GlobalMetric {
  id: string;
  dependsOn: string[];
  /** 依赖未完全登记 → 该全局指标不可信增量，必须全量。 */
  partial?: boolean;
}

export interface ChangeSet {
  changed: string[];
}

export interface InvalidationScope {
  /** 受影响的节点（含变更点自身及其全部传递下游）。 */
  nodes: string[];
  /** 受影响的全局指标。 */
  globals: string[];
  /** false 表示依赖图不完整或变更引用未知节点，调用方必须退回全量重算。 */
  complete: boolean;
  /** 退回全量的原因（可观测；供测试与诊断断言）。 */
  reason?: "unknown-node" | "partial-node" | "partial-global";
}

export interface NodeValues {
  [nodeId: string]: number;
}
export interface GlobalValues {
  [globalId: string]: number;
}
export interface Evaluation {
  nodes: NodeValues;
  globals: GlobalValues;
}

/** 计算函数：由节点 id 与其上游取值产出该节点值。 */
export interface ComputeFn {
  node: (id: string, inputs: Record<string, number>) => number;
  global: (id: string, inputs: Record<string, number>) => number;
}

export class DependencyGraph {
  private nodes = new Map<string, ColorNode>();
  private globals = new Map<string, GlobalMetric>();
  /** from → 依赖它的节点集合（反向索引，用于向下游传播）。 */
  private dependents = new Map<string, Set<string>>();

  addNode(node: ColorNode): void {
    this.nodes.set(node.id, node);
    for (const dep of node.dependsOn) {
      if (!this.dependents.has(dep)) this.dependents.set(dep, new Set());
      this.dependents.get(dep)!.add(node.id);
    }
  }

  /** 便捷：登记一条有向依赖边（from 变更后 to 失效）。 */
  addEdge(edge: Edge): void {
    const to = this.nodes.get(edge.to) ?? { id: edge.to, dependsOn: [] };
    if (!to.dependsOn.includes(edge.from)) to.dependsOn = [...to.dependsOn, edge.from];
    this.addNode(to);
  }

  addHyperedge(hyper: Hyperedge): void {
    const out = this.nodes.get(hyper.output) ?? { id: hyper.output, dependsOn: [] };
    out.dependsOn = Array.from(new Set([...out.dependsOn, ...hyper.inputs]));
    this.addNode(out);
  }

  addGlobal(metric: GlobalMetric): void {
    this.globals.set(metric.id, metric);
  }

  hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  /** 拓扑序（Kahn）；存在环则抛错，交由调用方退回全量。 */
  topoOrder(): string[] {
    const indeg = new Map<string, number>();
    for (const [id, n] of this.nodes) indeg.set(id, n.dependsOn.filter((d) => this.nodes.has(d)).length);
    const queue = [...indeg].filter(([, d]) => d === 0).map(([id]) => id).sort();
    const order: string[] = [];
    while (queue.length) {
      const id = queue.shift()!;
      order.push(id);
      for (const dep of this.dependents.get(id) ?? []) {
        if (!indeg.has(dep)) continue;
        indeg.set(dep, indeg.get(dep)! - 1);
        if (indeg.get(dep) === 0) queue.push(dep);
      }
    }
    if (order.length !== this.nodes.size)
      throw new Error("dependency-graph: 检测到环，无法拓扑排序");
    return order;
  }

  /**
   * 传播：从 ChangeSet 计算 InvalidationScope。
   * 变更点沿 dependents 向下游 BFS；命中任何 partial 或未知节点即标记不完整。
   */
  invalidate(change: ChangeSet): InvalidationScope {
    const affected = new Set<string>();
    const queue: string[] = [];
    for (const id of change.changed) {
      if (!this.nodes.has(id))
        return { nodes: [], globals: [], complete: false, reason: "unknown-node" };
      const node = this.nodes.get(id)!;
      if (node.partial)
        return { nodes: [], globals: [], complete: false, reason: "partial-node" };
      affected.add(id);
      queue.push(id);
    }
    while (queue.length) {
      const id = queue.shift()!;
      for (const dep of this.dependents.get(id) ?? []) {
        if (affected.has(dep)) continue;
        const node = this.nodes.get(dep);
        if (node?.partial)
          return { nodes: [], globals: [], complete: false, reason: "partial-node" };
        affected.add(dep);
        queue.push(dep);
      }
    }
    const globalIds: string[] = [];
    for (const [gid, g] of this.globals) {
      if (g.partial) {
        // partial 全局指标：任何变更都可能影响它 → 视为不完整，退回全量。
        return { nodes: [], globals: [], complete: false, reason: "partial-global" };
      }
      if (g.dependsOn.some((d) => affected.has(d))) globalIds.push(gid);
    }
    return {
      nodes: [...affected].sort(),
      globals: globalIds.sort(),
      complete: true,
    };
  }

  /** 全量重算（拓扑序）。 */
  evaluateFull(seeds: Record<string, number>, compute: ComputeFn): Evaluation {
    const nodes: NodeValues = {};
    for (const id of this.topoOrder()) {
      const node = this.nodes.get(id)!;
      const inputs: Record<string, number> = {};
      for (const d of node.dependsOn) if (d in nodes) inputs[d] = nodes[d];
      nodes[id] = node.dependsOn.length === 0 ? seeds[id] ?? 0 : compute.node(id, inputs);
    }
    const globals: GlobalValues = {};
    for (const [gid, g] of this.globals) {
      const inputs: Record<string, number> = {};
      for (const d of g.dependsOn) if (d in nodes) inputs[d] = nodes[d];
      globals[gid] = compute.global(gid, inputs);
    }
    return { nodes, globals };
  }

  /**
   * 增量重算：仅重算 InvalidationScope 内节点/全局；scope.complete=false 时自动退回全量。
   * 返回的 Evaluation 与 evaluateFull 等价（由 tests/incremental/equivalence 断言）。
   */
  evaluateIncremental(
    prev: Evaluation,
    change: ChangeSet,
    seeds: Record<string, number>,
    compute: ComputeFn,
  ): { evaluation: Evaluation; usedFull: boolean; scope: InvalidationScope } {
    const scope = this.invalidate(change);
    if (!scope.complete)
      return { evaluation: this.evaluateFull(seeds, compute), usedFull: true, scope };
    const nodeSet = new Set(scope.nodes);
    const order = this.topoOrder();
    const nodes: NodeValues = { ...prev.nodes };
    for (const id of order) {
      if (!nodeSet.has(id)) continue; // 未受影响 → 复用缓存值
      const node = this.nodes.get(id)!;
      const inputs: Record<string, number> = {};
      for (const d of node.dependsOn) if (d in nodes) inputs[d] = nodes[d];
      nodes[id] = node.dependsOn.length === 0 ? seeds[id] ?? 0 : compute.node(id, inputs);
    }
    const globalSet = new Set(scope.globals);
    const globals: GlobalValues = { ...prev.globals };
    for (const [gid, g] of this.globals) {
      if (!globalSet.has(gid)) continue;
      const inputs: Record<string, number> = {};
      for (const d of g.dependsOn) if (d in nodes) inputs[d] = nodes[d];
      globals[gid] = compute.global(gid, inputs);
    }
    return { evaluation: { nodes, globals }, usedFull: false, scope };
  }
}
