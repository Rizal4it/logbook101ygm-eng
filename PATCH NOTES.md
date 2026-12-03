# Patch Notes

Riwayat perubahan Log Book ENG, diurutkan dari yang terbaru. Tanggal adalah waktu permintaan perubahan diajukan.

| Versi | Tanggal | Ringkasan |
|---|---|---|
| v1.9.0 | 2026-12-03 | Tombol Download PDF dengan grafik di menu Report & pemaksaan warna saat cetak |
| v1.8.0 | 2026-12-01 | Pemisahan tipe lokasi Room & Public Area (PA), rekap status Room vs PA di Report, dan unduhan CSV laporan |
| v1.7.0 | 2026-12-01 | Pemisahan Status Karyawan & Akun, Pengelompokan Shift & Warna Pembeda, Dropdown List per Tanggal di Kelola Logbook |
| v1.6.0 | 2026-11-30 | Login tidak masuk otomatis, menu Serah Terima Shift, export format template Excel dan CSV |
| v1.5.7 | 2026-11-27 | Judul kolom PIC dan Diisi Oleh di sheet Logbook, judul kartu Report |
| v1.5.6 | 2026-11-27 | Tombol mata password, Report per bulan atau per tahun, User ID tak peka huruf besar-kecil |
| v1.5.5 | 2026-11-27 | Kolom Prioritas (High, Medium, Low) dihapus |
| v1.5.4 | 2026-11-27 | Penerapan panduan modern web: dialog bawaan, form login, area sentuh |
| v1.5.3 | 2026-11-16 | Label prioritas diganti ke bahasa Inggris |
| v1.5.2 | 2026-11-16 | Tata letak filter di hape dirapikan |
| v1.5.1 | 2026-11-16 | Kolom Diisi Oleh di Kelola Logbook |
| v1.5.0 | 2026-11-16 | Filter shift dan tanggal, Maintenance, CSV kolom PIC, tombol Refresh, penggabungan data multi-user |
| v1.4.1 | 2026-11-08 | Fungsi tambah user dan kategori awal untuk spreadsheet yang sudah terisi |
| v1.4.0 | 2026-11-08 | Akses Chief Engineer, optimasi mobile, kredit pembuat |
| v1.3.0 | 2026-11-08 | Penyesuaian dengan logbook manual |
| v1.2.0 | 2026-11-08 | Perbaikan akses akun biasa, login server, ganti password |
| v1.1.0 | 2026-11-08 | Admin bisa mengubah dan menambah kategori |
| v1.0.0 | - | Versi awal (dasar kode yang diunggah) |

---

## v1.9.0

**Tanggal:** 2026-12-03 **Jam:** 09:44 WIB

- **Tombol Download PDF di menu Report:** Menambahkan tombol **Download PDF** di samping **Download CSV** pada menu *Report* untuk membuka tampilan cetak PDF sesuai periode bulan atau tahun yang dipilih.
- **Grafik batang pada laporan PDF:** Menampilkan visualisasi grafik batang untuk *Distribusi Status*, *Breakdown per Kategori*, *Maintenance Trend (Top 10)*, dan *Kontribusi per Petugas Shift* beserta ringkasan KPI utama.
- **Warna latar & grafik tetap tampil saat cetak:** Menambahkan `-webkit-print-color-adjust: exact` dan `print-color-adjust: exact` agar warna *bar* grafik dan elemen latar tidak hilang pada pratinjau cetak / *Save as PDF*.

## v1.8.0 (2026-12-01)

- Pemisahan tipe lokasi Room & Public Area (PA): Menambahkan pilihan tipe lokasi (**Room** vs **PA**) di form logbook dengan saran lokasi dinamis (nomor kamar untuk Room; area seperti Genset, Pool, GWT, STP, Lobby, Restoran, Rooftop, Koridor untuk PA).
- Rekap status per Room & Public Area di Report: Memisahkan rekapitulasi status pekerjaan pada menu *Report* ke bagian **Status per Room** dan **Status per Public Area (PA)**.
- Unduhan CSV laporan: Mengaktifkan tombol *Download Report* pada menu *Report* untuk mengunduh data logbook sesuai periode bulan atau tahun yang dipilih.

## v1.7.0 (2026-12-01)

- Pemisahan Status Karyawan & Status Akun: Memisahkan status kepegawaian (Staff, Casual, Daily worker, Training) dari kolom Role ke field/kolom tersendiri (Status Karyawan), memperjelas label Status Akun (Aktif / Non-Aktif), serta menyinkronkan penyimpanan dan pembacaannya pada sheet Users di Code.gs.
- Pengelompokan & Dropdown List per Tanggal di Kelola Logbook: Mengelompokkan daftar logbook per tanggal dengan header tanggal yang dapat dibuka-tutup (expand/collapse) pada tampilan tabel maupun kartu HP, lengkap dengan jumlah log dan ringkasan shift per tanggal sambil mempertahankan warna pembeda tiap shift.
- Pengelompokan Shift & Warna Pembeda: Menambahkan pembeda visual warna per shift pada tampilan logbook agar lebih mudah dipindai.

## v1.6.0

**Tanggal:** 2026-11-30  

### Login tidak lagi masuk otomatis
- Penyebabnya: sesi login disimpan permanen di browser (`localStorage`) dan dipulihkan tanpa pemeriksaan, sehingga setelah deploy baru aplikasi langsung masuk sendiri.
- Sesi kini disimpan per tab (`sessionStorage`). Menutup tab atau browser berarti harus login lagi. Muat ulang di tab yang sama tetap masuk selama token masih diakui server.
- Saat halaman dibuka, token diperiksa ke server (`checkSession`). Token yang tidak valid mengembalikan ke halaman login, dan role yang dipakai adalah role dari server, bukan yang tertulis di penyimpanan browser.
- Sesi permanen dari versi lama dihapus otomatis.

### Menu Serah Terima Shift
- Menu baru berisi **Name, SPV/Leader Incharge, Tools, Hand Over To, Kunci Operasional, dan Kebersihan** untuk setiap shift (Morning, Middle, Evening, Night) pada tanggal yang dipilih, dengan tombol hari sebelumnya, berikutnya, dan Hari ini.
- Name dan Hand Over To memakai daftar user aktif. SPV memakai user berperan Supervisor, Admin CE, atau Senior Engineer, ditambah pilihan "-". Tools, Kunci, dan Kebersihan berupa isian bebas dengan saran (Complete/Incomplete, Ada/Tidak ada, Clean/Not clean).
- Disimpan di sheet baru `SerahTerimaShift`, dipakai bersama semua akun. Setiap isian disimpan per kolom, jadi dua orang yang mengisi kolom berbeda pada shift yang sama tidak saling menimpa.
- Setiap kartu menampilkan siapa dan kapan terakhir mengubah. Semua akun boleh mengisi.
- Perubahan akun lain muncul setelah Refresh, atau otomatis tiap 30 detik selama menu ini terbuka. Pembaruan otomatis ditunda jika ada isian yang sedang diketik atau belum terkirim.
- Server memvalidasi tanggal dan nama shift, serta membatasi isian 80 karakter.

### Export format template logbook manual
- Tombol Export membuka dialog dengan tiga format: **Excel (.xlsx) format template** (satu bulan), **CSV format template** (satu hari), dan **CSV tabel data** (seperti sebelumnya, mengikuti filter).
- Excel: satu sheet untuk setiap hari dengan nama "1 Nov", "2", "3", dan seterusnya. Tiap sheet berisi blok per shift berdampingan seperti logbook manual: judul, Name, SPV, Tools, Hand Over To, Shift, Kunci Operasional, Kebersihan, serta tabel No, ACTIVITY, FIELD, STATUS, MATERIAL USAGE, NOTES (27 baris), lengkap dengan warna isian, kolom pemisah gelap, baris selang-seling, dan dropdown.
- Shift Middle hanya muncul jika ada isinya. Log yang tidak punya shift yang dikenal ditaruh di blok "(Tanpa Shift)" agar tidak hilang dari export.
- Maintenance ditulis di kolom ACTIVITY dalam tanda kurung, misalnya "Ganti adaptor (Lighting)".
- Library Excel (ExcelJS 4.4.0) dimuat dari internet hanya saat export Excel dipakai pertama kali: jsDelivr dulu, lalu cdnjs sebagai cadangan.
- Dialog export dan pesan galatnya mengikuti pola dialog bawaan browser.

## v1.5.7

**Tanggal:** 2026-11-27  

- Judul kolom di sheet **Logbook** pada Spreadsheet diganti agar mudah dibaca: `UserID` menjadi **PIC**, `DiisiOleh` menjadi **Diisi Oleh**, dan `NamaPekerjaan` menjadi **Deskripsi Pekerjaan**. Isi kolom PIC dan Diisi Oleh tetap User ID karena dipakai sebagai kunci tetap.
- Sheet lama dengan judul lama tetap terbaca. Judulnya dirapikan otomatis pada penyimpanan berikutnya.
- Judul kartu di Report diganti dari "Kontribusi Aktivitas per User ID" menjadi "Kontribusi Aktivitas per PIC".
- File export CSV tidak berubah: kolom PIC dan Diisi Oleh berisi nama, bukan User ID.

## v1.5.6

**Tanggal:** 2026-11-27  

### Tombol mata di kolom password
- Halaman login dan dialog ganti password kini punya tombol mata untuk menampilkan atau menyembunyikan password, agar mudah memeriksa salah ketik.
- Password kembali tersembunyi saat logout dan saat dialog ganti password dibuka lagi.

### User ID tidak peka huruf besar-kecil
- Login menerima User ID dengan huruf kecil, besar, atau campuran, dan spasi di awal atau akhir diabaikan (misalnya `alif`, `ALIF`, `aLiF`). Password tetap peka huruf besar-kecil.
- Manajemen User kini menolak User ID ganda walau berbeda huruf besar-kecil (misalnya `totok` dan `TOTOK`).
- Perbaikan: mengedit user tidak lagi menimpa departemennya menjadi "Engineering".

### Report: pilih per bulan atau per tahun
- Ditambahkan pilihan **Lihat per: Bulan | Tahun**. Mode Bulan memakai pilihan bulan dan tahun, mode Tahun memakai satu tahun penuh dan menyembunyikan pilihan bulan.
- Pilihan "Semua Bulan" dan "Semua Tahun" dihapus agar periode selalu jelas. Daftar tahun kini diambil dari data log, bukan tertulis tetap 2025 sampai 2027.
- Ditambahkan label periode di atas ringkasan, misalnya "Periode: Januari 2026 • 3 log".
- Tabel ringkasan bulanan menyorot bulan yang dipilih.
- Rincian kategori dan Maintenance Trend (Top 10) diuji untuk kedua mode, termasuk periode tanpa data dan lebih dari 10 item Maintenance.
- Nama kategori dan nama user di laporan kini di-escape.

## v1.5.5

**Tanggal:** 2026-11-27  

- **Prioritas (High, Medium, Low) dihapus** dari form log, tabel, kartu hape, laporan (bagian jumlah High/Medium/Low), dan export CSV. Judul kartu laporan menjadi "Distribusi Status".
- Kolom `Prioritas` dihapus dari sheet Logbook. Sheet lama dirapikan otomatis pada penyimpanan berikutnya, dan nilai prioritas lama ikut terhapus.
- `Code.gs` kini membaca kolom berdasarkan nama di baris judul, bukan urutan. Sheet lama yang masih memiliki kolom `Prioritas` tetap terbaca benar dan tidak ada data yang bergeser.
- Data lama yang masih membawa prioritas dibersihkan saat dimuat.

## v1.5.4

**Tanggal:** 2026-11-27  

Penerapan panduan `modern-web-guidance` pada `Index.html`. Tidak ada perubahan fitur dan `Code.gs` tidak berubah.

### Jendela pop-up memakai `<dialog>` bawaan browser
- Kelima pop-up (kategori, log, user, ganti password, konfirmasi hapus) diganti dari `div` buatan menjadi elemen `<dialog>` yang dibuka dengan `showModal()`.
- Browser kini mengurus tombol Esc, fokus tetap di dalam pop-up, halaman di belakang tidak bisa diklik, dan fokus kembali ke tombol pemicu.
- Setiap dialog punya nama dari judulnya (judul diubah menjadi H1) dan tidak memakai `role="dialog"` atau `aria-modal` buatan.
- Gulir di dalam pop-up tidak lagi ikut menggulir halaman di belakangnya.
- Konfirmasi hapus: fokus awal pada tombol **Batal** (aksi aman). Konfirmasi ditutup sebelum aksi dijalankan.
- Klik di luar pop-up tidak menutupnya, agar isian form tidak hilang tak sengaja.

### Pesan di dalam pop-up
- Saat pop-up terbuka, pesan (validasi, "sudah ada", hasil aksi) ditampilkan di dalam pop-up, bukan sebagai toast yang bisa tertutup backdrop dan terlewat.
- Toast di luar pop-up tetap dipakai dan kini memiliki `role="status"` agar dibacakan pembaca layar.

### Form login
- Label terhubung ke kolomnya, ditambah `autocomplete="username"` dan `autocomplete="current-password"` agar pengelola password bisa mengisi otomatis.
- User ID tidak lagi diawali huruf kapital otomatis dan tidak dikoreksi ejaan di hape (`autocapitalize="none"`, `spellcheck="false"`).
- Tombol Enter di hape berlabel "Next" dan "Go". Kolom pertama di ganti password langsung difokuskan.

### Area sentuh dan aksesibilitas
- Tombol dan kolom isian minimal 24px dengan mouse dan 44px di layar sentuh. Chip filter tetap ringkas namun area sentuhnya diperluas.
- Tombol ikon (Refresh, Ganti password, Logout, tutup) diberi nama untuk pembaca layar.
- Tabel yang bisa digeser dapat difokus dan digulir dengan keyboard. Tombol Filter memberi tahu status buka/tutup.
- Header dan footer memperhitungkan area aman layar (notch dan bilah gestur). Judul "Log Book ENG" di header disembunyikan di layar sempit agar tiga tombol berukuran penuh muat.
- Belum diverifikasi langsung di perangkat, jadi perlu dicek setelah deploy.

## v1.5.3

**Tanggal:** 2026-11-16  

- Nilai prioritas diganti dari Tinggi, Sedang, Rendah menjadi **High, Medium, Low** di form, tabel, kartu, laporan, dan data contoh.
- Data lama otomatis diterjemahkan saat dimuat. Nilai di spreadsheet ikut berubah pada penyimpanan berikutnya.

## v1.5.2

**Tanggal:** 2026-11-16  

### Filter Kelola Logbook di hape
- Kolom pencarian dan tombol **Filter** kini berada dalam satu baris. Filter lainnya (Kategori, Status, Shift, rentang tanggal) dilipat dan dibuka lewat tombol itu.
- Tombol Filter memiliki badge jumlah filter yang aktif.
- Filter aktif ditampilkan sebagai chip di bawah pencarian, bisa dihapus satu per satu dengan satu ketukan. Rentang tanggal diringkas menjadi satu chip, misalnya "16 Nov - 20 Nov".
- Ditambahkan keterangan jumlah log, misalnya "Menampilkan 12 dari 48 log".
- Di layar md ke atas, semua filter tetap tampil seperti sebelumnya.

### Perbaikan lebar layar hape
- Header diperkecil dan judul bisa terpotong dengan elipsis, agar tombol Logout muat di layar sempit.
- Baris tombol (Kategori, Tambah Item, Export) disusun ulang agar tombol Export tidak keluar dari layar.
- Perubahan tampilan di atas belum diverifikasi langsung di perangkat, jadi perlu dicek setelah deploy.

## v1.5.1

**Tanggal:** 2026-11-16  

- Ditambahkan kolom **Diisi Oleh** di Kelola Logbook (kolom tabel di layar besar dan baris "Diisi oleh" di kartu hape) yang menampilkan nama akun yang menginput log.
- Nilai ini dicatat otomatis oleh server dari akun yang sedang login, tidak muncul di form, dan tidak bisa diubah. Log yang diedit orang lain tetap menampilkan pengisi aslinya.
- PIC tetap ada sebagai penanggung jawab pekerjaan dan bisa berbeda dari yang mengisi. Di kartu hape, nama PIC diberi label agar tidak tertukar.
- Pencarian dan export CSV ikut mencakup Diisi Oleh. CSV mendapat kolom baru "Diisi Oleh".
- Kolom `DiisiOleh` ditambahkan di ujung sheet Logbook secara otomatis. Log lama menampilkan tanda strip karena pengisinya tidak tercatat.

## v1.5.0

**Tanggal:** 2026-11-16  

### Permintaan revisi
- **Filter di Kelola Logbook:** ditambah filter Shift dan rentang tanggal (Dari dan Sampai), serta tombol Reset untuk mengosongkan semua filter.
- **Section Maintenance:** field baru di form log (opsional) berisi Air Conditioning, Lighting, Drainage, Shower, Swimming Pool, Jet Sprayer, Wall, HPL, Door, dan Rak.
  - Semua user bisa menambah item baru lewat tombol Baru.
  - Nama yang sudah ada (tidak peka huruf besar-kecil dan spasi) tidak diduplikasi. Pengguna diberi tahu bahwa nama itu sudah ada dan item yang ada otomatis dipilih.
  - Ditampilkan sebagai kolom di tabel dan chip di kartu hape. Pencarian ikut mencakup Maintenance.
  - Laporan mendapat kartu **Maintenance Trend (Top 10)**.
  - Sheet baru `Maintenance` dan kolom `Maintenance` di ujung sheet Logbook dibuat otomatis.
- **Export CSV:** kolom "User ID" diganti **PIC** dan berisi nama, sama seperti di tabel. Ditambah kolom Maintenance. Export kini mengikuti filter yang aktif.
- **Tombol Refresh** di header untuk memuat ulang data tanpa logout. Log baru dari user lain ditandai BARU dan jumlahnya ditampilkan di notifikasi.

### Perbaikan data multi-user
- Server kini menggabungkan Logbook berdasarkan ID. Sebelumnya, user yang tampilannya belum di-refresh bisa menimpa dan menghapus log yang baru dimasukkan user lain.
- Hanya admin yang bisa menghapus log, dan hanya lewat penghapusan eksplisit. Penghapusan log dari akun biasa kini ditolak di server, tidak hanya disembunyikan di tampilan.
- ID log baru berbasis waktu agar dua user yang input bersamaan tidak bentrok.

### Perbaikan lain
- Tanggal default form memakai jam perangkat, bukan UTC. Sebelumnya log yang dibuat sebelum pukul 07.00 WIB tercatat satu hari lebih awal.
- Export CSV tidak lagi terpotong jika ada tanda `#` di teks, memakai BOM UTF-8 agar terbaca benar di Excel, dan sel yang diawali `=`, `+`, `-`, atau `@` diamankan dari pembacaan sebagai rumus.

## v1.4.1

**Tanggal:** 2026-11-08  

- Ditambahkan fungsi `tambahDataAwal()` di `Code.gs`. Fungsi ini menambahkan user awal (TOTOK, ASEP, dan enam Technician) serta enam kategori awal yang belum ada di spreadsheet yang sudah terisi, tanpa menghapus atau menimpa data yang ada.
- Latar belakang: data awal di `Index.html` hanya dipakai saat spreadsheet masih kosong, sehingga spreadsheet lama tetap menampilkan user dan kategori contoh.

## v1.4.0

**Tanggal:** 2026-11-08  

### Akses
- Pak Totok sekarang berperan **Admin CE** (Chief Engineer) dengan fitur yang sama seperti admin.
- Akun `admin_ce` tetap terpisah dari daftar user, jadi tetap bisa masuk walaupun akun lain sudah mengganti password.
- Admin tidak bisa menghapus akunnya sendiri yang sedang dipakai.
- Data awal user diperbarui: TOTOK (Admin CE), ASEP (Supervisor), dan enam Technician (ALIF, ANGGIT, ANJAS, ROSID, GALANG, RAKA).

### Optimasi mobile dan layar besar
- Tabel logbook dan tabel user menjadi **kartu** di hape.
- Form dan menu pop-up tampil sebagai panel dari bawah di hape, tombol Simpan form log selalu terlihat.
- Tombol Edit dan Hapus lebih besar untuk layar sentuh.
- Ukuran teks kolom isian 16px di hape agar browser tidak zoom otomatis.
- Tinggi layar memakai satuan dinamis agar tidak terpotong address bar.
- Header menampilkan nama user dan titik status simpan di hape.
- Tab dan tombol aksi disusun ulang agar muat di layar sempit, label tab Report dipersingkat.
- Halaman login bisa di-scroll saat keyboard muncul.
- Pesan notifikasi (toast) menyesuaikan lebar layar hape.
- Lebar konten dibatasi dan ditengahkan di layar besar.
- Nama dan data user di tabel kini di-escape agar karakter khusus tidak merusak tampilan.

### Lainnya
- Ditambahkan tulisan **"Dibuat oleh Haffian - IT Training tahun 2026"** di halaman login dan footer aplikasi.
- Meta viewport mendukung area aman layar (`viewport-fit=cover`) di `Index.html` dan `Code.gs`.

## v1.3.0

**Tanggal:** 2026-11-08  

Aplikasi disesuaikan dengan logbook manual (Google Sheets) yang sebelumnya dipakai tim. Rekaman ide Pak Totok tidak dipakai, perubahan hanya mengikuti logbook manual.

### Field dan data
- Ditambahkan **Shift** (Morning, Middle, Evening, Night).
- Ditambahkan **Material Digunakan**.
- Label "Nama Pekerjaan / Item" diganti **Deskripsi Pekerjaan**.
- PIC otomatis terisi akun yang sedang login saat menambah log.
- Kolom Shift dan Material ditambahkan di ujung sheet Logbook agar data lama tidak bergeser.

### Kategori dan status
- Kategori awal: Mekanikal, Elektrikal, Plumbing, Sipil, HVAC, Guest Comment.
- Status: Done, Pending, In Progress, Not Started, Continue.
- Status lama "Completed" otomatis diganti menjadi "Done".
- Setiap status punya warna badge sendiri.

### Tabel dan laporan
- Kolom ID Log dihapus dari tabel, pencarian kini juga mencakup material dan nama staf.
- Laporan menampilkan kelima status dengan batang persentase.
- Kartu "Pending" diganti **Belum Selesai** (semua status selain Done), tabel bulanan mengikuti.
- Bulan dan tahun laporan otomatis mengikuti tanggal hari ini, sebelumnya terkunci di Oktober 2026.
- Export CSV ditambah kolom Shift dan Material.

### Lainnya
- Login tidak peka huruf besar-kecil untuk User ID.
- Tombol Edit dan Hapus di tabel selalu terlihat di layar sentuh.
- Ditambahkan role **Supervisor**.

## v1.2.0

**Tanggal:** 2026-11-08  

### Perbaikan bug
- Tab **Manajemen User** sebelumnya muncul kembali untuk akun biasa karena fungsi pindah tab menimpa class `hidden`. Sekarang pembatasan diterapkan ulang setiap pindah tab.
- Fungsi buka, simpan, dan hapus user serta hapus log dikunci khusus admin.

### Fitur baru
- Tombol **Ganti Password** (ikon kunci) di header untuk semua akun.
- Kolom `PasswordHash` di sheet Users.

### Keamanan
- Login dipindah ke server. Password tidak lagi tertulis di HTML.
- Password disimpan sebagai hash SHA-256 dan tidak pernah dikirim ke browser.
- Server memberi token sesi (berlaku 6 jam). Jika sesi habis, aplikasi meminta login ulang.
- Server menolak perubahan User dan Kategori dari akun non-admin.
- Password admin yang sudah diganti disimpan di Script Properties.
- Fungsi `logout()` menghapus sesi di server.

## v1.1.0

**Tanggal:** 2026-11-08  

### Kategori
- Admin bisa **mengubah nama kategori** lewat tombol pensil. Log yang memakai kategori lama ikut diperbarui otomatis.
- Admin bisa **menambah kategori** dengan validasi nama ganda.
- Konfirmasi hapus kategori menampilkan jumlah log yang terdampak.
- Fungsi kategori hanya bisa dipakai admin.
- Nama kategori di-escape agar tanda kutip atau `&` tidak merusak tampilan.

### Halaman login
- Placeholder dan teks petunjuk `admin_ce` dihapus.

## v1.0.0

Versi awal sebagai dasar pengembangan: `Index.html` dan `Code.gs` yang diunggah, dengan penyimpanan ke Google Spreadsheet, manajemen user, kategori, logbook, dan laporan bulanan dan tahunan.