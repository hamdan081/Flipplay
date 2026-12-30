# FlipPlay — Katalog Hiburan Anime, Drama Asia & Manga

Proyek Praktikum Pemrograman Web — Laboratorium Informatika Universitas Muhammadiyah Malang (Modul 1–6).

## Deskripsi Proyek

**FlipPlay** adalah platform katalog hiburan digital yang menggabungkan **Anime**, **Drama Asia**, dan **Manga** dalam satu antarmuka bertema gelap yang responsif. Pengguna dapat menjelajahi katalog dari REST API publik (Kitsu, Jikan, TVmaze) melalui fitur **The Vibe Grid**, sekaligus melihat koleksi konten milik FlipPlay sendiri yang disimpan di database MySQL melalui **Laravel REST API**.

Proyek dikembangkan bertahap selama satu semester:

| Modul | Materi | Hasil pada FlipPlay |
|---|---|---|
| 1 | HTML, CSS & Tailwind CSS | Layout homepage, navbar, hero, footer responsif |
| 2 | JavaScript DOM & Fetch API | **The Vibe Grid**: pencarian real-time, filter Aura, pagination, loading/error state, data cadangan offline |
| 3 | PHP OOP | Prototype backend CLI (`backend/`): class `Media`, `Anime`, `Manga`, `DramaAsia`, `User`, `Library` |
| 4 | Laravel REST API & Database | CRUD media, relasi koleksi user–media, validasi, pagination |
| 5 | JWT, Middleware & File Upload | Login JWT, role `user`/`creator`, Creator Studio, upload gambar |
| 6 | Integrasi Frontend & Dokumentasi | Frontend terhubung ke API: login, route guard, CRUD + upload, penanganan 401/403/422 |

## Teknologi

- **Frontend:** HTML5, Tailwind CSS v4, JavaScript murni (`fetch`, `FormData`, `localStorage`)
- **Backend:** PHP 8.2+, Laravel 12
- **Database:** MySQL 8
- **Autentikasi:** JWT (`php-open-source-saver/jwt-auth`) + middleware role (`role:creator`)
- **API eksternal:** Kitsu, Jikan v4, TVmaze
- **Tools:** Laragon, Composer, Node.js/NPM, Postman

## Struktur Folder

```
├── api/                      # Backend Laravel 12 REST API
│   ├── app/Http/Controllers/ # AuthController, MediaController, UserController, UserCollectionController
│   ├── app/Http/Middleware/  # CheckRole (role:creator)
│   ├── database/             # Migration & seeder (akun demo + data awal)
│   ├── routes/api.php        # Definisi seluruh endpoint
│   ├── postman/              # Postman Collection Modul 4, 5, dan 6
│   ├── .env.example          # Template konfigurasi environment
│   └── README_MODUL6.md      # Dokumentasi detail endpoint API
├── src/                      # Frontend (dibuka lewat http://localhost:3000)
│   ├── index.html            # Homepage: Hero, Trending, Koleksi FlipPlay, The Vibe Grid
│   ├── vibe-grid.html        # Halaman khusus The Vibe Grid
│   ├── login.html / register.html
│   ├── creator-studio.html   # Dashboard CRUD konten (khusus role creator)
│   ├── css/                  # main.css (sumber) & output.css (hasil build Tailwind)
│   ├── data/                 # Data cadangan offline (JSON)
│   └── js/
│       ├── config.js         # Base URL API terpusat
│       ├── api.js            # Fungsi apiFetch() terpusat (token, JSON/FormData, 401)
│       ├── home-auth.js      # Navbar sesuai role + katalog dari Laravel API
│       ├── login.js / register.js / creator.js
│       ├── main.js           # Hero slider & Trending
│       └── vibe-grid.js      # Logika The Vibe Grid
├── backend/                  # Prototype PHP OOP berbasis CLI (Modul 3)
└── package.json              # Script Tailwind & server frontend
```

---

## Instalasi & Konfigurasi

### Prasyarat

- [Laragon](https://laragon.org/) (atau XAMPP) dengan **PHP ≥ 8.2** dan **MySQL**
- [Composer](https://getcomposer.org/)
- [Node.js](https://nodejs.org/) & NPM
- Ekstensi PHP: `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`, `curl`

### 1. Clone Repository

```bash
git clone <URL_REPOSITORY_INI>
cd <nama-folder-repository>
```

### 2. Buat Database

Buka Laragon → **Start All**, lalu buat database kosong melalui HeidiSQL / phpMyAdmin:

```sql
CREATE DATABASE flipplay_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Konfigurasi Backend (folder `api/`)

```bash
cd api
composer install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan storage:link
php artisan migrate --seed
```

Sesuaikan isi `api/.env` bila konfigurasi MySQL berbeda:

```env
DB_DATABASE=flipplay_db
DB_USERNAME=root
DB_PASSWORD=
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

> Setelah mengubah `.env`, jalankan `php artisan config:clear`.

### 4. Konfigurasi Frontend (folder utama)

```bash
npm install
```

Base URL API diatur di satu tempat, yaitu `src/js/config.js`:

```js
window.FLIPPLAY_CONFIG = Object.freeze({ API_BASE_URL: 'http://127.0.0.1:8000/api' });
```

---

## Menjalankan Proyek

Gunakan **dua terminal** yang berjalan bersamaan.

**Terminal 1 — Backend Laravel**

```bash
cd api
php artisan serve --host=127.0.0.1 --port=8000
```

**Terminal 2 — Frontend**

```bash
npm run serve
```

| Layanan | URL |
|---|---|
| Frontend FlipPlay | http://localhost:3000 |
| Creator Studio | http://localhost:3000/creator-studio.html |
| REST API | http://127.0.0.1:8000/api |
| File upload | http://127.0.0.1:8000/storage/media/{nama_file} |

> Jangan membuka file HTML dengan klik dua kali (`file:///`), karena `fetch` dan CORS memerlukan HTTP server.
> Untuk mengubah tampilan Tailwind, jalankan `npm run dev` (watch) atau `npm run build`.
> Prototype PHP OOP Modul 3 dapat dijalankan dengan `php backend/index.php`.

### Akun Demo (dibuat otomatis oleh seeder)

| Role | Email | Password |
|---|---|---|
| Creator | `creator@flipplay.test` | `password` |
| User | `alice@flipplay.test` | `password` |
| User | `bima@flipplay.test` | `password` |
| User | `citra@flipplay.test` | `password` |

Akun yang dibuat melalui halaman **Register** selalu mendapat role `user`.

---

## Fitur & Cara Penggunaan

### 1. Homepage — Hero Spotlight & Trending
- **Hero Spotlight:** slider otomatis (7 detik) berisi sorotan Anime, Drama Asia, dan Manga. Gunakan tombol ❮ ❯ atau titik navigasi untuk berpindah slide; klik **Lihat Detail** untuk membuka popup informasi, atau **Jelajahi** untuk langsung menuju tab terkait di The Vibe Grid.
- **Sedang Banyak Ditonton:** rak horizontal judul populer. Geser dengan tombol ❮ ❯, klik kartu untuk melihat detail.

### 2. The Vibe Grid — Penjelajahan Katalog API Publik
Terletak di homepage (bagian **Jelajahi**) dan halaman `vibe-grid.html`.
- **Tab media:** pilih **Anime** (Kitsu/Jikan), **Manga** (Kitsu/Jikan), atau **Drama Asia** (TVmaze).
- **Pencarian real-time:** ketik judul pada kolom pencarian; hasil diambil langsung dari API setelah jeda 500 ms (debounce). Klik ✕ untuk menghapus pencarian.
- **Filter Aura:** pilih kategori suasana, misalnya *High Energy*, *Melancholy*, *Binge Mode* (Anime), *Completed* (Manga), atau *Romance* (Drama).
- **Muat Lebih Banyak:** klik tombol di bawah grid untuk memuat halaman berikutnya dari API.
- **Detail media:** klik kartu untuk membuka popup berisi poster, skor, genre, status, dan sinopsis.
- **Pengaturan data:** buka menu *Pengaturan data* untuk berganti sumber API (Kitsu ↔ Jikan), mensimulasikan error, atau me-refresh data.
- **Loading, error & fallback:** selama memuat tampil skeleton/spinner; jika API gagal, tampil pesan error dengan tombol **Coba Lagi** atau **Gunakan Data Cadangan** (JSON lokal).

### 3. Registrasi & Login (JWT)
1. Klik **Daftar** → isi nama, email, password (min. 6 karakter), dan konfirmasi password → **Buat Akun**.
2. Klik **Login** → masukkan email dan password → **Masuk ke FlipPlay**.
3. Setelah login, token JWT, role, dan data user disimpan di Local Storage (`flipplay_token`, `flipplay_role`, `flipplay_user`) dan dikirim otomatis sebagai `Authorization: Bearer <token>` pada setiap request ke route terproteksi.
4. Kesalahan input ditampilkan di bawah masing-masing kolom (validasi 422); email/password salah ditampilkan sebagai pesan error.

### 4. Navigasi Berdasarkan Role & Route Guard
- Role **user**: navbar hanya menampilkan sapaan dan tombol **Logout**; menu Creator Studio disembunyikan.
- Role **creator**: tombol **Creator Studio** tampil di navbar.
- Membuka `creator-studio.html` tanpa login akan dialihkan ke halaman login; membukanya sebagai role user menampilkan pesan **Akses ditolak (403)** lalu dialihkan ke homepage.

### 5. Koleksi FlipPlay (Katalog dari Database)
- Section **Koleksi FlipPlay** di homepage menampilkan konten dari `GET /api/media` (tanpa login), urut dari yang terbaru.
- Klik **Muat Ulang Katalog** untuk mengambil data terbaru; klik kartu untuk melihat detail beserta URL cover hasil upload.

### 6. Creator Studio (khusus role creator)
Login sebagai `creator@flipplay.test`, lalu klik **Creator Studio**.
- **Tambah konten:** isi Judul dan Jenis (wajib), serta Genre, Tahun Rilis, Rating (0–10), Image URL, dan Sinopsis (opsional) → **Simpan Konten**.
- **Upload cover:** pilih gambar JPG/PNG/WEBP (maks. 10 MB) pada kolom *Cover / Gambar*; pratinjau langsung tampil. Data dikirim menggunakan `FormData`.
- **Lihat file upload:** setelah tersimpan, klik **Lihat file upload ↗** pada tabel untuk membuka gambar dari URL API.
- **Edit konten:** klik **Edit** pada tabel → ubah data atau ganti cover → **Simpan Perubahan** (dikirim sebagai `POST` + `_method=PATCH`).
- **Hapus konten:** klik **Hapus** → konfirmasi. Data dan file cover ikut terhapus.
- **Validasi:** judul kosong, judul duplikat, rating di luar 0–10, atau file bukan gambar akan menampilkan pesan error di bawah kolom terkait.
- Selama proses berlangsung, tombol menampilkan status (*Menyimpan…*, *Memuat…*, *Menghapus…*) dan dinonaktifkan untuk mencegah pengiriman ganda.

### 7. Sesi Berakhir & Logout
- Jika token kedaluwarsa (60 menit), tidak valid, atau dihapus dari Local Storage, request berikutnya mendapat **401** dan pengguna otomatis dikembalikan ke halaman login dengan pesan *"Sesi berakhir atau token tidak valid. Silakan login kembali."*
- Klik **Logout** untuk memanggil `POST /api/auth/logout` (token dimasukkan ke blacklist server) dan menghapus data sesi dari Local Storage. Token lama tidak dapat digunakan lagi.

### 8. Koleksi Pengguna (API)
Pengguna yang login dapat menambah atau menghapus media dari koleksinya melalui endpoint `POST /api/users/{user}/collection` dan `DELETE /api/users/{user}/collection/{media}` (dapat diuji melalui Postman Collection Modul 5).

---

## Dokumentasi Endpoint API

Detail parameter dan contoh respons tersedia di [`api/README_MODUL6.md`](./api/README_MODUL6.md).

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Tidak | Publik | Registrasi akun baru (role otomatis `user`) |
| `POST` | `/api/auth/login` | Tidak | Publik | Login, mengembalikan token JWT |
| `GET` | `/api/auth/me` | Bearer | user, creator | Profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Bearer | user, creator | Logout dan blacklist token |
| `GET` | `/api/media` | Tidak | Publik | Daftar media (`?search=`, `?type=`, `?per_page=`) |
| `GET` | `/api/media/{id}` | Tidak | Publik | Detail media beserta `file_url` |
| `GET` | `/api/users` | Bearer | user, creator | Daftar pengguna |
| `GET` | `/api/users/{id}` | Bearer | user, creator | Detail pengguna beserta koleksinya |
| `POST` | `/api/users/{id}/collection` | Bearer | user, creator | Tambah media ke koleksi |
| `DELETE` | `/api/users/{id}/collection/{media}` | Bearer | user, creator | Hapus media dari koleksi |
| `GET` | `/api/creator/media` | Bearer | creator | Daftar konten Creator Studio |
| `GET` | `/api/creator/media/{id}` | Bearer | creator | Detail konten |
| `POST` | `/api/creator/media` | Bearer | creator | Tambah konten + upload `file_path` (multipart) |
| `POST` + `_method=PATCH` | `/api/creator/media/{id}` | Bearer | creator | Ubah konten + ganti cover |
| `DELETE` | `/api/creator/media/{id}` | Bearer | creator | Hapus konten dan file cover |

Kode status umum: `401` token tidak ada/tidak valid, `403` role tidak berhak, `404` data tidak ditemukan, `409` media sudah ada di koleksi, `422` validasi gagal.

## Pengujian dengan Postman

1. Import `api/postman/FlipPlay_Modul_6.postman_collection.json` ke Postman.
2. Pastikan variabel collection `baseUrl` = `http://127.0.0.1:8000/api`.
3. Jalankan **Login User** dan **Login Creator** — token tersimpan otomatis ke `user_token` dan `creator_token`.
4. Jalankan folder lain secara berurutan untuk menguji katalog publik, akses 401/403, validasi 422, CRUD + upload (pilih file pada key `file_path`), serta penolakan token setelah logout.

Collection Modul 4 dan Modul 5 juga tersedia di folder `api/postman/`.

## Troubleshooting

| Masalah | Solusi |
|---|---|
| `Failed to fetch` / katalog tidak tampil | Pastikan backend berjalan di port 8000, frontend dibuka dari `http://localhost:3000`, dan origin terdaftar di `CORS_ALLOWED_ORIGINS`. Jalankan `php artisan config:clear`. |
| Gambar upload `404` | Jalankan ulang `php artisan storage:link` di folder `api/` (hapus dulu `api/public/storage` jika sudah ada dari komputer lain). |
| `SQLSTATE[HY000] [1049] Unknown database` | Database `flipplay_db` belum dibuat. |
| `php.exe` diblokir Windows (Application Control) | Gunakan versi PHP lain dari folder `C:\laragon\bin\php\` atau ganti versi PHP melalui menu Laragon. |
| Selalu `401 Unauthorized` | Token kedaluwarsa atau sudah logout. Login ulang. |
| Update gambar dengan `PATCH` gagal | Kirim sebagai `POST` dengan field `_method=PATCH` (PHP tidak mem-parsing multipart pada PATCH/PUT). |
