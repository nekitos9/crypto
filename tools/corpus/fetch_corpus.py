#!/usr/bin/env python3
"""
Fetch the curated corpus declared in corpus_manifest.json.

Russian:
  Wikisource -> WS Export -> plain TXT
English:
  Project Gutenberg -> UTF-8 plain TXT

No third-party Python packages are required.

Usage:
    python fetch_corpus.py
    python fetch_corpus.py --lang ru
    python fetch_corpus.py --lang en
    python fetch_corpus.py --force
"""

from __future__ import annotations

import argparse
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "corpus_manifest.json"
OUT = ROOT / "corpus"

UA = "CipherGameCorpusBuilder/1.0 (+personal educational project)"

def fetch(url: str, retries: int = 3) -> str:
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            # Both sources currently export UTF-8; utf-8-sig also drops BOM.
            return data.decode("utf-8-sig", errors="replace")
        except Exception as e:
            last = e
            if attempt + 1 < retries:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"Failed to fetch {url}: {last}")

def strip_gutenberg(text: str) -> str:
    # Gutenberg boilerplate is bounded by standard START/END markers.
    start = re.search(r"\*\*\*\s*START OF THE PROJECT GUTENBERG EBOOK.*?\*\*\*", text, flags=re.I | re.S)
    if start:
        text = text[start.end():]
    end = re.search(r"\*\*\*\s*END OF THE PROJECT GUTENBERG EBOOK.*?\*\*\*", text, flags=re.I | re.S)
    if end:
        text = text[:end.start()]
    return text

def normalize(text: str, lang: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = text.replace("\u00a0", " ")
    text = text.replace("\ufeff", "")
    if lang == "ru":
        # Sources disagree wildly on optional ё. A substitution puzzle is
        # cleaner if е/ё are not inconsistently treated as separate letters.
        text = text.replace("Ё", "Е").replace("ё", "е")
    elif lang == "de":
        # Keep umlauts and ß as real cipher symbols. Normalize only glyph variants.
        text = text.replace("ẞ", "ß").replace("ſ", "s")
    # Remove trailing spaces but keep paragraph structure.
    text = "\n".join(line.rstrip() for line in text.splitlines())
    text = re.sub(r"\n{4,}", "\n\n\n", text)
    return text.strip() + "\n"

def gutenberg_url(book_id: int) -> str:
    # This URL is the normal "Plain Text UTF-8" endpoint shown by Gutenberg.
    return f"https://www.gutenberg.org/ebooks/{book_id}.txt.utf-8"

def wikisource_export_url(title: str, lang: str) -> str:
    # WS Export follows Wikisource TOCs/subpages and emits a single plain-text file.
    q = urllib.parse.urlencode({
        "lang": lang,
        "format": "txt",
        "page": title,
        "fonts": "",
    })
    return "https://ws-export.wmcloud.org/?" + q

def text_quality(text: str, lang: str) -> tuple[bool, str]:
    if len(text) < 2500:
        return False, f"too short ({len(text)} chars)"
    letters = re.findall(r"[A-Za-zА-Яа-яЁё]", text)
    if not letters:
        return False, "no alphabetic text"
    if lang == "ru":
        wanted = re.findall(r"[А-Яа-яЁё]", text)
    elif lang == "de":
        wanted = re.findall(r"[A-Za-zÄÖÜäöüßẞ]", text)
    else:
        wanted = re.findall(r"[A-Za-z]", text)
    ratio = len(wanted) / len(letters)
    if ratio < 0.80:
        return False, f"unexpected language mix ({ratio:.1%})"
    return True, f"{len(text):,} chars"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["ru", "en", "de", "all"], default="all")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    selected = [
        x for x in manifest["texts"]
        if args.lang == "all" or x["lang"] == args.lang
    ]

    index = []
    failures = []

    for n, item in enumerate(selected, 1):
        out_dir = OUT / item["lang"]
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / f"{item['id']}.txt"

        print(f"[{n}/{len(selected)}] {item['author']} — {item['title']}")

        if out_file.exists() and not args.force:
            text = out_file.read_text(encoding="utf-8")
            print("  exists:", f"{len(text):,} chars")
        else:
            try:
                if item["source"] == "Project Gutenberg":
                    url = gutenberg_url(item["gutenberg_id"])
                    text = strip_gutenberg(fetch(url))
                elif item["source"] == "Wikisource":
                    url = wikisource_export_url(item["wiki_title"], item.get("wiki_lang", item["lang"]))
                    text = fetch(url)
                else:
                    raise ValueError(f"Unknown source: {item['source']}")

                text = normalize(text, item["lang"])
                ok, info = text_quality(text, item["lang"])
                if not ok:
                    raise RuntimeError(info)
                out_file.write_text(text, encoding="utf-8")
                print("  saved:", info)
                time.sleep(0.35)
            except Exception as e:
                failures.append((item["id"], str(e)))
                print("  ERROR:", e)
                continue

        index.append({
            "id": item["id"],
            "lang": item["lang"],
            "author": item["author"],
            "title": item["title"],
            "year": item["year"],
            "path": str(out_file.relative_to(ROOT)).replace("\\", "/"),
            "source": item["source"],
            "source_url": item["source_url"],
        })

    OUT.mkdir(exist_ok=True)
    (OUT / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    print()
    print(f"Ready: {len(index)} texts")
    if failures:
        print(f"Failed: {len(failures)}")
        for ident, err in failures:
            print(f"  {ident}: {err}")
        raise SystemExit(1)

if __name__ == "__main__":
    main()
