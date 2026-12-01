/**
 * LOG BOOK ENG
 * Menyimpan data aplikasi ke Google Spreadsheet (sheet: Users, Categories, Logbook).
 * Sheet dibuat otomatis saat data pertama kali disimpan. Tidak perlu setup manual.
 *
 * Keamanan:
 * - Login diverifikasi di server. Password disimpan sebagai hash SHA-256, bukan teks asli.
 * - Setelah login, server memberi token sesi (berlaku 6 jam).
 * - Hanya Admin CE yang boleh mengubah daftar User dan Kategori. 
 * - Permintaan dari akun biasa
 *   untuk mengubah dua hal itu diabaikan oleh server.
 */

const ADMIN_ID = 'admin_ce';
const DEFAULT_ADMIN_PASSWORD = 'admin123';  // dipakai sampai admin mengganti password
const DEFAULT_USER_PASSWORD = 'user123';    // password awal untuk user baru / hash kosong
const SESSION_SECONDS = 21600;              // 6 jam (batas maksimum CacheService)

const TABLES = {
  categories: { sheet: 'Categories', headers: ['Kategori'] },
  users:      { sheet: 'Users',      headers: ['UserID', 'Nama', 'Role', 'Departemen', 'Status', 'PasswordHash'] },
  logbook:    { sheet: 'Logbook',    headers: ['ID', 'Tanggal', 'NamaPekerjaan', 'Kategori', 'UserID', 'Status', 'Catatan', 'Shift', 'Material', 'Maintenance', 'DiisiOleh'],
                labels: { NamaPekerjaan: 'Deskripsi Pekerjaan', UserID: 'PIC', DiisiOleh: 'Diisi Oleh' } },
  maintenance: { sheet: 'Maintenance', headers: ['Maintenance'] },
  // Serah terima shift: satu baris untuk setiap tanggal dan shift, dipakai bersama semua akun
  shifts:     { sheet: 'SerahTerimaShift',
                headers: ['Key', 'Tanggal', 'Shift', 'Nama', 'SPV', 'Tools', 'HandOver', 'Kunci', 'Kebersihan', 'DiubahOleh', 'DiubahPada'],
                labels: { Key: 'Kunci Data', Nama: 'Name', SPV: 'SPV/Leader Incharge', HandOver: 'Hand Over To',
                          Kunci: 'Kunci Operasional', DiubahOleh: 'Diubah Oleh', DiubahPada: 'Diubah Pada' } }
};
const SHIFT_NAMES = ['Morning Shift', 'Middle Shift', 'Evening Shift', 'Night Shift'];
// Kolom yang boleh diubah dari browser (nama di aplikasi -> judul internal di sheet)
const SHIFT_FIELDS = { name: 'Nama', spv: 'SPV', tools: 'Tools', handOver: 'HandOver', keys: 'Kunci', clean: 'Kebersihan' };

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('Log Book ENG')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

// ---------- AUTH ----------
function hash_(userId, password) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, userId + ':' + password, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function newSession_(user) {
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('sess:' + token, JSON.stringify(user), SESSION_SECONDS);
  return token;
}

function getSession_(token) {
  const raw = token ? CacheService.getScriptCache().get('sess:' + token) : null;
  if (!raw) throw new Error('SESSION_EXPIRED');
  return JSON.parse(raw);
}

// Dipanggil browser saat login. Mengembalikan {ok, user} atau {ok:false}
function login(userId, password) {
  userId = String(userId || '').trim();
  password = String(password || '');
  if (!userId || !password) return { ok: false };

  if (userId.toLowerCase() === ADMIN_ID) {
    const stored = PropertiesService.getScriptProperties().getProperty('ADMIN_PASS_HASH')
      || hash_(ADMIN_ID, DEFAULT_ADMIN_PASSWORD);
    if (hash_(ADMIN_ID, password) !== stored) return { ok: false };
    const u = { userId: ADMIN_ID, name: 'Admin Chief Engineer', role: 'Admin CE' };
    u.token = newSession_(u);
    return { ok: true, user: u };
  }

  const ss = getSS_();
  const row = readTable_(ss, TABLES.users).filter(function (r) {
    return String(r.UserID).toLowerCase() === userId.toLowerCase() && r.Status === 'Aktif';
  })[0];
  if (!row) return { ok: false };
  const stored = row.PasswordHash || hash_(row.UserID, DEFAULT_USER_PASSWORD);
  if (hash_(row.UserID, password) !== stored) return { ok: false };

  const u = { userId: row.UserID, name: row.Nama, role: row.Role };
  u.token = newSession_(u);
  return { ok: true, user: u };
}

// Dipanggil browser saat halaman dibuka untuk memastikan sesi yang tersimpan masih berlaku
function checkSession(token) {
  try {
    const s = getSession_(token);
    return { ok: true, user: { userId: s.userId, name: s.name, role: s.role } };
  } catch (e) {
    return { ok: false };
  }
}

function logout(token) {
  if (token) CacheService.getScriptCache().remove('sess:' + token);
  return true;
}

// Semua akun (termasuk admin) hanya bisa mengganti password miliknya sendiri
function changePassword(token, oldPassword, newPassword) {
  const session = getSession_(token);
  oldPassword = String(oldPassword || '');
  newPassword = String(newPassword || '');
  if (newPassword.length < 6) throw new Error('Password baru minimal 6 karakter.');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (session.userId === ADMIN_ID) {
      const props = PropertiesService.getScriptProperties();
      const stored = props.getProperty('ADMIN_PASS_HASH') || hash_(ADMIN_ID, DEFAULT_ADMIN_PASSWORD);
      if (hash_(ADMIN_ID, oldPassword) !== stored) throw new Error('Password lama salah.');
      props.setProperty('ADMIN_PASS_HASH', hash_(ADMIN_ID, newPassword));
      return true;
    }

    const ss = getSS_();
    const sh = ss.getSheetByName(TABLES.users.sheet);
    if (!sh || sh.getLastRow() < 2) throw new Error('User tidak ditemukan.');
    const cols = TABLES.users.headers.length;
    const data = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]) === session.userId) {
        const stored = String(data[i][5] || '') || hash_(session.userId, DEFAULT_USER_PASSWORD);
        if (hash_(session.userId, oldPassword) !== stored) throw new Error('Password lama salah.');
        sh.getRange(i + 2, 6).setValue(hash_(session.userId, newPassword));
        return true;
      }
    }
    throw new Error('User tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}

// ---------- DATA ----------
// Dipanggil browser saat aplikasi dibuka (hash password tidak ikut dikirim)
function loadAll() {
  const ss = getSS_();
  const initialized = !!ss.getSheetByName(TABLES.users.sheet);
  if (!initialized) {
    return { initialized: false, categories: [], maintenance: [], users: [], logbook: [], shiftReports: [] };
  }
  return {
    initialized: true,
    categories: readTable_(ss, TABLES.categories).map(function (r) { return r.Kategori; }).filter(Boolean),
    maintenance: readTable_(ss, TABLES.maintenance).map(function (r) { return r.Maintenance; }).filter(Boolean),
    shiftReports: readTable_(ss, TABLES.shifts).filter(function (r) { return r.Key; }).map(function (r) {
      return { key: r.Key, date: r.Tanggal, shift: r.Shift, name: r.Nama, spv: r.SPV, tools: r.Tools,
               handOver: r.HandOver, keys: r.Kunci, clean: r.Kebersihan, updatedBy: r.DiubahOleh, updatedAt: r.DiubahPada };
    }),
    users: readTable_(ss, TABLES.users).map(function (r) {
      return { userId: r.UserID, name: r.Nama, role: r.Role, dept: r.Departemen, status: r.Status };
    }),
    logbook: readTable_(ss, TABLES.logbook).map(function (r) {
      return {
        id: r.ID, date: r.Tanggal, itemName: r.NamaPekerjaan, category: r.Kategori,
        userId: r.UserID, status: r.Status, remarks: r.Catatan,
        shift: r.Shift, material: r.Material, maintenance: r.Maintenance, createdBy: r.DiisiOleh
      };
    })
  };
}

// Nama dianggap sama jika hanya beda huruf besar/kecil atau spasi
function normKey_(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function logRow_(l) {
  return [l.id, l.date, l.itemName, l.category, l.userId, l.status,
          l.remarks || '', l.shift || '', l.material || '', l.maintenance || '', l.createdBy || ''].map(function (v) {
    return v === null || v === undefined ? '' : String(v);
  });
}

// Dipanggil browser setiap ada perubahan data.
// Logbook dan Maintenance digabung berdasarkan ID/nama, jadi data yang dimasukkan user lain
// tidak hilang walaupun tampilan browser pengirim belum di-refresh.
function saveAll(payload, token) {
  if (!payload) throw new Error('Data kosong.');
  const categories = payload.categories || [];
  const users = payload.users || [];
  const logbook = payload.logbook || [];
  const maintenance = payload.maintenance || [];
  const deletedLogIds = payload.deletedLogIds || [];
  const shiftPatches = payload.shiftPatches || [];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getSS_();
    const createdIdx = TABLES.logbook.headers.indexOf('DiisiOleh');
    const initialized = !!ss.getSheetByName(TABLES.users.sheet);
    // Penyimpanan pertama kali (seeding data awal) boleh tanpa sesi. Setelah itu wajib login.
    const session = initialized ? getSession_(token) : { role: 'Admin CE' };
    const isAdmin = session.role === 'Admin CE';

    if (isAdmin) {
      if (users.length === 0) throw new Error('Daftar user tidak boleh kosong.');
      // Pertahankan hash password yang sudah ada (browser tidak pernah menerimanya)
      const hashMap = {};
      readTable_(ss, TABLES.users).forEach(function (r) { hashMap[r.UserID] = r.PasswordHash; });

      writeTable_(ss, TABLES.categories, categories.map(function (c) { return [c]; }));
      writeTable_(ss, TABLES.users, users.map(function (u) {
        const h = hashMap[u.userId] || hash_(u.userId, DEFAULT_USER_PASSWORD);
        return [u.userId, u.name, u.role, u.dept || '', u.status, h];
      }));
    }
    // Akun biasa: perubahan Users dan Categories diabaikan

    // Maintenance: semua user boleh menambah, tidak boleh duplikat
    const mItems = readTable_(ss, TABLES.maintenance).map(function (r) { return r.Maintenance; }).filter(Boolean);
    const mKeys = {};
    mItems.forEach(function (m) { mKeys[normKey_(m)] = true; });
    maintenance.forEach(function (m) {
      const name = String(m || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      const key = normKey_(name);
      if (name && !mKeys[key]) { mKeys[key] = true; mItems.push(name); }
    });
    writeTable_(ss, TABLES.maintenance, mItems.map(function (m) { return [m]; }));

    // Logbook: gabungkan berdasarkan ID. Hanya admin yang boleh menghapus.
    const byId = {};
    const order = [];
    readTable_(ss, TABLES.logbook).forEach(function (r) {
      const row = TABLES.logbook.headers.map(function (h) { return r[h]; });
      if (!row[0]) return;
      if (!(row[0] in byId)) order.push(row[0]);
      byId[row[0]] = row;
    });
    logbook.forEach(function (l) {
      const row = logRow_(l);
      if (!row[0]) return;
      const prev = byId[row[0]];
      // DiisiOleh dicatat server dari akun yang login. Tidak bisa diisi atau diubah dari browser.
      row[createdIdx] = prev ? (prev[createdIdx] || '') : (session.userId || '');
      if (!prev) order.push(row[0]);
      byId[row[0]] = row;
    });
    if (isAdmin) {
      deletedLogIds.forEach(function (id) { delete byId[String(id)]; });
    }
    writeTable_(ss, TABLES.logbook, order.filter(function (id) { return byId[id]; }).map(function (id) { return byId[id]; }));

    // Serah terima shift: hanya kolom yang diubah yang ditimpa, jadi isian akun lain pada
    // shift yang sama tidak hilang. Semua akun boleh mengisi.
    if (shiftPatches.length) {
      const recs = {};
      const shiftOrder = [];
      readTable_(ss, TABLES.shifts).forEach(function (r) {
        if (!r.Key) return;
        if (!(r.Key in recs)) shiftOrder.push(r.Key);
        recs[r.Key] = r;
      });
      const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm');
      shiftPatches.forEach(function (p) {
        if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.date)) || SHIFT_NAMES.indexOf(p.shift) < 0) return;
        const key = p.date + '|' + p.shift;
        if (!recs[key]) {
          recs[key] = { Key: key, Tanggal: p.date, Shift: p.shift, Nama: '', SPV: '', Tools: '', HandOver: '',
                        Kunci: '', Kebersihan: '', DiubahOleh: '', DiubahPada: '' };
          shiftOrder.push(key);
        }
        let changed = false;
        Object.keys(SHIFT_FIELDS).forEach(function (f) {
          if (p.fields && Object.prototype.hasOwnProperty.call(p.fields, f)) {
            recs[key][SHIFT_FIELDS[f]] = String(p.fields[f] === null || p.fields[f] === undefined ? '' : p.fields[f]).trim().slice(0, 80);
            changed = true;
          }
        });
        if (changed) { recs[key].DiubahOleh = session.userId || ''; recs[key].DiubahPada = stamp; }
      });
      writeTable_(ss, TABLES.shifts, shiftOrder.map(function (k) {
        return TABLES.shifts.headers.map(function (h) { return recs[k][h]; });
      }));
    }
  } finally {
    lock.releaseLock();
  }
  return true;
}

// ---------- UTILITAS ADMIN (dijalankan manual dari editor Apps Script) ----------
/**
 * Menambahkan user dan kategori awal yang BELUM ada ke spreadsheet yang sudah terisi.
 * Data yang sudah ada tidak dihapus dan tidak ditimpa.
 * Cara pakai: buka editor Apps Script, pilih fungsi "tambahDataAwal", klik Run.
 * Setelah itu muat ulang aplikasinya.
 */
function tambahDataAwal() {
  const defaultUsers = [
    ['TOTOK',  'Totok',  'Admin CE',   'Chief Engineer'],
    ['ASEP',   'Asep',   'Supervisor', 'Engineering'],
    ['ALIF',   'Alif',   'Technician', 'Engineering'],
    ['ANGGIT', 'Anggit', 'Technician', 'Engineering'],
    ['ANJAS',  'Anjas',  'Technician', 'Engineering'],
    ['ROSID',  'Rosid',  'Technician', 'Engineering'],
    ['GALANG', 'Galang', 'Technician', 'Engineering'],
    ['RAKA',   'Raka',   'Technician', 'Engineering']
  ];
  const defaultCategories = ['Mekanikal', 'Elektrikal', 'Plumbing', 'Sipil', 'HVAC', 'Guest Comment'];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getSS_();
    if (!ss.getSheetByName(TABLES.users.sheet)) {
      throw new Error('Sheet Users belum ada. Buka aplikasinya sekali dulu agar data awal dibuat.');
    }

    // Users
    const existingUsers = readTable_(ss, TABLES.users);
    const have = {};
    existingUsers.forEach(function (r) { have[String(r.UserID).toUpperCase()] = true; });
    const userRows = existingUsers.map(function (r) {
      return [r.UserID, r.Nama, r.Role, r.Departemen, r.Status, r.PasswordHash];
    });
    let addedUsers = 0;
    defaultUsers.forEach(function (d) {
      if (!have[d[0]]) {
        userRows.push([d[0], d[1], d[2], d[3], 'Aktif', hash_(d[0], DEFAULT_USER_PASSWORD)]);
        addedUsers++;
      }
    });
    writeTable_(ss, TABLES.users, userRows);

    // Kategori
    const existingCats = readTable_(ss, TABLES.categories).map(function (r) { return r.Kategori; }).filter(Boolean);
    const haveCat = {};
    existingCats.forEach(function (c) { haveCat[c.toLowerCase()] = true; });
    let addedCats = 0;
    defaultCategories.forEach(function (c) {
      if (!haveCat[c.toLowerCase()]) { existingCats.push(c); addedCats++; }
    });
    writeTable_(ss, TABLES.categories, existingCats.map(function (c) { return [c]; }));

    Logger.log('Selesai. User ditambahkan: ' + addedUsers + ', kategori ditambahkan: ' + addedCats);
    return { addedUsers: addedUsers, addedCategories: addedCats };
  } finally {
    lock.releaseLock();
  }
}

// ---------- helper ----------
function getSS_() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();   // jika script dibuat dari dalam Google Sheet
  if (ss) return ss;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  ss = SpreadsheetApp.create('Database Log Book ENG'); // jika script berdiri sendiri
  props.setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

// Judul kolom yang tampil di Spreadsheet. Nama internal (headers) tetap dipakai di kode.
function labelOf_(table, h) {
  return (table.labels && table.labels[h]) || h;
}

function readTable_(ss, table) {
  const sh = ss.getSheetByName(table.sheet);
  if (!sh || sh.getLastRow() < 2) return [];
  const cols = Math.max(sh.getLastColumn(), table.headers.length);
  // Kolom dicari berdasarkan nama di baris judul. Dengan begitu sheet lama yang masih punya kolom
  // yang sudah tidak dipakai (misalnya Prioritas) tetap terbaca benar dan akan dirapikan saat disimpan.
  const head = sh.getRange(1, 1, 1, cols).getValues()[0].map(function (h) { return String(h).trim(); });
  // Judul baru (mis. PIC) dicari dulu, lalu judul lama (mis. UserID) agar sheet lama tetap terbaca
  let idx = table.headers.map(function (h) {
    const i = head.indexOf(labelOf_(table, h));
    return i < 0 ? head.indexOf(h) : i;
  });
  if (idx.every(function (i) { return i < 0; })) {
    idx = table.headers.map(function (h, i) { return i; }); // judul tidak dikenali: pakai urutan kolom
  }
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
  return values.map(function (row) {
    const o = {};
    table.headers.forEach(function (h, i) { o[h] = idx[i] < 0 ? '' : cell_(row[idx[i]]); });
    return o;
  });
}

function writeTable_(ss, table, rows) {
  let sh = ss.getSheetByName(table.sheet);
  if (!sh) sh = ss.insertSheet(table.sheet);
  const cols = table.headers.length;

  sh.clearContents();
  // Format teks supaya tanggal tidak berubah jadi Date dan isi "=..." tidak jadi rumus
  sh.getRange(1, 1, Math.max(sh.getMaxRows(), rows.length + 1), cols).setNumberFormat('@');

  const all = [table.headers.map(function (h) { return labelOf_(table, h); })].concat(rows.map(function (r) {
    return r.map(function (v) { return v === null || v === undefined ? '' : String(v); });
  }));
  sh.getRange(1, 1, all.length, cols).setValues(all);
  sh.getRange(1, 1, 1, cols).setFontWeight('bold').setBackground('#e2e8f0');
  sh.setFrozenRows(1);
}

function cell_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd');
  return v === null || v === undefined ? '' : String(v);
}