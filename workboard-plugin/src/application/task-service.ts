import type { Priority, Task } from '../types';
import type { WorkBoardStore } from '../store';

export type TaskChanges = Partial<Pick<Task, 'title' | 'status' | 'priority' | 'dueDate' | 'projectId'>>;

export class TaskService {
  constructor(private readonly store: WorkBoardStore) {}
  async create(input: { title: string; projectId?: string | null }): Promise<Task> {
    const title = input.title.trim();
    if (!title) throw new Error('Il titolo dell’attività è obbligatorio.');
    return this.store.createTask({ ...input, title });
  }
  async update(id: string, changes: TaskChanges): Promise<Task> {
    if (changes.title !== undefined && !changes.title.trim()) throw new Error('Il titolo dell’attività è obbligatorio.');
    const task = await this.store.updateTask(id, changes);
    if (!task) throw new Error('Attività non trovata.');
    return task;
  }
  complete(id: string): Promise<Task> { return this.update(id, { status: 'done' }); }
  reopen(id: string): Promise<Task> { return this.update(id, { status: 'in-progress' }); }
  move(id: string, projectId: string | null): Promise<Task> { return this.update(id, { projectId }); }
  async delete(id: string): Promise<void> { await this.store.deleteTask(id); }
  priorities(): Priority[] { return ['none', 'low', 'medium', 'high', 'urgent']; }
}
