-- MyWarmWishes Admin Portal and conversion tracking (non-destructive)
ALTER TABLE customers ADD COLUMN customer_number INTEGER;
ALTER TABLE purchases ADD COLUMN successful_download_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE purchases ADD COLUMN last_download_at TEXT;

UPDATE customers
SET customer_number = (
  SELECT COUNT(*) FROM customers AS c2
  WHERE c2.created_at < customers.created_at
     OR (c2.created_at = customers.created_at AND c2.id <= customers.id)
)
WHERE customer_number IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_customer_number ON customers(customer_number);

CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  category TEXT,
  seo_title TEXT,
  seo_description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status_published ON blog_posts(status,published_at);

CREATE TABLE IF NOT EXISTS site_utilities (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  utility_type TEXT NOT NULL DEFAULT 'link',
  target_url TEXT,
  config_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO site_settings(setting_key,setting_value) VALUES
 ('adsense_publisher_id',''),
 ('adsense_enabled','0'),
 ('adsense_auto_ads','0'),
 ('adsense_desktop_enabled','1'),
 ('adsense_mobile_enabled','1'),
 ('adsense_header_slot',''),
 ('adsense_content_slot',''),
 ('adsense_footer_slot',''),
 ('site_free_download_mode','0'),
 ('admin_customer_alert_target','100');
