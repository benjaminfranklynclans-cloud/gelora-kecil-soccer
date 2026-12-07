// jus.js — modul rasa permainan (game feel): guncangan model trauma, jeda-beku
// (hit-stop) bertingkat, partikel dari kolam, angka pop, dan remas-regang pegas.
// Angka bakunya: trauma luruh 1,2/detik, guncangan = trauma^2 * maks 14/10 px,
// hit-stop sedang 0,05 dtk, besar 0,12 dtk pada skala waktu 0,05.

const MAKS_PARTIKEL = 420;

export const JUS = {
  trauma: 0,
  bekuSampai: 0,       // jam internal (detik) kapan hit-stop berakhir
  jam: 0,              // jam jus sendiri, selalu maju dengan waktu nyata
  skalaWaktu: 1,
  partikel: [],
  pops: [],
  kilat: [],           // {x, y, r, sampai} lingkaran kilat putih 2-3 bingkai
  guncangPersen: 1,    // tombol kurangi guncangan: 1 / 0,8 / 0,5 / 0
  kilatAktif: true,

  reset() {
    this.trauma = 0; this.bekuSampai = 0; this.jam = 0; this.skalaWaktu = 1;
    this.partikel = []; this.pops = []; this.kilat = [];
  },

  tambahTrauma(n) {
    this.trauma = Math.min(1, this.trauma + n);
  },

  // tingkat: 'kecil' | 'sedang' | 'besar'
  pukul(tingkat) {
    if (tingkat === 'kecil') { this.tambahTrauma(0.18); }
    else if (tingkat === 'sedang') { this.tambahTrauma(0.38); this.beku(0.05); }
    else { this.tambahTrauma(0.62); this.beku(0.12); }
  },

  beku(durasi) {
    // hanya panggilan terbaru yang memulihkan; dihitung dari jam jus (waktu nyata)
    this.bekuSampai = Math.max(this.bekuSampai, this.jam + durasi);
  },

  sembur(x, y, warna, jumlah, laju = 190) {
    for (let i = 0; i < jumlah; i++) {
      if (this.partikel.length >= MAKS_PARTIKEL) this.partikel.shift();
      const sudut = Math.random() * Math.PI * 2;
      const cepat = laju * (0.35 + Math.random() * 0.85);
      this.partikel.push({
        x, y,
        vx: Math.cos(sudut) * cepat, vy: Math.sin(sudut) * cepat - 60,
        umur: 0, hidup: 0.55 + Math.random() * 0.5,
        ukuran: 2 + Math.random() * 3.5, warna,
      });
    }
  },

  pop(x, y, teks, warna = '#ffffff') {
    this.pops.push({ x: x + (Math.random() * 26 - 13), y, teks, warna, umur: 0, hidup: 0.95 });
  },

  kilatan(x, y, r) {
    if (!this.kilatAktif) return;
    this.kilat.push({ x, y, r, sampai: this.jam + 0.05 });
  },

  // pegas remas-regang: dari skala (1.3, 0.7) kembali PERSIS ke (1,1) dalam 0,18 dtk
  skalaPegas(t) {
    // kembalikan {sx, sy} dari remasan awal (1.3, 0.7) menuju (1,1) dengan EaseOutBack
    const k = Math.min(1, Math.max(0, t / 0.18));
    const c1 = 1.70158, c3 = c1 + 1;
    const u = k - 1;
    const e = 1 + c3 * u * u * u + c1 * u * u; // 0 -> 1 dengan lewatan (overshoot)
    const sx = 1.3 + (1 - 1.3) * e;
    const sy = 0.7 + (1 - 0.7) * e;
    if (k >= 1) return { sx: 1, sy: 1 };
    return { sx, sy };
  },

  // maju dengan dt NYATA (tidak diskalakan), mengembalikan skala waktu untuk logika
  maju(dtNyata) {
    this.jam += dtNyata;
    this.trauma = Math.max(0, this.trauma - 1.2 * dtNyata);
    this.skalaWaktu = this.jam < this.bekuSampai ? 0.05 : 1;
    // partikel
    for (const p of this.partikel) {
      p.umur += dtNyata;
      p.x += p.vx * dtNyata; p.y += p.vy * dtNyata;
      p.vy += 340 * dtNyata; p.vx *= (1 - 1.6 * dtNyata);
    }
    this.partikel = this.partikel.filter(p => p.umur < p.hidup);
    for (const p of this.pops) { p.umur += dtNyata; p.y -= 42 * dtNyata; }
    this.pops = this.pops.filter(p => p.umur < p.hidup);
    this.kilat = this.kilat.filter(k => this.jam < k.sampai);
    return this.skalaWaktu;
  },

  guncangan() {
    const t = this.trauma * this.trauma * this.guncangPersen;
    const j = this.jam;
    return {
      x: t * 14 * (Math.sin(j * 91.7) * 0.6 + Math.sin(j * 47.3) * 0.4),
      y: t * 10 * (Math.cos(j * 83.1) * 0.6 + Math.sin(j * 59.9) * 0.4),
    };
  },

  gambarEfek(ctx) {
    for (const k of this.kilat) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (const p of this.partikel) {
      const sisa = 1 - p.umur / p.hidup;
      ctx.save();
      ctx.globalAlpha = Math.max(0, sisa);
      ctx.fillStyle = p.warna;
      ctx.fillRect(p.x - p.ukuran / 2, p.y - p.ukuran / 2, p.ukuran, p.ukuran);
      ctx.restore();
    }
    for (const p of this.pops) {
      const sisa = 1 - p.umur / p.hidup;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, sisa * 1.6));
      ctx.font = 'bold 25px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,14,18,0.85)';
      const y = p.y;
      ctx.strokeText(p.teks, p.x, y);
      ctx.fillStyle = p.warna;
      ctx.fillText(p.teks, p.x, y);
      ctx.restore();
    }
  },
};
