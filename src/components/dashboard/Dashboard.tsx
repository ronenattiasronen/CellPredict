import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../../stores/projectStore.js';
import { migrateExistingData } from '../../services/projectStorageService.js';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function Dashboard() {
  const navigate = useNavigate();
  const { projects, isLoading, loadAllProjects, createProject, removeProject } =
    useProjectStore();

  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [migrating, setMigrating] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      await migrateExistingData();
      if (!cancelled) {
        setMigrating(false);
        await loadAllProjects();
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [loadAllProjects]);

  const handleCreate = useCallback(async () => {
    if (!newName.trim()) return;
    const id = await createProject(newName.trim(), newDescription.trim() || undefined);
    setNewName('');
    setNewDescription('');
    setShowNewForm(false);
    navigate(`/project/${id}`);
  }, [newName, newDescription, createProject, navigate]);

  const handleOpen = useCallback(
    (projectId: string) => {
      navigate(`/project/${projectId}`);
    },
    [navigate],
  );

  const handleDelete = useCallback(
    async (projectId: string, projectName: string) => {
      const confirmed = window.confirm(
        `Delete project "${projectName}"? This cannot be undone.`,
      );
      if (confirmed) {
        await removeProject(projectId);
      }
    },
    [removeProject],
  );

  if (migrating || isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-slate-300 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 text-sm">Loading projects...</p>
        </div>
      </div>
    );
  }

  const sortedProjects = [...projects].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100">
      {/* Header */}
      <header className="bg-slate-800 text-white px-6 py-4 flex items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-sm font-bold">
            CP
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">CellPredict</h1>
            <p className="text-slate-400 text-xs">RF Coverage Prediction Tool</p>
          </div>
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center text-xs font-medium">
            DU
          </div>
          <span className="text-sm text-slate-300">Demo User</span>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto p-6">
        <div className="max-w-5xl mx-auto">
          {/* Title row */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-800">Projects</h2>
            <button
              onClick={() => setShowNewForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              + New Project
            </button>
          </div>

          {/* New Project Form */}
          {showNewForm && (
            <div className="bg-white rounded-lg border border-slate-200 p-5 mb-6 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">
                Create New Project
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Project Name *
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Tel Aviv Downtown Coverage"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreate();
                      if (e.key === 'Escape') setShowNewForm(false);
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Description (optional)
                  </label>
                  <input
                    type="text"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Brief description of the project"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreate();
                      if (e.key === 'Escape') setShowNewForm(false);
                    }}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleCreate}
                    disabled={!newName.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Create & Open
                  </button>
                  <button
                    onClick={() => {
                      setShowNewForm(false);
                      setNewName('');
                      setNewDescription('');
                    }}
                    className="px-4 py-2 bg-slate-100 text-slate-600 rounded-md text-sm font-medium hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Empty state */}
          {sortedProjects.length === 0 && !showNewForm && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-700 mb-1">No projects yet</h3>
              <p className="text-sm text-slate-500 mb-4">
                Create your first project to get started with RF coverage prediction.
              </p>
              <button
                onClick={() => setShowNewForm(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Create your first project
              </button>
            </div>
          )}

          {/* Project cards grid */}
          {sortedProjects.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedProjects.map((project) => (
                <div
                  key={project.project_id}
                  className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-800 text-sm leading-tight truncate pr-2">
                      {project.name}
                    </h3>
                    <div className="w-2 h-2 rounded-full bg-green-400 shrink-0 mt-1" />
                  </div>
                  {project.description && (
                    <p className="text-xs text-slate-500 mb-3 line-clamp-2">
                      {project.description}
                    </p>
                  )}
                  {!project.description && <div className="mb-3" />}
                  <div className="text-xs text-slate-400 space-y-0.5 mb-4">
                    <p>Created: {formatDate(project.created_at)}</p>
                    <p>Updated: {formatDate(project.updated_at)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpen(project.project_id)}
                      className="flex-1 px-3 py-1.5 bg-blue-600 text-white rounded-md text-xs font-medium hover:bg-blue-700 transition-colors"
                    >
                      Open
                    </button>
                    <button
                      onClick={() => handleDelete(project.project_id, project.name)}
                      className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-md text-xs font-medium hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
