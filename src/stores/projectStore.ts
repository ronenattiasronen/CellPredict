import { create } from 'zustand';
import type { Project } from '../models/types.js';
import {
  loadProjects,
  saveProject,
  deleteProject as deleteProjectDb,
} from '../services/projectStorageService.js';

interface ProjectStoreState {
  projects: Project[];
  activeProjectId: string | null;
  isLoading: boolean;

  loadAllProjects: () => Promise<void>;
  createProject: (name: string, description?: string) => Promise<string>;
  removeProject: (projectId: string) => Promise<void>;
  setActiveProjectId: (projectId: string | null) => void;
  updateProjectTimestamp: (projectId: string) => void;
}

function generateProjectId(): string {
  return `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useProjectStore = create<ProjectStoreState>((set, get) => ({
  projects: [],
  activeProjectId: null,
  isLoading: false,

  loadAllProjects: async () => {
    set({ isLoading: true });
    const projects = await loadProjects();
    set({ projects, isLoading: false });
  },

  createProject: async (name, description) => {
    const id = generateProjectId();
    const now = new Date().toISOString();
    const project: Project = {
      project_id: id,
      name,
      description,
      created_at: now,
      updated_at: now,
    };
    await saveProject(project);
    set((state) => ({ projects: [...state.projects, project] }));
    return id;
  },

  removeProject: async (projectId) => {
    await deleteProjectDb(projectId);
    set((state) => ({
      projects: state.projects.filter((p) => p.project_id !== projectId),
      activeProjectId: state.activeProjectId === projectId ? null : state.activeProjectId,
    }));
  },

  setActiveProjectId: (projectId) => set({ activeProjectId: projectId }),

  updateProjectTimestamp: (projectId) => {
    const now = new Date().toISOString();
    set((state) => ({
      projects: state.projects.map((p) =>
        p.project_id === projectId ? { ...p, updated_at: now } : p,
      ),
    }));
    // Also save to IndexedDB
    const project = get().projects.find((p) => p.project_id === projectId);
    if (project) {
      saveProject({ ...project, updated_at: now });
    }
  },
}));
