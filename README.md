# django-wagtail-icon-chooser

Portable Django library: Lucide icon picker for Wagtail admin (searchable modal, bundled vendor assets).

**Author:** Aymane Nahji

## Install

```bash
pip install django-wagtail-icon-chooser
# or from a checkout:
pip install /path/to/django-wagtail-icon-chooser
```

```python
INSTALLED_APPS = [
    # ...
    "wagtail",
    "wagtail_icon_chooser",
]
```

Use `IconChooserBlock` in StreamField definitions. Values are stored as PascalCase names (e.g. `Handshake`) — same as [lucide-react](https://lucide.dev/icons/).

Full integration notes: [wagtail_icon_chooser/README.md](wagtail_icon_chooser/README.md) (settings, CDN overrides, static layout).

## Develop & test

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
PYTHONPATH=. DJANGO_SETTINGS_MODULE=tests_project.settings python -m django test wagtail_icon_chooser
```

## Related

- **django-wagtail-ai-generation** — treats `IconChooserBlock` as `lucide_icon` in the AI JSON schema.
- **django-wagtail-blocks-exchange** — copies icon string values with blocks.

## License

MIT — see [LICENSE](LICENSE).