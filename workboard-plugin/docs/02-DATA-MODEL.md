# Modello dati — WorkBoard

> Tipi canonici. Per l'implementazione vedi `src/types/`.

## Convenzioni

- IDs: `string` (nanoid/UUID v4), stabili e indipendenti dal titolo.
- Date: ISO 8601 (UTC) per persistenza; formattazione localizzata in UI.
- `version`: versione **record** (intero crescente) per conflitti/sync.
- `createdAt`/`updatedAt`: epoch ms.
- Ogni campo array di IDs rappresenta una relazione referenziata per ID.

## Workspace

```ts
interface Workspace {
  id: string;                 // "workspace"
  name: string;
  myMemberId: string | null;  // identità corrente (settings)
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
```

## Area

```ts
interface Area {
  id: string;
  name: string;
  description?: string;
  color?: string;           // hex inteso come accent opzionale
  order: number;
  archived: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
}
```

## Project

```ts
interface Project {
  id: string;
  title: string;
  description?: string;
  areaId: string | null;
  ownerId: string | null;        // Member id
  collaboratorIds: string[];
  status: string;                 // workflow state id/name
  health: ProjectHealth;         // on-track | at-risk | off-track | unknown
  priority: Priority;
  startDate?: string;            // ISO
  targetDate?: string;            // ISO
  dueDate?: string;              // ISO
  progressMode: ProgressMode;    // manual | from-children | from-milestones
  progress: number;              // 0..100 (calcolato o manuale)
  milestoneIds: string[];
  taskIds: string[];             // task top-level
  linkedNotes: NoteLink[];
  sourceTemplateId: string | null;
  archived: boolean;
  labels: string[];              // tag ids/names
  customFields: Record<string, CustomFieldValue>;
  version: number;
  createdAt: number;
  updatedAt: number;
}
```

## Milestone

```ts
interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  ownerId: string | null;
  targetDate?: string;
  status: string;                // stato del workflow o specifico milestone
  taskIds: string[];
  dependsOn: string[];           // altri milestone ids
  expectedOutcome?: string;
  order: number;
  version: number;
  createdAt: number;
  updatedAt: number;
}
```

## Task

```ts
interface Task {
  id: string;
  title: string;
  description?: string;
  projectId: string | null;
  parentId: string | null;        // task padre
  childIds: string[];
  status: string;
  priority: Priority;
  assigneeIds: string[];          // membri
  ownerId: string | null;
  startDate?: string;
  dueDate?: string;
  completedAt?: string;
  milestoneId: string | null;
  labels: string[];
  estimate?: number;              // ore o punti (unità configurata)
  progress: number;              // 0..100
  dependsOn: TaskDependency[];
  recurrence?: RecurrenceRule;

  waitId: string | null;          // se in attesa esterna
  isWaiting: boolean;             // shortcut UI
  blocked: boolean;

  linkedNotes: NoteLink[];
  markdownCheckboxPath?: string;  // path nota + block id (collegamento a checkbox nativa)
  order: number;
  customFields: Record<string, CustomFieldValue>;
  archived: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
}

interface TaskDependency {
  type: 'blocks' | 'blocked-by' | 'starts-after' | 'finishes-before' | 'related';
  targetTaskId: string;
}
```

## Wait (attesa/blocco)

```ts
interface Wait {
  id: string;
  taskId: string | null;         // attività bloccata
  subject: string;               // soggetto da cui si attende
  object: string;                // oggetto dell'attesa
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
```

## Member

```ts
interface Member {
  id: string;
  name: string;
  initials: string;
  avatarPath?: string;           // vault path
  role?: string;
  active: boolean;
  weeklyCapacityHours?: number;
  color?: string;               // identificativo
  linkedNotePath?: string;
  version: number;
  createdAt: number;
  updatedAt: number;
}
```

## Workflow / Status

```ts
interface Workflow {
  id: string;
  name: string;
  states: WorkflowState[];
  defaultState: string;          // stato iniziale id
  version: number;
  createdAt: number;
  updatedAt: number;
}

interface WorkflowState {
  id: string;
  name: string;
  category: 'inbox' | 'todo' | 'doing' | 'waiting' | 'blocked'
    | 'review' | 'done' | 'cancelled' | 'archived';
  color: string;                  // token/chiave
  icon: string;                    // nome icona (lucide)
  order: number;
  isInitial: boolean;
  isFinal: boolean;
  stopsClock: boolean;             // ferma conteggio tempo
  wipLimit?: number;
}
```

## Template

```ts
interface Template {
  id: string;
  name: string;
  kind: 'project' | 'procedure' | 'task' | 'checklist' | 'milestone';
  category?: string;
  description?: string;
  variables: TemplateVariable[];
  projectSnapshot?: ProjectSnapshot;
  milestones: MilestoneTemplate[];
  tasks: TaskTemplate[];
  dependencies: TemplateDependency[];   // riferimenti interni via templateLocalId
  customFields?: Record<string, CustomFieldValue>;
  version: number;                      // versione template
  createdAt: number;
  updatedAt: number;
  lastUsedAt?: number;
}

interface TemplateVariable {
  key: string;                  // es. "project_name"
  label: string;
  type: 'text' | 'date' | 'member' | 'select' | 'priority';
  required: boolean;
  defaultValue?: string;
  options?: string[];           // per select
}

interface TaskTemplate {
  localId: string;              // id interno al template (es. "t1")
  title: string;
  description?: string;
  parentLocalId?: string;
  milestoneLocalId?: string;
  priority?: Priority;
  labels?: string[];
  assigneeIds?: string[];
  estimate?: number;
  order: number;
  // date relative
  dueDateExpr?: DateExpr;
  startDateExpr?: DateExpr;
  dependsOnLocalIds?: DependencyExpr[];
}

interface DateExpr {
  anchor: 'T0' | 'start' | 'end' | 'prev-task-complete' | 'milestone' | 'fixed';
  offsetDays: number;            // può essere negativo
  businessDays: boolean;
  anchorRef?: string;            // localId se prev-task/milestone
}

interface TemplateDependency {
  fromLocalId: string;
  toLocalId: string;
  type: TaskDependency['type'];
}
```

## CustomField

```ts
interface CustomField {
  id: string;
  name: string;
  type: 'text' | 'longtext' | 'number' | 'date' | 'date-range'
    | 'boolean' | 'select' | 'multiselect' | 'member' | 'url'
    | 'note-link' | 'formula' | 'health';
  options?: string[];            // per select/multiselect
  defaultValue?: unknown;
  version: number;
  createdAt: number;
  updatedAt: number;
}

type CustomFieldValue = string | number | boolean | string[] | null
  | { start: string; end: string } | { memberId: string } | { url: string; label?: string };
```

## SavedView

```ts
interface SavedView {
  id: string;
  name: string;
  type: ViewType;                // list | table | board | calendar | timeline | gantt | roadmap | workload | my-work | inbox
  filters: FilterGroup;
  sort: SortRule[];
  groupBy?: string;
  fields: string[];              // campi visibili (per tabella)
  density: 'compact' | 'normal' | 'comfortable';
  timeZoom?: 'day' | 'week' | 'month' | 'quarter' | 'year';
  shared: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
}

interface FilterGroup {
  op: 'and' | 'or';
  filters: (Filter | FilterGroup)[];
}

interface Filter { field: string; op: string; value: unknown; }
interface SortRule { field: string; dir: 'asc' | 'desc'; }
```

## NoteLink

```ts
interface NoteLink {
  path: string;                 // vault path
  heading?: string;
  blockId?: string;
}
```

## Enumerazioni

```ts
type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';
type ProjectHealth = 'on-track' | 'at-risk' | 'off-track' | 'unknown';
type ProgressMode = 'manual' | 'from-children' | 'from-milestones';
type ViewType = 'home' | 'list' | 'table' | 'board' | 'calendar'
  | 'timeline' | 'gantt' | 'roadmap' | 'workload' | 'my-work' | 'inbox' | 'templates';
```

## Regole di calcolo (dominio puro)

- Avanzamento progetto:
  - `manual`: valore impostato.
  - `from-children`: media pesata su `estimate` dei task non archiviati; in mancanza di stime, conteggio binario su `status` finale.
  - `from-milestones`: media di milestone concluite.
- Dipendenze: ciclo vietato (DFS); al rilevamento, salvataggio bloccato e segnalazione all'utente.
- Date relative (template):
  - `T0` = data di avvio immessa;
  - `end` = data obiettivo;
  - `prev-task-complete` = `completedAt` del task ancestor (se assente, `dueDate`): si calcola in fase di generazione.
  - `businessDays` esclude weekend e festività configurate (non-banking days只在 settings).
- Ricorrenze: oggetto `RecurrenceRule` concettualmente RRULE; nella prima versione supportiamo subset (daily/weekly/monthly/annually/custom-interval, byWeekday).