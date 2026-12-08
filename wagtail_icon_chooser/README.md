# wagtail_icon_chooser

Wagtail admin modal to pick icons from several **free icon libraries**. Values are stored as **`library:identifier`** (legacy bare PascalCase = Lucide).

## How assets load (Lucide-style)

| Library | Preview CSS / JS | Icon list source |
|---------|------------------|------------------|
| Lucide | `WAGTAIL_ICON_CHOOSER_LUCIDE_JS` (UMD) | `window.lucide.icons` at runtime |
| Bootstrap, Remix, Tabler, Phosphor | `WAGTAIL_ICON_CHOOSER_*_CSS` | Same CSS URL fetched in the browser; class names parsed once and cached |
| Font Awesome | `WAGTAIL_ICON_CHOOSER_FONTAWESOME_CSS` | `WAGTAIL_ICON_CHOOSER_FONTAWESOME_METADATA` JSON from CDN |

Nothing is vendored except **`icon_chooser.js`**, field CSS, and **Clusterize** under `static/wagtail_icon_chooser/vendor/`.

## Optional settings

See the root [README.md](../README.md) for `WAGTAIL_ICON_CHOOSER_LIBRARIES`, per-block `libraries=[...]`, and CDN overrides.

## Admin behaviour

- Read-only field + **Choose icon** opens a searchable, virtualized modal.
- Library filter + global search across enabled sets.
- Prefix preview renders the selected icon using the loaded library styles.

## AI / headless

`IconChooserWidget` sets `data-icon-chooser="true"` so **django-wagtail-ai-generation** can type fields as `lucide_icon`. Stored values may include a library prefix for non-Lucide icons.