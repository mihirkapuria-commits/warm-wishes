-- MyWarmWishes Production Security Schema for Cloudflare D1

DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS wishes;
DROP TABLE IF EXISTS wallet_ledger;
DROP TABLE IF EXISTS pricing;
DROP TABLE IF EXISTS ai_providers;
DROP TABLE IF EXISTS admin_audit_log;
DROP TABLE IF EXISTS admin_users;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS customers;

CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  name TEXT NOT NULL,
  mobile TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  wallet_balance REAL NOT NULL DEFAULT 0.0 CHECK (wallet_balance >= 0.0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_customers_email ON customers(email);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_token ON sessions(token_hash);

CREATE TABLE admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE admin_sessions (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
);

CREATE TABLE admin_audit_log (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES admin_users(id)
);

CREATE TABLE ai_providers (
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

CREATE INDEX idx_ai_providers_priority ON ai_providers(priority_rank, is_enabled);

CREATE TABLE pricing (
  id TEXT PRIMARY KEY,
  service_type TEXT NOT NULL UNIQUE,
  price_inr REAL NOT NULL CHECK (price_inr >= 0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE wallet_ledger (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  type TEXT NOT NULL, -- 'recharge_webhook', 'debit_standard', 'debit_advanced'
  amount_inr REAL NOT NULL,
  reference_id TEXT UNIQUE,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE wishes (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  occasion TEXT NOT NULL,
  language TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  relationship TEXT,
  photo_url TEXT,
  design_options_json TEXT,
  is_advanced INTEGER NOT NULL DEFAULT 0,
  advanced_prompt TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE purchases (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  wish_id TEXT NOT NULL,
  design_id TEXT NOT NULL,
  price_inr REAL NOT NULL,
  downloaded_count INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (wish_id) REFERENCES wishes(id) ON DELETE CASCADE
);

-- Seed Default Pricing
INSERT INTO pricing (id, service_type, price_inr) VALUES
  ('price-standard', 'standard_greeting', 5.0),
  ('price-advanced', 'advanced_edit', 10.0);

-- Seed Default AI Providers (API keys left null/encrypted server-side, never exposed)
INSERT INTO ai_providers
  (id, provider_key, provider_name, role_description, priority_rank, model_id, is_enabled)
VALUES
  ('provider-gemini', 'gemini', 'Google Gemini', 'Primary AI image editing provider', 1, 'gemini-3.1-flash-image', 1),
  ('provider-replicate', 'replicate', 'Replicate – Qwen Image Edit', 'First fallback AI image editing provider', 2, 'qwen/qwen-image-edit', 1),
  ('provider-fal', 'fal', 'fal.ai – Qwen Image Edit', 'Second fallback AI image editing provider', 3, 'fal-ai/qwen-image-edit/inpaint', 0),
  ('provider-diffusers', 'diffusers', 'Diffusers', 'Additional fallback / future self-hosted provider', 4, 'to-be-configured', 0);
