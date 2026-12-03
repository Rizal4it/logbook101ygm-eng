# Log Book ENG

Aplikasi web untuk mencatat logbook harian Departemen Engineering hotel. Dibangun dengan Google Apps Script, data tersimpan di Google Spreadsheet, dan tampilannya sudah responsif untuk hape maupun layar besar.

Aplikasi ini dibuat untuk menggantikan logbook manual di Google Sheets yang sebelumnya dipakai tim, yaitu satu sheet per hari dengan kolom Activity, Field, Status, Material Used, dan Notes.

```mermaid
flowchart TD
    A["Buka aplikasi<br/>lewat browser"] --> B["Login<br/>User ID + Password"]
    B --> C{"Mau apa?"}
    C -->|"Catat pekerjaan"| D["Isi Logbook<br/>aktivitas, status, material"]
    C -->|"Serah terima"| E["Isi Serah Terima Shift<br/>Name, SPV, Tools, dll"]
    C -->|"Lihat rekap"| F["Buka Laporan<br/>per Bulan / per Tahun"]
    D --> G["Simpan"]
    E --> G
    G --> H["Data masuk ke<br/>Google Spreadsheet"]
    F --> H
    H --> I["Tekan Refresh<br/>untuk lihat data user lain"]
```

## Fitur

**Logbook**
- Tambah, ubah, dan cari pekerjaan harian.
- Field: tanggal, kategori, maintenance (opsional), deskripsi pekerjaan, status, shift, PIC, material digunakan, dan catatan.
- Filter berdasarkan kategori, status, shift, dan rentang tanggal, serta pencarian berdasarkan pekerjaan, material, maintenance, atau nama. Tombol Reset mengosongkan semua filter.
- Kolom **Diisi Oleh** menampilkan siapa yang menginput tiap log. Nama diambil otomatis dari akun yang sedang login dan tidak bisa diubah, jadi semua orang bisa melihat siapa yang mengisi. Ini berbeda dari PIC, yaitu penanggung jawab pekerjaan yang dipilih di form.
- Tombol **Export** menawarkan tiga format:
  - **Excel (.xlsx) format template:** satu file untuk satu bulan, satu sheet untuk setiap hari ("1 Nov", "2", "3", dan seterusnya). Tiap sheet berisi blok per shift seperti logbook manual (judul, Name, SPV, Tools, Hand Over To, Shift, Kunci Operasional, Kebersihan, dan tabel No, ACTIVITY, FIELD, STATUS, MATERIAL USAGE, NOTES), lengkap dengan warna dan dropdown.
  - **CSV format template:** tampilan yang sama untuk satu hari.
  - **CSV tabel data:** satu baris per pekerjaan, mengikuti filter yang sedang aktif. Kolom PIC dan Diisi Oleh berisi nama, sama seperti di tabel.
- Tombol **Refresh** di header memuat ulang data dari Spreadsheet tanpa logout. Log baru dari user lain diberi tanda BARU dan jumlahnya ditampilkan.

**Status dan kategori**
- Status: Done, Pending, In Progress, Not Started, Continue.
- Shift: Morning, Middle, Evening, Night.
- **Maintenance** adalah daftar objek yang dikerjakan (Air Conditioning, Lighting, Drainage, Shower, Swimming Pool, Jet Sprayer, Wall, HPL, Door, Rak). Semua user bisa menambah item baru lewat tombol Baru di form. Nama yang sudah ada, walau beda huruf besar-kecil atau spasi, tidak akan diduplikasi dan pengguna diberi tahu.
- Kategori awal: Mekanikal, Elektrikal, Plumbing, Sipil, HVAC, Guest Comment. Admin bisa menambah, mengubah, dan menghapus kategori. Jika nama kategori diubah, semua log yang memakai kategori itu ikut diperbarui.

**Serah terima shift**
- Menu **Serah Terima Shift** berisi isian yang di logbook manual ada di bagian atas tiap shift: Name, SPV/Leader Incharge, Tools, Hand Over To, Kunci Operasional, dan Kebersihan. Satu kartu untuk setiap shift pada tanggal yang dipilih.
- Data dipakai bersama semua akun. Setiap kolom disimpan sendiri-sendiri, jadi dua orang yang mengisi kolom berbeda pada shift yang sama tidak saling menimpa.
- Perubahan akun lain tampil setelah tombol Refresh, atau otomatis tiap 30 detik selama menu ini terbuka.
- Setiap kartu menampilkan siapa dan kapan terakhir mengubah isiannya.

**Laporan**
- Tampilan bisa dipilih **per Bulan** (bulan dan tahun) atau **per Tahun** (satu tahun penuh). Daftar tahun diambil dari data log.
- Ringkasan: total log, persentase penyelesaian, jumlah belum selesai, dan kategori utama pada periode terpilih.
- Maintenance Trend (Top 10): peringkat objek maintenance yang paling sering dikerjakan pada periode terpilih.
- Distribusi status, breakdown per kategori, kontribusi per user, dan tabel ringkasan bulanan.

**Akun dan keamanan**
- Login dengan User ID dan password, tidak peka huruf besar-kecil untuk User ID.
- Semua akun bisa mengganti password sendiri.
- Kolom password di halaman login dan di ganti password punya tombol mata untuk menampilkan atau menyembunyikan isinya.
- Password disimpan sebagai hash, tidak pernah dikirim ke browser.
- Hak akses dicek di server, bukan hanya di tampilan.
- Sesi login berlaku per tab dan diperiksa ke server saat halaman dibuka. Menutup tab atau browser berarti harus login lagi, dan sesi dari versi lama tidak dipulihkan otomatis.
- Form login mendukung pengisian otomatis dan pengelola password di browser.

**Tampilan**
- Di hape, tabel berubah menjadi kartu, form tampil sebagai panel dari bawah, dan tombol berukuran nyaman untuk jari.
- Di hape, filter Kelola Logbook dilipat di balik tombol **Filter** (dengan badge jumlah filter aktif). Filter yang sedang dipakai tampil sebagai chip yang bisa dihapus satu per satu. Di layar besar, semua filter selalu tampil.
- Jendela pop-up memakai elemen dialog bawaan browser, jadi tombol Esc, urutan fokus, dan pembaca layar didukung. Pesan di dalam pop-up (validasi, hasil aksi) tampil di dalam pop-up itu sendiri.
- Tombol dan kolom isian berukuran minimal 44px di layar sentuh.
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
| Logbook | ID, Tanggal, Deskripsi Pekerjaan, Kategori, PIC, Status, Catatan, Shift, Material, Maintenance, Diisi Oleh |
| Maintenance | Maintenance |
| SerahTerimaShift | Kunci Data, Tanggal, Shift, Name, SPV/Leader Incharge, Tools, Hand Over To, Kunci Operasional, Kebersihan, Diubah Oleh, Diubah Pada |

Kolom PIC dan Diisi Oleh di sheet Logbook berisi User ID (misalnya ROSID) karena User ID dipakai sebagai kunci tetap. Nama lengkap tampil di aplikasi dan pada file export CSV.

```mermaid
erDiagram
    USERS ||--o{ LOGBOOK : "mengisi (Diisi Oleh)"
    USERS ||--o{ SERAHTERIMASHIFT : "mengubah"
    CATEGORIES ||--o{ LOGBOOK : "mengelompokkan"
    MAINTENANCE ||--o{ LOGBOOK : "objek pekerjaan"

    USERS {
        string UserID
        string Nama
        string Role
        string Departemen
        string Status
        string PasswordHash
    }
    CATEGORIES {
        string Kategori
    }
    MAINTENANCE {
        string Maintenance
    }
    LOGBOOK {
        string ID
        date Tanggal
        string DeskripsiPekerjaan
        string Kategori
        string PIC
        string Status
        string Shift
        string Material
        string Maintenance
        string DiisiOleh
    }
    SERAHTERIMASHIFT {
        string KunciData
        date Tanggal
        string Shift
        string Name
        string SPV
        string Tools
        string HandOverTo
        string KunciOperasional
        string Kebersihan
        string DiubahOleh
        string DiubahPada
    }
```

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
| Tambah item Maintenance | Ya | Ya |
| Mengisi serah terima shift | Ya | Ya |
| Ganti password sendiri | Ya | Ya |

```mermaid
flowchart TD
    LOGIN["Login berhasil"] --> ROLE{"Role akun?"}
    ROLE -->|"Admin CE"| ADMIN["Bisa semua:<br/>lihat, tambah, edit, HAPUS log<br/>kelola kategori<br/>manajemen user<br/>isi serah terima<br/>ganti password sendiri"]
    ROLE -->|"Supervisor / Technician /<br/>Senior Engineer / Inspector"| USER["Bisa:<br/>lihat, tambah, edit log<br/>isi serah terima<br/>tambah item Maintenance<br/>ganti password sendiri"]
    ADMIN --> BLOCK1["Tidak bisa hapus log<br/>atau kelola user"]
    USER --> BLOCK2["Tidak bisa hapus log<br/>atau kelola kategori"]
    style BLOCK1 fill:#fff0f0,stroke:#d33
    style BLOCK2 fill:#fff0f0,stroke:#d33
```

Catatan: perubahan User dan Kategori serta penghapusan log dari akun biasa ditolak oleh server, bukan hanya disembunyikan di tampilan.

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

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna
    participant UI as Aplikasi di Browser
    participant GS as Server Apps Script
    participant DB as Google Spreadsheet

    User->>UI: Isi User ID & Password
    UI->>GS: login(userId, password)
    GS->>DB: Cek user & hash password
    GS-->>UI: Kirim token sesi (6 jam)

    User->>UI: Isi Logbook / Serah Terima Shift
    UI->>GS: saveAll(payload, token)
    GS->>GS: Validasi token & role di server
    GS->>DB: Simpan data (gabung, tidak menimpa)
    DB-->>GS: Tersimpan
    GS-->>UI: Sukses
```

## Akun default

| User ID | Role | Password |
|---|---|---|
| `admin_ce` | Admin CE (akun admin cadangan) | `admin123` |
| `TOTOK` | Admin CE (Chief Engineer) | `user123` |
| `ASEP` | Supervisor | `user123` |
| `ALIF`, `ANGGIT`, `ANJAS`, `ROSID`, `GALANG`, `RAKA` | Technician | `user123` |

Akun `admin_ce` terpisah dari daftar user, sehingga tetap bisa dipakai walaupun akun lain sudah mengganti password. Daftar user di atas hanya otomatis dibuat pada spreadsheet yang masih kosong. Untuk spreadsheet yang sudah terisi, buka editor Apps Script, pilih fungsi `tambahDataAwal`, lalu klik **Run**. Fungsi ini menambahkan user dan kategori awal yang belum ada tanpa menghapus data yang sudah ada.

> **Penting:** semua pengguna wajib mengganti password default setelah login pertama lewat tombol ikon kunci di header. Password default juga terlihat di kode sumber, jadi sebaiknya repositori ini dibuat **private** jika dipakai untuk operasional.

## Cara kerja keamanan

- Login diverifikasi di server lewat fungsi `login()`. Browser tidak memegang password atau hash.
- Password disimpan sebagai hash SHA-256 yang digabung dengan User ID.
- Setelah login, server memberi token sesi yang berlaku 6 jam. Setiap penyimpanan data wajib menyertakan token.
- Data Logbook dan Maintenance digabung di server berdasarkan ID dan nama. Jika tampilan seorang user belum di-refresh, data yang dimasukkan user lain tidak akan tertimpa. Hanya admin yang bisa menghapus log, dan hanya penghapusan yang eksplisit yang diproses.
- Kolom Diisi Oleh dicatat oleh server dari sesi login saat log pertama kali disimpan. Nilainya tidak bisa diisi atau diubah dari browser, termasuk saat log diedit orang lain. Log lama sebelum fitur ini menampilkan tanda strip.
- Jika sesi habis, aplikasi otomatis meminta login ulang.
- Password `admin_ce` yang sudah diganti disimpan sebagai hash di Script Properties.

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna
    participant UI as Aplikasi di Browser
    participant GS as Server Apps Script
    participant DB as Google Spreadsheet

    User->>UI: Isi User ID & Password
    UI->>GS: login(userId, password)
    GS->>DB: Cek user & hash password
    GS-->>UI: Kirim token sesi (6 jam)

    User->>UI: Isi Logbook / Serah Terima Shift
    UI->>GS: saveAll(payload, token)
    GS->>GS: Validasi token & role di server
    GS->>DB: Simpan data (gabung, tidak menimpa)
    DB-->>GS: Tersimpan
    GS-->>UI: Sukses
```

## Reset password

Jika ada pengguna lupa password, buka sheet **Users**, lalu kosongkan sel `PasswordHash` milik pengguna itu. Setelah itu pengguna bisa login lagi dengan password awal `user123`.

## Keterbatasan yang diketahui

- Data logbook dari user lain baru terlihat setelah tombol Refresh ditekan. Hanya menu Serah Terima Shift yang diperbarui otomatis.
- Export Excel memuat library dari internet (jsDelivr, cadangan cdnjs) saat pertama dipakai, jadi butuh koneksi.
- Item Maintenance hanya bisa ditambah lewat aplikasi. Untuk mengganti nama atau menghapus, edit langsung di sheet Maintenance (log lama tidak ikut berubah).
- Password awal `admin123` tertulis di `Code.gs` (konstanta `DEFAULT_ADMIN_PASSWORD`) sampai admin menggantinya.
- Setiap penyimpanan menulis ulang seluruh sheet, jadi kinerja menurun jika data sudah sangat besar.
- Belum ada form serah terima shift (Hand Over To, SPV In Charge, Tools, Kunci Operasional, Kebersihan) seperti di logbook manual.

## Kredit

Dibuat oleh Haffian - IT Training tahun 2026.