// Copies what readers need into _site (no tools, no notes).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, pages } from './lib.mjs';
const out = path.join(ROOT, '_site');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const x of [...pages().filter(Boolean), 'assets', 'index.html', 'robots.txt', 'sitemap.xml', '.nojekyll']) fs.cpSync(path.join(ROOT, x), path.join(out, x), { recursive: true });
console.log('Built _site');
