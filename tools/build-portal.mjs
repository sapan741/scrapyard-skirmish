// Builds upload ZIPs for web game portals: dist/vanveer-<portal>-<version>.zip.
// Each ZIP has index.html at the top level, no service worker, and
// <html data-portal="<portal>"> so the game hides Google sign-in there.
// The CrazyGames build also loads the CrazyGames SDK (used by js/crazygames.js).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
mkdirSync(dist, { recursive: true });

for (const name of ['itch', 'crazygames']) {
  const dir = join(dist, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  for (const item of ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'assets']) {
    cpSync(join(root, item), join(dir, item), { recursive: true });
  }
  const html = join(dir, 'index.html');
  let page = readFileSync(html, 'utf8').replace('<html lang="en">', `<html lang="en" data-portal="${name}">`);
  if (name === 'crazygames') page = page.replace('</head>', '  <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n</head>');
  writeFileSync(html, page);
  const zip = join(dist, `vanveer-${name}-${version}.zip`);
  rmSync(zip, { force: true });
  execFileSync('zip', ['-qr9X', zip, '.'], { cwd: dir });
  console.log(`${name}: ${zip}`);
}
