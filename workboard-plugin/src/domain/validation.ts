/**
 * WorkBoard — Domain validation
 * 
 * Pure functions to validate domain objects.
 * Returns structured error results instead of throwing.
 */

import type { Project, Task, Milestone, Member, Workflow, Template, Wait } from '../types';

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
}

function error(field: string, message: string): ValidationError {
  return { field, message };
}

// ─── Generic helpers ────────────────────────────────────────

export function validateRequired(value: unknown, field: string): ValidationError[] {
  if (value === undefined || value === null || value === '') {
    return [error(field, `${field} is required`)];
  }
  return [];
}

export function validateString(value: unknown, field: string, maxLength = 500): ValidationError[] {
  const errors: ValidationError[] = [];
  if (typeof value !== 'string') {
    errors.push(error(field, `${field} must be a string`));
    return errors;
  }
  if (value.length === 0) {
    errors.push(error(field, `${field} cannot be empty`));
  }
  if (value.length > maxLength) {
    errors.push(error(field, `${field} exceeds max length of ${maxLength}`));
  }
  return errors;
}

// ─── Task validation ────────────────────────────────────────

export function validateTask(task: Partial<Task>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!task.title || typeof task.title !== 'string' || task.title.trim().length === 0) {
    errors.push(error('title', 'Title is required'));
  }
  if (task.title && task.title.length > 500) {
    errors.push(error('title', 'Title exceeds 500 characters'));
  }
  if (task.progress !== undefined && (task.progress < 0 || task.progress > 100)) {
    errors.push(error('progress', 'Progress must be between 0 and 100'));
  }
  if (task.estimate !== undefined && task.estimate < 0) {
    errors.push(error('estimate', 'Estimate cannot be negative'));
  }
  if (task.status !== undefined && typeof task.status !== 'string') {
    errors.push(error('status', 'Status must be a string'));
  }

  return { valid: errors.length === 0, errors };
}

// ─── Project validation ─────────────────────────────────────

export function validateProject(project: Partial<Project>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!project.title || typeof project.title !== 'string' || project.title.trim().length === 0) {
    errors.push(error('title', 'Title is required'));
  }
  if (project.title && project.title.length > 300) {
    errors.push(error('title', 'Title exceeds 300 characters'));
  }

  return { valid: errors.length === 0, errors };
}

// ─── Milestone validation ───────────────────────────────────

export function validateMilestone(milestone: Partial<Milestone>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!milestone.title || typeof milestone.title !== 'string' || milestone.title.trim().length === 0) {
    errors.push(error('title', 'Title is required'));
  }
  if (!milestone.projectId || typeof milestone.projectId !== 'string') {
    errors.push(error('projectId', 'Project ID is required'));
  }

  return { valid: errors.length === 0, errors };
}

// ─── Member validation ──────────────────────────────────────

export function validateMember(member: Partial<Member>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!member.name || typeof member.name !== 'string' || member.name.trim().length === 0) {
    errors.push(error('name', 'Name is required'));
  }
  if (member.name && member.name.length > 100) {
    errors.push(error('name', 'Name exceeds 100 characters'));
  }

  return { valid: errors.length === 0, errors };
}

// ─── Workflow validation ────────────────────────────────────

export function validateWorkflow(workflow: Partial<Workflow>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!workflow.name || typeof workflow.name !== 'string' || workflow.name.trim().length === 0) {
    errors.push(error('name', 'Name is required'));
  }
  if (!workflow.states || workflow.states.length === 0) {
    errors.push(error('states', 'At least one state is required'));
  }

  const initialStates = workflow.states?.filter(s => s.isInitial) ?? [];
  if (initialStates.length !== 1) {
    errors.push(error('states', 'Exactly one initial state is required'));
  }

  return { valid: errors.length === 0, errors };
}

// ─── Template validation ────────────────────────────────────

export function validateTemplate(template: Partial<Template>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!template.name || typeof template.name !== 'string' || template.name.trim().length === 0) {
    errors.push(error('name', 'Name is required'));
  }

  return { valid: errors.length === 0, errors };
}

// ─── Wait validation ────────────────────────────────────────

export function validateWait(wait: Partial<Wait>): ValidationResult {
  const errors: ValidationError[] = [];

  if (!wait.subject || typeof wait.subject !== 'string' || wait.subject.trim().length === 0) {
    errors.push(error('subject', 'Subject (who you are waiting on) is required'));
  }
  if (!wait.object || typeof wait.object !== 'string' || wait.object.trim().length === 0) {
    errors.push(error('object', 'Object (what you are waiting for) is required'));
  }

  return { valid: errors.length === 0, errors };
}