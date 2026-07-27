import { Notice } from 'obsidian';
import type { TaskService } from '../../application/task-service';
import { ProjectService } from '../../application/project-service';

export function renderQuickAdd(parent: HTMLElement, tasks: TaskService, projectId: string | null): void {
  const form = parent.createEl('form', { cls: 'workboard-quick-add' });
  const input = form.createEl('input', { cls: 'workboard-quick-add-input', attr: { placeholder: 'Aggiungi un’attività…', 'aria-label': 'Titolo attività' } });
  const button = form.createEl('button', { text: 'Aggiungi', cls: 'mod-cta', attr: { type: 'submit' } });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    input.disabled = button.disabled = true;
    try {
      await tasks.create({ title: input.value, projectId });
      input.value = '';
      input.focus();
    } catch (error) { new Notice(ProjectService.errorMessage(error)); }
    finally { input.disabled = button.disabled = false; }
  });
}
