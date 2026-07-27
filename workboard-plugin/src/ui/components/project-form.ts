import { App, Modal, Notice, Setting } from 'obsidian';
import { ProjectService } from '../../application/project-service';
import type { Project } from '../../types';

export class ProjectForm extends Modal {
  private title = '';
  constructor(app: App, private readonly projects: ProjectService, private readonly onCreated: (project: Project) => void | Promise<void>) { super(app); }
  override onOpen(): void {
    this.setTitle('Nuovo progetto');
    new Setting(this.contentEl).setName('Titolo').addText(text => text
      .setPlaceholder('Es. Rilascio sito')
      .onChange(value => { this.title = value; })
      .inputEl.focus());
    new Setting(this.contentEl).addButton(button => button.setButtonText('Crea progetto').setCta().onClick(async () => {
      button.setDisabled(true);
      try {
        const project = await this.projects.create({ title: this.title });
        this.close();
        await this.onCreated(project);
      } catch (error) {
        new Notice(ProjectService.errorMessage(error));
        button.setDisabled(false);
      }
    }));
  }
  override onClose(): void { this.contentEl.empty(); }
}
