# LysLiving

The website **LysLiving**, live at **https://lysliving.be/**: five properties in Wervik and Komen. Static pages for GitHub Pages: no build step.

| Address | What it is |
| --- | --- |
| `/` (`index.html`) | **The hub**: the map with all five properties. Visitors choose their language here first |
| `/lago-maggiore/` | The Residentie Lago Maggiore site (explore the building, floor by floor) |
| `/lago-di-como/` | The Residentie Lago di Como site (explore the building, floor by floor) |
| `/s-park/` | The S-Park page (garage map, scroll journey, viewing form) |
| `/maison-blanche/` | The Résidence Maison Blanche site (explore the house, floor by floor) |

**Rond-Point has no page yet.** On the hub its card shows the building model and a button "Vraag info" / "Demander des infos" / "Ask for information", which opens an email to cv@groupverman.com. When there is a page, add `link: { internal: 'rond-point/' }` to Rond-Point in `assets/js/hub-data.js`: "Explore" then takes the place of the email button. A photo goes in the same way (`photo: 'assets/photos/rond-point-960.webp'`).

## Language

The hub opens with a language screen (Nederlands, Français, English). The choice is remembered in the browser and carried into the property pages, which then open straight in that language. Their "Explore" buttons also pass it on (`lago-maggiore/?lang=nl`, `lago-di-como/?lang=nl`, `maison-blanche/?lang=nl`, `s-park/?lang=nl`). The flag button in any header changes the language again, and someone who lands on one of these pages first gets the same language screen there.

All four pages have an **All residences** arrow button at the top left that goes back to the hub, and a link back in the footer.

**The same on every project:** the button at the top right ("Plan een bezoek" / "Réserver une visite" / "Book a viewing", keys `book` and `book.short`), and name, email and phone number are required in every form. All four pages show their logo (`assets/img/logo.svg`, transparent, from L2) in the header, on the language screen and in the footer. The logo styles are the same block at the end of `site.css` (the three residences) and `s-park.css`. The logos of Lago Maggiore and Lago di Como stand a little taller (class `logo-tall`), because their names are small under the drawing.

**The LysLiving logo** (`assets/img/logo.svg`, white and transparent, from `map/logo/L2b.svg` with the empty margin cut off) stands at the top left of the hub and on its language screen.

**One tab icon for every page:** the green LysLiving house with the lily, from `map/logo/favicon.svg` without its square background. Each folder has its own copy in `assets/img/`: `favicon.svg`, and for browsers and phones that don't take SVG `favicon.png` (96 px) and `apple-touch-icon.png` (180 px; this one keeps the dark green square, because an iPhone turns a transparent background black). To change it, replace all three in the hub and the four project folders, and raise the number in `?v=3` in the five `index.html` files so that browsers fetch the new one.

**One email address everywhere:** cv@groupverman.com. It stands in `index.html`, `assets/js/config.js` (`contact.email`) and the `nl`, `fr` and `en` texts of the three residences, and for Rond-Point in `assets/js/hub-data.js` (`mail`). Where the viewing requests arrive is set in the Formspree account, not on the website.

**The legal disclaimer** in the footer of the three residences (key `footer.disclaimer.text`, and the English text in `index.html`) names Home Discovery as the company behind the website.

A link with `?lang=nl`, `?lang=fr` or `?lang=en` opens any page straight in that language.

## Statuses (for the CRM)

`status.json` holds one status per property. Rond-Point has none for now, so the hub shows no status for it; add a line `"rond-point": "Available"` to show one:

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
| `assets/js/hub-data.js` | The properties: names, addresses, links, where the markers sit on the map, and how far each building stands to the side of its dot |
| `assets/js/hub-i18n.js` | All hub text in Dutch, French and English |
| `assets/js/hub.js` | Map, markers, cards, language screen |
| `assets/css/hub.css` | Styling (same look as the Lago Maggiore site) |
| `assets/map/` | The map (`hub-map-*.webp`, 3 sizes), the five building icons cut out of their background (`icon-*.webp`), and the share image (`og.jpg`) |
| `assets/img/` | The LysLiving logo and the tab icon |
| `assets/photos/` | Photos on the cards |
| `assets/fonts/` | Arimo, the font of all the sites (SIL Open Font License) |

Marker positions are in pixels of the original 5440 × 3060 map, taken from the dots in `hub-map copy.png` (Rond-Point is the white one, at 1742, 1531). Maison Blanche, Rond-Point and S-Park are close together, so some buildings stand a little to the side of their dots (`shift` or `nameLeft`), with separate values for phones (`phone`). **The name always stands under its building, centred,** on every screen. The dots themselves never move.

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
- **Viewing requests** go to Formspree (`formEndpoint` in `config.js`) and should arrive at cv@groupverman.com (the address is set in the Formspree account).

Every video is H.264 (MP4) and under 25 MB. The two scroll videos (`V2-approach-*-reverse-scrub.mp4` and `V10-orbit-*-scrub.mp4`) have every frame as a keyframe at 12 frames per second, so scroll-scrubbing is smooth in every browser.

## The S-Park page: what's where

Everything is inside `s-park/`.

| Path | What it is |
| --- | --- |
| `index.html` | The page: garage map, Explore journey, inside a garage, practical information, address and directions, viewing form (English text in the HTML, replaced by the chosen language) |
| `garages.json` | **CRM hook**: one entry per garage, see below |
| `assets/js/config.js` | Settings: languages and the language screen, price, form address, Google Maps link, which videos and stills the journey uses |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All S-Park text, one file per language, same keys in each. The French version uses the French place names (Comines, Comines-Warneton) |
| `assets/js/garage-shapes.js` | Where each of the 75 garages sits on the map (drawn over the hero video, along the edges of each roof) |
| `assets/js/app.js` | Languages, map, hover labels, pan and zoom on phones, scroll journey, viewing form |
| `assets/css/s-park.css` | Styling (same look as the Lago Maggiore site) |
| `assets/img/` | Stills as WebP, the logo (`logo.svg`, from L2), the tab icon, share image (`og.jpg`). `map-poster-*` is A2 lined up exactly with the hero video |
| `assets/video/` | V1 (hero loop) and V2–V6 (journey), each at 1080p and 720p, all under 25 MB |

**Availability (`s-park/garages.json`)**: one entry per garage, for example

```json
{"row": "S2", "number": 7, "status": "free"}
```

`status` is `"free"` (green on the map, listed under "Free now", opens the viewing form) or `"rented"` (grey). Rows and numbers follow the plan: S1/0–19, S2/1–19, S3/1–19, S4/1–17. The page and the hub read the file every time they open. The page never shows tenant names or payment information, only a garage's number and whether it is free.

**Viewing requests** go to Formspree (`formEndpoint` in `config.js`) with the fields name, email, phone, garage, message, a hidden `property: S-Park`, a subject in the visitor's language ("Viewing request – S-Park") and the visitor's `language`. The form is the same as on the residences, with the preferred garage in place of the preferred apartment.

**On wide screens** the map lies on top of the first frame of V2: the first bit of scrolling fades the garages, the panel and the loop away and carries straight on into the aerial video. On phones the map stays a section of its own, and V2 is already rising as the journey slides in under it.

**V6 (a door opens)** ends the journey in front of the open garage. The videos come out a touch wider than the stills, so the page zooms V6 very slightly as you scroll (the fourth item of its line in `config.js`): its last frame lands exactly on I1 and the garage view takes over without a jump.

The journey videos have every frame as a keyframe at 24 frames per second and are held in memory, so they play forwards as you scroll down and backwards as you scroll up.

## The Maison Blanche page: what's where

Everything is inside `maison-blanche/`. It is built on the Lago Maggiore site: the same `site.css`, header, language screen, floor tabs and picker, floor and apartment cards, "Step inside" viewer, apartments table, booking window and footer. `assets/css/maison-blanche.css` only adds what Lago Maggiore does not have.

| Path | What it is |
| --- | --- |
| `index.html` | The page (English text in the HTML, replaced by the chosen language) |
| `assets/js/config.js` | Settings: languages and the language screen, form address, contact details |
| `assets/js/data.js` | The three floors (outlines on the hero picture), the nine apartments (floor, side, bedrooms, size, terrace, outline on the plan, which interiors), the door numbers per floor, and the order of the scroll journey |
| `assets/js/availability.js` | **CRM hook**: returns `{}` for now, so nothing about availability or rent is shown. Same format as Lago Maggiore, keyed by apartment (`'GV'`, `'1.01'` to `'1.04'`, `'2.01'` to `'2.04'`) |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, same keys in each. The French version says Comines for Komen |
| `assets/js/app.js` | Hero loop and floors, fly-ins, plans, apartment cards, interiors, scroll journey, front-door switch, table, booking form |
| `assets/img/` | `sunset/`: the renders as WebP at 1280 and 2560 wide (interiors also at 2048 and 4096). Also the logo (`logo.svg`, from L2), the tab icon and the share image (`og.jpg`, from A1) |
| `assets/video/sunset/` | V1 (hero loop) and V3–V8 (scroll journey, every frame a keyframe, 24 fps) at 1080p and 720p; V2a/b/c are the fly-ins to floor 2, floor 1 and the ground floor, sped up to 2.4 s at 60 fps like Lago Maggiore's, with `-rev` copies for the way back. All under 25 MB |

**How it works.** The page opens on A1 with the V1 loop; the camera in V1 does not move, so the three floors drawn on A1 fit every frame. Hover or tap a floor (or use the tabs or the picker) and V2a, V2b or V2c flies into its plan (C2, C1, C0). Between plans the page fades from one plan to the other, since they share the same framing. Scrolling down plays V3 to V8 one after the other (backwards when scrolling up), with a short stop and a caption on each still in between. The videos came out a touch wider than the stills, so the web versions are trimmed to the stills' exact framing: each video starts and ends precisely on its still. V5 and V6 do not start on the still before them, so they fade in over it.

**Plans (PDF).** `maison-blanche/pdf/` holds the plans from residence-maison-blanche.be: `app_1.pdf` to `app_9.pdf` for the apartments, and `verdieping0.pdf`, `verdieping1.pdf` and `verdieping2.pdf` for the ground floor, floor 1 and floor 2. `data.js` says which file belongs to which apartment (`pdf`) and floor (`floorPlans`). The apartment plans are linked in the table and the "Step inside" viewer, the floor plans in the floor view and under the table. Setting `pdf: null`, or taking a floor out of `floorPlans`, hides the link.

**Viewing requests** go to Formspree (`formEndpoint` in `config.js`) with a hidden `property: Maison Blanche`, a subject in the visitor's language ("Viewing request – Maison Blanche", "Aanvraag bezoek – Maison Blanche" or "Demande de visite – Maison Blanche"), the visitor's `language` and the chosen apartment.

## The Lago di Como page: what's where

Everything is inside `lago-di-como/`. It is built on the Maison Blanche page: the same `site.css`, header, language screen, floor tabs and picker, cards, "Step inside" viewer, apartments table, booking window and footer. `assets/css/lago-di-como.css` only adds what the shared `site.css` does not have.

| Path | What it is |
| --- | --- |
| `index.html` | The page (English text in the HTML, replaced by the chosen language) |
| `assets/js/config.js` | Settings: languages and the language screen, form address, contact details |
| `assets/js/data.js` | The six levels (outlines on the hero picture), the 24 apartments (floor, side, bedrooms, size, terrace, outline on the plan, which interiors, PDF), the names on the garage plan, the order of the scroll journey and the floor counter |
| `assets/js/availability.js` | **CRM hook**: returns `{}` for now, so nothing about availability or rent is shown. Same format as the other residences, keyed by apartment (`'A/01'` to `'A/41'`) |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, same keys in each. The French version says Wervicq for Wervik and la Lys for the Leie |
| `assets/js/app.js` | Hero loop and floors, fly-ins, plans, apartment cards, interiors, scroll journey with the floor counter, table, booking form |
| `assets/img/` | `sunset/`: the renders as WebP at 1280 and 2560 wide (interiors also at 2048 and 4096; `A1-location` is a crop of A1). Also the logo (`logo.svg`, from L2), the tab icon and the share image (`og.jpg`, from A1) |
| `assets/video/sunset/` | V1 (hero loop) and V3–V10 (scroll journey, every frame a keyframe, 24 fps) at 1080p and 720p; V2a–V2f are the fly-ins to the penthouse, floors 3, 2 and 1, the ground floor and the garage, 2.4 s at 60 fps, with `-rev` copies for the way back. No sound, all under 25 MB |
| `pdf/` | The 24 apartment plans from residentie-lago-di-como.be (`A01.pdf` to `A41.pdf`) |

**The scroll journey** (`media.journey` in `data.js`) plays V3 to V10, with a stop and a caption after each. Two stops are different, set with `hold`: under water there is none (`hold: 0`), so V4 runs straight on into V5; at the lift it is about twice as long (`hold: 2.2`, `lift: true`) and the floor counter above the doors counts from −1 to 4 while scrolling. The counter is drawn in the frame of the picture (E5), so it stays on the wall above the doors on every screen.

**Entrances.** The letter of an apartment is its street entrance: A = 122A, B = 122B.

**Viewing requests** go to Formspree (`formEndpoint` in `config.js`) with a hidden `property: Lago di Como`, a subject in the visitor's language ("Viewing request – Lago di Como", "Aanvraag bezoek – Lago di Como" or "Demande de visite – Lago di Como"), the visitor's `language` and the chosen apartment.

## Publishing

Commit and push. In GitHub: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The hub is then the home page, the Lago Maggiore site lives at `/lago-maggiore/`, Lago di Como at `/lago-di-como/`, Maison Blanche at `/maison-blanche/` and S-Park at `/s-park/`.

**The address.** The website runs on GitHub Pages under its own domain, https://lysliving.be/. The file `CNAME` tells GitHub so: never delete or change it.

| Page | Full address |
| --- | --- |
| The hub | https://lysliving.be/ |
| Lago Maggiore | https://lysliving.be/lago-maggiore/ |
| Lago di Como | https://lysliving.be/lago-di-como/ |
| Maison Blanche | https://lysliving.be/maison-blanche/ |
| S-Park | https://lysliving.be/s-park/ |

Only three lines at the top of each `index.html` use the full address, because WhatsApp, Facebook and Google need it there: the share image (`og:image`), `og:url` and the `canonical` link. All other links are relative. A new page gets its own three lines; if the domain ever changes, change them in all five files.
