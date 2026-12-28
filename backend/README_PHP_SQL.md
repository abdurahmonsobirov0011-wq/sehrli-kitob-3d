# PHP + SQL Backend (`backend/`)

Bu papka **Sehrli Kitob** loyihasi uchun **PHP + SQL (MySQL yoki SQLite)** backendini o‘z ichiga oladi.

## Fayllar
- `schema.sql` — MySQL / MariaDB bazasi uchun jadvallar va boshlang‘ich ma’lumotlar (`pages`, `tracks`).
- `schema_sqlite.sql` — SQLite uchun sxema (MySQL serversiz ham avtomatik yaratiladi).
- `config.php` — PDO ulanishi (avval MySQL o‘zgaruvchilari tekshiriladi, aks holda avtomatik `kitob.sqlite` ishlatiladi).
- `api/tracks.php` — Har bir sahifa musiqalarini JSON formatda qaytaruvchi API (`GET`).
- `api/upload.php` — Yangi audio fayl (`.mp3`, `.m4a`, `.wav`, `.ogg`, `.webm`) yuklab, sahifaga ulovchi API (`POST`). Yuklangandan keyin `public/music/playlist.json` ham avtomatik yangilanadi.
- `admin.php` — O‘zbekcha musiqa boshqaruv paneli.

## Ishga tushirish

### 1. MySQL bilan (XAMPP / OpenServer / Hosting / cPanel)
1. phpMyAdmin orqali `backend/schema.sql` faylini import qiling.
2. Environment o‘zgaruvchilarini sozlang (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`) yoki `config.php` ichidagi qiymatlarni kiriting.
3. Saytni Apache/Nginx orqali oching:
   - API: `/backend/api/tracks.php`
   - Admin panel: `/backend/admin.php`

### 2. SQLite bilan (o‘rnatishsiz, tez ishga tushirish)
Agar kompyuterda PHP o‘rnatilgan bo‘lsa:
```bash
php -S 127.0.0.1:8080 -t .
```
- Admin panel: `http://127.0.0.1:8080/backend/admin.php`
- API: `http://127.0.0.1:8080/backend/api/tracks.php`
- `kitob.sqlite` fayli birinchi ochilishda avtomatik yaratilib, `page1.m4a` va `page2.m4a` qo‘shiqlari bilan to‘ldiriladi.

Frontend (`src/interaction.js`) avval `./backend/api/tracks.php` ni tekshiradi, agar faqat Vite statik rejimda ishlayotgan bo‘lsa, avtomatik `./music/playlist.json` dan o‘qiydi.
