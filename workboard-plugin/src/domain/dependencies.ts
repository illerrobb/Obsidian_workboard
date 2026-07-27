/**
 * WorkBoard — Dependency cycle detection
 * 
 * Pure graph algorithms for detecting cycles in task dependencies.
 */

import type { Task, TaskDependency } from '../types';

/**
 * Build an adjacency list from task dependencies.
 * Only considers dependency types that imply ordering:
 * - blocks
 * - blocked-by
 * - starts-after
 * - finishes-before
 */
export function buildDependencyGraph(
  tasks: Task[]
): Map<string, string[]> {
  const graph = new Map<string, string[]>();

  for (const task of tasks) {
    if (!graph.has(task.id)) {
      graph.set(task.id, []);
    }

    for (const dep of task.dependsOn) {
      // blocked-by: task depends on targetTaskId (targetTaskId must complete before this task)
      // starts-after: task must start after targetTaskId
      // finishes-before: task must finish before targetTaskId (edge: targetTaskId -> this)
      // blocks: this task blocks targetTaskId (edge: targetTaskId -> this)
      switch (dep.type) {
        case 'blocked-by':
        case 'starts-after':
          // this task depends on targetTaskId: targetTaskId -> this
          if (!graph.has(dep.targetTaskId)) {
            graph.set(dep.targetTaskId, []);
          }
          graph.get(dep.targetTaskId)!.push(task.id);
          break;
        case 'blocks':
        case 'finishes-before':
          // targetTaskId depends on this task: this -> targetTaskId
          graph.get(task.id)!.push(dep.targetTaskId);
          break;
        case 'related':
          // No ordering implied
          break;
      }
    }
  }

  return graph;
}

/**
 * Detect cycles in a directed graph using DFS with color marking.
 * Returns the first cycle found as an array of node IDs, or null.
 */
export function detectCycle(graph: Map<string, string[]>): string[] | null {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;

  const color = new Map<string, number>();
  const parent = new Map<string, string | null>();

  // Initialize
  for (const node of graph.keys()) {
    color.set(node, WHITE);
    parent.set(node, null);
  }

  function dfs(node: string): string[] | null {
    color.set(node, GRAY);

    const neighbors = graph.get(node) ?? [];
    for (const neighbor of neighbors) {
      const neighborColor = color.get(neighbor);
      if (neighborColor === GRAY) {
        // Cycle found: backtrack
        const cycle: string[] = [neighbor, node];
        let current = node;
        while (parent.get(current) && parent.get(current) !== neighbor) {
          current = parent.get(current)!;
          cycle.push(current);
        }
        cycle.reverse();
        return cycle;
      }
      if (neighborColor === WHITE) {
        parent.set(neighbor, node);
        const result = dfs(neighbor);
        if (result !== null) return result;
      }
    }

    color.set(node, BLACK);
    return null;
  }

  for (const node of graph.keys()) {
    if (color.get(node) === WHITE) {
      const result = dfs(node);
      if (result !== null) return result;
    }
  }

  return null;
}

/**
 * Check whether adding a dependency would create a cycle.
 * Returns the cycle if it would, or null if safe.
 */
export function wouldCreateCycle(
  tasks: Task[],
  newDep: TaskDependency & { fromTaskId: string }
): string[] | null {
  // Temporarily add the dependency to the task
  const taskMap = new Map(tasks.map(t => [t.id, t]));
  const fromTask = taskMap.get(newDep.fromTaskId);
  if (!fromTask) return null;

  const modifiedTasks = tasks.map(t => {
    if (t.id === newDep.fromTaskId) {
      return {
        ...t,
        dependsOn: [...t.dependsOn, { type: newDep.type, targetTaskId: newDep.targetTaskId }],
      };
    }
    return t;
  });

  const graph = buildDependencyGraph(modifiedTasks);
  return detectCycle(graph);
}

/**
 * Get all transitive dependencies of a task (things it depends on).
 */
export function getTransitiveDependencies(
  taskId: string,
  tasks: Task[]
): Set<string> {
  const graph = buildDependencyGraph(tasks);
  const visited = new Set<string>();

  function visit(node: string) {
    if (visited.has(node)) return;
    visited.add(node);
    const deps = graph.get(node);
    if (deps) {
      for (const dep of deps) {
        visit(dep);
      }
    }
  }

  // We want nodes that must happen before taskId, so reverse the graph
  const reversed = new Map<string, string[]>();
  for (const [from, toList] of graph) {
    for (const to of toList) {
      if (!reversed.has(to)) {
        reversed.set(to, []);
      }
      reversed.get(to)!.push(from);
    }
  }

  // DFS from taskId on reversed graph
  const stack = [taskId];
  const deps = new Set<string>();

  while (stack.length > 0) {
    const current = stack.pop()!;
    const parents = reversed.get(current) ?? [];
    for (const parent of parents) {
      if (!deps.has(parent) && parent !== taskId) {
        deps.add(parent);
        stack.push(parent);
      }
    }
  }

  return deps;
}

/**
 * Check if a task can start given its dependencies are completed.
 */
export function canStartTask(task: Task, tasks: Task[]): boolean {
  for (const dep of task.dependsOn) {
    if (dep.type === 'blocked-by' || dep.type === 'starts-after') {
      const target = tasks.find(t => t.id === dep.targetTaskId);
      if (!target || target.progress < 100) {
        return false;
      }
    }
    if (dep.type === 'finishes-before') {
      // This task must finish before the target. It can still start,
      // but the target depends on it. No restriction on starting.
    }
  }
  return true;
}