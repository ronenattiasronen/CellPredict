import { openDB, type IDBPDatabase } from 'idb';
import type { Project, Cell, SystemProfile, PredictionSession, Scenario } from '../models/types.js';
import type { PersistenceStrategy, ProjectData } from './persistenceStrategy.js';
import { getDB as getMainDB, projectStorage } from './storageService.js';

function projectDbName(projectId: string): string {
  return `cellpredict-project-${projectId}`;
}

async function openProjectDb(projectId: string): Promise<IDBPDatabase> {
  return openDB(projectDbName(projectId), 1, {
    upgrade(db) {
      db.createObjectStore('cells', { keyPath: 'cell_id' });
      db.createObjectStore('systems', { keyPath: 'system_id' });
      db.createObjectStore('sessions', { keyPath: 'session_id' });
      db.createObjectStore('scenarios', { keyPath: 'scenario_id' });
    },
  });
}

export class IndexedDbStrategy implements PersistenceStrategy {
  async loadProjects(): Promise<Project[]> {
    return projectStorage.getAll();
  }

  async saveProject(project: Project): Promise<void> {
    await projectStorage.put(project);
  }

  async deleteProject(projectId: string): Promise<void> {
    await projectStorage.remove(projectId);
    const dbName = projectDbName(projectId);
    const req = indexedDB.deleteDatabase(dbName);
    await new Promise<void>((resolve, reject) => {
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async loadProjectData(projectId: string): Promise<ProjectData> {
    const db = await openProjectDb(projectId);
    const [cells, systems, sessions, scenarios] = await Promise.all([
      db.getAll('cells') as Promise<Cell[]>,
      db.getAll('systems') as Promise<SystemProfile[]>,
      db.getAll('sessions') as Promise<PredictionSession[]>,
      db.getAll('scenarios') as Promise<Scenario[]>,
    ]);
    return { cells, systems, sessions, scenarios };
  }

  async saveProjectData(projectId: string, data: ProjectData): Promise<void> {
    const db = await openProjectDb(projectId);
    const tx = db.transaction(['cells', 'systems', 'sessions', 'scenarios'], 'readwrite');

    const cs = tx.objectStore('cells');
    const ss = tx.objectStore('systems');
    const ses = tx.objectStore('sessions');
    const sc = tx.objectStore('scenarios');

    cs.clear();
    ss.clear();
    ses.clear();
    sc.clear();

    for (const c of data.cells) cs.put(c);
    for (const s of data.systems) ss.put(s);
    for (const s of data.sessions) ses.put(s);
    for (const s of data.scenarios) sc.put(s);

    await tx.done;
  }

  async migrateExistingData(): Promise<void> {
    const db = await getMainDB();
    const projects = await db.getAll('projects') as Project[];
    if (projects.length > 0) return;

    const cells = await db.getAll('cells') as Cell[];
    const systems = await db.getAll('systems') as SystemProfile[];
    if (cells.length === 0 && systems.length === 0) return;

    const defaultProject: Project = {
      project_id: 'default',
      name: 'Default Project',
      description: 'Migrated from existing data',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    await db.put('projects', defaultProject);

    const sessions = await db.getAll('sessions') as PredictionSession[];
    const scenarios = await db.getAll('scenarios') as Scenario[];
    await this.saveProjectData('default', { cells, systems, sessions, scenarios });
  }
}
