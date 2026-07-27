import { ItemView, Notice, WorkspaceLeaf, setIcon } from 'obsidian';
import { ProjectService } from '../../application/project-service';
import type { TaskService } from '../../application/task-service';
import type { WorkBoardStore } from '../../store';
import type { AppState, Project, Task } from '../../types';
import { ProjectForm } from '../components/project-form';
import { renderQuickAdd } from '../components/quick-add';
import { renderTaskEditor } from '../components/task-editor';
import type { WorkBoardRoute, WorkBoardRouter } from '../router';

export const WORKBOARD_VIEW_TYPE = 'workboard-view';
export interface WorkBoardViewDependencies { store: WorkBoardStore; projects: ProjectService; tasks: TaskService; router: WorkBoardRouter; openSettings(): void; }

export class WorkBoardView extends ItemView {
  private state!: Readonly<AppState>;
  constructor(leaf: WorkspaceLeaf, private readonly deps: WorkBoardViewDependencies) { super(leaf); }
  getViewType(): string { return WORKBOARD_VIEW_TYPE; }
  getDisplayText(): string { return 'WorkBoard'; }
  getIcon(): string { return 'layers'; }
  override async onOpen(): Promise<void> {
    this.state = this.deps.store.currentState;
    const unsubscribeStore = this.deps.store.subscribe(state => { this.state = state; this.render(); });
    const unsubscribeRouter = this.deps.router.subscribe(() => this.render());
    this.register(() => { unsubscribeStore(); unsubscribeRouter(); });
    this.render();
  }
  override async onClose(): Promise<void> { this.contentEl.empty(); }
  focusSearch(): void { requestAnimationFrame(() => this.contentEl.querySelector<HTMLInputElement>('.workboard-search')?.focus()); }

  private render(): void {
    const root = this.contentEl; root.empty(); root.addClass('workboard-view');
    if (this.state.loading) { root.createDiv({ text: 'Caricamento…', cls: 'workboard-loading' }); return; }
    if (this.state.error) { root.createDiv({ text: this.state.error, cls: 'workboard-error' }); return; }
    if (!this.state.workspace) {
      const empty = root.createDiv({ cls: 'workboard-empty-state' }); empty.createEl('h2', { text: 'WorkBoard' });
      empty.createEl('button', { text: 'Apri impostazioni' }).onclick = () => this.deps.openSettings(); return;
    }
    this.renderNavigation(root);
    const route = this.deps.router.current;
    if (route.name === 'project') this.renderProject(root, route.projectId);
    else if (route.name === 'projects') this.renderProjects(root);
    else if (route.name === 'search') this.renderSearch(root, route);
    else this.renderTaskRoute(root, route.name);
  }

  private renderNavigation(root: HTMLElement): void {
    const nav = root.createEl('nav', { cls: 'workboard-nav' });
    ([['inbox', 'Inbox'], ['today', 'Oggi'], ['projects', 'Progetti'], ['search', 'Cerca']] as const).forEach(([name, label]) => {
      const button = nav.createEl('button', { text: label, cls: this.deps.router.current.name === name ? 'is-active' : '' });
      button.onclick = () => this.deps.router.navigate(name === 'search' ? { name, query: '' } : { name });
    });
  }

  private renderProjects(root: HTMLElement): void {
    const header = root.createDiv({ cls: 'workboard-page-header' }); header.createEl('h2', { text: 'Progetti' });
    header.createEl('button', { text: 'Nuovo progetto', cls: 'mod-cta' }).onclick = () => new ProjectForm(this.app, this.deps.projects, project => this.deps.router.navigate({ name: 'project', projectId: project.id })).open();
    const projects = this.state.projects.filter(project => !project.archived);
    const list = root.createDiv({ cls: 'workboard-project-grid' });
    projects.forEach(project => { const card = list.createEl('button', { cls: 'workboard-project-card' }); card.createEl('strong', { text: project.title }); card.createSpan({ text: `${this.deps.store.getTasksByProject(project.id).length} attività` }); card.onclick = () => this.deps.router.navigate({ name: 'project', projectId: project.id }); });
    if (!projects.length) list.createEl('p', { text: 'Nessun progetto attivo.', cls: 'workboard-muted' });
  }

  private renderProject(root: HTMLElement, id: string): void {
    const project = this.state.projects.find(item => item.id === id);
    if (!project || project.archived) { root.createEl('p', { text: 'Progetto non disponibile.' }); return; }
    const header = root.createDiv({ cls: 'workboard-page-header' }); header.createEl('h2', { text: project.title });
    const archive = header.createEl('button', { text: 'Archivia' }); archive.onclick = async () => { archive.disabled = true; try { await this.deps.projects.archive(id); this.deps.router.navigate({ name: 'projects' }); } catch (error) { new Notice(ProjectService.errorMessage(error)); archive.disabled = false; } };
    renderQuickAdd(root, this.deps.tasks, id);
    const list = root.createDiv({ cls: 'workboard-editor-list' }); this.projectTasks(project).forEach(task => renderTaskEditor(list, task, this.deps.tasks));
  }

  private renderTaskRoute(root: HTMLElement, name: 'inbox' | 'today'): void {
    root.createEl('h2', { text: name === 'today' ? 'Il mio lavoro · Oggi' : 'Inbox' });
    renderQuickAdd(root, this.deps.tasks, null);
    const today = new Date().toISOString().slice(0, 10);
    const tasks = this.state.tasks.filter(task => !task.archived && (name === 'inbox' ? !task.projectId : task.dueDate?.slice(0, 10) === today));
    const list = root.createDiv({ cls: 'workboard-editor-list' }); tasks.forEach(task => renderTaskEditor(list, task, this.deps.tasks));
  }

  private renderSearch(root: HTMLElement, route: Extract<WorkBoardRoute, { name: 'search' }>): void {
    root.createEl('h2', { text: 'Cerca' }); const input = root.createEl('input', { value: route.query, cls: 'workboard-search', attr: { placeholder: 'Attività o progetto…' } });
    const results = root.createDiv({ cls: 'workboard-search-results' });
    const draw = (query: string): void => { results.empty(); const needle = query.trim().toLocaleLowerCase(); if (!needle) return;
      this.state.projects.filter(p => !p.archived && p.title.toLocaleLowerCase().includes(needle)).forEach(p => { const b = results.createEl('button', { text: `Progetto · ${p.title}` }); b.onclick = () => this.deps.router.navigate({ name: 'project', projectId: p.id }); });
      this.state.tasks.filter(t => !t.archived && t.title.toLocaleLowerCase().includes(needle)).forEach(t => results.createDiv({ text: `Attività · ${t.title}` })); };
    draw(route.query); input.oninput = () => draw(input.value);
  }
  private projectTasks(project: Project): Task[] { return this.state.tasks.filter(task => task.projectId === project.id && !task.archived); }
}
