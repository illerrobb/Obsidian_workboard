import { Notice, Plugin, TFile, WorkspaceLeaf } from 'obsidian';
import { ProjectService } from './application/project-service';
import { TaskService } from './application/task-service';
import { WorkBoardRepository } from './persistence/repository';
import { ProjectDiscovery } from './integrations/projects/project-discovery';
import { ProjectWriter } from './integrations/projects/project-writer';
import { DEFAULT_SETTINGS, WorkBoardSettingTab, type WorkBoardSettings } from './settings';
import { WorkBoardStore } from './store';
import { ProjectForm } from './ui/components/project-form';
import { WorkBoardRouter, type WorkBoardRoute } from './ui/router';
import { WORKBOARD_VIEW_TYPE, WorkBoardView } from './ui/views/workboard-view';

export default class WorkBoardPlugin extends Plugin {
  settings!: WorkBoardSettings;
  store!: WorkBoardStore;
  projectService!: ProjectService;
  taskService!: TaskService;
  router!: WorkBoardRouter;
  private ribbonIcon: HTMLElement | null = null;

  override async onload(): Promise<void> {
    await this.loadSettings();
    const repository = new WorkBoardRepository(this.app.vault, this.settings.dataFolder);
    const discovery = new ProjectDiscovery(this.app.vault, this.app.metadataCache);
    const writer = new ProjectWriter(this.app.vault, this.app.fileManager, this.settings);
    this.store = new WorkBoardStore(repository, discovery, writer);
    this.projectService = new ProjectService(this.store);
    this.taskService = new TaskService(this.store);
    this.router = new WorkBoardRouter();
    await this.store.initialize();

    this.registerView(WORKBOARD_VIEW_TYPE, (leaf: WorkspaceLeaf) => new WorkBoardView(leaf, {
      store: this.store,
      projects: this.projectService,
      tasks: this.taskService,
      router: this.router,
      openSettings: () => this.openSettings(),
    }));

    if (this.settings.showRibbon) this.addWorkBoardRibbonIcon();
    this.registerCommands();
    this.addSettingTab(new WorkBoardSettingTab(this.app, this));
    this.registerEvent(this.app.vault.on('modify', file => {
      if (file instanceof TFile && (file.extension === 'md' || file.path.startsWith(this.settings.dataFolder))) {
        this.store.emitExternalChange(file.path);
      }
    }));
  }

  override onunload(): void {
    this.store.destroy();
    this.router.destroy();
    this.ribbonIcon = null;
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() ?? {});
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  addWorkBoardRibbonIcon(): void {
    this.ribbonIcon?.remove();
    this.ribbonIcon = this.addRibbonIcon('layers', 'WorkBoard', () => void this.openRoute({ name: 'projects' }));
  }

  async activateView(): Promise<WorkBoardView | null> {
    let leaf = this.app.workspace.getLeavesOfType(WORKBOARD_VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false) ?? undefined;
      if (!leaf) return null;
      await leaf.setViewState({ type: WORKBOARD_VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
    return leaf.view instanceof WorkBoardView ? leaf.view : null;
  }

  private registerCommands(): void {
    this.addCommand({ id: 'open-home', name: 'Apri WorkBoard', callback: () => void this.openRoute({ name: 'projects' }) });
    this.addCommand({ id: 'quick-add-task', name: 'Crea attività (Quick Add)', callback: () => void this.openRoute({ name: 'inbox' }) });
    this.addCommand({ id: 'quick-add-project', name: 'Crea progetto', callback: () => this.createProject() });
    this.addCommand({ id: 'open-my-work', name: 'Apri Il mio lavoro', callback: () => void this.openRoute({ name: 'today' }) });
    this.addCommand({ id: 'search-items', name: 'Cerca attività o progetto', callback: () => void this.openRoute({ name: 'search', query: '' }, true) });
  }

  private async openRoute(route: WorkBoardRoute, focusSearch = false): Promise<void> {
    const view = await this.activateView();
    this.router.navigate(route);
    if (focusSearch) view?.focusSearch();
  }

  private createProject(): void {
    new ProjectForm(this.app, this.projectService, async project => {
      await this.openRoute({ name: 'project', projectId: project.id });
    }).open();
  }

  private openSettings(): void {
    // Obsidian does not currently expose these methods on App's public type.
    const setting = (this.app as unknown as { setting: { open(): void; openTabById(id: string): void } }).setting;
    setting.open();
    setting.openTabById('workboard');
  }

  async reloadData(): Promise<void> { await this.store.initialize(); }
  async exportData(): Promise<void> {
    try {
      const name = `workboard-export-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      await this.app.vault.create(name, await this.store.exportData());
      new Notice(`Esportazione creata: ${name}`);
    } catch (error) { new Notice(ProjectService.errorMessage(error)); }
  }
  async importData(): Promise<void> { new Notice('Usa le impostazioni per importare i dati.'); }
}
