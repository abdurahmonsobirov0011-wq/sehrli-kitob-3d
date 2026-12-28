<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getDatabase();
$pages = $pdo->query("
    SELECT
        p.page_number,
        p.slug,
        p.title_uz,
        t.title AS track_title,
        t.file_name,
        t.volume,
        t.file_size_bytes
    FROM pages p
    LEFT JOIN tracks t ON t.page_id = p.id AND t.is_default = 1
    ORDER BY p.page_number ASC
")->fetchAll();
?>
<!doctype html>
<html lang="uz">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sehrli Kitob — Musiqa Boshqaruv Paneli (PHP + SQL)</title>
    <style>
      body {
        margin: 0;
        padding: 28px 16px;
        font-family: 'Segoe UI', system-ui, sans-serif;
        background: radial-gradient(circle at top, #1b0f32 0%, #070412 65%);
        color: #f6eedb;
        min-height: 100vh;
      }
      .wrap {
        max-width: 780px;
        margin: 0 auto;
      }
      h1 {
        color: #f4d88c;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
      }
      .sub {
        color: rgba(246, 238, 219, 0.7);
        margin-bottom: 24px;
      }
      .card {
        background: rgba(18, 12, 28, 0.85);
        border: 1px solid rgba(212, 168, 79, 0.3);
        border-radius: 16px;
        padding: 20px;
        margin-bottom: 18px;
      }
      .card h2 {
        margin: 0 0 8px;
        color: #f4d88c;
        font-size: 1.1rem;
      }
      .meta {
        font-size: 0.9rem;
        color: rgba(246, 238, 219, 0.75);
        margin-bottom: 10px;
      }
      audio {
        width: 100%;
        margin: 8px 0 14px;
      }
      form {
        display: grid;
        gap: 10px;
        grid-template-columns: 1fr 1fr auto;
        align-items: end;
      }
      label {
        display: block;
        font-size: 0.8rem;
        color: #f4d88c;
        margin-bottom: 4px;
      }
      input[type='text'],
      input[type='file'] {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid rgba(212, 168, 79, 0.35);
        background: rgba(5, 3, 12, 0.8);
        color: #f6eedb;
      }
      button {
        padding: 9px 18px;
        border-radius: 9px;
        border: 1px solid #f4d88c;
        background: linear-gradient(135deg, #c99d45, #72182a);
        color: #fff6dc;
        font-weight: 600;
        cursor: pointer;
      }
      #status {
        margin: 12px 0 0;
        font-size: 0.92rem;
        color: #9de8b0;
      }
      @media (max-width: 680px) {
        form {
          grid-template-columns: 1fr;
        }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <h1>Sehrli Kitob — Musiqa Admin Paneli</h1>
      <p class="sub">PHP + SQL (MySQL / SQLite) orqali har bir sahifa musiqasini boshqarish va yuklash.</p>

      <?php foreach ($pages as $row): ?>
        <div class="card">
          <h2><?= htmlspecialchars((string) $row['title_uz'], ENT_QUOTES, 'UTF-8') ?></h2>
          <div class="meta">
            Hozirgi qo‘shiq:
            <strong><?= htmlspecialchars((string) ($row['track_title'] ?: 'Mavjud emas'), ENT_QUOTES, 'UTF-8') ?></strong>
            <?php if (!empty($row['file_name'])): ?>
              (<?= htmlspecialchars((string) $row['file_name'], ENT_QUOTES, 'UTF-8') ?>,
              <?= number_format(((int) $row['file_size_bytes']) / 1048576, 2) ?> MB)
            <?php endif; ?>
          </div>

          <?php if (!empty($row['file_name'])): ?>
            <audio controls preload="metadata" src="../public/music/<?= rawurlencode((string) $row['file_name']) ?>"></audio>
          <?php endif; ?>

          <form class="upload-form" data-slug="<?= htmlspecialchars((string) $row['slug'], ENT_QUOTES, 'UTF-8') ?>">
            <div>
              <label>Qo‘shiq nomi</label>
              <input type="text" name="title" placeholder="Masalan: Sehrli vals" />
            </div>
            <div>
              <label>Audio fayl (mp3, m4a, wav, ogg)</label>
              <input type="file" name="audio" accept=".mp3,.m4a,.wav,.ogg,.webm,audio/*" required />
            </div>
            <button type="submit">Yuklash</button>
          </form>
        </div>
      <?php endforeach; ?>

      <div id="status" role="status"></div>
    </div>

    <script>
      const statusEl = document.getElementById('status');
      document.querySelectorAll('.upload-form').forEach((form) => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const data = new FormData(form);
          data.append('page_slug', form.dataset.slug);
          statusEl.style.color = '#f4d88c';
          statusEl.textContent = 'Yuklanmoqda...';
          try {
            const res = await fetch('./api/upload.php', { method: 'POST', body: data });
            const json = await res.json();
            if (!res.ok || !json.ok) {
              throw new Error(json.error || 'Xatolik yuz berdi');
            }
            statusEl.style.color = '#9de8b0';
            statusEl.textContent = json.message + ' (' + json.file_name + ')';
            setTimeout(() => location.reload(), 900);
          } catch (err) {
            statusEl.style.color = '#ff8b8b';
            statusEl.textContent = 'Xatolik: ' + err.message;
          }
        });
      });
    </script>
  </body>
</html>
