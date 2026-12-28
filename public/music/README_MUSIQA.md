# Musiqa papkasi (`public/music/`)

Qo‘shiqlaringizni (`.mp3`, `.wav` yoki `.ogg`) mana shu papkaga tashlang:
`c:\Users\user\Desktop\kitob\public\music\`

Keyin `playlist.json` faylini quyidagicha to‘ldirish mumkin (yoki fayllarni tashlab menga ayting, o‘zim ulab beraman!):

```json
{
  "page1": "vals.mp3",
  "page2": "karusel.mp3",
  "tracks": []
}
```

- **`page1`** — 1-sahifa (Sehrli Qor Shari / vals juftligi) uchun musiqa.
- **`page2`** — 2-sahifa (Qirollik Ot Karuseli) uchun musiqa.
- **`tracks`** — istalgan umumiy qo‘shiqlar ro‘yxati (agar `page1` / `page2` bo‘sh bo‘lsa, shu ro‘yxatdan ijro etiladi).

Agar fayllar bo‘sh bo‘lsa, sahna xatosiz avtomatik ravishda o‘zining sehrli musiqa qutisi kuyini ijro etadi.
