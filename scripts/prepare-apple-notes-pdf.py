"""Prepare an Apple Notes PDF for the private diary importer.

Each page whose first text line is a Chinese date starts a new note. Pages
without that header are retained as a continuation of the preceding note.
"""

import argparse
import hashlib
import json
import re
import shutil
import unicodedata
from pathlib import Path

from pypdf import PdfReader

DATE = re.compile(r"^(20\d{2})\u5e74\s*(\d{1,2})\u6708\s*(\d{1,2})\u65e5")
FORMATS = {"JPEG": ("jpg", "image/jpeg"), "PNG": ("png", "image/png"), "WEBP": ("webp", "image/webp"), "GIF": ("gif", "image/gif")}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output-dir", required=True)
    args = parser.parse_args()
    source = Path(args.input)
    output = Path(args.output_dir)
    images_dir = output / "images"
    if output.exists():
        shutil.rmtree(output)
    images_dir.mkdir(parents=True)

    reader = PdfReader(source)
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    entries = []
    current = None
    for page_number, page in enumerate(reader.pages, 1):
        text = unicodedata.normalize("NFKC", page.extract_text() or "").strip()
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        match = DATE.match(lines[0]) if lines else None
        if match:
            if current:
                entries.append(current)
            recorded_at = f"{match.group(1)}-{int(match.group(2)):02d}-{int(match.group(3)):02d}"
            title = lines[1] if len(lines) > 1 else f"{recorded_at} 的手记"
            current = {"index": len(entries) + 1, "recordedAt": recorded_at, "title": title[:160], "pages": [], "parts": [], "images": []}
            lines = lines[1:]
        if not current:
            continue
        current["pages"].append(page_number)
        if lines:
            current["parts"].append("\n".join(lines))
        for image_index, image in enumerate(page.images, 1):
            fmt = (image.image.format or "PNG").upper()
            extension, mime_type = FORMATS.get(fmt, ("png", "image/png"))
            image_name = f"entry-{current['index']:03d}-page-{page_number:03d}-image-{image_index:02d}.{extension}"
            target = images_dir / image_name
            target.write_bytes(image.data)
            current["images"].append({"file": str(target.resolve()), "mimeType": mime_type, "page": page_number, "index": image_index})
    if current:
        entries.append(current)
    for entry in entries:
        entry["body"] = "\n\n".join(entry.pop("parts")).strip()
    manifest = {"sourceFile": source.name, "sourceSha256": source_hash, "pages": len(reader.pages), "entries": entries}
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "pages": len(reader.pages), "entries": len(entries), "images": sum(len(item["images"]) for item in entries), "manifest": str((output / "manifest.json").resolve())}, ensure_ascii=False))


if __name__ == "__main__":
    main()
