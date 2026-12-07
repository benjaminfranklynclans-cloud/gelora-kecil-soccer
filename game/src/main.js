// main.js — penyala permainan: kanvas, putaran waktu tetap, masukan,
// mode demo deterministik untuk tangkapan layar (?shot=1&seed=N),
// dan kail uji window.advanceTime + window.render_game_to_text.

import { buatPertandingan, mulaiPertandingan, langkah, jamTampil } from './match.js';
import { buatTribun } from './pitch.js';
import { gambarSemua, DAERAH_TAKTIK, DAERAH_GUNCANG, DAERAH_KILAT } from './render.js';
import { MASUKAN } from './input.js';
import { JUS } from './jus.js';
import { buatAcak } from './random.js';
import { bukaAudio, SUARA } from './audio.js';

const params = new URLSearchParams(location.search);
const benih = Number(params.get('seed') || 7);
const demo = params.has('shot');

const canvas = document.getElementById('layar');
const ctx = canvas.getContext('2d');

function keDunia(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) / r.width * 1280,
    y: (e.clientY - r.top) / r.height * 720,
  };
}
MASUKAN.pasang(canvas, keDunia);

const tribun = buatTribun(buatAcak(99));
const state = buatPertandingan(benih);
if (demo) {
  // mode demo: kedua tim digerakkan AI supaya adegan pertandingan asli berjalan
  state.demo = true;
  mulaiPertandingan(state);
  state.kendali = null;
}

let audioDibuka = false;
function pastikanAudio() { if (!audioDibuka) { audioDibuka = true; bukaAudio(); } }
window.addEventListener('pointerdown', pastikanAudio);
window.addEventListener('keydown', pastikanAudio);

function dalamDaerah(x, y, d) { return x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h; }

function prosesKlik() {
  const klik = MASUKAN.klik;
  if (!klik) return;
  if (state.fase === 'judul' || state.fase === 'selesai') {
    mulaiPertandingan(state);
    MASUKAN.targetKlik = null;
    return;
  }
  for (const d of DAERAH_TAKTIK) {
    if (dalamDaerah(klik.x, klik.y, d)) {
      state.taktik[0] = d.idx;
      SUARA.klik();
      MASUKAN.targetKlik = null;
      return;
    }
  }
  if (dalamDaerah(klik.x, klik.y, DAERAH_GUNCANG)) {
    const urut = [1, 0.8, 0.5, 0];
    JUS.guncangPersen = urut[(urut.indexOf(JUS.guncangPersen) + 1) % urut.length];
    SUARA.klik(); MASUKAN.targetKlik = null; return;
  }
  if (dalamDaerah(klik.x, klik.y, DAERAH_KILAT)) {
    JUS.kilatAktif = !JUS.kilatAktif;
    SUARA.klik(); MASUKAN.targetKlik = null; return;
  }
}

function prosesTombol() {
  if (MASUKAN.ditekan('enter')) {
    if (state.fase === 'judul' || state.fase === 'selesai') mulaiPertandingan(state);
  }
  if (state.fase === 'main') {
    if (MASUKAN.ditekan('1')) { state.taktik[0] = 0; SUARA.klik(); }
    if (MASUKAN.ditekan('2')) { state.taktik[0] = 1; SUARA.klik(); }
    if (MASUKAN.ditekan('3')) { state.taktik[0] = 2; SUARA.klik(); }
  }
}

const LANGKAH = 1 / 60;
let sisa = 0;
let capTerakhir = performance.now();

function bingkai(sekarang) {
  requestAnimationFrame(bingkai);
  let dt = Math.min(0.05, (sekarang - capTerakhir) / 1000);
  capTerakhir = sekarang;
  const skala = JUS.maju(dt);
  sisa += dt * skala;
  let jaga = 0;
  while (sisa >= LANGKAH && jaga < 6) {
    prosesKlik();
    prosesTombol();
    if (state.demo) state.kendali = null;
    langkah(state, LANGKAH, state.demo ? null : MASUKAN);
    sisa -= LANGKAH;
    jaga++;
  }
  MASUKAN.akhirBingkai();
  gambarSemua(ctx, state, tribun);
}
requestAnimationFrame(bingkai);

// ---- kail uji deterministik ----
window.advanceTime = (ms) => {
  let t = ms;
  while (t > 0) {
    const dt = Math.min(LANGKAH, t / 1000);
    JUS.maju(dt);
    if (state.demo) state.kendali = null;
    langkah(state, dt, state.demo ? null : MASUKAN);
    t -= dt * 1000;
  }
  gambarSemua(ctx, state, tribun);
};

window.render_game_to_text = () => JSON.stringify({
  permainan: 'gelora-kecil',
  fase: state.fase,
  babak: state.babak,
  jam: jamTampil(state),
  skor: state.skor,
  bola: {
    x: Math.round(state.bola.x), y: Math.round(state.bola.y),
    pemilik: state.bola.pemilik ? state.bola.pemilik.tim : null,
  },
  gelora: Math.round(state.gelora),
  sorak: Number(state.sorak.toFixed(2)),
  taktik: state.taktik,
  partikelAktif: JUS.partikel.length,
  popsAktif: JUS.pops.length,
  trauma: Number(JUS.trauma.toFixed(2)),
  statistik: state.statistik,
});

window.__gelora = { state, mulai: () => mulaiPertandingan(state) };
