// Ember Deck — hand-in program (Node 22+, standard library only).
//
// The game itself is the static site in game/: index.html plus ES modules
// under game/src/, no library and no network request, playable offline in
// a desktop browser. This program packages it for make.fun: it copies
// game/ and screenshots/ into the output directory (/output in the
// grader, or $MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there
// with buildDossier from the vendored make.fun library, unchanged.
//
//   node serve.ts                          play locally on :8080
//   MAKEFUN_OUTPUT_DIR=out node main.ts    build the dossier into out/

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, a game tree
// under 993 entries / 48 MiB, and dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`ember-deck: dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`ember-deck: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
