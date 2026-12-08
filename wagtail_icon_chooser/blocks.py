import json

from django import forms
from django.utils.html import format_html
from django.utils.safestring import mark_safe
from django.utils.translation import gettext_lazy as _
from wagtail import blocks

from .conf import build_libraries_client_config, get_icon_chooser_media
from .icon_value import icon_prefix_inner_html, parse_icon_value
from .libraries import BUILTIN_LIBRARIES, get_enabled_library_ids


class IconChooserWidget(forms.TextInput):
    """Read-only text input with a multi-library icon modal (admin only)."""

    def __init__(self, attrs=None, *, libraries=None):
        self.library_ids = libraries
        default_attrs = {
            "data-icon-chooser": "true",
            "placeholder": _("Select an icon"),
            "readonly": "readonly",
            "autocomplete": "off",
        }
        if libraries is not None:
            default_attrs["data-icon-libraries"] = json.dumps(list(libraries))
        # Fallback if global ``wagtailIconChooserConfig`` loads after this script (script order).
        default_attrs["data-icon-chooser-libraries-json"] = json.dumps(
            build_libraries_client_config(libraries)
        )
        if attrs:
            default_attrs.update(attrs)
        super().__init__(attrs=default_attrs)

    def render(self, name, value, attrs=None, renderer=None):
        input_html = super().render(name, value, attrs, renderer)
        prefix_inner = icon_prefix_inner_html(value) if value else ""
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
        css_paths, js_paths = get_icon_chooser_media(self.library_ids)
        return forms.Media(css={"all": css_paths}, js=js_paths)


class IconChooserBlock(blocks.CharBlock):
    """Wagtail block storing ``library:IconName`` (legacy bare PascalCase = Lucide)."""

    def __init__(
        self,
        required=True,
        help_text=None,
        max_length=None,
        min_length=None,
        validators=None,
        search_index=True,
        libraries=None,
        **kwargs,
    ):
        if validators is None:
            validators = []
        self.library_ids = libraries
        if help_text is None:
            enabled = get_enabled_library_ids(libraries)
            labels = [BUILTIN_LIBRARIES[lib_id].label for lib_id in enabled]
            help_text = _(
                "Searchable icon from: %(libraries)s. Saved as library:name "
                "(e.g. lucide:Users, bootstrap:house)."
            ) % {"libraries": ", ".join(labels)}
        super().__init__(
            required, help_text, max_length, min_length, validators, search_index, **kwargs
        )
        self.field.widget = IconChooserWidget(libraries=libraries)

    @staticmethod
    def split_value(value: str) -> tuple[str, str]:
        return parse_icon_value(value)