from __future__ import annotations

from django.conf import settings
from django.utils import translation
from django.utils.translation import gettext as _


def _message_catalog() -> dict[str, str]:
    return {
        "selectPlaceholder": _("Select an icon"),
        "chooseIcon": _("Choose icon"),
        "searchPlaceholder": _("Search icons..."),
        "close": _("Close"),
        "noMatch": _("No icons match your search."),
        "allLibraries": _("All libraries"),
        "library": _("Library"),
    }


def build_messages_for_active_locale() -> dict[str, str]:
    return _message_catalog()


def build_messages_for_all_locales() -> dict[str, dict[str, str]]:
    catalogs: dict[str, dict[str, str]] = {}
    for lang_code, _label in settings.LANGUAGES:
        base = lang_code.split("-")[0]
        if base in catalogs:
            continue
        with translation.override(lang_code):
            catalogs[base] = _message_catalog()
    return catalogs