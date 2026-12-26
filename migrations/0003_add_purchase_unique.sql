-- Incremental migration 0003: Add unique index on purchases to prevent duplicate purchases for same customer, wish, and design
CREATE UNIQUE INDEX IF NOT EXISTS idx_purchases_customer_wish_design ON purchases(customer_id, wish_id, design_id);
