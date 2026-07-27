/**
 * WorkBoard — Progress calculations
 * 
 * Pure functions to compute project/task progress.
 * No side effects, no IO.
 */

import type { Task, Project, ProgressMode } from '../types';

/**
 * Compute project progress from child tasks.
 * Uses weighted average by estimate if available, otherwise binary completion.
 */
export function computeProgressFromChildren(tasks: Task[]): number {
  if (tasks.length === 0) return 0;

  const tasksWithEstimate = tasks.filter(t => t.estimate !== undefined && t.estimate > 0);

  if (tasksWithEstimate.length > 0) {
    // Weighted average by estimate
    const totalEstimate = tasksWithEstimate.reduce((sum, t) => sum + (t.estimate ?? 0), 0);
    if (totalEstimate === 0) return 0;
    const weighted = tasksWithEstimate.reduce((sum, t) => sum + (t.estimate ?? 0) * (t.progress / 100), 0);
    return Math.round((weighted / totalEstimate) * 100);
  }

  // Binary: count completed tasks
  const completedWeight = 1;
  const inProgressWeight = 0.5;

  const totalWeight = tasks.length * completedWeight;
  if (totalWeight === 0) return 0;

  const score = tasks.reduce((sum, t) => {
    if (t.progress >= 100) return sum + completedWeight;
    if (t.progress > 0) return sum + inProgressWeight;
    return sum;
  }, 0);

  return Math.round((score / totalWeight) * 100);
}

/**
 * Compute project progress from milestones.
 * Simple average of milestone completion (0 = not started, 100 = done).
 */
export function computeProgressFromMilestones(
  milestoneStatuses: Array<{ isFinal: boolean }>,
  totalMilestones: number
): number {
  if (totalMilestones === 0) return 0;
  const completed = milestoneStatuses.filter(m => m.isFinal).length;
  return Math.round((completed / totalMilestones) * 100);
}

/**
 * Get the effective progress for a project based on its progressMode.
 */
export function getEffectiveProgress(
  project: Project,
  tasks: Task[],
  milestoneStatuses: Array<{ isFinal: boolean }>
): number {
  switch (project.progressMode) {
    case 'from-children':
      return computeProgressFromChildren(tasks);
    case 'from-milestones':
      return computeProgressFromMilestones(milestoneStatuses, project.milestoneIds.length);
    case 'manual':
    default:
      return project.progress;
  }
}

/**
 * Determine project health based on progress, target date, and task statuses.
 */
export function computeProjectHealth(
  project: Project,
  tasks: Task[],
  milestoneStatuses: Array<{ isFinal: boolean }>
): 'on-track' | 'at-risk' | 'off-track' | 'unknown' {
  if (!project.targetDate) return 'unknown';

  const now = Date.now();
  const target = new Date(project.targetDate).getTime();
  const daysRemaining = (target - now) / (1000 * 60 * 60 * 24);

  const progress = getEffectiveProgress(project, tasks, milestoneStatuses);

  // Already past target date
  if (daysRemaining < 0) {
    return progress >= 100 ? 'on-track' : 'off-track';
  }

  // Expected progress: assume linear over time
  // If we have a start date, use actual elapsed; otherwise just use remaining
  const totalDuration = project.startDate
    ? (target - new Date(project.startDate).getTime()) / (1000 * 60 * 60 * 24)
    : 30; // default 30 days if no start date

  if (totalDuration <= 0) return 'unknown';

  const elapsed = project.startDate
    ? (now - new Date(project.startDate).getTime()) / (1000 * 60 * 60 * 24)
    : Math.max(0, 30 - daysRemaining);

  const expectedProgress = Math.min(Math.round((elapsed / totalDuration) * 100), 100);

  const gap = expectedProgress - progress;

  if (gap <= 10) return 'on-track';
  if (gap <= 25) return 'at-risk';
  return 'off-track';
}

/**
 * Compute the number of overdue tasks.
 */
export function countOverdueTasks(tasks: Task[]): number {
  const now = new Date();
  return tasks.filter(t => {
    if (!t.dueDate) return false;
    if (t.progress >= 100) return false;
    if (t.archived) return false;
    return new Date(t.dueDate) < now;
  }).length;
}

/**
 * Compute the number of stalled tasks (no updates for N days).
 */
export function countStalledTasks(tasks: Task[], daysThreshold: number): number {
  const threshold = Date.now() - daysThreshold * 24 * 60 * 60 * 1000;
  return tasks.filter(t => {
    if (t.progress >= 100) return false;
    if (t.archived) return false;
    return t.updatedAt < threshold;
  }).length;
}