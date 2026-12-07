// render.js — menggambar seluruh adegan + HUD: papan skor dan jam (yang wajib
// terbaca juri), meter GELORA, batang STAMINA pemain kendali, meter kuasa
// tendangan, tombol taktik yang bisa diklik, spanduk gol, layar judul,
// dan papan hasil akhir pertandingan lengkap dengan statistik.

import { LAPANGAN as L, TIM, ANGKA, WARNA } from './config.js';
import { gambarTribun, gambarLapangan } from './pitch.js';
import { gambarBola } from './ball.js';
import { gambarPemain } from './players.js';
import { JUS } from './jus.js';
import { jamTampil } from './match.js';

// Daerah klik tombol (dipakai main.js untuk tetikus)
export const DAERAH_TAKTIK = [0, 1, 2].map(i => ({ x: 966 + i * 102, y: 8, w: 96, h: 36, idx: i }));
export const DAERAH_GUNCANG = { x: 1090, y: 676, w: 86, h: 32 };
export const DAERAH_KILAT = { x: 1184, y: 676, w: 86, h: 32 };

export function gambarSemua(ctx, state, tribun) {
  const g = JUS.guncangan();
  ctx.save();
  ctx.clearRect(0, 0, 1280, 720);
  ctx.fillStyle = '#101418';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.translate(g.x, g.y);
  gambarTribun(ctx, tribun, state.waktu, state.sorak, state.sorakLedakan);
  gambarLapangan(ctx);
  // pemain diurutkan menurut y supaya yang depan menimpa yang belakang
  const urut = [...state.pemain].sort((a, b) => a.y - b.y);
  for (const p of urut) gambarPemain(ctx, p, p === state.kendali, state.waktu);
  // garis umpan memimpin: jalur umpan terbaik pembawa bola, putus-putus emas
  const pembawa = state.bola.pemilik;
  if (pembawa && pembawa.sasaranUmpan && state.fase === 'main') {
    const s = pembawa.sasaranUmpan;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,197,61,0.9)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(pembawa.x, pembawa.y); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(s.x, s.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  gambarBola(ctx, state.bola);
  JUS.gambarEfek(ctx);
  ctx.restore();
  gambarHUD(ctx, state);
  if (state.fase === 'judul') gambarJudul(ctx, state);
  if (state.fase === 'selesai') gambarHasil(ctx, state);
  else if (state.pesan) gambarPesan(ctx, state);
}

function gambarHUD(ctx, state) {
  // papan skor tengah atas
  ctx.save();
  ctx.fillStyle = WARNA.papan;
  ctx.fillRect(440, 6, 400, 42);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  ctx.strokeRect(440, 6, 400, 42);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TIM[0].baju;
  ctx.fillText(TIM[0].nama, 592, 35);
  ctx.textAlign = 'left';
  ctx.fillStyle = TIM[1].baju;
  ctx.fillText(TIM[1].nama, 688, 35);
  ctx.textAlign = 'center';
  ctx.fillStyle = WARNA.papanTeks;
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText(`${state.skor[0]} — ${state.skor[1]}`, 640, 36);
  // jam + babak
  ctx.fillStyle = WARNA.papan;
  ctx.fillRect(852, 6, 104, 42);
  ctx.strokeRect(852, 6, 104, 42);
  ctx.fillStyle = WARNA.emas;
  ctx.font = 'bold 19px ui-monospace, monospace';
  ctx.fillText(jamTampil(state), 904, 33);
  ctx.fillStyle = '#aeb9c4';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText(state.fase === 'main' || state.fase === 'gol' ? `BABAK ${state.babak}` : '—', 904, 45);

  // meter GELORA (momentum penonton) kiri atas — berpendar emas saat momentum tinggi
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe7ef';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('GELORA PENONTON', 16, 22);
  if (state.gelora >= 50) {
    ctx.save();
    ctx.shadowColor = '#ffc53d';
    ctx.shadowBlur = 16 + 6 * Math.sin(state.waktu * 5);
    ctx.fillStyle = 'rgba(255,197,61,0.35)';
    ctx.fillRect(14, 26, 244, 18);
    ctx.restore();
  }
  ctx.fillStyle = '#39424d';
  ctx.fillRect(16, 28, 240, 14);
  const gw = 240 * state.gelora / 100;
  const grad = ctx.createLinearGradient(16, 0, 256, 0);
  grad.addColorStop(0, '#2470c9'); grad.addColorStop(0.65, '#ffc53d'); grad.addColorStop(1, '#ff5964');
  ctx.fillStyle = grad;
  ctx.fillRect(16, 28, gw, 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.strokeRect(16, 28, 240, 14);
  if (state.gelora >= ANGKA.ambangSorak) {
    ctx.fillStyle = WARNA.emas;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('SORAK! TIM KANDANG +LAJU', 16, 58 - 4);
  }

  // tombol taktik (bisa diklik)
  ctx.font = 'bold 12px system-ui, sans-serif';
  for (const d of DAERAH_TAKTIK) {
    const aktif = state.taktik[0] === d.idx;
    ctx.fillStyle = aktif ? WARNA.emas : '#2a323c';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.fillStyle = aktif ? '#191408' : '#cfd8e0';
    ctx.textAlign = 'center';
    ctx.fillText(ANGKA.taktik[d.idx].nama, d.x + d.w / 2, d.y + 22);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa0ae';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('TAKTIK (1/2/3)', 966, 58 - 4);

  // stamina pemain kendali, kiri bawah
  const k = state.kendali;
  if (k && state.fase === 'main') {
    ctx.fillStyle = '#dfe7ef';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`STAMINA — ${k.peran} (KAMU)`, 16, 692);
    ctx.fillStyle = '#39424d';
    ctx.fillRect(16, 698, 240, 12);
    ctx.fillStyle = k.stamina < ANGKA.staminaLoyo ? WARNA.merah : WARNA.hijau;
    ctx.fillRect(16, 698, 240 * k.stamina / 100, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.strokeRect(16, 698, 240, 12);
    // meter kuasa tendangan saat ditahan
    if (k.sedangIsi) {
      ctx.fillStyle = WARNA.emas;
      ctx.fillRect(k.x - 22, k.y - 52, 44 * k.isiKuasa, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.strokeRect(k.x - 22, k.y - 52, 44, 6);
    }
  }

  // tombol kurangi guncangan + kilat (akses rasa permainan)
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2a323c';
  ctx.fillRect(DAERAH_GUNCANG.x, DAERAH_GUNCANG.y, DAERAH_GUNCANG.w, DAERAH_GUNCANG.h);
  ctx.fillRect(DAERAH_KILAT.x, DAERAH_KILAT.y, DAERAH_KILAT.w, DAERAH_KILAT.h);
  ctx.fillStyle = '#cfd8e0';
  ctx.fillText(`GUNCANG ${Math.round(JUS.guncangPersen * 100)}%`, DAERAH_GUNCANG.x + 43, DAERAH_GUNCANG.y + 20);
  ctx.fillText(JUS.kilatAktif ? 'KILAT ON' : 'KILAT OFF', DAERAH_KILAT.x + 43, DAERAH_KILAT.y + 20);
  ctx.restore();
}

function gambarPesan(ctx, state) {
  const p = state.pesan;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(8,12,16,0.8)';
  ctx.strokeText(p.teks, 640, 300);
  ctx.fillStyle = p.teks.includes('GOOOL') ? WARNA.emas : '#ffffff';
  ctx.fillText(p.teks, 640, 300);
  if (p.sub) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(p.sub, 640, 336);
    ctx.fillStyle = '#dfe7ef';
    ctx.fillText(p.sub, 640, 336);
  }
  ctx.restore();
}

function gambarJudul(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,16,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = WARNA.emas;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GELORA KECIL', 640, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('FINAL PIALA KAMPUNG', 640, 262);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = TIM[0].baju;
  ctx.fillText('ARUNIKA', 470, 312);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('vs', 640, 312);
  ctx.fillStyle = TIM[1].baju;
  ctx.fillText('SAMUDRA', 810, 312);
  ctx.fillStyle = '#dfe7ef';
  ctx.font = '17px system-ui, sans-serif';
  const baris = [
    'Gerak: WASD / panah · Sprint: Shift · Umpan: Z · Tendang: X (tahan = kuasa)',
    'Tekel / ganti pemain: C · Taktik tekan: 1 SANTAI · 2 SEIMBANG · 3 TEKAN (atau klik tombolnya)',
    'Jaga stamina pemainmu, naikkan GELORA penonton, dan menangkan dua babak!',
  ];
  baris.forEach((b, i) => ctx.fillText(b, 640, 368 + i * 28));
  ctx.fillStyle = WARNA.emas;
  ctx.font = 'bold 26px system-ui, sans-serif';
  const kedip = 0.6 + 0.4 * Math.sin(state.waktu * 4);
  ctx.globalAlpha = kedip;
  ctx.fillText('KLIK ATAU TEKAN ENTER UNTUK MAIN', 640, 486);
  ctx.restore();
}

function gambarHasil(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,16,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = WARNA.papan;
  ctx.fillRect(340, 120, 600, 470);
  ctx.strokeStyle = WARNA.emas; ctx.lineWidth = 3;
  ctx.strokeRect(340, 120, 600, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = WARNA.emas;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('HASIL AKHIR', 640, 178);
  const [a, b] = state.skor;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = TIM[0].baju;
  ctx.fillText('ARUNIKA', 462, 240);
  ctx.fillStyle = TIM[1].baju;
  ctx.fillText('SAMUDRA', 818, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(`${a} — ${b}`, 640, 246);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = a > b ? WARNA.hijau : a < b ? WARNA.merah : '#dfe7ef';
  ctx.fillText(a > b ? 'ARUNIKA JUARA PIALA KAMPUNG!' : a < b ? 'SAMUDRA MEMBAWA PULANG PIALA' : 'IMBANG — PIALA DIBAGI DUA', 640, 292);
  // statistik
  const s = state.statistik;
  const totalKuasai = s.penguasaan[0] + s.penguasaan[1] || 1;
  const baris = [
    ['Tembakan', `${s.tembakan[0]} — ${s.tembakan[1]}`],
    ['Ke arah gawang', `${s.keGawang[0]} — ${s.keGawang[1]}`],
    ['Penguasaan bola', `${Math.round(s.penguasaan[0] / totalKuasai * 100)}% — ${Math.round(s.penguasaan[1] / totalKuasai * 100)}%`],
    ['Tekel berhasil', `${s.tekel[0]} — ${s.tekel[1]}`],
    ['Gelora penonton akhir', `${Math.round(state.gelora)}`],
  ];
  ctx.font = '18px system-ui, sans-serif';
  baris.forEach((r, i) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#aeb9c4';
    ctx.fillText(r[0], 400, 344 + i * 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(r[1], 880, 344 + i * 34);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = WARNA.emas;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('ENTER / KLIK — MAIN LAGI', 640, 556);
  ctx.restore();
}
