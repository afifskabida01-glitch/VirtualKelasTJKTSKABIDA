// Game.gs - wallet (rupiah dari soal), warna kulit, toko aksesoris berwarna, kantin, dan level game masak.
// GANTI isi file "Game" yang lama dengan file ini. Code.gs, Config.gs, dan Pin.gs tidak diubah.
// Data disimpan di lembar "Profil" (dibuat otomatis, tidak ikut terhapus saat kelas diakhiri).
//
// Uang hanya didapat dari soal: rupiah = poin yang diperoleh x kurs (kurs diatur guru di panel "Atur soal").
// Game tidak memberi uang.

const KULIT = ['#f3d2b3', '#e8b88f', '#cf9566', '#a56b44', '#7a4a2e'];
const KURS_AWAL = 500;          // 1 poin = Rp 500 bila guru belum mengatur kurs
const RIWAYAT_MAKS = 15;

// warna aksesori (nama -> kode warna)
const WARNA = {
  merah: '#e53935', biru: '#1e88e5', hijau: '#43a047', kuning: '#fdd835', hitam: '#212121',
  putih: '#f5f5f5', ungu: '#8e44ad', emas: '#d4af37', perak: '#b0bec5', pink: '#ec407a',
  cokelat: '#6d4c41', pirang: '#e6c35c', abu: '#9e9e9e', navy: '#1a237e', oranye: '#fb8c00',
  hijautua: '#1b5e20', krem: '#f1e4c6', maroon: '#800000'
};
// tempat pakai (slot) yang boleh dipasang di avatar
const SLOT_ = ['topi', 'mata', 'rambut', 'atasan', 'jaket', 'gaun', 'sepatu', 'syal', 'hijab', 'bawahan'];
const WNAT = ['hitam', 'cokelat', 'pirang', 'merah', 'biru', 'ungu', 'pink'];   // pilihan warna rambut
// h = harga (Rp) termasuk warna pertama (w[0]); cw = tambahan harga per warna lain; t = tempat pakai (slot)
// g = khusus gender ('L' laki-laki, 'P' perempuan); tanpa g = untuk semua
const TOKO = {
  // topi
  topi:           { n: 'Topi',           h: 15000, cw: 3000,  t: 'topi', w: ['merah', 'biru', 'hijau', 'kuning', 'hitam', 'putih', 'ungu'] },
  mahkota:        { n: 'Mahkota',        h: 60000, cw: 10000, t: 'topi', w: ['emas', 'perak', 'pink'] },
  peci:           { n: 'Peci',           h: 20000, cw: 3000,  t: 'topi', g: 'L', w: ['hitam', 'putih', 'merah'] },
  peci_nu:        { n: 'Peci Logo NU',   h: 35000, cw: 4000,  t: 'topi', g: 'L', w: ['hitam', 'navy', 'hijautua'] },
  pita:           { n: 'Pita Rambut',    h: 10000, cw: 2000,  t: 'topi', g: 'P', w: ['merah', 'pink', 'putih', 'biru', 'kuning'] },
  // kacamata
  kacamata_hitam: { n: 'Kacamata Hitam', h: 20000, cw: 4000,  t: 'mata', w: ['hitam', 'biru', 'merah', 'hijau'] },
  kacamata_bulat: { n: 'Kacamata Bulat', h: 15000, cw: 3000,  t: 'mata', w: ['hitam', 'emas', 'merah', 'biru'] },
  // salon pria
  h_cepak:        { n: 'Cepak',               h: 12000, cw: 3000, t: 'rambut', g: 'L', w: WNAT },
  h_rapi:         { n: 'Rapi Belah Samping',  h: 15000, cw: 3000, t: 'rambut', g: 'L', w: WNAT },
  h_jambul:       { n: 'Jambul',              h: 18000, cw: 3000, t: 'rambut', g: 'L', w: WNAT },
  h_keriting:     { n: 'Keriting',            h: 18000, cw: 3000, t: 'rambut', g: 'L', w: WNAT },
  h_gondrong:     { n: 'Gondrong',            h: 22000, cw: 3000, t: 'rambut', g: 'L', w: WNAT },
  // salon wanita
  h_bob:          { n: 'Bob',                 h: 15000, cw: 3000, t: 'rambut', g: 'P', w: WNAT },
  h_kuncir:       { n: 'Kuncir Kuda',         h: 15000, cw: 3000, t: 'rambut', g: 'P', w: WNAT },
  h_kepang:       { n: 'Kepang Dua',          h: 20000, cw: 3000, t: 'rambut', g: 'P', w: WNAT },
  h_cepol:        { n: 'Cepol',               h: 18000, cw: 3000, t: 'rambut', g: 'P', w: WNAT },
  h_poni:         { n: 'Poni Panjang',        h: 22000, cw: 3000, t: 'rambut', g: 'P', w: WNAT },
  // baju
  a_kemeja:       { n: 'Kemeja',         h: 25000, cw: 4000,  t: 'atasan', w: ['putih', 'biru', 'hijau', 'merah', 'kuning', 'hitam'] },
  a_garis:        { n: 'Kaos Garis',     h: 20000, cw: 3000,  t: 'atasan', w: ['merah', 'biru', 'hijau', 'hitam', 'ungu'] },
  a_batik:        { n: 'Batik',          h: 30000, cw: 4000,  t: 'atasan', w: ['cokelat', 'biru', 'hijau', 'merah', 'ungu'] },
  // jaket
  j_jaket:        { n: 'Jaket',          h: 40000, cw: 5000,  t: 'jaket', w: ['hitam', 'biru', 'merah', 'hijau', 'abu', 'navy'] },
  j_hoodie:       { n: 'Hoodie',         h: 45000, cw: 5000,  t: 'jaket', w: ['abu', 'hitam', 'pink', 'biru', 'hijau', 'kuning'] },
  j_blazer:       { n: 'Blazer',         h: 50000, cw: 6000,  t: 'jaket', w: ['hitam', 'navy', 'abu', 'merah'] },
  // gaun
  g_gaun:         { n: 'Gaun',           h: 60000, cw: 8000,  t: 'gaun', g: 'P', w: ['merah', 'biru', 'pink', 'ungu', 'hijau', 'hitam', 'putih'] },
  g_pesta:        { n: 'Gaun Pesta',     h: 90000, cw: 10000, t: 'gaun', g: 'P', w: ['emas', 'merah', 'ungu', 'navy', 'hitam'] },
  // sepatu
  s_kets:         { n: 'Sepatu Kets',    h: 30000, cw: 4000,  t: 'sepatu', w: ['putih', 'hitam', 'merah', 'biru', 'pink'] },
  s_pantofel:     { n: 'Pantofel',       h: 35000, cw: 4000,  t: 'sepatu', g: 'L', w: ['hitam', 'cokelat'] },
  s_hak:          { n: 'Sepatu Hak',     h: 40000, cw: 5000,  t: 'sepatu', g: 'P', w: ['hitam', 'merah', 'pink', 'putih', 'emas'] },
  s_sandal:       { n: 'Sandal',         h: 12000, cw: 3000,  t: 'sepatu', w: ['cokelat', 'hitam', 'biru', 'pink'] },
  // syal
  y_syal:         { n: 'Syal',           h: 15000, cw: 3000,  t: 'syal', w: ['merah', 'biru', 'hijau', 'kuning', 'ungu', 'pink'] },
  // hijab (perempuan)
  hj_segi4:       { n: 'Hijab Segi Empat',    h: 30000, cw: 4000, t: 'hijab', g: 'P', w: ['putih', 'hitam', 'navy', 'pink', 'krem', 'hijautua', 'merah', 'ungu', 'maroon'] },
  hj_instan:      { n: 'Hijab Instan (Bergo)', h: 25000, cw: 3000, t: 'hijab', g: 'P', w: ['putih', 'hitam', 'navy', 'pink', 'krem', 'hijautua', 'merah', 'ungu', 'maroon'] },
  hj_pashmina:    { n: 'Pashmina',            h: 35000, cw: 4000, t: 'hijab', g: 'P', w: ['krem', 'putih', 'hitam', 'navy', 'pink', 'hijautua', 'maroon', 'ungu', 'abu'] },
  // sarung dan busana muslim
  sarung:         { n: 'Sarung',         h: 40000, cw: 5000,  t: 'bawahan', w: ['hijautua', 'navy', 'cokelat', 'hitam', 'maroon', 'biru'] },
  a_koko:         { n: 'Baju Koko',      h: 35000, cw: 4000,  t: 'atasan', g: 'L', w: ['putih', 'krem', 'hijautua', 'biru', 'hitam'] },
  g_gamis:        { n: 'Gamis',          h: 70000, cw: 8000,  t: 'gaun', g: 'P', w: ['hitam', 'navy', 'hijautua', 'maroon', 'ungu', 'pink', 'krem'] }
};
// menu kantin Bu Siti (harga Rp)
const KANTIN = {
  nasgor:    { n: 'Nasi Goreng', e: '🍛', h: 12000 },
  migor:     { n: 'Mie Goreng',  e: '🍜', h: 10000 },
  sate:      { n: 'Sate Ayam',   e: '🍢', h: 15000 },
  rotibakar: { n: 'Roti Bakar',  e: '🍞', h: 8000 },
  gorengan:  { n: 'Gorengan',    e: '🍤', h: 2000 },
  kopi:      { n: 'Kopi',        e: '☕', h: 7000 },
  esteh:     { n: 'Es Teh',      e: '🧋', h: 3000 },
  esjeruk:   { n: 'Es Jeruk',    e: '🍹', h: 5000 },
  air:       { n: 'Air Mineral', e: '💧', h: 2000 }
};

const PROFIL_HEAD = ['id', 'nama', 'kulit', 'saldo_rp', 'barang', 'pakai', 'poin', 'riwayat', 'masak', 'prestasi', 'gender'];

function parseJ_(t, d) { try { const x = JSON.parse(t); return x === null || x === undefined ? d : x; } catch (e) { return d; } }
function profSheet_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName('Profil');
  if (!s) { s = ss.insertSheet('Profil'); s.appendRow(PROFIL_HEAD); return s; }
  if (String(s.getRange(1, 4).getValue()) !== 'saldo_rp') {   // pindahan dari versi koin: saldo dan barang lama dikosongkan
    s.getRange(1, 1, 1, PROFIL_HEAD.length).setValues([PROFIL_HEAD]);
    const n = s.getLastRow() - 1;
    if (n > 0) { s.getRange(2, 4, n, 1).setValue(0); s.getRange(2, 5, n, 2).setValue('{}'); }
  }
  if (String(s.getRange(1, 10).getValue()) !== 'prestasi') s.getRange(1, 10).setValue('prestasi');
  if (String(s.getRange(1, 11).getValue()) !== 'gender') s.getRange(1, 11).setValue('gender');
  return s;
}
function profBaris_(baris, r) {
  let barang = parseJ_(r[4], {});
  if (!barang || typeof barang !== 'object' || Array.isArray(barang)) barang = {};
  let pakai = parseJ_(r[5], {});
  if (!pakai || typeof pakai !== 'object' || Array.isArray(pakai)) pakai = {};
  SLOT_.forEach(j => { if (pakai[j] && typeof pakai[j] !== 'object') delete pakai[j]; });
  let riw = parseJ_(r[7], []);
  if (!Array.isArray(riw)) riw = [];
  let pres = parseJ_(r[9], {});
  if (!pres || typeof pres !== 'object' || Array.isArray(pres)) pres = {};
  return { baris: baris, kulit: r[2] || '', saldo: Number(r[3]) || 0, barang: barang, pakai: pakai, poin: Number(r[6]) || 0, riwayat: riw, masak: Number(r[8]) || 0, pres: pres, gender: (r[10] === 'L' || r[10] === 'P') ? r[10] : '' };
}
function profMuat_(m) {
  const s = profSheet_(), v = s.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === m.id) return profBaris_(i + 1, v[i]);
  const baru = [m.id, m.name, '', 0, '{}', '{}', 0, '[]', 0, '{}', ''];
  s.appendRow(baru);
  return profBaris_(s.getLastRow(), baru);
}
function profTulis_(p) {
  profSheet_().getRange(p.baris, 3, 1, 9).setValues([[p.kulit, p.saldo, JSON.stringify(p.barang), JSON.stringify(p.pakai), p.poin, JSON.stringify(p.riwayat), p.masak, JSON.stringify(p.pres || {}), p.gender || '']]);
  cache().remove('pk3');
}
function riwayat_(p, tanda, teks, jumlah) {
  p.riwayat.push({ k: tanda, t: String(teks).slice(0, 30), n: jumlah, w: Date.now() });
  if (p.riwayat.length > RIWAYAT_MAKS) p.riwayat = p.riwayat.slice(-RIWAYAT_MAKS);
}
function profOut_(p) { return { kulit: p.kulit, saldo: p.saldo, barang: p.barang, pakai: p.pakai, poin: p.poin, riwayat: p.riwayat, masak: p.masak, pres: p.pres || {}, gender: p.gender || '' }; }

// data milik sendiri
function profilSaya(token) {
  const m = need(token);
  const o = profOut_(profMuat_(m));
  o.toko = TOKO; o.warna = WARNA; o.kantin = KANTIN; o.misi = MISI; o.lencana = LENCANA;
  const c = cache(), bk = 'bn_' + m.id, bn = jget(bk, []);
  if (bn.length) { o.bonus = bn; c.remove(bk); }
  return o;
}

// tampilan semua orang: warna kulit, gender, dan semua aksesori yang dipakai (tanpa uang)
function profilKelas(token) {
  need(token);
  let r = jget('pk3', null);
  if (!r) {
    r = {};
    const v = profSheet_().getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      const pk = parseJ_(v[i][5], {}), p = {};
      SLOT_.forEach(j => { if (pk && pk[j] && pk[j].i) p[j] = pk[j]; });
      const gd = (v[i][10] === 'L' || v[i][10] === 'P') ? v[i][10] : '';
      if (v[i][2] || gd || Object.keys(p).length) r[v[i][0]] = { k: v[i][2] || '', g: gd, p: p };
    }
    cache().put('pk3', JSON.stringify(r), 30);
  }
  return r;
}

// gender hanya boleh dipilih SEKALI (permanen)
function setGender(token, gd) {
  const m = need(token, 'siswa');
  if (gd !== 'L' && gd !== 'P') throw new Error('Pilihan gender salah');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = profMuat_(m);
    if (p.gender) throw new Error('Gender sudah dipilih dan tidak bisa diubah lagi');
    p.gender = gd;
    profTulis_(p);
    return profOut_(p);
  } finally { lock.releaseLock(); }
}
function cekGender_(p, b) {
  if (!b.g || p.gender === b.g) return;
  throw new Error(p.gender ? 'Barang ini khusus ' + (b.g === 'L' ? 'laki-laki' : 'perempuan') : 'Pilih gender dulu di panel Avatar');
}

function simpanKulit(token, warna) {
  const m = need(token);
  if (KULIT.indexOf(warna) < 0) throw new Error('Warna kulit tidak tersedia');
  const c = cache(), rk = 'ck_' + m.id;
  if (c.get(rk)) throw new Error('Terlalu cepat, coba lagi sebentar');
  c.put(rk, '1', 1);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { const p = profMuat_(m); p.kulit = warna; profTulis_(p); } finally { lock.releaseLock(); }
  return true;
}

// beli aksesori atau membuka warna baru. Warna pertama (w[0]) termasuk harga barang, warna lain bayar tambahan (cw).
function beli(token, item, warna) {
  const m = need(token, 'siswa');
  const b = TOKO[item];
  if (!b) throw new Error('Barang tidak ada');
  if (b.w.indexOf(warna) < 0) throw new Error('Warna tidak tersedia');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = profMuat_(m), punya = p.barang[item] || [];
    cekGender_(p, b);
    if (punya.indexOf(warna) >= 0) throw new Error('Warna ini sudah kamu punya');
    const harga = punya.length ? b.cw : b.h + (warna === b.w[0] ? 0 : b.cw);
    if (p.saldo < harga) throw new Error('Saldo wallet belum cukup');
    p.saldo -= harga;
    punya.push(warna);
    p.barang[item] = punya;
    p.pakai[b.t] = { i: item, c: warna };   // langsung dipakai
    riwayat_(p, '-', b.n + ' ' + warna, harga);
    profTulis_(p);
    return profOut_(p);
  } finally { lock.releaseLock(); }
}

// pasang atau lepas aksesori (item kosong = lepas jenis tersebut)
function pakaiBarang(token, jenis, item, warna) {
  const m = need(token, 'siswa');
  if (SLOT_.indexOf(jenis) < 0) throw new Error('Jenis salah');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = profMuat_(m);
    if (item) {
      const b = TOKO[item];
      if (!b || b.t !== jenis) throw new Error('Jenis barang salah');
      cekGender_(p, b);
      if ((p.barang[item] || []).indexOf(warna) < 0) throw new Error('Warna ini belum kamu beli');
      p.pakai[jenis] = { i: item, c: warna };
    } else delete p.pakai[jenis];
    profTulis_(p);
    return profOut_(p);
  } finally { lock.releaseLock(); }
}

// UANG DARI SOAL: rupiah = poin x kurs (kurs diatur guru, tersimpan di sesi kelas). Dihitung di server dari jawaban
// yang tersimpan, dan hanya menambah selisih bila nilai naik (mis. setelah guru menilai jawaban tertulis).
function klaimNilai(token) {
  const m = need(token, 'siswa');
  const st = sesi();
  if (!st.sid || st.fase !== 4) throw new Error('Nilai belum dibuka');
  wajibKelas(m, st);
  const rd = st.rd || 0, h = hitung(m.id, st.sid, rd);
  const kurs = Math.max(0, Math.min(100000, Math.round(Number(st.kurs)))) || (st.kurs === 0 ? 0 : KURS_AWAL);
  const skor = Math.max(0, Number(h.skor) || 0);
  const c = cache(), key = 'rp_' + st.sid + '_' + rd + '_' + m.id;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const prev = parseJ_(c.get(key), { s: 0, r: 0, d: 0, pf: 0 });
    const tambahSkor = Math.max(0, skor - prev.s), tambah = tambahSkor * kurs;
    const p = profMuat_(m);
    const dj = Math.max(0, (Number(h.dijawab) || 0) - (prev.d || 0)), pf = h.nilai >= 100 && !prev.pf;
    if (tambahSkor > 0 || dj > 0 || pf) {
      p.saldo += tambah;
      p.poin += tambahSkor;
      if (tambahSkor > 0) riwayat_(p, '+', 'Soal: ' + tambahSkor + ' poin', tambah);
      if (dj > 0) aksi_(p, 'soal', dj);
      if (pf) aksi_(p, 'sempurna', 1);
      profTulis_(p);
      c.put(key, JSON.stringify({ s: Math.max(skor, prev.s), r: prev.r + tambah, d: Math.max(prev.d || 0, Number(h.dijawab) || 0), pf: (prev.pf || pf) ? 1 : 0 }), 21600);
    }
    return { dapat: tambah, total: prev.r + tambah, skor: skor, kurs: kurs, saldo: p.saldo, poin: p.poin, riwayat: p.riwayat };
  } finally { lock.releaseLock(); }
}

// ---- kantin (hanya buka saat istirahat) ----
function beliMakan(token, id, untuk) {
  const m = need(token, 'siswa');
  const st = sesi();
  wajibKelas(m, st);
  if (!istirahatAktif(st)) throw new Error('Kantin hanya buka saat istirahat');
  const f = KANTIN[id];
  if (!f) throw new Error('Menu tidak ada');
  const teman = untuk && untuk !== m.id ? dalamKelas(st).filter(x => x.id === untuk)[0] : null;
  if (untuk && untuk !== m.id && !teman) throw new Error('Temanmu tidak ditemukan');
  const kid = teman ? teman.id : m.id;
  const c = cache();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (c.get('fd_' + kid)) throw new Error(teman ? 'Temanmu masih membawa makanan' : 'Habiskan dulu makanan yang kamu bawa');
    const p = profMuat_(m);
    if (p.saldo < f.h) throw new Error('Saldo wallet belum cukup');
    p.saldo -= f.h;
    riwayat_(p, '-', teman ? 'Traktir ' + String(teman.name).split(' ')[0] + ': ' + f.n : f.n, f.h);
    aksi_(p, 'kantin', 1);
    if (teman) aksi_(p, 'traktir', 1);
    profTulis_(p);
    c.put('fd_' + kid, id, 1800);
    if (teman) c.put('trk_' + kid, m.name, 600);
    const o = profOut_(p);
    o.food = id;
    o.untuk = kid;
    return o;
  } finally { lock.releaseLock(); }
}
function makanMakanan(token) {
  const m = need(token, 'siswa');
  cache().remove('fd_' + m.id);
  return true;
}
// siapa membawa makanan apa (id siswa -> id menu), dipanggil berkala selama istirahat
function kantinSinkron(token) {
  need(token);
  const st = sesi();
  if (!st.sid || !istirahatAktif(st)) return { f: {}, t: '' };
  const m = need(token), c = cache();
  const ids = dalamKelas(st).map(x => x.id);
  const raw = c.getAll(ids.map(i => 'fd_' + i));
  const out = {};
  ids.forEach(i => { const v = raw['fd_' + i]; if (v && KANTIN[v]) out[i] = v; });
  const t = c.get('trk_' + m.id);
  if (t) c.remove('trk_' + m.id);
  return { f: out, t: t || '' };
}

// level game masak: jumlah masakan yang berhasil dicatat (tidak ada hadiah uang)
function catatMasak(token) {
  const m = need(token, 'siswa');
  const c = cache(), rk = 'mk_' + m.id;
  if (c.get(rk)) return false;
  c.put(rk, '1', 3);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { const p = profMuat_(m); p.masak += 1; lencana_(p); profTulis_(p); return p.masak; } finally { lock.releaseLock(); }
}

// ---- konfirmasi penerimaan soal (agar guru tahu siapa yang belum menerima soal) ----
function ackSoal(token, key) {
  const m = need(token, 'siswa');
  const st = sesi();
  if (!st.sid) return false;
  cache().put('ak_' + st.sid + '_' + m.id, String(key).slice(0, 40), 21600);
  return true;
}
function ackStatus(token) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) return {};
  const ids = dalamKelas(st).map(x => x.id);
  const raw = cache().getAll(ids.map(i => 'ak_' + st.sid + '_' + i));
  const out = {};
  ids.forEach(i => { const v = raw['ak_' + st.sid + '_' + i]; if (v) out[i] = v; });
  return out;
}

// ---- jawaban tertulis panjang (sampai JAWAB_MAKS huruf) ----
// Jawaban lengkap disimpan di cache terpisah (satu kunci per siswa per soal) dan di lembar "Jawaban".
// Daftar jawaban untuk guru hanya memuat cuplikan 300 huruf, sehingga batas penyimpanan 100 KB per ronde tidak terlampaui.
const JAWAB_MAKS = 20000;

function jawabPanjang(token, no, ans) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  no = Number(no);
  if (st.fase !== 3 || st.q !== no) throw new Error('Soal ini sudah ditutup');
  const j = soalFull(), q = j && j[no];
  if (!q) throw new Error('Soal tidak ditemukan');
  if (q.tipe !== 'tulis') throw new Error('Soal ini pilihan ganda');
  const teks = String(ans).trim().slice(0, JAWAB_MAKS);
  if (!teks) throw new Error('Jawaban kosong');
  const sid = st.sid || 0, rd = st.rd || 0, c = cache();
  const kunci = 'ja_' + sid + '_' + rd + '_' + m.id + '_' + no, kj = 'jl_' + sid + '_' + rd + '_' + m.id + '_' + no;
  if (c.get(kunci)) throw new Error('Kamu sudah menjawab soal ini');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (c.get(kunci)) throw new Error('Kamu sudah menjawab soal ini');
    c.put(kj, teks, 21600);
    c.put(kunci, '1', 21600);
    const jk = 'jw_' + sid + '_' + rd, l = jget(jk, []);
    l.push({ id: m.id, nama: m.name, no: no, jawaban: teks.length > 300 ? teks.slice(0, 300) + '…' : teks, benar: null, skor: null, p: teks.length > 300 ? teks.length : 0 });
    try { c.put(jk, JSON.stringify(l), 21600); }
    catch (e) { c.remove(kunci); c.remove(kj); throw new Error('Penyimpanan jawaban ronde ini penuh. Hubungi Pak Afif.'); }
  } finally { lock.releaseLock(); }
  sh('Jawaban').appendRow([today(), m.id, m.name, no + 1, q.tipe, q.q, teks, '', '']);
  return { benar: null, kunci: -1 };
}

// guru membaca jawaban lengkap seorang siswa
function jawabanLengkap(token, id, no) {
  need(token, 'guru');
  const st = sesi(), sid = st.sid || 0, rd = st.rd || 0;
  no = Number(no);
  let teks = cache().get('jl_' + sid + '_' + rd + '_' + id + '_' + no);
  if (teks === null) {   // cadangan bila cache sudah kedaluwarsa: ambil dari lembar Jawaban
    const v = sh('Jawaban').getDataRange().getValues();
    for (let i = v.length - 1; i >= 1; i--) {
      if (v[i][1] === id && Number(v[i][3]) === no + 1) { teks = String(v[i][6]); break; }
    }
  }
  if (teks === null) throw new Error('Jawaban lengkap tidak ditemukan');
  return { teks: teks };
}

// ---- chat panjang (siswa 3.000 huruf, guru 10.000 huruf) ----
// Sama dengan kirimChat di Code.gs, tetapi batas huruf lebih besar dan daftar pesan di cache dijaga di bawah ~90 KB
// (pesan terlama dibuang bila perlu) supaya pesan panjang tidak membuat penyimpanan 100 KB penuh dan error.
const CHAT_MAKS_SISWA = 3000;
const CHAT_MAKS_GURU = 10000;

function byteLen_(t) { return Utilities.newBlob(t).getBytes().length; }

function simpanPesanAman_(c, sid, guru, data) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const n = Math.max(Number(c.get('cn') || 0) + 1, Date.now());
    c.put('cn', String(n), 21600);
    const msg = Object.assign({ n: n }, data);
    const key = (guru ? 'cg_' : 'cs_') + sid;
    let l = jget(key, []);
    l.push(msg);
    l = l.slice(guru ? -30 : -60);
    let js = JSON.stringify(l);
    while (l.length > 1 && byteLen_(js) > 90000) { l.shift(); js = JSON.stringify(l); }
    c.put(key, js, 21600);
    return msg;
  } finally { lock.releaseLock(); }
}

function kirimChatPanjang(token, text) {
  const m = need(token), c = cache(), st = sesi(), sid = st.sid || 0, guru = m.role === 'guru';
  if (!sid) throw new Error('Kelas belum dimulai');
  text = String(text).trim().slice(0, guru ? CHAT_MAKS_GURU : CHAT_MAKS_SISWA);
  if (!text) throw new Error('Pesan kosong');
  if (!guru) {
    wajibKelas(m, st);
    if (st.mute) throw new Error('Chat dikunci guru');
    if (c.get('rl_' + m.id)) throw new Error('Terlalu cepat, tunggu sebentar');
    c.put('rl_' + m.id, '1', 2);
  }
  const asli = text;
  let disensor = false;
  if (!guru) { const sx = sensor(text); if (sx.n > 0) { text = sx.t; disensor = true; } }
  const msg = simpanPesanAman_(c, sid, guru, { t: text, id: m.id, nm: guru ? 'Pak Afif' : m.name, g: guru });
  if (disensor) msg.s = 1;
  sh('Chat').appendRow([new Date(), m.id, msg.nm, disensor ? '[DISENSOR] ' + asli : text]);
  if (disensor) catat(m, sid, 'kata_kasar');
  if (!guru) { try { aksiRingan_(m, 'chat'); } catch (e) {} }
  return msg;
}
