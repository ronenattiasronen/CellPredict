import type { SupabaseClient } from '@supabase/supabase-js';
import type { Project, Cell, SystemProfile, PredictionSession, Scenario } from '../models/types.js';
import type { PersistenceStrategy, ProjectData } from './persistenceStrategy.js';
import { getSupabaseClient, getAnonymousUserId } from './supabaseClient.js';
import { IndexedDbStrategy } from './indexedDbStrategy.js';

/** Max rows per Supabase insert batch */
const BATCH_SIZE = 500;

interface SupabaseRow {
  project_id: string;
  anonymous_user_id: string;
  data: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Insert rows in batches to avoid payload size limits.
 */
async function batchInsert(
  client: SupabaseClient,
  table: string,
  rows: SupabaseRow[],
): Promise<void> {
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const { error } = await client.from(table).insert(batch);
    if (error) throw new Error(`Supabase insert into ${table} failed: ${error.message}`);
  }
}

/**
 * Supabase-backed persistence strategy.
 * Falls back to IndexedDB on network errors (via offlineSyncService).
 */
export class SupabaseStrategy implements PersistenceStrategy {
  private readonly localFallback = new IndexedDbStrategy();

  private getClient(): SupabaseClient {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase client not configured');
    return client;
  }

  private getUserId(): string {
    return getAnonymousUserId();
  }

  // --- Projects ---

  async loadProjects(): Promise<Project[]> {
    try {
      const client = this.getClient();
      const { data, error } = await client
        .from('projects')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      return (data ?? []).map((row) => ({
        project_id: row.project_id as string,
        name: row.name as string,
        description: (row.description as string | null) ?? undefined,
        created_at: row.created_at as string,
        updated_at: row.updated_at as string,
      }));
    } catch (err) {
      console.warn('Supabase loadProjects failed, falling back to IndexedDB:', err);
      return this.localFallback.loadProjects();
    }
  }

  async saveProject(project: Project): Promise<void> {
    try {
      const client = this.getClient();
      const { error } = await client.from('projects').upsert({
        project_id: project.project_id,
        anonymous_user_id: this.getUserId(),
        name: project.name,
        description: project.description ?? null,
        created_at: project.created_at,
        updated_at: project.updated_at,
      });
      if (error) throw error;
    } catch (err) {
      console.warn('Supabase saveProject failed, falling back to IndexedDB:', err);
      await this.localFallback.saveProject(project);
    }
    // Always cache locally for offline access
    await this.localFallback.saveProject(project).catch(() => {});
  }

  async deleteProject(projectId: string): Promise<void> {
    try {
      const client = this.getClient();
      // CASCADE will delete child rows
      const { error } = await client
        .from('projects')
        .delete()
        .eq('project_id', projectId);
      if (error) throw error;
    } catch (err) {
      console.warn('Supabase deleteProject failed, falling back to IndexedDB:', err);
    }
    // Always clean local cache too
    await this.localFallback.deleteProject(projectId).catch(() => {});
  }

  // --- Project Data ---

  async loadProjectData(projectId: string): Promise<ProjectData> {
    try {
      const client = this.getClient();
      const userId = this.getUserId();

      const [cellsRes, systemsRes, sessionsRes, scenariosRes] = await Promise.all([
        client.from('cells').select('*').eq('project_id', projectId).eq('anonymous_user_id', userId),
        client.from('system_profiles').select('*').eq('project_id', projectId).eq('anonymous_user_id', userId),
        client.from('prediction_sessions').select('*').eq('project_id', projectId).eq('anonymous_user_id', userId),
        client.from('scenarios').select('*').eq('project_id', projectId).eq('anonymous_user_id', userId),
      ]);

      if (cellsRes.error) throw cellsRes.error;
      if (systemsRes.error) throw systemsRes.error;
      if (sessionsRes.error) throw sessionsRes.error;
      if (scenariosRes.error) throw scenariosRes.error;

      const result: ProjectData = {
        cells: (cellsRes.data ?? []).map((r) => r.data as Cell),
        systems: (systemsRes.data ?? []).map((r) => r.data as SystemProfile),
        sessions: (sessionsRes.data ?? []).map((r) => r.data as PredictionSession),
        scenarios: (scenariosRes.data ?? []).map((r) => r.data as Scenario),
      };

      // Cache locally for offline access
      this.localFallback.saveProjectData(projectId, result).catch(() => {});

      return result;
    } catch (err) {
      console.warn('Supabase loadProjectData failed, falling back to IndexedDB:', err);
      return this.localFallback.loadProjectData(projectId);
    }
  }

  async saveProjectData(projectId: string, data: ProjectData): Promise<void> {
    try {
      const client = this.getClient();
      const userId = this.getUserId();

      // Delete existing data for this project in all 4 tables
      await Promise.all([
        client.from('cells').delete().eq('project_id', projectId).eq('anonymous_user_id', userId),
        client.from('system_profiles').delete().eq('project_id', projectId).eq('anonymous_user_id', userId),
        client.from('prediction_sessions').delete().eq('project_id', projectId).eq('anonymous_user_id', userId),
        client.from('scenarios').delete().eq('project_id', projectId).eq('anonymous_user_id', userId),
      ]);

      // Insert new data
      const cellRows: SupabaseRow[] = data.cells.map((c) => ({
        cell_id: c.cell_id,
        project_id: projectId,
        anonymous_user_id: userId,
        data: c as unknown as Record<string, unknown>,
      }));

      const systemRows: SupabaseRow[] = data.systems.map((s) => ({
        system_id: s.system_id,
        project_id: projectId,
        anonymous_user_id: userId,
        data: s as unknown as Record<string, unknown>,
      }));

      const sessionRows: SupabaseRow[] = data.sessions.map((s) => ({
        session_id: s.session_id,
        project_id: projectId,
        anonymous_user_id: userId,
        data: s as unknown as Record<string, unknown>,
      }));

      const scenarioRows: SupabaseRow[] = data.scenarios.map((s) => ({
        scenario_id: s.scenario_id,
        project_id: projectId,
        anonymous_user_id: userId,
        data: s as unknown as Record<string, unknown>,
      }));

      await Promise.all([
        cellRows.length > 0 ? batchInsert(client, 'cells', cellRows) : Promise.resolve(),
        systemRows.length > 0 ? batchInsert(client, 'system_profiles', systemRows) : Promise.resolve(),
        sessionRows.length > 0 ? batchInsert(client, 'prediction_sessions', sessionRows) : Promise.resolve(),
        scenarioRows.length > 0 ? batchInsert(client, 'scenarios', scenarioRows) : Promise.resolve(),
      ]);
    } catch (err) {
      console.warn('Supabase saveProjectData failed, falling back to IndexedDB:', err);
      await this.localFallback.saveProjectData(projectId, data);
      return;
    }

    // Cache locally for offline access
    this.localFallback.saveProjectData(projectId, data).catch(() => {});
  }

  // --- Migration: upload local IndexedDB data to Supabase ---

  async migrateExistingData(): Promise<void> {
    // First run the local migration (old flat data → per-project)
    await this.localFallback.migrateExistingData();

    // Check if we've already migrated to Supabase
    if (localStorage.getItem('cellpredict-supabase-migration-complete')) return;

    try {
      // Load local projects
      const localProjects = await this.localFallback.loadProjects();
      if (localProjects.length === 0) {
        localStorage.setItem('cellpredict-supabase-migration-complete', 'true');
        return;
      }

      // Check which projects already exist in Supabase
      const remoteProjects = await this.loadProjects();
      const remoteIds = new Set(remoteProjects.map((p) => p.project_id));

      // Upload missing projects
      for (const project of localProjects) {
        if (remoteIds.has(project.project_id)) continue;

        await this.saveProject(project);
        const data = await this.localFallback.loadProjectData(project.project_id);
        await this.saveProjectData(project.project_id, data);
      }

      localStorage.setItem('cellpredict-supabase-migration-complete', 'true');
    } catch (err) {
      console.warn('Supabase migration failed (will retry next load):', err);
    }
  }
}
