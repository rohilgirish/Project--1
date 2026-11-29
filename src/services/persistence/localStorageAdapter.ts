import { WorkspacePersistenceAdapter } from './persistenceAdapter';
import { WorkspaceState } from '../../domain/models/types';
import { createSeedWorkspace } from '../../domain/models/seed';
import { WorkspaceStateSchema } from '../../domain/schemas/entitySchemas';

const STORAGE_KEY = 'labtrace.workspace.v1';

export class LocalStorageAdapter implements WorkspacePersistenceAdapter {
  public async loadWorkspace(): Promise<WorkspaceState> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedWorkspace();
        await this.saveWorkspace(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      // Validate with schema; if corrupted or older format, merge with seed
      const result = WorkspaceStateSchema.safeParse(parsed);
      if (result.success) {
        return result.data;
      } else {
        console.warn('Workspace data schema validation failed, using seed data:', result.error);
        const seed = createSeedWorkspace();
        return seed;
      }
    } catch (err) {
      console.warn('Failed to read from localStorage, using fallback seed:', err);
      return createSeedWorkspace();
    }
  }

  public async saveWorkspace(state: WorkspaceState): Promise<void> {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }

  public async exportJson(): Promise<string> {
    const state = await this.loadWorkspace();
    return JSON.stringify(state, null, 2);
  }

  public async importJson(jsonStr: string): Promise<WorkspaceState> {
    const parsed = JSON.parse(jsonStr);
    const validated = WorkspaceStateSchema.parse(parsed);
    await this.saveWorkspace(validated);
    return validated;
  }

  public async resetWorkspace(): Promise<WorkspaceState> {
    const seed = createSeedWorkspace();
    await this.saveWorkspace(seed);
    return seed;
  }
}
