<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    sendJson(['ok' => true]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['ok' => false, 'error' => 'Faqat POST so‘rovi qabul qilinadi.'], 405);
}

$pageSlug = trim((string) ($_POST['page_slug'] ?? ''));
$title = trim((string) ($_POST['title'] ?? ''));
$volumeRaw = (float) ($_POST['volume'] ?? 0.65);
$volume = max(0.0, min(1.0, $volumeRaw));

if ($pageSlug === '' || !preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $pageSlug)) {
    sendJson(['ok' => false, 'error' => 'Sahifa identifikatori noto‘g‘ri.'], 400);
}

if (!isset($_FILES['audio']) || !is_array($_FILES['audio'])) {
    sendJson(['ok' => false, 'error' => 'Audio fayl tanlanmadi.'], 400);
}

$file = $_FILES['audio'];
if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    sendJson(['ok' => false, 'error' => 'Fayl yuklashda xatolik yuz berdi.'], 400);
}

$size = (int) ($file['size'] ?? 0);
if ($size <= 0 || $size > MAX_UPLOAD_BYTES) {
    sendJson(['ok' => false, 'error' => 'Fayl hajmi 0 dan katta va 25 MB dan kichik bo‘lishi kerak.'], 400);
}

$origName = (string) ($file['name'] ?? '');
$ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
if (!in_array($ext, ALLOWED_AUDIO_EXTS, true)) {
    sendJson(['ok' => false, 'error' => 'Faqat mp3, m4a, wav, ogg yoki webm fayllari ruxsat etiladi.'], 400);
}

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$detectedMime = $finfo ? (string) finfo_file($finfo, (string) $file['tmp_name']) : 'audio/mpeg';
if ($finfo) {
    finfo_close($finfo);
}

if (!is_dir(MUSIC_DIR)) {
    mkdir(MUSIC_DIR, 0755, true);
}

$safeName = sanitizeFileName($pageSlug . '_' . time() . '.' . $ext);
$destPath = MUSIC_DIR . DIRECTORY_SEPARATOR . $safeName;

if (!move_uploaded_file((string) $file['tmp_name'], $destPath)) {
    sendJson(['ok' => false, 'error' => 'Faylni saqlab bo‘lmadi.'], 500);
}

try {
    $pdo = getDatabase();

    $pageStmt = $pdo->prepare('SELECT id FROM pages WHERE slug = :slug LIMIT 1');
    $pageStmt->execute([':slug' => $pageSlug]);
    $pageRow = $pageStmt->fetch();

    if (!$pageRow) {
        @unlink($destPath);
        sendJson(['ok' => false, 'error' => 'Bunday sahifa bazada topilmadi.'], 404);
    }

    $pageId = (int) $pageRow['id'];
    $trackTitle = $title !== '' ? $title : pathinfo($origName, PATHINFO_FILENAME);

    $pdo->beginTransaction();

    $resetStmt = $pdo->prepare('UPDATE tracks SET is_default = 0 WHERE page_id = :page_id');
    $resetStmt->execute([':page_id' => $pageId]);

    $insertStmt = $pdo->prepare("
        INSERT INTO tracks (page_id, title, file_name, mime_type, file_size_bytes, volume, is_loop, is_default)
        VALUES (:page_id, :title, :file_name, :mime_type, :size, :volume, 1, 1)
    ");
    $insertStmt->execute([
        ':page_id' => $pageId,
        ':title' => $trackTitle,
        ':file_name' => $safeName,
        ':mime_type' => $detectedMime,
        ':size' => $size,
        ':volume' => $volume,
    ]);

    $pdo->commit();

    // Sync static fallback playlist.json for Vite static mode too
    $playlistPath = MUSIC_DIR . DIRECTORY_SEPARATOR . 'playlist.json';
    $playlist = ['page1' => 'page1.m4a', 'page2' => 'page2.m4a', 'tracks' => []];
    if (file_exists($playlistPath)) {
        $decoded = json_decode((string) file_get_contents($playlistPath), true);
        if (is_array($decoded)) {
            $playlist = array_merge($playlist, $decoded);
        }
    }
    $playlist[$pageSlug] = $safeName;
    $playlist['tracks'] = array_values(array_filter([$playlist['page1'] ?? '', $playlist['page2'] ?? '']));
    file_put_contents(
        $playlistPath,
        json_encode($playlist, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT)
    );

    sendJson([
        'ok' => true,
        'message' => 'Musiqa muvaffaqiyatli yuklandi va sahifaga ulandi.',
        'file_name' => $safeName,
        'url' => MUSIC_PUBLIC_PREFIX . rawurlencode($safeName),
        'page_slug' => $pageSlug,
        'title' => $trackTitle,
    ]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendJson([
        'ok' => false,
        'error' => 'Bazaga saqlashda xatolik yuz berdi.',
        'details' => $e->getMessage(),
    ], 500);
}
