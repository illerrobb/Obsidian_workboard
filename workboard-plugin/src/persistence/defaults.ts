/**
 * WorkBoard — Default data factories
 * 
 * Provides default workflows, workspace settings, and example data
 * for first-time setup and testing.
 */

import { generateId } from '../domain/ids';
import type {
  Workspace, WorkspaceSettings,
  Workflow, WorkflowState,
  Member,
} from '../types';

// ─── Default workflow ───────────────────────────────────────

export function createDefaultWorkflow(): Workflow {
  const states: WorkflowState[] = [
    { id: 'inbox',       name: 'Inbox',          category: 'inbox',    color: '#9e9e9e', icon: 'inbox',       order: 0, isInitial: true,  isFinal: false, stopsClock: false },
    { id: 'to-plan',     name: 'Da pianificare',  category: 'todo',     color: '#42a5f5', icon: 'calendar-plus', order: 1, isInitial: false, isFinal: false, stopsClock: false },
    { id: 'ready',       name: 'Da avviare',       category: 'todo',     color: '#29b6f6', icon: 'circle',       order: 2, isInitial: false, isFinal: false, stopsClock: false },
    { id: 'in-progress', name: 'In lavorazione',   category: 'doing',    color: '#ffa726', icon: 'play',         order: 3, isInitial: false, isFinal: false, stopsClock: false },
    { id: 'waiting',     name: 'In attesa',        category: 'waiting',  color: '#ab47bc', icon: 'clock',        order: 4, isInitial: false, isFinal: false, stopsClock: true },
    { id: 'blocked',     name: 'Bloccato',         category: 'blocked',  color: '#ef5350', icon: 'alert-triangle', order: 5, isInitial: false, isFinal: false, stopsClock: true },
    { id: 'review',      name: 'Da validare',      category: 'review',   color: '#26a69a', icon: 'eye',          order: 6, isInitial: false, isFinal: false, stopsClock: false },
    { id: 'done',        name: 'Concluso',         category: 'done',     color: '#66bb6a', icon: 'check-circle', order: 7, isInitial: false, isFinal: true,  stopsClock: true },
    { id: 'cancelled',   name: 'Annullato',        category: 'cancelled', color: '#78909c', icon: 'slash',       order: 8, isInitial: false, isFinal: true,  stopsClock: true },
    { id: 'archived',    name: 'Archiviato',       category: 'archived', color: '#bdbdbd', icon: 'archive',     order: 9, isInitial: false, isFinal: true,  stopsClock: true },
  ];

  return {
    id: 'default-workflow',
    name: 'Workflow predefinito',
    states,
    defaultState: 'inbox',
    version: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// ─── Default workspace ──────────────────────────────────────

export function createDefaultWorkspace(): Workspace {
  return {
    id: generateId(),
    name: 'WorkBoard',
    myMemberId: null,
    memberIds: [],
    workflowIds: ['default-workflow'],
    customFieldIds: [],
    savedViewIds: [],
    tagIds: [],
    settings: createDefaultSettings(),
    version: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function createDefaultSettings(): WorkspaceSettings {
  return {
    language: 'it',
    dateFormat: 'DD/MM/YYYY',
    weekStartsOn: 1, // Monday
    density: 'normal',
    quickAddBehavior: 'home',
  };
}

// ─── Default member (the user) ──────────────────────────────

export function createDefaultMember(name: string): Member {
  const initials = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return {
    id: generateId(),
    name,
    initials,
    active: true,
    version: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// ─── Empty state factories ──────────────────────────────────

export function emptyRecordMap<T>(): Record<string, T> {
  return {};
}