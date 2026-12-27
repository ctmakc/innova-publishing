# Publishing a book

1. Add the page folder, the files in `assets/`, the catalog card, the sitemap entry and the README entry.
2. Add the book to `services.json`: the folder name, a short id and the service page that fits its topic. Describe only what that service page says.
   Optional `refs`: reference pages on the same topic, named in `references`.
   Optional passage from the book: add it to `excerpts.json` word for word (chapter, title, EPUB file, paragraphs). Pick text without prices, rates and dates; `npm run check` compares it with the EPUB.
3. Run `python3 tools/covers.py <folder>`. It makes `cover.webp` (page), `cover-480.webp` (catalog card) and `og.jpg` 1200×630 (link previews) from the cover. Keep the title within 60 characters and the description within 160.
4. Run `npm run sync` (Node 22+). It adds the breadcrumbs with their markup, the visit counter, the service block, the catalog service line and the privacy link. It is safe to run again.
5. Run `npm run check`. It must end with `OK: ready to publish.`
6. Merge into `main`. GitHub runs the same check and publishes only if it passes; `innova-publishing.apps.mmix.biz` does the same.

`npm run check` stops the release on a missing file, a broken link or anchor, a damaged EPUB, PDF or DOCX, a page without the counter, a book without its service link, and a page missing from the sitemap. Links to other sites stop it on 404, 410, 5xx or a dead domain. Sites that refuse robots, and sources printed inside a finished book, are only reported.

After a push, wait for the "Check and publish" run before checking the live page. If it is red, the previous version of the site stays online.

## Counter

Google Analytics 4, property 571351399, `G-YHR6JRZPEN`, loaded by `assets/site.js` on `ctmakc.github.io` only.
Events: `book_download` (book, format), `read_online` (book), `service_click` (book, service, placement).
Block `googletagmanager.com` and `google-analytics.com` in automated browser tests.
