# Backend FlipPlay — Demo Modul 3

Prototype backend PHP OOP berbasis terminal (CLI), sesuai studi kasus FlipPlay.

## Menjalankan

Dari direktori utama project:

```bash
php backend/index.php
```

Membutuhkan PHP 8.x. Tidak membutuhkan Composer atau database.

## Class

- `Media`: class abstrak induk untuk data media.
- `Anime`, `Manga`, `DramaAsia`: class turunan dari `Media`.
- `User`: menyimpan koleksi media pengguna.
- `Library`: mengelola katalog, pencarian, dan detail media.

Data disimpan dalam array selama program berjalan, sehingga tidak permanen setelah program ditutup.
