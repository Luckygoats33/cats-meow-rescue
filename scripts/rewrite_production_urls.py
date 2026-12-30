#!/usr/bin/env python3
"""Rewrite GitHub Pages URLs to the production Cloudflare Pages URLs.

This is a one-time source rewrite. The Cloudflare Pages build copies the
already-updated public files into dist/.
"""

from __future__ import annotations

import json
import posixpath
import re
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
OLD_ORIGIN = "https://luckygoats33.github.io/cats-meow-rescue"
NEW_ORIGIN = "https://catsmeowcatrescue.com"

SKIP_DIRS = {".git", "dist", "scripts", ".github"}
PUBLIC_SUFFIXES = {".html", ".js", ".json", ".xml", ".txt", ".css"}
INTERNAL_FILES = {
    "presentation.html",
    "presentation-pro.html",
    "report.html",
    "shop-dormant.html",
    "js/shop-dormant.js",
    "SPONSORS_CHECKLIST.md",
    "game/README.md",
}

HREF_RE = re.compile(
    r"""(?P<attr>\b(?:href|action)\s*=\s*)(?P<quote>['"])(?P<url>[^'"]+)(?P=quote)""",
    re.IGNORECASE,
)
ABS_HTML_RE = re.compile(
    re.escape(NEW_ORIGIN) + r"""(?P<path>/[^"' \t\r\n<>]*)?\.html"""
)


def is_internal(rel: str) -> bool:
    return rel in INTERNAL_FILES or rel.startswith("img/memes/") or rel.startswith("game/shots/")


def pretty_site_path(path: str) -> str:
    if path in ("", "/"):
        return "/"
    if path.endswith("/index.html"):
        folder = path[: -len("index.html")]
        return folder if folder.endswith("/") else folder + "/"
    if path.endswith(".html"):
        return path[: -len(".html")]
    return path


def pretty_absolute(url: str) -> str:
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https"):
        return url
    origin = f"{parts.scheme}://{parts.netloc}"
    if origin != NEW_ORIGIN:
        return url
    pretty = pretty_site_path(parts.path or "/")
    return urlunsplit((parts.scheme, parts.netloc, pretty, parts.query, parts.fragment))


def resolve_local_html(page_rel: str, raw_url: str) -> str | None:
    if raw_url.startswith(("http://", "https://", "mailto:", "tel:", "javascript:", "#")):
        return None
    split = urlsplit(raw_url)
    path = split.path
    if not path.endswith(".html"):
        return None
    if path.startswith("/"):
        resolved = posixpath.normpath(path)
    else:
        base = posixpath.dirname("/" + page_rel)
        resolved = posixpath.normpath(posixpath.join(base, path))
    if not resolved.startswith("/"):
        resolved = "/" + resolved
    pretty = pretty_site_path(resolved)
    return urlunsplit(("", "", pretty, split.query, split.fragment))


def rewrite_html(page_rel: str, text: str) -> str:
    text = text.replace(OLD_ORIGIN, NEW_ORIGIN)
    text = ABS_HTML_RE.sub(lambda m: NEW_ORIGIN + pretty_site_path((m.group("path") or "") + ".html"), text)

    def replace_href(match: re.Match[str]) -> str:
        rewritten = resolve_local_html(page_rel, match.group("url"))
        if rewritten is None:
            return match.group(0)
        return f"{match.group('attr')}{match.group('quote')}{rewritten}{match.group('quote')}"

    return HREF_RE.sub(replace_href, text)


def rewrite_search_index(text: str) -> str:
    data = json.loads(text)
    for item in data:
        url = item.get("url", "")
        if url == "index.html":
            item["url"] = "/"
        elif url == "game/index.html":
            item["url"] = "/game/"
        elif url.endswith(".html"):
            item["url"] = "/" + url[: -len(".html")]
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"


def rewrite_sitemap(text: str) -> str:
    text = text.replace(OLD_ORIGIN, NEW_ORIGIN)
    return ABS_HTML_RE.sub(lambda m: NEW_ORIGIN + pretty_site_path((m.group("path") or "") + ".html"), text)


def iter_public_files() -> list[Path]:
    files: list[Path] = []
    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix()
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        if is_internal(rel):
            continue
        if path.suffix.lower() in PUBLIC_SUFFIXES or path.name in {"robots.txt", "sitemap.xml"}:
            files.append(path)
    return files


def main() -> None:
    changed = 0
    for path in iter_public_files():
        rel = path.relative_to(ROOT).as_posix()
        original = path.read_text(encoding="utf-8")
        if rel == "search-index.json":
            updated = rewrite_search_index(original)
        elif rel == "sitemap.xml":
            updated = rewrite_sitemap(original)
        elif path.suffix.lower() == ".html":
            updated = rewrite_html(rel, original)
        else:
            updated = original.replace(OLD_ORIGIN, NEW_ORIGIN)
            updated = ABS_HTML_RE.sub(
                lambda m: NEW_ORIGIN + pretty_site_path((m.group("path") or "") + ".html"),
                updated,
            )
        if updated != original:
            path.write_text(updated, encoding="utf-8")
            changed += 1
            print(f"updated {rel}")
    print(f"{changed} files updated")


if __name__ == "__main__":
    main()
