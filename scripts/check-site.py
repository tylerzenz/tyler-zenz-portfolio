"""Check the exact static folder sent to Cloudflare Pages, offline and without credentials."""

import re
import sys
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

SITE = "https://tylerzenz.pages.dev"
ROOT = Path(__file__).resolve().parents[1]
# An original photo renamed to the approved filename must still fail the build.
PHOTOS = {
    "photos/cansat-workbench.jpg": "d11a6184cfd57bc031c74056d3943095a1f8ce0e84d1b1438e9d16a6d342508a",
    "photos/level-1-launch.jpg": "f9a4eac75a5a7ba1f73282fb80f35798810e55f96db40410bfa983c76c9ad1b6",
}
ALLOWED = re.compile(
    r"_headers|404\.html|index\.html|(?:about|experience)/index\.html|"
    r"projects/(?:[a-z0-9-]+/)*index\.html|_astro/[\w.-]+\.(?:css|js)|"
    r"(?:art|figures|photos|sharing)/[\w./-]+\.(?:jpg|png|svg|webp|avif)"
)
PRIVATE = re.compile(
    rb"/Users/|/private/(?:tmp|var)/|/(?:references|review|prototypes)/|"
    rb"@(?:gmail\.com|umn\.edu)\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|"
    rb"tz-orbit-preview\.pages\.dev", re.I
)


def require(ok, problem):
    if not ok:
        raise SystemExit(f"Release check failed: {problem}")


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids, self.meta, self.links = set(), {}, []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "meta":
            self.meta[a.get("name") or a.get("property")] = a.get("content", "")
        for attr in ("href", "src", "poster"):
            if a.get(attr):
                self.links.append(a[attr])
        for candidate in a.get("srcset", "").split(","):
            if candidate.strip():
                self.links.append(candidate.split()[0])


def check(folder):
    require(folder.is_dir() and not folder.is_symlink(), "Expected a static output directory")
    files, pages, styles, media = set(), {}, {}, set()
    for path in sorted(folder.rglob("*")):
        name = path.relative_to(folder).as_posix()
        require(not path.is_symlink(), f"Symlink in {name}")
        if path.is_dir():
            continue
        require(ALLOWED.fullmatch(name) and "/." not in name, f"Unexpected file {name}")
        require(0 < path.stat().st_size <= 25 * 1024**2, f"Invalid file size for {name}")
        data = path.read_bytes()
        require(not PRIVATE.search(data), f"Private reference or old hostname in {name}")
        files.add(name)
        if name.endswith(".html"):
            pages[name] = Page(data.decode())
        elif name.endswith(".css"):
            styles[name] = data.decode()
        elif name.startswith(("art/", "figures/", "photos/", "sharing/")):
            source = ROOT / "public" / name
            require(source.is_file() and data == source.read_bytes(), f"Unexpected asset {name}")
            if name.startswith("photos/"):
                require(PHOTOS.get(name) == sha256(data).hexdigest(), f"Unreviewed photo {name}")
            media.add(name)

    for required in ("index.html", "404.html", "_headers", "projects/index.html",
                     "about/index.html", "experience/index.html"):
        require(required in files, f"Missing {required}")
    require((folder / "_headers").read_text().strip().splitlines() == ["/*", "  X-Robots-Tag: noindex"],
            "Expected noindex on every path in _headers")

    referenced = set()
    for name, page in pages.items():
        route = "/" + name.removesuffix("index.html")
        meta = page.meta
        require(meta.get("robots") == "noindex,nofollow", f"Missing robots directive on {route}")
        if name != "404.html":
            require(meta.get("og:url") == SITE + route, f"Wrong sharing URL on {route}")
            for field in ("og:title", "og:description", "og:image:alt", "og:image:width", "og:image:height"):
                require(meta.get(field), f"Missing {field} on {route}")
            image = meta.get("og:image", "")
            require(image.startswith(SITE + "/") and image.removeprefix(SITE + "/") in media,
                    f"Wrong or missing sharing image on {route}")
            page.links.append(image)
        for link in page.links:
            url = urlsplit(urljoin(SITE + route, link))
            if url.netloc != urlsplit(SITE).netloc:
                continue
            target = unquote(url.path).lstrip("/")
            if target.endswith("/") or not target:
                target += "index.html"
            require(target in files, f"Broken internal link from {route} to /{target}")
            if url.fragment and target in pages:
                require(unquote(url.fragment) in pages[target].ids,
                        f"Missing destination on /{target} linked from {route}")
            referenced.add(target)
    for name, css in styles.items():
        for link in re.findall(r"""url\(["']?(/[^)"']+)""", css):
            target = urlsplit(link).path.lstrip("/")
            require(target in files, f"Broken asset link in {name}")
            referenced.add(target)
    require(media <= referenced, f"Unreferenced media {sorted(media - referenced)}")
    print(f"Verified {len(pages)} pages, {len(media)} media files and {len(files)} release files.")
    print("Internal links, fragment targets, sharing metadata and noindex passed.")


if __name__ == "__main__":
    check(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist")
