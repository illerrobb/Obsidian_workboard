/**
 * WorkBoard Plugin — Main entry point
 * 
 * Gestione visuale di progetti, attività e procedure ricorrenti.
 * Local-first, integrato in Obsidian.
 */
import { Plugin, WorkspaceLeaf, ItemView, TFile, setIcon } from 'obsidian';
import { WorkBoardStore } from './store';
import { WorkBoardRepository } from './persistence/repository';
import { WorkBoardSettingTab, DEFAULT_SETTINGS, type WorkBoardSettings } from './settings';
import type {
  Task, Project, Member, Wait, Workspace, Milestone,
  AppEvent, AppState
} from './types';

// ─── View type constant ─────────────────────────────────────

export const WORKBOARD_VIEW_TYPE = 'workboard-view';

// ─── Main plugin class ──────────────────────────────────────

export default class WorkBoardPlugin extends Plugin {
  settings!: WorkBoardSettings;
  store!: WorkBoardStore;
  repository!: WorkBoardRepository;
  private ribbonIcon!: HTMLElement | null;

  // ─── Lifecycle ────────────────────────────────────────────

  override async onload(): Promise<void> {
    // Load settings
    await this.loadSettings();

    // Initialize repository and store
    this.repository = new WorkBoardRepository(this.app.vault, this.settings.dataFolder);
    this.store = new WorkBoardStore(this.repository);
    await this.store.initialize();

    // Register view
    this.registerView(
      WORKBOARD_VIEW_TYPE,
      (leaf: WorkspaceLeaf) => new WorkBoardView(leaf, this)
    );

    // Register ribbon icon
    if (this.settings.showRibbon) {
      this.addWorkBoardRibbonIcon();
    }

    // Register commands
    this.registerCommands();

    // Register settings tab
    this.addSettingTab(new WorkBoardSettingTab(this.app, this));

    // Listen for external changes to data files
    this.registerVaultEvents();

    console.log('[WorkBoard] Plugin loaded successfully');
  }

  override onunload(): void {
    this.store.destroy();
    this.ribbonIcon = null;
    console.log('[WorkBoard] Plugin unloaded');
  }

  // ─── Settings ──────────────────────────────────────────────

  async loadSettings(): Promise<void> {
    const data = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data ?? {});
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  // ─── Ribbon ────────────────────────────────────────────────

  addWorkBoardRibbonIcon(): void {
    // Remove existing if any
    if (this.ribbonIcon) {
      this.ribbonIcon.remove();
    }

    this.ribbonIcon = super.addRibbonIcon(
      'layers',
      'WorkBoard',
      (evt: MouseEvent) => {
        this.activateView();
      }
    );
  }

  // ─── View activation ──────────────────────────────────────

  async activateView(): Promise<void> {
    const workspace = this.app.workspace;

    // Check if view is already open
    const existing = workspace.getLeavesOfType(WORKBOARD_VIEW_TYPE);
    if (existing.length > 0) {
      workspace.revealLeaf(existing[0]!);
      return;
    }

    // Open in right sidebar, or center if sidebar not available
    const leaf = workspace.getRightLeaf(false);
    if (leaf) {
      await leaf.setViewState({ type: WORKBOARD_VIEW_TYPE, active: true });
      workspace.revealLeaf(leaf);
    }
  }

  // ─── Commands ──────────────────────────────────────────────

  registerCommands(): void {
    // Open Home
    this.addCommand({
      id: 'open-home',
      name: 'Apri WorkBoard Home',
      callback: () => this.activateView(),
    });

    // Quick Add Task
    this.addCommand({
      id: 'quick-add-task',
      name: 'Crea attività (Quick Add)',
      callback: () => this.openQuickAdd(),
    });

    // Create Project
    this.addCommand({
      id: 'quick-add-project',
      name: 'Crea progetto',
      callback: () => this.openQuickAddProject(),
    });

    // My Work view
    this.addCommand({
      id: 'open-my-work',
      name: 'Apri Il mio lavoro',
      callback: () => this.activateView(),
    });

    // Search
    this.addCommand({
      id: 'search-items',
      name: 'Cerca attività o progetto',
      callback: () => this.openSearch(),
    });
  }

  // ─── Vault event listeners ────────────────────────────────

  registerVaultEvents(): void {
    // Detect external changes to data files
    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        if (file instanceof TFile && file.path.startsWith(this.settings.dataFolder)) {
          // Schedule a reload if external change detected
          this.store.emitExternalChange(file.path);
        }
      })
    );
  }

  // ─── Public API ────────────────────────────────────────────

  async reloadData(): Promise<void> {
    await this.store.initialize();
  }

  async exportData(): Promise<void> {
    try {
      const json = await this.store.exportData();
      // Create export file in vault root
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `workboard-export-${timestamp}.json`;
      const file = this.app.vault.getAbstractFileByPath(fileName);
      if (file instanceof TFile) {
        await this.app.vault.modify(file, json);
      } else {
        await this.app.vault.create(fileName, json);
      }
      console.log('[WorkBoard] Data exported to:', fileName);
    } catch (err) {
      console.error('[WorkBoard] Export failed:', err);
    }
  }

  async importData(): Promise<void> {
    // This is handled by the settings tab for now
    console.log('[WorkBoard] Import triggered');
  }

  // ─── Quick Add ─────────────────────────────────────────────

  openQuickAdd(): void {
    this.activateView();
    // The view will handle showing the quick add modal
  }

  openQuickAddProject(): void {
    this.activateView();
  }

  openSearch(): void {
    this.activateView();
  }
}

// ─── Main plugin View ───────────────────────────────────────

class WorkBoardView extends ItemView {
  plugin: WorkBoardPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: WorkBoardPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return WORKBOARD_VIEW_TYPE;
  }

  getDisplayText(): string {
    return 'WorkBoard';
  }

  getIcon(): string {
    return 'layers';
  }

  override async onOpen(): Promise<void> {
    const container = this.containerEl;
    if (!container) return;

    container.empty();
    container.addClass('workboard-view');

    // Subscribe to store changes
    const unsubscribe = this.plugin.store.subscribe((state) => {
      this.render(container, state);
    });

    // Cleanup subscription on close
    this.register(() => unsubscribe());

    // Initial render
    this.render(container, this.plugin.store.currentState);
  }

  override async onClose(): Promise<void> {
    this.contentEl.empty();
  }

  // ─── Render ────────────────────────────────────────────────

  private render(container: HTMLElement, state: Readonly<AppState>): void {
    container.empty();

    if (state.loading) {
      this.renderLoading(container);
      return;
    }

    if (state.error) {
      this.renderError(container, state.error);
      return;
    }

    if (!state.initialized || !state.workspace) {
      this.renderNotInitialized(container);
      return;
    }

    this.renderHome(container, state);
  }

  private renderLoading(container: HTMLElement): void {
    container.createDiv({ cls: 'workboard-loading' }, el => {
      el.createDiv({ cls: 'workboard-loading-mark' });
      el.createSpan({ text: 'Sto preparando il tuo spazio di lavoro', cls: 'workboard-loading-text' });
    });
  }

  private renderError(container: HTMLElement, error: string): void {
    container.createDiv({ cls: 'workboard-error' }, el => {
      el.createEl('h3', { text: 'Errore' });
      el.createEl('p', { text: error });
      el.createEl('button', { text: 'Riprova' }, btn => {
        btn.addEventListener('click', () => this.plugin.reloadData());
      });
    });
  }

  private renderNotInitialized(container: HTMLElement): void {
    container.createDiv({ cls: 'workboard-empty-state' }, el => {
      el.createEl('h2', { text: 'WorkBoard' });
      el.createEl('p', { text: 'WorkBoard non è ancora inizializzato. Apri le impostazioni per configurare l\'identità e iniziare.' });
      el.createEl('button', { text: 'Apri impostazioni', cls: 'mod-cta' }, btn => {
        btn.addEventListener('click', () => {
          // @ts-ignore - openSettingTab is private but works
          this.plugin.app.setting.open();
          // @ts-ignore
          this.plugin.app.setting.openTabById('workboard');
        });
      });
    });
  }

  private renderHome(container: HTMLElement, state: Readonly<AppState>): void {
    const { workspace, tasks, projects, members, waits } = state;

    if (!workspace) return;

    // ─── Header ──────────────────────────────────────────────

    const header = container.createDiv({ cls: 'workboard-header' });
    const heading = header.createDiv({ cls: 'workboard-heading' });
    heading.createSpan({ text: 'PANORAMICA', cls: 'workboard-eyebrow' });
    heading.createEl('h2', { text: workspace.name || 'WorkBoard', cls: 'workboard-title' });
    heading.createEl('p', { text: this.getGreeting(), cls: 'workboard-subtitle' });

    // Quick Add button
    const toolbar = header.createDiv({ cls: 'workboard-toolbar' });
    toolbar.createEl('button', { cls: 'workboard-primary-button', attr: { 'aria-label': 'Crea una nuova attività' } }, btn => {
      this.addIcon(btn, 'plus');
      btn.createSpan({ text: 'Nuova attività' });
      btn.addEventListener('click', () => this.showQuickAdd(container));
    });

    // ─── Summary cards ───────────────────────────────────────

    const summary = container.createDiv({ cls: 'workboard-summary' });

    const activeTasks = tasks.filter(t => !t.archived && t.progress < 100);
    const overdueTasks = activeTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date());
    const blockedTasks = activeTasks.filter(t => t.blocked || t.isWaiting);
    const activeProjects = projects.filter(p => !p.archived);

    this.createStatCard(summary, 'Attività aperte', activeTasks.length.toString(), 'circle-dot');
    this.createStatCard(summary, 'Scadute', overdueTasks.length.toString(), 'clock-alert', overdueTasks.length > 0 ? 'workboard-stat-warning' : '');
    this.createStatCard(summary, 'In attesa', blockedTasks.length.toString(), 'pause-circle', blockedTasks.length > 0 ? 'workboard-stat-warning' : '');
    this.createStatCard(summary, 'Progetti attivi', activeProjects.length.toString(), 'folder-kanban');

    // ─── Quick lists ─────────────────────────────────────────

    if (overdueTasks.length > 0) {
      const section = container.createDiv({ cls: 'workboard-section' });
      this.createSectionTitle(section, 'Attività scadute', 'clock-alert', overdueTasks.length);
      const list = section.createDiv({ cls: 'workboard-task-list' });
      for (const task of overdueTasks.slice(0, 10)) {
        this.createTaskItem(list, task, members);
      }
    }

    if (blockedTasks.length > 0) {
      const section = container.createDiv({ cls: 'workboard-section' });
      this.createSectionTitle(section, 'Bloccate / In attesa', 'pause-circle', blockedTasks.length);
      const list = section.createDiv({ cls: 'workboard-task-list' });
      for (const task of blockedTasks.slice(0, 10)) {
        this.createTaskItem(list, task, members);
      }
    }

    // Recent tasks
    const recentTasks = activeTasks
      .filter(t => !t.blocked && !t.isWaiting && (!t.dueDate || new Date(t.dueDate) >= new Date()))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 10);

    if (recentTasks.length > 0) {
      const section = container.createDiv({ cls: 'workboard-section' });
      this.createSectionTitle(section, 'Attività recenti', 'list-checks', recentTasks.length);
      const list = section.createDiv({ cls: 'workboard-task-list' });
      for (const task of recentTasks) {
        this.createTaskItem(list, task, members);
      }
    }

    // Empty state
    if (activeTasks.length === 0 && activeProjects.length === 0) {
      container.createDiv({ cls: 'workboard-empty-state' }, el => {
        this.addIcon(el, 'sparkles');
        el.createEl('h3', { text: 'Tutto libero, per ora' });
        el.createEl('p', { text: 'Nessuna attività al momento.' });
        el.createEl('p', { text: 'Premi "Nuova attività" per iniziare, oppure usa la scorciatoia Ctrl+Shift+W.' });
      });
    }
  }

  private createStatCard(parent: HTMLElement, label: string, value: string, icon: string, extraClass = ''): void {
    const card = parent.createDiv({ cls: `workboard-stat ${extraClass}` });
    const iconEl = card.createSpan({ cls: 'workboard-stat-icon' });
    this.addIcon(iconEl, icon);
    card.createSpan({ text: value, cls: 'workboard-stat-value' });
    card.createSpan({ text: label, cls: 'workboard-stat-label' });
  }

  private createSectionTitle(parent: HTMLElement, title: string, icon: string, count: number): void {
    const heading = parent.createEl('h3', { cls: 'workboard-section-title' });
    this.addIcon(heading, icon);
    heading.createSpan({ text: title });
    heading.createSpan({ text: String(count), cls: 'workboard-section-count' });
  }

  private createTaskItem(parent: HTMLElement, task: Task, members: Member[]): void {
    const item = parent.createDiv({ cls: 'workboard-task-item' });

    // Status indicator
    const statusEl = item.createSpan({ cls: `workboard-task-status status-${task.status}`, attr: { title: task.status } });
    this.addIcon(statusEl, this.getStatusIcon(task.status));

    // Title
    const titleEl = item.createSpan({ text: task.title, cls: 'workboard-task-title' });

    // Assignee
    if (task.assigneeIds.length > 0) {
      const assignee = members.find(m => task.assigneeIds.includes(m.id));
      if (assignee) {
        item.createSpan({ text: assignee.initials, cls: 'workboard-task-assignee' });
      }
    }

    // Priority
    if (task.priority !== 'none') {
      const cls = `workboard-task-priority priority-${task.priority}`;
      item.createSpan({ text: this.getPriorityLabel(task.priority), cls });
    }

    // Due date
    if (task.dueDate) {
      const formatted = new Date(task.dueDate).toLocaleDateString('it-IT', { month: 'short', day: 'numeric' });
      const isOverdue = new Date(task.dueDate) < new Date();
      item.createSpan({
        text: formatted,
        cls: `workboard-task-date ${isOverdue ? 'date-overdue' : ''}`,
      });
    }
  }

  private getStatusIcon(status: string): string {
    switch (status) {
      case 'inbox': return 'inbox';
      case 'to-plan': return 'calendar-clock';
      case 'ready': return 'circle';
      case 'in-progress': return 'circle-play';
      case 'waiting': return 'clock-3';
      case 'blocked': return 'circle-slash-2';
      case 'review': return 'eye';
      case 'done': return 'circle-check';
      case 'cancelled': return 'circle-x';
      case 'archived': return 'archive';
      default: return 'circle';
    }
  }

  private getPriorityLabel(priority: string): string {
    switch (priority) {
      case 'urgent': return 'Urgente';
      case 'high': return 'Alta';
      case 'medium': return 'Media';
      case 'low': return 'Bassa';
      default: return '';
    }
  }

  private showQuickAdd(container: HTMLElement): void {
    // Create a quick add input at the top
    const existing = container.querySelector('.workboard-quick-add');
    if (existing) {
      (existing as HTMLElement).querySelector('input')?.focus();
      return;
    }

    const qa = container.createDiv({ cls: 'workboard-quick-add' });
    const input = qa.createEl('input', {
      type: 'text',
      placeholder: 'Nuova attività... (usa @nome #tag !priorità domani)',
      cls: 'workboard-quick-add-input',
    });

    input.addEventListener('keydown', async (e: KeyboardEvent) => {
      if (e.key === 'Enter' && input.value.trim()) {
        await this.handleQuickAdd(input.value.trim());
        input.value = '';
        qa.remove();
      }
      if (e.key === 'Escape') {
        qa.remove();
      }
    });

    // Focus after render
    requestAnimationFrame(() => input.focus());
  }

  private async handleQuickAdd(text: string): Promise<void> {
    // Simple parsing: accept plain text, create task with default status
    try {
      // TODO: Implement full quick-add parsing (date, assignee, priority, project)
      const task = await this.plugin.store.createTask({ title: text });
      console.log('[WorkBoard] Task created:', task.id);
    } catch (err) {
      console.error('[WorkBoard] Quick add failed:', err);
    }
  }

  private addIcon(parent: HTMLElement, icon: string): void {
    setIcon(parent, icon);
  }

  private getGreeting(): string {
    const hour = new Date().getHours();
    const moment = hour < 12 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const name = this.plugin.settings.myName.trim().split(/\s+/)[0];
    return `${moment}${name ? `, ${name}` : ''}. Ecco cosa richiede attenzione.`;
  }
}
