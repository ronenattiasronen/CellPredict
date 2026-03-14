import { openDB, type IDBPDatabase } from 'idb';
import type { Cell, SystemProfile, PredictionSession, Scenario, Building, Project } from '../models/types.js';

const DB_NAME = 'cellpredict-db';
const DB_VERSION = 4;

export interface BuildingTile {
  tileKey: string;  // e.g., "29.50_34.20"
  buildings: Building[];
  fetchedAt: number;
}

export interface ImportMetadata {
  key: string;
  totalTiles: number;
  completedTiles: number;
  totalBuildings: number;
  status: 'not_started' | 'in_progress' | 'complete' | 'cancelled';
  startedAt?: number;
  completedAt?: number;
}

export interface TerrainTile {
  tileKey: string;           // "z/x/y" format, e.g. "15/19832/13476"
  elevations: number[];      // Flat array, 256×256 = 65536 elevation values (meters)
  bounds: { south: number; west: number; north: number; east: number };
  zoom: number;
  fetchedAt: number;
}

export interface CellPredictDB {
  cells: Cell[];
  systems: SystemProfile[];
  sessions: PredictionSession[];
  scenarios: Scenario[];
  building_tiles: BuildingTile[];
  import_metadata: ImportMetadata[];
  terrain_tiles: TerrainTile[];
  projects: Project[];
}

type StoreName = keyof CellPredictDB;

export async function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        if (!db.objectStoreNames.contains('cells')) {
          db.createObjectStore('cells', { keyPath: 'cell_id' });
        }
        if (!db.objectStoreNames.contains('systems')) {
          db.createObjectStore('systems', { keyPath: 'system_id' });
        }
        if (!db.objectStoreNames.contains('sessions')) {
          db.createObjectStore('sessions', { keyPath: 'session_id' });
        }
        if (!db.objectStoreNames.contains('scenarios')) {
          db.createObjectStore('scenarios', { keyPath: 'scenario_id' });
        }
      }
      if (oldVersion < 2) {
        if (!db.objectStoreNames.contains('building_tiles')) {
          db.createObjectStore('building_tiles', { keyPath: 'tileKey' });
        }
        if (!db.objectStoreNames.contains('import_metadata')) {
          db.createObjectStore('import_metadata', { keyPath: 'key' });
        }
      }
      if (oldVersion < 3) {
        if (!db.objectStoreNames.contains('terrain_tiles')) {
          db.createObjectStore('terrain_tiles', { keyPath: 'tileKey' });
        }
      }
      if (oldVersion < 4) {
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'project_id' });
        }
      }
    },
  });
}

// --- Generic CRUD ---

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await getDB();
  return db.getAll(storeName) as Promise<T[]>;
}

async function put<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await getDB();
  await db.put(storeName, item as unknown as Record<string, unknown>);
}

async function putAll<T>(storeName: StoreName, items: T[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(storeName, 'readwrite');
  for (const item of items) {
    await tx.store.put(item as unknown as Record<string, unknown>);
  }
  await tx.done;
}

async function remove(storeName: StoreName, key: string): Promise<void> {
  const db = await getDB();
  await db.delete(storeName, key);
}

async function clearStore(storeName: StoreName): Promise<void> {
  const db = await getDB();
  await db.clear(storeName);
}

async function replaceAll<T>(storeName: StoreName, items: T[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(storeName, 'readwrite');
  await tx.store.clear();
  for (const item of items) {
    await tx.store.put(item as unknown as Record<string, unknown>);
  }
  await tx.done;
}

// --- Typed Exports ---

export const cellStorage = {
  getAll: () => getAll<Cell>('cells'),
  put: (cell: Cell) => put('cells', cell),
  putAll: (cells: Cell[]) => putAll('cells', cells),
  remove: (cellId: string) => remove('cells', cellId),
  clear: () => clearStore('cells'),
  replaceAll: (cells: Cell[]) => replaceAll('cells', cells),
};

export const systemStorage = {
  getAll: () => getAll<SystemProfile>('systems'),
  put: (system: SystemProfile) => put('systems', system),
  putAll: (systems: SystemProfile[]) => putAll('systems', systems),
  remove: (systemId: string) => remove('systems', systemId),
  clear: () => clearStore('systems'),
  replaceAll: (systems: SystemProfile[]) => replaceAll('systems', systems),
};

export const sessionStorage = {
  getAll: () => getAll<PredictionSession>('sessions'),
  put: (session: PredictionSession) => put('sessions', session),
  putAll: (sessions: PredictionSession[]) => putAll('sessions', sessions),
  remove: (sessionId: string) => remove('sessions', sessionId),
  clear: () => clearStore('sessions'),
  replaceAll: (sessions: PredictionSession[]) =>
    replaceAll('sessions', sessions),
};

export const scenarioStorage = {
  getAll: () => getAll<Scenario>('scenarios'),
  put: (scenario: Scenario) => put('scenarios', scenario),
  putAll: (scenarios: Scenario[]) => putAll('scenarios', scenarios),
  remove: (scenarioId: string) => remove('scenarios', scenarioId),
  clear: () => clearStore('scenarios'),
  replaceAll: (scenarios: Scenario[]) => replaceAll('scenarios', scenarios),
};

export const buildingTileStorage = {
  getAll: () => getAll<BuildingTile>('building_tiles'),
  get: async (tileKey: string): Promise<BuildingTile | undefined> => {
    const db = await getDB();
    return db.get('building_tiles', tileKey) as Promise<BuildingTile | undefined>;
  },
  put: (tile: BuildingTile) => put('building_tiles', tile),
  putAll: (tiles: BuildingTile[]) => putAll('building_tiles', tiles),
  remove: (tileKey: string) => remove('building_tiles', tileKey),
  clear: () => clearStore('building_tiles'),
  getByKeys: async (keys: string[]): Promise<BuildingTile[]> => {
    const db = await getDB();
    const results: BuildingTile[] = [];
    for (const key of keys) {
      const tile = await db.get('building_tiles', key) as BuildingTile | undefined;
      if (tile) results.push(tile);
    }
    return results;
  },
  getAllKeys: async (): Promise<string[]> => {
    const db = await getDB();
    const keys = await db.getAllKeys('building_tiles');
    return keys as string[];
  },
};

export const importMetadataStorage = {
  get: async (key: string): Promise<ImportMetadata | undefined> => {
    const db = await getDB();
    return db.get('import_metadata', key) as Promise<ImportMetadata | undefined>;
  },
  put: (metadata: ImportMetadata) => put('import_metadata', metadata),
  clear: () => clearStore('import_metadata'),
};

export const terrainTileStorage = {
  getAll: () => getAll<TerrainTile>('terrain_tiles'),
  get: async (tileKey: string): Promise<TerrainTile | undefined> => {
    const db = await getDB();
    return db.get('terrain_tiles', tileKey) as Promise<TerrainTile | undefined>;
  },
  put: (tile: TerrainTile) => put('terrain_tiles', tile),
  putAll: (tiles: TerrainTile[]) => putAll('terrain_tiles', tiles),
  remove: (tileKey: string) => remove('terrain_tiles', tileKey),
  clear: () => clearStore('terrain_tiles'),
  getByKeys: async (keys: string[]): Promise<TerrainTile[]> => {
    const db = await getDB();
    const results: TerrainTile[] = [];
    for (const key of keys) {
      const tile = await db.get('terrain_tiles', key) as TerrainTile | undefined;
      if (tile) results.push(tile);
    }
    return results;
  },
  getAllKeys: async (): Promise<string[]> => {
    const db = await getDB();
    const keys = await db.getAllKeys('terrain_tiles');
    return keys as string[];
  },
};

export const projectStorage = {
  getAll: () => getAll<Project>('projects'),
  put: (project: Project) => put('projects', project),
  remove: (projectId: string) => remove('projects', projectId),
  clear: () => clearStore('projects'),
};

// --- Full DB operations ---

export async function loadAllData(): Promise<Pick<CellPredictDB, 'cells' | 'systems' | 'sessions' | 'scenarios'>> {
  const [cells, systems, sessions, scenarios] = await Promise.all([
    cellStorage.getAll(),
    systemStorage.getAll(),
    sessionStorage.getAll(),
    scenarioStorage.getAll(),
  ]);
  return { cells, systems, sessions, scenarios };
}

export async function clearAllData(): Promise<void> {
  await Promise.all([
    cellStorage.clear(),
    systemStorage.clear(),
    sessionStorage.clear(),
    scenarioStorage.clear(),
  ]);
}
