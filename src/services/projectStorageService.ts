import type { Project } from '../models/types.js';
import type { PersistenceStrategy, ProjectData } from './persistenceStrategy.js';
import { isSupabaseConfigured } from './supabaseClient.js';
import { IndexedDbStrategy } from './indexedDbStrategy.js';
import { SupabaseStrategy } from './supabaseStrategy.js';

export type { ProjectData } from './persistenceStrategy.js';

// Select strategy based on whether Supabase env vars are configured
const strategy: PersistenceStrategy = isSupabaseConfigured()
  ? new SupabaseStrategy()
  : new IndexedDbStrategy();

export function loadProjects(): Promise<Project[]> {
  return strategy.loadProjects();
}

export function saveProject(project: Project): Promise<void> {
  return strategy.saveProject(project);
}

export function deleteProject(projectId: string): Promise<void> {
  return strategy.deleteProject(projectId);
}

export function loadProjectData(projectId: string): Promise<ProjectData> {
  return strategy.loadProjectData(projectId);
}

export function saveProjectData(projectId: string, data: ProjectData): Promise<void> {
  return strategy.saveProjectData(projectId, data);
}

export function migrateExistingData(): Promise<void> {
  return strategy.migrateExistingData();
}
