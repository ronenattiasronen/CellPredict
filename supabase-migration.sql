-- ============================================================
-- CellPredict: Supabase Migration Script
-- Creates tables, indexes, RLS policies for anonymous user data
-- ============================================================

-- Helper function: extract anonymous user ID from request header
CREATE OR REPLACE FUNCTION get_anonymous_user_id()
RETURNS UUID AS $$
BEGIN
  RETURN (current_setting('request.headers', true)::json->>'x-anonymous-user-id')::UUID;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================
-- Projects table
-- ============================================================
CREATE TABLE projects (
  project_id TEXT PRIMARY KEY,
  anonymous_user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_user ON projects (anonymous_user_id);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users access own projects"
  ON projects FOR ALL
  USING (anonymous_user_id = get_anonymous_user_id())
  WITH CHECK (anonymous_user_id = get_anonymous_user_id());

-- ============================================================
-- Cells table
-- ============================================================
CREATE TABLE cells (
  cell_id TEXT NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  anonymous_user_id UUID NOT NULL,
  data JSONB NOT NULL,
  PRIMARY KEY (cell_id, project_id)
);

CREATE INDEX idx_cells_project ON cells (project_id, anonymous_user_id);

ALTER TABLE cells ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users access own cells"
  ON cells FOR ALL
  USING (anonymous_user_id = get_anonymous_user_id())
  WITH CHECK (anonymous_user_id = get_anonymous_user_id());

-- ============================================================
-- System profiles table
-- ============================================================
CREATE TABLE system_profiles (
  system_id TEXT NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  anonymous_user_id UUID NOT NULL,
  data JSONB NOT NULL,
  PRIMARY KEY (system_id, project_id)
);

CREATE INDEX idx_systems_project ON system_profiles (project_id, anonymous_user_id);

ALTER TABLE system_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users access own systems"
  ON system_profiles FOR ALL
  USING (anonymous_user_id = get_anonymous_user_id())
  WITH CHECK (anonymous_user_id = get_anonymous_user_id());

-- ============================================================
-- Prediction sessions table
-- ============================================================
CREATE TABLE prediction_sessions (
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  anonymous_user_id UUID NOT NULL,
  data JSONB NOT NULL,
  PRIMARY KEY (session_id, project_id)
);

CREATE INDEX idx_sessions_project ON prediction_sessions (project_id, anonymous_user_id);

ALTER TABLE prediction_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users access own sessions"
  ON prediction_sessions FOR ALL
  USING (anonymous_user_id = get_anonymous_user_id())
  WITH CHECK (anonymous_user_id = get_anonymous_user_id());

-- ============================================================
-- Scenarios table
-- ============================================================
CREATE TABLE scenarios (
  scenario_id TEXT NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  anonymous_user_id UUID NOT NULL,
  data JSONB NOT NULL,
  PRIMARY KEY (scenario_id, project_id)
);

CREATE INDEX idx_scenarios_project ON scenarios (project_id, anonymous_user_id);

ALTER TABLE scenarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users access own scenarios"
  ON scenarios FOR ALL
  USING (anonymous_user_id = get_anonymous_user_id())
  WITH CHECK (anonymous_user_id = get_anonymous_user_id());
