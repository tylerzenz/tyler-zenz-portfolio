"""Prove common packaging mistakes stop a release. Only the scratch copy is changed."""

import runpy
import shutil
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
check = runpy.run_path(str(ROOT / "scripts/check-site.py"))["check"]


class ReleaseChecks(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.folder = shutil.copytree(ROOT / "dist", Path(scratch.name) / "site")

    def test_broken_link_and_fragment(self):
        home = self.folder / "index.html"
        original = home.read_text()
        for href in ("/missing/", "/projects/#missing-anchor"):
            home.write_text(original + f'<a href="{href}">Missing</a>')
            with self.assertRaisesRegex(SystemExit, "Broken internal link|Missing destination"):
                check(self.folder)

    def test_private_files_and_photos(self):
        for name in ("report.pdf", "references/index.html", ".env", "photos/level-1-launch.jpg"):
            path = self.folder / name
            path.parent.mkdir(exist_ok=True)
            path.write_bytes(b"not approved for publication")
            with self.assertRaisesRegex(SystemExit, "Unexpected|Unreviewed"):
                check(self.folder)
            path.unlink()

    def test_wrong_metadata(self):
        home = self.folder / "index.html"
        original = home.read_text()
        for field in ("og:url", "og:image", "robots"):
            home.write_text(original.replace(f'"{field}"', '"missing"'))
            with self.assertRaisesRegex(SystemExit, "sharing|robots"):
                check(self.folder)

    def test_partial_noindex(self):
        (self.folder / "_headers").write_text("/projects/*\n  X-Robots-Tag: noindex\n")
        with self.assertRaisesRegex(SystemExit, "noindex"):
            check(self.folder)


if __name__ == "__main__":
    unittest.main()
