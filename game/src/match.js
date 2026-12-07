// match.js — keadaan pertandingan dan aturan mainnya: sepak mula, dua babak
// dengan jam yang berjalan, gol dan perayaannya, pergantian kendali,
// tekel, umpan, tendangan berkuasa, kiper, serta tiga sistem yang saling
// mengunci: STAMINA pemain, TAKTIK TEKAN tim, dan GELORA (momentum penonton).

import { LAPANGAN as L, TIM, ANGKA } from './config.js';
import { buatBola, sepakMula, tendangBola, majuBola } from './ball.js';
import { buatPemain, aturUlangPosisi, gerakKe, lajuEfektif } from './players.js';
import { keputusanPembawa, targetTanpaBola, lawanTerdekat, kawanTerbaikUntukUmpan } from './ai.js';
import { buatAcak } from './random.js';
import { JUS } from './jus.js';
import { SUARA } from './audio.js';

export function buatPertandingan(benih = 7) {
  const pemain = [...buatPemain(0), ...buatPemain(1)];
  const state = {
    fase: 'judul',           // judul | main | gol | jeda | selesai
    babak: 1,
    jam: 0,                  // detik nyata berjalan di babak ini
    waktu: 0,                // total detik (untuk animasi)
    skor: [0, 0],
    bola: buatBola(),
    pemain,
    kendali: null,           // pemain Arunika yang dikendalikan manusia
    taktik: [1, 1],          // indeks taktik per tim (0 santai, 1 seimbang, 2 tekan)
    gelora: 38,              // momentum penonton untuk tim kandang 0..100
    sorak: 0.4,              // tingkat lompatan tribun 0..1
    sorakLedakan: 0,
    golTimer: 0,
    jedaTimer: 0,
    golTerakhir: -1,         // tim yang baru mencetak gol
    statistik: { tembakan: [0, 0], keGawang: [0, 0], penguasaan: [0, 0], tekel: [0, 0] },
    acak: buatAcak(benih),
    tukarTimer: 0,
    pesan: null,             // {teks, sub, sampai} spanduk tengah layar
  };
  state.kendali = pemain.find(p => p.tim === 0 && p.peran === 'GELANDANG');
  return state;
}

export function mulaiPertandingan(state) {
  state.skor = [0, 0];
  state.babak = 1;
  state.jam = 0;
  state.gelora = 38;
  state.statistik = { tembakan: [0, 0], keGawang: [0, 0], penguasaan: [0, 0], tekel: [0, 0] };
  sepakMulaBabak(state, 0);
  state.fase = 'main';
  SUARA.peluit(0.3);
}

function sepakMulaBabak(state, timMulai) {
  aturUlangPosisi(state.pemain);
  sepakMula(state.bola);
  for (const p of state.pemain) p.stamina = Math.min(100, p.stamina + 30);
  // bola dipegang gelandang tim yang memulai
  const pemegang = state.pemain.find(p => p.tim === timMulai && p.peran === 'GELANDANG');
  state.bola.pemilik = pemegang;
  if (timMulai === 0 && !state.demo) state.kendali = pemegang;
}

function tampilPesan(state, teks, sub, detik) {
  state.pesan = { teks, sub, sampai: state.waktu + detik };
}

// ---------- aksi bola ----------
export function aksiUmpan(state, p, sasaran) {
  const bola = state.bola;
  const jauh = Math.hypot(sasaran.x - p.x, sasaran.y - p.y);
  const pimpin = Math.min(60, jauh * 0.4); // batasi umpan memimpin supaya tidak meleset jauh
  const tujuX = sasaran.x + (sasaran.vx / (Math.hypot(sasaran.vx, sasaran.vy) || 1)) * pimpin;
  const tujuY = sasaran.y + (sasaran.vy / (Math.hypot(sasaran.vx, sasaran.vy) || 1)) * pimpin;
  tendangBola(bola, tujuX - p.x, tujuY - p.y, ANGKA.lajuUmpan, 0);
  bola.penendangTerakhir = p;
  p.pegasT = 0;
  JUS.pukul('kecil');
  JUS.kilatan(p.x, p.y, 10);
  SUARA.umpan();
}

export function aksiTendang(state, p, kuasa, geserY = 0) {
  const bola = state.bola;
  const gx = TIM[p.tim].arah === 1 ? L.kanan : L.kiri;
  // arahkan ke sisi jauh gawang, makin ke pojok saat kuasa besar (mulut = tengah +-60)
  const sisi = p.y < L.tengahY ? 1 : -1;
  const aimY = L.tengahY + geserY + sisi * (14 + kuasa * 30);
  const laju = ANGKA.lajuTendangDasar + kuasa * (ANGKA.lajuTendangPenuh - ANGKA.lajuTendangDasar);
  const lambung = kuasa > 0.6 ? (kuasa - 0.6) * 1.9 : 0;
  tendangBola(bola, gx - p.x, aimY - p.y, laju, lambung);
  bola.penendangTerakhir = p;
  bola.dariTendangan = p.tim;
  bola.ditendangPada = state.waktu;
  state.statistik.tembakan[p.tim]++;
  // mengarah ke gawang bila lintasan y di garis gawang masuk mulut +- pinggir
  const t = (gx - p.x) / (bola.vx || 1);
  const yDiGawang = p.y + bola.vy * t;
  if (Math.abs(yDiGawang - L.tengahY) < L.mulutGawang / 2 + 16) state.statistik.keGawang[p.tim]++;
  p.pegasT = 0;
  JUS.pukul(kuasa > 0.7 ? 'sedang' : 'kecil');
  JUS.sembur(p.x, p.y + 8, '#e8f5e9', 5, 120);
  SUARA.tendang(kuasa);
  if (p.tim === 0) tambahGelora(state, ANGKA.geloraNaikTembakan * kuasa);
}

export function aksiTekel(state, p) {
  const bola = state.bola;
  const pembawa = bola.pemilik;
  if (!pembawa || pembawa.tim === p.tim || p.jedaTekel > 0) return false;
  const jarak = Math.hypot(pembawa.x - p.x, pembawa.y - p.y);
  if (jarak > ANGKA.jarakTekel + 8) return false;
  p.jedaTekel = ANGKA.jedaTekel;
  let peluang = ANGKA.peluangTekelDasar + (p.stamina >= ANGKA.staminaLoyo ? 0.06 : -0.12);
  if (Math.hypot(pembawa.vx, pembawa.vy) > ANGKA.lajuJalan) peluang -= 0.08;
  if (state.acak() < peluang) {
    bola.pemilik = p;
    bola.lepasTimer = 0;
    pembawa.pegasT = 0; p.pegasT = 0;
    state.statistik.tekel[p.tim]++;
    JUS.pukul('sedang');
    JUS.sembur(pembawa.x, pembawa.y, TIM[p.tim].baju, 12, 200);
    JUS.pop(pembawa.x, pembawa.y - 30, 'TEKEL!', '#ffc53d');
    SUARA.tekel();
    if (p.tim === 0) { tambahGelora(state, ANGKA.geloraNaikTekel); gantiKendali(state, p); }
    return true;
  }
  p.stun = 0.38; // tekel gagal: tersandung sebentar
  JUS.sembur(p.x, p.y + 10, '#cfe8cf', 5, 90);
  return false;
}

function tambahGelora(state, n) {
  state.gelora = Math.max(0, Math.min(100, state.gelora + n));
}

export function gantiKendali(state, p) {
  if (state.demo) return; // mode demo: tidak ada pemain manusia
  if (p && p.tim === 0 && p.peran !== 'KIPER') state.kendali = p;
}

// ---------- gol ----------
function prosesGol(state, hasil) {
  // hasil dari ball.js: 'gol-kiri' = bola masuk gawang kanan -> Arunika (menyerang kanan) mencetak
  const pencetak = hasil === 'gol-kiri' ? 0 : 1;
  state.skor[pencetak]++;
  state.golTerakhir = pencetak;
  state.fase = 'gol';
  state.golTimer = ANGKA.jedaGolDetik;
  const gx = pencetak === 0 ? L.kanan : L.kiri;
  JUS.pukul('besar');
  JUS.sembur(gx, L.tengahY, TIM[pencetak].baju, 46, 320);
  JUS.sembur(gx, L.tengahY, '#ffc53d', 30, 260);
  JUS.sembur(gx, L.tengahY, '#ffffff', 22, 220);
  JUS.pop(L.tengahX, L.tengahY - 90, 'GOOOL!', '#ffc53d');
  SUARA.sorakGol();
  state.sorakLedakan = 1.6;
  if (pencetak === 0) tambahGelora(state, ANGKA.geloraNaikGol);
  else tambahGelora(state, -ANGKA.geloraTurunKebobolan);
  tampilPesan(state, 'GOOOL!', TIM[pencetak].nama + ' mencetak gol', ANGKA.jedaGolDetik);
  state.bola.pemilik = null;
}

// ---------- langkah utama ----------
export function langkah(state, dt, masukan) {
  state.waktu += dt;
  if (state.pesan && state.waktu > state.pesan.sampai) state.pesan = null;
  state.sorakLedakan = Math.max(0, state.sorakLedakan - dt);
  const targetSorak = Math.max(state.gelora / 115, state.sorakLedakan > 0 ? 1 : 0);
  state.sorak += (targetSorak - state.sorak) * Math.min(1, dt * 3);

  if (state.fase === 'gol') {
    state.golTimer -= dt;
    majuBola(state.bola, dt); // bola bersarang di jaring, melambat
    state.bola.vx *= 0.9; state.bola.vy *= 0.9;
    if (state.golTimer <= 0) {
      sepakMulaBabak(state, state.golTerakhir === 0 ? 1 : 0);
      state.fase = 'main';
    }
    return;
  }
  if (state.fase === 'jeda') {
    state.jedaTimer -= dt;
    if (state.jedaTimer <= 0) {
      state.babak = 2; state.jam = 0;
      sepakMulaBabak(state, 1);
      state.fase = 'main';
      tampilPesan(state, 'BABAK 2', 'Samudra sepak mula', 1.6);
      SUARA.peluit(0.3);
    }
    return;
  }
  if (state.fase !== 'main') return;

  state.jam += dt;
  if (state.jam >= ANGKA.lamaBabakDetik) {
    if (state.babak === 1) {
      state.fase = 'jeda'; state.jedaTimer = 2.8;
      tampilPesan(state, 'TURUN MINUM', 'Babak pertama selesai', 2.8);
      SUARA.peluit(0.5);
    } else {
      state.fase = 'selesai';
      tampilPesan(state, 'SELESAI', '', 99);
      SUARA.peluit(0.7); SUARA.peluit(0.7);
    }
    state.bola.pemilik = null;
    return;
  }

  const bola = state.bola;
  tambahGelora(state, -ANGKA.geloraLuruh * dt);
  if (bola.pemilik) state.statistik.penguasaan[bola.pemilik.tim] += dt;

  // taktik lawan menyesuaikan: tertinggal di babak 2 -> menekan; unggul jauh -> santai
  if (state.babak === 2 && state.jam > 20) {
    state.taktik[1] = state.skor[1] < state.skor[0] ? 2 : (state.skor[1] > state.skor[0] ? 0 : 1);
  }

  kendalikanManusia(state, dt, masukan);
  jalankanAI(state, dt);
  perbaruiPemain(state, dt);

  // sasaran umpan terbaik pembawa bola (digambar render.js sebagai garis memimpin)
  if (bola.pemilik && bola.pemilik.peran !== 'KIPER') {
    const kawan = state.pemain.filter(k => k.tim === bola.pemilik.tim);
    const lawan = state.pemain.filter(k => k.tim !== bola.pemilik.tim);
    bola.pemilik.sasaranUmpan = kawanTerbaikUntukUmpan(bola.pemilik, kawan, lawan);
  }

  // rebut bola bebas
  if (!bola.pemilik && bola.lepasTimer <= 0 && bola.z < 0.45) {
    let terdekat = null, dMin = 19;
    for (const p of state.pemain) {
      const d = Math.hypot(p.x - bola.x, p.y - bola.y);
      if (d < dMin) { dMin = d; terdekat = p; }
    }
    if (terdekat) {
      bola.pemilik = terdekat;
      bola.vx = 0; bola.vy = 0;
      if (terdekat.tim === 0) gantiKendali(state, terdekat);
      if (terdekat.peran === 'KIPER') terdekat.pegangTimer = 0.9;
    }
  }

  const hasil = majuBola(bola, dt);
  if (hasil) prosesGol(state, hasil);
}

function kendalikanManusia(state, dt, masukan) {
  const p = state.kendali;
  if (!p) return;
  const bola = state.bola;
  const punyaBola = bola.pemilik === p;

  // ganti pemain kendali saat bertahan: tombol C di luar jangkau tekel = ganti ke terdekat bola
  if (masukan && masukan.ditekan('c') && !punyaBola) {
    const pembawa = bola.pemilik;
    const dekat = pembawa && Math.hypot(pembawa.x - p.x, pembawa.y - p.y) <= ANGKA.jarakTekel + 8;
    if (dekat) { aksiTekel(state, p); return; }
    let terbaik = null, dMin = Infinity;
    for (const k of state.pemain) {
      if (k.tim !== 0 || k.peran === 'KIPER' || k === p) continue;
      const d = Math.hypot(k.x - bola.x, k.y - bola.y);
      if (d < dMin) { dMin = d; terbaik = k; }
    }
    if (terbaik) { gantiKendali(state, terbaik); return; }
  }
  if (!masukan) return;

  const arah = masukan.arah();
  const sprint = masukan.tahan('shift') && p.stamina > 2;
  let laju = lajuEfektif(p, sprint) * (punyaBola ? ANGKA.lajuBolaDibawa : 1);
  if (p.sedangIsi) laju *= 0.45;

  if (punyaBola) {
    // isi kuasa tendangan
    if (masukan.tahan('x')) {
      p.sedangIsi = true;
      p.isiKuasa = Math.min(1, p.isiKuasa + dt / ANGKA.waktuIsiTendang);
    } else if (p.sedangIsi) {
      p.sedangIsi = false;
      const kuasa = p.isiKuasa; p.isiKuasa = 0;
      aksiTendang(state, p, Math.max(0.18, kuasa), arah.y * 46);
      return;
    }
    if (masukan.ditekan('z')) {
      // umpan ke kawan terbaik (bias ke arah masukan)
      const kawan = state.pemain.filter(k => k.tim === 0 && k !== p);
      const lawan = state.pemain.filter(k => k.tim === 1);
      let sasaran = null, nilai = -Infinity;
      for (const k of kawan) {
        if (k.peran === 'KIPER') continue;
        const v = { x: k.x - p.x, y: k.y - p.y };
        const jauh = Math.hypot(v.x, v.y) || 1;
        let n = (v.x / jauh) * TIM[0].arah * 0.8 + lawanTerdekat(k, lawan).jarak * 0.012 - jauh * 0.001;
        if (arah.x || arah.y) n += ((v.x / jauh) * arah.x + (v.y / jauh) * arah.y) * 1.4;
        if (n > nilai) { nilai = n; sasaran = k; }
      }
      if (sasaran) { aksiUmpan(state, p, sasaran); return; }
    }
  }

  // gerak: papan ketik, atau titik klik tetikus
  let tx = p.x + arah.x * 60, ty = p.y + arah.y * 60;
  if ((arah.x || arah.y)) { gerakKe(p, tx, ty, laju, dt); p.gerakAktif = sprint; }
  else if (masukan.targetKlik) {
    const d = Math.hypot(masukan.targetKlik.x - p.x, masukan.targetKlik.y - p.y);
    if (d > 14) { gerakKe(p, masukan.targetKlik.x, masukan.targetKlik.y, laju, dt); p.gerakAktif = sprint; }
    else masukan.targetKlik = null;
  } else { gerakKe(p, p.x, p.y, 0, dt); p.gerakAktif = false; }
}

function jalankanAI(state, dt) {
  const bola = state.bola;
  for (const p of state.pemain) {
    if (p === state.kendali && state.fase === 'main') continue;
    if (p.peran === 'KIPER') { perilakuKiper(state, p, dt); continue; }
    const kawan = state.pemain.filter(k => k.tim === p.tim);
    const lawan = state.pemain.filter(k => k.tim !== p.tim);
    if (bola.pemilik === p) {
      // pembawa bola AI (lawan, atau kawan sebelum kendali berpindah)
      if (p.pegangTimer > 0) { p.pegangTimer -= dt; gerakKe(p, p.x, p.y, 0, dt); continue; }
      const putusan = keputusanPembawa(p, bola, kawan, lawan, state.acak, 1);
      if (putusan.aksi) {
        if (putusan.aksi.jenis === 'umpan') aksiUmpan(state, p, putusan.aksi.sasaran);
        else aksiTendang(state, p, putusan.aksi.kuasa, (state.acak() - 0.5) * 60);
        continue;
      }
      gerakKe(p, putusan.tx, putusan.ty, lajuEfektif(p, putusan.sprint), dt);
      p.gerakAktif = putusan.sprint;
      continue;
    }
    // tanpa bola: tentukan pengejar sesuai taktik
    const timKu = state.pemain.filter(k => k.tim === p.tim && k.peran !== 'KIPER');
    const taktikTim = ANGKA.taktik[state.taktik[p.tim]];
    let pengejar = false;
    if (bola.pemilik && bola.pemilik.tim !== p.tim) {
      const terurut = [...timKu].sort((a, b) =>
        Math.hypot(a.x - bola.x, a.y - bola.y) - Math.hypot(b.x - bola.x, b.y - bola.y));
      pengejar = terurut.slice(0, taktikTim.pengejar).includes(p);
    } else if (!bola.pemilik) {
      const terurut = [...timKu].sort((a, b) =>
        Math.hypot(a.x - bola.x, a.y - bola.y) - Math.hypot(b.x - bola.x, b.y - bola.y));
      pengejar = terurut[0] === p;
    }
    const target = targetTanpaBola(p, bola, bola.pemilik && bola.pemilik.tim === p.tim, pengejar);
    // garis naik: geser rumah ke depan sesuai taktik saat bertahan
    const laju = lajuEfektif(p, target.sprint && p.stamina > 15);
    gerakKe(p, target.x, target.y, laju, dt);
    p.gerakAktif = target.sprint;
    p.mengejar = pengejar;
    // tekel AI saat cukup dekat dengan pembawa
    if (pengejar && bola.pemilik && bola.pemilik.tim !== p.tim && p.jedaTekel <= 0) {
      const d = Math.hypot(bola.pemilik.x - p.x, bola.pemilik.y - p.y);
      if (d < ANGKA.jarakTekel && state.acak() < 0.022) aksiTekel(state, p);
    }
  }
}

function perilakuKiper(state, p, dt) {
  const bola = state.bola;
  if (bola.pemilik === p) {
    // pegang sebentar lalu buang jauh ke sayap
    p.pegangTimer = (p.pegangTimer ?? 0.9) - dt;
    gerakKe(p, p.x, p.y, 0, dt);
    if (p.pegangTimer <= 0) {
      const sayap = state.pemain.find(k => k.tim === p.tim && k.peran === 'SAYAP');
      if (sayap) aksiUmpan(state, p, sayap);
    }
    return;
  }
  const gx = TIM[p.tim].arah === 1 ? L.kiri : L.kanan;
  const menujuGawang = (gx === L.kiri && bola.vx < -60) || (gx === L.kanan && bola.vx > 60);
  const jarakGawang = Math.abs(bola.x - gx);
  const lajuBola = Math.hypot(bola.vx, bola.vy);
  // reaksi kiper: tembakan keras (>380 px/dtk) baru dibaca sesudah jeda reaksi
  const tunda = lajuBola > 380 ? ANGKA.reaksiKiper : 0;
  const sudahReaksi = state.waktu - (bola.ditendangPada ?? -9) >= tunda;
  if (!bola.pemilik && menujuGawang && jarakGawang < 260 && bola.z < 0.45 && sudahReaksi) {
    // tepis: lari ke titik potong lintasan bola, dengan galat baca yang tetap per tembakan
    if (!p.sasaranTepis || p.sasaranTepis.untuk !== bola.ditendangPada) {
      const t = Math.abs((gx - bola.x) / (bola.vx || 1));
      const galat = (state.acak() - 0.5) * (20 + lajuBola * 0.035);
      p.sasaranTepis = {
        untuk: bola.ditendangPada,
        y: Math.max(L.tengahY - L.mulutGawang / 2 - 20, Math.min(L.tengahY + L.mulutGawang / 2 + 20, bola.y + bola.vy * t + galat)),
      };
    }
    gerakKe(p, gx + (TIM[p.tim].arah === 1 ? 16 : -16), p.sasaranTepis.y, ANGKA.lajuKiper * 1.45, dt);
    p.gerakAktif = true;
    if (Math.hypot(p.x - bola.x, p.y - bola.y) < 24) {
      // tepisan berhasil
      const arahKeluar = TIM[p.tim].arah === 1 ? 1 : -1;
      bola.vx = arahKeluar * (140 + state.acak() * 120);
      bola.vy = (state.acak() - 0.5) * 320;
      bola.lepasTimer = 0.3;
      p.pegasT = 0;
      JUS.pukul('sedang');
      JUS.sembur(bola.x, bola.y, '#ffffff', 10, 170);
      JUS.pop(p.x, p.y - 30, 'TEPIS!', '#6bf178');
      SUARA.tekel();
      if (p.tim === 0) tambahGelora(state, 5);
    }
    return;
  }
  const target = targetTanpaBola(p, bola, false, false);
  gerakKe(p, target.x, target.y, ANGKA.lajuKiper, dt);
  p.gerakAktif = target.sprint;
}

function perbaruiPemain(state, dt) {
  for (const p of state.pemain) {
    p.bawaTimer = state.bola.pemilik === p ? (p.bawaTimer || 0) + dt : 0;
    if (p.jedaTekel > 0) p.jedaTekel -= dt;
    if (p.pegasT < 9) p.pegasT += dt;
    if (p.stun > 0) { p.stun -= dt; p.vx *= 0.8; p.vy *= 0.8; }
    // stamina: sprint dan menekan menguras, jalan memulihkan
    const sprint = p.gerakAktif && Math.hypot(p.vx, p.vy) > ANGKA.lajuJalan + 12;
    if (sprint) p.stamina -= ANGKA.kurasLari * dt;
    else if (Math.hypot(p.vx, p.vy) > 20) p.stamina += ANGKA.pulihJalan * dt;
    else p.stamina += ANGKA.pulihDiam * dt;
    if (p.mengejar && state.taktik[p.tim] === 2) p.stamina -= ANGKA.kurasTekan * dt;
    p.stamina = Math.max(0, Math.min(100, p.stamina));
    p.gerakAktif = false; p.mengejar = false;
  }
}

export function jamTampil(state) {
  const menit = (state.babak - 1) * ANGKA.menitPerBabak + (state.jam / ANGKA.lamaBabakDetik) * ANGKA.menitPerBabak;
  const m = Math.floor(menit);
  const d = Math.floor((menit - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(d).padStart(2, '0')}`;
}
