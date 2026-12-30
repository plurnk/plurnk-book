#!/usr/bin/env python3
"""Sanitize Quarto EPUB3 output for strict Amazon KDP Kindle (YJHtmlMapper) ingestion
and generate the companion 1600x2560 300-DPI RGB JPEG Kindle cover."""

from __future__ import annotations

import html
import os
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
EPUB_PATH = ROOT / "_book" / "Practicing-Plurnk.epub"
COVER_PNG = ROOT / "cover" / "cover-ebook.png"
KDP_DIR = ROOT / "_book" / "kdp"
COVER_JPG = KDP_DIR / "Practicing-Plurnk-Kindle-Cover.jpg"


def populate_figure_alt(xhtml: str) -> str:
    def fix_fig(match: re.Match[str]) -> str:
        fig = match.group(0)
        cap_m = re.search(r"<figcaption[^>]*>([\s\S]*?)</figcaption>", fig)
        if not cap_m:
            return fig
        plain = re.sub(r"<[^>]+>", " ", cap_m.group(1))
        plain = re.sub(r"\s+", " ", html.unescape(plain)).strip()
        if not plain:
            return fig
        esc = html.escape(plain, quote=True)
        return re.sub(r'\balt=""', f'alt="{esc}"', fig)

    return re.sub(r"<figure\b[\s\S]*?</figure>", fix_fig, xhtml)


def sanitize_xhtml(filename: str, text: str) -> str:
    # 1. Strip Quarto-injected inline <style> blocks (which contain base64 data:image URIs
    # and CSS percentage opacity values that trip KDP's EPUB/CSS validator).
    text = re.sub(r"<style\b[^>]*>[\s\S]*?</style>\s*", "", text)

    # 2. Strip Pandoc's empty self-linking code-line anchors (<a href="#cb1-1" ...></a>).
    text = re.sub(r'<a\b[^>]*\bhref="#cb[^"]*"[^>]*>\s*</a>', "", text)

    # 3. Strip non-standard Pandoc/Quarto data-* and focus attributes unsupported by Kindle.
    text = re.sub(
        r'\s+(?:data-code-annotation|data-code-cell|data-code-lines|data-tbl-colwidths|data-layout-align|aria-hidden|tabindex)="[^"]*"',
        "",
        text,
    )

    # 4. Replace SVG cover wrapper with plain <img> for maximum Kindle device compatibility.
    if filename.endswith("cover.xhtml"):
        img_m = re.search(r'xlink:href="([^"]+)"', text)
        if img_m:
            src = img_m.group(1)
            text = re.sub(
                r"<svg\b[\s\S]*?</svg>",
                f'<img src="{src}" alt="Practicing Plurnk Cover" style="max-width:100%;height:auto;" />',
                text,
            )

    # 5. Retitle Web landing chapter (`ch001.xhtml` / `#sec-welcome`) to "Copyright and Editions" in EPUB.
    if 'id="sec-welcome"' in text:
        text = re.sub(r"(<title>)[^<]*?(</title>)", r"\1Copyright and Editions\2", text)
        text = re.sub(r"(<h1\b[^>]*>)\s*Welcome\s*(</h1>)", r"\1Copyright and Editions\2", text)
    elif filename.endswith("nav.xhtml"):
        text = re.sub(r'(#sec-welcome"[^>]*>)\s*Welcome\s*(</a>)', r"\1Copyright and Editions\2", text)

    # 6. Populate figure <img> alt text from sibling <figcaption>.
    text = populate_figure_alt(text)
    return text


def sanitize_ncx(text: str) -> str:
    return re.sub(
        r"(<navLabel>\s*<text>)\s*Welcome\s*(</text>\s*</navLabel>\s*<content\s+src=\"[^\"]*#sec-welcome\")",
        r"\1Copyright and Editions\2",
        text,
    )


def sanitize_opf(text: str) -> str:
    # Remove properties="svg" and properties="mathml" after stripping SVG cover wrapper & MathML.
    text = re.sub(r'\s+properties="(?:svg|mathml)"', "", text)
    return text


def main() -> None:
    if not EPUB_PATH.is_file():
        raise SystemExit(f"Missing EPUB at {EPUB_PATH}")

    entries: list[tuple[zipfile.ZipInfo, bytes]] = []
    with zipfile.ZipFile(EPUB_PATH, "r") as zin:
        for info in zin.infolist():
            raw = zin.read(info.filename)
            if info.filename.endswith(".xhtml"):
                cleaned = sanitize_xhtml(info.filename, raw.decode("utf-8"))
                ET.fromstring(cleaned.encode("utf-8"))
                raw = cleaned.encode("utf-8")
            elif info.filename.endswith(".opf"):
                cleaned = sanitize_opf(raw.decode("utf-8"))
                ET.fromstring(cleaned.encode("utf-8"))
                raw = cleaned.encode("utf-8")
            elif info.filename.endswith(".ncx"):
                cleaned = sanitize_ncx(raw.decode("utf-8"))
                ET.fromstring(cleaned.encode("utf-8"))
                raw = cleaned.encode("utf-8")
            entries.append((info, raw))

    # Write OCF-compliant EPUB (mimetype uncompressed & first, zero extra fields).
    fd, tmp_name = tempfile.mkstemp(suffix=".epub", dir=str(EPUB_PATH.parent))
    os.close(fd)
    try:
        with zipfile.ZipFile(tmp_name, "w") as zout:
            entries.sort(key=lambda item: (0 if item[0].filename == "mimetype" else 1))
            for info, raw in entries:
                if info.filename == "mimetype":
                    mi = zipfile.ZipInfo("mimetype")
                    mi.compress_type = zipfile.ZIP_STORED
                    mi.extra = b""
                    zout.writestr(mi, raw)
                else:
                    zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
                    zi.compress_type = zipfile.ZIP_DEFLATED
                    zi.external_attr = info.external_attr
                    zout.writestr(zi, raw)
        os.replace(tmp_name, EPUB_PATH)
    finally:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)

    # Generate exact 1600x2560 300-DPI baseline RGB JPEG cover for KDP Kindle cover upload,
    # and stage a copy of the sanitized EPUB inside _book/kdp/ alongside print masters.
    KDP_DIR.mkdir(parents=True, exist_ok=True)
    im = Image.open(COVER_PNG).convert("RGB")
    if im.size != (1600, 2560):
        im = im.resize((1600, 2560), Image.Resampling.LANCZOS)
    im.save(COVER_JPG, "JPEG", quality=95, dpi=(300, 300), progressive=False, optimize=True)
    (KDP_DIR / "Practicing-Plurnk.epub").write_bytes(EPUB_PATH.read_bytes())


if __name__ == "__main__":
    main()
