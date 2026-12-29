-- Atomic sequential customer-number allocator for concurrent signups.
CREATE TABLE IF NOT EXISTS customer_number_sequence (
  id INTEGER PRIMARY KEY CHECK(id=1),
  next_number INTEGER NOT NULL
);
INSERT OR IGNORE INTO customer_number_sequence(id,next_number)
SELECT 1, COALESCE(MAX(customer_number),0)+1 FROM customers;
