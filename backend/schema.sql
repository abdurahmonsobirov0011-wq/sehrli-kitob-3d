-- Sehrli Kitob — Mo'jizaviy Qor Shari
-- MySQL / MariaDB ma'lumotlar bazasi sxemasi

CREATE DATABASE IF NOT EXISTS `sehrli_kitob`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sehrli_kitob`;

CREATE TABLE IF NOT EXISTS `pages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `page_number` INT UNSIGNED NOT NULL UNIQUE,
  `slug` VARCHAR(64) NOT NULL UNIQUE,
  `title_uz` VARCHAR(160) NOT NULL,
  `scene_type` VARCHAR(64) NOT NULL DEFAULT 'snow_globe',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tracks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `page_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(80) NOT NULL DEFAULT 'audio/mp4',
  `file_size_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `volume` DECIMAL(3,2) NOT NULL DEFAULT 0.65,
  `is_loop` TINYINT(1) NOT NULL DEFAULT 1,
  `is_default` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_tracks_page` (`page_id`),
  CONSTRAINT `fk_tracks_page`
    FOREIGN KEY (`page_id`) REFERENCES `pages` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Boshlang'ich sahifalar
INSERT INTO `pages` (`page_number`, `slug`, `title_uz`, `scene_type`)
VALUES
  (1, 'page1', '1-sahifa · Sehrli Qor Shari', 'snow_globe'),
  (2, 'page2', '2-sahifa · Qirollik Ot Karuseli', 'carousel'),
  (3, 'page3', '3-sahifa · Tungi Sohil (2K rasm)', 'photo')
ON DUPLICATE KEY UPDATE
  `title_uz` = VALUES(`title_uz`),
  `scene_type` = VALUES(`scene_type`);

-- Boshlang'ich musiqalar (public/music/ ichidagi fayllarga mos)
INSERT INTO `tracks` (`page_id`, `title`, `file_name`, `mime_type`, `file_size_bytes`, `volume`, `is_loop`, `is_default`)
SELECT p.`id`, 'Main Agar Kahoon (Om Shanti Om)', 'page1.m4a', 'audio/mp4', 3885630, 0.65, 1, 1
FROM `pages` p
WHERE p.`slug` = 'page1'
  AND NOT EXISTS (SELECT 1 FROM `tracks` t WHERE t.`page_id` = p.`id` AND t.`file_name` = 'page1.m4a');

INSERT INTO `tracks` (`page_id`, `title`, `file_name`, `mime_type`, `file_size_bytes`, `volume`, `is_loop`, `is_default`)
SELECT p.`id`, 'Ave Maria (Karusel)', 'page2.m4a', 'audio/mp4', 4285187, 0.65, 1, 1
FROM `pages` p
WHERE p.`slug` = 'page2'
  AND NOT EXISTS (SELECT 1 FROM `tracks` t WHERE t.`page_id` = p.`id` AND t.`file_name` = 'page2.m4a');

INSERT INTO `tracks` (`page_id`, `title`, `file_name`, `mime_type`, `file_size_bytes`, `volume`, `is_loop`, `is_default`)
SELECT p.`id`, 'Tungi Sohil (Nay kuyi)', 'page3.mp3', 'audio/mpeg', 3561713, 0.65, 1, 1
FROM `pages` p
WHERE p.`slug` = 'page3'
  AND NOT EXISTS (SELECT 1 FROM `tracks` t WHERE t.`page_id` = p.`id` AND t.`file_name` = 'page3.mp3');
