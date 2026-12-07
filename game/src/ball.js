// ball.js — bola: fisika, lambungan (loft) saat tendangan melambung,
// putaran yang terbaca saat melaju, dan pantulan dinding kecuali di mulut gawang.

import { LAPANGAN as L, ANGKA } from './config.js';
import { JUS } from './jus.js';

export function buatBola() {
  return {
    x: L.tengahX, y: L.tengahY, vx: 0, vy: 0,
    z: 0, vz: 0,            // z = tinggi lambungan 0..1
    putar: 0,
    pemilik: null,          // pemain yang sedang membawa bola
    lepasTimer: 0,          // jeda sesudah umpan/tendangan sebelum bisa direbut
    penendangTerakhir: null,
  };
}

export function sepakMula(bola) {
  bola.x = L.tengahX; bola.y = L.tengahY;
  bola.vx = 0; bola.vy = 0; bola.z = 0; bola.vz = 0;
  bola.pemilik = null; bola.lepasTimer = 0;
}

export function tendangBola(bola, dx, dy, laju, lambung = 0) {
  const m = Math.hypot(dx, dy) || 1;
  bola.vx = (dx / m) * laju; bola.vy = (dy / m) * laju;
  bola.vz = lambung * 2.6;
  bola.pemilik = null;
  bola.lepasTimer = 0.22;
}

export function majuBola(bola, dt) {
  if (bola.lepasTimer > 0) bola.lepasTimer -= dt;
  if (bola.pemilik) {
    const p = bola.pemilik;
    bola.x = p.x + p.hadapX * 17;
    bola.y = p.y + p.hadapY * 17 + 6;
    bola.vx = p.vx; bola.vy = p.vy;
    bola.putar += (Math.abs(p.vx) + Math.abs(p.vy)) * dt * 0.02;
    bola.z = 0; bola.vz = 0;
    return null;
  }
  bola.x += bola.vx * dt;
  bola.y += bola.vy * dt;
  const redam = Math.exp(-ANGKA.gesekBola * dt);
  bola.vx *= redam; bola.vy *= redam;
  bola.putar += Math.hypot(bola.vx, bola.vy) * dt * 0.045;
  if (bola.z > 0 || bola.vz > 0) {
    bola.z += bola.vz * dt;
    bola.vz -= 5.2 * dt;
    if (bola.z <= 0) { bola.z = 0; bola.vz = 0; }
  }
  // gol? bola melewati garis gawang di antara tiang
  const yMulut0 = L.tengahY - L.mulutGawang / 2, yMulut1 = L.tengahY + L.mulutGawang / 2;
  if (bola.x < L.kiri - 6 && bola.y > yMulut0 && bola.y < yMulut1) return 'gol-kanan'; // kanan yang mencetak
  if (bola.x > L.kanan + 6 && bola.y > yMulut0 && bola.y < yMulut1) return 'gol-kiri';
  // pantul dinding (di luar mulut gawang)
  if (bola.x < L.kiri + 9) {
    if (bola.y > yMulut0 + 4 && bola.y < yMulut1 - 4) { /* di dalam jaring, ditangani gol */ }
    else { bola.x = L.kiri + 9; bola.vx = Math.abs(bola.vx) * 0.55; JUS.kilatan(bola.x, bola.y, 12); }
  }
  if (bola.x > L.kanan - 9) {
    if (bola.y > yMulut0 + 4 && bola.y < yMulut1 - 4) { }
    else { bola.x = L.kanan - 9; bola.vx = -Math.abs(bola.vx) * 0.55; JUS.kilatan(bola.x, bola.y, 12); }
  }
  if (bola.y < L.atas + 9) { bola.y = L.atas + 9; bola.vy = Math.abs(bola.vy) * 0.55; }
  if (bola.y > L.bawah - 9) { bola.y = L.bawah - 9; bola.vy = -Math.abs(bola.vy) * 0.55; }
  return null;
}

export function gambarBola(ctx, bola) {
  // bayangan di tanah, memisah saat bola melambung — tendangan yang naik terbaca
  const skalaZ = 1 + bola.z * 0.55;
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,10,0.35)';
  ctx.beginPath();
  ctx.ellipse(bola.x, bola.y + 8, 10 * (1 - bola.z * 0.25), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = bola.y - bola.z * 34;
  ctx.translate(bola.x, by);
  ctx.scale(skalaZ, skalaZ);
  ctx.fillStyle = '#f7f9fb';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#20262c'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#20262c';
  for (let i = 0; i < 5; i++) {
    const a = bola.putar + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
