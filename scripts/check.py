#!/usr/bin/env python3
"""Valida el contenido del portfolio. Uso: python3 scripts/check.py

Revisa que los JSON sean válidos, que los textos tengan es/en, que las
imágenes existan y que cada artículo con `slug` tenga sus .md.
Sale con código 1 si hay errores (los avisos no fallan)."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ("es", "en")
errors, warnings = [], []


def load(rel):
    try:
        return json.loads((ROOT / rel).read_text(encoding="utf-8"))
    except FileNotFoundError:
        errors.append(f"{rel}: no existe")
    except json.JSONDecodeError as e:
        errors.append(f"{rel}: JSON inválido (línea {e.lineno}, columna {e.colno}): {e.msg}")
    return None


def bilingual(value, where, required=True):
    """Texto plano, o {es, en} con ambos idiomas."""
    if isinstance(value, str):
        return
    if isinstance(value, dict):
        for lang in LANGS:
            if not value.get(lang):
                warnings.append(f"{where}: falta la versión '{lang}'")
        return
    if required:
        errors.append(f"{where}: debe ser texto o {{\"es\": …, \"en\": …}}")


def local_file(path, where):
    if not isinstance(path, str) or not path:
        return
    if re.match(r"^(https?:|mailto:)", path):
        return
    if not path.startswith("/"):
        errors.append(f"{where}: la ruta '{path}' debe empezar por /")
        return
    if not (ROOT / path.lstrip("/").split("?")[0]).exists():
        errors.append(f"{where}: no existe el archivo {path}")


def check_site(site):
    for key in ("name", "tagline", "intro", "links", "nav", "pages", "ui"):
        if key not in site:
            errors.append(f"content/site.json: falta '{key}'")
    if errors:
        return
    local_file(site.get("avatar"), "site.avatar")
    bilingual(site["tagline"], "site.tagline")
    if isinstance(site["intro"], dict):
        for lang in LANGS:
            if not isinstance(site["intro"].get(lang), list):
                errors.append(f"site.intro.{lang}: debe ser una lista de párrafos")
    for i, link in enumerate(site["links"]):
        where = f"site.links[{i}]"
        if not link.get("url"):
            errors.append(f"{where}: falta url")
        if not (ROOT / "assets/icon" / f"{link.get('icon', '')}.svg").exists():
            errors.append(f"{where}: no existe assets/icon/{link.get('icon')}.svg")
    for key in site["nav"]:
        if key not in site["pages"]:
            errors.append(f"site.nav: '{key}' no está en pages")
    for key, entry in site["pages"].items():
        bilingual(entry.get("label"), f"site.pages.{key}.label")
        for lang in LANGS:
            path = entry.get("path", {}).get(lang)
            if not path or not (ROOT / path.lstrip("/") / ("index.html" if path.endswith("/") else "")).exists():
                errors.append(f"site.pages.{key}.path.{lang}: no existe {path}")


def check_projects(projects):
    if not isinstance(projects, list):
        errors.append("content/projects.json: debe ser una lista [ … ]")
        return
    for i, p in enumerate(projects):
        where = f"projects[{i}]"
        bilingual(p.get("title"), f"{where}.title")
        bilingual(p.get("desc"), f"{where}.desc")
        local_file(p.get("image"), f"{where}.image")
        if not p.get("url"):
            warnings.append(f"{where}: sin url, la tarjeta no será clicable")
        for t in p.get("tags", []):
            bilingual(t, f"{where}.tags")


def check_posts(posts):
    if not isinstance(posts, list):
        errors.append("content/posts.json: debe ser una lista [ … ]")
        return
    slugs = set()
    for i, p in enumerate(posts):
        where = f"posts[{i}]"
        bilingual(p.get("title"), f"{where}.title")
        if p.get("summary"):
            bilingual(p["summary"], f"{where}.summary")
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(p.get("date", ""))):
            errors.append(f"{where}: 'date' debe ser AAAA-MM-DD")
        local_file(p.get("image"), f"{where}.image")
        slug = p.get("slug")
        if slug:
            if not re.match(r"^[\w-]+$", slug):
                errors.append(f"{where}: slug '{slug}' solo admite letras, números, - y _")
            if slug in slugs:
                errors.append(f"{where}: slug '{slug}' repetido")
            slugs.add(slug)
            found = [l for l in LANGS if (ROOT / f"content/posts/{slug}.{l}.md").exists()]
            if not found:
                errors.append(f"{where}: faltan content/posts/{slug}.es.md y .en.md")
            elif len(found) < 2:
                warnings.append(f"{where}: solo existe {slug}.{found[0]}.md (se mostrará en ambos idiomas)")
        elif not p.get("url"):
            errors.append(f"{where}: necesita 'slug' (artículo propio) o 'url' (enlace)")
    for md in (ROOT / "content/posts").glob("*.md"):
        slug = md.name.rsplit(".", 2)[0]
        if slug not in slugs:
            warnings.append(f"{md.relative_to(ROOT)}: no está registrado en posts.json")


site = load("content/site.json")
projects = load("content/projects.json")
posts = load("content/posts.json")
if site:
    check_site(site)
if projects is not None:
    check_projects(projects)
if posts is not None:
    check_posts(posts)

for w in warnings:
    print(f"aviso  {w}")
for e in errors:
    print(f"ERROR  {e}")
print(f"\n{len(errors)} errores, {len(warnings)} avisos")
sys.exit(1 if errors else 0)
