import type { Project } from '../types';
import type { WorkBoardStore } from '../store';

export class ProjectService {
  constructor(private readonly store: WorkBoardStore) {}

  async create(input: { title: string; description?: string }): Promise<Project> {
    const title = input.title.trim();
    if (!title) throw new Error('Il titolo del progetto è obbligatorio.');
    return this.store.createProject({ ...input, title });
  }

  async update(id: string, changes: Partial<Pick<Project, 'title' | 'description' | 'status' | 'priority' | 'dueDate' | 'archived'>>): Promise<Project> {
    if (changes.title !== undefined && !changes.title.trim()) throw new Error('Il titolo del progetto è obbligatorio.');
    const project = await this.store.updateProject(id, changes);
    if (!project) throw new Error('Progetto non trovato.');
    return project;
  }

  archive(id: string): Promise<Project> { return this.update(id, { status: 'archived', archived: true }); }

  async delete(id: string): Promise<void> { await this.store.deleteProject(id); }

  static errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Salvataggio non riuscito.';
  }
}
