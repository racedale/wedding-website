# Laura & Dale — Wedding Website

A single-page wedding website in the **Paper & Petals** direction: daffodils, soft pastels, gilt paper rules, pressed petals, fine serifs, hand-drawn botanical illustrations, and a torn paper edge.

Built with Astro, TypeScript, and focused React islands. Astro emits complete static HTML; React hydrates only interactive regions. A Cloudflare Worker controls RSVP availability.

![Style](https://img.shields.io/badge/style-paper%20%26%20petals-E98C7B) ![Stack](https://img.shields.io/badge/stack-Astro%20%2B%20React%20%2B%20TS-56705F)

---

## What's included

- **Hero** with names, date, venue, RSVP call-to-action, and an illustrated garden arch
- **Live countdown** to the ceremony
- **Our story** with a four-milestone library checkout-card timeline
- **The day** schedule — ceremony, cocktails, dinner, dancing, all in named rooms
- **Venue & travel** with an address card, maps, parking and arrival directions, flights, transit, March weather, and high-altitude guidance
- **Dress code** guidance, plus a QR code for the shared photo album
- **Registry**, **FAQ accordion**, and a full **RSVP form**
- **Add to calendar** generates a downloadable `.ics` file
- Deckled cards, a woven linen panel, a mode-specific Section band, and gilt rules
- Mobile navigation, scroll reveals, scroll-spy nav, and two site modes: Laura mode with drifting petals, a pressed-petal Section band, and daytime garden-arch and bouquet illustrations; Dale mode with falling snowflakes, UnifrakturCook accents, a black-and-white checkerboard Section band, and moonlit nighttime garden-arch and bouquet illustrations
- Occasional cat, dog, and Princess Donut riding Mongo cameos, plus an open-wheel racecar cameo in Dale mode only, with a keyboard-accessible **Motion** switch
- Accessible form validation, focus management, reduced-motion support
- Hand-coded SVG artwork (no stock photography, no generated images)

---

## Quick start

Use Node.js 22+ and Wrangler to preview the guest-facing site with the same RSVP gate as production:

```bash
npm ci
npm run build
npx wrangler dev --port 4173
```

Open <http://localhost:4173>. RSVP is hidden until you seed and turn on the flag in the local store (see below). Do not use a plain static server to verify RSVP availability: it serves the source HTML without applying the Worker gate.

For local checks, run `npx playwright install chromium` once and then `npm test`. The test command rebuilds first, then exercises `dist/` through the Worker. To use an already installed Google Chrome, run `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm test` instead.

---

## File structure

```
wedding-website/
├── src/
│   ├── pages/
│   │   ├── index.astro         # Thin guest-facing page composition
│   │   └── style-guide.astro   # Thin rendered guide composition
│   ├── components/             # Typed React UI and interactive islands
│   ├── data/
│   │   ├── identity.ts         # Canonical identity and guide data
│   │   └── rsvp-deadline.js    # Shared RSVP cutoff instant (client + Worker)
│   ├── scripts/
│   │   ├── guest.ts            # Reveal and calendar behavior
│   │   └── toast.ts            # Shared toast announcer
│   └── worker.js               # Canonical redirect and Flagship RSVP gate
├── public/
│   ├── assets/
│   │   ├── css/
│   │   │   ├── styles.css      # Site tokens, components, paper gestures, responsive rules
│   │   │   └── combined-guide.css # Paper & Petals guide styles
│   │   └── img/
│   │       ├── garden-arch.svg # Hero illustration (Laura mode / print)
│   │       ├── garden-arch-night.svg # Hero illustration (Dale mode)
│   │       ├── bouquet.svg     # Our Story illustration (Laura mode / print)
│   │       ├── bouquet-night.svg # Our Story illustration (Dale mode)
│   │       ├── corner-sprig.svg # Decorative botanical corner
│   │       ├── favicon.svg     # L&D monogram favicon
│   │       ├── apple-touch-icon.png # 180×180 iOS home-screen icon
│   │       ├── og-card.svg/.png # Social preview card, 1200×630
│   │       ├── cameos/         # Cat, dog, Princess Donut & Mongo, and generic F1-style racecar
│   │       └── pressed/        # Refined motifs
│   ├── STYLE-GUIDE.md          # "Paper & petals" written system
│   ├── 404.html                # Branded static 404
│   └── _headers                # Deployment security and cache headers
├── dist/                       # Build-only deployable artifact (generated)
├── astro.config.mjs
├── tsconfig.json
├── GLOSSARY.md                 # Project vocabulary
├── docs/adr/                   # Architecture decisions
├── wrangler.jsonc              # Cloudflare Workers config: assets, route, compat date
├── test/                       # Worker HTTP and browser behavior checks
├── archive/                    # Local-only retired specimen and guides (ignored)
└── README.md
```

---

## Design reference

The active direction is **Paper & Petals**: the clean spring palette, typography and motion, printed on handmade paper.

- **[`STYLE-GUIDE.md`](public/STYLE-GUIDE.md)** — palette, typography, paper gestures, motifs, components, motion, voice.
- **[`style-guide.html`](https://daleandlaura.wedding/style-guide.html)** — the same direction rendered on the deployed site.

The guide and the site share one identity: **Laura & Dale** at the **Joy Burns Center**, March 13, 2027. The guide ships alongside the site but is never linked from it.

**Paper gestures.** A deckled top edge on travel and registry cards, a woven linen panel on the venue card, a mode-specific Section band between story and day, and a gilt rule on the RSVP card. Laura's band is faded pressed petals; Dale's is a crisp 24px black-and-white checkerboard. The FAQ is deliberately left flat.

**Retired directions** are kept in a local `archive/` directory, excluded from both Git and deployment.

Open the rendered guide while the server is running:

- <http://localhost:4173/style-guide.html>

---

## Make it yours

### 1. Identity, the canonical values

The page is written for **Laura & Dale**, a placeholder couple, at the **Joy Burns Center**, 2044 E. Evans Ave., Denver, CO 80208, on **March 13, 2027**.

The canonical values live in [`src/data/identity.ts`](src/data/identity.ts), and the guest page emits them on the `<body>`:

```html
<body
  data-wedding-date="2027-03-13T17:00:00-07:00"
  data-couple="Laura &amp; Dale"
  data-venue="Joy Burns Center"
  data-location="2044 E. Evans Ave., Denver, CO 80208">
```

These drive the countdown and the calendar file. Keep the date in ISO 8601 format, including the UTC offset — `-07:00` is US Mountain Standard Time, and March 13 falls before daylight saving.

**The date and time are confirmed:** a 5:00 pm ceremony on March 13, 2027, US Mountain Standard Time. The `-07:00` offset matters — a wrong one silently shifts the countdown and the calendar event by an hour.

The site is published at **`https://daleandlaura.wedding`**. Note that the domain puts Dale first while the display name and monogram stay Laura-first; that is deliberate, not a typo.

The visible guest copy is composed by `src/components/GuestPage.astro` and the focused React components; `src/pages/index.astro` is only the thin Astro route:

| What | Where |
| --- | --- |
| Page title and meta description | `src/components/GuestPage.astro` `<head>` |
| Monogram `L&D` | `.brand-mark` and `.footer-mono` |
| Names, date and venue | `.hero` and `.seal` |
| Countdown label | `Countdown.tsx` |
| Story, checkout-card timeline, signature | `#story` |
| Schedule and dress-code note | `#day` |
| Venue, address, travel | `#travel` |
| Dress code and photo QR | `#details` |
| Registry | `#registry` |
| FAQ | `GuestFaq.tsx` |
| RSVP intro and Google Forms embed | `RsvpSection.tsx` |
| Footer | `.site-footer` |

Also update the email address in the typed Identity source. The closed-state RSVP contact intentionally uses the same address.

For the favicon, edit the letters in `public/assets/img/favicon.svg`. For the social preview, edit `public/assets/img/og-card.svg` and re-export the PNG.

### 2. Copy still to be supplied

One slot is deliberately left blank rather than invented, because getting it wrong would mislead a guest:

- `[FILL: hotel block near DU]` in the travel section

Replace each marker with the real answer.

Drive and transit times are invented placeholder copy — true-shaped but not yet true. Replace them before the site is shared.

### 3. Colours and type

All design tokens are at the top of `public/assets/css/styles.css`:

```css
:root {
  --ivory: #FBF7EF;
  --blossom: #F5C6D0;
  --fern: #6E8E78;
  --ink: #3C4436;
  --serif: "Cormorant Garamond", Georgia, serif;
  --script: "Pinyon Script", cursive;
  --sans: "Jost", system-ui, sans-serif;
  /* … */
}
```

Change a token once and it updates everywhere. The full palette, type scale, and component rules are documented in [`public/STYLE-GUIDE.md`](public/STYLE-GUIDE.md).

The paper gestures — `.deckle`, `.linen`, and `.petal-band` — live in `styles.css` and are the site's single source of truth. `combined-guide.css` duplicates them for the standalone guide page; the site must never link it. See [`docs/adr/0003`](docs/adr/0003-duplicate-paper-gestures-into-the-site-stylesheet.md). The story's library checkout-card timeline is a site-specific component rather than a paper gesture.

The **Site mode** segmented toggle is available in the header on desktop and mobile. **Laura mode** is the default, regardless of system colour preference, with the original spring palette, Pinyon Script accents, drifting petals, the pressed-petal Section band, and daytime framed arch illustrations (`garden-arch.svg`, `bouquet.svg`). **Dale mode** uses dark slate paper, crimson UI accents, UnifrakturCook accents, falling snowflakes, a black-and-white checkerboard Section band, and moonlit nighttime framed arch illustrations (`garden-arch-night.svg`, `bouquet-night.svg`). Cormorant Garamond, Jost, the remaining botanical accents (`corner-sprig.svg`, `pressed/*`), and semantic error colours remain shared. An explicit choice is saved in this browser; if storage is blocked, it lasts until the page is reloaded and the site shows a notice. Both modes respect changes to the system reduced-motion preference.

The header's icon-only motion switch turns off cameos, falling petals or snowflakes, entrance reveals, and the rotating seal until the page is reloaded or the guest turns motion on again. It keeps an accessible label and pressed state, and a system reduced-motion preference always wins and takes effect immediately.

The orange-and-white cat, blue merle dog, animated Princess Donut riding Mongo pixel-art sprite, and generic F1-style racecar are the intentional exception to botanical-only ornament, not section motifs. The cat, dog, and Princess Donut & Mongo remain eligible in both modes; the racecar is eligible only in Dale mode. The site picks an eligible scene at random after an initial 8–15 second wait, then waits 30–60 seconds between subsequent cameos. Entering the Konami code while decorative motion is enabled launches a staggered mini cameo parade of the mode's eligible scenes. Once the artwork loads, the cat pops up in the bottom-right corner, the dog makes a 7.2-second left-to-right crossing, Princess Donut riding Mongo makes a 6.4-second right-to-left sprint, or the racecar makes a faster 2.8-second crossing. Switching to Laura mode cancels an active or queued racecar. If the image fails to load or the cameo ends or is cancelled, the next scene gets a fresh 30–60 second wait. Hiding the page discards any pending or active cameo or parade; the wait starts again when the guest returns.

To add another scene, put its SVG in [`public/assets/img/cameos/`](public/assets/img/cameos/) and add its basename to the scene selection in [`HeaderControls.tsx`](src/components/HeaderControls.tsx). All scenes share one scheduler.

### 4. Illustrations and photos

The site ships with hand-coded SVG illustrations. To use your own photographs:

- `garden-arch.svg` can be replaced with a portrait photo (roughly **3:4** or **4:5**). The arch frame crops with `border-radius`, so keep faces away from the top curve.
- `bouquet.svg` can be replaced with a square-ish or portrait photo.
- Keep the `width`/`height` attributes on each `<img>` and update the `alt` text.
- Photos with warm, natural light and plenty of negative space sit best in this design.

If you replace the hero illustration with a photo, you may want to soften the frame's inner outline by removing `.arch-frame::after` in the CSS.

### 5. Control RSVP availability

The Worker evaluates the boolean `rsvp-enabled` flag using the `FLAGS` binding in [`wrangler.jsonc`](wrangler.jsonc). Create the flag in the configured [Flagship app](https://developers.cloudflare.com/flagship/get-started/) with `on=true` and `off=false`. Keep `off` as the default until the Google Form is accepting responses. To show RSVP to everyone, add an unconditional rule serving `on` and enable the flag. Disable the flag to hide RSVP, including the navigation links and deadline reminders. A missing flag or evaluation failure also hides RSVP and is logged by the Worker.

For an offline local test, use the app ID from the binding configuration. These commands do not change production:

```bash
APP_ID=19736e2b-7315-4f1d-9a75-1f13cc7c865b
npx wrangler flagship flags create "$APP_ID" rsvp-enabled --rule 'serve=on' --local
npx wrangler dev --port 4173
```

In another terminal, with the same `APP_ID`, run `npx wrangler flagship flags disable "$APP_ID" rsvp-enabled --local` to hide RSVP or use `enable` to restore it. Restart the dev server if it does not pick up a local update. In production, allow up to 30 seconds for flag changes to propagate, then reload the page; already-open pages do not update in place. The guest page is not cached so an enabled response is not reused after the flag is turned off.

When RSVP is visible, `RsvpSection.tsx` embeds the public Google Form configured as `rsvpFormUrl` in `src/data/identity.ts` and offers the same responder URL in a new tab. Google Forms owns submission confirmation, edit links, response storage, and abuse controls; the site does not keep response data or show a browser-local receipt.

At the first instant on February 13, 2027 Mountain time (`2027-02-13T07:00:00Z`), the Worker removes the embed and shows an email fallback. The Google Form must also be closed manually at the same deadline, because its direct URL is outside the Worker gate. Configure the form, linked response Sheet, and both partners' editor access before launch, and record a manual reminder to stop accepting responses at 11:59:59 PM Mountain time on February 12, 2027.

The page allows `docs.google.com` in its `frame-src` directive only. If the iframe is blocked by a browser or Google configuration, guests can open the responder URL directly. Neither the external link nor the embed changes the form's source-of-truth status: the Google Forms Responses tab and linked Sheet remain authoritative.

### 6. Registry links

The registry cards link to UNRWA USA, World Central Kitchen, and station finders for PBS and NPR. Update their copy or destinations directly in `src/components/GuestPage.astro` if the couple's giving preferences change.

### 7. Add to calendar

The “Add to calendar” buttons generate an `.ics` file from the body data emitted from the typed Identity source. The event assumes a seven-hour celebration (5:00 PM to midnight); adjust `7 * 60 * 60 * 1000` in [`src/scripts/guest.ts`](src/scripts/guest.ts) if you need a different duration.

---

## Deploy

The site is hosted on **Cloudflare Workers static assets** at `https://daleandlaura.wedding`. Astro generates the explicit deployable directory `dist/`.

```bash
npm run build
VISUAL_BASELINE_REF=<known-good-commit-or-tag> npm run visual:parity
npx wrangler deploy --dry-run
npx wrangler deploy
```

The visual runner compares the guest page in both modes and the rendered guide at 390×844 and 1280×800, plus no-JavaScript and print output. A candidate cannot cut over until every comparison is at or below 0.5% changed pixels, the full test suite is green, and the exact previous Worker/configuration plus static asset set are retained together for rollback.

[`wrangler.jsonc`](wrangler.jsonc) pins the asset directory, the `ASSETS` and Flagship bindings, the `compatibility_date`, the apex and `www` custom-domain routes, branded 404 handling, and Worker-first routing. The Worker redirects `www` to the HTTPS apex, gates RSVP in the guest-facing HTML, and preserves `/api/*` as an explicit `no-store` 404.

**What ships is explicit:** Wrangler uploads only `dist/`, which Astro assembles from page source and `public/`. It excludes:

- `archive/` — the retired specimen and superseded style guides
- `.scratch/`, `docs/`, source under `src/`, and `test/` — planning, decisions, source, Worker code, and checks
- `README.md`, `GLOSSARY.md`, `AGENTS.md` — repo documentation
- Local credentials and tool state, including `.env*`, `.dev.vars*`, and `.wrangler/`

`style-guide.html` and `STYLE-GUIDE.md` do ship: the design guide is reachable but never linked from the page. Only files intentionally placed in `public/` or generated by Astro can enter the release artifact.

[`.gitignore`](.gitignore) separately keeps local planning (`.scratch/`), retired drafts (`archive/`), dependencies, and credentials out of Git. Keep API tokens in your environment or a local ignored file. The Flagship app ID in [`wrangler.jsonc`](wrangler.jsonc) identifies the app; it is not a token.

[`public/_headers`](public/_headers) supplies baseline security and cache headers for static assets. [`public/404.html`](public/404.html) is the branded response for unknown static paths.

After deployment, verify the apex page and public design guide, the permanent `www` redirect, static and API 404s, headers, and excluded paths. To recover a failed Worker version, list deployments and use `npx wrangler rollback <version-id>`, then repeat those smoke checks.

`og:image` and `og:url` are absolute and point at the live domain. Update both if the domain changes.

---

## Accessibility notes

- Skip link to main content
- Semantic landmarks, headings, and lists
- Visible `:focus-visible` styles throughout
- Form labels, inline errors, `aria-invalid`, and focus on the first invalid field
- FAQ uses `aria-expanded` and `aria-hidden`; only one panel open at a time
- Decorative illustrations are hidden from assistive technology; meaningful images have alt text
- Countdown updates are not announced every second; a static sentence describes the date
- `prefers-reduced-motion` disables cameos, reveals, petals or snowflakes, the rotating seal, and smooth scrolling
- Colour contrast targets WCAG AA for body text; decorative pastels are not used for essential copy

## Browser support

Modern evergreen browsers: Chrome, Edge, Firefox, and Safari (including iOS). The layout uses CSS Grid, `clamp()`, and `IntersectionObserver`. When JavaScript is unavailable, the page stays readable in Laura mode. The mode and motion controls, countdown, and RSVP interaction require JavaScript.

## Credits

- Typefaces: [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond), [Pinyon Script](https://fonts.google.com/specimen/Pinyon+Script), [UnifrakturCook](https://fonts.google.com/specimen/UnifrakturCook), and [Jost](https://fonts.google.com/specimen/Jost) via Google Fonts (SIL Open Font License).
- Site illustrations, monogram, and social card: hand-authored SVG for this project.
- Racecar cameo: [F1 Team Icon - Blank.svg](https://commons.wikimedia.org/wiki/File:F1_Team_Icon_-_Blank.svg) by [AJCham2097](https://commons.wikimedia.org/wiki/User:AJCham2097), used unchanged under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Inspiration: a spring-garden Pinterest board — daffodils, pastel palette cards, pressed petals, gilt invitation rules, and airy editorial layouts.

This is a personal template. Use it, change it, and make it yours.
