INSERT INTO site_settings (setting_key, setting_value, updated_at)
VALUES ('greeting_languages', 'English,Hindi,Gujarati', datetime('now'))
ON CONFLICT(setting_key) DO UPDATE SET
  setting_value = 'English,Hindi,Gujarati',
  updated_at = datetime('now');
