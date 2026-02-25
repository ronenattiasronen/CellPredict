import { create } from 'zustand';
import type { Cell, Technology, NetworkOperator } from '../models/types.js';

export interface CellStoreState {
  cells: Cell[];
  filterTechnology: Technology | 'all';
  filterOperator: NetworkOperator | 'all';

  // Actions
  setCells: (cells: Cell[]) => void;
  addCell: (cell: Cell) => void;
  addCells: (cells: Cell[]) => void;
  updateCell: (cellId: string, updates: Partial<Cell>) => void;
  removeCell: (cellId: string) => void;
  clearCells: () => void;
  setFilterTechnology: (tech: Technology | 'all') => void;
  setFilterOperator: (op: NetworkOperator | 'all') => void;

  // Computed
  filteredCells: () => Cell[];
  getCellById: (cellId: string) => Cell | undefined;
}

export const useCellStore = create<CellStoreState>((set, get) => ({
  cells: [],
  filterTechnology: 'all',
  filterOperator: 'all',

  setCells: (cells) => set({ cells }),

  addCell: (cell) =>
    set((state) => ({
      cells: [...state.cells, cell],
    })),

  addCells: (cells) =>
    set((state) => ({
      cells: [...state.cells, ...cells],
    })),

  updateCell: (cellId, updates) =>
    set((state) => ({
      cells: state.cells.map((c) =>
        c.cell_id === cellId ? { ...c, ...updates } : c,
      ),
    })),

  removeCell: (cellId) =>
    set((state) => ({
      cells: state.cells.filter((c) => c.cell_id !== cellId),
    })),

  clearCells: () => set({ cells: [] }),

  setFilterTechnology: (tech) => set({ filterTechnology: tech }),

  setFilterOperator: (op) => set({ filterOperator: op }),

  filteredCells: () => {
    const { cells, filterTechnology, filterOperator } = get();
    return cells.filter((c) => {
      if (filterTechnology !== 'all' && c.technology !== filterTechnology)
        return false;
      if (filterOperator !== 'all' && c.network !== filterOperator)
        return false;
      return true;
    });
  },

  getCellById: (cellId) => {
    return get().cells.find((c) => c.cell_id === cellId);
  },
}));
