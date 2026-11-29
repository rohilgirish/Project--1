import { WorkspaceState } from '../../domain/models/types';

export interface WorkspacePersistenceAdapter {
  loadWorkspace(): Promise<WorkspaceState>;
  saveWorkspace(state: WorkspaceState): Promise<void>;
  exportJson(): Promise<string>;
  importJson(jsonStr: string): Promise<WorkspaceState>;
  resetWorkspace(): Promise<WorkspaceState>;
}
