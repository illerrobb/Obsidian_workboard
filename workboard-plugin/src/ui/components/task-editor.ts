import { Notice, setIcon } from 'obsidian';
import type { TaskService } from '../../application/task-service';
import { ProjectService } from '../../application/project-service';
import type { Priority, Task } from '../../types';

const STATUSES = ['inbox', 'to-plan', 'ready', 'in-progress', 'waiting', 'blocked', 'review', 'done'];
const PRIORITIES: Priority[] = ['none', 'low', 'medium', 'high', 'urgent'];

export function renderTaskEditor(parent: HTMLElement, task: Task, tasks: TaskService): void {
  const row = parent.createDiv({ cls: 'workboard-task-editor' });
  const complete = row.createEl('button', { cls: 'workboard-icon-button', attr: { 'aria-label': task.status === 'done' ? 'Riapri attività' : 'Completa attività' } });
  setIcon(complete, task.status === 'done' ? 'rotate-ccw' : 'circle-check');
  const title = row.createEl('input', { value: task.title, attr: { 'aria-label': 'Titolo attività' } });
  const status = row.createEl('select', { attr: { 'aria-label': 'Stato attività' } });
  STATUSES.forEach(value => status.createEl('option', { text: value, value })); status.value = task.status;
  const priority = row.createEl('select', { attr: { 'aria-label': 'Priorità attività' } });
  PRIORITIES.forEach(value => priority.createEl('option', { text: value, value })); priority.value = task.priority;
  const dueDate = row.createEl('input', { type: 'date', value: task.dueDate?.slice(0, 10) ?? '', attr: { 'aria-label': 'Scadenza attività' } });
  const remove = row.createEl('button', { cls: 'workboard-icon-button mod-warning', attr: { 'aria-label': 'Elimina attività' } }); setIcon(remove, 'trash-2');
  const controls = [complete, title, status, priority, dueDate, remove];
  const save = async (operation: () => Promise<unknown>): Promise<void> => {
    controls.forEach(control => { control.disabled = true; });
    row.removeClass('has-error');
    try { await operation(); }
    catch (error) { row.addClass('has-error'); new Notice(ProjectService.errorMessage(error)); }
    finally { controls.forEach(control => { control.disabled = false; }); }
  };
  title.addEventListener('change', () => void save(() => tasks.update(task.id, { title: title.value })));
  status.addEventListener('change', () => void save(() => tasks.update(task.id, { status: status.value })));
  priority.addEventListener('change', () => void save(() => tasks.update(task.id, { priority: priority.value as Priority })));
  dueDate.addEventListener('change', () => void save(() => tasks.update(task.id, { dueDate: dueDate.value || undefined })));
  complete.addEventListener('click', () => void save(() => task.status === 'done' ? tasks.reopen(task.id) : tasks.complete(task.id)));
  remove.addEventListener('click', () => void save(() => tasks.delete(task.id)));
}
