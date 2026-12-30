# FlipPlay Laravel 12 REST API — Demo Modul 5

Pengembangan lanjutan dari API FlipPlay (Modul 4) dengan menambahkan **Autentikasi JWT**, **Middleware & Proteksi Route**, **Otorisasi Berbasis Role (RBAC)**, fitur **Creator Studio**, dan **File Upload** pada disk `public`.

## Persyaratan

- PHP 8.2 atau 8.3+
- Composer 2
- MySQL 8+ (Laragon / XAMPP)
- Ekstensi PHP: `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `tokenizer`, `ctype`, `xml`, `curl`, `gd`
- Postman untuk pengujian endpoint

## Instalasi Lokal (Windows / Laragon / XAMPP)

1. Pastikan MySQL aktif dan buat database `flipplay_db`.
2. Buka terminal di folder `api/`.
3. Salin `.env.example` menjadi `.env` lalu sesuaikan kredensial database (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).
4. Jalankan perintah berikut secara berurutan:

```bash
composer install
php artisan key:generate
php artisan jwt:secret
php artisan storage:link
php artisan migrate:fresh --seed
php artisan serve
```

API berjalan pada `http://127.0.0.1:8000` dengan prefix `/api`.

> Jika ingin menjalankan seeder akun creator secara terpisah: `php artisan db:seed --class=CreatorSeeder`

## Akun Demo Setelah Seeding

| Nama | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| FlipPlay Creator | `creator@flipplay.test` | `password` | `creator` |
| Alice | `alice@flipplay.test` | `password` | `user` |
| Bima | `bima@flipplay.test` | `password` | `user` |
| Citra | `citra@flipplay.test` | `password` | `user` |

Akun baru yang didaftarkan lewat `POST /api/auth/register` selalu mendapatkan role default `user`. Field `role` sengaja tidak dimasukkan ke `$fillable` pada model `User` dan tidak dibaca di `AuthController@register`.

## Daftar Endpoint

### 1. Public Routes (Tanpa Token)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Registrasi akun baru (role otomatis `user`) |
| `POST` | `/api/auth/login` | Login dan mendapatkan JWT Bearer Token |
| `GET` | `/api/media` | Katalog media publik (`?search=`, `?type=`) |
| `GET` | `/api/media/{media}` | Detail media publik beserta `file_url` |

### 2. Protected Routes (`auth:api` — Semua User Login)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Logout dan mem-blacklist token JWT |
| `GET` | `/api/users` | Daftar pengguna |
| `GET` | `/api/users/{user}` | Detail pengguna beserta koleksi medianya |
| `POST` | `/api/users/{user}/collection` | Tambah media ke koleksi (`attach`) |
| `DELETE` | `/api/users/{user}/collection/{media}` | Hapus media dari koleksi (`detach`) |

### 3. Creator Studio (`auth:api` + `role:creator`)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/creator/media` | Daftar konten di Creator Studio |
| `GET` | `/api/creator/media/{media}` | Detail konten di Creator Studio |
| `POST` | `/api/creator/media` | Tambah konten baru + upload gambar (`form-data`, key `file_path`) |
| `PATCH` | `/api/creator/media/{media}` | Update konten + ganti gambar (di Postman gunakan `POST` + `_method=PATCH` pada `form-data`) |
| `DELETE` | `/api/creator/media/{media}` | Hapus konten beserta file gambar di `storage/app/public/media` |

## Pengujian Postman

Import file `postman/FlipPlay_Modul_5.postman_collection.json` ke Postman. Collection sudah dikelompokkan menjadi 4 folder lengkap dengan skrip otomatis penyimpan `user_token`, `creator_token`, dan `creator_media_id`:

1. **01. Auth (JWT)** — Register (termasuk uji coba sisipkan `"role": "creator"`), Login User, Login Creator, Get Me, Get Me tanpa token (401), Logout, dan uji pakai token setelah logout (401).
2. **02. Public Catalog** — Akses `GET /api/media` dan detail media tanpa token (200).
3. **03. Protected User & Collection** — Uji tanpa token (401), akses dengan token (200), attach, attach duplikat (409), dan detach.
4. **04. Creator Studio (RBAC & File Upload)** — Uji akses Creator Studio memakai token `user` (403 Forbidden), CRUD lengkap memakai token `creator` termasuk upload thumbnail (`form-data` key `file_path`), validasi file invalid (422), update dengan `_method=PATCH`, dan delete.

Untuk melihat hasil file upload di browser, buka URL yang dikembalikan pada field `data.file_url` (format `http://127.0.0.1:8000/storage/media/...`).
