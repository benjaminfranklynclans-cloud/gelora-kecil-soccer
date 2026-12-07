// players.js — pemain: pembuatan dari katalog peran, gerak berakselerasi,
// stamina per pemain, dan gambar sosok piksel (baju tim, celana, kulit, rambut)
// dengan remas-regang jus saat kejadian dan label peran di atas kepala.

import { LAPANGAN as L, TIM, PERAN, ANGKA } from './config.js';
import { JUS } from './jus.js';

export function buatPemain(indeksTim) {
  const tim = TIM[indeksTim];
  return PERAN.map((peran, i) => {
    // posisi rumah: untuk tim kanan (arah -1) cerminkan x
    const fx = tim.arah === 1 ? peran.x : 1 - peran.x;
    return {
      tim: indeksTim, peran: peran.nama, indeks: i,
      x: L.kiri + fx * (L.kanan - L.kiri),
      y: L.atas + peran.y * (L.bawah - L.atas),
      rumah: { x: L.kiri + fx * (L.kanan - L.kiri), y: L.atas + peran.y * (L.bawah - L.atas) },
      vx: 0, vy: 0,
      hadapX: tim.arah, hadapY: 0,
      stamina: ANGKA.staminaAwal,
      faseLari: Math.random() * 6,
      jedaTekel: 0,
      pegasT: 9,          // waktu sejak remasan terakhir (>0,18 = diam)
      isiKuasa: 0,        // 0..1 meter kuasa tendangan saat ditahan
      sedangIsi: false,
      lelahKedip: 0,
    };
  });
}

export function aturUlangPosisi(pemain) {
  for (const p of pemain) {
    p.x = p.rumah.x; p.y = p.rumah.y;
    p.vx = 0; p.vy = 0;
    p.hadapX = TIM[p.tim].arah; p.hadapY = 0;
    p.isiKuasa = 0; p.sedangIsi = false;
  }
}

// Gerakkan pemain menuju titik dengan laju maksimum; kembalikan laju saat ini.
export function gerakKe(p, tx, ty, lajuMaks, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const jarak = Math.hypot(dx, dy);
  let inginX = 0, inginY = 0;
  if (jarak > 3) {
    const laju = lajuMaks * Math.min(1, jarak / 46);
    inginX = (dx / jarak) * laju; inginY = (dy / jarak) * laju;
    p.hadapX = dx / jarak; p.hadapY = dy / jarak;
  }
  const a = ANGKA.percepatan * dt;
  p.vx += Math.max(-a, Math.min(a, inginX - p.vx));
  p.vy += Math.max(-a, Math.min(a, inginY - p.vy));
  p.x += p.vx * dt; p.y += p.vy * dt;
  // tetap di dalam lapangan (dengan sedikit ruang di mulut gawang sendiri)
  p.x = Math.max(L.kiri - 14, Math.min(L.kanan + 14, p.x));
  p.y = Math.max(L.atas - 6, Math.min(L.bawah + 6, p.y));
  const laju = Math.hypot(p.vx, p.vy);
  if (laju > 12) p.faseLari += dt * laju * 0.055;
  return laju;
}

export function lajuEfektif(p, sprint) {
  let laju = sprint ? ANGKA.lajuLari : ANGKA.lajuJalan;
  if (p.stamina < ANGKA.staminaLoyo) laju *= ANGKA.pengaliLoyo;
  return laju;
}

export function gambarPemain(ctx, p, terkendali, waktu) {
  const tim = TIM[p.tim];
  const laju = Math.hypot(p.vx, p.vy);
  const ayun = laju > 12 ? Math.sin(p.faseLari) * 3.2 : 0;
  const skala = p.pegasT < 0.18 ? JUS.skalaPegas(p.pegasT) : { sx: 1, sy: 1 };
  ctx.save();
  ctx.translate(p.x, p.y);
  // bayangan
  ctx.fillStyle = 'rgba(8,20,10,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 13, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(skala.sx, skala.sy);
  // kaki (celana + sepatu), berayun saat berlari
  ctx.fillStyle = tim.celana;
  ctx.fillRect(-7 + ayun, 4, 5, 7);
  ctx.fillRect(2 - ayun, 4, 5, 7);
  ctx.fillStyle = '#15181c';
  ctx.fillRect(-8 + ayun, 10, 6, 3);
  ctx.fillRect(1 - ayun, 10, 6, 3);
  // badan baju tim + sisi gelap supaya arah hadap terbaca
  ctx.fillStyle = tim.baju;
  ctx.fillRect(-9, -8, 18, 13);
  ctx.fillStyle = tim.bajuGelap;
  ctx.fillRect(p.hadapX >= 0 ? 4 : -9, -8, 5, 13);
  // lengan kaos
  ctx.fillStyle = tim.kaos;
  ctx.fillRect(-11, -7, 3, 8);
  ctx.fillRect(8, -7, 3, 8);
  // kepala: kulit + rambut
  ctx.fillStyle = tim.kulit;
  ctx.beginPath(); ctx.arc(0, -13, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tim.rambut;
  ctx.beginPath(); ctx.arc(0, -14.5, 6, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();

  // cincin emas untuk pemain yang dikendalikan
  if (terkendali) {
    ctx.save();
    ctx.strokeStyle = '#ffc53d';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 14, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // label peran
  ctx.save();
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,12,16,0.55)';
  const teks = terkendali ? 'KAMU · ' + p.peran : p.peran;
  const lebar = ctx.measureText(teks).width + 8;
  ctx.fillRect(p.x - lebar / 2, p.y - 36, lebar, 13);
  ctx.fillStyle = terkendali ? '#ffc53d' : '#eef3f7';
  ctx.fillText(teks, p.x, p.y - 26);
  // batang stamina mini di bawah kaki — sistem stamina terbaca di SEMUA bingkai
  ctx.fillStyle = 'rgba(8,12,16,0.6)';
  ctx.fillRect(p.x - 11, p.y + 17, 22, 4);
  ctx.fillStyle = p.stamina >= 55 ? '#6bf178' : p.stamina >= ANGKA.staminaLoyo ? '#ffc53d' : '#ff5964';
  ctx.fillRect(p.x - 10, p.y + 18, 20 * p.stamina / 100, 2);
  // penanda stamina loyo: ikon tetes berkedip
  if (p.stamina < ANGKA.staminaLoyo) {
    const kedip = 0.55 + 0.45 * Math.sin(waktu * 7 + p.indeks);
    ctx.globalAlpha = kedip;
    ctx.fillStyle = '#ff5964';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('▼', p.x + 14, p.y - 22);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
