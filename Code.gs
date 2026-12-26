// Kelas Virtual TJKT - Pak Afif Jauhar
// Kode kelas dan password guru ada di file Config.gs

const HEAD = {
  Siswa: ['id', 'nama', 'kelas', 'asrama', 'pin_hash', 'garam', 'waktu', 'baju', 'celana'],
  Absensi: ['tanggal', 'id', 'nama', 'kelas', 'asrama', 'status'],
  Jawaban: ['tanggal', 'id', 'nama', 'no', 'tipe', 'pertanyaan', 'jawaban', 'benar', 'skor'],
  Nilai: ['tanggal', 'sid', 'id', 'nama', 'kelas', 'skor', 'maks', 'nilai'],
  BankSoal: ['soal_json'],
  Chat: ['waktu', 'id', 'nama', 'pesan'],
  Log: ['waktu', 'id', 'nama', 'jenis']
};
const MAKS = 30; // jumlah kursi siswa di denah
// Nama yang dikenali sebagai guru saat login (dengan password di Config.gs)
const GURU_NAMA = ['GURU', 'PAK AFIF', 'PAK AFIF JAUHAR', 'AFIF JAUHAR'];

// Halaman depan kini ada di GitHub Pages. doGet hanya jadi cadangan bila file Index masih ada di proyek.
function doGet() {
  try {
    return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('Kelas Virtual TJKT')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (e) {
    return ContentService.createTextOutput('Kelas Virtual TJKT API aktif.');
  }
}

function sh(n) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(n);
  if (!s) { s = ss.insertSheet(n); s.appendRow(HEAD[n]); }
  return s;
}
function rows(n) { const v = sh(n).getDataRange().getValues(); v.shift(); return v; }
function today() { return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd'); }
function cache() { return CacheService.getScriptCache(); }
function jget(k, d) { const v = cache().get(k); return v ? JSON.parse(v) : d; }

// ---- token (tanda masuk) ----
function secret() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('S');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('S', s); }
  return s;
}
function b64(b) { return Utilities.base64EncodeWebSafe(b); }
function mkToken(id) { return id + '.' + b64(Utilities.computeHmacSha256Signature(id, secret())); }
function verify(t) {
  t = String(t || '');
  const i = t.lastIndexOf('.');
  if (i < 0) return null;
  const id = t.slice(0, i);
  return mkToken(id) === t ? id : null;
}
function hash(pin, garam) {
  return b64(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, garam + ':' + pin));
}
function limit(key) {
  const c = cache();
  const n = Number(c.get(key) || 0);
  if (n >= 5) throw new Error('Terlalu banyak salah. Coba lagi 10 menit lagi.');
  return () => c.put(key, String(n + 1), 600);
}

// ---- daftar siswa (urut pendaftaran, disimpan di cache supaya cepat) ----
function siswaList() {
  let l = jget('sl', null);
  if (!l) {
    l = rows('Siswa').map(r => ({ id: r[0], name: r[1], kelas: r[2], asrama: r[3], baju: r[7] || '', celana: r[8] || '' }));
    cache().put('sl', JSON.stringify(l), 120);
  }
  return l;
}

// Daftar kelas yang boleh dipilih saat mendaftar (diisi di Config.gs: DAFTAR_KELAS)
function kelasList() { return (typeof DAFTAR_KELAS !== 'undefined' && DAFTAR_KELAS.length) ? DAFTAR_KELAS : ['XI TJKT 1', 'XI TJKT 2', 'XI TJKT 3']; }
function daftarKelas() { return kelasList().slice(); }
// ---- sensor kata kasar (chat siswa) ----
// Tambahan kata sendiri bisa ditulis di Config.gs: const KATA_TAMBAHAN = ['kata1', 'kata2'];
const KASAR = ['anjing', 'anjir', 'anjrit', 'anjg', 'asu', 'babi', 'bangsat', 'bajingan', 'bangke', 'bedebah', 'brengsek', 'keparat', 'sialan',
  'tolol', 'goblok', 'gblk', 'idiot', 'kampret', 'monyet', 'setan', 'iblis', 'mampus', 'bacot', 'tai', 'taik', 'tahi',
  'jancok', 'jancuk', 'dancok', 'diancok', 'diancuk', 'cok', 'cuk', 'pantek', 'pukimak', 'kontol', 'kntl', 'memek', 'meki', 'pepek', 'toket',
  'ngentot', 'ngentod', 'entot', 'kentot', 'lonte', 'jablay', 'pelacur', 'sundal',
  'fuck', 'fucking', 'fucker', 'fucked', 'fuk', 'fck', 'shit', 'shitty', 'bitch', 'bitches', 'bastard', 'asshole', 'dick', 'pussy', 'cunt', 'slut', 'whore', 'nigga', 'nigger'];
const SUFIKS = ['', 'nya', 'mu', 'ku', 'lah', 'kah', 'an', 'in', 'kan', 'e', 'ne', 'ny'];
function kolaps(s) { return s.replace(/(.)\1+/g, '$1'); }
function normKata(w) {
  return kolaps(String(w).toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a')
    .replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/@/g, 'a').replace(/\$/g, 's').replace(/[^a-z]/g, ''));
}
let _kasarSet = null;
function kasarSet() {
  if (_kasarSet) return _kasarSet;
  const extra = (typeof KATA_TAMBAHAN !== 'undefined' && KATA_TAMBAHAN.length) ? KATA_TAMBAHAN : [];
  _kasarSet = {};
  KASAR.concat(extra).forEach(b => SUFIKS.forEach(s => { _kasarSet[kolaps(normKata(b) + s)] = 1; }));
  return _kasarSet;
}
// kata kasar diganti bintang; juga menangkap huruf yang dipisah ("a.n.j.i.n.g") dan angka pengganti huruf ("b4ngs4t")
function sensor(t) {
  const set = kasarSet();
  let n = 0;
  const hit = w => { const k = normKata(w); return k.length >= 2 && set[k] === 1; };
  t = String(t).replace(/(?:\b[A-Za-z0-9@$][\s.\-_*]+){2,}[A-Za-z0-9@$]\b/g, m => hit(m) ? (n++, m.replace(/[A-Za-z0-9@$]/g, '*')) : m);
  t = t.replace(/[A-Za-z0-9@$]+/g, w => hit(w) ? (n++, '*'.repeat(w.length)) : w);
  return { t: t, n: n };
}

function kk(s) { return String(s || '').trim().replace(/\s+/g, ' ').toUpperCase(); }
function sesi() { return jget('st', {}); }
// siswa yang ikut kelas yang sedang berjalan (satu rombel saja)
function dalamKelas(st) {
  if (!st.fase || !st.sid) return [];
  const k = kk(st.kelas);
  return siswaList().filter(x => kk(x.kelas) === k);
}
function aktif(m, st) { return m.role === 'guru' || (!!st.fase && !!st.sid && kk(m.kelas) === kk(st.kelas)); }
function dikeluarkan(m, st) { return m.role === 'siswa' && jget('kick_' + (st.sid || 0), []).indexOf(m.id) >= 0; }
function wajibKelas(m, st) {
  if (!aktif(m, st)) throw new Error('Bukan jadwal kelasmu');
  if (dikeluarkan(m, st)) throw new Error('Kamu dikeluarkan dari kelas ini');
}

// ---- siapa dia ----
function cek(token) {
  const id = verify(token);
  if (!id) return null;
  if (id === 'guru') return { role: 'guru', name: 'Pak Afif Jauhar', id };
  const r = siswaList().find(x => x.id === id);
  return r ? { role: 'siswa', name: r.name, id, kelas: r.kelas } : null;
}
function need(token, role) {
  const m = cek(token);
  if (!m || (role && m.role !== role)) throw new Error('Tidak diizinkan');
  return m;
}

// ---- masuk / daftar ----
function daftar(nama, kelas, asrama, pin, kode) {
  if (String(kode).trim().toUpperCase() !== KODE.toUpperCase()) throw new Error('Kode kelas salah');
  nama = String(nama).trim().slice(0, 40);
  kelas = String(kelas).trim().replace(/\s+/g, ' ').slice(0, 40);
  asrama = String(asrama).trim().slice(0, 30);
  if (!kelas) throw new Error('Pilih kelas dari daftar');
  if (!nama || !asrama) throw new Error('Nama dan asrama harus diisi');
  if (GURU_NAMA.indexOf(kk(nama)) >= 0) throw new Error('Nama ini tidak bisa dipakai');
  const kc = kelasList().find(x => kk(x) === kk(kelas));
  if (!kc) throw new Error('Pilih kelas dari daftar');
  kelas = kc; // simpan persis seperti di daftar supaya tidak ada ragam penulisan
  if (!/^\d{4}$/.test(String(pin))) throw new Error('PIN harus 4 angka');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (rows('Siswa').some(r => String(r[1]).toLowerCase() === nama.toLowerCase()))
      throw new Error('Nama sudah terdaftar. Tambahkan inisial jika namanya sama.');
    const id = 'S' + Utilities.getUuid().slice(0, 8);
    const garam = Utilities.getUuid().slice(0, 8);
    sh('Siswa').appendRow([id, nama, kelas, asrama, hash(pin, garam), garam, new Date()]);
    cache().remove('sl');
    return { token: mkToken(id) };
  } finally { lock.releaseLock(); }
}
// satu pintu masuk untuk guru dan siswa: guru dikenali dari namanya + password di Config.gs
function masuk(nama, pin) {
  const n = kk(nama);
  if (GURU_NAMA.indexOf(n) >= 0) {
    const gagal = limit('f_guru');
    if (String(pin) !== PASS_GURU) { gagal(); throw new Error('Nama atau PIN salah'); }
    return { token: mkToken('guru') };
  }
  const key = String(nama).trim().toLowerCase();
  const gagal = limit('f_' + key.slice(0, 60));
  const r = rows('Siswa').find(r => String(r[1]).toLowerCase() === key);
  if (!r || hash(pin, r[5]) !== r[4]) { gagal(); throw new Error('Nama atau PIN salah'); }
  return { token: mkToken(r[0]) };
}

// ---- data kelas ----
function roster(token) {
  const m = need(token), st = sesi();
  if (!aktif(m, st)) return [];
  return dalamKelas(st).slice(0, MAKS);
}

// daftar rombel (kelas) yang sudah punya siswa + kelas yang sedang berjalan
function statusKelas(token) {
  need(token, 'guru');
  cache().remove('sl'); // baca ulang spreadsheet supaya perubahan yang diedit langsung di Sheets ikut terbaca
  const g = {};
  siswaList().forEach(x => { const k = kk(x.kelas); if (!g[k]) g[k] = { k: x.kelas, n: 0 }; g[k].n++; });
  return { st: cache().get('st') || '', kelas: Object.keys(g).map(k => g[k]) };
}

// guru mengatur tahap pelajaran. Setiap sesi punya sid sendiri, semua data kelas terikat ke sid
function setState(token, o, reset) {
  need(token, 'guru');
  if (reset) cache().remove('sl'); // sesi baru: daftar siswa dibaca ulang dari spreadsheet
  cache().put('st', JSON.stringify(o), 21600);
  return true;
}

// guru mengakhiri kelas: hapus obrolan, tangan, dan jawaban sesi ini
function akhiri(token) {
  need(token, 'guru');
  const c = cache(), st = sesi(), sid = st.sid || 0;
  try { simpanNilaiOtomatis(st); } catch (e) {}   // nilai ronde terakhir diamankan dulu supaya tidak hilang
  jget('vl_' + sid, []).forEach(n => c.remove('vn_' + sid + '_' + n));
  ['cg_', 'cs_', 'h_', 'v_', 'kick_', 'q_', 'wq_', 'wc_', 'hp_', 'cl_', 'vl_'].forEach(p => c.remove(p + sid));
  for (let r = 0; r <= (st.rd || 0); r++) c.remove('jw_' + sid + '_' + r);
  c.put('st', JSON.stringify({ fase: 0, sid: 0, ended: Date.now() }), 21600);
  try { bersihkanRiwayat(); } catch (e) {}
  return true;
}

// Lembar yang dikosongkan (kecuali baris judul) saat kelas diakhiri. Bisa diubah di Config.gs: RIWAYAT_HAPUS
// Bawaan: riwayat obrolan, jawaban, dan log pantauan dihapus; absensi dan nilai tetap disimpan.
function riwayatHapus() { return (typeof RIWAYAT_HAPUS !== 'undefined' && Array.isArray(RIWAYAT_HAPUS)) ? RIWAYAT_HAPUS : ['Chat', 'Jawaban', 'Log']; }
function bersihkanRiwayat() {
  const ss = SpreadsheetApp.getActive();
  riwayatHapus().forEach(n => {
    const s = ss.getSheetByName(n);
    if (!s) return;
    const last = s.getLastRow();
    if (last > 1) s.deleteRows(2, last - 1);
  });
}

// dipanggil tiap beberapa detik oleh semua laptop
function sync(token, pos, chatN, pmN, sgN) {
  const m = need(token), c = cache(), st = sesi(), sid = st.sid || 0;
  const out = { sid: sid, st: c.get('st') || '', kelas: st.kelas || '', now: Date.now() };
  if (!sid) { out.rv = '0'; out.pos = {}; out.chat = []; return out; }
  if (!aktif(m, st)) { out.luar = true; return out; }
  if (dikeluarkan(m, st)) { out.kick = true; return out; }
  const list = dalamKelas(st);
  out.rv = sid + ':' + list.length;
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number')
    c.put('p_' + m.id, [Math.round(pos.x), Math.round(pos.y), pos.s ? 1 : 0].join(','), 30);
  c.put('ls_' + m.id, '1', 20); // tanda sedang online (siswa dan guru)
  const ids = list.slice(0, MAKS).map(x => x.id).concat('guru');
  const raw = c.getAll(ids.map(i => 'p_' + i));
  const P = {};
  ids.forEach(i => { const v = raw['p_' + i]; if (v) P[i] = v.split(',').map(Number); });
  out.pos = P;
  out.tanya = jget('q_' + sid, []);
  out.warna = jget('cl_' + sid, {});
  out.hapus = jget('hp_' + sid, []);
  if (st.wc && st.wc.auto && jget('wq_' + sid, []).length) prosesWC(st);
  const wcq = jget('wq_' + sid, []), wcm = wcAktif(sid);
  if (m.role === 'guru') { out.wcq = wcq; out.wcm = wcm; }
  else {
    if (wcm[m.id]) out.wc = { st: 'dalam', until: wcm[m.id] };
    else if (wcq.indexOf(m.id) >= 0) out.wc = { st: 'minta', pos: wcq.indexOf(m.id) + 1 };
    else if (c.get('wt_' + m.id)) out.wc = { st: 'tolak' };
  }
  out.chat = jget('cg_' + sid, []).concat(jget('cs_' + sid, [])).filter(x => x.n > (Number(chatN) || 0)).sort((a, b) => a.n - b.n);
  out.pm = jget('pi_' + sid + '_' + m.id, []).filter(x => x.n > (Number(pmN) || 0));   // pesan pribadi (HP)
  out.sg = jget('sg_' + sid + '_' + m.id, []).filter(x => x.n > (Number(sgN) || 0));   // sinyal video call
  const rd = st.rd || 0;
  if (m.role === 'guru') {
    out.hands = jget('h_' + sid, []);
    out.jw = jget('jw_' + sid + '_' + rd, []);
    const ls = c.getAll(list.slice(0, MAKS).map(x => 'ls_' + x.id));
    out.online = Object.keys(ls).map(k => k.slice(3));
    out.pant = jget('v_' + sid, {});
    out.kicked = jget('kick_' + sid, []);
  }
  else if (st.fase === 4) out.nilai = hitung(m.id, sid, rd);
  return out;
}

// chat: guru dan siswa, terikat ke sesi. Pesan guru disimpan terpisah supaya tidak tertimpa chat siswa
function kirimChat(token, text) {
  const m = need(token), c = cache(), st = sesi(), sid = st.sid || 0, guru = m.role === 'guru';
  if (!sid) throw new Error('Kelas belum dimulai');
  text = String(text).trim().slice(0, guru ? 400 : 200);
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
  const msg = simpanPesan(c, sid, guru, { t: text, id: m.id, nm: guru ? 'Pak Afif' : m.name, g: guru });
  if (disensor) msg.s = 1;
  sh('Chat').appendRow([new Date(), m.id, msg.nm, disensor ? '[DISENSOR] ' + asli : text]);
  if (disensor) catat(m, sid, 'kata_kasar');
  return msg;
}

// siswa angkat tangan saat absensi
function angkatTangan(token) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  if (st.fase !== 1) throw new Error('Absensi belum dibuka');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const key = 'h_' + st.sid, h = jget(key, []);
    if (h.indexOf(m.id) < 0) { h.push(m.id); cache().put(key, JSON.stringify(h), 21600); }
  } finally { lock.releaseLock(); }
  return true;
}

function simpanAbsensi(token, list) {
  need(token, 'guru');
  const d = today(), s = sh('Absensi');
  list.forEach(x => s.appendRow([d, x.id, x.nama, x.kelas, x.asrama, x.st]));
  return true;
}

// ---- soal buatan guru ----
// ---- penyimpanan cache untuk teks panjang (CacheService hanya 100 KB per kunci, jadi dipecah) ----
function cacheBigPut_(key, str, ttl) {
  str = String(str);
  const n = Math.max(1, Math.ceil(str.length / 24000)), o = {};
  for (let i = 0; i < n; i++) o[key + '#' + i] = str.slice(i * 24000, (i + 1) * 24000) || ' ';
  o[key + '#n'] = String(n);
  try { cache().putAll(o, ttl); } catch (e) {}
}
function cacheBigGet_(key) {
  const c = cache(), n = Number(c.get(key + '#n') || 0);
  if (!n) return null;
  const ks = [];
  for (let i = 0; i < n; i++) ks.push(key + '#' + i);
  const raw = c.getAll(ks);
  let s = '';
  for (let i = 0; i < n; i++) {
    const p = raw[key + '#' + i];
    if (p === undefined || p === null) return null;
    s += p;
  }
  return s;
}
function cacheBigDel_(key) {
  const c = cache(), n = Number(c.get(key + '#n') || 0), ks = [key + '#n'];
  for (let i = 0; i < n; i++) ks.push(key + '#' + i);
  c.removeAll(ks);
}

// Bank soal disimpan di baris 2, dipecah ke kolom A sampai D (satu sel spreadsheet maksimal 50.000 huruf)
const SOAL_POTONG = 45000, SOAL_KOLOM = 4, SOAL_MAKS = 170000, SOAL_Q_MAKS = 5000, SOAL_O_MAKS = 500, SOAL_CT_MAKS = 8000;
function soalFull() {
  let s = cacheBigGet_('sf');
  if (s === null) {
    const r = sh('BankSoal').getRange(2, 1, 1, SOAL_KOLOM).getValues()[0];
    s = r.map(x => String(x || '')).join('');
    if (s.trim()) cacheBigPut_('sf', s, 600);   // bank kosong tidak disimpan di cache supaya tidak basi
  }
  s = s.trim();
  return s ? JSON.parse(s) : null;
}
function getSoal(token) {
  const m = need(token);
  const j = soalFull();
  if (!j) return '';
  return JSON.stringify(m.role === 'guru' ? j : j.map(x => ({ tipe: x.tipe, q: x.q, o: x.o, cid: x.cid, ct: x.ct })));
}
function simpanSoal(token, json) {
  need(token, 'guru');
  json = String(json);
  if (json.length > SOAL_MAKS + 30000) throw new Error('Terlalu panjang. Persingkat soal.');
  const j = JSON.parse(json);
  if (!Array.isArray(j)) throw new Error('Format salah');
  j.forEach(x => {
    if (x.tipe !== 'pg' && x.tipe !== 'tulis') throw new Error('Jenis soal salah');
    if (!String(x.q).trim()) throw new Error('Ada soal kosong');
    if (x.tipe === 'pg' && (!Array.isArray(x.o) || x.o.length !== 4 || x.a < 0 || x.a > 3)) throw new Error('Pilihan ganda harus 4 pilihan');
    x.q = String(x.q).slice(0, SOAL_Q_MAKS);
    // soal cerita: cid = kelompok soal, ct = teks cerita (hanya di soal pertama kelompok)
    x.cid = String(x.cid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
    if (!x.cid) { delete x.cid; delete x.ct; } else if (x.ct !== undefined) x.ct = String(x.ct).slice(0, SOAL_CT_MAKS); else delete x.ct;
    if (Array.isArray(x.o)) x.o = x.o.map(o => String(o).slice(0, SOAL_O_MAKS));
  });
  j.forEach(x => { x.poin = Math.max(1, Math.min(100, Number(x.poin) || 10)); });
  const out = JSON.stringify(j);
  if (out.length > SOAL_MAKS) throw new Error('Terlalu panjang (' + out.length + ' huruf, maksimal ' + SOAL_MAKS + '). Persingkat atau kurangi soal.');
  const parts = [];
  for (let i = 0; i < SOAL_KOLOM; i++) parts.push(out.slice(i * SOAL_POTONG, (i + 1) * SOAL_POTONG));
  const rg = sh('BankSoal').getRange(2, 1, 1, SOAL_KOLOM);
  rg.setNumberFormat('@');       // teks biasa, supaya potongan tidak dibaca sebagai angka atau rumus
  rg.setValues([parts]);
  cacheBigDel_('sf');
  return true;
}

// siswa menjawab soal yang sedang dibuka guru
function jawab(token, no, ans) {
  const m = need(token, 'siswa');
  const st = sesi();
  wajibKelas(m, st);
  no = Number(no);
  if (st.fase !== 3 || st.q !== no) throw new Error('Soal ini sudah ditutup');
  const j = soalFull();
  const q = j && j[no];
  if (!q) throw new Error('Soal tidak ditemukan');
  const rd = st.rd || 0, kunci = 'ja_' + (st.sid || 0) + '_' + rd + '_' + m.id + '_' + no;
  if (cache().get(kunci)) throw new Error('Kamu sudah menjawab soal ini');
  let teks, benar = null;
  if (q.tipe === 'pg') {
    ans = Number(ans);
    if (!(ans >= 0 && ans <= 3)) throw new Error('Pilihan salah');
    benar = ans === q.a;
    teks = 'ABCD'[ans] + '. ' + q.o[ans];
  } else {
    teks = String(ans).trim().slice(0, 500);
    if (!teks) throw new Error('Jawaban kosong');
  }
  const poin = Number(q.poin) || 10, skor = benar === null ? null : (benar ? poin : 0);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (cache().get(kunci)) throw new Error('Kamu sudah menjawab soal ini');
    cache().put(kunci, '1', 21600);
    const jk = 'jw_' + st.sid + '_' + rd, l = jget(jk, []);
    l.push({ id: m.id, nama: m.name, no: no, jawaban: teks.length > 300 ? teks.slice(0, 300) + '…' : teks, benar: benar, skor: skor });
    cache().put(jk, JSON.stringify(l), 21600);
  } finally { lock.releaseLock(); }
  sh('Jawaban').appendRow([today(), m.id, m.name, no + 1, q.tipe, q.q, teks, benar === null ? '' : (benar ? 'benar' : 'salah'), skor === null ? '' : skor]);
  return { benar: benar, kunci: q.tipe === 'pg' ? q.a : -1 };
}

// ---- penilaian ----
function hitung(id, sid, rd) {
  const j = soalFull() || [];
  const jw = jget('jw_' + sid + '_' + rd, []).filter(x => x.id === id);
  let skor = 0, belum = 0;
  jw.forEach(x => { if (x.skor === null || x.skor === undefined) belum++; else skor += x.skor; });
  const maks = j.reduce((a, q) => a + (Number(q.poin) || 10), 0);
  return { skor: skor, maks: maks, nilai: maks ? Math.round(skor / maks * 100) : 0, dijawab: jw.length, total: j.length, belum: belum };
}

// guru memberi skor jawaban tertulis
function beriSkor(token, id, no, skor) {
  need(token, 'guru');
  const st = sesi(), rd = st.rd || 0, jk = 'jw_' + st.sid + '_' + rd;
  no = Number(no);
  const l = jget(jk, []);
  const e = l.find(x => x.id === id && x.no === no);
  if (!e) throw new Error('Jawaban tidak ditemukan');
  const q = (soalFull() || [])[no];
  const maks = q ? (Number(q.poin) || 10) : 10;
  skor = Math.max(0, Math.min(maks, Number(skor) || 0));
  e.skor = skor;
  cache().put(jk, JSON.stringify(l), 21600);
  try {
    const s = sh('Jawaban'), v = s.getDataRange().getValues();
    for (let i = v.length - 1; i >= 1; i--) {
      if (v[i][1] === id && Number(v[i][3]) === no + 1) { s.getRange(i + 1, 9).setValue(skor); break; }
    }
  } catch (err) {}
  return skor;
}

// simpan nilai akhir per siswa (kirim ulang = memperbarui, tidak dobel)
function simpanNilai(token, list) {
  need(token, 'guru');
  upsertNilai(list, String(sesi().sid || 0));
  return true;
}
// saat kelas diakhiri, nilai ronde terakhir ikut disimpan otomatis
function simpanNilaiOtomatis(st) {
  if (!st.sid || !st.rd) return;
  const soal = soalFull();
  if (!soal || !soal.length) return;
  const list = dalamKelas(st).map(x => { const h = hitung(x.id, st.sid, st.rd); return { id: x.id, nama: x.name, kelas: x.kelas, skor: h.skor, maks: h.maks, nilai: h.nilai }; });
  upsertNilai(list, String(st.sid));
}
function upsertNilai(list, sid) {
  const s = sh('Nilai'), d = today();
  const v = s.getDataRange().getValues();
  list.forEach(x => {
    let baris = 0;
    for (let i = 1; i < v.length; i++) { if (String(v[i][1]) === sid && v[i][2] === x.id) { baris = i + 1; break; } }
    const isi = [Number(x.skor) || 0, Number(x.maks) || 0, Number(x.nilai) || 0];
    if (baris) { for (let k = 0; k < 3; k++) s.getRange(baris, 6 + k).setValue(isi[k]); }
    else { s.appendRow([d, sid, x.id, x.nama, x.kelas, isi[0], isi[1], isi[2]]); v.push([d, sid, x.id]); }
  });
}

// ---- pantauan: siswa melapor keluar tab / layar penuh ----
function lapor(token, jenis) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  if (['keluar_tab', 'keluar_layar_penuh', 'layar_penuh_gagal'].indexOf(jenis) < 0) throw new Error('Jenis salah');
  const c = cache(), rk = 'lp_' + m.id + jenis;
  if (c.get(rk)) return true;
  c.put(rk, '1', 2);
  catat(m, st.sid, jenis);
  return true;
}
// catat kejadian siswa (dihitung di pantauan guru dan ditulis ke lembar Log)
function catat(m, sid, jenis) {
  const c = cache();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const k = 'v_' + sid, v = jget(k, {});
    const e = v[m.id] || { n: 0 };
    e.n++; e.j = jenis; e.t = Date.now();
    v[m.id] = e;
    c.put(k, JSON.stringify(v), 21600);
  } finally { lock.releaseLock(); }
  sh('Log').appendRow([new Date(), m.id, m.name, jenis]);
}

// ---- guru mengeluarkan / mengizinkan siswa pada sesi ini ----
function ubahKick(token, id, masuk) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) throw new Error('Kelas belum dimulai');
  const s = dalamKelas(st).find(x => x.id === id);
  if (!s) throw new Error('Siswa tidak ditemukan');
  const c = cache(), k = 'kick_' + st.sid;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let l = jget(k, []);
    l = masuk ? l.filter(x => x !== id) : (l.indexOf(id) < 0 ? l.concat(id) : l);
    c.put(k, JSON.stringify(l), 21600);
  } finally { lock.releaseLock(); }
  if (!masuk) { c.remove('p_' + id); c.remove('ls_' + id); }
  sh('Log').appendRow([new Date(), id, s.name, masuk ? 'diizinkan_lagi' : 'dikeluarkan_guru']);
  return true;
}
function keluarkan(token, id) { return ubahKick(token, id, false); }
function izinkan(token, id) { return ubahKick(token, id, true); }

// ---- angkat tangan untuk bertanya saat pelajaran ----
function tanya(token, naik) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  if (st.fase !== 2) throw new Error('Angkat tangan untuk bertanya hanya saat pelajaran');
  const c = cache(), rk = 'tq_' + m.id;
  if (c.get(rk)) throw new Error('Terlalu cepat, coba lagi sebentar');
  c.put(rk, '1', 1);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const k = 'q_' + st.sid;
    let l = jget(k, []);
    if (naik) { if (l.indexOf(m.id) < 0) l.push(m.id); } else l = l.filter(x => x !== m.id);
    c.put(k, JSON.stringify(l), 21600);
  } finally { lock.releaseLock(); }
  return true;
}
// guru menurunkan tangan satu siswa (id) atau semuanya ('*')
function turunTanya(token, id) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) throw new Error('Kelas belum dimulai');
  const k = 'q_' + st.sid;
  cache().put(k, JSON.stringify(id === '*' ? [] : jget(k, []).filter(x => x !== id)), 21600);
  return true;
}

// ---- izin kamar mandi (batas orang dan menit ditentukan guru) ----
function wcSet(st) { return Object.assign({ max: 2, menit: 5, auto: false }, st.wc || {}); }
function istirahatAktif(st) { return !!st.istirahat && Date.now() < st.istirahat.sampai; }
// daftar siswa yang sedang di kamar mandi (yang sudah lewat waktunya dibuang)
function wcAktif(sid) {
  const m = jget('wc_' + sid, {}), now = Date.now(), r = {};
  Object.keys(m).forEach(id => { if (m[id] > now) r[id] = m[id]; });
  return r;
}
// siswa meminta izin (naik=true) atau membatalkan (naik=false)
function izinWC(token, naik) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  if (istirahatAktif(st)) throw new Error('Sedang istirahat');
  const c = cache(), rk = 'wr_' + m.id;
  if (c.get(rk)) throw new Error('Terlalu cepat, coba lagi sebentar');
  c.put(rk, '1', 1);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const kq = 'wq_' + st.sid;
    let q = jget(kq, []);
    if (naik) {
      if (wcAktif(st.sid)[m.id]) throw new Error('Kamu sedang di kamar mandi');
      if (q.indexOf(m.id) < 0) q.push(m.id);
      c.remove('wt_' + m.id);
    } else q = q.filter(x => x !== m.id);
    c.put(kq, JSON.stringify(q), 21600);
  } finally { lock.releaseLock(); }
  if (naik) prosesWC(st);
  return true;
}
// setujui otomatis sesuai batas jika guru mengaktifkan mode otomatis
function prosesWC(st) {
  const s = wcSet(st);
  if (!s.auto) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { terimaAntrean(st, s); } finally { lock.releaseLock(); }
}
function terimaAntrean(st, s) {
  const c = cache(), kq = 'wq_' + st.sid, km = 'wc_' + st.sid;
  let q = jget(kq, []);
  const m = wcAktif(st.sid), now = Date.now();
  let ubah = false;
  while (q.length && Object.keys(m).length < s.max) {
    const id = q.shift();
    m[id] = now + s.menit * 60000;
    ubah = true;
    const x = siswaList().find(y => y.id === id);
    sh('Log').appendRow([new Date(), id, x ? x.name : '', 'izin_wc_' + s.menit + 'mnt']);
  }
  if (ubah) { c.put(kq, JSON.stringify(q), 21600); c.put(km, JSON.stringify(m), 21600); }
}
// guru menyetujui (ya=true) atau menolak (ya=false)
function setujuiWC(token, id, ya) {
  need(token, 'guru');
  const st = sesi(), s = wcSet(st), c = cache();
  if (!st.sid) throw new Error('Kelas belum dimulai');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const kq = 'wq_' + st.sid, km = 'wc_' + st.sid;
    const q = jget(kq, []), m = wcAktif(st.sid);
    if (q.indexOf(id) < 0) throw new Error('Permintaan tidak ada lagi');
    if (ya) {
      if (Object.keys(m).length >= s.max) throw new Error('Kamar mandi penuh (batas ' + s.max + ' orang)');
      m[id] = Date.now() + s.menit * 60000;
      c.put(km, JSON.stringify(m), 21600);
      const x = siswaList().find(y => y.id === id);
      sh('Log').appendRow([new Date(), id, x ? x.name : '', 'izin_wc_' + s.menit + 'mnt']);
    } else c.put('wt_' + id, '1', 20);
    c.put(kq, JSON.stringify(q.filter(x => x !== id)), 21600);
  } finally { lock.releaseLock(); }
  return true;
}
// siswa kembali sendiri, atau guru memanggil kembali (id)
function kembaliWC(token, id) {
  const m = need(token), st = sesi();
  if (m.role === 'siswa') { wajibKelas(m, st); id = m.id; }
  const c = cache(), km = 'wc_' + st.sid;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const mp = wcAktif(st.sid);
    delete mp[id];
    c.put(km, JSON.stringify(mp), 21600);
  } finally { lock.releaseLock(); }
  if (st.wc && st.wc.auto) prosesWC(st);
  return true;
}

// ---- istirahat: waktu dihitung server supaya jam laptop yang berbeda tidak berpengaruh ----
function mulaiIstirahat(token, menit, guruIkut) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) throw new Error('Kelas belum dimulai');
  menit = Math.max(1, Math.min(60, Number(menit) || 15));
  st.istirahat = { sampai: Date.now() + menit * 60000, menit: menit, guru: !!guruIkut };
  const c = cache();
  c.put('st', JSON.stringify(st), 21600);
  c.remove('wq_' + st.sid); c.remove('wc_' + st.sid);
  sh('Log').appendRow([new Date(), 'guru', 'Pak Afif', 'istirahat_mulai_' + menit + 'mnt']);
  return st.istirahat;
}
function selesaiIstirahat(token) {
  need(token, 'guru');
  const st = sesi();
  delete st.istirahat;
  cache().put('st', JSON.stringify(st), 21600);
  sh('Log').appendRow([new Date(), 'guru', 'Pak Afif', 'istirahat_selesai']);
  return true;
}

// nomor pesan + simpan ke daftar pesan guru / siswa (dipakai chat biasa dan voice note)
function simpanPesan(c, sid, guru, data) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const n = Math.max(Number(c.get('cn') || 0) + 1, Date.now());
    c.put('cn', String(n), 21600);
    const msg = Object.assign({ n: n }, data);
    const key = (guru ? 'cg_' : 'cs_') + sid;
    const l = jget(key, []);
    l.push(msg);
    c.put(key, JSON.stringify(l.slice(guru ? -30 : -60)), 21600);
    return msg;
  } finally { lock.releaseLock(); }
}

// ---- voice note (audio disimpan sementara di cache, dihapus saat kelas berakhir) ----
function kirimVN(token, data, durMs, mime) {
  const m = need(token), c = cache(), st = sesi(), sid = st.sid || 0, guru = m.role === 'guru';
  if (!sid) throw new Error('Kelas belum dimulai');
  if (!guru) {
    wajibKelas(m, st);
    if (st.mute) throw new Error('Chat dikunci guru');
    if (st.vn === false) throw new Error('Voice note siswa dimatikan guru');
  }
  data = String(data);
  if (data.length < 400 || data.length > 90000) throw new Error('Voice note kosong atau terlalu panjang (maksimal sekitar 15 detik)');
  if (c.get('rv_' + m.id)) throw new Error('Tunggu beberapa detik sebelum kirim voice note lagi');
  c.put('rv_' + m.id, '1', guru ? 2 : 4);
  // tolak rekaman yang sama persis (mencegah voice note terkirim dobel)
  const mid = Math.floor(data.length / 2);
  const sig = data.length + ':' + data.slice(0, 60) + data.slice(mid, mid + 60) + data.slice(-60);
  if (c.get('vd_' + m.id) === sig) throw new Error('Voice note ini sudah terkirim');
  c.put('vd_' + m.id, sig, 120);
  durMs = Math.max(500, Math.min(20000, Number(durMs) || 0));
  mime = String(mime || '');
  if (['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'].indexOf(mime.split(';')[0]) < 0) mime = 'audio/webm';
  const msg = simpanPesan(c, sid, guru, { t: '🎤 Voice note', id: m.id, nm: guru ? 'Pak Afif' : m.name, g: guru, v: 1, d: durMs });
  c.put('vn_' + sid + '_' + msg.n, JSON.stringify({ d: data, m: mime }), 21600);
  const vl = jget('vl_' + sid, []); vl.push(msg.n); c.put('vl_' + sid, JSON.stringify(vl.slice(-120)), 21600);
  sh('Chat').appendRow([new Date(), m.id, msg.nm, '[VOICE NOTE ' + Math.round(durMs / 1000) + ' dtk]']);
  return msg;
}
function ambilVN(token, n) {
  const m = need(token), st = sesi();
  if (m.role === 'siswa') wajibKelas(m, st);
  const v = cache().get('vn_' + (st.sid || 0) + '_' + Number(n));
  if (!v) throw new Error('Voice note sudah dihapus');
  return JSON.parse(v);
}
// guru menghapus pesan (teks atau voice note)
function hapusPesan(token, n) {
  need(token, 'guru');
  const st = sesi(), sid = st.sid || 0, c = cache();
  n = Number(n);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ['cg_', 'cs_'].forEach(p => {
      const l = jget(p + sid, []);
      if (l.some(x => x.n === n)) c.put(p + sid, JSON.stringify(l.filter(x => x.n !== n)), 21600);
    });
    const h = jget('hp_' + sid, []); h.push(n); c.put('hp_' + sid, JSON.stringify(h.slice(-150)), 21600);
  } finally { lock.releaseLock(); }
  c.remove('vn_' + sid + '_' + n);
  return true;
}

// ---- warna pakaian avatar (hanya warna dari daftar ini yang diterima) ----
const BAJU = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#5e35b1', '#d81b60', '#8d6e63', '#546e7a', '#ffffff', '#212121'];
const CELANA = ['#263238', '#37474f', '#1a237e', '#4e342e', '#6d4c41', '#455a64', '#33691e', '#b71c1c', '#bdbdbd', '#000000'];
function setWarna(token, baju, celana) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  if (BAJU.indexOf(baju) < 0 || CELANA.indexOf(celana) < 0) throw new Error('Warna tidak tersedia');
  const c = cache(), rk = 'cw_' + m.id;
  if (c.get(rk)) throw new Error('Terlalu cepat, coba lagi sebentar');
  c.put(rk, '1', 1);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const k = 'cl_' + st.sid, mp = jget(k, {});
    mp[m.id] = [baju, celana];
    c.put(k, JSON.stringify(mp), 21600);
  } finally { lock.releaseLock(); }
  try { // diingat untuk pertemuan berikutnya
    const s = sh('Siswa'), v = s.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] === m.id) { s.getRange(i + 1, 8).setValue(baju); s.getRange(i + 1, 9).setValue(celana); break; }
    c.remove('sl');
  } catch (e) {}
  return true;
}
