import type { Project } from '../models/types.js';

export interface ProjectData {
  cells: import('../models/types.js').Cell[];
  systems: import('../models/types.js').SystemProfile[];
  sessions: import('../models/types.js').PredictionSession[];
  scenarios: import('../models/types.js').Scenario[];
}

/**
 * Strategy interface for project data persistence.
 * Implemented by IndexedDB (local) and Supabase (cloud) strategies.
 */
export interface PersistenceStrategy {
  loadProjects(): Promise<Project[]>;
  saveProject(project: Project): Promise<void>;
  deleteProject(projectId: string): Promise<void>;
  loadProjectData(projectId: string): Promise<ProjectData>;
  saveProjectData(projectId: string, data: ProjectData): Promise<void>;
  migrateExistingData(): Promise<void>;
}
