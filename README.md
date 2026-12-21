# residenties

Websites of our four properties in Wervik and Komen. Static pages for GitHub Pages: no build step.

| Address | What it is |
| --- | --- |
| `/` (`index.html`) | **The hub**: the map with all four properties. Visitors choose their language here first |
| `/lago-maggiore/` | The Residentie Lago Maggiore site (explore the building, floor by floor) |

Residentie Lago di Como and Résidence Maison Blanche link to their current websites for now. S-Park has no website link yet.

## Language

The hub opens with a language screen (Nederlands, Français, English). The choice is remembered in the browser and carried into the Lago Maggiore site, which then opens straight in that language. The "Explore" button for Lago Maggiore also passes it on (`lago-maggiore/?lang=nl`). The flag button in either header changes the language again.

A link with `?lang=nl`, `?lang=fr` or `?lang=en` opens either page straight in that language.

## Statuses (for the CRM)

`status.json` holds one status per property:

```json
{
  "lago-maggiore": "Fully booked",
  "lago-di-como": "Fully booked",
  "maison-blanche": "Few left",
  "s-park": "Fully booked"
}
```

Allowed values: `"Available"` (green), `"Few left"` (amber), `"Fully booked"` (grey) and `"Garages available"` (green). The hub reads the file each time it opens and translates the value into the visitor's language. Keep the keys exactly as they are.

## The hub: what's where

| Path | What it is |
| --- | --- |
| `index.html` | The hub page |
| `status.json` | Statuses, see above |
| `assets/js/hub-data.js` | The properties: names, addresses, links, and where the markers sit on the map |
| `assets/js/hub-i18n.js` | All hub text in Dutch, French and English |
| `assets/js/hub.js` | Map, markers, cards, language screen |
| `assets/css/hub.css` | Styling (same look as the Lago Maggiore site) |
| `assets/map/` | The map (`hub-map-*.webp`, 3 sizes), the four building icons cut out of their background (`icon-*.webp`), and the share image (`og.jpg`) |
| `assets/photos/` | Photos on the cards |
| `assets/fonts/` | Cormorant Garamond and Jost (SIL Open Font License) |

Marker positions are in pixels of the original 5440 × 3060 map, taken from the coloured dots in `hub-map copy.png`. To give S-Park a website, put its address in `link` for `s-park` in `hub-data.js`, like the others.

## The Lago Maggiore site: what's where

Everything is inside `lago-maggiore/`.

| Path | What it is |
| --- | --- |
| `index.html` | The page (English text in the HTML, replaced by the chosen language) |
| `assets/css/site.css` | All styling |
| `assets/js/config.js` | Settings: languages and the language screen, sunset/daytime images, form address, contact details |
| `assets/js/data.js` | Floors, the 25 apartments (code, block, floor, size), floor zones on the aerial view, apartment outlines on the plans, PDFs |
| `assets/js/availability.js` | **CRM hook**: the one place where availability and rents per apartment come in |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, one file per language, same keys in each |
| `assets/js/app.js` | The explorer: language screen, floors, flights, outlines, interiors, scroll journey, booking form |
| `assets/img/sunset/` | Renders as WebP (E = exterior, C = cut-away, I = interior), 2 sizes each. `E2-hero-frame` is the first frame of the fly-ins, so the flights start exactly on it |
| `assets/video/sunset/` | Videos at 1080p and 720p, plus `-rev` copies that play the fly-ins backwards. The fly-ins (V3–V6) are sped up to 2.4 s at 60 fps, keeping every frame of the 6 s originals |
| `pdf/` | Apartment and floor plans |

Common changes:

- **Availability and rents per apartment**: edit `loadAvailability()` in `lago-maggiore/assets/js/availability.js`. Nothing about availability or rent appears until it returns data. Apartments marked as let then get a dashed outline on the plans.
- **Texts**: change the same key in `nl.js`, `fr.js` and `en.js`.
- **Language screen**: `languageGate` in `config.js`: `'session'` (every visit, default), `'first'` (first visit only) or `false` (never).
- **Daytime images**: put files with the same names in `lago-maggiore/assets/img/day/` and `lago-maggiore/assets/video/day/`, then add `'day'` to `times` in `config.js`. A sunset/daytime switch appears in the header.
- **Apartment outlines**: the `shape` of each apartment in `data.js`, in pixels of the 2560 × 1440 cut-away.
- **Viewing requests** go to Formspree (`formEndpoint` in `config.js`) and arrive at info@residentie-lago-maggiore.be.

Every video is H.264 (MP4) and under 25 MB. The two scroll videos (`V2-approach-*-reverse-scrub.mp4` and `V10-orbit-*-scrub.mp4`) have every frame as a keyframe at 12 frames per second, so scroll-scrubbing is smooth in every browser.

## Publishing

Commit and push. In GitHub: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The hub is then the home page and the Lago Maggiore site lives at `/lago-maggiore/`.
