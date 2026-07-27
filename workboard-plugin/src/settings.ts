/**
 * WorkBoard — Settings tab
 * 
 * Obsidian plugin settings tab for WorkBoard configuration.
 */

import { App, PluginSettingTab, Setting } from 'obsidian';
import type WorkBoardPlugin from './main';
import type { ArchiveStrategy } from './integrations/projects/project-writer';

export interface WorkBoardSettings {
  dataFolder: string;
  myName: string;
  language: 'it' | 'en';
  weekStartsOn: number;
  density: 'compact' | 'normal' | 'comfortable';
  showRibbon: boolean;
  quickAddShortcut: string;
  projectsRoot: string;
  mainNoteName: string;
  createTasksNote: boolean;
  createNotesFolder: boolean;
  createAttachmentsFolder: boolean;
  archiveStrategy: ArchiveStrategy;
  projectTemplate: string;
}

export const DEFAULT_SETTINGS: WorkBoardSettings = {
  dataFolder: '.workboard',
  myName: '',
  language: 'it',
  weekStartsOn: 1,
  density: 'normal',
  showRibbon: true,
  quickAddShortcut: 'Ctrl+Shift+W',
  projectsRoot: 'Projects',
  mainNoteName: '{{title}}',
  createTasksNote: true,
  createNotesFolder: true,
  createAttachmentsFolder: true,
  archiveStrategy: 'archive-folder',
  projectTemplate: '# {{title}}\n\n',
};

export class WorkBoardSettingTab extends PluginSettingTab {
  plugin: WorkBoardPlugin;

  constructor(app: App, plugin: WorkBoardPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'WorkBoard — Impostazioni' });

    // ─── Identity ───────────────────────────────────────────

    containerEl.createEl('h3', { text: 'Identità' });

    new Setting(containerEl)
      .setName('Il tuo nome')
      .setDesc('Usato per identificare le tue attività nella vista "Il mio lavoro".')
      .addText(text => text
        .setPlaceholder('Nome Cognome')
        .setValue(this.plugin.settings.myName)
        .onChange(async (value) => {
          this.plugin.settings.myName = value;
          await this.plugin.saveSettings();
        }));

    // ─── General ────────────────────────────────────────────

    containerEl.createEl('h3', { text: 'Generale' });

    new Setting(containerEl)
      .setName('Lingua')
      .setDesc('Lingua dell\'interfaccia.')
      .addDropdown(dropdown => dropdown
        .addOption('it', 'Italiano')
        .addOption('en', 'English')
        .setValue(this.plugin.settings.language)
        .onChange(async (value) => {
          this.plugin.settings.language = value as 'it' | 'en';
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Densità')
      .setDesc('Quantità di informazioni mostrate nelle viste.')
      .addDropdown(dropdown => dropdown
        .addOption('compact', 'Compatta')
        .addOption('normal', 'Normale')
        .addOption('comfortable', 'Confortevole')
        .setValue(this.plugin.settings.density)
        .onChange(async (value) => {
          this.plugin.settings.density = value as 'compact' | 'normal' | 'comfortable';
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Inizio settimana')
      .setDesc('Primo giorno della settimana.')
      .addDropdown(dropdown => dropdown
        .addOption('0', 'Domenica')
        .addOption('1', 'Lunedì')
        .setValue(String(this.plugin.settings.weekStartsOn))
        .onChange(async (value) => {
          this.plugin.settings.weekStartsOn = Number(value);
          await this.plugin.saveSettings();
        }));

    // ─── Data ───────────────────────────────────────────────

    containerEl.createEl('h3', { text: 'Dati' });

    new Setting(containerEl).setName('Cartella radice progetti').setDesc('Usata per i nuovi progetti; la discovery continua a coprire tutto il vault.').addText(text => text.setValue(this.plugin.settings.projectsRoot).onChange(async value => { this.plugin.settings.projectsRoot = value || 'Projects'; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName('Nome nota principale').setDesc('Supporta {{title}} e {{id}}.').addText(text => text.setValue(this.plugin.settings.mainNoteName).onChange(async value => { this.plugin.settings.mainNoteName = value || '{{title}}'; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName('Crea Tasks.md').addToggle(toggle => toggle.setValue(this.plugin.settings.createTasksNote).onChange(async value => { this.plugin.settings.createTasksNote = value; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName('Crea Notes/').addToggle(toggle => toggle.setValue(this.plugin.settings.createNotesFolder).onChange(async value => { this.plugin.settings.createNotesFolder = value; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName('Crea Attachments/').addToggle(toggle => toggle.setValue(this.plugin.settings.createAttachmentsFolder).onChange(async value => { this.plugin.settings.createAttachmentsFolder = value; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName('Archiviazione').addDropdown(dropdown => dropdown.addOption('archive-folder', 'Sposta in Projects/Archive').addOption('status-only', 'Solo stato').addOption('none', 'Nessuno spostamento').setValue(this.plugin.settings.archiveStrategy).onChange(async value => { this.plugin.settings.archiveStrategy = value as ArchiveStrategy; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName('Template progetto').setDesc('Markdown inserito dopo il frontmatter; supporta {{title}} e {{id}}.').addTextArea(text => text.setValue(this.plugin.settings.projectTemplate).onChange(async value => { this.plugin.settings.projectTemplate = value; await this.plugin.saveSettings(); }));

    new Setting(containerEl)
      .setName('Cartella dati')
      .setDesc('Cartella nel vault dove salvare i dati di WorkBoard.')
      .addText(text => text
        .setPlaceholder('.workboard')
        .setValue(this.plugin.settings.dataFolder)
        .onChange(async (value) => {
          this.plugin.settings.dataFolder = value || '.workboard';
          await this.plugin.saveSettings();
        }));

    // ─── Interface ──────────────────────────────────────────

    containerEl.createEl('h3', { text: 'Interfaccia' });

    new Setting(containerEl)
      .setName('Icona nella ribbon')
      .setDesc('Mostra l\'icona di WorkBoard nella barra laterale sinistra.')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.showRibbon)
        .onChange(async (value) => {
          this.plugin.settings.showRibbon = value;
          await this.plugin.saveSettings();
          // Re-initialize ribbon
          if (value) {
            this.plugin.addWorkBoardRibbonIcon();
          } else {
            // Could remove ribbon here, but easier to just toggle visibility on reload
          }
        }));

    new Setting(containerEl)
      .setName('Scorciatoia Quick Add')
      .setDesc('Scorciatoia per aprire il pannello di cattura rapida (configurabile in Impostazioni → Tasti di scelta rapida).')
      .addText(text => text
        .setPlaceholder('Ctrl+Shift+W')
        .setValue(this.plugin.settings.quickAddShortcut)
        .setDisabled(true));

    // ─── Advanced ───────────────────────────────────────────

    containerEl.createEl('h3', { text: 'Avanzate' });

    new Setting(containerEl)
      .setName('Ricarica dati')
      .setDesc('Rilegge tutti i dati dal vault. Utile se i file sono stati modificati esternamente.')
      .addButton(button => button
        .setButtonText('Ricarica ora')
        .onClick(async () => {
          await this.plugin.reloadData();
        }));

    new Setting(containerEl)
      .setName('Esporta dati')
      .setDesc('Esporta tutti i dati di WorkBoard in un file JSON.')
      .addButton(button => button
        .setButtonText('Esporta')
        .onClick(async () => {
          await this.plugin.exportData();
        }));

    new Setting(containerEl)
      .setName('Importa dati')
      .setDesc('Importa dati da un file JSON precedentemente esportato. ATTENZIONE: sostituisce i dati attuali.')
      .addButton(button => button
        .setButtonText('Importa')
        .setWarning()
        .onClick(async () => {
          await this.plugin.importData();
        }));
  }
}
