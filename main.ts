// main.ts — Emberfall Vale entrypoint.
//
// Copies the playable game and its screenshots into the output directory
// and writes the dossier buildDossier produces from them. Node 22,
// standard library only, no network, no timestamps: two runs of this
// program write byte-identical output.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(fromEnv && fromEnv.length > 0 ? fromEnv : '/output');
}

function emptyDirectory(path: string): void {
  if (!existsSync(path)) {
    mkdirSync(path, { recursive: true });
    return;
  }
  for (const entry of readdirSync(path)) {
    rmSync(join(path, entry), { recursive: true, force: true });
  }
}

function copyTree(source: string, target: string): void {
  if (!existsSync(source)) {
    throw new Error(`main.ts: missing required directory ${source}`);
  }
  cpSync(source, target, { recursive: true, dereference: true });
}

function verifyOutput(out: string): void {
  const indexHtml = join(out, 'game', 'index.html');
  const dossier = join(out, 'dossier.json');
  if (!existsSync(indexHtml)) {
    throw new Error(`main.ts: ${indexHtml} was not written to the output`);
  }
  if (!existsSync(dossier)) {
    throw new Error(`main.ts: ${dossier} was not written to the output`);
  }
}

function run(): void {
  const out = outputDir();
  emptyDirectory(out);
  copyTree(join(repoRoot, 'game'), join(out, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(out, 'screenshots'));
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  verifyOutput(out);
}

run();
