# Log Book ENG

Aplikasi web untuk mencatat logbook harian Departemen Engineering hotel. Dibangun dengan Google Apps Script, data tersimpan di Google Spreadsheet, dan tampilannya sudah responsif untuk hape maupun layar besar.

Aplikasi ini dibuat untuk menggantikan logbook manual di Google Sheets yang sebelumnya dipakai tim, yaitu satu sheet per hari dengan kolom Activity, Field, Status, Material Used, dan Notes.

## Fitur

**Logbook**
- Tambah, ubah, dan cari pekerjaan harian.
- Field: tanggal, deskripsi pekerjaan, kategori, prioritas, status, shift, PIC, material digunakan, dan catatan.
- Filter berdasarkan kategori dan status, serta pencarian berdasarkan pekerjaan, material, atau nama.
- Export ke CSV.

**Status dan kategori**
- Status: Done, Pending, In Progress, Not Started, Continue.
- Shift: Morning, Middle, Evening, Night.
- Kategori awal: Mekanikal, Elektrikal, Plumbing, Sipil, HVAC, Guest Comment. Admin bisa menambah, mengubah, dan menghapus kategori. Jika nama kategori diubah, semua log yang memakai kategori itu ikut diperbarui.

**Laporan**
- Ringkasan per bulan dan per tahun: total log, persentase penyelesaian, jumlah belum selesai, kategori utama.
- Distribusi status, breakdown per kategori, kontribusi per user, dan tabel ringkasan bulanan.

**Akun dan keamanan**
- Login dengan User ID dan password, tidak peka huruf besar-kecil untuk User ID.
- Semua akun bisa mengganti password sendiri.
- Password disimpan sebagai hash, tidak pernah dikirim ke browser.
- Hak akses dicek di server, bukan hanya di tampilan.

**Tampilan**
- Di hape, tabel berubah menjadi kartu, form tampil sebagai panel dari bawah, dan tombol berukuran nyaman untuk jari.
- Di layar besar, lebar konten dibatasi dan ditengahkan.

## Teknologi

- Google Apps Script (backend dan hosting web app)
- Google Spreadsheet sebagai database
- HTML, JavaScript, dan Tailwind CSS (CDN)
- Font Awesome dan font Inter

## Struktur proyek

```
.
├── Code.gs        # Backend Apps Script: login, sesi, baca dan simpan data
├── Index.html     # Antarmuka aplikasi (satu file)
├── README.md
└── PATCH_NOTES.md # Riwayat perubahan
```

## Struktur data di Spreadsheet

Sheet dibuat otomatis saat data pertama kali disimpan, tidak perlu setup manual.

| Sheet | Kolom |
|---|---|
| Users | UserID, Nama, Role, Departemen, Status, PasswordHash |
| Categories | Kategori |
| Logbook | ID, Tanggal, NamaPekerjaan, Kategori, Prioritas, UserID, Status, Catatan, Shift, Material |

## Hak akses

Hanya role **Admin CE** yang dianggap admin. Role lain (Supervisor, Technician, Senior Engineer, Inspector) diperlakukan sebagai akun biasa.

| Fitur | Admin CE | Akun biasa |
|---|---|---|
| Lihat dan tambah log | Ya | Ya |
| Edit log | Ya | Ya |
| Hapus log | Ya | Tidak |
| Kelola kategori | Ya | Tidak |
| Manajemen user (tambah, ubah, hapus) | Ya | Tidak |
| Lihat laporan dan export CSV | Ya | Ya |
| Ganti password sendiri | Ya | Ya |

Catatan: perubahan User dan Kategori dari akun biasa ditolak oleh server. Pembatasan hapus log saat ini baru diterapkan di tampilan.

## Instalasi

1. Buka [script.google.com](https://script.google.com) lalu buat proyek baru. Atau buka Google Sheet kosong, lalu pilih **Extensions > Apps Script** agar data tersimpan di sheet itu.
2. Ganti isi `Code.gs` dengan isi file `Code.gs` di repositori ini.
3. Tambahkan file HTML dengan nama `Index` (tanpa ekstensi), lalu salin isi `Index.html` ke dalamnya. Namanya harus persis `Index`.
4. Pilih **Deploy > New deployment > Web app**.
   - Execute as: **Me**
   - Who has access: sesuaikan kebutuhan, misalnya hanya pengguna dalam domain organisasi
5. Setujui permintaan izin saat pertama kali, lalu buka URL web app yang diberikan.
6. Pada pembukaan pertama, data awal (kategori dan user) otomatis dibuat di spreadsheet.

Jika skrip berdiri sendiri (tidak dibuat dari Google Sheet), spreadsheet bernama **Database Log Book ENG** dibuat otomatis dan ID-nya disimpan di Script Properties.

**Memperbarui aplikasi:** ubah kode, lalu pilih **Deploy > Manage deployments**, klik ikon pensil, dan pilih **New version**.

## Akun default

| User ID | Role | Password |
|---|---|---|
| `admin_ce` | Admin CE (akun admin cadangan) | `admin123` |
| `TOTOK` | Admin CE (Chief Engineer) | `user123` |
| `ASEP` | Supervisor | `user123` |
| `ALIF`, `ANGGIT`, `ANJAS`, `ROSID`, `GALANG`, `RAKA` | Technician | `user123` |

Akun `admin_ce` terpisah dari daftar user, sehingga tetap bisa dipakai walaupun akun lain sudah mengganti password. Daftar user di atas hanya otomatis dibuat pada spreadsheet yang masih kosong.

> **Penting:** semua pengguna wajib mengganti password default setelah login pertama lewat tombol ikon kunci di header. Password default juga terlihat di kode sumber, jadi sebaiknya repositori ini dibuat **private** jika dipakai untuk operasional.

## Cara kerja keamanan

- Login diverifikasi di server lewat fungsi `login()`. Browser tidak memegang password atau hash.
- Password disimpan sebagai hash SHA-256 yang digabung dengan User ID.
- Setelah login, server memberi token sesi yang berlaku 6 jam. Setiap penyimpanan data wajib menyertakan token.
- Jika sesi habis, aplikasi otomatis meminta login ulang.
- Password `admin_ce` yang sudah diganti disimpan sebagai hash di Script Properties.

## Reset password

Jika ada pengguna lupa password, buka sheet **Users**, lalu kosongkan sel `PasswordHash` milik pengguna itu. Setelah itu pengguna bisa login lagi dengan password awal `user123`.

## Keterbatasan yang diketahui

- Pembatasan hapus log untuk akun biasa belum dikunci di server.
- Password awal `admin123` tertulis di `Code.gs` (konstanta `DEFAULT_ADMIN_PASSWORD`) sampai admin menggantinya.
- Setiap penyimpanan menulis ulang seluruh sheet, jadi kinerja menurun jika data sudah sangat besar.
- Belum ada form serah terima shift (Hand Over To, SPV In Charge, Tools, Kunci Operasional, Kebersihan) seperti di logbook manual.

## Kredit

Dibuat oleh Haffian - IT Training tahun 2026.