// Api.gs - pintu masuk API untuk index.html yang di-hosting di GitHub Pages.
// File BARU: tambahkan di editor Apps Script (+ > Script), namai "Api".
// Code.gs, Game.gs, Fitur.gs, Pin.gs, dan Config.gs TIDAK diubah.
//
// Hanya fungsi dalam daftar BOLEH yang bisa dipanggil dari luar.
// Fungsi internal (secret, mkToken, verify, hash, sh, rows, dst.) sengaja TIDAK dimasukkan,
// supaya tidak ada yang bisa memalsukan token guru.

// Naikkan angka ini setiap Api.gs diperbarui; index.html memeriksanya dan memberi peringatan bila server masih lama.
const VERSI = 7;

const BOLEH = [
  'versi',
  // Code.gs
  'cek', 'masuk', 'daftar', 'daftarKelas', 'sync', 'roster', 'statusKelas', 'setState', 'akhiri',
  'kirimChat', 'angkatTangan', 'simpanAbsensi', 'getSoal', 'simpanSoal', 'jawab', 'beriSkor', 'simpanNilai',
  'lapor', 'keluarkan', 'izinkan', 'tanya', 'turunTanya', 'izinWC', 'setujuiWC', 'kembaliWC',
  'mulaiIstirahat', 'selesaiIstirahat', 'kirimVN', 'ambilVN', 'hapusPesan', 'setWarna',
  // Pin.gs
  'catatPin',
  // Game.gs
  'profilSaya', 'profilKelas', 'simpanKulit', 'setGender', 'beli', 'pakaiBarang', 'klaimNilai', 'beliMakan', 'makanMakanan',
  'kantinSinkron', 'catatMasak', 'ackSoal', 'ackStatus', 'jawabPanjang', 'jawabanLengkap', 'kirimChatPanjang',
  // Fitur.gs
  'catatGame', 'prestasiSaya', 'peringkat', 'reaksiKirim', 'reaksiStatus', 'reaksiReset',
  'kuisMulai', 'kuisJawab', 'kuisPapan', 'kuisSelesai', 'bonusGuru',
  'materiDaftar', 'materiBaca', 'materiBuat', 'materiUbah', 'materiHapus', 'tugasKirim', 'tugasDaftar',
  'rekapGuru', 'rekapTulis', 'jawabUjian', 'ujianStatus',
  // HP: pesan pribadi, video call, dan kelola siswa
  'kontakOnline', 'pmKirim', 'sgKirim', 'sgAmbil', 'daftarSiswa', 'hapusSiswa'
];

function doPost(e) {
  let out;
  try {
    const r = JSON.parse(e.postData.contents);
    const f = String(r.fn || '');
    if (BOLEH.indexOf(f) < 0 || typeof globalThis[f] !== 'function') throw new Error('Fungsi tidak dikenal');
    const args = Array.isArray(r.args) ? r.args : [];
    out = { ok: true, data: globalThis[f].apply(null, args) };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// dipakai index.html untuk memeriksa apakah server sudah versi terbaru
function versi() { return { v: VERSI, f: BOLEH }; }
