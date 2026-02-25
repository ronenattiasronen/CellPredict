import { create } from 'zustand';
import type {
  PredictionSession,
  PredictionResults,
  AnalysisStatistics,
  ConfidenceSummary,
  GeoPolygon,
  GeoPoint,
  PredictionType,
  Technology,
  EnvironmentType,
  ReliabilityLevel,
  HeatmapProfile,
} from '../models/types.js';

export interface SessionStoreState {
  sessions: PredictionSession[];
  activeSessionId: string | null;

  // Actions
  setSessions: (sessions: PredictionSession[]) => void;
  createSession: (session: PredictionSession) => void;
  updateSession: (
    sessionId: string,
    updates: Partial<PredictionSession>,
  ) => void;
  removeSession: (sessionId: string) => void;
  setActiveSession: (sessionId: string | null) => void;
  setSessionResults: (
    sessionId: string,
    results: PredictionResults,
    statistics?: AnalysisStatistics,
    confidence?: ConfidenceSummary,
  ) => void;
  clearSessions: () => void;

  // Quick-create helpers
  newSession: (params: {
    name: string;
    type: PredictionType;
    technology: Technology;
    polygon: GeoPolygon;
    gridResolution?: number;
    environmentType?: EnvironmentType;
    reliabilityPercent?: ReliabilityLevel;
    targetPoint?: GeoPoint;
    systemId?: string;
  }) => string; // returns session_id

  // Computed
  activeSession: () => PredictionSession | undefined;
  getSessionById: (sessionId: string) => PredictionSession | undefined;
}

let _sessionCounter = 0;

function generateSessionId(): string {
  _sessionCounter++;
  return `session-${Date.now()}-${_sessionCounter}`;
}

export const useSessionStore = create<SessionStoreState>((set, get) => ({
  sessions: [],
  activeSessionId: null,

  setSessions: (sessions) => set({ sessions }),

  createSession: (session) =>
    set((state) => ({
      sessions: [...state.sessions, session],
      activeSessionId: session.session_id,
    })),

  updateSession: (sessionId, updates) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.session_id === sessionId ? { ...s, ...updates } : s,
      ),
    })),

  removeSession: (sessionId) =>
    set((state) => ({
      sessions: state.sessions.filter((s) => s.session_id !== sessionId),
      activeSessionId:
        state.activeSessionId === sessionId ? null : state.activeSessionId,
    })),

  setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),

  setSessionResults: (sessionId, results, statistics, confidence) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.session_id === sessionId
          ? {
              ...s,
              results,
              statistics: statistics ?? s.statistics,
              confidence_summary: confidence ?? s.confidence_summary,
            }
          : s,
      ),
    })),

  clearSessions: () => set({ sessions: [], activeSessionId: null }),

  newSession: (params) => {
    const sessionId = generateSessionId();
    const session: PredictionSession = {
      session_id: sessionId,
      created_at: new Date().toISOString(),
      session_name: params.name,
      prediction_type: params.type,
      technology_filter: params.technology,
      polygon: params.polygon,
      grid_resolution_m: params.gridResolution ?? 50,
      environment_type: params.environmentType ?? 'urban',
      fade_margin_db: 8,
      reliability_percent: params.reliabilityPercent ?? 90,
      heatmap_profile: 'detailed',
      target_point: params.targetPoint,
      selected_system_id: params.systemId,
    };
    set((state) => ({
      sessions: [...state.sessions, session],
      activeSessionId: sessionId,
    }));
    return sessionId;
  },

  activeSession: () => {
    const { sessions, activeSessionId } = get();
    return sessions.find((s) => s.session_id === activeSessionId);
  },

  getSessionById: (sessionId) => {
    return get().sessions.find((s) => s.session_id === sessionId);
  },
}));
