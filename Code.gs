/**
 * ENGINEERING DEPARTMENT LOG BOOK - 1O1 Style Yogyakarta Malioboro
 * Menyimpan data aplikasi ke Google Spreadsheet.
 */

const ADMIN_ID = 'admin_ce';
const DEFAULT_ADMIN_PASSWORD = 'admin123';
const DEFAULT_USER_PASSWORD = 'user123';
const SESSION_SECONDS = 7200; // 2 jam (7200 detik)

const TABLES = {
  categories:  { sheet: 'Categories', headers: ['Kategori'] },
  users:       { sheet: 'Users',      headers: ['UserID', 'Nama', 'Role', 'StatusKaryawan', 'Departemen', 'Status', 'PasswordHash'],
                 labels: { StatusKaryawan: 'Status Karyawan' } },
  logbook:     { sheet: 'Logbook',    headers: ['ID', 'Tanggal', 'NamaPekerjaan', 'Kategori', 'Lokasi', 'UserID', 'Status', 'Catatan', 'Shift', 'Material', 'Maintenance', 'DiisiOleh'],
                 labels: { NamaPekerjaan: 'Deskripsi Pekerjaan', UserID: 'PIC', DiisiOleh: 'Diisi Oleh' } },
  maintenance: { sheet: 'Maintenance', headers: ['Maintenance'] },
  shifts:      { sheet: 'SerahTerimaShift',
                 headers: ['Key', 'Tanggal', 'Shift', 'Nama', 'SPV', 'Tools', 'HandOver', 'Kunci', 'Kebersihan', 'DiubahOleh', 'DiubahPada'],
                 labels: { Key: 'Kunci Data', Nama: 'Name', SPV: 'SPV/Leader Incharge', HandOver: 'Hand Over To',
                           Kunci: 'Kunci Operasional', DiubahOleh: 'Diubah Oleh', DiubahPada: 'Diubah Pada' } }
};

const SHIFT_NAMES = ['Morning Shift', 'Middle Shift', 'Evening Shift', 'Night Shift'];
const SHIFT_FIELDS = { name: 'Nama', spv: 'SPV', tools: 'Tools', handOver: 'HandOver', keys: 'Kunci', clean: 'Kebersihan' };

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('Engineering Department Log Book — 1O1 Style Yogyakarta Malioboro')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

// ---------- AUTH & SESSION ----------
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
  const sess = JSON.parse(raw);

  // Validasi status user aktif jika bukan akun admin_ce bawaan
  if (sess.userId !== ADMIN_ID) {
    const ss = getSS_();
    const uRow = readTable_(ss, TABLES.users).find(function (r) {
      return String(r.UserID).toLowerCase() === String(sess.userId).toLowerCase();
    });
    if (!uRow || uRow.Status !== 'Aktif') {
      CacheService.getScriptCache().remove('sess:' + token);
      throw new Error('SESSION_EXPIRED');
    }
    sess.name = uRow.Nama;
    sess.role = uRow.Role;
  }
  return sess;
}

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
    const passCol = TABLES.users.headers.indexOf('PasswordHash') + 1;
    const data = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]) === session.userId) {
        const stored = String(data[i][passCol - 1] || '') || hash_(session.userId, DEFAULT_USER_PASSWORD);
        if (hash_(session.userId, oldPassword) !== stored) throw new Error('Password lama salah.');
        sh.getRange(i + 2, passCol).setValue(hash_(session.userId, newPassword));
        return true;
      }
    }
    throw new Error('User tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}

// Reset password user ke DEFAULT_USER_PASSWORD ("user123") — khusus Admin CE
function resetUserPassword(token, targetUserId) {
  const session = getSession_(token);
  if (session.role !== 'Admin CE') throw new Error('Akses ditolak. Hanya Admin CE.');
  targetUserId = String(targetUserId || '').trim();
  if (!targetUserId || targetUserId.toLowerCase() === ADMIN_ID) {
    throw new Error('User tidak valid untuk di-reset.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getSS_();
    const sh = ss.getSheetByName(TABLES.users.sheet);
    if (!sh || sh.getLastRow() < 2) throw new Error('Sheet Users tidak ditemukan.');
    const cols = TABLES.users.headers.length;
    const passCol = TABLES.users.headers.indexOf('PasswordHash') + 1;
    const data = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]).toLowerCase() === targetUserId.toLowerCase()) {
        const realUid = String(data[i][0]);
        sh.getRange(i + 2, passCol).setValue(hash_(realUid, DEFAULT_USER_PASSWORD));
        return { ok: true, userId: realUid };
      }
    }
    throw new Error('User ID tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}

// ---------- DATA LOAD & DELTA SAVE ----------
function loadAll() {
  const ss = getSS_();
  const initialized = !!ss.getSheetByName(TABLES.users.sheet);
  if (!initialized) {
    return { initialized: false, categories: [], maintenance: [], users: [], logbook: [], shiftReports: [] };
  }

  // Pastikan setiap baris manual di sheet Logbook memiliki ID unik
  const rawLogs = readTable_(ss, TABLES.logbook);
  let assignedManualId = false;
  const normalizedLogs = rawLogs.map(function (r, idx) {
    let id = String(r.ID || '').trim();
    if (!id && (r.Tanggal || r.NamaPekerjaan || r.Kategori)) {
      const ym = String(r.Tanggal || '').replace(/-/g, '').slice(0, 6) || 'MANUAL';
      id = 'LOG-' + ym + '-M' + (idx + 1) + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
      assignedManualId = true;
    }
    
    return {
      id: id,
      date: r.Tanggal,
      itemName: r.NamaPekerjaan,
      category: r.Kategori,
      location: r.Lokasi || '',
      userId: r.UserID,
      status: r.Status,
      remarks: r.Catatan,
      shift: r.Shift,
      material: r.Material,
      maintenance: r.Maintenance,
      createdBy: r.DiisiOleh
    };

  }).filter(function (x) { return !!x.id; });

  if (assignedManualId) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      writeTable_(ss, TABLES.logbook, normalizedLogs.map(logRow_));
    } finally {
      lock.releaseLock();
    }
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
      return {
        userId: r.UserID,
        name: r.Nama,
        role: r.Role,
        empStatus: r.StatusKaryawan || 'Staff',
        dept: r.Departemen,
        status: r.Status
      };
    }),
    logbook: normalizedLogs
  };
}

function normKey_(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function logRow_(l) {
  return [l.id, l.date, l.itemName, l.category, l.location || '', l.userId, l.status,
          l.remarks || '', l.shift || '', l.material || '', l.maintenance || '', l.createdBy || ''].map(function (v) {
    return v === null || v === undefined ? '' : String(v);
  });
}

function saveAll(payload, token) {
  if (!payload) throw new Error('Data kosong.');
  const categories = payload.categories;
  const users = payload.users;
  // Mendukung delta upsertedLogs maupun fallback logbook jika dipanggil lama
  const upsertedLogs = payload.upsertedLogs || payload.logbook || [];
  const maintenance = payload.maintenance || [];
  const deletedLogIds = payload.deletedLogIds || [];
  const shiftPatches = payload.shiftPatches || [];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getSS_();
    const createdIdx = TABLES.logbook.headers.indexOf('DiisiOleh');
    const initialized = !!ss.getSheetByName(TABLES.users.sheet);
    const session = initialized ? getSession_(token) : { role: 'Admin CE', userId: ADMIN_ID };
    const isAdmin = session.role === 'Admin CE';

    if (isAdmin && Array.isArray(users)) {
      if (users.length === 0) throw new Error('Daftar user tidak boleh kosong.');
      const hashMap = {};
      readTable_(ss, TABLES.users).forEach(function (r) { hashMap[String(r.UserID).toUpperCase()] = r.PasswordHash; });

      if (Array.isArray(categories)) {
        writeTable_(ss, TABLES.categories, categories.map(function (c) { return [c]; }));
      }
      writeTable_(ss, TABLES.users, users.map(function (u) {
        const h = hashMap[String(u.userId).toUpperCase()] || hash_(u.userId, DEFAULT_USER_PASSWORD);
        return [u.userId, u.name, u.role, u.empStatus || 'Staff', u.dept || '', u.status, h];
      }));
    }

    // Maintenance: merge unik tanpa menghapus milik user lain
    const mItems = readTable_(ss, TABLES.maintenance).map(function (r) { return r.Maintenance; }).filter(Boolean);
    const mKeys = {};
    mItems.forEach(function (m) { mKeys[normKey_(m)] = true; });
    maintenance.forEach(function (m) {
      const name = String(m || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      const key = normKey_(name);
      if (name && !mKeys[key]) { mKeys[key] = true; mItems.push(name); }
    });
    writeTable_(ss, TABLES.maintenance, mItems.map(function (m) { return [m]; }));

    // Logbook: baca kondisi terbaru di sheet, terapkan hanya upsertedLogs & deletedLogIds
    const byId = {};
    const order = [];
    readTable_(ss, TABLES.logbook).forEach(function (r, idx) {
      const row = TABLES.logbook.headers.map(function (h) { return r[h]; });
      if (!row[0] && (row[1] || row[2] || row[3])) {
        const ym = String(row[1] || '').replace(/-/g, '').slice(0, 6) || 'MANUAL';
        row[0] = 'LOG-' + ym + '-M' + (idx + 1) + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
      }
      if (!row[0]) return;
      if (!(row[0] in byId)) order.push(row[0]);
      byId[row[0]] = row;
    });

    upsertedLogs.forEach(function (l) {
      const row = logRow_(l);
      if (!row[0]) return;
      const prev = byId[row[0]];
      row[createdIdx] = prev ? (prev[createdIdx] || row[createdIdx] || '') : (session.userId || '');
      if (!prev) order.push(row[0]);
      byId[row[0]] = row;
    });

    if (isAdmin) {
      deletedLogIds.forEach(function (id) { delete byId[String(id)]; });
    }

    writeTable_(ss, TABLES.logbook, order.filter(function (id) { return byId[id]; }).map(function (id) { return byId[id]; }));

    // Serah terima shift (patch per kolom)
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

// ---------- UTILITAS ADMIN ----------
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

    const existingUsers = readTable_(ss, TABLES.users);
    const have = {};
    existingUsers.forEach(function (r) { have[String(r.UserID).toUpperCase()] = true; });
    const userRows = existingUsers.map(function (r) {
      return [r.UserID, r.Nama, r.Role, r.StatusKaryawan || 'Staff', r.Departemen, r.Status, r.PasswordHash];
    });
    let addedUsers = 0;
    defaultUsers.forEach(function (d) {
      if (!have[d[0]]) {
        userRows.push([d[0], d[1], d[2], 'Staff', d[3], 'Aktif', hash_(d[0], DEFAULT_USER_PASSWORD)]);
        addedUsers++;
      }
    });
    writeTable_(ss, TABLES.users, userRows);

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

// ---------- HELPER ----------
function getSS_() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  ss = SpreadsheetApp.create('Database Log Book ENG');
  props.setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

function labelOf_(table, h) {
  return (table.labels && table.labels[h]) || h;
}

function readTable_(ss, table) {
  const sh = ss.getSheetByName(table.sheet);
  if (!sh || sh.getLastRow() < 2) return [];
  const cols = Math.max(sh.getLastColumn(), table.headers.length);
  const head = sh.getRange(1, 1, 1, cols).getValues()[0].map(function (h) { return String(h).trim(); });
  let idx = table.headers.map(function (h) {
    const i = head.indexOf(labelOf_(table, h));
    return i < 0 ? head.indexOf(h) : i;
  });
  if (idx.every(function (i) { return i < 0; })) {
    idx = table.headers.map(function (h, i) { return i; });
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