"""Parse and render stored icon chooser values (``library:identifier``)."""

from __future__ import annotations

import re

from django.utils.html import format_html


def parse_icon_value(value: str) -> tuple[str, str]:
    """Return ``(library_id, icon_identifier)``. Legacy values are treated as Lucide."""
    if not value:
        return "", ""
    text = str(value).strip()
    if ":" in text:
        library, icon = text.split(":", 1)
        return library.lower().strip(), icon.strip()
    return "lucide", text


def to_kebab(value: str) -> str:
    if not value:
        return ""
    if "-" in value:
        return value.lower()
    name = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", value)
    name = re.sub(r"([A-Z])([A-Z][a-z])", r"\1-\2", name)
    return name.replace("_", "-").lower()


def icon_prefix_inner_html(value: str) -> str:
    """Markup for the prefix preview beside the readonly input."""
    library, icon = parse_icon_value(value)
    if not icon:
        return ""

    if library in ("", "lucide"):
        kebab = to_kebab(icon)
        if kebab:
            return format_html('<i data-lucide="{}"></i>', kebab)
        return ""

    slug = to_kebab(icon) if library != "lucide" else icon

    if library == "bootstrap":
        return format_html('<i class="bi bi-{}"></i>', slug)
    if library == "remix":
        return format_html('<i class="ri ri-{}"></i>', slug)
    if library == "tabler":
        return format_html('<i class="ti ti-{}"></i>', slug)
    if library == "phosphor":
        return format_html('<i class="ph-bold ph-{}"></i>', slug)
    if library == "fontawesome":
        # ``fontawesome:style:slug`` or ``fontawesome:slug`` (defaults to solid in JS).
        if ":" in icon:
            style, fa_slug = icon.split(":", 1)
            style_class = {
                "solid": "fa-solid",
                "regular": "fa-regular",
                "brands": "fa-brands",
            }.get(style.lower(), "fa-solid")
            return format_html('<i class="{} fa-{}"></i>', style_class, to_kebab(fa_slug))
        return format_html('<i class="fa-solid fa-{}"></i>', slug)

    return ""