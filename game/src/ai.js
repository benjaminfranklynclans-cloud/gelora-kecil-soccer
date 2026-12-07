// ai.js — otak pemain yang tidak dikendalikan pemain manusia:
// pembawa bola lawan (menggiring, mengumpan saat ditekan, menembak dalam jarak),
// pemain pendukung yang membuka ruang, pengejar sesuai taktik tekan,
// dan kiper yang membaca arah bola. Semua keputusan murni dari keadaan.

import { LAPANGAN as L, TIM, ANGKA } from './config.js';

function jarak2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

export function lawanTerdekat(p, lawan) {
  let terbaik = null, d2 = Infinity;
  for (const l of lawan) { const d = jarak2(p.x, p.y, l.x, l.y); if (d < d2) { d2 = d; terbaik = l; } }
  return { pemain: terbaik, jarak: Math.sqrt(d2) };
}

export function kawanTerbaikUntukUmpan(p, kawan, lawan) {
  // nilai: maju ke arah gawang lawan + ruang kosong di sekitarnya + tidak terlalu jauh
  const gawangX = TIM[p.tim].arah === 1 ? L.kanan : L.kiri;
  let terbaik = null, nilai = -Infinity;
  for (const k of kawan) {
    if (k === p || k.peran === 'KIPER') continue;
    const maju = (k.x - p.x) * TIM[p.tim].arah;
    const ruang = lawanTerdekat(k, lawan).jarak;
    const jauh = Math.hypot(k.x - p.x, k.y - p.y);
    const n = maju * 0.9 + ruang * 1.1 - jauh * 0.25 + (k.peran === 'UJUNG' ? 30 : 0);
    if (n > nilai) { nilai = n; terbaik = k; }
  }
  return terbaik;
}

// Keputusan pembawa bola AI. Mengembalikan {tx, ty, sprint, aksi}
// aksi: null | {jenis:'umpan', sasaran} | {jenis:'tendang', kuasa}
export function keputusanPembawa(p, bola, kawan, lawan, acak, sulit) {
  const tim = TIM[p.tim];
  const gx = tim.arah === 1 ? L.kanan : L.kiri;
  const gy = L.tengahY + (acak() - 0.5) * 30;
  const keGawang = Math.hypot(gx - p.x, gy - p.y);
  const tekan = lawanTerdekat(p, lawan);
  // dalam jarak tembak: tembak (peluang per langkah naik saat dekat)
  if (keGawang < 265 && bola.z === 0 && acak() < 0.016 + (265 - keGawang) / 265 * 0.034) {
    return { tx: p.x, ty: p.y, sprint: false, aksi: { jenis: 'tendang', kuasa: 0.55 + acak() * 0.4 } };
  }
  // ditekan lawan dekat: umpan ke kawan paling terbuka
  // (tidak dalam 0,45 detik pertama membawa — pemain menahan bola dulu)
  if (tekan.jarak < 44 && (p.bawaTimer || 0) > 0.45 && acak() < 0.02) {
    const sasaran = kawanTerbaikUntukUmpan(p, kawan, lawan);
    if (sasaran) return { tx: p.x, ty: p.y, sprint: false, aksi: { jenis: 'umpan', sasaran } };
  }
  // giring ke gawang, menghindar dari lawan terdekat
  let tx = gx, ty = L.tengahY + Math.sin(p.x * 0.01 + p.indeks * 2) * 60;
  if (tekan.pemain && tekan.jarak < 90) {
    ty = p.y + (p.y < tekan.pemain.y ? -70 : 70);
    tx = p.x + tim.arah * 120;
  }
  return { tx, ty, sprint: keGawang > 200 && p.stamina > 25, aksi: null };
}

// Posisi pemain tanpa bola: bentuk dasar bergeser mengikuti bola,
// pengejar yang ditunjuk taktik berlari ke pembawa bola lawan.
export function targetTanpaBola(p, bola, timPunyaBola, adalahPengejar) {
  if (p.peran === 'KIPER') return targetKiper(p, bola);
  if (adalahPengejar && bola.pemilik && bola.pemilik.tim !== p.tim) {
    return { x: bola.pemilik.x, y: bola.pemilik.y, sprint: true };
  }
  if (adalahPengejar && !bola.pemilik) {
    // bola liar: hanya pengejar yang ditunjuk yang mengejar, dengan arah potong lintasan
    return { x: bola.x + bola.vx * 0.35, y: bola.y + bola.vy * 0.35, sprint: true };
  }
  // geser posisi rumah mengikuti bola, lebih rapat saat bertahan
  const rapat = timPunyaBola ? 0.30 : 0.42;
  const x = p.rumah.x + (bola.x - p.rumah.x) * rapat;
  const y = p.rumah.y + (bola.y - p.rumah.y) * (rapat * 0.8);
  // garis pertahanan naik sesuai taktik (dihitung pemanggil lewat rumahGeser)
  return { x, y, sprint: false };
}

export function targetKiper(p, bola) {
  const gx = TIM[p.tim].arah === 1 ? L.kiri : L.kanan; // gawang sendiri
  const keluar = TIM[p.tim].arah === 1 ? 1 : -1;
  // kiper berdiri beberapa langkah di depan garis, y mengikuti bola teredam ke mulut
  const ySasaran = L.tengahY + (bola.y - L.tengahY) * 0.62;
  const y = Math.max(L.tengahY - L.mulutGawang / 2 - 26, Math.min(L.tengahY + L.mulutGawang / 2 + 26, ySasaran));
  // bola dekat dan lambat di kotak sendiri: keluar menjemput
  const bolaDekat = Math.abs(bola.x - gx) < L.kotakKiper && Math.abs(bola.y - L.tengahY) < L.tinggiKotak / 2;
  if (bolaDekat && Math.hypot(bola.vx, bola.vy) < 120) return { x: bola.x, y: bola.y, sprint: true };
  return { x: gx + keluar * 22, y, sprint: Math.abs(y - p.y) > 60 };
}
