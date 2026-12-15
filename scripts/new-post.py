#!/usr/bin/env python3
"""Crea un artículo nuevo: dos .md (es/en) y su entrada en content/posts.json.

Uso:
  python3 scripts/new-post.py mi-articulo "Título en español" "Title in English"
  python3 scripts/new-post.py mi-articulo "Título"        # el mismo título en ambos
Opcional: --date AAAA-MM-DD (por defecto, hoy)."""
import argparse
import datetime
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ap = argparse.ArgumentParser()
ap.add_argument("slug")
ap.add_argument("title_es")
ap.add_argument("title_en", nargs="?")
ap.add_argument("--date", default=datetime.date.today().isoformat())
a = ap.parse_args()

if not re.match(r"^[\w-]+$", a.slug):
    sys.exit("El slug solo admite letras, números, - y _")
if not re.match(r"^\d{4}-\d{2}-\d{2}$", a.date):
    sys.exit("--date debe ser AAAA-MM-DD")

posts_file = ROOT / "content/posts.json"
posts = json.loads(posts_file.read_text(encoding="utf-8"))
if any(p.get("slug") == a.slug for p in posts):
    sys.exit(f"Ya existe un artículo con slug '{a.slug}'")

title_en = a.title_en or a.title_es
posts.append({
    "slug": a.slug,
    "title": {"es": a.title_es, "en": title_en},
    "date": a.date,
})
posts_file.write_text(json.dumps(posts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

for lang, title in (("es", a.title_es), ("en", title_en)):
    md = ROOT / f"content/posts/{a.slug}.{lang}.md"
    md.write_text(f"Escribe aquí tu artículo en Markdown.\n" if lang == "es" else "Write your post here in Markdown.\n", encoding="utf-8")
    print("creado", md.relative_to(ROOT))
print("actualizado content/posts.json (puedes añadir \"summary\", \"image\"… a mano)")
