#!/usr/bin/env python3
"""Pictures made from each book cover (assets/<book>/cover.png or .jpg):
cover.webp 800 px wide for the page, cover-480.webp for the catalog, og.jpg 1200x630 for link previews.
Also writes assets/og-catalog.jpg. Needs Pillow and Playwright: python3 tools/covers.py [book ...]"""
import base64, html, io, pathlib, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
uri = lambda b, mime: f"data:{mime};base64,{base64.b64encode(b).decode()}"
font = lambda n: uri((ROOT / "assets/fonts" / n).read_bytes(), "font/woff2")
FONTS = {p.name for p in (ROOT / "assets/fonts").iterdir()}
face = next(f for f in sorted(FONTS) if "arlow" in f and "600" in f or "semibold" in f.lower())
CSS = """@font-face{font-family:B;src:url(%s)}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#F2F8F7;color:#1B1F1E;font-family:B,"Arial Narrow",sans-serif;display:flex;align-items:center;gap:64px;padding:0 72px;overflow:hidden}
img{height:534px;width:auto;box-shadow:0 18px 44px rgba(15,30,27,.3);flex:none}h1{font-weight:600;font-size:66px;line-height:1.05;letter-spacing:-.01em;text-wrap:balance}h1.long{font-size:54px}
p{font-size:32px;line-height:1.3;color:#56605D;margin-top:26px}.fan{display:flex;flex:none;width:600px}.fan img{height:400px;margin-right:-178px}""" % font(face)
def webp(im, w, path):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(path, "WEBP", quality=82, method=6)
def shot(page, body, path):
    page.set_content(f"<!doctype html><meta charset=utf-8><style>{CSS}</style>{body}")
    page.evaluate("document.fonts.ready")
    Image.open(io.BytesIO(page.screenshot())).convert("RGB").save(path, "JPEG", quality=88, optimize=True, progressive=True)
def small(d):
    return f'<img src="{uri((d / "cover.webp").read_bytes(), "image/webp")}">'
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1200, "height": 630})
    want = sys.argv[1:]
    for f in sorted(ROOT.glob("*/index.html")):
        t = f.read_text()
        m = re.search(r"assets/([\w-]+)/cover\.(?:png|jpg|webp)", t)
        if not m or want and f.parent.name not in want and m[1] not in want:
            continue
        d = ROOT / "assets" / m[1]
        im = Image.open(next(d.glob("cover.[pj][np]g"))).convert("RGB")
        webp(im, 800, d / "cover.webp"); webp(im, 480, d / "cover-480.webp")
        h1 = html.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", t, re.S)[1])).strip()
        shot(page, f'{small(d)}<div><h1 class="{"long" if len(h1) > 50 else ""}">{html.escape(h1)}</h1><p>Maksym Stepanenko<br>Free ebook · Innova Publishing</p></div>', d / "og.jpg")
        print(d.name, im.size, *[(d / n).stat().st_size for n in ("cover.webp", "cover-480.webp", "og.jpg")])
    fan = "".join(small(ROOT / "assets" / x) for x in ("guide-08-immigration-en", "guide-04-canada-biz-en", "guide-12-uae-en", "guide-13-portugal-en"))
    shot(page, f'<div style="flex:1"><h1>Free business guides</h1><p>EPUB and PDF<br>Innova Publishing</p></div><div class="fan">{fan}</div>', ROOT / "assets/og-catalog.jpg")
