from django.apps import AppConfig


class WagtailIconChooserConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "wagtail_icon_chooser"
    verbose_name = "Wagtail Icon Chooser"

    def ready(self) -> None:
        # Register Wagtail hooks (``insert_editor_js`` for library CDN config).
        from . import wagtail_hooks  # noqa: F401
