# residenties

Websites of our four properties in Wervik and Komen. Static pages for GitHub Pages: no build step.

| Address | What it is |
| --- | --- |
| `/` (`index.html`) | **The hub**: the map with all four properties. Visitors choose their language here first |
| `/lago-maggiore/` | The Residentie Lago Maggiore site (explore the building, floor by floor) |
| `/s-park/` | The S-Park page (garage map, scroll journey, request form). English only |

Residentie Lago di Como and Résidence Maison Blanche link to their current websites for now.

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

**S-Park is the exception**: the hub counts the free garages in `s-park/garages.json` and shows "3 garages free" (or "Fully booked" when none are free). Its line in `status.json` is only used if that file can't be read.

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

Marker positions are in pixels of the original 5440 × 3060 map, taken from the coloured dots in `hub-map copy.png`.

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

## The S-Park page: what's where

Everything is inside `s-park/`.

| Path | What it is |
| --- | --- |
| `index.html` | The page: garage map, Explore journey, inside a garage, practical information, address and directions, request form |
| `garages.json` | **CRM hook**: one entry per garage, see below |
| `assets/js/config.js` | Settings: price, form address, Google Maps link, which videos and stills the journey uses |
| `assets/js/garage-shapes.js` | Where each of the 75 garages sits on the map (drawn over the hero video) |
| `assets/js/app.js` | Map, hover labels, pan and zoom on phones, scroll journey, request form |
| `assets/css/s-park.css` | Styling (same look as the Lago Maggiore site) |
| `assets/img/` | Stills as WebP, the logo cut out of its white background, favicon, share image (`og.jpg`). `map-poster-*` is A2 lined up exactly with the hero video |
| `assets/video/` | V1 (hero loop) and V2–V5 (journey), each at 1080p and 720p, all under 25 MB |

**Availability (`s-park/garages.json`)**: one entry per garage, for example

```json
{"row": "S2", "number": 7, "status": "free"}
```

`status` is `"free"` (green on the map, listed under "Free now", can be requested) or `"rented"` (grey). Rows and numbers follow the plan: S1/0–19, S2/1–19, S3/1–19, S4/1–17. The page and the hub read the file every time they open. The page never shows tenant names or payment information, only a garage's number and whether it is free.

**Garage requests** go to Formspree (`formEndpoint` in `config.js`) with the fields name, email, phone, garage, start_date, message and a hidden `property: S-Park`.

**V6 (a door opens)**: `V6-door-opens.mp4` wasn't in `s-park/renders` yet, so that step fades from E4 into I1 for now. When the video exists, encode it like the others (`V6-door-opens-1080-scrub.mp4` and `-720-scrub.mp4` in `s-park/assets/video/`) and replace `null` with `'V6-door-opens'` in `config.js`.

The journey videos have every frame as a keyframe at 24 frames per second and are held in memory, so they play forwards as you scroll down and backwards as you scroll up.

## Publishing

Commit and push. In GitHub: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The hub is then the home page, the Lago Maggiore site lives at `/lago-maggiore/` and S-Park at `/s-park/`.
