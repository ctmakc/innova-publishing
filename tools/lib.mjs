import fs from 'node:fs';
import path from 'node:path';
export const ROOT = path.resolve(import.meta.dirname, '..');
export const BASE = 'https://ctmakc.github.io/innova-publishing/';
export const GA_ID = 'G-YHR6JRZPEN';
export const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
export const exists = (p) => fs.existsSync(path.join(ROOT, p));
export const services = () => JSON.parse(read('services.json'));
export const excerpts = () => JSON.parse(read('excerpts.json'));
/** Every page folder; '' is the catalog. */
export const pages = () => ['', ...fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.') && exists(`${d.name}/index.html`) && d.name !== '_site').map((d) => d.name).sort()];
export const NOT_BOOKS = ['', 'author', 'privacy'];
export const fileOf = (page) => (page ? `${page}/index.html` : 'index.html');
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function serviceUrl(cfg, slug) {
  const book = cfg.books[slug];
  return book.utm === false ? book.url : `${book.url}?${cfg.utm}&utm_content=${book.id}`;
}
