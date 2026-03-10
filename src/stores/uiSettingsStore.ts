import { create } from 'zustand';
import type {
  EnvironmentType,
  HeatmapProfile,
  ReliabilityLevel,
  PredictionType,
  ComparisonConfig,
} from '../models/types.js';
import { DEFAULT_COMPARISON_CONFIG } from '../constants/decisionThresholds.js';

export interface UISettingsState {
  // Map layers visibility
  showHeatmap: boolean;
  showBestServer: boolean;
  showSectors: boolean;
  showConfidenceBadges: boolean;
  showCellLabels: boolean;

  // Analysis settings
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  heatmapProfile: HeatmapProfile;
  gridResolutionM: number;
  hm_m: number; // mobile antenna height

  // Comparison config
  comparisonConfig: ComparisonConfig;

  // UI state
  activeModule: PredictionType | null;
  sidePanelOpen: boolean;
  sidePanelTab: 'cells' | 'systems' | 'analysis' | 'results' | 'scenarios' | 'buildings' | 'terrain';

  // Actions
  toggleHeatmap: () => void;
  toggleBestServer: () => void;
  toggleSectors: () => void;
  toggleConfidenceBadges: () => void;
  toggleCellLabels: () => void;
  setEnvironmentType: (env: EnvironmentType) => void;
  setReliabilityPercent: (rel: ReliabilityLevel) => void;
  setHeatmapProfile: (profile: HeatmapProfile) => void;
  setGridResolutionM: (resolution: number) => void;
  setHmM: (hm: number) => void;
  setComparisonConfig: (config: Partial<ComparisonConfig>) => void;
  setActiveModule: (module: PredictionType | null) => void;
  setSidePanelOpen: (open: boolean) => void;
  setSidePanelTab: (tab: UISettingsState['sidePanelTab']) => void;
}

export const useUISettingsStore = create<UISettingsState>((set) => ({
  // Default visibility
  showHeatmap: true,
  showBestServer: false,
  showSectors: true,
  showConfidenceBadges: true,
  showCellLabels: true,

  // Default analysis settings
  environmentType: 'urban',
  reliabilityPercent: 90,
  heatmapProfile: 'detailed',
  gridResolutionM: 50,
  hm_m: 1.5,

  // Default comparison config
  comparisonConfig: { ...DEFAULT_COMPARISON_CONFIG },

  // Default UI state
  activeModule: null,
  sidePanelOpen: true,
  sidePanelTab: 'cells',

  // Toggle actions
  toggleHeatmap: () =>
    set((state) => ({ showHeatmap: !state.showHeatmap })),
  toggleBestServer: () =>
    set((state) => ({ showBestServer: !state.showBestServer })),
  toggleSectors: () =>
    set((state) => ({ showSectors: !state.showSectors })),
  toggleConfidenceBadges: () =>
    set((state) => ({ showConfidenceBadges: !state.showConfidenceBadges })),
  toggleCellLabels: () =>
    set((state) => ({ showCellLabels: !state.showCellLabels })),

  // Setter actions
  setEnvironmentType: (env) => set({ environmentType: env }),
  setReliabilityPercent: (rel) => set({ reliabilityPercent: rel }),
  setHeatmapProfile: (profile) => set({ heatmapProfile: profile }),
  setGridResolutionM: (resolution) => set({ gridResolutionM: resolution }),
  setHmM: (hm) => set({ hm_m: hm }),
  setComparisonConfig: (config) =>
    set((state) => ({ comparisonConfig: { ...state.comparisonConfig, ...config } })),
  setActiveModule: (module) => set({ activeModule: module }),
  setSidePanelOpen: (open) => set({ sidePanelOpen: open }),
  setSidePanelTab: (tab) => set({ sidePanelTab: tab }),
}));
