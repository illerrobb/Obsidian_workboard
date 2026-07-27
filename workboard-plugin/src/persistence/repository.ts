/**
 * WorkBoard — Data repository
 * 
 * Handles reading/writing structured data to the vault.
 * Each entity type is stored in its own JSON file under a configurable folder.
 * Uses Obsidian Vault API for atomic operations.
 */

import { Vault, TFile, TFolder, normalizePath } from 'obsidian';
import { generateId } from '../domain/ids';
import { createDefaultWorkflow } from './defaults';
import type {
  Workspace, Area, Project, Milestone, Task, Wait,
  Member, Workflow, Template, CustomField, SavedView,
  DataFile,
} from '../types';

// ─── Constants ──────────────────────────────────────────────

const DEFAULT_DATA_FOLDER = '.workboard';
const CURRENT_VERSION = 1;

// ─── Repository class ───────────────────────────────────────

export class WorkBoardRepository {
  private vault: Vault;
  private dataFolder: string;

  constructor(vault: Vault, dataFolder?: string) {
    this.vault = vault;
    this.dataFolder = dataFolder ?? DEFAULT_DATA_FOLDER;
  }

  get folder(): string {
    return this.dataFolder;
  }

  // ─── Folder management ────────────────────────────────────

  async ensureFolder(): Promise<void> {
    const folder = this.vault.getAbstractFileByPath(normalizePath(this.dataFolder));
    if (!folder) {
      await this.vault.createFolder(normalizePath(this.dataFolder));
    }
  }

  async folderExists(): Promise<boolean> {
    const folder = this.vault.getAbstractFileByPath(normalizePath(this.dataFolder));
    return folder !== null;
  }

  // ─── Generic file operations ──────────────────────────────

  private filePath(entityType: string): string {
    return normalizePath(`${this.dataFolder}/${entityType}.json`);
  }

  private async readFile<T>(entityType: string): Promise<DataFile<T>> {
    const path = this.filePath(entityType);
    const file = this.vault.getAbstractFileByPath(path);

    if (!(file instanceof TFile)) {
      return { version: CURRENT_VERSION, records: [] };
    }

    try {
      const content = await this.vault.read(file);
      const parsed = JSON.parse(content) as DataFile<T>;
      return {
        version: parsed.version ?? CURRENT_VERSION,
        records: parsed.records ?? [],
      };
    } catch {
      // File corrupted or unreadable; return empty
      return { version: CURRENT_VERSION, records: [] };
    }
  }

  private async writeFile<T>(entityType: string, data: DataFile<T>): Promise<void> {
    const path = this.filePath(entityType);
    const content = JSON.stringify(data, null, 2);
    const file = this.vault.getAbstractFileByPath(path);

    if (file instanceof TFile) {
      await this.vault.modify(file, content);
    } else {
      await this.vault.create(path, content);
    }
  }

  // ─── Workspace ────────────────────────────────────────────

  async loadWorkspace(): Promise<Workspace | null> {
    const { records } = await this.readFile<Workspace>('workspace');
    return records[0] ?? null;
  }

  async saveWorkspace(workspace: Workspace): Promise<void> {
    await this.writeFile<Workspace>('workspace', {
      version: CURRENT_VERSION,
      records: [workspace],
    });
  }

  // ─── Generic CRUD ─────────────────────────────────────────

  async loadAll<T>(entityType: string): Promise<T[]> {
    const { records } = await this.readFile<T>(entityType);
    return records;
  }

  async saveAll<T>(entityType: string, records: T[]): Promise<void> {
    await this.writeFile<T>(entityType, {
      version: CURRENT_VERSION,
      records,
    });
  }

  // ─── Specific entity accessors (convenience) ──────────────

  async loadTasks(): Promise<Task[]> { return this.loadAll<Task>('tasks'); }
  async saveTasks(tasks: Task[]): Promise<void> { return this.saveAll<Task>('tasks', tasks); }

  async loadProjects(): Promise<Project[]> { return this.loadAll<Project>('projects'); }
  async saveProjects(projects: Project[]): Promise<void> { return this.saveAll<Project>('projects', projects); }

  async loadMilestones(): Promise<Milestone[]> { return this.loadAll<Milestone>('milestones'); }
  async saveMilestones(milestones: Milestone[]): Promise<void> { return this.saveAll<Milestone>('milestones', milestones); }

  async loadMembers(): Promise<Member[]> { return this.loadAll<Member>('members'); }
  async saveMembers(members: Member[]): Promise<void> { return this.saveAll<Member>('members', members); }

  async loadWorkflows(): Promise<Workflow[]> { return this.loadAll<Workflow>('workflows'); }
  async saveWorkflows(workflows: Workflow[]): Promise<void> { return this.saveAll<Workflow>('workflows', workflows); }

  async loadTemplates(): Promise<Template[]> { return this.loadAll<Template>('templates'); }
  async saveTemplates(templates: Template[]): Promise<void> { return this.saveAll<Template>('templates', templates); }

  async loadWaits(): Promise<Wait[]> { return this.loadAll<Wait>('waits'); }
  async saveWaits(waits: Wait[]): Promise<void> { return this.saveAll<Wait>('waits', waits); }

  async loadAreas(): Promise<Area[]> { return this.loadAll<Area>('areas'); }
  async saveAreas(areas: Area[]): Promise<void> { return this.saveAll<Area>('areas', areas); }

  async loadCustomFields(): Promise<CustomField[]> { return this.loadAll<CustomField>('custom-fields'); }
  async saveCustomFields(fields: CustomField[]): Promise<void> { return this.saveAll<CustomField>('custom-fields', fields); }

  async loadSavedViews(): Promise<SavedView[]> { return this.loadAll<SavedView>('saved-views'); }
  async saveSavedViews(views: SavedView[]): Promise<void> { return this.saveAll<SavedView>('saved-views', views); }

  // ─── Initialize default data ──────────────────────────────

  async initializeDefaults(): Promise<{ workflows: Workflow[]; workspace: Workspace }> {
    const workflows = await this.loadWorkflows();
    let defaultWf: Workflow;
    if (workflows.length === 0) {
      defaultWf = createDefaultWorkflow();
      await this.saveWorkflows([defaultWf]);
    } else {
      defaultWf = workflows[0]!;
    }

    const workspace = await this.loadWorkspace();
    let ws: Workspace;
    if (!workspace) {
      // Import default workspace creator
      const { createDefaultWorkspace } = await import('../persistence/defaults');
      ws = createDefaultWorkspace();
      ws.workflowIds = [defaultWf.id];
      await this.saveWorkspace(ws);
    } else {
      ws = workspace;
    }

    return { workflows: [defaultWf], workspace: ws };
  }

  // ─── Export ────────────────────────────────────────────────

  async exportAll(): Promise<Record<string, unknown>> {
    const [workspace, tasks, projects, milestones, members, workflows, templates, waits, areas, customFields, savedViews] =
      await Promise.all([
        this.loadWorkspace(),
        this.loadTasks(),
        this.loadProjects(),
        this.loadMilestones(),
        this.loadMembers(),
        this.loadWorkflows(),
        this.loadTemplates(),
        this.loadWaits(),
        this.loadAreas(),
        this.loadCustomFields(),
        this.loadSavedViews(),
      ]);

    return {
      workspace,
      tasks,
      projects,
      milestones,
      members,
      workflows,
      templates,
      waits,
      areas,
      customFields,
      savedViews,
      exportedAt: new Date().toISOString(),
    };
  }

  async importAll(data: Record<string, unknown>): Promise<void> {
    if (data['tasks']) await this.saveTasks(data['tasks'] as Task[]);
    if (data['projects']) await this.saveProjects(data['projects'] as Project[]);
    if (data['milestones']) await this.saveMilestones(data['milestones'] as Milestone[]);
    if (data['members']) await this.saveMembers(data['members'] as Member[]);
    if (data['workflows']) await this.saveWorkflows(data['workflows'] as Workflow[]);
    if (data['templates']) await this.saveTemplates(data['templates'] as Template[]);
    if (data['waits']) await this.saveWaits(data['waits'] as Wait[]);
    if (data['areas']) await this.saveAreas(data['areas'] as Area[]);
    if (data['customFields']) await this.saveCustomFields(data['customFields'] as CustomField[]);
    if (data['savedViews']) await this.saveSavedViews(data['savedViews'] as SavedView[]);
    if (data['workspace']) await this.saveWorkspace(data['workspace'] as Workspace);
  }
}