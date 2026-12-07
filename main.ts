// main.ts — program penyerahan entri Gelora Kecil (Node 22, pustaka standar saja).
// Pekerjaannya: menyalin folder game/ dan screenshots/ dari repo ini ke folder
// keluaran, lalu menulis dossier.json dengan buildDossier dari vendor/makefun-game.ts
// (salinan kit yang tidak diubah). Dossier itulah yang dibaca juri: tangkapan layar
// plus garis besar sumber permainan.
// Di luar penilai: MAKEFUN_OUTPUT_DIR menggantikan /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const keluar = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas penilai resmi untuk lomba game: teks dossier 160 KiB, maks 4 tangkapan
// layar masing-masing maks 256 KiB, game/ maks 993 berkas dan 48 MiB,
// jalur di bawah game/ maks 1000 byte.
const BATAS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(keluar, { recursive: true });
cpSync(join(repo, 'game'), join(keluar, 'game'), { recursive: true });
mkdirSync(join(keluar, 'screenshots'), { recursive: true });
if (existsSync(join(repo, 'screenshots'))) {
  cpSync(join(repo, 'screenshots'), join(keluar, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(keluar, BATAS);
  writeFileSync(join(keluar, 'dossier.json'), dossier);
  console.log('dossier.json tertulis:', dossier.length, 'byte');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier ditolak:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
