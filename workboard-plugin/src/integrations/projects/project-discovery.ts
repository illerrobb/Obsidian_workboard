import { MetadataCache, TFile, Vault } from 'obsidian';
import type { Priority, Project } from '../../types';

/** Finds project notes by their marker, irrespective of their location in the vault. */
export class ProjectDiscovery {
  constructor(private readonly vault: Vault, private readonly metadata: MetadataCache) {}

  discover(): Project[] {
    return this.vault.getMarkdownFiles().flatMap(file => {
      const frontmatter = this.metadata.getFileCache(file)?.frontmatter;
      if (frontmatter?.['workboard'] !== 'project' || typeof frontmatter['id'] !== 'string') return [];
      return [this.toProject(file, frontmatter)];
    });
  }

  private toProject(file: TFile, data: Record<string, unknown>): Project {
    const string = (key: string): string | undefined => typeof data[key] === 'string' ? data[key] as string : undefined;
    const tags = Array.isArray(data['tags']) ? data['tags'].filter((tag): tag is string => typeof tag === 'string') : [];
    const status = string('status') ?? 'active';
    return {
      id: string('id')!, title: file.basename, description: undefined,
      areaId: string('area') ?? null, ownerId: string('owner') ?? null,
      collaboratorIds: [], status, health: 'unknown', priority: (string('priority') ?? 'none') as Priority,
      startDate: string('start'), dueDate: string('due'), progressMode: 'from-children', progress: 0,
      milestoneIds: [], linkedNotes: [{ path: file.path }], sourceTemplateId: null,
      archived: status === 'archived', labels: tags, customFields: {}, version: 1,
      createdAt: file.stat.ctime, updatedAt: file.stat.mtime,
    };
  }
}
