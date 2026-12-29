-- Admin improvements: six-digit IDs, login tracking, wallet accounting, customer activity and configurable greeting settings.
-- This migration is additive and preserves existing customer, wallet, purchase, wish and blog records.

ALTER TABLE customers ADD COLUMN last_login_at TEXT;
ALTER TABLE customers ADD COLUMN last_login_location TEXT;
ALTER TABLE wallet_ledger ADD COLUMN effective_at TEXT;

-- Re-number every existing user in registration order. A temporary negative range
-- avoids collisions with the existing unique index while IDs are reassigned.
UPDATE customers
SET customer_number = -(
  SELECT COUNT(*)
  FROM customers AS earlier
  WHERE earlier.created_at < customers.created_at
     OR (earlier.created_at = customers.created_at AND earlier.id <= customers.id)
);

UPDATE customers
SET customer_number = (
  SELECT COUNT(*)
  FROM customers AS earlier
  WHERE earlier.created_at < customers.created_at
     OR (earlier.created_at = customers.created_at AND earlier.id <= customers.id)
);

UPDATE customer_number_sequence
SET next_number = MAX(next_number, (SELECT COUNT(*) + 1 FROM customers))
WHERE id = 1;

CREATE TABLE IF NOT EXISTS customer_activity (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  details TEXT,
  occurred_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_customer_activity_customer_date
  ON customer_activity(customer_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_wallet_ledger_customer_date
  ON wallet_ledger(customer_id, effective_at, created_at);

INSERT OR IGNORE INTO site_settings(setting_key,setting_value) VALUES
  ('greeting_languages','English,Hindi,Gujarati'),
  ('greeting_image_model','imagen-3.0-generate-002');

-- Keep the displayed Gemini model and the active image-generation model aligned.
UPDATE ai_providers SET model_id='imagen-3.0-generate-002' WHERE provider_key='gemini';
