import json

from django.utils.html import format_html
from django.utils.safestring import mark_safe
from wagtail import hooks

from .i18n import build_messages_for_active_locale, build_messages_for_all_locales


@hooks.register("insert_editor_js")
def insert_icon_chooser_i18n():
    config = {
        "messages": build_messages_for_active_locale(),
        "messagesI18n": build_messages_for_all_locales(),
    }

    return format_html(
        '<script>window.wagtailIconChooserConfig = {};</script>',
        mark_safe(json.dumps(config, ensure_ascii=False)),
    )