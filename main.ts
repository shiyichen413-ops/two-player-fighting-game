// Crimson Clash — hand-in script.
//
// What it does: takes the finished game in game/ and the screenshots in
// screenshots/, drops both into the output folder, and asks the vendored
// make.fun library to write the dossier.json the judge reads. The game
// folder is plain static files — index.html plus ES modules, no library,
// nothing fetched from the network — so the copy is the whole entry.
//
// The vendored library under vendor/ is the kit's file, untouched.
// Run it locally with MAKEFUN_OUTPUT_DIR set to a scratch folder:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces on a game dossier: text budget, at most
// four screenshots of at most 256 KiB each, and the game tree's limits.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
