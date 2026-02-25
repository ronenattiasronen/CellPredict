import { create } from 'zustand';
import type { Scenario } from '../models/types.js';

export interface ScenarioStoreState {
  scenarios: Scenario[];

  // Actions
  setScenarios: (scenarios: Scenario[]) => void;
  addScenario: (scenario: Scenario) => void;
  removeScenario: (scenarioId: string) => void;
  clearScenarios: () => void;

  // Computed
  getScenarioById: (scenarioId: string) => Scenario | undefined;
  sortedBySuccessRate: () => Scenario[];
}

export const useScenarioStore = create<ScenarioStoreState>((set, get) => ({
  scenarios: [],

  setScenarios: (scenarios) => set({ scenarios }),

  addScenario: (scenario) =>
    set((state) => ({
      scenarios: [...state.scenarios, scenario],
    })),

  removeScenario: (scenarioId) =>
    set((state) => ({
      scenarios: state.scenarios.filter(
        (s) => s.scenario_id !== scenarioId,
      ),
    })),

  clearScenarios: () => set({ scenarios: [] }),

  getScenarioById: (scenarioId) => {
    return get().scenarios.find((s) => s.scenario_id === scenarioId);
  },

  sortedBySuccessRate: () => {
    return [...get().scenarios].sort(
      (a, b) => b.success_rate_percent - a.success_rate_percent,
    );
  },
}));
