#!/usr/bin/env python3
"""Build a clean Cloudflare Pages deploy folder.

Copies the public static site into dist/ and leaves internal files in the
repository. GitHub Pages currently hides those files with Jekyll exclude in
_config.yml; Cloudflare Pages does not run Jekyll, so this build is the
equivalent filter.

    python3 scripts/build_cloudflare_pages.py

Output folder: dist/
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"

EXCLUDE_FILES = {
    ".gitignore",
    "_config.yml",
    "SPONSORS_CHECKLIST.md",
    "cats-meow-website-report.pdf",
    "presentation.html",
    "presentation-pro.html",
    "report.html",
    "shop-dormant.html",
    "js/shop-dormant.js",
    "game/README.md",
    "fonts/README.txt",
}
EXCLUDE_DIRS = {
    ".git",
    ".github",
    "dist",
    "scripts",
    "img/memes",
    "game/shots",
}
EXCLUDE_NAMES = {
    ".DS_Store",
    "Thumbs.db",
}


def is_excluded(rel: str, is_dir: bool) -> bool:
    parts = Path(rel).parts
    if any(part.startswith(".") and part not in {".well-known"} for part in parts):
        # Keep Cloudflare files such as _redirects, but skip hidden VCS/tool dirs.
        if parts[0] in {".git", ".github", ".wrangler"}:
            return True
        if parts[0].startswith(".") and parts[0] not in {".well-known"}:
            return True
    if rel in EXCLUDE_FILES:
        return True
    if Path(rel).name in EXCLUDE_NAMES:
        return True
    for directory in EXCLUDE_DIRS:
        if rel == directory or rel.startswith(directory + "/"):
            return True
    if is_dir and rel in EXCLUDE_DIRS:
        return True
    return False


def copy_public_tree() -> list[str]:
    copied: list[str] = []
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    for path in sorted(ROOT.rglob("*")):
        rel = path.relative_to(ROOT).as_posix()
        if is_excluded(rel, path.is_dir()):
            continue
        dest = DIST / rel
        if path.is_dir():
            dest.mkdir(parents=True, exist_ok=True)
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, dest)
        copied.append(rel)
    return copied


def assert_clean(copied: list[str]) -> None:
    required = [
        "index.html",
        "404.html",
        "robots.txt",
        "sitemap.xml",
        "_redirects",
        "_headers",
        "js/home.js",
        "js/form.js",
        "js/zoomies.js",
        "zoomies.html",
        "components.js",
        "admin/index.html",
        "admin/admin.js",
        "admin/admin.css",
    ]
    missing = [name for name in required if name not in copied]
    if missing:
        raise SystemExit(f"Build is missing required files: {', '.join(missing)}")

    leaked = [
        name
        for name in copied
        if name in EXCLUDE_FILES
        or name.startswith("scripts/")
        or name.startswith(".github/")
        or name.startswith("img/memes/")
        or name in {"_config.yml", "shop-dormant.html", "js/shop-dormant.js"}
    ]
    if leaked:
        raise SystemExit(f"Internal files leaked into dist/: {', '.join(leaked)}")

    leftovers = []
    form_leaks = []
    for path in DIST.rglob("*"):
        if not path.is_file():
            continue
        if path.suffix.lower() not in {".html", ".js", ".json", ".xml", ".txt", ".css"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        rel = path.relative_to(DIST).as_posix()
        if "luckygoats33.github.io" in text or "/cats-meow-rescue/" in text:
            leftovers.append(rel)
        lowered = text.lower()
        if "formsubmit" in lowered or "form_test_mode" in lowered or "gettis" in lowered:
            form_leaks.append(rel)
    if leftovers:
        raise SystemExit(
            "Deployed output still references the GitHub Pages URL: "
            + ", ".join(leftovers)
        )
    if form_leaks:
        raise SystemExit(
            "Deployed output still references FormSubmit, FORM_TEST_MODE, or Gettis Bros: "
            + ", ".join(form_leaks)
        )


def main() -> None:
    copied = copy_public_tree()
    redirects = ROOT / "_redirects"
    if not redirects.exists():
        raise SystemExit("Missing _redirects")
    headers = ROOT / "_headers"
    if not headers.exists():
        raise SystemExit("Missing _headers")
    assert_clean(copied)
    print(f"Built {len(copied)} files into {DIST}")
    print("Cloudflare Pages build command: python3 scripts/build_cloudflare_pages.py")
    print("Cloudflare Pages output folder: dist")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # pragma: no cover - CLI surface
        print(exc, file=sys.stderr)
        raise
