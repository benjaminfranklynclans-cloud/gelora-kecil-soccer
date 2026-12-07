// pitch.js — menggambar lapangan: rumput bergaris, tanda lapangan lengkap
// (lingkaran tengah, dua kotak penalti, titik penalti), dua gawang,
// dan tribun penonton bertitik warna yang melompat saat sorak memuncak.

import { LAPANGAN as L, TIM } from './config.js';

// Titik penonton dibuat sekali dari benih tetap supaya tribun stabil antar bingkai.
export function buatTribun(acak) {
  const titik = [];
  const warnaDasar = ['#3b4756', '#54677c', '#6d5636', '#715b8a', '#38665a', '#7c4a4a', '#8a8f3a'];
  for (let i = 0; i < 900; i++) {
    const diAtas = acak() < 0.5;
    titik.push({
      x: 14 + acak() * 1252,
      y: diAtas ? 62 + acak() * 26 : 676 + acak() * 30,
      warna: warnaDasar[Math.floor(acak() * warnaDasar.length)],
      fase: acak() * Math.PI * 2,
      cepat: 5 + acak() * 5,
    });
  }
  // Spanduk dua tim di tribun atas
  return { titik };
}

export function gambarTribun(ctx, tribun, waktu, sorak, ledakan = 0) {
  ctx.fillStyle = '#232a33';
  ctx.fillRect(0, 52, 1280, 44);
  ctx.fillRect(0, 668, 1280, 52);
  // saat ledakan (baru gol): seluruh tribun melompat tinggi bersamaan
  const tinggi = 7 + ledakan * 10;
  for (const t of tribun.titik) {
    const lompat = sorak > 0.03 ? Math.abs(Math.sin(waktu * t.cepat + t.fase)) * tinggi * Math.max(sorak, ledakan > 0 ? 0.9 : 0) : 0;
    ctx.fillStyle = t.warna;
    ctx.fillRect(t.x, t.y - lompat, 5, 5);
  }
  // spanduk
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = TIM[0].baju;
  ctx.fillText('★ ARUNIKA ★', 240, 78);
  ctx.fillStyle = '#dfe7ef';
  ctx.fillText('PIALA KAMPUNG · FINAL', 640, 78);
  ctx.fillStyle = TIM[1].baju;
  ctx.fillText('★ SAMUDRA ★', 1040, 78);
}

export function gambarLapangan(ctx) {
  // rumput bergaris vertikal
  const lebarGaris = (L.kanan - L.kiri) / 14;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e8b47' : '#27853f';
    ctx.fillRect(L.kiri + i * lebarGaris, L.atas, lebarGaris + 1, L.bawah - L.atas);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(L.kiri, L.atas, L.kanan - L.kiri, L.bawah - L.atas);
  // garis tengah + lingkaran
  ctx.beginPath(); ctx.moveTo(L.tengahX, L.atas); ctx.lineTo(L.tengahX, L.bawah); ctx.stroke();
  ctx.beginPath(); ctx.arc(L.tengahX, L.tengahY, L.jariLingkaran, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.arc(L.tengahX, L.tengahY, 4, 0, Math.PI * 2); ctx.fill();
  // kotak penalti + kotak kecil + titik penalti, dua sisi
  for (const sisi of [0, 1]) {
    const gx = sisi === 0 ? L.kiri : L.kanan;
    const masuk = sisi === 0 ? 1 : -1;
    const lebarK = L.kotakKiper, tinggiK = L.tinggiKotak;
    ctx.strokeRect(
      Math.min(gx, gx + masuk * lebarK), L.tengahY - tinggiK / 2, lebarK, tinggiK);
    ctx.strokeRect(
      Math.min(gx, gx + masuk * L.kotakKecil), L.tengahY - L.tinggiKotakKecil / 2,
      L.kotakKecil, L.tinggiKotakKecil);
    ctx.beginPath();
    ctx.arc(gx + masuk * (lebarK * 0.72), L.tengahY, 4, 0, Math.PI * 2); ctx.fill();
    // busur penalti
    ctx.beginPath();
    ctx.arc(gx + masuk * (lebarK * 0.72), L.tengahY, 42,
      sisi === 0 ? -0.9 : Math.PI - 0.9, sisi === 0 ? 0.9 : Math.PI + 0.9, false);
    ctx.stroke();
    gambarGawang(ctx, gx, sisi);
  }
}

function gambarGawang(ctx, gx, sisi) {
  const y0 = L.tengahY - L.mulutGawang / 2;
  const dalam = sisi === 0 ? -26 : 0; // jaring menjorok keluar lapangan
  const x0 = gx + (sisi === 0 ? -26 : 0);
  ctx.fillStyle = 'rgba(240,246,250,0.35)';
  ctx.fillRect(x0, y0, 26, L.mulutGawang);
  ctx.strokeStyle = '#f5f7fa';
  ctx.lineWidth = 4;
  ctx.strokeRect(x0, y0, 26, L.mulutGawang);
  // garis jaring
  ctx.strokeStyle = 'rgba(245,247,250,0.4)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x0 + i * 6.5, y0); ctx.lineTo(x0 + i * 6.5, y0 + L.mulutGawang); ctx.stroke();
  }
  // tiang menyala emas di mulut
  ctx.fillStyle = '#ffc53d';
  ctx.fillRect(gx - 2, y0 - 3, 4, 6);
  ctx.fillRect(gx - 2, y0 + L.mulutGawang - 3, 4, 6);
}
