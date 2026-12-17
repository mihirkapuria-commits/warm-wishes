-- Incremental Security Migration 0002 for MyWarmWishes
-- Ensures constraints and indexes exist without dropping any tables or customer data.

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_ai_providers_priority ON ai_providers(priority_rank, is_enabled);
