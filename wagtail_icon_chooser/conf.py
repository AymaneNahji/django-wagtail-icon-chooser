"""CDN / static URL helpers for icon chooser assets."""

from __future__ import annotations

from django.conf import settings

from .libraries import IconLibrary, get_libraries_for_widget

DEFAULT_CLUSTERIZE_JS = "wagtail_icon_chooser/vendor/clusterize.min.js"
DEFAULT_CLUSTERIZE_CSS = "wagtail_icon_chooser/vendor/clusterize.min.css"
DEFAULT_ICON_CHOOSER_JS = "wagtail_icon_chooser/js/icon_chooser.js"
DEFAULT_ICON_CHOOSER_FIELD_CSS = "wagtail_icon_chooser/css/icon_chooser_field.css"

# Icon sets: defaults are CDN URLs (Lucide-style). Override per library in settings.
DEFAULT_LUCIDE_JS = "https://cdn.jsdelivr.net/npm/lucide@0.542.0/dist/umd/lucide.min.js"
DEFAULT_BOOTSTRAP_CSS = (
    "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css"
)
DEFAULT_REMIX_CSS = "https://cdn.jsdelivr.net/npm/remixicon@4.6.0/fonts/remixicon.css"
DEFAULT_TABLER_CSS = "https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css"
DEFAULT_PHOSPHOR_CSS = "https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.2/src/bold/style.css"
DEFAULT_FONTAWESOME_CSS = (
    "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css"
)
DEFAULT_FONTAWESOME_METADATA = (
    "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/metadata/icons.json"
)

_LIBRARY_CSS_DEFAULTS: dict[str, str] = {
    "bootstrap": DEFAULT_BOOTSTRAP_CSS,
    "remix": DEFAULT_REMIX_CSS,
    "tabler": DEFAULT_TABLER_CSS,
    "phosphor": DEFAULT_PHOSPHOR_CSS,
    "fontawesome": DEFAULT_FONTAWESOME_CSS,
}


def _setting(name: str, default: str) -> str:
    return getattr(settings, name, default)


def get_lucide_js() -> str:
    return _setting("WAGTAIL_ICON_CHOOSER_LUCIDE_JS", DEFAULT_LUCIDE_JS)


def get_library_css(library_id: str) -> str | None:
    default = _LIBRARY_CSS_DEFAULTS.get(library_id)
    if not default:
        return None
    setting_name = f"WAGTAIL_ICON_CHOOSER_{library_id.upper()}_CSS"
    return _setting(setting_name, default)


def get_fontawesome_metadata_url() -> str:
    return _setting("WAGTAIL_ICON_CHOOSER_FONTAWESOME_METADATA", DEFAULT_FONTAWESOME_METADATA)


def get_clusterize_js() -> str:
    return _setting("WAGTAIL_ICON_CHOOSER_CLUSTERIZE_JS", DEFAULT_CLUSTERIZE_JS)


def get_clusterize_css() -> str:
    return _setting("WAGTAIL_ICON_CHOOSER_CLUSTERIZE_CSS", DEFAULT_CLUSTERIZE_CSS)


def get_icon_chooser_js() -> str:
    return _setting("WAGTAIL_ICON_CHOOSER_JS", DEFAULT_ICON_CHOOSER_JS)


def get_icon_chooser_field_css() -> str:
    return _setting("WAGTAIL_ICON_CHOOSER_FIELD_CSS", DEFAULT_ICON_CHOOSER_FIELD_CSS)


def resolve_library_assets(library: IconLibrary) -> tuple[tuple[str, ...], tuple[str, ...], str | None]:
    """Return ``(css_urls, js_urls, icon_source_url)`` for a library."""
    css: list[str] = []
    js: list[str] = []
    icon_source_url: str | None = None

    if library.id == "lucide":
        js.append(get_lucide_js())
    else:
        css_url = get_library_css(library.id)
        if css_url:
            css.append(css_url)
        if library.icon_source == "css" and css_url:
            icon_source_url = css_url
        elif library.icon_source == "fontawesome_metadata":
            icon_source_url = get_fontawesome_metadata_url()

    return tuple(css), tuple(js), icon_source_url


def get_icon_chooser_media(
    library_ids: list[str] | tuple[str, ...] | None = None,
) -> tuple[tuple[str, ...], tuple[str, ...]]:
    """Return (css_paths, js_paths) for ``Widget.Media``."""
    css: list[str] = [get_clusterize_css(), get_icon_chooser_field_css()]
    js: list[str] = []

    for library in get_libraries_for_widget(library_ids):
        lib_css, lib_js, _icon_url = resolve_library_assets(library)
        css.extend(lib_css)
        js.extend(lib_js)

    js.extend([get_clusterize_js(), get_icon_chooser_js()])
    return tuple(dict.fromkeys(css)), tuple(dict.fromkeys(js))


def build_libraries_client_config(
    library_ids: list[str] | tuple[str, ...] | None = None,
) -> list[dict]:
    items: list[dict] = []
    for library in get_libraries_for_widget(library_ids):
        css_urls, js_urls, icon_source_url = resolve_library_assets(library)
        items.append(library.to_config(css_urls=css_urls, js_urls=js_urls, icon_source_url=icon_source_url))
    return items