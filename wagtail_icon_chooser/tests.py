from django.test import SimpleTestCase

from wagtail_icon_chooser.blocks import IconChooserBlock, IconChooserWidget
from wagtail_icon_chooser.conf import (
    DEFAULT_BOOTSTRAP_CSS,
    DEFAULT_LUCIDE_JS,
    build_libraries_client_config,
    get_icon_chooser_media,
)
from wagtail_icon_chooser.icon_value import icon_prefix_inner_html, parse_icon_value


class IconChooserMediaTests(SimpleTestCase):
    def test_local_chooser_assets_only(self):
        css_paths, js_paths = get_icon_chooser_media()
        local_css = [p for p in css_paths if not p.startswith("http")]
        local_js = [p for p in js_paths if not p.startswith("http")]
        self.assertIn("wagtail_icon_chooser/js/icon_chooser.js", local_js)
        self.assertTrue(all(p.startswith("wagtail_icon_chooser/") for p in local_css))

    def test_icon_sets_use_cdn_by_default(self):
        css_paths, js_paths = get_icon_chooser_media(["lucide", "bootstrap"])
        self.assertIn(DEFAULT_LUCIDE_JS, js_paths)
        self.assertIn(DEFAULT_BOOTSTRAP_CSS, css_paths)

    def test_client_config_exposes_remote_icon_sources(self):
        libs = {item["id"]: item for item in build_libraries_client_config(["bootstrap", "lucide"])}
        self.assertEqual(libs["lucide"]["iconSource"], "lucide")
        self.assertEqual(libs["bootstrap"]["iconSource"], "css")
        self.assertEqual(libs["bootstrap"]["iconSourceUrl"], DEFAULT_BOOTSTRAP_CSS)

    def test_widget_marker_for_ai_schema(self):
        widget = IconChooserWidget()
        self.assertEqual(widget.attrs.get("data-icon-chooser"), "true")

    def test_block_uses_icon_chooser_widget(self):
        block = IconChooserBlock()
        self.assertEqual(block.field.widget.attrs.get("data-icon-chooser"), "true")

    def test_block_can_limit_libraries(self):
        block = IconChooserBlock(libraries=["lucide", "bootstrap"])
        self.assertEqual(
            block.field.widget.attrs.get("data-icon-libraries"), '["lucide", "bootstrap"]'
        )

    def test_parse_icon_value_legacy_lucide(self):
        self.assertEqual(parse_icon_value("Users"), ("lucide", "Users"))

    def test_parse_namespaced_value(self):
        self.assertEqual(parse_icon_value("bootstrap:house"), ("bootstrap", "house"))

    def test_prefix_html_bootstrap(self):
        html = icon_prefix_inner_html("bootstrap:house")
        self.assertIn('class="bi bi-house"', html)