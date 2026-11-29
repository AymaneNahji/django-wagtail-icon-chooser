import re

from django import forms
from django.utils.html import format_html
from django.utils.safestring import mark_safe
from django.utils.translation import gettext_lazy as _
from wagtail import blocks

from .conf import get_icon_chooser_media


def _to_lucide_name(value: str) -> str:
    """Match ``icon_chooser.js`` kebab-case used by Lucide UMD."""
    if not value:
        return ""
    if "-" in value:
        return value.lower()
    name = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", value)
    name = re.sub(r"([A-Z])([A-Z][a-z])", r"\1-\2", name)
    return name.replace("_", "-").lower()


class IconChooserWidget(forms.TextInput):
    """Read-only text input with a Lucide icon modal (admin only)."""

    def __init__(self, attrs=None):
        default_attrs = {
            "data-icon-chooser": "true",
            "placeholder": _("Select an icon"),
            "readonly": "readonly",
            "autocomplete": "off",
        }
        if attrs:
            default_attrs.update(attrs)
        super().__init__(attrs=default_attrs)

    def render(self, name, value, attrs=None, renderer=None):
        input_html = super().render(name, value, attrs, renderer)
        prefix_inner = ""
        if value:
            lucide_name = _to_lucide_name(str(value))
            if lucide_name:
                prefix_inner = format_html('<i data-lucide="{}"></i>', lucide_name)
        return format_html(
            '<span class="icon-chooser-field-wrap">'
            '<span class="icon-chooser-prefix" data-icon-chooser-prefix aria-hidden="true">{}</span>'
            "{}"
            "</span>",
            mark_safe(prefix_inner),
            mark_safe(input_html),
        )

    @property
    def media(self):
        css_paths, js_paths = get_icon_chooser_media()
        return forms.Media(css={"all": css_paths}, js=js_paths)


class IconChooserBlock(blocks.CharBlock):
    """Wagtail block that stores a PascalCase Lucide icon name (e.g. ``Users``)."""

    def __init__(
        self,
        required=True,
        help_text=None,
        max_length=None,
        min_length=None,
        validators=None,
        search_index=True,
        **kwargs,
    ):
        if validators is None:
            validators = []
        super().__init__(
            required, help_text, max_length, min_length, validators, search_index, **kwargs
        )
        self.field.widget = IconChooserWidget()