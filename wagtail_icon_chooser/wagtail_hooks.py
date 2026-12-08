import json

from django.utils.html import format_html
from django.utils.safestring import mark_safe
from wagtail import hooks

from .conf import build_libraries_client_config
from .i18n import build_messages_for_active_locale, build_messages_for_all_locales
from .libraries import get_enabled_library_ids


@hooks.register("insert_editor_js")
def insert_icon_chooser_i18n():
    ids = get_enabled_library_ids()
    config = {
        "messages": build_messages_for_active_locale(),
        "messagesI18n": build_messages_for_all_locales(),
        "libraries": build_libraries_client_config(),
        "defaultLibrary": ids[0] if ids else "lucide",
    }

    return format_html(
        '<script>window.wagtailIconChooserConfig = {};</script>',
        mark_safe(json.dumps(config, ensure_ascii=False)),
    )