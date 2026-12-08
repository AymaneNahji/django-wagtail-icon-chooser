# django-wagtail-icon-chooser

**Multi-library icons in Wagtail admin** — searchable modal picker for fields and StreamFields (Lucide, Bootstrap Icons, Remix Icon, Tabler, Phosphor, Font Awesome). Icon **names and glyphs are loaded from each library’s CDN URL at runtime** (Lucide-style), not shipped inside the wheel.

Portable Django package · MIT · by [Aymane Nahji](mailto:aymanenahjidev@gmail.com)

[![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-blue.svg)](https://www.python.org/downloads/)
[![Django 5+](https://img.shields.io/badge/django-5%2B-092e20.svg)](https://www.djangoproject.com/)
[![Wagtail 6+](https://img.shields.io/badge/wagtail-6%2B-007d7e.svg)](https://wagtail.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Why this package

Menu links, feature cards, and CTAs often need a consistent icon set. Values are stored as **`library:identifier`** (e.g. `lucide:Handshake`, `bootstrap:house`, `fontawesome:github`). Legacy bare **PascalCase** Lucide names (e.g. `Handshake`) still work and normalize to `lucide:Handshake` in the admin.

- **No models or migrations** in the chooser app itself — only your StreamField migrations when you add the block.
- **Virtualized search** over the full icon set in a Wagtail-native modal.
- **Small package footprint** — only the chooser UI + Clusterize are local static files; icon sets use jsDelivr (or your overrides).

---

## Quick start

```bash
pip install django-wagtail-icon-chooser
```

```python
INSTALLED_APPS = [
    # ...
    "wagtail",
    "wagtail_icon_chooser",
]
```

```python
from wagtail import blocks
from wagtail_icon_chooser import IconChooserBlock

class MenuLinkBlock(blocks.StructBlock):
    icon = IconChooserBlock(required=True)
    label = blocks.CharBlock(required=True)
    url = blocks.CharBlock(required=True)
```

Run `collectstatic` when you deploy so admin JavaScript and CSS are served.

---

## Features

| Feature | Detail |
|---------|--------|
| `IconChooserBlock` | Drop into any `StructBlock` or `StreamField` |
| `IconChooserWidget` | Use on custom admin fields if needed |
| Libraries | Lucide, Bootstrap Icons, Remix, Tabler, Phosphor, Font Awesome (CDN by default) |
| Search | Filter by library + name across all enabled sets |
| Overrides | Point settings at a CDN or newer Lucide build |
| AI-ready | Works with **[django-wagtail-ai-generation](https://github.com/AymaneNahji/django-wagtail-ai-generation)** as `lucide_icon` in generated JSON |

Integration guide (settings, static layout, headless notes): **[wagtail_icon_chooser/README.md](wagtail_icon_chooser/README.md)**.

---

## Optional settings

Limit or reorder libraries (default: all supported sets):

```python
WAGTAIL_ICON_CHOOSER_LIBRARIES = [
    "lucide",
    "bootstrap",
    "remix",
    "tabler",
    "phosphor",
    "fontawesome",
]
```

Per-block restriction:

```python
icon = IconChooserBlock(libraries=["lucide", "bootstrap"])
```

Pin CDN URLs (defaults are on jsDelivr):

```python
WAGTAIL_ICON_CHOOSER_LUCIDE_JS = "https://cdn.jsdelivr.net/npm/lucide@0.542.0/dist/umd/lucide.min.js"
WAGTAIL_ICON_CHOOSER_BOOTSTRAP_CSS = "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css"
WAGTAIL_ICON_CHOOSER_REMIX_CSS = "https://cdn.jsdelivr.net/npm/remixicon@4.6.0/fonts/remixicon.css"
WAGTAIL_ICON_CHOOSER_TABLER_CSS = "https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css"
WAGTAIL_ICON_CHOOSER_PHOSPHOR_CSS = "https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.2/src/bold/style.css"
WAGTAIL_ICON_CHOOSER_FONTAWESOME_CSS = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css"
WAGTAIL_ICON_CHOOSER_FONTAWESOME_METADATA = (
    "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/metadata/icons.json"
)
```

Admin needs network access to those hosts (or point the settings at self-hosted copies).

Defaults and full list: see the package README.

---

## Requirements

| Dependency | Version |
|------------|---------|
| Python | 3.11+ |
| Django | 5.0+ |
| Wagtail | 6.0+ |

---

## Develop & test

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
PYTHONPATH=. DJANGO_SETTINGS_MODULE=tests_project.settings python -m django test wagtail_icon_chooser
```

---

## Wagtail toolkit

| Package | Role |
|---------|------|
| [django-wagtail-ai-generation](https://github.com/AymaneNahji/django-wagtail-ai-generation) | AI assistant; understands `IconChooserBlock` in schema |
| [django-wagtail-blocks-exchange](https://github.com/AymaneNahji/django-wagtail-blocks-exchange) | Copy blocks; icon values travel as plain strings |

---

## License

MIT — see [LICENSE](LICENSE).