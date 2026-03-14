import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer } from '../map/MapContainer.js';
import { SidePanel } from '../panels/SidePanel.js';
import { MapToolbar } from '../toolbar/MapToolbar.js';
import { useCellStore } from '../../stores/cellStore.js';
import { useSystemStore } from '../../stores/systemStore.js';
import { useSessionStore } from '../../stores/sessionStore.js';
import { useScenarioStore } from '../../stores/scenarioStore.js';
import { useProjectStore } from '../../stores/projectStore.js';
import {
  loadProjectData,
  saveProjectData,
} from '../../services/projectStorageService.js';

function collectStoreData() {
  return {
    cells: useCellStore.getState().cells,
    systems: useSystemStore.getState().systems,
    sessions: useSessionStore.getState().sessions,
    scenarios: useScenarioStore.getState().scenarios,
  };
}

export function ProjectWorkspace() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const saveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const projectIdRef = useRef(projectId);
  const savedAndClearedRef = useRef(false);
  // Track whether data has been loaded from IndexedDB into stores.
  // Prevents StrictMode double-mount from saving empty stores to IndexedDB.
  const dataLoadedRef = useRef(false);

  const project = useProjectStore((s) =>
    s.projects.find((p) => p.project_id === projectId),
  );
  const loadAllProjects = useProjectStore((s) => s.loadAllProjects);
  const updateProjectTimestamp = useProjectStore((s) => s.updateProjectTimestamp);
  const setActiveProjectId = useProjectStore((s) => s.setActiveProjectId);

  // Keep ref current
  projectIdRef.current = projectId;

  const saveCurrentData = useCallback(async () => {
    const id = projectIdRef.current;
    if (!id || !dataLoadedRef.current) return;
    try {
      const data = collectStoreData();
      await saveProjectData(id, data);
      updateProjectTimestamp(id);
    } catch (err) {
      console.error('[CellPredict] Auto-save failed:', err);
    }
  }, [updateProjectTimestamp]);

  // Load project data on mount
  useEffect(() => {
    if (!projectId) return;

    // Reset refs on each mount (handles StrictMode remount + project switches)
    savedAndClearedRef.current = false;
    dataLoadedRef.current = false;

    let cancelled = false;

    async function init() {
      // Ensure projects list is loaded
      await loadAllProjects();

      // Load project data and hydrate stores
      const data = await loadProjectData(projectId!);
      if (cancelled) return;

      useCellStore.getState().setCells(data.cells);
      useSystemStore.getState().setSystems(data.systems);
      useSessionStore.getState().setSessions(data.sessions);
      useScenarioStore.getState().setScenarios(data.scenarios);

      // Mark data as loaded — unmount save is now safe
      dataLoadedRef.current = true;
      setActiveProjectId(projectId!);
      setLoading(false);
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [projectId, loadAllProjects, setActiveProjectId]);

  // Auto-save every 30 seconds
  useEffect(() => {
    if (loading) return;

    saveIntervalRef.current = setInterval(() => {
      saveCurrentData();
    }, 30000);

    return () => {
      if (saveIntervalRef.current) {
        clearInterval(saveIntervalRef.current);
      }
    };
  }, [loading, saveCurrentData]);

  // Save on unmount / navigate away (skip if data wasn't loaded or handleBack already saved)
  useEffect(() => {
    return () => {
      if (savedAndClearedRef.current || !projectIdRef.current || !dataLoadedRef.current) return;
      const data = collectStoreData();
      const id = projectIdRef.current;
      saveProjectData(id, data)
        .then(() => {
          useProjectStore.getState().updateProjectTimestamp(id);
        })
        .catch((err) => {
          console.error('[CellPredict] Failed to save project on unmount:', err);
        });
    };
  }, []);

  // Best-effort save on browser tab close/refresh
  useEffect(() => {
    if (loading) return;

    const handleBeforeUnload = () => {
      const id = projectIdRef.current;
      if (!id || savedAndClearedRef.current || !dataLoadedRef.current) return;
      const data = collectStoreData();
      saveProjectData(id, data).catch(() => {});
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loading]);

  // Debounced save on any store mutation — saves 2s after last change
  useEffect(() => {
    if (loading || !projectId) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const debouncedSave = () => {
      if (!dataLoadedRef.current || savedAndClearedRef.current) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const id = projectIdRef.current;
        if (!id || !dataLoadedRef.current) return;
        const data = collectStoreData();
        saveProjectData(id, data).catch((err) =>
          console.error('[CellPredict] Debounced save failed:', err),
        );
      }, 2000);
    };

    const unsubs = [
      useCellStore.subscribe(debouncedSave),
      useSystemStore.subscribe(debouncedSave),
      useSessionStore.subscribe(debouncedSave),
      useScenarioStore.subscribe(debouncedSave),
    ];

    return () => {
      if (timer) clearTimeout(timer);
      unsubs.forEach((u) => u());
    };
  }, [loading, projectId]);

  const handleBack = useCallback(() => {
    saveCurrentData().then(() => {
      // Mark as saved so unmount cleanup doesn't overwrite with empty data
      savedAndClearedRef.current = true;
      dataLoadedRef.current = false;
      // Clear stores for clean state
      useCellStore.getState().clearCells();
      useSystemStore.getState().clearSystems();
      useSessionStore.getState().clearSessions();
      useScenarioStore.getState().clearScenarios();
      setActiveProjectId(null);
      navigate('/');
    });
  }, [saveCurrentData, navigate, setActiveProjectId]);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-slate-300 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 text-sm">Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-slate-800 text-white px-4 py-2 flex items-center gap-4 shrink-0 z-50">
        <button
          onClick={handleBack}
          className="text-slate-400 hover:text-white text-sm font-medium transition-colors flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Dashboard
        </button>
        <div className="w-px h-5 bg-slate-600" />
        <h1 className="text-lg font-bold tracking-tight">CellPredict</h1>
        <span className="text-slate-400 text-sm hidden sm:inline">
          RF Coverage Prediction Tool
        </span>
        <div className="flex-1" />
        {project && (
          <span className="text-slate-300 text-sm font-medium truncate max-w-xs">
            {project.name}
          </span>
        )}
        <MapToolbar />
      </header>

      {/* Main content: Map + Side Panel */}
      <main className="flex-1 flex min-h-0">
        <div className="flex-1 relative">
          <MapContainer />
        </div>
        <SidePanel />
      </main>
    </div>
  );
}
