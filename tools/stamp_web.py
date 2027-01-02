#!/usr/bin/env python3
"""Stamp cache-busting version query (?v=<version>) onto web assets at deploy time."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"


def main():
    ver = sys.argv[1] if len(sys.argv) > 1 else "dev"
    for page in sorted(WEB.glob("*.html")):
        s = page.read_text(encoding="utf-8")
        s = re.sub(r'(href="\./styles\.css)(?:\?[^"]*)?(")', rf"\1?v={ver}\2", s)
        s = re.sub(r'(src="\./app\.js)(?:\?[^"]*)?(")', rf"\1?v={ver}\2", s)
        s = re.sub(r'(src="\./js/[^"?]+\.js)(?:\?[^"]*)?(")', rf"\1?v={ver}\2", s)
        page.write_text(s, encoding="utf-8")

    js_files = [WEB / "app.js"] + sorted((WEB / "js").glob("*.js"))
    for js in js_files:
        s = js.read_text(encoding="utf-8")
        s = re.sub(
            r'(from ["\']\./(?:js/)?[\w.-]+\.js)(?:\?[^"\']*)?(["\'])',
            lambda m: f"{m.group(1)}?v={ver}{m.group(2)}", s)
        for name in ("game.json", "roster.json", "teams.json"):
            s = re.sub(rf"(\./data/{re.escape(name)})(?:\?[\w.-]*)?", rf"\1?v={ver}", s)
        js.write_text(s, encoding="utf-8")
    print(f"stamped web assets with v={ver}")


if __name__ == "__main__":
    main()
