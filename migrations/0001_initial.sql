-- MyWarmWishes initial database schema.
-- Provider credentials are intentionally not seeded here. When the admin
-- provider manager is implemented, credentials will be encrypted server-side.

CREATE TABLE IF NOT EXISTS ai_providers (
  id TEXT PRIMARY KEY,
  provider_key TEXT NOT NULL UNIQUE,
  provider_name TEXT NOT NULL,
  role_description TEXT NOT NULL,
  priority_rank INTEGER NOT NULL UNIQUE CHECK (priority_rank >= 1),
  model_id TEXT NOT NULL,
  api_base_url TEXT,
  encrypted_api_key TEXT,
  is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ai_providers_priority
  ON ai_providers(priority_rank, is_enabled);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Initial editable provider list. All providers start disabled until their
-- credentials, model settings, privacy settings and connectivity are verified.
INSERT OR IGNORE INTO ai_providers
  (id, provider_key, provider_name, role_description, priority_rank, model_id, is_enabled)
VALUES
  ('provider-gemini', 'gemini', 'Google Gemini', 'Primary AI image editing provider', 1, 'gemini-3.1-flash-image', 0),
  ('provider-replicate', 'replicate', 'Replicate – Qwen Image Edit', 'First fallback AI image editing provider', 2, 'qwen/qwen-image-edit', 0),
  ('provider-fal', 'fal', 'fal.ai – Qwen Image Edit', 'Second fallback AI image editing provider', 3, 'fal-ai/qwen-image-edit/inpaint', 0),
  ('provider-diffusers', 'diffusers', 'Diffusers', 'Additional fallback / future self-hosted provider', 4, 'to-be-configured', 0);
