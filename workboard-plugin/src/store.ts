/**
 * WorkBoard — Centralized store
 * 
 * Manages the application state in memory. Keeps tasks, projects, etc.
 * in-memory for fast access, writes changes to disk through the repository.
 */

import type {
  Task, Project, Milestone, Member, Workflow, Workspace,
  Wait, Area, Template, CustomField, SavedView,
  AppState, AppEvent, EventCallback,
} from './types';
import { generateId } from './domain/ids';
import { WorkBoardRepository } from './persistence/repository';

export class WorkBoardStore {
  private state: AppState;
  private repository: WorkBoardRepository;
  private listeners: Set<(state: AppState) => void> = new Set();
  private eventListeners: Set<EventCallback> = new Set();

  constructor(repository: WorkBoardRepository) {
    this.repository = repository;
    this.state = this.createEmptyState();
  }

  // ─── State access ─────────────────────────────────────────

  get currentState(): Readonly<AppState> {
    return this.state;
  }

  subscribe(listener: (state: AppState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onEvent(callback: EventCallback): () => void {
    this.eventListeners.add(callback);
    return () => this.eventListeners.delete(callback);
  }

  private notify(): void {
    const snapshot = { ...this.state };
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private emit(event: AppEvent): void {
    for (const cb of this.eventListeners) {
      cb(event);
    }
  }

  private createEmptyState(): AppState {
    return {
      workspace: null,
      areas: [],
      projects: [],
      milestones: [],
      tasks: [],
      waits: [],
      members: [],
      workflows: [],
      templates: [],
      customFields: [],
      savedViews: [],
      initialized: false,
      loading: true,
      error: null,
    };
  }

  // ─── Initialize ───────────────────────────────────────────

  async initialize(): Promise<void> {
    try {
      this.state.loading = true;
      this.notify();

      await this.repository.ensureFolder();
      const { workflows, workspace } = await this.repository.initializeDefaults();

      const [
        tasks, projects, milestones, members, templates,
        waits, areas, customFields, savedViews,
      ] = await Promise.all([
        this.repository.loadTasks(),
        this.repository.loadProjects(),
        this.repository.loadMilestones(),
        this.repository.loadMembers(),
        this.repository.loadTemplates(),
        this.repository.loadWaits(),
        this.repository.loadAreas(),
        this.repository.loadCustomFields(),
        this.repository.loadSavedViews(),
      ]);

      this.state = {
        workspace,
        areas,
        projects,
        milestones,
        tasks,
        waits,
        members,
        workflows,
        templates,
        customFields,
        savedViews,
        initialized: true,
        loading: false,
        error: null,
      };

      this.notify();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Errore durante l\'inizializzazione';
      console.error('[WorkBoard] Initialization error:', err);
      this.state.error = message;
      this.state.loading = false;
      this.state.initialized = true;
      this.notify();
      this.emit({ type: 'error', message });
    }
  }

  // ─── Task operations ──────────────────────────────────────

  getTask(id: string): Task | undefined {
    return this.state.tasks.find(t => t.id === id);
  }

  getTasksByProject(projectId: string): Task[] {
    return this.state.tasks.filter(t => t.projectId === projectId && !t.archived);
  }

  getChildTasks(parentId: string): Task[] {
    return this.state.tasks.filter(t => t.parentId === parentId && !t.archived);
  }

  async createTask(data: Partial<Task> & { title: string }): Promise<Task> {
    const now = Date.now();
    const defaultStatus = this.state.workflows?.[0]?.defaultState ?? 'inbox';

    const task: Task = {
      id: generateId(),
      title: data.title,
      description: data.description,
      projectId: data.projectId ?? null,
      parentId: data.parentId ?? null,
      childIds: [],
      status: data.status ?? defaultStatus,
      priority: data.priority ?? 'none',
      assigneeIds: data.assigneeIds ?? [],
      ownerId: data.ownerId ?? (this.state.workspace?.myMemberId ?? null),
      startDate: data.startDate,
      dueDate: data.dueDate,
      completedAt: undefined,
      milestoneId: data.milestoneId ?? null,
      labels: data.labels ?? [],
      estimate: data.estimate,
      progress: data.progress ?? 0,
      dependsOn: data.dependsOn ?? [],
      waitId: data.waitId ?? null,
      isWaiting: data.isWaiting ?? false,
      blocked: data.blocked ?? false,
      linkedNotes: data.linkedNotes ?? [],
      order: data.order ?? this.state.tasks.length,
      customFields: data.customFields ?? {},
      archived: false,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    const tasks = this.state.tasks.map(existing => ({ ...existing, childIds: [...existing.childIds] }));
    const projects = this.state.projects.map(existing => ({ ...existing, taskIds: [...existing.taskIds] }));
    // Update parent
    if (task.parentId) {
      const parent = tasks.find(t => t.id === task.parentId);
      if (parent) {
        parent.childIds = [...parent.childIds, task.id];
        parent.updatedAt = now;
      }
    }

    // Update project
    if (task.projectId) {
      const project = projects.find(p => p.id === task.projectId);
      if (project) {
        project.taskIds = [...project.taskIds, task.id];
        project.updatedAt = now;
      }
    }

    tasks.push(task);
    await this.repository.saveTasks(tasks);
    if (task.projectId) await this.repository.saveProjects(projects);
    this.state.tasks = tasks;
    this.state.projects = projects;
    this.notify();
    this.emit({ type: 'task-created', taskId: task.id });

    return task;
  }

  async updateTask(taskId: string, changes: Partial<Task>): Promise<Task | null> {
    const current = this.state.tasks.find(t => t.id === taskId);
    if (!current) return null;
    const task = { ...current, ...changes,
      updatedAt: Date.now(),
      version: current.version + 1,
    };
    const tasks = this.state.tasks.map(item => item.id === taskId ? task : item);
    let projects = this.state.projects;
    if (changes.projectId !== undefined && changes.projectId !== current.projectId) {
      projects = projects.map(project => ({ ...project, taskIds: project.taskIds.filter(id => id !== taskId) }));
      if (changes.projectId) projects = projects.map(project => project.id === changes.projectId ? { ...project, taskIds: [...project.taskIds, taskId] } : project);
    }
    await this.repository.saveTasks(tasks);
    if (projects !== this.state.projects) await this.repository.saveProjects(projects);
    this.state.tasks = tasks;
    this.state.projects = projects;
    this.notify();
    this.emit({ type: 'task-updated', taskId, changes });

    return task;
  }

  async deleteTask(taskId: string): Promise<void> {
    const task = this.state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const tasks = this.state.tasks.filter(t => t.id !== taskId && t.parentId !== taskId)
      .map(t => t.parentId === task.parentId ? { ...t, childIds: t.childIds.filter(id => id !== taskId) } : t);
    const projects = this.state.projects.map(project => ({ ...project, taskIds: project.taskIds.filter(id => id !== taskId) }));
    await this.repository.saveTasks(tasks);
    if (task.projectId) await this.repository.saveProjects(projects);
    this.state.tasks = tasks;
    this.state.projects = projects;
    this.notify();
    this.emit({ type: 'task-deleted', taskId });
  }

  // ─── Project operations ───────────────────────────────────

  getProject(id: string): Project | undefined {
    return this.state.projects.find(p => p.id === id);
  }

  async createProject(data: Partial<Project> & { title: string }): Promise<Project> {
    const now = Date.now();
    const project: Project = {
      id: generateId(),
      title: data.title,
      description: data.description,
      areaId: data.areaId ?? null,
      ownerId: data.ownerId ?? (this.state.workspace?.myMemberId ?? null),
      collaboratorIds: data.collaboratorIds ?? [],
      status: data.status ?? 'in-progress',
      health: data.health ?? 'unknown',
      priority: data.priority ?? 'none',
      startDate: data.startDate,
      targetDate: data.targetDate,
      dueDate: data.dueDate,
      progressMode: data.progressMode ?? 'from-children',
      progress: data.progress ?? 0,
      milestoneIds: [],
      taskIds: [],
      linkedNotes: data.linkedNotes ?? [],
      sourceTemplateId: data.sourceTemplateId ?? null,
      archived: false,
      labels: data.labels ?? [],
      customFields: data.customFields ?? {},
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    const projects = [...this.state.projects, project];
    await this.repository.saveProjects(projects);
    this.state.projects = projects;
    this.notify();
    this.emit({ type: 'project-created', projectId: project.id });

    return project;
  }

  async updateProject(projectId: string, changes: Partial<Project>): Promise<Project | null> {
    const current = this.state.projects.find(p => p.id === projectId);
    if (!current) return null;
    const project = { ...current, ...changes,
      updatedAt: Date.now(),
      version: current.version + 1,
    };
    const projects = this.state.projects.map(item => item.id === projectId ? project : item);
    await this.repository.saveProjects(projects);
    this.state.projects = projects;
    this.notify();
    this.emit({ type: 'project-updated', projectId, changes });

    return project;
  }

  async deleteProject(projectId: string): Promise<void> {
    if (!this.state.projects.some(project => project.id === projectId)) return;
    const projects = this.state.projects.filter(project => project.id !== projectId);
    const tasks = this.state.tasks.map(task => task.projectId === projectId
      ? { ...task, projectId: null, updatedAt: Date.now(), version: task.version + 1 }
      : task);
    await this.repository.saveTasks(tasks);
    await this.repository.saveProjects(projects);
    this.state.tasks = tasks;
    this.state.projects = projects;
    this.notify();
  }

  // ─── Member operations ────────────────────────────────────

  getMember(id: string): Member | undefined {
    return this.state.members.find(m => m.id === id);
  }

  async createMember(data: Partial<Member> & { name: string }): Promise<Member> {
    const now = Date.now();
    const member: Member = {
      id: generateId(),
      name: data.name,
      initials: data.initials ?? data.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2),
      avatarPath: data.avatarPath,
      role: data.role,
      active: data.active ?? true,
      weeklyCapacityHours: data.weeklyCapacityHours,
      color: data.color,
      linkedNotePath: data.linkedNotePath,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.state.members.push(member);

    if (this.state.workspace) {
      this.state.workspace.memberIds.push(member.id);
      await this.repository.saveWorkspace(this.state.workspace);
    }

    await this.persist('members', this.state.members);
    this.notify();

    return member;
  }

  // ─── Wait operations ──────────────────────────────────────

  async createWait(data: Partial<Wait> & { subject: string; object: string }): Promise<Wait> {
    const now = Date.now();
    const wait: Wait = {
      id: generateId(),
      taskId: data.taskId ?? null,
      subject: data.subject,
      object: data.object,
      requestedAt: data.requestedAt,
      expectedResponseAt: data.expectedResponseAt,
      nextFollowUpAt: data.nextFollowUpAt,
      impact: data.impact ?? null,
      blockedTaskIds: data.blockedTaskIds ?? [],
      notes: data.notes,
      status: 'open',
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.state.waits.push(wait);

    // Link to task if specified
    if (wait.taskId) {
      const task = this.state.tasks.find(t => t.id === wait.taskId);
      if (task) {
        task.waitId = wait.id;
        task.isWaiting = true;
        await this.persist('tasks', this.state.tasks);
      }
    }

    await this.persist('waits', this.state.waits);
    this.notify();

    return wait;
  }

  // ─── Persistence helpers ──────────────────────────────────

  private async persist(entityType: string, records: unknown[]): Promise<void> {
    try {
      switch (entityType) {
        case 'tasks': await this.repository.saveTasks(records as Task[]); break;
        case 'projects': await this.repository.saveProjects(records as Project[]); break;
        case 'milestones': await this.repository.saveMilestones(records as Milestone[]); break;
        case 'members': await this.repository.saveMembers(records as Member[]); break;
        case 'workflows': await this.repository.saveWorkflows(records as Workflow[]); break;
        case 'templates': await this.repository.saveTemplates(records as Template[]); break;
        case 'waits': await this.repository.saveWaits(records as Wait[]); break;
        case 'areas': await this.repository.saveAreas(records as Area[]); break;
        case 'custom-fields': await this.repository.saveCustomFields(records as CustomField[]); break;
        case 'saved-views': await this.repository.saveSavedViews(records as SavedView[]); break;
        default: break;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Errore durante il salvataggio';
      console.error('[WorkBoard] Persist error:', err);
      this.emit({ type: 'error', message });
      throw err;
    }
  }

  // ─── Export/Import ────────────────────────────────────────

  async exportData(): Promise<string> {
    const data = await this.repository.exportAll();
    return JSON.stringify(data, null, 2);
  }

  async importData(json: string): Promise<void> {
    const data = JSON.parse(json) as Record<string, unknown>;
    await this.repository.importAll(data);
    await this.initialize(); // Reload everything
  }

  // ─── External change handling ─────────────────────────────

  emitExternalChange(path: string): void {
    console.log('[WorkBoard] External change detected:', path);
    this.emit({ type: 'data-external-change', path });
  }

  // ─── Destroy ──────────────────────────────────────────────

  destroy(): void {
    this.listeners.clear();
    this.eventListeners.clear();
    this.state = this.createEmptyState();
  }
}
