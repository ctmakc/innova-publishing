// The publication gate. Exit 1 = the site must not go out. Run by GitHub Pages and by the mirror before every release.
//   node tools/check-site.mjs            everything
//   node tools/check-site.mjs --offline  without requests to other sites
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT, BASE, GA_ID, pages, NOT_BOOKS, fileOf, read, exists, unesc, services, serviceUrl, excerpts } from './lib.mjs';

const errors = [], warnings = [];
const bad = (where, what) => errors.push(`${where}: ${what}`);
const cfg = services();
const external = new Map(); // url -> pages
const ids = new Map();
const idsOf = (file) => { if (!ids.has(file)) ids.set(file, new Set([...read(file).matchAll(/\s(?:id|name)="([^"]+)"/g)].map((m) => m[1]))); return ids.get(file); };
const books = new Set();

function local(rel, hash, where, shown) {
  let p = decodeURIComponent(rel);
  if (p.startsWith('..')) return bad(where, `link leaves the site: ${shown}`);
  if (p === '.' || p === '') p = 'index.html';
  if (exists(p) && fs.statSync(path.join(ROOT, p)).isDirectory()) {
    if (!shown.split(/[?#]/)[0].endsWith('/') && !shown.startsWith('.')) warnings.push(`${where}: no slash at the end of ${shown}`);
    p = path.posix.join(p, 'index.html');
  }
  if (!exists(p)) return bad(where, `broken link ${shown} (no file ${p})`);
  if (hash && p.endsWith('.html') && !idsOf(p).has(decodeURIComponent(hash))) bad(where, `broken anchor ${shown}`);
  if (/\.(epub|pdf|docx)$/i.test(p)) books.add(p);
}
function link(raw, file, where = file) {
  const u = unesc(raw).trim();
  if (!u || u === '#') return u === '#' ? bad(where, 'empty link "#"') : undefined;
  if (/^(data|mailto|tel|javascript):/i.test(u)) return;
  if (/^https?:|^\/\//i.test(u)) {
    if (u.startsWith(BASE) || u === BASE.slice(0, -1)) {
      const [p, h] = u.slice(BASE.length).split('#');
      return local(path.posix.normalize(p.split('?')[0] || '.'), h, where, u);
    }
    const key = u.split('#')[0];
    if (!external.has(key)) external.set(key, new Set());
    return external.get(key).add(where);
  }
  if (u.startsWith('/')) return bad(where, `root link ${u} does not work under /innova-publishing/`);
  const [p, h] = u.split('#');
  local(path.posix.normalize(p ? path.posix.join(path.posix.dirname(file), p.split('?')[0]) : file), h, where, u);
}

// 1. Pages: links, structured data, counter, service link
for (const page of pages()) {
  const file = fileOf(page), html = read(file);
  const body = html.replace(/<script(?![^>]*\bsrc=)[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of body.matchAll(/\s(?:href|src|poster)=(?:"([^"]*)"|'([^']*)')/gi)) link(m[1] ?? m[2], file);
  for (const m of body.matchAll(/\ssrcset="([^"]*)"/gi)) m[1].split(',').forEach((s) => link(s.trim().split(/\s+/)[0], file));
  for (const m of body.matchAll(/url\(\s*["']?([^"')]+)/gi)) link(m[1], file);
  for (const m of body.matchAll(/<meta[^>]+content="(https?:\/\/[^"]+)"/gi)) link(m[1], file);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let d; try { d = JSON.parse(m[1]); } catch (e) { bad(file, `JSON-LD does not parse: ${e.message}`); continue; }
    (function walk(v, k) {
      if (Array.isArray(v)) v.forEach((x) => walk(x, k));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, x]) => walk(x, kk));
      else if (typeof v === 'string' && /^https?:/.test(v) && !['@context', 'bookFormat', '@id'].includes(k) && !v.startsWith('https://schema.org')) link(v, file, `${file} (JSON-LD)`);
    })(d, '');
  }
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canon !== BASE + (page ? `${page}/` : '')) bad(file, `canonical is ${canon ?? 'missing'}`);
  const up = page ? '../' : '';
  if (!new RegExp(`<script defer src="${up.replaceAll('.', '\\.')}assets/site\\.js\\?v=[0-9a-f]{8}"></script>`).test(html)) bad(file, 'no visit counter: run "npm run sync"');
  if (NOT_BOOKS.includes(page)) continue;
  if (!cfg.books[page]) { bad(file, 'the book has no service in services.json'); continue; }
  const want = serviceUrl(cfg, page).replace(/&/g, '&amp;');
  if (!body.includes(`href="${want}"`)) bad(file, 'no link to its service: run "npm run sync"');
  const card = read('index.html').match(/<article class="book-card[\s\S]*?<\/article>/g)?.find((c) => c.includes(`href="${page}/"`) || c.includes(`/${page}/"`));
  if (!card) bad('index.html', `no card for ${page}`);
  else if (!card.includes(`href="${want}"`)) bad('index.html', `the card of ${page} has no service link: run "npm run sync"`);
  if (!/href="[^"]+\.epub"/.test(body) || !/href="[^"]+\.pdf"/.test(body)) bad(file, 'no EPUB or PDF download');
}
for (const slug of Object.keys(cfg.books)) if (!exists(`${slug}/index.html`)) bad('services.json', `no book page ${slug}`);
if (!read('assets/site.js').includes(`'${GA_ID}'`)) bad('assets/site.js', `counter ${GA_ID} is gone`);

// 2. Sitemap and robots
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
locs.forEach((u) => (u.startsWith(BASE) ? link(u, 'sitemap.xml') : bad('sitemap.xml', `foreign address ${u}`)));
for (const page of pages()) {
  if (read(fileOf(page)).includes('content="noindex')) continue;
  if (!locs.includes(BASE + (page ? `${page}/` : ''))) bad('sitemap.xml', `no ${page || 'catalog'}`);
}
for (const m of read('robots.txt').matchAll(/^Sitemap:\s*(\S+)/gim)) link(m[1], 'robots.txt');
for (const m of read('README.md').matchAll(/\]\((https?:[^)\s]+)\)/g)) link(m[1], 'README.md');

// 3. Files: every asset opens, every book is whole
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const assets = walk('assets');
function unzip(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip archive');
  const out = new Map();
  for (let i = 0, p = buf.readUInt32LE(e + 16); i < buf.readUInt16LE(e + 10); i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('damaged zip directory');
    const method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), size = buf.readUInt32LE(p + 20);
    const n = buf.readUInt16LE(p + 28), at = buf.readUInt32LE(p + 42), name = buf.toString('utf8', p + 46, p + 46 + n);
    const from = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28), raw = buf.subarray(from, from + size);
    const data = method === 8 ? zlib.inflateRawSync(raw) : raw;
    if ((zlib.crc32(data) >>> 0) !== crc) throw new Error(`damaged file inside: ${name}`);
    out.set(name, data);
    p += 46 + n + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return out;
}
function epub(f) {
  const z = unzip(fs.readFileSync(path.join(ROOT, f)));
  if (z.get('mimetype')?.toString().trim() !== 'application/epub+zip') return bad(f, 'wrong EPUB mimetype');
  const opfPath = z.get('META-INF/container.xml')?.toString().match(/full-path="([^"]+)"/)?.[1], opf = z.get(opfPath)?.toString();
  if (!opf) return bad(f, 'EPUB without a package file');
  const dir = path.posix.dirname(opfPath), items = new Map([...opf.matchAll(/<item\b[^>]*>/g)].map((m) => [m[0].match(/\sid="([^"]+)"/)?.[1], m[0].match(/href="([^"]+)"/)?.[1]]));
  for (const h of items.values()) if (h && !/^https?:/.test(h) && !z.has(path.posix.join(dir, decodeURIComponent(unesc(h))))) bad(f, `EPUB lists a missing file ${h}`);
  const spine = [...opf.matchAll(/<itemref\b[^>]*idref="([^"]+)"/g)];
  if (!spine.length) bad(f, 'EPUB has no chapters');
  spine.forEach((m) => items.has(m[1]) || bad(f, `EPUB chapter ${m[1]} is missing`));
  for (const [name, data] of z) {
    if (!/\.x?html$/i.test(name)) continue;
    const t = data.toString();
    for (const m of t.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const u = unesc(m[1]);
      if (/^https?:/i.test(u)) { link(u, 'index.html', `${f}`); continue; }
      if (/^[a-z]+:/i.test(u)) continue;
      const [p, h] = u.split('#'), target = p ? path.posix.join(path.posix.dirname(name), decodeURIComponent(p)) : name;
      if (!z.has(target)) bad(f, `broken link inside the book: ${name} -> ${u}`);
      else if (h && /html$/i.test(target) && !new RegExp(`\\s(?:id|name)="${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(z.get(target).toString())) bad(f, `broken anchor inside the book: ${name} -> ${u}`);
    }
  }
}
// A passage on a book page must be in the book, word for word
const plain = (s) => unesc(s.replace(/<[^>]+>/g, '').replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ')).replace(/\s+/g, ' ').trim();
for (const [slug, x] of Object.entries(excerpts())) {
  const text = [...unzip(fs.readFileSync(path.join(ROOT, x.file)))].filter(([n]) => /\.x?html$/i.test(n)).map(([, d]) => plain(d.toString())).join(' ');
  for (const p of [x.title, ...x.text]) if (!text.includes(p)) bad('excerpts.json', `${slug}: not in the book: ${p.slice(0, 60)}`);
  if (!read(fileOf(slug)).includes('<!-- excerpt -->')) bad(fileOf(slug), 'no excerpt: run "npm run sync"');
}
const SIGN = { '.png': '89504e47', '.jpg': 'ffd8ff', '.woff2': '774f4632' };
for (const f of assets) {
  const b = fs.readFileSync(path.join(ROOT, f)), ext = path.extname(f).toLowerCase();
  if (!b.length) { bad(f, 'empty file'); continue; }
  if (SIGN[ext] && !b.toString('hex', 0, 4).startsWith(SIGN[ext])) bad(f, `not a real ${ext} file`);
  try {
    if (ext === '.epub') epub(f);
    if (ext === '.docx' && !unzip(b).has('word/document.xml')) bad(f, 'DOCX without text');
  } catch (e) { bad(f, `does not open: ${e.message}`); }
  if (ext === '.pdf') {
    const s = b.toString('latin1');
    if (!s.startsWith('%PDF-') || !s.slice(-1024).includes('%%EOF')) bad(f, 'PDF is cut or damaged');
    for (const m of s.matchAll(/\/URI\s*\((https?:[^)\\]+)\)/g)) link(m[1], 'index.html', f);
  }
}

// 4. Other sites. 404, 410, 5xx and dead domains stop the release; a site that refuses robots (401, 403, 429, 999) is a warning.
async function probe(url) {
  let last = '';
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 1500 * i));
    try {
      const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-check)', accept: 'text/html,*/*' } });
      await r.body?.cancel();
      if (r.ok) {
        const a = new URL(url), z = new URL(r.url);
        if (a.pathname.length > 1 && z.pathname.length <= 1 && a.hostname.replace(/^www\./, '') === z.hostname.replace(/^www\./, '')) return 'sent to the home page';
        return '';
      }
      if ([401, 403, 429, 999].includes(r.status)) return `?${r.status}`;
      last = `HTTP ${r.status}`;
      if ([404, 410].includes(r.status) && i) break;
    } catch (e) { last = e.name === 'TimeoutError' ? 'no answer in 12 s' : `no connection (${e.cause?.code ?? e.message})`; }
  }
  return last;
}
if (!process.argv.includes('--offline')) {
  const queue = [...external.keys()];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let u; (u = queue.pop());) {
      const res = await probe(u);
      if (!res) continue;
      const from = [...external.get(u)];
      const inBook = from.every((x) => /\.(epub|pdf)$/.test(x));
      const msg = `${res.replace('?', 'closed to robots, HTTP ')} ${u}`, where = from.slice(0, 3).join(', ');
      // Sources printed inside a finished book belong to other people and age; they are reported, the pages themselves must be clean.
      (res.startsWith('?') || inBook ? warnings : errors).push(`${where}: ${inBook ? 'source in the book: ' : 'broken link: '}${msg}`);
    }
  }));
}

warnings.sort().forEach((w) => console.log(`warning  ${w}`));
errors.sort().forEach((e) => console.log(`ERROR    ${e}`));
console.log(`\nPages ${pages().length}, books ${Object.keys(cfg.books).length}, downloads ${books.size}, files ${assets.length}, outside links ${external.size}. Errors ${errors.length}, warnings ${warnings.length}.`);
console.log(errors.length ? 'STOP: the site is not published.' : 'OK: ready to publish.');
process.exit(errors.length ? 1 : 0);
