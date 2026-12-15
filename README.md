# HAILSTORM — Katalog Resmi Reseller

Web katalog resmi reseller & pembelian satuan Hailstorm berbasis **Next.js (App Router)**, **Tailwind CSS**, dan **PapaParse** yang ringan, mobile-first, dan siap di-deploy ke **Vercel**.

## Fitur Utama
- **Tanpa Login & Tanpa POS** — langsung tampilkan katalog begitu link dibuka.
- **Sumber Data CSV Jubelio** (`/public/data/katalog.csv`) — otomatis dikelompokkan berdasarkan `Item Group ID`, menampilkan galeri `Image 1`–`Image 5`, pengelompokan **Brand** (`Baju`, `Celana`, `Jaket`, `Hoodie`, `Accessories`, `Topi`) & **Band**, serta total stok gudang utama (`Stok di gudang utama tersedia {totalStock} Pcs`).
- **Scan QR Code Hangtag** (`qr-scanner`) — kamera belakang dengan zoom `1x / 2x` + tombol cadangan jepret foto untuk langsung membuka produk & size sesuai SKU.
- **Order Cepat via WhatsApp** — tersedia link langsung ke:
  - Admin Reseller / Wholesale: `0823-1777-7741`
  - Admin Pembelian Satuan: `0823-1777-7710`

## Cara Update Data Katalog
1. Ganti file `public/data/katalog.csv` (export Jubelio) dan/atau `public/data/barcode.csv` (daftar kode barcode per SKU/size).
2. Commit & push ke branch `main` di GitHub — Vercel akan otomatis rebuild dan memperbarui katalog.

## Konfigurasi Nomor WhatsApp
Ubah langsung di `src/config/site.ts` atau set Environment Variables di dashboard Vercel:
```env
NEXT_PUBLIC_WHATSAPP_RESELLER=6282317777741
NEXT_PUBLIC_WHATSAPP_RETAIL=6282317777710
```

## Menjalankan Lokal
```bash
npm install
npm run dev
```
