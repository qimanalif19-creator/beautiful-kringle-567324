# Website Resmi DPW PKS Provinsi Sulawesi Barat (Multi-Page + Admin CRUD)

Paket website statis multi-halaman lengkap untuk **Dewan Pengurus Wilayah Partai Keadilan Sejahtera (DPW PKS) Provinsi Sulawesi Barat** beserta **Dashboard Admin CRUD (`admin.html`)** yang berjalan langsung di browser (mendukung mode offline `file://` maupun hosting web).

## Struktur Folder (40 Halaman HTML + 29 Aset Visual)

```text
dpw-pks-sulbar/
├── index.html                  # Beranda utama
├── admin.html                  # Dashboard Admin CRUD (kelola seluruh konten)
├── pencarian.html              # Pencarian lintas berita, program, DPD & publikasi
├── README.md                   # Panduan penggunaan & deployment
├── assets/
│   ├── css/
│   │   ├── style.css           # Design system publik (#FF5001, #101920, #0F6B46)
│   │   └── admin.css           # Gaya dashboard Admin CRUD
│   ├── js/
│   │   ├── data.js             # Basis data awal (mudah diekspor ulang dari admin.html)
│   │   ├── core.js             # Header/footer, localStorage, path relatif, lightbox, YouTube
│   │   ├── pages.js            # Perender konten untuk tiap jenis halaman publik
│   │   └── admin.js            # Mesin CRUD penuh, upload gambar lokal, ekspor data.js & JSON
│   └── img/                    # 4 logo/favicon PNG resmi + 25 ilustrasi/avatar SVG
│       └── berita/             # Folder opsional untuk menyimpan file foto berita lokal (ringan)
├── profil/                     # 7 halaman (Tentang, Sejarah, Visi-Misi, Struktur, Fraksi, DPD, Detail DPD)
├── berita/                     # 7 halaman (Semua, Utama, Kegiatan, Daerah, Nasional, Opini, Detail dinamis)
│   └── artikel/                # 6 halaman artikel statis terpisah
├── program/                    # 9 halaman (Daftar, Detail dinamis, + 7 pilar program unggulan)
├── galeri/                     # 3 halaman (Album Foto, Detail Album, Video / PKS TV)
├── publikasi/                  # 4 halaman (Semua, Artikel, Dokumen, Siaran Pers)
└── kontak/                     # 1 halaman (Info Sekretariat, 6 DPD & Formulir Aspirasi)
```

> Catatan: Dua berita contoh tambahan (*Sekolah Kepemimpinan Pemuda Sulbar* dan *Sinergi DPD Pasangkayu–Mateng*) menggunakan `hasStaticPage: false` sehingga otomatis dirender melalui `berita/detail.html?id=...`.

## Cara Menjalankan Secara Offline

1. Ekstrak file `website-dpw-pks-sulbar-multipage-v3.zip`.
2. Buka `dpw-pks-sulbar/index.html` dengan browser modern (Chrome, Edge, Firefox, atau Safari).
3. Seluruh tautan antar-halaman memakai jalur relatif sehingga berjalan langsung tanpa server lokal.

## Cara Menggunakan Admin CRUD (`admin.html`)

1. Buka `admin.html` langsung di browser (tautan **Kelola Konten** di footer disembunyikan secara default via `"showAdminLink": false`; bisa diaktifkan kembali di menu **Identitas & Tampilan**).
2. Dari dashboard, Anda dapat menambah, mengedit, menduplikat, mengurutkan, dan menghapus:
   - Identitas situs, logo, warna aksen, kontak, media sosial, serta kunci PIN lokal opsional
   - Hero slider beranda (3 slide awal)
   - Berita & artikel lintas 5 kategori (mendukung **multi-foto / galeri dokumentasi per berita**, pilih banyak file sekaligus, drag-and-drop, caption per foto, urutkan foto, dan pilih thumbnail utama + tampil tepat di bawah foto utama/thumbnail & lightbox geser kanan/kiri di halaman artikel)
   - Profil organisasi, sambutan ketua, visi, misi, nilai dasar, dan linimasa sejarah
   - Struktur pengurus DPW dan anggota Fraksi DPRD Provinsi
   - Data 6 DPD kabupaten (Mamuju, Majene, Polewali Mandar, Mamasa, Pasangkayu, Mamuju Tengah)
   - 7 pilar program unggulan
   - Album galeri foto & video PKS TV (tempel URL YouTube untuk embed otomatis)
   - Dokumen publikasi & siaran pers
   - Kotak masuk pesan/aspirasi dari `kontak/index.html` (+ ekspor CSV)
3. Upload gambar lokal otomatis dikompresi oleh browser. Untuk berita dengan banyak foto agar `localStorage` dan `data.js` tetap ringan, file foto juga bisa ditaruh di `assets/img/berita/` lalu dipanggil melalui path (contoh: `assets/img/berita/rapat-1.jpg`).

### Login Dashboard Admin

Halaman `admin.html` kini memakai gerbang login **username & password** yang dikonfigurasi di bagian atas `assets/js/admin.js` (disertai tombol **Keluar / Logout** di sidebar). Karena website statis berjalan di sisi browser, username/password di file JS hanya berfungsi sebagai pengunci tampilan lokal — hindari memakai password akun pribadi Anda saat di-hosting publik.

### Menjadikan Perubahan Permanen di Semua Perangkat

Perubahan lewat `admin.html` tersimpan sementara di `localStorage` browser saat itu. Agar perubahan tampil bagi semua pengunjung dan di perangkat lain:

1. Di `admin.html`, klik **Ekspor data.js**.
2. Timpa file `assets/js/data.js` di folder proyek (atau di server hosting) dengan file hasil unduhan.
3. Gunakan menu **Backup / Impor JSON** sebagai cadangan data berkala.

### Opsional: Sinkronisasi Berita dari Google Sheets CSV

Pada menu **Identitas & Tampilan** di `admin.html`, tersedia kolom **URL CSV Google Sheets** jika redaksi ingin memperbarui daftar berita langsung dari lembar Google Sheets publik (kolom: `judul`, `kategori`, `penulis`, `tanggal`, `utama`, `gambar`, `ringkasan`, `isi`, opsional `galeri`).

## Penyesuaian Data Resmi SK

Data contoh awal pada `assets/js/data.js` telah diberi penanda jelas pada nama pengurus, anggota fraksi, nomor telepon, dan alamat kantor agar dapat segera diganti sesuai SK kepengurusan resmi DPW PKS Provinsi Sulawesi Barat periode 2025–2030.

## Deployment ke Hosting / Netlify / cPanel

Unggah seluruh isi folder `dpw-pks-sulbar/` ke direktori publik (`public_html` pada cPanel atau drag-and-drop ke Netlify/Cloudflare Pages) dengan `index.html` berada di root domain.
