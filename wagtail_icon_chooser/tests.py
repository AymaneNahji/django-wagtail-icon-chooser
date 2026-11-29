from django.test import SimpleTestCase

from wagtail_icon_chooser.blocks import IconChooserBlock, IconChooserWidget
from wagtail_icon_chooser.conf import get_icon_chooser_media


class IconChooserMediaTests(SimpleTestCase):
    def test_vendored_static_paths(self):
        css_paths, js_paths = get_icon_chooser_media()
        self.assertTrue(all(not p.startswith("http") for p in css_paths))
        self.assertTrue(all(not p.startswith("http") for p in js_paths))
        self.assertIn("wagtail_icon_chooser/js/icon_chooser.js", js_paths)

    def test_widget_marker_for_ai_schema(self):
        widget = IconChooserWidget()
        self.assertEqual(widget.attrs.get("data-icon-chooser"), "true")

    def test_block_uses_icon_chooser_widget(self):
        block = IconChooserBlock()
        self.assertEqual(block.field.widget.attrs.get("data-icon-chooser"), "true")