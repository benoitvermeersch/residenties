# LysLiving

The website **LysLiving**, live at **https://lysliving.be/**: five properties in Wervik and Komen. Static pages for GitHub Pages: no build step.

| Address | What it is |
| --- | --- |
| `/` (`index.html`) | **The hub**: the map with all five properties. Visitors choose their language here first |
| `/lago-maggiore/` | The Lago Maggiore site (explore the building, floor by floor) |
| `/lago-di-como/` | The Lago di Como site (explore the building, floor by floor) |
| `/s-park/` | The S-Park page (garage map, scroll journey, viewing form) |
| `/maison-blanche/` | The Maison Blanche site (explore the house, floor by floor) |
| `/rond-point/` | The Rond-Point page (one house, three spaces: visitors choose a space, not a floor) |

A property without a page can still be on the hub: leave out `link` in `assets/js/hub-data.js` and add `mail: { to: '…', subject: '…' }`. Its button then reads "Vraag info" / "Demander des infos" / "Ask for information" and opens an email.

## Language

The hub opens with a language screen (Nederlands, Français, English). The choice is remembered in the browser and carried into the property pages, which then open straight in that language. Their "Explore" buttons also pass it on (`lago-maggiore/?lang=nl`, `lago-di-como/?lang=nl`, `maison-blanche/?lang=nl`, `rond-point/?lang=nl`, `s-park/?lang=nl`). The flag button in any header changes the language again, and someone who lands on one of these pages first gets the same language screen there.

**Every language is entirely in that language**, also names and addresses:

| | Dutch | French | English |
| --- | --- | --- | --- |
| Name | Residentie … | Résidence … | Residence … |
| River | Leie | Lys | Lys |
| Towns | Wervik, Komen | Wervicq, Comines | Wervik, Komen |
| Komen: Maison Blanche, Rond-Point | Ten Brielensteenweg, Kastelenlaan | Chaussée de Ten-Brielen, Avenue des Châteaux | as in Dutch |
| Komen: S-Park | Stationstraat | Rue de la Gare | as in Dutch |
| Ground floor in apartment names | GV | RDC | GF |

English has no names of its own for these towns and streets, so it uses the Dutch ones. Leiekaai and Speiestraat in Wervik have no French name, so they stay the same in every language. In `assets/js/hub-data.js` each property has its name and `address` in the three languages.

All five pages have an **All residences** arrow button at the top left that goes back to the hub, and a link back in the footer.

**The same on every project:** the button at the top right ("Plan een bezoek" / "Réserver une visite" / "Book a viewing", keys `book` and `book.short`), and name, email and phone number are required in every form. All five pages show their logo (`assets/img/logo.svg`, transparent, from L2) in the header, on the language screen and in the footer. The logo styles are the same block at the end of `site.css` (the four residences) and `s-park.css`. The logos of Lago Maggiore, Lago di Como and Rond-Point stand a little taller (class `logo-tall`), because their names are small under the drawing.

**The LysLiving logo** (`assets/img/logo.svg`, white and transparent, from `map/logo/L2b.svg` with the empty margin cut off) stands at the top left of the hub and on its language screen.

**One tab icon for every page:** the green LysLiving house with the lily, from `map/logo/favicon.svg` without its square background. Each folder has its own copy in `assets/img/`: `favicon.svg`, and for browsers and phones that don't take SVG `favicon.png` (96 px) and `apple-touch-icon.png` (180 px; this one keeps the dark green square, because an iPhone turns a transparent background black). To change it, replace all three in the hub and the five project folders, and raise the number in `?v=3` in the six `index.html` files so that browsers fetch the new one.

**One email address everywhere:** cv@groupverman.com. It stands in `index.html`, `assets/js/config.js` (`contact.email`) and the `nl`, `fr` and `en` texts of the four residences. It also stands in the privacy text (`assets/js/privacy.js`) and in the texts of the hub (`assets/js/hub-i18n.js`). Where the viewing requests arrive is set in the script behind the live list, and for the backup in the Formspree account, not on the website.

**The legal disclaimer** in the footer of the four residences (key `footer.disclaimer.text`, and the English text in `index.html`) names Home Discovery as the company behind the website.

**The privacy text** ("Privacy" in the footer of the hub and all five pages) stands once, in the three languages, in `assets/js/privacy.js`. When something changes in how addresses or requests are kept or sent, change it there. The short sentences under the forms are `mail.privacy` in `assets/js/hub-i18n.js` and `form.privacy` in `assets/js/i18n/` of each page.

**The numbers behind `?v=`** in the six `index.html` files make browsers fetch a new version straight away. Raise the number of a file when you change it; without that, returning visitors can see the old version for about 10 minutes.

A link with `?lang=nl`, `?lang=fr` or `?lang=en` opens any page straight in that language.

## The first screen: what is available, and the email address

A visitor chooses a language, then sees **what is available** (left, on phones above) with a form for their **email address** beside it, and goes on to the map with the button at the bottom. The email address is never required. The screen shows once per visit; the button **Available** at the top of the map opens it again ("Notify me" when nothing is available). Who comes back from a property page goes straight to the map.

- **The list** is filled in by the live list, see below: apartments and spaces that are `available` (now or from a later date), free garages, and free parking spaces (not at Rond-Point). Soonest first. Each line opens the property's page, at the table with its units. Floor, bedrooms and size come from the `data.js` of that page. What is let or in option isn't on it. When the list can't be read, the screen says so and shows no prices.
- **What people can add:** what they are looking for, and in a few words their situation (`m-situation`: house sold, moving for work). Neither is required.
- **The email addresses** go to the script behind the live list, see "The forms and the emails". When it worked, the visitor reads "One more click": they have to confirm their address through the link in an email.
- An address that is typed in but not sent yet goes along when the visitor clicks on to the map; the button then says "Send and continue to the map". With only the situation filled in, the visitor is asked for the address once. The screen then stays, so that they can read what to do; the next click opens the map.
- The browser only remembers that an address was left (`sent`) or confirmed (`on`), never the address itself. The next visit then shows "One more click" or "You're on the list" instead of the form.
- All texts are the keys `welcome.…`, `mail.…`, `unit.…` and `garage.…` in `assets/js/hub-i18n.js`.

## The loading screen of the five property pages

The first time a visit opens a property page, a dark screen shows its logo in a white circle that fills up, with a small companion that follows the cursor: a swan (Lago Maggiore), a koi (Lago di Como), a palm tree (Maison Blanche), a cyclist (Rond-Point), a car (S-Park).

- **100% means: the hero and all the videos of Explore are ready.** The hero is its picture and, where there is one, its video. The videos of Explore come in one after the other, in the order they are needed, so that who doesn't wait has the first ones. The circle follows the bytes that really came in; the page asks for the sizes of all the files first.
- **It doesn't show** when the visitor comes back to a page in the same visit, for a link to a part of the page (`#…`), and with reduced motion or data saving.
- **It never keeps anyone waiting:** after 8 seconds a link "Continue without waiting" appears, and when nothing comes in for 12 seconds the page opens by itself.
- **To see it again and again while testing:** add `&loading` to the address, for example `maison-blanche/?lang=en&loading`.

| File | What it does |
| --- | --- |
| `assets/js/loading-screen.js` | the screen, the progress, the opening; the sizes and the logo of each page are at the top |
| `assets/js/explore-videos.js` | the videos of Explore: which files a visitor gets, loading them, playing them along with the scrolling |
| `assets/js/floor-videos.js` | the animations between the opening picture and the floors: loading them quietly, and only handing out the ones that are completely in |
| `assets/js/loading-companions.js` | the drawings and movements of the five companions |
| `assets/css/loading-screen.css` | the looks |
| `<page>/index.html` | a small script in the `<head>` decides if the screen shows; two scripts right after `<body>` |
| `<page>/assets/js/app.js` | `Loading.…`: what counts for 100% |

After a change to one of the shared files, raise its `?v=` number in the five `index.html` files.

## The videos of Explore: sharp and light files

Every scroll video is there in two kinds. They show exactly the same pictures, in the same place:

| Files | For whom |
|---|---|
| `…-1440-sharp.mp4` | 2560 wide, H.265 (HEVC). Computers with a screen of more than 1950 real pixels wide |
| `…-1080-sharp.mp4` | 1920 wide, H.265. Phones, and computers with a smaller screen |
| `…-1080-light.mp4`, `…-720-light.mp4` | H.264, which every browser plays. For browsers without H.265, and to open the page quickly on a slow connection |

`assets/js/explore-videos.js` chooses, for all five pages:

- **Can the browser play H.265?** It is asked, and it has to show one small test picture. If not, or if a sharp file fails later on: the light files.
- **How fast is the connection?** The loading screen measures how fast the files come in, and looks again before every video. When everything can be in within 20 seconds (`LIMIT`), the sharp files. Otherwise the light ones, so that nobody waits longer.
- **After a slow start** the sharp files come in quietly once the page is open, one by one. Each one takes over while its video is out of sight. Not when that would take longer than 90 seconds (`LATER`), and not with data saving.

To see one kind while testing, add `?videos=sharp` or `?videos=light` to the address (`&videos=…` after `?lang=…`).

All of them have a keyframe every 12 frames and are held in memory, so scrolling goes smoothly forwards and backwards. A still that isn't in yet when a video ends is no problem: the last picture of the video, which is the same, stays until it is.

**After changing or adding a scroll video**, make all four files from the 3840 × 2160 original. The pictures must line up with the stills. At Lago di Como and Maison Blanche the part of the original from 12 pixels left of its edge to 3784.6, and from 0 to 2090.3 down, is stretched to the full picture; at Rond-Point nearly the same, changing a little during each video; at Lago Maggiore and S-Park it is the whole picture. Lago Maggiore plays at 12 frames per second, its `V2-approach` backwards (`…-reverse-sharp.mp4`, `…-reverse-light.mp4`). The settings:

```
sharp, 2560 wide:  -vf scale=2560:1440:flags=lanczos,format=yuv420p10le -c:v libx265 -preset slow -crf 30 -tag:v hvc1 -x265-params keyint=12:min-keyint=12:scenecut=0:open-gop=0:bframes=4 -an -movflags +faststart
sharp, 1920 wide:  the same with scale=1920:1080
light, 1920 wide:  -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slower -pix_fmt yuv420p -g 12 -keyint_min 12 -sc_threshold 0 -bf 0 -crf 33 -an -movflags +faststart
light, 1280 wide:  the same with scale=1280:720 and -crf 31
```

The white lines of the parking spaces in `V2-map-to-aerial` of S-Park aren't in the original: they were added to it.

## The animations to the floors

The fly-ins from the opening picture to a floor (and back) are **not** part of the loading screen. Once the page is open, first the plans and then the fly-ins come in quietly, one after the other: the floors with something free first, and a floor the visitor points at goes before the others. The way back of a floor comes in while the visitor looks at that floor.

**A fly-in only plays when its whole file is in** (`FloorVideos.src(url)` in `assets/js/floor-videos.js`). Until then a click goes straight from the picture to the floor, or from the floor back to the picture, with a short fade. Nobody waits for an animation. With data saving they come in only for a floor the visitor points at. When you open an `index.html` from your own computer, the animations play straight from the disk. The Explore videos can't do that: there you see the light ones, the sharp ones only show on the website itself.

On a slow connection the sharp videos of Explore wait for the fly-ins, as long as the visitor is still at the opening picture.

Every fly-in is there in these files, all 2.4 seconds at 60 frames per second, and each one again with `-rev` for the way back:

| Files | For whom |
|---|---|
| `…-1440-sharp.mp4`, `…-1440-rev-sharp.mp4` | 2560 wide, H.265. Computers with a screen of more than 1950 real pixels wide |
| `…-1080-sharp.mp4`, `…-1080-rev-sharp.mp4` | 1920 wide, H.265. Phones, and computers with a smaller screen |
| `…-1080.mp4`, `…-720.mp4`, and with `-rev` | H.264, for browsers without H.265 (1920 wide for computers, 1280 for phones) |

`FloorVideos.choose()` picks the kind, with the same check as for Explore. `V6-fly-in-garage` of Lago Maggiore was made in 1920 wide, so it has no `-1440-` files (`flyMax: 1080` in its `data.js`).

They are made from the 3840 × 2160 originals with the same crop as the scroll videos of that page (see "The videos of Explore"), sped up to 2.4 seconds. They only play from start to end, so they have a single keyframe:

```
sharp:  -c:v libx265 -preset medium -crf 30 -pix_fmt yuv420p10le -tag:v hvc1 -x265-params keyint=300:min-keyint=300:scenecut=0:open-gop=0:bframes=6:rd=4:subme=3:ref=4:rdoq-level=2:psy-rdoq=1.0 -an -movflags +faststart
H.264, 1920 wide:  -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -g 300 -bf 6 -an -movflags +faststart
```

Lago Maggiore kept its earlier H.264 files, they were light already. Its garage is made from the 1920 wide file, with `-crf 23`.

## The forms and the emails

**The emails go out automatically**: the script behind the Google Sheet sends them, not the website, and nobody has to write to people by hand. The website only passes on what visitors fill in. It uses the same link as the live list (`LINK` in `assets/js/live-list.js`, nowhere else), through `LiveList.post(fields)`. The script answers `{ "ok": true }`, or `{ "ok": false, "error": "fields" }` (something isn't filled in well), `"busy"`, `"server"` or `"unknown"` (a code that no longer works). After 20 seconds without an answer the website stops waiting.

| What | Fields |
| --- | --- |
| Email form on the first screen | `action=subscribe`, `email`, `lang`, `want` ("Apartment, Garage", or empty), `situation` (free text, or empty), `_gotcha` |
| Link in the emails, after a click | `action=confirm` or `action=stop`, `t` (the code) |
| Viewing request on the five pages | `action=visit`, `property` (the folder name), `unit` (the code of `data.js`: `1.04`, `17/GV01`, `2B`; garages as on the page: `S3/12`; an underground parking space of Lago Maggiore or Lago di Como: `P20`; empty for no preference), `name`, `email`, `phone`, `motivation`, `moment1` to `moment3` (`2026-12-28 morning`; also `afternoon`, `evening` or `any`), `adults`, `children`, `message` (all of these again in one Dutch text), `lang`, `_gotcha`, and `news=1` when the box "Email me when something opens up" is ticked |

`_gotcha` is a field that people don't see; only robots fill it in.

- **The office gets an email for every viewing request and every sign-up**, with a copy to the owner. Both addresses are in the script and its sheet, not on the website. A sign-up is mailed straight away, so also when the visitor doesn't confirm it afterwards.
- **The viewing form** is the same on the five pages. Name, email, phone and one moment are required; it asks for three moments, the number of adults and children, and a motivation. S-Park, the commercial space of Rond-Point and the parking spaces of Lago Maggiore and Lago di Como don't ask for adults and children. The moments, the numbers and their texts in three languages are in `assets/js/visit-form.js` and `assets/css/visit-form.css`; the example in the motivation box is `form.motivation.placeholder` in `assets/js/i18n/` of each page. Visitors choose from the next 42 days (`DAYS`).

- **The links in the emails** are `https://lysliving.be/?lang=nl&mail=confirm&t=CODE` and `https://lysliving.be/?lang=nl&mail=stop&t=CODE` (also `fr` and `en`). They open a small window on the hub. Nothing is sent before the visitor clicks the button, because mail programs open links by themselves. The texts are the keys `link.…` and `mail.on.…` in `assets/js/hub-i18n.js`.
- **Formspree is only the backup for viewing requests.** When the script doesn't answer, or answers `busy` or `server`, the same request goes to `formEndpoint` in the `config.js` of the page. Only when that fails too does the visitor see an error. Email addresses of the first screen never go to Formspree.
- **Testing**: every form on the live site really sends something.

## Prices and availability: the live list

**Prices and statuses are only changed in the Google Sheet, never on the website.** The sheet makes a list of them every 10 minutes, and the hub and the five property pages read that list each time someone visits.

**The link to the list stands in one place: `LINK` at the top of `assets/js/live-list.js`.** If the list ever gets another link, change it there and nowhere else. Never put a link to the spreadsheet itself or a tenant's name in this folder: everything here is public.

How it works:

- Pages open straight away and don't wait. Prices and statuses appear when the list arrives (about 2 seconds). After 8 seconds a page stops waiting. A visitor keeps the same list for 5 minutes, so a change in the sheet can take up to 15 minutes to show.
- In the list, a property has the name of its folder and a unit the code of `data.js` (`1.04`, `17/GV01`, `A/01`, `2B`); garages are written `S3/B12` (`S3/12`, as on the page, works too).
- `status` is `available`, `option` or `let`. A unit that isn't in the list has no status, and a unit that is let shows no price.
- `rent` and `costs` are euro per month and shown as "€ 725 / month + € 65 costs", never rounded (739.5 is € 739.50).
- `availableFrom` (`2027-02-01`) gives "Available from 1 February 2027". Once that day has come, it is simply "Available".
- `parking` gives the line about parking in the renting section of Lago Maggiore, Lago di Como and Maison Blanche. Kinds: `underground`, `covered` and `outside`. Rond-Point never says anything about parking.
- `rates` → `s-park` → `month` is the price of a garage, everywhere on the S-Park page.
- `spots` has the underground parking spaces one by one, by their number: `lago-maggiore` `P01` to `P22` and `lago-di-como` `P01` to `P28`, with `status`, `rent` and `availableFrom` like a unit: `"spots": { "lago-di-como": { "P16": { "status": "available", "rent": 60 } }, "lago-maggiore": { "P01": { "status": "let" }, "P20": { "status": "available", "rent": 60, "availableFrom": "2027-03-01" } } }`. They are not in `units`, so the hub and the mailing list don't count them as apartments. Of all other parking spaces only the number of free ones is in the list (`parking`).
- **When the list can't be read**, the property pages show no prices and no statuses at all, S-Park shows every garage as rented with the price in its `config.js`, and the hub uses `status.json`.

**On the hub** the list decides the status of each property: 1 to 3 green units = "Few left", 4 or more = "Available" (both with a green dot), only units that come free later = "Available later" (amber), none = "Fully booked" (grey). Rented units and units in option don't count. For S-Park the hub shows how many garages are green ("3 garages free").

**Green, amber, grey.** The same on every page. **Green** = free now, or within three months: from three months before the date in the list, a unit is shown as free, with its date. **Amber** = free on a day further away, or in option. **Grey** = let. The three months are `GREEN_FROM` in `assets/js/live-list.js`; it gives every unit a `green` that is true or false.

**Green labels on the buildings.** On Lago Maggiore, Lago di Como and Maison Blanche a floor with something green carries a small green label ("17/GV01 free", or "2 free"). It stands at the apartment, or at the edge of the building with the name of the side when the apartment is on the side you don't see. A click opens the floor, where the free apartments are green and carry their name. At Lago Maggiore and Lago di Como the garage has such a label too ("P20 free"); at Lago di Como it stands at the garage door at the top of the ramp (`hero` of that floor in `data.js`). How far to the right an apartment is on the hero picture is `hero` in `data.js`. The same floors have a green dot in the tabs and the floor picker. At Rond-Point the space itself turns green, in place of its own colour. The code is under "green labels on the building" in each `app.js`, the styling in `assets/css/live-list.css`.

### The fallback: `status.json`

One status per property, used for a property that isn't in the list and for all of them when the list can't be read. A property without a line here then shows no status:

```json
{
  "lago-maggiore": "Fully booked",
  "lago-di-como": "Fully booked",
  "maison-blanche": "Few left",
  "rond-point": "Fully booked",
  "s-park": "Fully booked"
}
```

Allowed values: `"Available"`, `"Few left"` and `"Garages available"` (green), `"Available later"` (amber) and `"Fully booked"` (grey). The hub reads the file each time it opens and translates the value into the visitor's language. Keep the keys exactly as they are.

For S-Park the hub then looks at `s-park/garages.json`, where every garage is rented; its line in `status.json` is only used if that file can't be read either.

## The hub: what's where

| Path | What it is |
| --- | --- |
| `index.html` | The hub page |
| `assets/js/live-list.js` | **The link to the live list and the forms**, and how all six pages use it, see above |
| `assets/js/privacy.js` | The privacy text in the footer of all six pages |
| `status.json` | The fallback statuses, see above |
| `assets/js/hub-data.js` | The properties: names, addresses, links, where the markers sit on the map, and how far each building stands to the side of its dot |
| `assets/js/hub-i18n.js` | All hub text in Dutch, French and English |
| `assets/js/hub.js` | Language screen, first screen (available + email), the window behind the links in the emails, map, markers, cards |
| `assets/css/hub.css` | Styling (same look as the Lago Maggiore site) |
| `assets/js/visit-form.js`, `assets/css/visit-form.css` | Moments, adults and children in the viewing form of the five pages (shared) |
| `assets/css/live-list.css` | Styling of statuses, rents, the green labels, the checkbox in the form and the privacy text on the four residences (shared) |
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
| `assets/css/garage.css` | Styling of the parking spaces on the garage picture and their label |
| `assets/js/config.js` | Settings: languages and the language screen, sunset/daytime images, form address, contact details |
| `assets/js/data.js` | Floors, the 25 apartments (code, block, floor, size), floor zones on the aerial view, apartment outlines on the plans, the 22 parking spaces, PDFs |
| `assets/js/availability.js` | Takes this property's part of the live list: availability, rents, parking, and the parking spaces one by one |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, one file per language, same keys in each |
| `assets/js/app.js` | The explorer: language screen, floors, flights, outlines, interiors, scroll journey, booking form |
| `assets/img/sunset/` | Renders as WebP (E = exterior, C = cut-away, I = interior), 2 sizes each. `E2-hero-frame` is the first frame of the fly-ins, so the flights start exactly on it |
| `assets/video/sunset/` | Videos at 1080p and 720p, plus `-rev` copies that play the fly-ins backwards. The fly-ins (V3–V6) are sped up to 2.4 s at 60 fps, keeping every frame of the 6 s originals. Also there in H.265, as `-sharp` files: see "The animations to the floors" |
| `pdf/` | Apartment and floor plans |

**The garage.** The floor "Garage" shows the 22 underground parking spaces P01 to P22, drawn over the picture `C4-garage` along its white lines (`spots` in `data.js`: `shape` and the place of the number, in pixels of the 2560 × 1440 frame). P21 and P22 are each one long space, two cars deep. It looks and works like the garage map of S-Park, with the same rules: green = free now or within three months, a click opens the viewing form with that space chosen; everything else is grey and rented, with "Free from 30 May 2027" when it comes free on a day further away. A rented space never shows a price. A space that isn't in the list, or every space when the list has no `spots` or can't be read, shows only its number: the page never guesses a status. The spaces are not apartments: they are not in the table, the number of apartments or the interior viewer. The outdoor spaces aren't on the picture. The texts are the keys `spot.…`, `floor.count.spots`, `floor.hint.garage` and `form.spots` in `assets/js/i18n/`.

Common changes:

- **Availability and rents per apartment**: only in the Google Sheet, see "Prices and availability: the live list". The words around them are the keys `status.…`, `availableFrom`, `rent.month`, `rent.costs` and `parking.…` in `assets/js/i18n/`. Apartments that are let get a dashed outline on the plans.
- **Texts**: change the same key in `nl.js`, `fr.js` and `en.js`.
- **Language screen**: `languageGate` in `config.js`: `'session'` (every visit, default), `'first'` (first visit only) or `false` (never).
- **Daytime images**: put files with the same names in `lago-maggiore/assets/img/day/` and `lago-maggiore/assets/video/day/`, then add `'day'` to `times` in `config.js`. A sunset/daytime switch appears in the header.
- **Apartment outlines**: the `shape` of each apartment in `data.js`, in pixels of the 2560 × 1440 cut-away.
- **Viewing requests** go to the script behind the live list, see "The forms and the emails"; Formspree (`formEndpoint` in `config.js`) is only the backup.

Every video is an MP4 under 25 MB. The two scroll videos (`V2-approach-…-reverse-sharp.mp4` and `V10-orbit-…-sharp.mp4`, and the same with `-light`) run at 12 frames per second, see "The videos of Explore".

## The S-Park page: what's where

Everything is inside `s-park/`.

| Path | What it is |
| --- | --- |
| `index.html` | The page: garage map, Explore journey, inside a garage, practical information, address and directions, viewing form (English text in the HTML, replaced by the chosen language) |
| `garages.json` | The fallback when the live list can't be read: every garage rented |
| `assets/js/config.js` | Settings: languages and the language screen, the fallback price, form address, Google Maps link, which videos and stills the journey uses |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All S-Park text, one file per language, same keys in each. The French version uses the French place names (Comines, Comines-Warneton) |
| `assets/js/garage-shapes.js` | Where each of the 75 garages and the 3 outdoor parking spaces (A, B and C) sits on the map (drawn over the hero video, along the edges of each roof, or inside the white lines) |
| `assets/js/app.js` | Languages, map, hover labels, pan and zoom on phones, scroll journey, viewing form |
| `assets/css/s-park.css` | Styling (same look as the Lago Maggiore site) |
| `assets/img/` | Stills as WebP, the logo (`logo.svg`, from L2), the tab icon, share image (`og.jpg`). `map-poster-*` is A2 lined up exactly with the hero video |
| `assets/video/` | V1 (hero loop) and V2–V6 (journey), each at 1080p and 720p, all under 25 MB |

**Availability and price** come from the live list. A garage that is `available` now or within three months is green on the map, listed under "Free" (with its date, if it has one) and opens the viewing form. One that is `available` from a day further away still shows as rented, with "Free from 1 April 2027" when someone points at it. Everything else is rented (grey). In the texts, `{p}` stands for the price in the list; don't type an amount there. Rows and numbers follow the plan: S1/0–19, S2/1–19, S3/1–19, S4/1–17 (`S1/B0` to `S4/B17` in the list). The page never shows tenant names or payment information.

`s-park/garages.json` and `price` in `config.js` are only the fallback when the list can't be read. Leave every garage there on `"rented"`.

**The three outdoor parking spaces** are called A (next to the top row), B and C (next to the middle block), here and in the Google Sheet (tab S-Park, column Box: `A`, `B`, `C`). They cost the same as a garage. Their painted white lines are `assets/img/parking-lines.webp`, which lies over the map picture and V1; in V2 and in `A2-top-down-*` the lines are part of the picture. As long as the list doesn't name them, they show on the map without a status.

**Viewing requests** go to the script behind the live list, see "The forms and the emails". Only when that doesn't work do they go to Formspree (`formEndpoint` in `config.js`), with the fields name, email, phone, garage, motivation, moments, a hidden `property: S-Park`, a subject in the visitor's language ("Viewing request – S-Park") and the visitor's `language`. The form is the same as on the residences, with the preferred garage in place of the preferred apartment.

**On wide screens** the map lies on top of the first frame of V2: the first bit of scrolling fades the garages, the panel and the loop away and carries straight on into the aerial video. On phones the map stays a section of its own, and V2 is already rising as the journey slides in under it.

**V6 (a door opens)** ends the journey in front of the open garage. The videos come out a touch wider than the stills, so the page zooms V6 very slightly as you scroll (the fourth item of its line in `config.js`): its last frame lands exactly on I1 and the garage view takes over without a jump.

The journey plays its videos (24 frames per second, see "The videos of Explore") forwards as you scroll down and backwards as you scroll up.

## The Maison Blanche page: what's where

Everything is inside `maison-blanche/`. It is built on the Lago Maggiore site: the same `site.css`, header, language screen, floor tabs and picker, floor and apartment cards, "Step inside" viewer, apartments table, booking window and footer. `assets/css/maison-blanche.css` only adds what Lago Maggiore does not have.

| Path | What it is |
| --- | --- |
| `index.html` | The page (English text in the HTML, replaced by the chosen language) |
| `assets/js/config.js` | Settings: languages and the language screen, form address, contact details |
| `assets/js/data.js` | The three floors (outlines on the hero picture), the nine apartments (floor, side, bedrooms, size, terrace, outline on the plan, which interiors), the door numbers per floor, and the order of the scroll journey |
| `assets/js/availability.js` | Takes this property's part of the live list, keyed by apartment (`'GV'`, `'1.01'` to `'1.04'`, `'2.01'` to `'2.04'`) |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, same keys in each. The French version says Comines for Komen |
| `assets/js/app.js` | Hero loop and floors, fly-ins, plans, apartment cards, interiors, scroll journey, front-door switch, table, booking form |
| `assets/img/` | `sunset/`: the renders as WebP at 1280 and 2560 wide (interiors also at 2048 and 4096). Also the logo (`logo.svg`, from L2), the tab icon and the share image (`og.jpg`, from A1) |
| `assets/video/sunset/` | V1 (hero loop) and V3–V8 (scroll journey, 24 fps, as `-sharp` and `-light` files: see "The videos of Explore"); V2a/b/c are the fly-ins to floor 2, floor 1 and the ground floor, sped up to 2.4 s at 60 fps like Lago Maggiore's, with `-rev` copies for the way back. All under 25 MB |

**How it works.** The page opens on A1 with the V1 loop; the camera in V1 does not move, so the three floors drawn on A1 fit every frame. Hover or tap a floor (or use the tabs or the picker) and V2a, V2b or V2c flies into its plan (C2, C1, C0). Between plans the page fades from one plan to the other, since they share the same framing. Scrolling down plays V3 to V8 one after the other (backwards when scrolling up), with a short stop and a caption on each still in between. The videos came out a touch wider than the stills, so the web versions are trimmed to the stills' exact framing: each video starts and ends precisely on its still. V5 and V6 do not start on the still before them, so they fade in over it.

**Plans (PDF).** `maison-blanche/pdf/` holds the plans from residence-maison-blanche.be: `app_1.pdf` to `app_9.pdf` for the apartments, and `verdieping0.pdf`, `verdieping1.pdf` and `verdieping2.pdf` for the ground floor, floor 1 and floor 2. `data.js` says which file belongs to which apartment (`pdf`) and floor (`floorPlans`). The names printed on the plans are the new ones (`1.01`, `2.03`, `GV / RDC`, …): they were changed in these files, so a plan downloaded from the old website again still has the old numbers. Only the file names still have the old numbers 1 to 9. The apartment plans are linked in the table and the "Step inside" viewer, the floor plans in the floor view and under the table. Setting `pdf: null`, or taking a floor out of `floorPlans`, hides the link.

**Viewing requests** go to the script behind the live list, see "The forms and the emails". Only when that doesn't work do they go to Formspree (`formEndpoint` in `config.js`), with a hidden `property: Maison Blanche`, a subject in the visitor's language ("Viewing request – Maison Blanche", "Aanvraag bezoek – Maison Blanche" or "Demande de visite – Maison Blanche"), the visitor's `language` and the chosen apartment.

## The Lago di Como page: what's where

Everything is inside `lago-di-como/`. It is built on the Maison Blanche page: the same `site.css`, header, language screen, floor tabs and picker, cards, "Step inside" viewer, apartments table, booking window and footer. `assets/css/lago-di-como.css` only adds what the shared `site.css` does not have.

| Path | What it is |
| --- | --- |
| `index.html` | The page (English text in the HTML, replaced by the chosen language) |
| `assets/js/config.js` | Settings: languages and the language screen, form address, contact details |
| `assets/js/data.js` | The six levels (outlines on the hero picture), the 24 apartments (floor, side, bedrooms, size, terrace, outline on the plan, which interiors, PDF), the 28 parking spaces and the names on the garage plan, the order of the scroll journey and the floor counter |
| `assets/js/availability.js` | Takes this property's part of the live list: the apartments (`'A/01'` to `'A/41'`), the parking, and the parking spaces one by one (`'P01'` to `'P28'`) |
| `assets/css/garage.css` | Styling of the parking spaces on the garage picture and their label, the same as on the Lago Maggiore page |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, same keys in each. The French version says Wervicq for Wervik and la Lys for the Leie |
| `assets/js/app.js` | Hero loop and floors, fly-ins, plans, apartment cards, interiors, scroll journey with the floor counter, table, booking form |
| `assets/img/` | `sunset/`: the renders as WebP at 1280 and 2560 wide (interiors also at 2048 and 4096; `A1-location` is a crop of A1). Also the logo (`logo.svg`, from L2), the tab icon and the share image (`og.jpg`, from A1) |
| `assets/video/sunset/` | V1 (hero loop) and V3–V10 (scroll journey, 24 fps, as `-sharp` and `-light` files: see "The videos of Explore"); V2a–V2f are the fly-ins to the penthouse, floors 3, 2 and 1, the ground floor and the garage, 2.4 s at 60 fps, with `-rev` copies for the way back. No sound, all under 25 MB |
| `pdf/` | The 24 apartment plans from residentie-lago-di-como.be (`A01.pdf` to `A41.pdf`) |

**The scroll journey** (`media.journey` in `data.js`) plays V3 to V10, with a stop and a caption after each. Two stops are different, set with `hold`: under water there is none (`hold: 0`), so V4 runs straight on into V5; at the lift it is about twice as long (`hold: 2.2`, `lift: true`) and the floor counter above the doors counts from −1 to 4 while scrolling. The counter is drawn in the frame of the picture (E5), so it stays on the wall above the doors on every screen.

**Entrances.** The letter of an apartment is its street entrance: A = 122A, B = 122B.

**The garage.** The floor "Garage" shows the 28 underground parking spaces P01 to P28, drawn over the picture `C5-garage` along its white lines (`spots` in `data.js`). It looks and works exactly like the garage of Lago Maggiore, with the same rules and the same texts: see "The garage" there. The numbers don't simply run from left to right: P25 to P19, then P18 to P12, and P28, P27, P26 in the bottom corner. That is right, keep it. The names of the lifts, the bicycles and the storage rooms (`planLabels`) lie over the spaces.

**Viewing requests** go to the script behind the live list, see "The forms and the emails". Only when that doesn't work do they go to Formspree (`formEndpoint` in `config.js`), with a hidden `property: Lago di Como`, a subject in the visitor's language ("Viewing request – Lago di Como", "Aanvraag bezoek – Lago di Como" or "Demande de visite – Lago di Como"), the visitor's `language` and the chosen apartment.

## The Rond-Point page: what's where

Everything is inside `rond-point/`. It is built on the Lago di Como page: the same `site.css`, header, language screen, picker, "Step inside" viewer, table, booking window and footer. `assets/css/rond-point.css` only adds what the shared `site.css` does not have.

**One house, three spaces.** Triplex 2B, Duplex 2A and Commercial space 1 fit into each other: on the ground floor there is a part of all three. So visitors choose a **space**, never a floor. Each space has its own colour everywhere on the page (house, cards, tabs, plans, table, scroll journey): 2B `#8FB3D1`, 2A `#BFA3D6`, 1 `#DB9A78`. They are set once, at the top of `rond-point.css`, and only used for lines, dots, soft fills and small labels. None of them is green: a space that is free turns green.

| Path | What it is |
| --- | --- |
| `index.html` | The page (English text in the HTML, replaced by the chosen language) |
| `assets/js/config.js` | Settings: languages and the language screen, form address, contact details |
| `assets/js/data.js` | The three spaces (shape and label on the hero picture, size, bedrooms, rooms per floor, interiors), the three plans (shapes, labels, picture buttons, entrances), the marks on the doors, and the order of the scroll journey |
| `assets/js/availability.js` | Takes this property's part of the live list, keyed by space (`'2B'`, `'2A'` and `'1'`). |
| `assets/js/i18n/nl.js`, `fr.js`, `en.js` | All text, same keys in each. The French version says Comines, Chaussée de Ten-Brielen and Avenue des Châteaux |
| `assets/js/app.js` | Hero with the three spaces, fly-ins, plans with floor switch and 3D drawing, space card, interiors, scroll journey with the space label, door marks, table, booking form |
| `assets/img/` | `sunset/`: the renders as WebP at 1280 and 2560 wide (interiors also at 2048 and 4096; `A1-location` is a crop of A1, `C0-`, `C1-` and `C2-stack` are the crops for the 3D drawing). Also the logo (`logo.svg`, from L2), the tab icon and the share image (`og.jpg`, from A1) |
| `assets/video/sunset/` | V1 (hero loop) and V3–V8 (scroll journey, 24 fps, as `-sharp` and `-light` files: see "The videos of Explore"); V2a/b/c are the fly-ins to the top floor (C2), floor 1 (C1) and the ground floor (C0), 2.4 s at 60 fps, with `-rev` copies for the way back. No sound, all under 25 MB |

**The hero.** Picture, shapes and labels are one frame of 2560 × 1440, so the shapes always lie exactly on the house. On most screens it fills the screen. Where the house would come under the cards or the title, or would not fit in height, the frame moves aside or becomes a little smaller and its edges fade into the dark page; it fills the screen again as soon as a video starts.

**The plans.** A space opens on its `start` floor in `data.js`: 2B on C2, 2A on C1, 1 on C0. C1 and C2 have the same framing and fade into each other. C0 is drawn smaller: `zoom` in `data.js` says how much, so the camera seems to move back or closer. The switch and the 3D drawing always show the same floor.

**The scroll journey** (`media.journey` in `data.js`) plays V3 to V8, with a stop and a caption after each. `space` sets from which moment of a video the small label names another space. V6 starts in a warmer light than the picture before it, so it fades in over it (`fade: true`).

**The commercial space** is shown as a coffee bar, only as an example. Keep the note (`interior.note.shop`) with the picture.

**Viewing requests** go to the script behind the live list, see "The forms and the emails". Only when that doesn't work do they go to Formspree (`formEndpoint` in `config.js`), with a hidden `property: Rond-Point`, a subject in the visitor's language ("Viewing request – Rond-Point", "Aanvraag bezoek – Rond-Point" or "Demande de visite – Rond-Point"), the visitor's `language` and the chosen `space`.

## Energy certificates (EPC / PEB)

Lago Maggiore, Maison Blanche and Rond-Point show the energy certificate of each home in the table with all apartments. Lago di Como has none yet, and neither does the commercial space of Rond-Point (it shows a dash).

| | Shown | Where it comes from |
| --- | --- | --- |
| Flanders: Lago Maggiore | label, score in kWh/m², certificate number, PDF | the certificates of September 2026, valid until September 2036 |
| Wallonia: Maison Blanche | label, score in kWh/m², total in kWh per year, certificate number, PDF | the certificates of 25 April 2023, valid until 25 April 2033 |
| Wallonia: Rond-Point | the same | the certificates of 6 December 2023, valid until 6 December 2033 |

To change one, open `assets/js/data.js` of that page and edit the `epc` line of the apartment; put the new PDF in the page's `epc/` folder. Without an `epc` line nothing is shown. The label colours are in `assets/css/epc.css`, the texts are the `epc.…` keys in `assets/js/i18n/`. Copy all values exactly from the certificate.

## Publishing

Commit and push. In GitHub: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The hub is then the home page, the Lago Maggiore site lives at `/lago-maggiore/`, Lago di Como at `/lago-di-como/`, Maison Blanche at `/maison-blanche/`, Rond-Point at `/rond-point/` and S-Park at `/s-park/`.

**The address.** The website runs on GitHub Pages under its own domain, https://lysliving.be/. The file `CNAME` tells GitHub so: never delete or change it.

| Page | Full address |
| --- | --- |
| The hub | https://lysliving.be/ |
| Lago Maggiore | https://lysliving.be/lago-maggiore/ |
| Lago di Como | https://lysliving.be/lago-di-como/ |
| Maison Blanche | https://lysliving.be/maison-blanche/ |
| Rond-Point | https://lysliving.be/rond-point/ |
| S-Park | https://lysliving.be/s-park/ |

Only three lines at the top of each `index.html` use the full address, because WhatsApp, Facebook and Google need it there: the share image (`og:image`), `og:url` and the `canonical` link. All other links are relative. A new page gets its own three lines; if the domain ever changes, change them in all six files.
