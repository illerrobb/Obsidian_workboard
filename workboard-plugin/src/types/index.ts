/**
 * WorkBoard — Type definitions
 * 
 * All core types for the plugin. IDs are stable nanoid strings.
 * Dates are ISO 8601 strings. Timestamps are epoch ms.
 */

// ─── Scalar types ───────────────────────────────────────────

export type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';
export type ProjectHealth = 'on-track' | 'at-risk' | 'off-track' | 'unknown';
export type ProgressMode = 'manual' | 'from-children' | 'from-milestones';
export type ViewType =
  | 'home' | 'list' | 'table' | 'board' | 'calendar'
  | 'timeline' | 'gantt' | 'roadmap' | 'workload'
  | 'my-work' | 'inbox' | 'templates';

// ─── Note link ──────────────────────────────────────────────

export interface NoteLink {
  path: string;
  heading?: string;
  blockId?: string;
}

// ─── Workspace ──────────────────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  myMemberId: string | null;
  memberIds: string[];
  workflowIds: string[];
  customFieldIds: string[];
  savedViewIds: string[];
  tagIds: string[];
  settings: WorkspaceSettings;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceSettings {
  language: 'it' | 'en';
  dateFormat: string;
  weekStartsOn: number; // 0=Sunday, 1=Monday
  density: 'compact' | 'normal' | 'comfortable';
  quickAddBehavior: 'home' | 'my-work' | 'inbox';
}

// ─── Area ───────────────────────────────────────────────────

export interface Area {
  id: string;
  name: string;
  description?: string;
  color?: string;
  order: number;
  archived: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
}

// ─── Project ────────────────────────────────────────────────

export interface Project {
  id: string;
  title: string;
  description?: string;
  areaId: string | null;
  ownerId: string | null;
  collaboratorIds: string[];
  status: string;
  health: ProjectHealth;
  priority: Priority;
  startDate?: string;
  targetDate?: string;
  dueDate?: string;
  progressMode: ProgressMode;
  progress: number;
  milestoneIds: string[];
  taskIds: string[];
  linkedNotes: NoteLink[];
  sourceTemplateId: string | null;
  archived: boolean;
  labels: string[];
  customFields: Record<string, CustomFieldValue>;
  version: number;
  createdAt: number;
  updatedAt: number;
}

// ─── Milestone ──────────────────────────────────────────────

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  ownerId: string | null;
  targetDate?: string;
  status: string;
  taskIds: string[];
  dependsOn: string[];
  expectedOutcome?: string;
  order: number;
  version: number;
  createdAt: number;
  updatedAt: number;
}

// ─── Task ───────────────────────────────────────────────────

export interface Task {
  id: string;
  title: string;
  description?: string;
  projectId: string | null;
  parentId: string | null;
  childIds: string[];
  status: string;
  priority: Priority;
  assigneeIds: string[];
  ownerId: string | null;
  startDate?: string;
  dueDate?: string;
  completedAt?: string;
  milestoneId: string | null;
  labels: string[];
  estimate?: number;
  progress: number;
  dependsOn: TaskDependency[];
  recurrence?: RecurrenceRule;
  waitId: string | null;
  isWaiting: boolean;
  blocked: boolean;
  linkedNotes: NoteLink[];
  markdownCheckboxPath?: string;
  order: number;
  customFields: Record<string, CustomFieldValue>;
  archived: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface TaskDependency {
  type: 'blocks' | 'blocked-by' | 'starts-after' | 'finishes-before' | 'related';
  targetTaskId: string;
}

// ─── Wait ───────────────────────────────────────────────────

export interface Wait {
  id: string;
  taskId: string | null;
  subject: string;
  object: string;
  requestedAt?: string;
  expectedResponseAt?: string;
  nextFollowUpAt?: string;
  impact: 'low' | 'medium' | 'high' | null;
  blockedTaskIds: string[];
  notes?: string;
  status: 'open' | 'resolved' | 'cancelled';
  version: number;
  createdAt: number;
  updatedAt: number;
}

// ─── Member ─────────────────────────────────────────────────

export interface Member {
  id: string;
  name: string;
  initials: string;
  avatarPath?: string;
  role?: string;
  active: boolean;
  weeklyCapacityHours?: number;
  color?: string;
  linkedNotePath?: string;
  version: number;
  createdAt: number;
  updatedAt: number;
}

// ─── Workflow ───────────────────────────────────────────────

export interface Workflow {
  id: string;
  name: string;
  states: WorkflowState[];
  defaultState: string;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface WorkflowState {
  id: string;
  name: string;
  category: WorkflowStateCategory;
  color: string;
  icon: string;
  order: number;
  isInitial: boolean;
  isFinal: boolean;
  stopsClock: boolean;
  wipLimit?: number;
}

export type WorkflowStateCategory =
  | 'inbox' | 'todo' | 'doing' | 'waiting'
  | 'blocked' | 'review' | 'done' | 'cancelled' | 'archived';

// ─── Template ───────────────────────────────────────────────

export interface Template {
  id: string;
  name: string;
  kind: 'project' | 'procedure' | 'task' | 'checklist' | 'milestone';
  category?: string;
  description?: string;
  variables: TemplateVariable[];
  projectSnapshot?: ProjectSnapshot;
  milestones: MilestoneTemplate[];
  tasks: TaskTemplate[];
  dependencies: TemplateDependency[];
  customFields?: Record<string, CustomFieldValue>;
  version: number;
  createdAt: number;
  updatedAt: number;
  lastUsedAt?: number;
}

export interface TemplateVariable {
  key: string;
  label: string;
  type: 'text' | 'date' | 'member' | 'select' | 'priority';
  required: boolean;
  defaultValue?: string;
  options?: string[];
}

export interface ProjectSnapshot {
  title: string;
  description?: string;
  priority: Priority;
  labels?: string[];
  customFields?: Record<string, CustomFieldValue>;
}

export interface MilestoneTemplate {
  localId: string;
  title: string;
  description?: string;
  targetDateExpr?: DateExpr;
  dependsOnLocalIds?: string[];
  expectedOutcome?: string;
  order: number;
}

export interface TaskTemplate {
  localId: string;
  title: string;
  description?: string;
  parentLocalId?: string;
  milestoneLocalId?: string;
  priority?: Priority;
  labels?: string[];
  assigneeIds?: string[];
  estimate?: number;
  order: number;
  dueDateExpr?: DateExpr;
  startDateExpr?: DateExpr;
  dependsOnLocalIds?: DependencyExpr[];
}

export interface DateExpr {
  anchor: 'T0' | 'start' | 'end' | 'prev-task-complete' | 'milestone' | 'fixed';
  offsetDays: number;
  businessDays: boolean;
  anchorRef?: string;
}

export interface DependencyExpr {
  localId: string;
  type: TaskDependency['type'];
}

export interface TemplateDependency {
  fromLocalId: string;
  toLocalId: string;
  type: TaskDependency['type'];
}

// ─── Custom fields ──────────────────────────────────────────

export interface CustomField {
  id: string;
  name: string;
  type: CustomFieldType;
  options?: string[];
  defaultValue?: unknown;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export type CustomFieldType =
  | 'text' | 'longtext' | 'number' | 'date' | 'date-range'
  | 'boolean' | 'select' | 'multiselect' | 'member' | 'url'
  | 'note-link' | 'formula' | 'health';

export type CustomFieldValue =
  | string | number | boolean | string[] | null
  | { start: string; end: string }
  | { memberId: string }
  | { url: string; label?: string };

// ─── Saved view ─────────────────────────────────────────────

export interface SavedView {
  id: string;
  name: string;
  type: ViewType;
  filters: FilterGroup;
  sort: SortRule[];
  groupBy?: string;
  fields: string[];
  density: 'compact' | 'normal' | 'comfortable';
  timeZoom?: 'day' | 'week' | 'month' | 'quarter' | 'year';
  shared: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface FilterGroup {
  op: 'and' | 'or';
  filters: (Filter | FilterGroup)[];
}

export interface Filter {
  field: string;
  op: string;
  value: unknown;
}

export interface SortRule {
  field: string;
  dir: 'asc' | 'desc';
}

// ─── Recurrence ─────────────────────────────────────────────

export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'annually' | 'custom';
  interval: number;
  byWeekDay?: number[];  // 0=MO..6=SU per RRULE compat
  byMonthDay?: number[];
  byMonth?: number[];
  count?: number;
  until?: string;        // ISO
  businessDaysOnly: boolean;
}

// ─── Persistence container ──────────────────────────────────

export interface DataFile<T> {
  version: number;
  records: T[];
}

// ─── Application state ──────────────────────────────────────

export interface AppState {
  workspace: Workspace | null;
  areas: Area[];
  projects: Project[];
  milestones: Milestone[];
  tasks: Task[];
  waits: Wait[];
  members: Member[];
  workflows: Workflow[];
  templates: Template[];
  customFields: CustomField[];
  savedViews: SavedView[];
  initialized: boolean;
  loading: boolean;
  error: string | null;
}

// ─── Event types ────────────────────────────────────────────

export type AppEvent =
  | { type: 'task-created'; taskId: string }
  | { type: 'task-updated'; taskId: string; changes: Partial<Task> }
  | { type: 'task-deleted'; taskId: string }
  | { type: 'project-created'; projectId: string }
  | { type: 'project-updated'; projectId: string; changes: Partial<Project> }
  | { type: 'data-external-change'; path: string }
  | { type: 'conflict-detected'; path: string; details: string }
  | { type: 'error'; message: string };

export type EventCallback = (event: AppEvent) => void;