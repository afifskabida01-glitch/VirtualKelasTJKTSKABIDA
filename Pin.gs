// Pin.gs - PIN siswa bisa dilihat guru di lembar "Siswa" (kolom J, judul "pin").
// File BARU: tambahkan di editor Apps Script (+ > Script), namai "Pin". Code.gs dan Config.gs tidak diubah.
//
// Dua cara kolom pin terisi:
// 1) Otomatis: setiap siswa mendaftar atau masuk dengan PIN yang benar, PIN-nya dicatat (catatPin dipanggil dari index.html).
// 2) Manual: menu "Kelas Virtual > Pulihkan PIN siswa" mencari PIN siswa lama yang lupa
//    (PIN hanya 4 angka, jadi bisa dicocokkan dengan hash yang tersimpan).
//
// Penting: siapa pun yang bisa membuka spreadsheet ini dapat melihat PIN. Jangan bagikan spreadsheet ke siswa.

const PIN_KOLOM = 10;

function pinJudul_(s) {
  if (String(s.getRange(1, PIN_KOLOM).getValue()) !== 'pin') s.getRange(1, PIN_KOLOM).setValue('pin');
}
function pinTulis_(s, baris, pin) {
  s.getRange(baris, PIN_KOLOM).setNumberFormat('@').setValue(pin);   // format teks supaya "0123" tidak jadi 123
}

// dipanggil siswa setelah daftar / masuk. PIN hanya dicatat kalau cocok dengan hash miliknya sendiri.
function catatPin(token, pin) {
  const m = need(token, 'siswa');
  pin = String(pin || '');
  if (!/^\d{4}$/.test(pin)) return false;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const s = sh('Siswa'), v = s.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      if (v[i][0] !== m.id) continue;
      if (hash(pin, v[i][5]) !== v[i][4]) return false;
      pinJudul_(s);
      if (String(v[i][PIN_KOLOM - 1] || '') !== pin) pinTulis_(s, i + 1, pin);
      return true;
    }
  } finally { lock.releaseLock(); }
  return false;
}

// menu di spreadsheet
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kelas Virtual')
    .addItem('Pulihkan PIN siswa (isi kolom pin)', 'pulihkanPIN')
    .addItem('Buat rekap kelas (lembar Rekap)', 'buatRekap')
    .addItem('Izinkan akses Drive untuk tugas (sekali saja)', 'otorisasiDrive')
    .addToUi();
}

// mencari PIN siswa yang kolom pin-nya masih kosong. Berhenti sebelum batas waktu Apps Script;
// jalankan lagi kalau masih ada yang tersisa.
function pulihkanPIN() {
  const s = sh('Siswa'), v = s.getDataRange().getValues();
  pinJudul_(s);
  const mulai = Date.now();
  let isi = 0, sisa = 0;
  for (let i = 1; i < v.length; i++) {
    if (!v[i][0] || String(v[i][PIN_KOLOM - 1] || '')) continue;
    if (Date.now() - mulai > 270000) { sisa++; continue; }
    let ketemu = null;
    for (let n = 0; n < 10000; n++) {
      const p = ('000' + n).slice(-4);
      if (hash(p, v[i][5]) === v[i][4]) { ketemu = p; break; }
    }
    if (ketemu) { pinTulis_(s, i + 1, ketemu); isi++; } else sisa++;
  }
  const pesan = 'PIN terisi: ' + isi + (sisa ? '. Belum selesai: ' + sisa + ' siswa. Jalankan lagi.' : '. Semua siswa sudah punya PIN di kolom pin.');
  try { SpreadsheetApp.getUi().alert(pesan); } catch (e) { SpreadsheetApp.getActive().toast(pesan); }
  return pesan;
}
