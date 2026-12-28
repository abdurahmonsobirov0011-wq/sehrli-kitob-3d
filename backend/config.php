<?php
declare(strict_types=1);

/**
 * Sehrli Kitob — PHP + SQL (MySQL yoki SQLite) konfiguratsiyasi.
 *
 * Standart holatda MySQL environment o'zgaruvchilari berilgan bo'lsa MySQL ga ulanadi,
 * aks holda hech qanday server sozlamasisiz `backend/kitob.sqlite` bazasini avtomatik yaratadi.
 */

define('MUSIC_DIR', realpath(__DIR__ . '/../public/music') ?: (__DIR__ . '/../public/music'));
define('MUSIC_PUBLIC_PREFIX', './music/');
define('ALLOWED_AUDIO_EXTS', ['mp3', 'm4a', 'wav', 'ogg', 'webm']);
define('MAX_UPLOAD_BYTES', 25 * 1024 * 1024); // 25 MB

function getDatabase(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $driver = getenv('KITOB_DB_DRIVER') ?: 'auto'; // 'mysql' | 'sqlite' | 'auto'
    $mysqlHost = getenv('DB_HOST') ?: '';
    $mysqlName = getenv('DB_NAME') ?: 'sehrli_kitob';
    $mysqlUser = getenv('DB_USER') ?: 'root';
    $mysqlPass = getenv('DB_PASS') ?: '';

    if (($driver === 'mysql' || ($driver === 'auto' && $mysqlHost !== '')) && extension_loaded('pdo_mysql')) {
        $host = $mysqlHost !== '' ? $mysqlHost : '127.0.0.1';
        $dsn = "mysql:host={$host};dbname={$mysqlName};charset=utf8mb4";
        $pdo = new PDO($dsn, $mysqlUser, $mysqlPass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        return $pdo;
    }

    // Fallback: SQLite (avtomatik yaratiladi va seed qilinadi)
    $sqlitePath = __DIR__ . '/kitob.sqlite';
    $isNew = !file_exists($sqlitePath);

    $pdo = new PDO('sqlite:' . $sqlitePath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA foreign_keys = ON;');

    if ($isNew) {
        $schemaSql = file_get_contents(__DIR__ . '/schema_sqlite.sql');
        if ($schemaSql !== false) {
            $pdo->exec($schemaSql);
        }
    }

    return $pdo;
}

function sendJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function sanitizeFileName(string $name): string
{
    $base = basename($name);
    return preg_replace('/[^a-zA-Z0-9._-]/', '_', $base) ?: 'track.m4a';
}
