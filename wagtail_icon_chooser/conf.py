"""Settings helpers for vendored and optional CDN assets."""

from django.conf import settings

# Default paths are relative to this app's static/ directory (no external URLs).
DEFAULT_LUCIDE_JS = "wagtail_icon_chooser/vendor/lucide.min.js"
DEFAULT_CLUSTERIZE_JS = "wagtail_icon_chooser/vendor/clusterize.min.js"
DEFAULT_CLUSTERIZE_CSS = "wagtail_icon_chooser/vendor/clusterize.min.css"
DEFAULT_ICON_CHOOSER_JS = "wagtail_icon_chooser/js/icon_chooser.js"
DEFAULT_ICON_CHOOSER_FIELD_CSS = "wagtail_icon_chooser/css/icon_chooser_field.css"


def get_lucide_js() -> str:
    return getattr(settings, "WAGTAIL_ICON_CHOOSER_LUCIDE_JS", DEFAULT_LUCIDE_JS)


def get_clusterize_js() -> str:
    return getattr(settings, "WAGTAIL_ICON_CHOOSER_CLUSTERIZE_JS", DEFAULT_CLUSTERIZE_JS)


def get_clusterize_css() -> str:
    return getattr(settings, "WAGTAIL_ICON_CHOOSER_CLUSTERIZE_CSS", DEFAULT_CLUSTERIZE_CSS)


def get_icon_chooser_js() -> str:
    return getattr(settings, "WAGTAIL_ICON_CHOOSER_JS", DEFAULT_ICON_CHOOSER_JS)


def get_icon_chooser_field_css() -> str:
    return getattr(
        settings,
        "WAGTAIL_ICON_CHOOSER_FIELD_CSS",
        DEFAULT_ICON_CHOOSER_FIELD_CSS,
    )


def get_icon_chooser_media() -> tuple[tuple[str, ...], tuple[str, ...]]:
    """Return (css_paths, js_paths) for ``Widget.Media``."""
    css = (get_clusterize_css(), get_icon_chooser_field_css())
    js = (get_lucide_js(), get_clusterize_js(), get_icon_chooser_js())
    return css, js