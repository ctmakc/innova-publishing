# Digital Nomad 2027 book page

## Direction before code

The page serves readers deciding whether to download a practical guide about working across borders. The existing cover is the visual anchor: a deep teal field with a bright turquoise mark. The page keeps the catalog masthead and uses the cover as the first-screen image.

Three directions were considered:

1. **Arrival card — selected.** Cool mineral stock, Barlow Semi Condensed for titles, Atkinson Hyperlegible for reading, and Space Mono for edition data. A 7/5 asymmetric cover-and-copy split leads into five ruled topic rows. A perforated index line draws across those rows. This uses the guide's travel context and keeps the real cover prominent.
2. **Night terminal.** Graphite ground, cyan marks, Sora with IBM Plex Mono, a dense itinerary board, and a running ticker. Rejected because it would make a book page feel like a software dashboard.
3. **Tax return archive.** Pale green stock, red filing marks, Newsreader with Public Sans, a document table, and a stamp press. Rejected because its ledger and tax-form cues repeat patterns already used across the workspace and say less about cross-border travel.

The selected direction passes the four tests: the cover and named guide topics make the page specific to this book; at thumbnail size the cover, title, and download action lead; the five-topic itinerary and perforated index provide a recognizable signature; token names refer to the travel document idea.

## Locked tokens

| Token | Value | Use |
|---|---|---|
| `--arrival-stock` | `#F2F8F7` | Cool page surface |
| `--deep-ink` | `#1B1F1E` | Main text |
| `--quiet-ink` | `#68716E` | Supporting text |
| `--tide-mark` | `#00D2B4` | Primary download action; sampled from the supplied cover |
| `--document-rule` | `#D3DBD9` | Topic and detail dividers |
| `--link-ink` | `#136657` | Text links |

Headings use Barlow Semi Condensed; body text uses Atkinson Hyperlegible; edition and topic numbers use Space Mono. The layout uses square corners and hairline rules. No decorative map, invented destination data, testimonials, or related-guide promotion is added.

The five Latin font files are self-hosted under their OFL licenses in `assets/fonts/`, so the first screen does not wait on a third-party font stylesheet.

## Page requirements

- H1, subtitle, description, author, files, and online reader come from the supplied book record and its source EPUB/PDF metadata.
- The supplied cover is visible above the fold at 390 px and 1440 px.
- EPUB is the primary action; PDF and the online reader remain available as secondary actions.
- A 390 px sticky EPUB button appears after the opening screen and stays within 64 px high.
- The Book JSON-LD, canonical, Open Graph image, catalog entry, and sitemap URL all describe the same public page.
- The topic index and its five rows reveal once as the reader reaches the list. `prefers-reduced-motion` disables the reveal, and the full list remains visible without JavaScript.

## Ledger comparison

The 631-entry design index has no Innova Publishing page entry. The closest Innova reference is `innova-brandkit`: this page shares only the cover's teal accent and differs in background, type, signature, and motion.

## Screenshot review

Cycle 1 at 390 px showed a long cover caption and the sticky-action footer reserve left excess blank space. The first desktop capture also caught the title reveal mid-transition. The second pass shortened the caption, tightened the safe-area spacing, and added the dashed topic index. A third pass removed automatic entrance animations above the fold so the title, cover, and action appear immediately; the topic rows keep their one-time scroll reveal. Final full-page captures are `/tmp/innova-guide10-final-390.png` and `/tmp/innova-guide10-final-1440.png`.

Final review: the title, cover, and EPUB action lead at both widths; the five topic rows and edition facts remain readable on mobile; the supplied cover occupies 21% of the mobile first screen and 22% of desktop. `hero-image-check` and `ui-polish-check` both exit 0. Contrast has no failures, JSON-LD lint reports 2 pages with 0 errors and 0 warnings, and `sloplint` reports no hits. Lighthouse 13 desktop reports performance 90, accessibility 100, and best practices 100 (FCP 0.3 s, LCP 0.5 s, TBT 0 ms). The reduced-motion state keeps all page content visible.

## Service block and visit counter, 22 December 2026

Every book page now carries one service block between the book description and the edition details, and every catalog card ends with one "Related service" line. The block uses each page's own tokens and section grid; styles are in `assets/site.css`, texts in `services.json`. The outlined button keeps the free download as the only filled action on the page. This replaces the earlier rule that no promotion is added; related guides are still not promoted.
