import unittest
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

spec = spec_from_file_location("migration", Path(__file__).parents[1] / "fix-paragraphs.py")
migration = module_from_spec(spec)
spec.loader.exec_module(migration)


class WordPressConversionTest(unittest.TestCase):
    def test_preserves_links_images_and_bracketed_prose(self):
        source = ('From <a href="/blog/twilight/">Twilight</a> [in the dark].\n\n'
                  '<img src="/bird.jpg" alt="Black bird" />')
        self.assertEqual(
            migration.wp_content_to_markdown(source),
            'From [Twilight](/blog/twilight/) [in the dark].\n\n![Black bird](/bird.jpg)',
        )

    def test_removes_only_known_shortcode_wrappers(self):
        source = ('[ad][youtube]https://example.com/video[/youtube]\n\n'
                  '[caption width="10"]A forest[/caption]\n\n'
                  '<a href="/example/">ad</a> [natural and co-emergent]')
        self.assertEqual(
            migration.wp_content_to_markdown(source),
            'https://example.com/video\n\nA forest\n\n[ad](/example/) [natural and co-emergent]',
        )
