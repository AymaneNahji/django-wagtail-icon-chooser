"""Icon sets loaded from CDN URLs at runtime (no vendored icon manifests)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from django.conf import settings

IconSource = Literal["lucide", "css", "fontawesome_metadata"]


@dataclass(frozen=True, slots=True)
class IconLibrary:
    id: str
    label: str
    icon_source: IconSource
    """How the admin discovers icon names after assets load."""

    def to_config(self, *, css_urls: tuple[str, ...], js_urls: tuple[str, ...], icon_source_url: str | None) -> dict:
        return {
            "id": self.id,
            "label": self.label,
            "css": list(css_urls),
            "js": list(js_urls),
            "iconSource": self.icon_source,
            "iconSourceUrl": icon_source_url,
        }


BUILTIN_LIBRARIES: dict[str, IconLibrary] = {
    "lucide": IconLibrary(id="lucide", label="Lucide", icon_source="lucide"),
    "bootstrap": IconLibrary(id="bootstrap", label="Bootstrap Icons", icon_source="css"),
    "remix": IconLibrary(id="remix", label="Remix Icon", icon_source="css"),
    "tabler": IconLibrary(id="tabler", label="Tabler Icons", icon_source="css"),
    "phosphor": IconLibrary(id="phosphor", label="Phosphor", icon_source="css"),
    "fontawesome": IconLibrary(id="fontawesome", label="Font Awesome", icon_source="fontawesome_metadata"),
}

DEFAULT_LIBRARY_IDS: tuple[str, ...] = tuple(BUILTIN_LIBRARIES.keys())


def get_enabled_library_ids(explicit: list[str] | tuple[str, ...] | None = None) -> tuple[str, ...]:
    if explicit is not None:
        return tuple(lib for lib in explicit if lib in BUILTIN_LIBRARIES)
    configured = getattr(settings, "WAGTAIL_ICON_CHOOSER_LIBRARIES", None)
    if configured is None:
        return DEFAULT_LIBRARY_IDS
    return tuple(lib for lib in configured if lib in BUILTIN_LIBRARIES)


def get_libraries_for_widget(
    explicit: list[str] | tuple[str, ...] | None = None,
) -> tuple[IconLibrary, ...]:
    return tuple(BUILTIN_LIBRARIES[lib_id] for lib_id in get_enabled_library_ids(explicit))