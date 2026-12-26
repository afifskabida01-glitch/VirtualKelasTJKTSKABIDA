// Fitur.gs - reaksi paham, kuis kilat, bonus guru, prestasi, materi & tugas, rekap, dan mode ujian.
// File BARU: tambahkan di editor Apps Script (+ > Script), namai "Fitur". Bekerja bersama Game.gs dan Pin.gs terbaru.
// Code.gs dan Config.gs tidak diubah.

const KUIS_CEPAT_MS = 3000;
const MISI = [
  { id: 'soal',   n: 'Kerjakan 3 soal',               target: 3, poin: 10 },
  { id: 'kantin', n: 'Beli sesuatu di kantin',         target: 1, poin: 5 },
  { id: 'game',   n: 'Main 1 game',                    target: 1, poin: 5 },
  { id: 'chat',   n: 'Kirim 2 pesan di chat',          target: 2, poin: 5 },
  { id: 'reaksi', n: 'Beri reaksi paham / belum paham', target: 1, poin: 5 }
];
const LENCANA = {
  hadir:      { n: 'Rajin Hadir',   e: '📅', d: 'Hadir 5 pertemuan berturut-turut' },
  cepat:      { n: 'Si Cepat',      e: '⚡', d: 'Menjawab benar kuis kilat kurang dari 3 detik' },
  juara:      { n: 'Juara Kuis',    e: '🏆', d: 'Peringkat 1 di kuis kilat' },
  sempurna:   { n: 'Nilai Sempurna', e: '💯', d: 'Nilai 100 pada satu ronde soal' },
  koki:       { n: 'Koki Handal',   e: '👨‍🍳', d: 'Berhasil memasak 9 kali' },
  dermawan:   { n: 'Dermawan',      e: '🎁', d: 'Mentraktir teman 3 kali' },
  kutubuku:   { n: 'Kutu Buku',     e: '📚', d: 'Mengumpulkan 500 poin' },
  kolektor:   { n: 'Kolektor',      e: '🎩', d: 'Memiliki 3 aksesori atau warna' },
  anakkantin: { n: 'Anak Kantin',   e: '🍽', d: 'Membeli makanan 10 kali' }
};

function kursSesi_(st) { return Math.max(0, Math.min(100000, Math.round(Number(st.kurs)))) || (st.kurs === 0 ? 0 : KURS_AWAL); }

// ---------- prestasi: misi harian dan lencana ----------
function aksi_(p, jenis, n) {
  if (!p.pres || typeof p.pres !== 'object') p.pres = {};
  const pr = p.pres;
  pr.st = pr.st || {};
  pr.st[jenis] = (pr.st[jenis] || 0) + n;
  const d = today();
  if (!pr.md || pr.md.d !== d) pr.md = { d: d, c: {}, done: [] };
  pr.md.c[jenis] = (pr.md.c[jenis] || 0) + n;
  MISI.forEach(ms => {
    if (ms.id === jenis && pr.md.c[jenis] >= ms.target && pr.md.done.indexOf(ms.id) < 0) { pr.md.done.push(ms.id); p.poin += ms.poin; }
  });
  lencana_(p);
}
function lencana_(p) {
  const pr = p.pres || (p.pres = {});
  pr.bg = pr.bg || [];
  const st = pr.st || {};
  const koleksi = Object.keys(p.barang || {}).reduce((a, k) => a + (p.barang[k] || []).length, 0);
  const cek = {
    sempurna: () => st.sempurna >= 1, cepat: () => st.cepat >= 1, juara: () => st.juara >= 1, koki: () => p.masak >= 9,
    dermawan: () => st.traktir >= 3, kutubuku: () => p.poin >= 500, kolektor: () => koleksi >= 3, anakkantin: () => st.kantin >= 10
  };
  Object.keys(cek).forEach(id => { if (pr.bg.indexOf(id) < 0 && cek[id]()) pr.bg.push(id); });
}
function catatAksi_(m, jenis, n) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { const p = profMuat_(m); aksi_(p, jenis, n); profTulis_(p); } finally { lock.releaseLock(); }
}
// aksi ringan (chat, reaksi, game): dibatasi per hari lewat cache supaya tidak menulis spreadsheet terus-menerus
function aksiRingan_(m, jenis) {
  const ms = MISI.filter(x => x.id === jenis)[0], batas = ms ? ms.target : 1;
  const c = cache(), kk = 'ar_' + jenis + '_' + m.id + '_' + today();
  const n = Number(c.get(kk) || 0);
  if (n >= batas) return;
  c.put(kk, String(n + 1), 21600);
  catatAksi_(m, jenis, 1);
}
function catatGame(token) { const m = need(token, 'siswa'); aksiRingan_(m, 'game'); return true; }

// 5 pertemuan berturut-turut hadir (berdasarkan lembar Absensi)
// tanggal dari lembar bisa berupa teks atau objek tanggal: samakan menjadi yyyy-MM-dd (WIB)
function tgl_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd');
  return String(v || '').slice(0, 10);
}
function hadirBeruntun_(id) {
  const v = rows('Absensi'), tgl = [], per = {};
  v.forEach(r => { const d = tgl_(r[0]); if (tgl.indexOf(d) < 0) tgl.push(d); if (r[1] === id) per[d] = String(r[5]); });
  let best = 0, cur = 0;
  tgl.forEach(d => { if (per[d] === 'H') { cur++; best = Math.max(best, cur); } else cur = 0; });
  return best;
}
function prestasiSaya(token) {
  const m = need(token, 'siswa');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = profMuat_(m);
    lencana_(p);
    if (!(p.pres.bg || []).includes('hadir') && hadirBeruntun_(m.id) >= 5) p.pres.bg.push('hadir');
    profTulis_(p);
    return { pres: p.pres, poin: p.poin, misi: MISI, lencana: LENCANA };
  } finally { lock.releaseLock(); }
}
// peringkat poin hanya untuk satu kelas: kelas siswa itu sendiri, atau kelas yang sedang berjalan bagi guru
function peringkat(token, kelas) {
  const m = need(token);
  let kls = '';
  if (m.role === 'siswa') kls = kk(m.kelas);
  else { const st = sesi(); kls = st.sid ? kk(st.kelas) : kk(kelas || ''); }
  const key = 'pg_' + kls;
  let r = jget(key, null);
  const sl = siswaList();
  if (!r) {
    const kid = {}, lab = {};
    sl.forEach(x => { kid[x.id] = kk(x.kelas); lab[x.id] = x.kelas; });
    const v = profSheet_().getDataRange().getValues();
    r = [];
    for (let i = 1; i < v.length; i++) {
      const id = v[i][0];
      if (!id || kid[id] === undefined) continue;          // hanya siswa yang masih terdaftar
      if (kls && kid[id] !== kls) continue;
      r.push({ n: v[i][1], p: Number(v[i][6]) || 0, k: lab[id] });
    }
    r.sort((a, b) => b.p - a.p);
    r = r.slice(0, 10);
    cache().put(key, JSON.stringify(r), 30);
  }
  const x = sl.filter(y => kk(y.kelas) === kls)[0];
  return { kelas: kls ? (x ? x.kelas : kls) : '', list: r };
}

// ---------- reaksi "paham / belum paham" ----------
function reaksiKirim(token, r) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  if (r !== 'p' && r !== 'b' && r !== '') throw new Error('Reaksi salah');
  const c = cache(), k = 'rx_' + st.sid + '_' + m.id;
  if (r === '') c.remove(k); else { c.put(k, r, 21600); aksiRingan_(m, 'reaksi'); }
  return true;
}
function reaksiStatus(token) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) return {};
  const ids = dalamKelas(st).map(x => x.id);
  const raw = cache().getAll(ids.map(i => 'rx_' + st.sid + '_' + i));
  const out = {};
  ids.forEach(i => { const v = raw['rx_' + st.sid + '_' + i]; if (v) out[i] = v; });
  return out;
}
function reaksiReset(token) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) return false;
  const c = cache();
  dalamKelas(st).forEach(x => c.remove('rx_' + st.sid + '_' + x.id));
  return true;
}

// ---------- kuis kilat ----------
function kuisMulai(token, q, o, a, dur, poin) {
  need(token, 'guru');
  const st = sesi();
  if (!st.sid) throw new Error('Kelas belum dimulai');
  q = String(q || '').trim().slice(0, 300);
  if (!q) throw new Error('Pertanyaan kosong');
  if (!Array.isArray(o) || o.length !== 4) throw new Error('Harus ada 4 pilihan');
  o = o.map(x => String(x || '').trim().slice(0, 100));
  if (o.some(x => !x)) throw new Error('Isi keempat pilihan');
  a = Number(a);
  if (!(a >= 0 && a <= 3)) throw new Error('Kunci jawaban salah');
  dur = Math.max(5, Math.min(120, Math.round(Number(dur) || 20)));
  poin = Math.max(1, Math.min(100, Math.round(Number(poin) || 10)));
  const t0 = Date.now(), id = String(t0);
  cache().put('kz_' + st.sid, JSON.stringify({ id: id, a: a, dur: dur, poin: poin, t0: t0, q: q, o: o }), 21600);
  return { id: id, t0: t0, dur: dur, poin: poin, q: q, o: o };
}
function kuisJawab(token, id, pil) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  const kz = jget('kz_' + st.sid, null);
  if (!kz || String(kz.id) !== String(id)) throw new Error('Kuis ini sudah selesai');
  const el = Date.now() - kz.t0;
  if (el > kz.dur * 1000 + 3000) throw new Error('Waktu habis');
  pil = Number(pil);
  if (!(pil >= 0 && pil <= 3)) throw new Error('Pilihan salah');
  const c = cache(), kj = 'kj_' + kz.id + '_' + m.id;
  if (c.get(kj)) throw new Error('Kamu sudah menjawab kuis ini');
  const benar = pil === kz.a;
  const skor = benar ? Math.max(1, Math.round(kz.poin * (1 - 0.5 * Math.min(1, el / (kz.dur * 1000))))) : 0;
  const rp = skor * kursSesi_(st);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (c.get(kj)) throw new Error('Kamu sudah menjawab kuis ini');
    c.put(kj, JSON.stringify({ p: pil, s: skor, ms: el, n: m.name }), 21600);
    const tk = 'kt_' + st.sid + '_' + m.id;
    c.put(tk, String((Number(c.get(tk)) || 0) + skor), 21600);
    if (skor > 0) {
      const p = profMuat_(m);
      p.saldo += rp; p.poin += skor;
      riwayat_(p, '+', 'Kuis kilat: ' + skor + ' poin', rp);
      if (el < KUIS_CEPAT_MS) aksi_(p, 'cepat', 1);
      profTulis_(p);
      return { benar: benar, skor: skor, rupiah: rp, ms: el, saldo: p.saldo, poin: p.poin, riwayat: p.riwayat };
    }
    return { benar: benar, skor: 0, rupiah: 0, ms: el };
  } finally { lock.releaseLock(); }
}
function kuisPapan(token) {
  need(token);
  const st = sesi(), c = cache();
  if (!st.sid) return null;
  const kz = jget('kz_' + st.sid, null);
  if (!kz) return null;
  const selesai = Date.now() > kz.t0 + kz.dur * 1000 + 3000;
  const sis = dalamKelas(st), nama = {};
  sis.forEach(x => { nama[x.id] = x.name; });
  const raw = c.getAll(sis.map(x => 'kj_' + kz.id + '_' + x.id)), tr = c.getAll(sis.map(x => 'kt_' + st.sid + '_' + x.id));
  const list = [], tot = [];
  sis.forEach(x => {
    const v = raw['kj_' + kz.id + '_' + x.id];
    if (v) { const j = parseJ_(v, null); if (j) list.push({ id: x.id, n: x.name, s: j.s, ms: j.ms }); }
    const t = Number(tr['kt_' + st.sid + '_' + x.id] || 0);
    if (t > 0) tot.push({ id: x.id, n: x.name, s: t });
  });
  list.sort((a, b) => b.s - a.s || a.ms - b.ms);
  tot.sort((a, b) => b.s - a.s);
  return { id: kz.id, selesai: selesai, a: selesai ? kz.a : -1, jawab: list.length, total: sis.length, top: list.slice(0, 5), tot: tot.slice(0, 5), kurs: kursSesi_(st) };
}
// guru menutup kuis: pemenang mendapat lencana "Juara Kuis" (sekali per kuis)
function kuisSelesai(token) {
  need(token, 'guru');
  const st = sesi(), kz = jget('kz_' + st.sid, null);
  if (!kz) return false;
  const pp = kuisPapan(token), c = cache();
  if (pp && pp.top.length && pp.top[0].s > 0 && !c.get('kjuara_' + kz.id)) {
    c.put('kjuara_' + kz.id, '1', 21600);
    const w = pp.top[0];
    catatAksi_({ id: w.id, name: w.n }, 'juara', 1);
  }
  return true;
}

// ---------- bonus apresiasi dari guru ----------
function bonusGuru(token, id, nominal, alasan) {
  need(token, 'guru');
  const st = sesi();
  const s = dalamKelas(st).filter(x => x.id === id)[0];
  if (!s) throw new Error('Siswa tidak ditemukan');
  nominal = Math.round(Number(nominal) || 0);
  if (nominal < 1 || nominal > 200000) throw new Error('Nominal bonus 1 sampai 200.000');
  alasan = String(alasan || 'Apresiasi guru').trim().slice(0, 30) || 'Apresiasi guru';
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = profMuat_({ id: s.id, name: s.name });
    p.saldo += nominal;
    riwayat_(p, '+', 'Bonus: ' + alasan, nominal);
    profTulis_(p);
    const c = cache(), k = 'bn_' + s.id, l = jget(k, []);
    l.push({ n: nominal, a: alasan });
    c.put(k, JSON.stringify(l.slice(-5)), 21600);
  } finally { lock.releaseLock(); }
  sh('Log').appendRow([new Date(), s.id, s.name, 'bonus_guru_' + nominal]);
  return { nama: s.name, nominal: nominal };
}

// ---------- materi dan tugas ----------
function sheetBantu_(nama, judul) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(nama);
  if (!s) { s = ss.insertSheet(nama); s.appendRow(judul); }
  return s;
}
// Materi disimpan di kolom E sampai H (tiap sel maksimal 40.000 huruf, jadi satu materi bisa sampai 150.000 huruf)
const MATERI_MAKS = 150000, MATERI_POTONG = 40000;
function sheetMateri_() {
  const s = sheetBantu_('Materi', ['id', 'waktu', 'judul', 'jenis', 'isi', 'isi2', 'isi3', 'isi4']);
  if (String(s.getRange(1, 6).getValue()) !== 'isi2') s.getRange(1, 6, 1, 3).setValues([['isi2', 'isi3', 'isi4']]);
  return s;
}
function materiPotong_(isi) { const o = []; for (let i = 0; i < 4; i++) o.push(isi.slice(i * MATERI_POTONG, (i + 1) * MATERI_POTONG)); return o; }
function materiIsi_(row) { let s = ''; for (let k = 4; k < 8; k++) s += String(row[k] || ''); return s; }
function materiBersih_(judul, jenis, isi) {
  judul = String(judul || '').trim().slice(0, 80);
  if (!judul) throw new Error('Judul kosong');
  jenis = jenis === 'tugas' ? 'tugas' : 'materi';
  isi = String(isi || '').replace(/\r/g, '').trim();
  if (isi.length > MATERI_MAKS) throw new Error('Isi terlalu panjang (' + isi.length + ' huruf, maksimal ' + MATERI_MAKS + '). Bagi menjadi beberapa materi.');
  return { judul: judul, jenis: jenis, isi: isi };
}
function sheetTugas_() { return sheetBantu_('Tugas', ['waktu', 'id', 'nama', 'kelas', 'materi_id', 'judul', 'jenis', 'hasil']); }

// daftar hanya memuat cuplikan; isi lengkap dibaca lewat materiBaca
function materiDaftar(token) {
  need(token);
  let r = jget('mt', null);
  if (!r) {
    const v = sheetMateri_().getDataRange().getValues();
    r = [];
    for (let i = v.length - 1; i >= 1 && r.length < 60; i--) {
      const isi = materiIsi_(v[i]);
      r.push({ id: String(v[i][0]), w: String(v[i][1]), t: String(v[i][2]), j: String(v[i][3]), i: isi.slice(0, 200), n: isi.length });
    }
    cache().put('mt', JSON.stringify(r), 30);
  }
  return r;
}
function materiBaca(token, id) {
  need(token);
  id = String(id);
  const key = 'mb_' + id, s = cacheBigGet_(key);
  if (s !== null) return JSON.parse(s);
  const v = sheetMateri_().getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0]) !== id) continue;
    const o = { id: id, w: String(v[i][1]), t: String(v[i][2]), j: String(v[i][3]), isi: materiIsi_(v[i]) };
    cacheBigPut_(key, JSON.stringify(o), 300);
    return o;
  }
  throw new Error('Materi tidak ditemukan');
}
function materiBuat(token, judul, jenis, isi) {
  need(token, 'guru');
  const b = materiBersih_(judul, jenis, isi), id = String(Date.now());
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const s = sheetMateri_(), r = s.getLastRow() + 1, rg = s.getRange(r, 1, 1, 8);
    rg.setNumberFormat('@');   // teks biasa: isi yang diawali "=" tidak dianggap rumus
    rg.setValues([[id, Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'), b.judul, b.jenis].concat(materiPotong_(b.isi))]);
  } finally { lock.releaseLock(); }
  cache().remove('mt');
  return id;
}
function materiUbah(token, id, judul, jenis, isi) {
  need(token, 'guru');
  const b = materiBersih_(judul, jenis, isi);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const s = sheetMateri_(), v = s.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      if (String(v[i][0]) !== String(id)) continue;
      const rg = s.getRange(i + 1, 3, 1, 6);
      rg.setNumberFormat('@');
      rg.setValues([[b.judul, b.jenis].concat(materiPotong_(b.isi))]);
      cache().remove('mt');
      cacheBigDel_('mb_' + id);
      return true;
    }
  } finally { lock.releaseLock(); }
  throw new Error('Materi tidak ditemukan');
}
function materiHapus(token, id) {
  need(token, 'guru');
  const s = sheetMateri_(), v = s.getDataRange().getValues();
  for (let i = v.length - 1; i >= 1; i--) if (String(v[i][0]) === String(id)) { s.deleteRow(i + 1); break; }
  cache().remove('mt');
  cacheBigDel_('mb_' + id);
  return true;
}
function otorisasiDrive() { DriveApp.getRootFolder(); return 'Akses Drive siap'; }
function tugasKirim(token, materiId, namaFile, mime, b64, teks) {
  const m = need(token, 'siswa');
  const c = cache(), rk = 'tg_' + m.id;
  if (c.get(rk)) throw new Error('Tunggu beberapa detik sebelum mengirim lagi');
  const mt = (jget('mt', null) || materiDaftar(token)).filter(x => String(x.id) === String(materiId))[0];
  if (!mt || mt.j !== 'tugas') throw new Error('Tugas tidak ditemukan');
  c.put(rk, '1', 5);
  const info = siswaList().filter(x => x.id === m.id)[0] || {};
  let hasil = '';
  teks = String(teks || '').trim().slice(0, 5000);
  if (b64) {
    b64 = String(b64);
    if (b64.length > 4200000) throw new Error('Berkas terlalu besar (maksimal sekitar 3 MB)');
    if (['image/jpeg', 'image/png', 'application/pdf'].indexOf(mime) < 0) throw new Error('Jenis berkas harus JPG, PNG, atau PDF');
    const ext = mime === 'application/pdf' ? 'pdf' : (mime === 'image/png' ? 'png' : 'jpg');
    const aman = String(m.name).replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '_').slice(0, 30);
    const nm = (info.kelas || 'kelas').replace(/\s+/g, '') + '_' + aman + '_' + String(mt.t).replace(/[^A-Za-z0-9]/g, '').slice(0, 20) + '_' + Date.now() + '.' + ext;
    const it = DriveApp.getFoldersByName('Tugas Kelas Virtual');
    const folder = it.hasNext() ? it.next() : DriveApp.createFolder('Tugas Kelas Virtual');
    const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nm));
    hasil = file.getUrl();
  }
  if (!hasil && !teks) throw new Error('Pilih berkas atau tulis jawaban');
  sheetTugas_().appendRow([new Date(), m.id, m.name, info.kelas || '', mt.id, mt.t, 'tugas', (hasil ? hasil + (teks ? '\n' : '') : '') + teks]);
  return { link: hasil };
}
function tugasDaftar(token, materiId) {
  need(token, 'guru');
  const v = sheetTugas_().getDataRange().getValues(), out = [];
  for (let i = 1; i < v.length; i++) if (String(v[i][4]) === String(materiId)) out.push({ n: String(v[i][2]), k: String(v[i][3]), w: String(v[i][0]), h: String(v[i][7]) });
  return out;
}

// ---------- rekap kelas untuk guru ----------
// tanggal = 'yyyy-MM-dd' (satu hari saja) atau '' (semua tanggal)
function rekapHitung_(tanggal) {
  const sis = rows('Siswa'), ab = rows('Absensi').filter(r => !tanggal || tgl_(r[0]) === tanggal), nl = rows('Nilai').filter(r => !tanggal || tgl_(r[0]) === tanggal);
  const pf = profSheet_().getDataRange().getValues(), tg = sheetTugas_().getDataRange().getValues();
  const pm = {};
  for (let i = 1; i < pf.length; i++) pm[pf[i][0]] = { saldo: Number(pf[i][3]) || 0, poin: Number(pf[i][6]) || 0, bg: ((parseJ_(pf[i][9], {}) || {}).bg || []).length };
  const ak = {};
  ab.forEach(r => { ak[tgl_(r[0]) + '|' + r[1]] = String(r[5]); });
  const hm = {};
  Object.keys(ak).forEach(k => { const id = k.slice(k.lastIndexOf('|') + 1); hm[id] = hm[id] || { H: 0, I: 0, S: 0, A: 0 }; if (hm[id][ak[k]] !== undefined) hm[id][ak[k]]++; });
  const nm = {};
  nl.forEach(r => { const id = r[2]; nm[id] = nm[id] || { n: 0, t: 0 }; nm[id].n++; nm[id].t += Number(r[7]) || 0; });
  const tm = {};
  for (let i = 1; i < tg.length; i++) tm[tg[i][1]] = (tm[tg[i][1]] || 0) + 1;
  const out = sis.filter(r => r[0]).map(r => {
    const h = hm[r[0]] || { H: 0, I: 0, S: 0, A: 0 }, n = nm[r[0]] || { n: 0, t: 0 }, p = pm[r[0]] || { saldo: 0, poin: 0, bg: 0 }, tot = h.H + h.I + h.S + h.A;
    return { id: r[0], nama: String(r[1]), kelas: String(r[2]), H: h.H, I: h.I, S: h.S, A: h.A, hadir: tot ? Math.round(h.H / tot * 100) : 0, ronde: n.n, rata: n.n ? Math.round(n.t / n.n) : 0, saldo: p.saldo, poin: p.poin, tugas: tm[r[0]] || 0, lencana: p.bg };
  });
  out.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
  return out;
}
// tanggal tidak diisi = hari ini (WIB); '' = semua tanggal
function rekapGuru(token, tanggal) { need(token, 'guru'); return rekapHitung_(tanggal === undefined || tanggal === null ? today() : String(tanggal)); }
function rekapTulis_(tanggal) {
  if (tanggal === undefined || tanggal === null) tanggal = today();
  const d = rekapHitung_(String(tanggal)), ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName('Rekap');
  if (!s) s = ss.insertSheet('Rekap'); else s.clear();
  const head = ['Tanggal', 'Nama', 'Kelas', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Hadir %', 'Ronde soal', 'Rata-rata nilai', 'Saldo (Rp)', 'Poin', 'Tugas', 'Lencana'];
  const body = d.map(x => [tanggal || 'Semua tanggal', x.nama, x.kelas, x.H, x.I, x.S, x.A, x.hadir, x.ronde, x.rata, x.saldo, x.poin, x.tugas, x.lencana]);
  s.getRange(1, 1, 1, head.length).setValues([head]);
  if (body.length) s.getRange(2, 1, body.length, head.length).setValues(body);
  try {
    s.getCharts().forEach(ch => s.removeChart(ch));
    if (body.length) s.insertChart(s.newChart().setChartType(Charts.ChartType.COLUMN).addRange(s.getRange(1, 10, body.length + 1, 1)).setPosition(2, 15, 0, 0).setOption('title', 'Rata-rata nilai per siswa').build());
  } catch (e) {}
  return body.length;
}
function rekapTulis(token, tanggal) { need(token, 'guru'); return rekapTulis_(tanggal); }
function buatRekap() {
  const n = rekapTulis_();
  const pesan = 'Rekap dibuat untuk ' + n + ' siswa di lembar "Rekap".';
  try { SpreadsheetApp.getUi().alert(pesan); } catch (e) { SpreadsheetApp.getActive().toast(pesan); }
  return pesan;
}

// ---------- mode ujian: tiap siswa mengerjakan sendiri (soal diacak di layar siswa) ----------
function ujianAktif_(st) {
  const uj = st.ujian;
  if (st.fase !== 3 || !uj) throw new Error('Ujian tidak sedang berlangsung');
  if (Date.now() > uj.t0 + uj.dur * 60000 + 5000) throw new Error('Waktu ujian habis');
}
function jawabUjian(token, no, ans) {
  const m = need(token, 'siswa'), st = sesi();
  wajibKelas(m, st);
  ujianAktif_(st);
  no = Number(no);
  const j = soalFull(), q = j && j[no];
  if (!q) throw new Error('Soal tidak ditemukan');
  const sid = st.sid || 0, rd = st.rd || 0, c = cache();
  const kunci = 'ja_' + sid + '_' + rd + '_' + m.id + '_' + no, kj = 'jl_' + sid + '_' + rd + '_' + m.id + '_' + no;
  if (c.get(kunci)) throw new Error('Kamu sudah menjawab soal ini');
  let teks, benar = null;
  if (q.tipe === 'pg') {
    ans = Number(ans);
    if (!(ans >= 0 && ans <= 3)) throw new Error('Pilihan salah');
    benar = ans === q.a;
    teks = 'ABCD'[ans] + '. ' + q.o[ans];
  } else {
    teks = String(ans).trim().slice(0, JAWAB_MAKS);
    if (!teks) throw new Error('Jawaban kosong');
  }
  const poin = Number(q.poin) || 10, skor = benar === null ? null : (benar ? poin : 0);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (c.get(kunci)) throw new Error('Kamu sudah menjawab soal ini');
    if (q.tipe !== 'pg') c.put(kj, teks, 21600);
    c.put(kunci, '1', 21600);
    const jk = 'jw_' + sid + '_' + rd, l = jget(jk, []);
    l.push({ id: m.id, nama: m.name, no: no, jawaban: teks.length > 300 ? teks.slice(0, 300) + '…' : teks, benar: benar, skor: skor, p: teks.length > 300 ? teks.length : 0 });
    try { c.put(jk, JSON.stringify(l), 21600); }
    catch (e) { c.remove(kunci); c.remove(kj); throw new Error('Penyimpanan jawaban ronde ini penuh. Hubungi Pak Afif.'); }
  } finally { lock.releaseLock(); }
  sh('Jawaban').appendRow([today(), m.id, m.name, no + 1, q.tipe, q.q, teks, benar === null ? '' : (benar ? 'benar' : 'salah'), skor === null ? '' : skor]);
  return { benar: null, kunci: -1 };
}
function ujianStatus(token) {
  const m = need(token, 'siswa'), st = sesi();
  const l = jget('jw_' + (st.sid || 0) + '_' + (st.rd || 0), []);
  return l.filter(x => x.id === m.id).map(x => x.no);
}

// ---------- HP: pesan pribadi, video call (sinyal WebRTC), dan hapus siswa ----------
// Siswa hanya boleh memakai HP saat di luar kelas (istirahat atau izin kamar mandi). Guru boleh kapan saja.
function diLuar_(m, st) {
  if (m.role === 'guru') return true;
  return istirahatAktif(st) || !!wcAktif(st.sid)[m.id] || st.ruang === 'perpus';   // di perpustakaan siswa boleh memakai HP
}
function nomor_() {
  const c = cache(), lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { const n = Math.max(Number(c.get('cn') || 0) + 1, Date.now()); c.put('cn', String(n), 21600); return n; }
  finally { lock.releaseLock(); }
}
// tambah satu entri ke kotak masuk (daftar di cache), dijaga di bawah ~90 KB
function kotakTambah_(key, e, maks) {
  const c = cache(), lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let l = jget(key, []);
    l.push(e);
    l = l.slice(-maks);
    let js = JSON.stringify(l);
    while (l.length > 1 && byteLen_(js) > 90000) { l.shift(); js = JSON.stringify(l); }
    c.put(key, js, 21600);
  } finally { lock.releaseLock(); }
}
// daftar orang yang bisa dihubungi: sedang online DAN di luar kelas (guru selalu bisa jika online)
function kontakOnline(token) {
  const m = need(token), st = sesi();
  if (!st.sid) return [];
  if (m.role === 'siswa') { wajibKelas(m, st); if (!diLuar_(m, st)) return []; }
  const c = cache(), brk = istirahatAktif(st) || st.ruang === 'perpus', wcm = wcAktif(st.sid), kick = jget('kick_' + st.sid, []);
  const list = dalamKelas(st).filter(x => x.id !== m.id && kick.indexOf(x.id) < 0);
  const ls = c.getAll(list.map(x => 'ls_' + x.id).concat('ls_guru'));
  const out = [];
  list.forEach(x => { if (ls['ls_' + x.id] && (brk || wcm[x.id])) out.push({ id: x.id, nama: x.name, peran: 'siswa' }); });
  if (m.role !== 'guru' && ls['ls_guru']) out.push({ id: 'guru', nama: 'Pak Afif', peran: 'guru' });
  return out;
}
function pmKirim(token, to, text) {
  const m = need(token), st = sesi(), c = cache(), sid = st.sid || 0;
  if (!sid) throw new Error('Kelas belum dimulai');
  if (m.role === 'siswa') wajibKelas(m, st);
  if (!diLuar_(m, st)) throw new Error('HP hanya bisa dipakai saat di luar kelas (kantin atau toilet)');
  text = String(text || '').trim().slice(0, 1000);
  if (!text) throw new Error('Pesan kosong');
  to = String(to || '');
  const tujuan = kontakOnline(token).filter(x => x.id === to)[0];
  if (!tujuan) throw new Error('Dia sedang tidak online atau sedang di kelas');
  if (c.get('pr_' + m.id)) throw new Error('Terlalu cepat, tunggu sebentar');
  c.put('pr_' + m.id, '1', 1);
  const asli = text;
  let disensor = false;
  if (m.role !== 'guru') { const sx = sensor(text); if (sx.n > 0) { text = sx.t; disensor = true; } }
  const base = { n: nomor_(), f: m.id, nm: m.role === 'guru' ? 'Pak Afif' : m.name, t: text, ts: Date.now() };
  kotakTambah_('pi_' + sid + '_' + m.id, Object.assign({ w: to }, base), 80);
  kotakTambah_('pi_' + sid + '_' + to, Object.assign({ w: m.id }, base), 80);
  sh('Chat').appendRow([new Date(), m.id, base.nm, '[PM ke ' + tujuan.nama + '] ' + (disensor ? '[DISENSOR] ' + asli : text)]);
  if (disensor) catat(m, sid, 'kata_kasar');
  return Object.assign({ w: to }, base);
}
// sinyal video call (ring, accept, reject, end, offer, answer) diteruskan lewat kotak sinyal penerima
function sgKirim(token, to, tipe, data) {
  const m = need(token), st = sesi(), sid = st.sid || 0;
  if (!sid) throw new Error('Kelas belum dimulai');
  if (['ring', 'accept', 'reject', 'end', 'offer', 'answer'].indexOf(tipe) < 0) throw new Error('Jenis sinyal salah');
  if (m.role === 'siswa') wajibKelas(m, st);
  to = String(to || '');
  if (tipe !== 'end' && tipe !== 'reject' && !diLuar_(m, st)) throw new Error('HP hanya bisa dipakai saat di luar kelas (kantin atau toilet)');
  if (tipe === 'ring' && !kontakOnline(token).some(x => x.id === to)) throw new Error('Dia sedang tidak online atau sedang di kelas');
  data = String(data || '').slice(0, 30000);
  const n = nomor_();
  kotakTambah_('sg_' + sid + '_' + to, { n: n, f: m.id, nm: m.role === 'guru' ? 'Pak Afif' : m.name, ty: tipe, d: data, ts: Date.now() }, 14);
  return n;
}
// dipanggil lebih sering saat panggilan berlangsung (lebih ringan dari sync)
function sgAmbil(token, sejak) {
  const m = need(token), st = sesi(), sid = st.sid || 0;
  if (!sid) return [];
  cache().put('ls_' + m.id, '1', 20);
  return jget('sg_' + sid + '_' + m.id, []).filter(x => x.n > (Number(sejak) || 0));
}

// ---------- guru: kelola dan hapus siswa permanen ----------
function daftarSiswa(token) {
  need(token, 'guru');
  return rows('Siswa').filter(r => r[0]).map(r => ({ id: String(r[0]), nama: String(r[1]), kelas: String(r[2]), asrama: String(r[3]) }))
    .sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
}
// buang semua baris milik satu siswa dari lembar (kol = nomor kolom id, mulai 0)
function saring_(s, kol, id) {
  const v = s.getDataRange().getValues();
  if (v.length < 2) return 0;
  const w = v[0].length, keep = v.slice(1).filter(r => String(r[kol]) !== id), hapus = v.length - 1 - keep.length;
  if (!hapus) return 0;
  s.getRange(2, 1, v.length - 1, w).clearContent();
  if (keep.length) s.getRange(2, 1, keep.length, w).setValues(keep);
  return hapus;
}
// siswa yang sudah tidak hadir lagi: akun, wallet, avatar, dan (opsional) semua riwayatnya dihapus permanen
function hapusSiswa(token, id, semua) {
  need(token, 'guru');
  id = String(id || '');
  if (!id || id === 'guru') throw new Error('Siswa tidak valid');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let nama = '', kelasSiswa = '';
  try {
    const s = sh('Siswa'), v = s.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] === id) { nama = String(v[i][1]); kelasSiswa = String(v[i][2]); s.deleteRow(i + 1); break; }
    if (!nama) throw new Error('Siswa tidak ditemukan');
    const ps = profSheet_(), pv = ps.getDataRange().getValues();
    for (let i = pv.length - 1; i >= 1; i--) if (pv[i][0] === id) ps.deleteRow(i + 1);
    if (semua) {
      saring_(sh('Absensi'), 1, id); saring_(sh('Nilai'), 2, id); saring_(sh('Jawaban'), 1, id);
      saring_(sh('Chat'), 1, id); saring_(sh('Log'), 1, id); saring_(sheetTugas_(), 1, id);
    }
  } finally { lock.releaseLock(); }
  const c = cache(), sid = sesi().sid || 0;
  ['sl', 'pk3', 'pg_', 'pg_' + kk(kelasSiswa)].forEach(k => c.remove(k));
  ['p_', 'ls_', 'bn_', 'fd_', 'trk_', 'wt_'].forEach(p => c.remove(p + id));
  if (sid) {
    ['h_', 'q_', 'wq_', 'kick_'].forEach(p => { const l = jget(p + sid, []); if (l.indexOf(id) >= 0) c.put(p + sid, JSON.stringify(l.filter(x => x !== id)), 21600); });
    ['wc_', 'cl_', 'v_'].forEach(p => { const o = jget(p + sid, {}); if (o[id] !== undefined) { delete o[id]; c.put(p + sid, JSON.stringify(o), 21600); } });
    c.remove('pi_' + sid + '_' + id); c.remove('sg_' + sid + '_' + id);
  }
  sh('Log').appendRow([new Date(), 'guru', 'Pak Afif', 'hapus_siswa:' + nama]);
  return { nama: nama };
}
