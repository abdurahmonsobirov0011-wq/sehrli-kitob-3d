<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    sendJson(['ok' => true]);
}

try {
    $pdo = getDatabase();

    $stmt = $pdo->query("
        SELECT
            p.page_number,
            p.slug,
            p.title_uz,
            p.scene_type,
            t.id AS track_id,
            t.title AS track_title,
            t.file_name,
            t.mime_type,
            t.file_size_bytes,
            t.volume,
            t.is_loop,
            t.updated_at
        FROM pages p
        LEFT JOIN tracks t
            ON t.page_id = p.id
            AND t.is_default = 1
        WHERE p.is_active = 1
        ORDER BY p.page_number ASC, t.id DESC
    ");

    $rows = $stmt->fetchAll();
    $pages = [];
    $playlistMap = [
        'page1' => '',
        'page2' => '',
        'page3' => '',
        'tracks' => [],
    ];

    foreach ($rows as $row) {
        $slug = (string) $row['slug'];
        if (isset($pages[$slug])) {
            continue;
        }
        $fileName = isset($row['file_name']) && $row['file_name'] !== '' ? basename((string) $row['file_name']) : '';
        $url = $fileName !== '' ? MUSIC_PUBLIC_PREFIX . rawurlencode($fileName) : '';

        if ($fileName !== '' && ($slug === 'page1' || $slug === 'page2' || $slug === 'page3')) {
            $playlistMap[$slug] = $fileName;
            $playlistMap['tracks'][] = $fileName;
        }

        $pages[$slug] = [
            'page_number' => (int) $row['page_number'],
            'slug' => $slug,
            'title_uz' => (string) $row['title_uz'],
            'scene_type' => (string) $row['scene_type'],
            'track' => $fileName !== '' ? [
                'id' => (int) $row['track_id'],
                'title' => (string) $row['track_title'],
                'file_name' => $fileName,
                'url' => $url,
                'mime_type' => (string) $row['mime_type'],
                'file_size_bytes' => (int) $row['file_size_bytes'],
                'volume' => (float) $row['volume'],
                'is_loop' => (bool) $row['is_loop'],
            ] : null,
        ];
    }

    sendJson([
        'ok' => true,
        'page1' => $playlistMap['page1'],
        'page2' => $playlistMap['page2'],
        'page3' => $playlistMap['page3'],
        'tracks' => $playlistMap['tracks'],
        'pages' => array_values($pages),
    ]);
} catch (Throwable $e) {
    sendJson([
        'ok' => false,
        'error' => 'Ma\'lumotlar bazasidan o\'qishda xatolik yuz berdi.',
        'details' => $e->getMessage(),
    ], 500);
}
