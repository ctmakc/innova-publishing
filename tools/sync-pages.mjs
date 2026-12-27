// Puts the shared parts into every page: counter, styles, breadcrumbs, service and reference blocks (from services.json), privacy link.
// Safe to run again: each part sits between markers and is replaced, never doubled.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, BASE, pages, NOT_BOOKS, fileOf, read, esc, unesc, services, excerpts, serviceUrl } from './lib.mjs';

const cfg = services();
const quotes = excerpts();
const part = (name, html) => `<!-- ${name} -->${html}<!-- /${name} -->`;
const strip = (html, name) => html.replace(new RegExp(`\\n {8}<!-- service-line -->[\\s\\S]*?<!-- /service-line -->|<!-- ${name} -->[\\s\\S]*?<!-- /${name} -->\\n?`, 'g'), '');
const before = (html, needle, add, file) => {
  const i = html.indexOf(needle);
  if (i < 0) throw new Error(`${file}: no "${needle}" to attach to`);
  return html.slice(0, i) + add + '\n' + html.slice(i);
};
const link = (slug, placement) => {
  const s = cfg.books[slug];
  return `href="${esc(serviceUrl(cfg, slug))}" data-service="${esc(s.url.replace(/^https:\/\/(www\.)?|\/$/g, ''))}" data-placement="${placement}"`;
};
function block(slug, kind) {
  const s = cfg.books[slug];
  const body = `<p class="svc-text">${esc(s.text)}</p><a class="svc-link" ${link(slug, 'book-page')}>${esc(s.link)} <span aria-hidden="true">→</span></a><p class="svc-by">${esc(s.by)}</p>`;
  const h = `<h2 id="service-heading">${esc(s.title)}</h2>`;
  if (kind === 'details') return `<section class="details-section svc" aria-labelledby="service-heading">\n<div class="section-heading">${h}</div>\n<div>${body}</div>\n</section>`;
  if (kind === 'copy') return `<section class="copy svc" aria-labelledby="service-heading">${h}<div>${body}</div></section>`;
  return `<section class="toc-section svc" aria-labelledby="service-heading">${h}${body}</section>`;
}
/** A passage from the book, word for word: excerpts.json. check-site.mjs compares it with the EPUB. */
function excerpt(slug, kind) {
  const x = quotes[slug];
  const h = '<h2 id="excerpt-heading">From the book</h2>';
  const body = `<div class="excerpt"><p class="excerpt-src">Chapter ${x.chapter}. ${esc(x.title)}</p><blockquote>${x.text.map((p) => `<p>${esc(p)}</p>`).join('')}</blockquote></div>`;
  if (kind === 'details') return `<section class="details-section" aria-labelledby="excerpt-heading">\n<div class="section-heading">${h}</div>\n${body}\n</section>`;
  if (kind === 'copy') return `<section class="copy" aria-labelledby="excerpt-heading">${h}${body}</section>`;
  return `<section class="toc-section" aria-labelledby="excerpt-heading">${h}${body}</section>`;
}
/** The file name with a hash of its content, so a changed file is loaded again at once. */
const ver = (f) => `${f}?v=${crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8)}`;
const CSS = ver('assets/site.css'), JS = ver('assets/site.js');
const HOME = BASE.replace('innova-publishing/', '');
/** Innova Publishing › Book catalog › this page: the visible line and the same path as BreadcrumbList. */
function trail(page, html) {
  const h1 = unesc(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  return [['Innova Publishing', HOME], ['Book catalog', BASE], ...(page ? [[h1, `${BASE}${page}/`]] : [])];
}
const crumbs = (t) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${t.map(([n, u], i) => (i === t.length - 1
  ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${u}">${esc(n)}</a></li>`)).join('')}</ol></nav>`;
const crumbsLd = (t) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: t.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }).replace(/</g, '\\u003c')}</script>`;
/** Reference pages on the book's topic: "refs" of the book, names in "references". */
function refs(slug, kind) {
  const list = `<ul class="refs-list">${cfg.books[slug].refs.map((r) => {
    if (!cfg.references[r]) throw new Error(`services.json: no name for reference "${r}"`);
    return `<li><a href="${HOME}${r}/">${esc(cfg.references[r])}</a></li>`;
  }).join('')}</ul>`;
  const h = '<h2 id="refs-heading">Reference pages on this topic</h2>';
  if (kind === 'details') return `<section class="details-section" aria-labelledby="refs-heading">\n<div class="section-heading">${h}</div>\n${list}\n</section>`;
  if (kind === 'copy') return `<section class="copy" aria-labelledby="refs-heading">${h}${list}</section>`;
  return `<section class="toc-section" aria-labelledby="refs-heading">${h}${list}</section>`;
}
/** Author page: every book from the catalog, title and the first sentence of its card. */
function bookList() {
  const li = [...read('index.html').matchAll(/<article class="book-card[^>]*>([\s\S]*?)<\/article>/g)].map(([, c]) => {
    const [, href, title] = c.match(/<h3 class="book-title">\s*<a href="([^"]+)">([\s\S]*?)<\/a>/);
    const about = [...c.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).find((p) => !/^By /.test(p) && p.length > 60) ?? '';
    const line = about.match(/^[\s\S]*?[.!?](?=\s+[A-Z]|$)/)?.[0] ?? about;
    // the list already says these are guides: keep what each one is about
    const first = line.replace(/^An? (?:[a-z-]+ )?guide (to|for) (.)/, (_, w, c) => (w === 'to' ? c.toUpperCase() : `For ${c}`));
    return `<li><a href="../${href.replace(/^.*innova-publishing\//, '')}">${title.trim()}</a><p>${first}</p></li>`;
  });
  return `<section class="author-books" aria-labelledby="books-heading"><h2 id="books-heading">Books by the author</h2><ul>${li.join('')}</ul></section>`;
}
const ANCHORS = [['details', '<section class="details-section" aria-labelledby="details-heading">'], ['copy', '<section class="copy" aria-labelledby="edition">'], ['box', '<section class="author-section">']];

for (const page of pages()) {
  const file = fileOf(page), up = page ? '../' : '';
  let html = read(file);
  for (const n of ['site-head', 'crumbs', 'excerpt', 'service', 'refs', 'books', 'site-foot']) html = strip(html, n);
  html = before(html, '</head>', part('site-head', `<link rel="stylesheet" href="${up}${CSS}"><script defer src="${up}${JS}"></script>${page === 'privacy' ? '' : crumbsLd(trail(page, html))}`), file);
  html = html.replace(/<main[^>]*>\n?/, (m) => `${m.trimEnd()}\n${part('crumbs', crumbs(trail(page, html)))}\n`);
  if (!NOT_BOOKS.includes(page)) {
    if (!cfg.books[page]) throw new Error(`${file}: add "${page}" to services.json`);
    html = html.replace(/<body(?: data-book="[^"]*")?/, `<body data-book="${cfg.books[page].id}"`);
    const hit = ANCHORS.find(([, a]) => html.includes(a));
    if (!hit) throw new Error(`${file}: no place for the service block`);
    if (quotes[page]) html = before(html, hit[1], part('excerpt', excerpt(page, hit[0])), file);
    html = before(html, hit[1], part('service', block(page, hit[0])), file);
    if (cfg.books[page].refs) html = before(html, hit[1], part('refs', refs(page, hit[0])), file);
  }
  if (page === '') {
    let n = 0; // only the first cover loads at once, the rest wait until the reader scrolls to them
    html = html.replace(/(<div class="book-card-cover">[\s\S]*?<img )([^>]*)>/g, (_, a, attrs) =>
      `${a}${attrs.replace(/ (?:fetchpriority|loading|decoding)="[^"]*"/g, '')} ${n++ ? 'loading="lazy" decoding="async"' : 'fetchpriority="high"'}>`);
    html = html.replace(/<article class="book-card[^>]*>[\s\S]*?<\/article>/g, (card) => {
      const slug = Object.keys(cfg.books).find((b) => card.includes(`href="${b}/"`) || card.includes(`/innova-publishing/${b}/"`));
      if (!slug) throw new Error(`index.html: a card without a book from services.json: ${card.slice(0, 200)}`);
      card = card.replace(/<article class="([^"]*)"(?: data-book="[^"]*")?/, `<article class="$1" data-book="${cfg.books[slug].id}"`);
      const at = card.indexOf('</div>', card.indexOf('class="action-row"')) + 6;
      return card.slice(0, at) + '\n        ' + part('service-line', `<p class="book-service">Related service: <a ${link(slug, 'catalog')}>${esc(cfg.books[slug].link)} <span aria-hidden="true">→</span></a></p>`) + card.slice(at);
    });
  }
  if (page === 'author') html = before(html, '</main>', part('books', bookList() + '<a class="author-bar" href="../">Open the book catalog</a>'), file);
  if (page !== 'privacy') {
    const p = `<a class="foot-privacy" href="${up}privacy/">Privacy</a>`;
    html = html.includes('</footer>') ? before(html, '</footer>', part('site-foot', p), file)
      : before(html, '</main>', part('site-foot', p), file);
  }
  fs.writeFileSync(path.join(ROOT, file), html);
}
console.log(`Pages updated: ${pages().length}`);
