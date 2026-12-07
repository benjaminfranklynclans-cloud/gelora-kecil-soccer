// random.js — pengacak berbenih (mulberry32) supaya pertandingan bisa diulang persis
// untuk uji dan tangkapan layar yang deterministik.

export function buatAcak(benih) {
  let a = (benih >>> 0) || 1;
  return function acak() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function acakAntara(acak, min, maks) {
  return min + acak() * (maks - min);
}

export function pilih(acak, daftar) {
  return daftar[Math.floor(acak() * daftar.length) % daftar.length];
}
