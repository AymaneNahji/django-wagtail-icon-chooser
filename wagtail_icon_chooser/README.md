# wagtail_icon_chooser

Self-contained Wagtail app: pick **Lucide** icons in the admin via a searchable modal. Values are stored as **PascalCase** names (e.g. `Handshake`, `Building2`) — the same convention [lucide-react](https://lucide.dev/icons/) uses on the frontend.

Everything lives inside this app:

| Path | Purpose |
|------|---------|
| `blocks.py` | `IconChooserBlock`, `IconChooserWidget` |
| `conf.py` | Optional settings overrides for static asset paths |
| `static/wagtail_icon_chooser/js/icon_chooser.js` | Modal UI + search (virtualized list) |
| `static/wagtail_icon_chooser/vendor/` | Bundled Lucide UMD + Clusterize.js (no CDN required) |

There are **no models or migrations**. Copy the `wagtail_icon_chooser/` folder into any Django project.

## Requirements

- Django 4.2+
- Wagtail 5+ (tested with 7.x)
- `collectstatic` in production (or dev with `django.contrib.staticfiles`)

## Installation

1. Copy the app package into your project (or add it as a submodule).

2. Add to `INSTALLED_APPS` (after `wagtail.admin` / your CMS apps):

```python
INSTALLED_APPS = [
    # ...
    "wagtail_icon_chooser",
]
```

3. Run collectstatic when deploying:

```bash
python manage.py collectstatic --noinput
```

4. Use the block on any `StructBlock` / `StreamField`:

```python
from wagtail import blocks
from wagtail_icon_chooser import IconChooserBlock

class MenuLinkBlock(blocks.StructBlock):
    icon = IconChooserBlock(required=True)
    label = blocks.CharBlock(required=True)
    url = blocks.CharBlock(required=True)
```

5. Run `makemigrations` / `migrate` on **your** app that owns the `StreamField` when you change block definitions (Wagtail updates `block_lookup` only; stored JSON stays plain strings).

## Optional settings

Override asset paths (e.g. use a CDN or a newer Lucide build):

```python
# All paths are Django static paths unless you pass full URLs.
WAGTAIL_ICON_CHOOSER_LUCIDE_JS = "wagtail_icon_chooser/vendor/lucide.min.js"
WAGTAIL_ICON_CHOOSER_CLUSTERIZE_JS = "wagtail_icon_chooser/vendor/clusterize.min.js"
WAGTAIL_ICON_CHOOSER_CLUSTERIZE_CSS = "wagtail_icon_chooser/vendor/clusterize.min.css"
WAGTAIL_ICON_CHOOSER_JS = "wagtail_icon_chooser/js/icon_chooser.js"
```

Example CDN override:

```python
WAGTAIL_ICON_CHOOSER_LUCIDE_JS = "https://unpkg.com/lucide@0.542.0/dist/umd/lucide.min.js"
```

## Admin behaviour

- Icon fields render as read-only text inputs with a **Choose icon** button.
- The modal lists all icons from the bundled Lucide build, with search.
- Selection writes PascalCase into the field; API/frontend can map directly to `lucide-react` icon names.

## Integration with AI / headless

If you use `wagtail_ai_generation`, icon fields built with `IconChooserBlock` are detected automatically in the JSON schema as `lucide_icon` (via the `data-icon-chooser` widget marker).

See also **`wagtail_blocks_exchange`** for copying stream blocks between pages in the admin.

## Upgrading vendored Lucide

Replace `static/wagtail_icon_chooser/vendor/lucide.min.js` with a new UMD build from [Lucide releases](https://github.com/lucide-icons/lucide), then bump the version note in this README. No Python changes are required unless the global `lucide` UMD API changes.

## Translations

Labels are in `locale/{en,fr,ar}/LC_MESSAGES/django.po` (`wagtail_hooks.py`, `blocks.py`, modal JS). Compile with `python manage.py compilemessages -l en -l fr -l ar`.

## Tests

```bash
python manage.py test wagtail_icon_chooser
```

(Add tests in your fork as needed; default scaffold is empty.)