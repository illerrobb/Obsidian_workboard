import { FileManager, normalizePath, TFile, TFolder, Vault } from 'obsidian';
import type { Project } from '../../types';

export type ArchiveStrategy = 'status-only' | 'archive-folder' | 'none';
export interface ProjectStructureSettings {
  projectsRoot: string;
  mainNoteName: string;
  createTasksNote: boolean;
  createNotesFolder: boolean;
  createAttachmentsFolder: boolean;
  archiveStrategy: ArchiveStrategy;
  projectTemplate: string;
}

/** Writes project notes exclusively through Obsidian's vault and frontmatter APIs. */
export class ProjectWriter {
  constructor(private readonly vault: Vault, private readonly files: FileManager, private readonly settings: ProjectStructureSettings) {}

  async create(project: Project): Promise<TFile> {
    const folder = normalizePath(`${this.settings.projectsRoot}/${this.safeName(project.title)}`);
    await this.ensureFolder(folder);
    if (this.settings.createNotesFolder) await this.ensureFolder(`${folder}/Notes`);
    if (this.settings.createAttachmentsFolder) await this.ensureFolder(`${folder}/Attachments`);
    if (this.settings.createTasksNote) await this.createIfMissing(`${folder}/Tasks.md`, '# Tasks\n\n');
    const noteName = this.render(this.settings.mainNoteName || '{{title}}', project).replace(/\.md$/i, '');
    const path = normalizePath(`${folder}/${this.safeName(noteName)}.md`);
    const body = this.render(this.settings.projectTemplate, project);
    return this.vault.create(path, `${this.frontmatter(project)}${body}`);
  }

  async update(project: Project, previous?: Project): Promise<TFile> {
    let file = this.projectFile(previous ?? project);
    if (!file) throw new Error('Nota progetto non trovata.');
    await this.files.processFrontMatter(file, fm => this.assignFrontmatter(fm, project));
    if (previous && previous.title !== project.title && file.basename === previous.title) {
      const target = normalizePath(`${file.parent?.path ?? ''}/${this.safeName(project.title)}.md`);
      await this.files.renameFile(file, target);
      file = this.vault.getAbstractFileByPath(target) as TFile;
    }
    return file;
  }

  async archive(project: Project): Promise<TFile> {
    const file = await this.update({ ...project, status: 'archived', archived: true });
    if (this.settings.archiveStrategy === 'archive-folder') {
      const archive = normalizePath(`${this.settings.projectsRoot}/Archive`);
      await this.ensureFolder(archive);
      const container = file.parent;
      if (container instanceof TFolder && container.path !== archive) {
        await this.files.renameFile(container, normalizePath(`${archive}/${container.name}`));
      }
    }
    return file;
  }

  async promote(file: TFile, project: Project): Promise<void> {
    await this.files.processFrontMatter(file, fm => this.assignFrontmatter(fm, project));
  }

  async delete(project: Project): Promise<void> {
    const file = this.projectFile(project);
    if (file) await this.vault.trash(file, true);
  }

  private projectFile(project: Project): TFile | null {
    const path = project.linkedNotes[0]?.path;
    const candidate = path ? this.vault.getAbstractFileByPath(path) : null;
    return candidate instanceof TFile ? candidate : null;
  }
  private assignFrontmatter(fm: Record<string, unknown>, project: Project): void {
    fm['workboard'] = 'project'; fm['id'] = project.id; fm['status'] = project.status;
    fm['area'] = project.areaId ?? undefined; fm['priority'] = project.priority;
    fm['start'] = project.startDate; fm['due'] = project.dueDate; fm['owner'] = project.ownerId ?? undefined;
    fm['tags'] = project.labels;
  }
  private frontmatter(project: Project): string {
    const values: Record<string, unknown> = {}; this.assignFrontmatter(values, project);
    const lines = Object.entries(values).filter(([, value]) => value !== undefined && (!Array.isArray(value) || value.length));
    return `---\n${lines.map(([key, value]) => Array.isArray(value) ? `${key}:\n${value.map(v => `  - ${v}`).join('\n')}` : `${key}: ${value}`).join('\n')}\n---\n\n`;
  }
  private render(template: string, project: Project): string { return template.replace(/{{\s*(title|id)\s*}}/g, (_, key: 'title' | 'id') => project[key]); }
  private safeName(name: string): string { return name.replace(/[\\/:*?"<>|]/g, '-').trim() || 'Progetto'; }
  private async createIfMissing(path: string, content: string): Promise<void> { if (!this.vault.getAbstractFileByPath(normalizePath(path))) await this.vault.create(normalizePath(path), content); }
  private async ensureFolder(path: string): Promise<void> {
    const normalized = normalizePath(path); let current = '';
    for (const part of normalized.split('/')) { current = current ? `${current}/${part}` : part; if (!this.vault.getAbstractFileByPath(current)) await this.vault.createFolder(current); }
  }
}
