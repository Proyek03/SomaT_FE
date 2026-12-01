# SomaT_FE — Frontend Web UI Antarmuka Diagnosa

Antarmuka web interaktif aplikasi **SomaT** yang dirancang dengan pendekatan **Zero-Build (Vanilla JS)** dan styling modern menggunakan **Tailwind CSS**, Google Fonts (*Plus Jakarta Sans* & *JetBrains Mono*), serta *Material Symbols*.

---

## Struktur Direktori

```text
SomaT_FE/
├── css/
│   └── style.css               # Kustomisasi styling, animasi, dan penanda bounding box
├── js/
│   ├── ui_common.js            # Modul reusable visualisasi (BBox, Bento, Chips, Table, Tabs, Donut)
│   ├── predict.js              # Controller halaman diagnosa (Upload, Progress, Prediksi)
│   ├── detail.js               # Controller halaman detail riwayat & On-demand Grad-CAM
│   ├── history.js              # Controller halaman daftar riwayat diagnosa
│   ├── auth.js                 # Handler form login & registrasi
│   └── config.js               # Pengaturan konfigurasi API base URL & token JWT
├── index.html                  # Halaman utama aplikasi (Dashboard diagnosa kanopi tomat)
├── detail.html                 # Halaman inspeksi detail riwayat diagnosa (?id=...)
├── history.html                # Halaman tabel riwayat diagnosa pengguna
├── login.html                  # Halaman masuk akun
├── register.html               # Halaman pendaftaran akun baru
└── README.md                   # Dokumentasi teknis
```

---

## Fitur Utama Antarmuka

1. **Dashboard Metrik Bento**:
   * Ringkasan cepat kondisi tanaman kanopi: status dominan, persentase keandalan (*reliability score*), visualisasi SVG donut chart, dan total helai daun terdeteksi.
2. **Interactive Bounding Box Overlay**:
   * Penandaan kotak deteksi daun pada citra dengan scaling adaptif.
   * Pewarnaan berbasis status reliabilitas: **Hijau** (Tervalidasi & Konsisten), **Kuning/Oranye** (Perlu Ditinjau/Tidak Konsisten), atau **Abu-abu** (Kualitas Rendah).
   * Interaksi dua arah: mengklik kotak bounding box pada gambar langsung menyorot baris tabel dan chip daun yang bersangkutan.
3. **Tri-Panel Visual Inspection**:
   * **Tab 1 — Raw Crop**: Menampilkan potongan asli helai daun dari kanopi tanaman.
   * **Tab 2 — IACE Enhanced**: Menampilkan hasil perbaikan kontras CLAHE dan nilai adaptasi Gamma ($\gamma$).
   * **Tab 3 — Grad-CAM Heatmap**: Menampilkan visualisasi peta atensi jaringan syaraf tiruan (*Deep Learning Attention Map*) pada area lesi bercak daun.
4. **Manajemen Riwayat & Autentikasi**:
   * Login berbasis JWT Bearer Token dengan penyimpanan aman pada `localStorage`.
   * Akses riwayat lengkap setiap diagnosa masa lalu beserta inspeksi visual ulang helai per helai.

---

## Cara Menjalankan

Frontend ini bersifat **Zero-Build** (tidak membutuhkan `npm install` atau bundler seperti Webpack/Vite).

### Pilihan 1: Disajikan Otomatis oleh Backend (Direkomendasikan)
Saat Anda menjalankan backend Go (`SomaT_BE`), server langsung menyajikan frontend pada:
**`http://localhost:3000`**

### Pilihan 2: Dijalankan Mandiri via Local HTTP Server
Jika ingin menjalankan frontend terpisah pada port lain (misal untuk pengujian UI murni):
```powershell
cd SomaT_FE
python -m http.server 5500
```
Buka browser di **`http://localhost:5500`**. File `js/config.js` secara cerdas akan mendeteksi port dan mengarahkan panggilan API secara otomatis ke Backend Go di `http://127.0.0.1:3000`.
