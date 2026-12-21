# residenties

Website of **Residentie Lago Maggiore**, Leiekaai 5–17, 8940 Wervik. A static site for GitHub Pages: no build step, `index.html` at the top level.

## What's where

| Path | What it is |
| --- | --- |
| `index.html` | The page, with the English text |
| `assets/css/site.css` | All styling |
| `assets/js/config.js` | Settings: languages, sunset/daytime images, form address, contact details |
| `assets/js/data.js` | Floors, the 25 apartments (code, block, floor, size), dot positions, plans |
| `assets/js/availability.js` | **CRM hook**: the one place where availability and rents come in |
| `assets/js/i18n/en.js` | All English text, the template for other languages |
| `assets/js/app.js` | The explorer: floors, flights, dots, interiors, orbit, booking form |
| `assets/img/sunset/` | Renders as WebP (E = exterior, C = cut-away, I = interior), 2 sizes each |
| `assets/video/sunset/` | Videos at 1080p and 720p, plus `-rev` copies that play the flights backwards |
| `assets/fonts/` | Cormorant Garamond and Jost (SIL Open Font License) |
| `pdf/` | Apartment and floor plans |

## Common changes

- **Availability and rents**: edit `loadAvailability()` in `assets/js/availability.js`. Nothing about availability or rent appears until it returns data.
- **Dutch or French**: copy `assets/js/i18n/en.js` to `nl.js` or `fr.js`, translate the values, then add the code to `languages` in `assets/js/config.js`. A language switch appears in the header.
- **Daytime images**: put files with the same names in `assets/img/day/` and `assets/video/day/`, then add `'day'` to `times` in `assets/js/config.js`. A sunset/daytime switch appears in the header.
- **Viewing requests** go to Formspree (`formEndpoint` in `config.js`) and arrive at info@residentie-lago-maggiore.be.

## Videos

Every video is H.264 (MP4) and under 25 MB. The orbit video (`V10-orbit-*-scrub.mp4`) has every frame as a keyframe at 12 frames per second, so scroll-scrubbing is smooth in every browser. The site downloads it whole before scrubbing.

## Publishing

Commit and push. In GitHub: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.
