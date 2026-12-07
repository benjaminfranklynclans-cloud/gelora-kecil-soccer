// audio.js — bunyi buatan WebAudio (tanpa berkas suara): tendangan, umpan,
// peluit, sorak penonton, dan klik tombol. Semua disintesis dari osilator + derau.

let ctx = null;
let master = null;

export function bukaAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function nada(freqAwal, freqAkhir, durasi, jenis = 'sine', volume = 0.5, tunda = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + tunda;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = jenis;
  osc.frequency.setValueAtTime(freqAwal, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqAkhir), t0 + durasi);
  g.gain.setValueAtTime(volume, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + durasi);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + durasi + 0.02);
}

function derau(durasi, volume, freqSaring, tunda = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + tunda;
  const n = Math.floor(ctx.sampleRate * durasi);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freqSaring; f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + durasi);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

export const SUARA = {
  umpan() { nada(300, 140, 0.08, 'triangle', 0.35); },
  tendang(kuasa) { nada(150, 45, 0.16, 'sine', 0.5 + kuasa * 0.4); derau(0.1, 0.25, 900); },
  tekel() { derau(0.12, 0.4, 500); nada(120, 60, 0.1, 'square', 0.2); },
  tiang() { nada(1250, 1180, 0.35, 'sine', 0.4); },
  peluit(panjang = 0.35) { nada(2350, 2250, panjang, 'square', 0.12); nada(2450, 2350, panjang, 'square', 0.08, 0.02); },
  klik() { nada(660, 520, 0.05, 'triangle', 0.25); },
  sorakGol() {
    derau(1.4, 0.65, 800); derau(1.1, 0.5, 1200, 0.12);
    nada(392, 392, 0.16, 'triangle', 0.3, 0.05); nada(523, 523, 0.16, 'triangle', 0.3, 0.22);
    nada(659, 659, 0.3, 'triangle', 0.32, 0.39);
  },
  sorakKecil() { derau(0.5, 0.3, 1000); },
};
