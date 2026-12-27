# Ratna Farm — Frontend Web (`FE_V2`)

Aplikasi web e-commerce, pelacakan pesanan, chatbot CS, dan dashboard admin Ratna Farm. Dibangun menggunakan **React 19**, **Vite 8**, **Tailwind CSS 4**, dan **Mapbox GL JS**.

## Prasyarat

- **Node.js** `>= 22.0.0`
- Backend **`BE_V2`** aktif (default `http://localhost:8081`)
- *(Opsional)* **Docker & Docker Compose v2** untuk build & sajikan lewat Nginx

---

## 1. Instalasi & Konfigurasi Environment

```bash
npm install
cp .env.example .env
```

> **Catatan Windows (Vite 8 / Rolldown):** jika `npm run dev` memunculkan error `Cannot find native binding` pada `@rolldown/binding-*`, hapus `node_modules` dan `package-lock.json`, lalu jalankan ulang `npm install`.

Lengkapi file `.env` sesuai variabel yang dibaca di `src/config.js`:

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8081` | URL base backend `BE_V2` yang bisa diakses browser (tanpa trailing slash) |
| `VITE_MAPBOX_TOKEN` | `pk.eyJ1...` | Public token Mapbox untuk peta interaktif & autocomplete alamat |
| `VITE_MAPBOX_STYLE` | `mapbox://styles/mapbox/streets-v12` | Style peta Mapbox |
| `VITE_NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | Fallback geocoding jika `VITE_MAPBOX_TOKEN` kosong |
| `VITE_WA_NOMOR` | `6281525874869` | Nomor WhatsApp CS Ratna Farm (format internasional tanpa `+`) |
| `VITE_WA_TAMPIL` | `+62 815-2587-4869` | Format tampilan nomor WA (otomatis diformat dari `VITE_WA_NOMOR` jika kosong) |
| `VITE_FARM_LAT` | `-6.275313` | Lintang kolam Ratna Farm (pusat peta awal) |
| `VITE_FARM_LNG` | `106.950688` | Bujur kolam Ratna Farm (pusat peta awal) |
| `VITE_QRIS_MERCHANT` | `Ratna Farm` | Nama merchant pada tampilan QRIS |
| `VITE_QRIS_NMID` | *(opsional)* | NMID merchant QRIS |
| `VITE_SIMULASI_PEMBAYARAN` | `true` / `false` | Set `false` saat Midtrans QRIS live aktif di backend |

---

## 2. Cara Menjalankan

### A. Mode Development (Lokal)

```bash
npm run dev
```

Buka `http://localhost:5173`. Server Vite otomatis men-proxy `/api` ke `VITE_API_URL` saat dibuka dari domain remote seperti ngrok.

### B. Akses via ngrok (Tes di HP)

```bash
ngrok http 5173
```

`vite.config.js` sudah mengizinkan host `*.ngrok-free.app` / `*.ngrok-free.dev` dan meneruskan panggilan `/api` secara otomatis ke backend lokal tanpa masalah CORS / Mixed Content.

### C. Build & Preview Produksi

```bash
npm run build
npm run preview
```

Lint kode:

```bash
npm run lint
```

### D. Menjalankan dengan Docker (Nginx Alpine)

```bash
docker compose up -d --build
```

Buka `http://localhost:5173` (port dapat diubah lewat variabel `FE_PORT` di `.env`).

> **Penting:** Variabel `VITE_*` ditanam ke bundle JS/HTML saat tahap build (`vite build`). Setiap kali nilai `.env` diubah, jalankan ulang `docker compose up -d --build` agar perubahan terbaca.

### E. Deploy ke Vercel

1. Hubungkan repo `Ratna-Farm-Frontend` (branch `main`) di Vercel.
2. Framework preset: **Vite**, Build command: `npm run build`, Output directory: `dist`.
3. Isi seluruh variabel `VITE_*` di menu **Project Settings → Environment Variables** (arahkan `VITE_API_URL` ke domain HTTPS backend VPS, dan pastikan `CORS_ORIGIN` di backend mengizinkan domain Vercel Anda).

---

## Rute Halaman Utama

- **Publik & Belanja:** `/` (Beranda), `/produk`, `/produk/:slug`, `/keranjang`, `/checkout`, `/lacak-pesanan`, `/tentang-bioflok`, `/kemitraan`
- **Akun Pelanggan:** `/daftar` (verifikasi OTP WA), `/masuk`, `/lupa-password` (reset via OTP WA), `/riwayat`
- **Panel Admin:** `/admin/login`, `/admin` (Dashboard), `/admin/pesanan`, `/admin/produk` (termasuk upload foto lokal + kompresi otomatis > 3 MB), `/admin/laporan`, `/admin/alert`, `/admin/faq`
