// input.js — masukan papan ketik + tetikus. Pemain digerakkan WASD / panah,
// Shift = sprint, Z = umpan, X = tendang (tahan untuk mengisi kuasa),
// C = tekel, 1/2/3 = taktik, Enter = mulai / main lagi.
// Tetikus: klik tombol taktik di layar, atau klik lapangan untuk berlari ke titik itu.

export const MASUKAN = {
  tombol: new Set(),
  klik: null,          // {x, y} klik terakhir di dunia (sudah diskalakan)
  targetKlik: null,    // titik tujuan lari dari klik
  baruTekan: new Set(),

  pasang(canvas, keDunia) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!this.tombol.has(k)) this.baruTekan.add(k);
      this.tombol.add(k);
    });
    window.addEventListener('keyup', (e) => { this.tombol.delete(e.key.toLowerCase()); });
    window.addEventListener('blur', () => { this.tombol.clear(); });
    canvas.addEventListener('pointerdown', (e) => {
      const p = keDunia(e);
      this.klik = p;
      this.targetKlik = p;
    });
  },

  arah() {
    const t = this.tombol;
    let x = 0, y = 0;
    if (t.has('a') || t.has('arrowleft')) x -= 1;
    if (t.has('d') || t.has('arrowright')) x += 1;
    if (t.has('w') || t.has('arrowup')) y -= 1;
    if (t.has('s') || t.has('arrowdown')) y += 1;
    const m = Math.hypot(x, y);
    return m > 0 ? { x: x / m, y: y / m } : { x: 0, y: 0 };
  },

  tahan(k) { return this.tombol.has(k); },
  ditekan(k) { return this.baruTekan.has(k); },
  akhirBingkai() { this.baruTekan.clear(); this.klik = null; },
};
