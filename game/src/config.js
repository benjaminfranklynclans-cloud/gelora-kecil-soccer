// config.js — angka penyeimbang dan katalog tim Gelora Kecil.
// Semua angka permainan tinggal di sini supaya gampang disetel dan dibaca juri:
// satu berkas, satu pekerjaan.

export const LAYAR = { lebar: 1280, tinggi: 720 };

// Lapangan (piksel dunia). Gawang di tepi kiri dan kanan, mulut gawang di tengah.
export const LAPANGAN = {
  kiri: 64, kanan: 1216, atas: 96, bawah: 664,
  tengahX: 640, tengahY: 380,
  mulutGawang: 120,           // tinggi mulut gawang
  kotakKiper: 130,            // kedalaman kotak penalti dari garis gawang
  tinggiKotak: 300,
  kotakKecil: 52,
  tinggiKotakKecil: 170,
  jariLingkaran: 84,
};

export const TIM = [
  {
    id: 'arunika', nama: 'ARUNIKA', sebutan: 'Tim Merah',
    baju: '#d7263d', bajuGelap: '#a3132a', celana: '#ffffff', kaos: '#ffffff',
    kulit: '#e8b08a', rambut: '#26221f', arah: 1, // menyerang ke kanan
  },
  {
    id: 'samudra', nama: 'SAMUDRA', sebutan: 'Tim Biru',
    baju: '#2470c9', bajuGelap: '#175493', celana: '#17324f', kaos: '#17324f',
    kulit: '#c98d64', rambut: '#14161c', arah: -1, // menyerang ke kiri
  },
];

// Peran pemain lapangan: nama yang tampil di atas kepala + posisi awal (pecahan lapangan).
export const PERAN = [
  { nama: 'KIPER',     x: 0.045, y: 0.50 },
  { nama: 'BEK',       x: 0.24,  y: 0.30 },
  { nama: 'BEK',       x: 0.24,  y: 0.70 },
  { nama: 'GELANDANG', x: 0.46,  y: 0.50 },
  { nama: 'SAYAP',     x: 0.62,  y: 0.22 },
  { nama: 'UJUNG',     x: 0.66,  y: 0.78 },
];
export const PEMAIN_PER_TIM = 6; // sesuai PERAN: 1 kiper + 5 pemain lapangan per tim

export const ANGKA = {
  // Gerak pemain
  lajuJalan: 148,             // px/detik
  lajuLari: 218,              // px/detik saat sprint (tahan Shift)
  lajuBolaDibawa: 0.94,       // pengali laju saat membawa bola
  percepatan: 900,            // px/detik^2
  // Stamina (sistem 1): 0..100
  staminaAwal: 100,
  kurasLari: 16,              // per detik saat sprint
  kurasTekan: 9,              // per detik tambahan saat taktik TEKAN aktif dan mengejar bola
  pulihJalan: 7,              // per detik saat tidak sprint
  pulihDiam: 12,
  staminaLoyo: 30,            // di bawah ini pemain loyo: laju dan tendangan melemah
  pengaliLoyo: 0.78,
  // Bola
  gesekBola: 1.5,             // redaman kecepatan bola per detik (eksponensial)
  lajuUmpan: 430,
  lajuTendangDasar: 380,
  lajuTendangPenuh: 760,      // saat meter kuasa ditahan penuh
  waktuIsiTendang: 0.65,      // detik menahan tombol tendang sampai penuh
  // Tekel (sistem 2)
  jarakTekel: 30,
  peluangTekelDasar: 0.62,
  jedaTekel: 0.8,             // detik sebelum bisa menekel lagi
  // Taktik tekan (sistem 2): 0 = SANTAI, 1 = SEIMBANG, 2 = TEKAN
  taktik: [
    { nama: 'SANTAI',   pengejar: 1, kurasEkstra: 0,  garisNaik: 0 },
    { nama: 'SEIMBANG', pengejar: 2, kurasEkstra: 4,  garisNaik: 26 },
    { nama: 'TEKAN',    pengejar: 3, kurasEkstra: 10, garisNaik: 58 },
  ],
  // Gelora / momentum penonton (sistem 3): 0..100
  geloraNaikTekel: 9,
  geloraNaikTembakan: 7,
  geloraNaikGol: 26,
  geloraTurunKebobolan: 20,
  geloraLuruh: 1.6,           // per detik
  ambangSorak: 65,            // di atas ini penonton berdiri terus + tim kandang +6% laju
  bonusLajuSorak: 1.06,
  // Pertandingan
  lamaBabakDetik: 75,         // detik nyata per babak; jam tampil diskalakan ke 45 menit
  menitPerBabak: 45,
  jedaGolDetik: 2.6,          // lama perayaan gol sebelum sepak mula lagi
  // Kiper
  lajuKiper: 205,
  jangkauKiper: 30,
  reaksiKiper: 0.16,          // detik tunda sebelum kiper bergerak menepis
};

export const WARNA = {
  rumputA: '#2e8b47', rumputB: '#27853f',
  rumputGaris: 'rgba(255,255,255,0.92)',
  tribun: '#232a33', papan: '#0d1117', papanTeks: '#f5f7fa',
  emas: '#ffc53d', merah: '#ff5964', hijau: '#6bf178',
};
