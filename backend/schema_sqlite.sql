-- Sehrli Kitob — Mo'jizaviy Qor Shari
-- SQLite sxemasi (qo'shimcha MySQL serversiz ham ishlaydi)

CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_number INTEGER NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title_uz TEXT NOT NULL,
  scene_type TEXT NOT NULL DEFAULT 'snow_globe',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tracks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'audio/mp4',
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  volume REAL NOT NULL DEFAULT 0.65,
  is_loop INTEGER NOT NULL DEFAULT 1,
  is_default INTEGER NOT NULL DEFAULT 1,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

INSERT OR IGNORE INTO pages (page_number, slug, title_uz, scene_type) VALUES
  (1, 'page1', '1-sahifa · Sehrli Qor Shari', 'snow_globe'),
  (2, 'page2', '2-sahifa · Qirollik Ot Karuseli', 'carousel'),
  (3, 'page3', '3-sahifa · Tungi Sohil (2K rasm)', 'photo');

INSERT INTO tracks (page_id, title, file_name, mime_type, file_size_bytes, volume, is_loop, is_default)
SELECT p.id, 'Main Agar Kahoon (Om Shanti Om)', 'page1.m4a', 'audio/mp4', 3885630, 0.65, 1, 1
FROM pages p
WHERE p.slug = 'page1'
  AND NOT EXISTS (SELECT 1 FROM tracks t WHERE t.page_id = p.id AND t.file_name = 'page1.m4a');

INSERT INTO tracks (page_id, title, file_name, mime_type, file_size_bytes, volume, is_loop, is_default)
SELECT p.id, 'Ave Maria (Karusel)', 'page2.m4a', 'audio/mp4', 4285187, 0.65, 1, 1
FROM pages p
WHERE p.slug = 'page2'
  AND NOT EXISTS (SELECT 1 FROM tracks t WHERE t.page_id = p.id AND t.file_name = 'page2.m4a');

INSERT INTO tracks (page_id, title, file_name, mime_type, file_size_bytes, volume, is_loop, is_default)
SELECT p.id, 'Tungi Sohil (Nay kuyi)', 'page3.mp3', 'audio/mpeg', 3561713, 0.65, 1, 1
FROM pages p
WHERE p.slug = 'page3'
  AND NOT EXISTS (SELECT 1 FROM tracks t WHERE t.page_id = p.id AND t.file_name = 'page3.mp3');
