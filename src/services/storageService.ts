import { openDB, type IDBPDatabase } from 'idb';
import type { Cell, SystemProfile, PredictionSession, Scenario } from '../models/types.js';

const DB_NAME = 'cellpredict-db';
const DB_VERSION = 1;

export interface CellPredictDB {
  cells: Cell[];
  systems: SystemProfile[];
  sessions: PredictionSession[];
  scenarios: Scenario[];
}

type StoreName = keyof CellPredictDB;

async function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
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

// --- Full DB operations ---

export async function loadAllData(): Promise<CellPredictDB> {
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
