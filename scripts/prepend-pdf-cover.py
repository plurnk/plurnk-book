#!/usr/bin/env python3
"""Prepend a 7x10 front-cover PDF onto the KDP interior PDF to create the reader-download PDF,
preserving the full PDF outline/bookmarks and internal cross-reference links."""

from __future__ import annotations

import sys
from pathlib import Path
from pypdf import PdfReader, PdfWriter


def main() -> None:
    if len(sys.argv) != 4:
        raise SystemExit(
            "usage: prepend-pdf-cover.py <cover.pdf> <interior.pdf> <reader-out.pdf>"
        )
    cover_path = Path(sys.argv[1])
    interior_path = Path(sys.argv[2])
    out_path = Path(sys.argv[3])

    cover_reader = PdfReader(str(cover_path))
    interior_reader = PdfReader(str(interior_path))
    if len(cover_reader.pages) != 1:
        raise SystemExit(f"Expected 1-page cover PDF, got {len(cover_reader.pages)}")

    writer = PdfWriter()
    writer.append(cover_reader, import_outline=False)
    writer.append(interior_reader, import_outline=True)

    if interior_reader.metadata:
        meta = {
            k: v
            for k, v in interior_reader.metadata.items()
            if isinstance(k, str) and k.startswith("/") and isinstance(v, str)
        }
        if meta:
            writer.add_metadata(meta)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("wb") as fh:
        writer.write(fh)


if __name__ == "__main__":
    main()
