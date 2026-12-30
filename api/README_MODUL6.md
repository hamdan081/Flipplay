# Dokumentasi Endpoint API FlipPlay — Modul 6

Base URL API Lokal: `http://127.0.0.1:8000/api`  
Header Standar: `Accept: application/json`  
Autentikasi Protected Route: `Authorization: Bearer <jwt_token>`

## 1. Autentikasi JWT (`/api/auth/*`)

| Method | Endpoint | Auth | Role | Body / Parameter | Respons Sukses | Respons Error |
|---|---|---|---|---|---|---|
| `POST` | `/api/auth/register` | Tidak | Publik | JSON: `name` (req), `email` (req, unique), `password` (req, min:6) | `201 Created` (`message`, `user` dengan `role: "user"`) | `422 Unprocessable Content` (`errors`) |
| `POST` | `/api/auth/login` | Tidak | Publik | JSON: `email`, `password` | `200 OK` (`token`, `token_type: "bearer"`, `expires_in`, `user`) | `401 Unauthorized` / `422` |
| `GET` | `/api/auth/me` | Bearer | `user`, `creator` | — | `200 OK` (`user`) | `401 Unauthorized` |
| `POST` | `/api/auth/logout` | Bearer | `user`, `creator` | — | `200 OK` (token masuk blacklist JWT) | `401 Unauthorized` |

## 2. Katalog Publik (`/api/media`)

| Method | Endpoint | Auth | Role | Query Parameter | Respons Sukses | Respons Error |
|---|---|---|---|---|---|---|
| `GET` | `/api/media` | Tidak | Publik | `search` (opsional), `type` (`anime`/`drama`/`manga`), `per_page` (default `12`, maks `100`), `page` | `200 OK` (`data[]`, `links`, `meta`) | — |
| `GET` | `/api/media/{media}` | Tidak | Publik | Path `{media}` = ID media | `200 OK` (`data` termasuk `file_url`) | `404 Not Found` |

## 3. Creator Studio (`/api/creator/media`)

Seluruh endpoint di bawah wajib menyertakan `Authorization: Bearer <creator_token>` dari akun dengan `role = creator`.

| Method | Endpoint | Auth | Role | Body / FormData | Respons Sukses | Respons Error |
|---|---|---|---|---|---|---|
| `GET` | `/api/creator/media` | Bearer | `creator` | Query: `search`, `type`, `per_page` | `200 OK` (`data[]`, `meta`) | `401`, `403` |
| `GET` | `/api/creator/media/{media}` | Bearer | `creator` | Path `{media}` = ID media | `200 OK` (`data`) | `401`, `403`, `404` |
| `POST` | `/api/creator/media` | Bearer | `creator` | `multipart/form-data`: `title` (req, unique), `type` (req: `anime`/`drama`/`manga`), `genre`, `release_year` (1900–2100), `rating` (0–10), `synopsis`, `image_url`, `file_path` (JPG/JPEG/PNG/WEBP ≤ 10 MB) | `201 Created` (`data` beserta `file_path` & `file_url`) | `401`, `403`, `422` |
| `POST` + `_method=PATCH` *(atau `PATCH` JSON)* | `/api/creator/media/{media}` | Bearer | `creator` | `multipart/form-data` dengan field `_method=PATCH` + field yang diubah (termasuk `file_path` baru bila mengganti gambar) | `200 OK` (`data` terbaru; file lama otomatis dihapus bila diganti) | `401`, `403`, `404`, `422` |
| `DELETE` | `/api/creator/media/{media}` | Bearer | `creator` | — | `200 OK` (`message`; file gambar di `storage/app/public/media` ikut dihapus) | `401`, `403`, `404` |

## 4. Koleksi Pengguna (`/api/users/*`)

| Method | Endpoint | Auth | Role | Body / Parameter | Respons Sukses | Respons Error |
|---|---|---|---|---|---|---|
| `GET` | `/api/users` | Bearer | `user`, `creator` | — | `200 OK` (`data[]` dengan `media_count`) | `401` |
| `GET` | `/api/users/{user}` | Bearer | `user`, `creator` | Path `{user}` = ID user | `200 OK` (`data` beserta relasi `media`) | `401`, `404` |
| `POST` | `/api/users/{user}/collection` | Bearer | `user`, `creator` | JSON: `media_id` | `200 OK` (attach relasi pivot) | `401`, `409 Conflict`, `422` |
| `DELETE` | `/api/users/{user}/collection/{media}` | Bearer | `user`, `creator` | Path `{user}`, `{media}` | `200 OK` (detach relasi pivot) | `401`, `404` |
