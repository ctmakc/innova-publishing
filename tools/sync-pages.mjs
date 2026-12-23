// Puts the shared parts into every page: counter, styles, service block (from services.json), privacy link.
// Safe to run again: each part sits between markers and is replaced, never doubled.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, pages, NOT_BOOKS, fileOf, read, esc, services, serviceUrl } from './lib.mjs';

const cfg = services();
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
const ANCHORS = [['details', '<section class="details-section" aria-labelledby="details-heading">'], ['copy', '<section class="copy" aria-labelledby="edition">'], ['box', '<section class="author-section">']];

for (const page of pages()) {
  const file = fileOf(page), up = page ? '../' : '';
  let html = read(file);
  for (const n of ['site-head', 'service', 'site-foot']) html = strip(html, n);
  html = before(html, '</head>', part('site-head', `<link rel="stylesheet" href="${up}assets/site.css"><script defer src="${up}assets/site.js"></script>`), file);
  if (!NOT_BOOKS.includes(page)) {
    if (!cfg.books[page]) throw new Error(`${file}: add "${page}" to services.json`);
    html = html.replace(/<body(?: data-book="[^"]*")?/, `<body data-book="${cfg.books[page].id}"`);
    const hit = ANCHORS.find(([, a]) => html.includes(a));
    if (!hit) throw new Error(`${file}: no place for the service block`);
    html = before(html, hit[1], part('service', block(page, hit[0])), file);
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
  if (page !== 'privacy') {
    const p = `<a class="foot-privacy" href="${up}privacy/">Privacy</a>`;
    html = html.includes('</footer>') ? before(html, '</footer>', part('site-foot', p), file)
      : before(html, '</main>', part('site-foot', p), file);
  }
  fs.writeFileSync(path.join(ROOT, file), html);
}
console.log(`Pages updated: ${pages().length}`);
