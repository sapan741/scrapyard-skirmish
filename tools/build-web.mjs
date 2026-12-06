// Copies the static game into www/ for the native (Capacitor) builds.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const item of ['index.html', 'admin.html', 'live.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons', 'assets']) {
  cpSync(join(root, item), join(out, item), { recursive: true });
}
console.log('Web build copied to www/');
