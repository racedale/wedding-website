# Paper & Petals — Combined Style Guide

The unified direction: **the clean guide's colour, type and motion**, printed on **the handmade guide's paper**.

Daffodils, torn edges, drifting petals, Cormorant Garamond — and no brown anywhere. This is the version to build if you want the warmth of the alternate direction without giving up the airy spring palette.

- Rendered version: [`style-guide.html`](https://daleandlaura.wedding/style-guide.html)
- Predecessors: the clean and handmade spring guides, retained only in the local archive.
- The guest-facing site uses this direction. The guide example values are the site's real identity: Laura & Dale at the Joy Burns Center, March 13, 2027.

---

## 1. What came from where

| Element | Source | Notes |
| --- | --- | --- |
| Palette | Clean guide | Laura unchanged; Dale adds cardinal, crimson and wine UI accents |
| Typography | Clean guide + Dale alternate | Cormorant Garamond and Jost are shared; Laura uses Pinyon Script and Dale uses UnifrakturCook for accents |
| Motion | Clean guide | Reveals, petals, toast, hovers, accordion |
| Deckled edge | Handmade guide | One torn edge per card, paper-coloured |
| Linen weave | Handmade guide | Fine 4px gradients at 7% ink |
| Section band | New | Pressed petals in Laura mode; 24px black-and-white checkerboard in Dale mode |
| Gilt rule | Clean guide, refined | One inset gold hairline per card |
| Motifs | Both | Redrawn in a finer, botanical line |
| Brown | Neither | Retired entirely |

The alternate guide's **bark** is gone. Where it used a warm brown, this guide uses the clean palette's ink, fern and gold. The handmade guide itself has also been re-grounded on cream and olive rather than brown, but the combined version does not use its type or palette.

---

## 2. Principles

1. **Spring first.** The palette and type do the emotional work; paper is the finish, not the subject.
2. **Texture on the surface.** Deckle, linen, a Section band and gilt sit on backgrounds and edges. Nothing textured goes behind body copy.
3. **One handmade gesture per component.** A torn top *or* a gilt rule *or* a linen panel. Not all three.
4. **Motion like a breeze.** Slow, soft, optional, and easy to switch off.

---

## 3. Colour

Laura mode uses the original clean guide palette and Pinyon Script accents. Dale mode extends Paper & Petals with a dark palette, UnifrakturCook accent type, a black-and-white checkerboard Section band, and moonlit nighttime variants of the framed hero arch and story bouquet. Both modes keep the remaining botanical accents and spring flower palette (cooled for moonlight in the nighttime arch illustrations). No brown in either mode.

### Grounds & ink

| Token | Hex | Use |
| --- | --- | --- |
| `--ivory` | `#FBF7EF` | Page background |
| `--cream` | `#F6EEDF` | Alternating band, linen base |
| `--paper` | `#FFFDF8` | Cards, forms, torn edges |
| `--ink` | `#3C4436` | Headings and body |
| `--ink-soft` | `#666D5B` | Secondary copy |
| `--fern-deep` | `#56705F` | Buttons, footer, active states |

### Accents

| Token | Hex | Use |
| --- | --- | --- |
| `--peach` | `#F6D3B4` | Warm illustration fill |
| `--buttercup` | `#F7E08A` | Daffodil petals |
| `--coral` | `#E98C7B` | Decorative punctuation |
| `--blossom` | `#F5C6D0` | Blush, selection, petals |
| `--lilac` | `#CDBBE3` | Bookcloth |
| `--seaspray` | `#BFE0DC` | Cool accent |
| `--fern` | `#6E8E78` | Icons, focus |
| `--rose-ink` | `#9A4F57` | Eyebrows, links, script |
| `--gold` | `#C9A45C` | Hairlines, gilt rule, seal detail |

### Rules

- Body copy is ink or ink-soft on ivory or paper. Never a pastel.
- Two pastels maximum per component.
- Rose ink is the only accent safe for small text.
- The handmade guide's parchment, linen and olive are **not** part of this system. Cream and fern replace them.
- Gold is a hairline accent; it is not a fill.

### Dale mode

| Colour | Hex | Use |
| --- | --- | --- |
| Night slate | `#171D29` | Page background, navigation |
| Blue charcoal | `#202735` | Alternating bands |
| Slate paper | `#252E3D` | Cards and form surrounds |
| Frost ink | `#F4F2EF` | Headings and body |
| Mist ink | `#C5CEDC` | Secondary copy |
| Crimson | `#E8757F` | Links, eyebrows, focus and small accents |
| Cardinal | `#942C3D` | Selection and stronger decorative accents |
| Wine | `#43212B` | Tinted UI surfaces |
| Pale fern | `#A9CFC0` | Primary controls with dark labels |

The guest-facing header provides a segmented toggle between **Laura mode** (`☀️ Laura`) and **Dale mode** (`🌙 Dale`). Laura mode is the default; an explicit choice is saved in the guest's browser. Dale mode swaps the framed hero arch (`garden-arch-night.svg`) and story bouquet (`bouquet-night.svg`, tied with a crimson silk ribbon) to moonlit nighttime illustrations while keeping the remaining botanical accents (`corner-sprig.svg`, `pressed/*`), dress-code colour suggestions, and spring botanical flower colours (cooled for moonlight in the nighttime illustrations). Dale's red palette replaces UI pink roles only; semantic error colours stay distinct.

---

## 4. Typography

### Families

| Role | Family | Fallbacks | Weights |
| --- | --- | --- | --- |
| Display | **Cormorant Garamond** | Iowan Old Style, Georgia, serif | 300, 400, 500 + italic |
| Body & UI | **Jost** | Avenir Next, system-ui, sans-serif | 300, 400, 500 |
| Laura accent | **Pinyon Script** | Snell Roundhand, Apple Chancery, cursive | 400 |
| Dale accent | **UnifrakturCook** | Old English Text MT, Lucida Blackletter, serif | 700 |

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Jost:wght@300;400;500&family=Pinyon+Script&family=UnifrakturCook:wght@700&display=swap" rel="stylesheet">
```

### Scale

| Element | Size | Notes |
| --- | --- | --- |
| Hero `h1` | `clamp(3rem, 6.4vw, 5.4rem)` | Cormorant, `line-height: .94` |
| Section `h2` | `clamp(2.1rem, 4vw, 3.1rem)` | Numbered eyebrow beside it |
| Display specimen | `clamp(2.6rem, 5.2vw, 4.2rem)` | |
| Lede | `clamp(1.15rem, 1.8vw, 1.4rem)` | Cormorant *italic* |
| Body | `1.02rem / 1.75` | Jost |
| Small body | `.85 – .9rem` | Jost |
| Eyebrow | `.71rem`, tracking `.28em` | Jost 500, uppercase |
| Accent | `1.7 – 2.6rem` | Pinyon in Laura; UnifrakturCook 700 in Dale, using the same metrics |

### Rules

- **Serif is emotion.** Names, titles, dates, the ampersand.
- **Sans is information.** Navigation, buttons, labels, body copy.
- **Accent type is selective.** Use it for ampersands, signatures and captions. Never for body copy, labels or buttons.
- **UnifrakturCook belongs to Dale mode.** Cormorant Garamond and Jost remain shared.
- Use `font-variant-numeric: lining-nums tabular-nums` for anything that counts or aligns.

---

## 5. Paper & texture

Four gestures, all optional, all quiet. Each lives on a surface or an edge.

### Deckled paper

One torn edge, 16–18px tall, filled with the card's own paper colour. Square off the card's upper corners and hide its straight top border so both side borders carry directly into the tear. Use the same ink colour for the sides and the torn hairline. The path starts and ends at the same `y` so it tiles seamlessly.

```css
.deckle {
  border-color: var(--line);
  border-top-color: transparent;
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}
.deckle::before {
  content: "";
  position: absolute;
  left: -1px; right: -1px; top: -17px;
  height: 18px;
  background: var(--paper);
  border-left: 1px solid var(--line);
  border-right: 1px solid var(--line);
  mask: url("…tear mask…") repeat-x 0 0 / 160px 18px;
}
.deckle::after {
  content: "";
  position: absolute;
  left: -1px; right: -1px; top: -17px;
  height: 18px;
  background: var(--line);
  mask: url("…tear line…") repeat-x 0 0 / 160px 18px;
}
```

The `url("…")` values above stand in for inline `data:image/svg+xml` URIs, not files: the tear mask and hairline are both embedded in the stylesheet, so there is nothing extra to ship or find on disk.

Tear the top. Leave the other three edges clean. Never deckle all four.

### Woven linen

```css
.linen {
  background-color: var(--cream);
  background-image:
    repeating-linear-gradient(90deg, rgba(60,68,54,.06) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(0deg,  rgba(60,68,54,.06) 0 1px, transparent 1px 4px);
}
```

A sage variant (`--sage-tint`) exists for alternating panels. Use it once per page, never behind long copy.

### Section band

Laura's Section band is a faded, seamless tile of pressed petals:

```css
.petal-band {
  height: 96px;
  background: url("assets/img/pressed/petal-band.svg") center / 240px 96px repeat-x;
  opacity: .75;
  mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
}
```

Dale uses a crisp checkerboard in the same 96px seam:

```css
[data-mode="dale"] .petal-band {
  background: conic-gradient(#000 25%, #fff 0 50%, #000 0 75%, #fff 0)
    center / 48px 48px repeat;
  opacity: 1;
  mask-image: none;
}
```

Keep one Section band between the story and day sections. Laura's SVG is a true seamless tile: 240×96, with blossom and buttercup petals crossing each edge. Dale's 48px tile creates 24px black-and-white squares. Neither variant goes behind body copy.

### Gilt rule

The card keeps its paper hairline; a single gold line sits just inside it. It is the clean counterpoint to the torn edge:

```css
.gilt { position: relative; }
.gilt::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(201, 164, 92, .32);
  border-radius: 2px 2px 16px 16px;
  pointer-events: none;
}
```

Use a torn top **or** a gilt rule, never both on one card.

---

## 6. Motifs

Section motifs are hand-authored SVG in `assets/img/pressed/`. Redrawn for this guide with 1.1px strokes, no cartoon faces and no heavy outlines.

| Asset | Use | Frequency |
| --- | --- | --- |
| `daffodil.svg` | Hero plate, divider, motif tile | Once or twice |
| `bee.svg` | One small accent, a caption | Once |
| `books.svg` | Hero plate, registry, story | Once |
| `petal.svg` | Small accent, pressed-flower detail | Once or twice |

### Rules

- Botanical first. The daffodil is a specimen, not a mascot.
- One motif per section.
- No faces on the bee, no shadows under every object, no thick uniform outlines.
- Ornament is decorative: `aria-hidden` or empty `alt`, and behind content.
- The bookplate is an optional stamp, used at most once.

The [orange-and-white cat](assets/img/cameos/cat.svg), [blue merle dog](assets/img/cameos/dog.svg), animated [Princess Donut riding Mongo](assets/img/cameos/donut-mongo.svg) pixel-art sprite, and generic [F1-style racecar](assets/img/cameos/racecar.svg) are the intentional exception to botanical-only ornament. They are fleeting cameos, not section motifs or mascots. The racecar is [F1 Team Icon - Blank.svg](https://commons.wikimedia.org/wiki/File:F1_Team_Icon_-_Blank.svg) by AJCham2097, used unchanged under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Keep the racecar eligible in Dale mode only. Use dark ink and a light outer edge so the silhouettes read against the paper.

### Bookplate

```html
<div class="bookplate">
  <p class="hand">Ex Libris</p>
  <h3>Laura &amp; Dale</h3>
  <p>Denver · 2027</p>
</div>
```

Double-ruled, fern border, paper ground. Use on the story or registry section when a bookplate fits the content. The guest-facing story currently uses a library checkout-card timeline instead.

---

## 7. Components

### Buttons

- Pill, `--fern-deep` fill, ivory label, uppercase tracked Jost.
- Hover: darken, lift 2px, soft shadow.
- Ghost: transparent with a `--line-strong` border.
- Text: underline with offset, for tertiary actions only.

### Labels

Small pill labels in Jost 500, uppercase, `--ink-soft` text on paper. For facts such as `march 2027` or `cocktail formal`.

### Cards

Paper, hairline in `--line`, radius `4px 4px 22px 22px`, soft shadow. Add `.deckle` **or** `.gilt` for a paper edge.

### Fields

Paper ground, Jost label, fern focus ring, 10px radius. The input should look like a sheet laid on the page.

### Accordion

Single-open, 400ms grid-row expand, `aria-expanded` on the button and `aria-hidden` on the panel. The icon rotates 45° into a filled fern circle.

### Swatches

Click to copy the hex. Circular or chip-shaped, with a toast confirmation.

### Icon set

The leaf icon was redrawn for this guide: one clean outline and a single midrib.

```html
<symbol id="i-leaf" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 19.5C4.5 10.5 9.5 4.8 20 4.5c.3 10.4-6 15-15.5 15Z"/>
    <path d="M4.5 19.5c4.2-4.4 8-8.4 11.5-11.2"/>
  </g>
</symbol>
```

---

## 8. Motion

The clean guide's timings, with one addition for the guest-facing cameos.

| Interaction | Spec |
| --- | --- |
| Scroll reveal | 700ms · 18px rise · 90ms stagger, max 360ms |
| Button hover | 300ms · 2px lift · soft shadow |
| Card hover | 350ms · 3–4px lift |
| Laura mode petals / Dale mode snowflakes | 15–29s fall · 14 max · 45px drift |
| Cat, dog, or Princess Donut &amp; Mongo cameo | 7.2s cat or dog · 6.4s right-to-left Princess Donut &amp; Mongo sprint · both modes · one at a time · random 8–15s wait before the first cameo, then 30–60s after each cameo (or Konami-code mini parade when motion is enabled) |
| Racecar cameo | 2.8s crossing · Dale mode only · shares the animal scheduler and one-at-a-time limit |
| Toast | 300ms fade · visible 2.2s |
| Accordion | 400ms grid-row expand |
| Petal drift | ±40px horizontal, 280° rotation |

The guest-facing motion switch is icon-only with an accessible label and pressed state. It removes cameos and falling decorations, cancels pending cameos, and disables entrance reveals and the rotating seal. System reduced motion always takes precedence, including changes while the page is open. Changing the site mode swaps the falling decoration only when motion is allowed; it does not restart the cameo schedule. It cancels an active racecar immediately when a guest leaves Dale mode.

Cameos enter and exit fully offscreen near the bottom edge. The cat pops from the bottom-right corner; the dog and racecar cross the viewport. Keep cameos silent, click-through and hidden from assistive technology. Hiding the page cancels the pending or active cameo; returning starts a fresh random wait, not a backlog.

---

## 9. Voice

Warm, direct, first person plural. One gentle wink per page, then back to the wedding.

| | Example |
| --- | --- |
| Yes | “We can’t wait to celebrate with you.” |
| Yes | “Ceremony at four. Dinner at six. Dancing when the band says so.” |
| Once | “There will, of course, be second breakfast.” |
| No | “Join us for our special day!!!” |
| No | “We’re getting hitched 🎉” |

---

## 10. Do / don't

| Do | Don't |
| --- | --- |
| Keep the spring palette exactly as it is | Add brown, bark or sepia back in |
| Use one paper gesture per component | Deckle every card and box |
| Let the paper supply the handmade feel | Run a Section band behind body copy |
| Use one motif per section | Let a motif become a mascot |
| Reserve accent faces for ampersands, signatures and captions | Set body, UI labels or paragraphs in Pinyon or UnifrakturCook |
| Respect reduced motion and the Motion switch | Add autoplay video or competing decorative timers |
| Keep the words warmer than the ornament | Let the theme outgrow the wedding |

---

## 11. Applying it to the site

The combined guide is standalone (`assets/css/combined-guide.css`). The site copies the paper utilities into `assets/css/styles.css`, which is the single source of truth; the guide's stylesheet stays a reference for `style-guide.html` alone. The site never links it — see [`docs/adr/0003`](../docs/adr/0003-duplicate-paper-gestures-into-the-site-stylesheet.md).

What the site carries today:

1. `.deckle` on the travel and registry cards, `.linen` on the venue card, `.gilt` on the RSVP card, and the mode-specific Section band between the story and day sections. The implementation retains the `.petal-band` class. The story replaces the former bookplate with a `.checkout-card` timeline. The FAQ is deliberately left flat.
2. The refined `assets/img/pressed/` motifs where the guide names them: a daffodil in the hero, books on the story, a petal accent in the registry. The bee is deliberately unused, so no section carries two motifs.
3. Laura mode's original spring palette, Pinyon accents, drifting petals, pressed-petal Section band and daytime framed arch and bouquet illustrations; Dale mode's dark palette, UnifrakturCook accents, falling snowflakes, checkerboard Section band and moonlit nighttime arch and bouquet illustrations.
4. The redrawn leaf symbol, the finer `corner-sprig.svg`, and the L&D favicon.
5. Countdown, RSVP, FAQ and calendar behaviour untouched.

**Accepted deviations.** These are deliberate, not drift to be corrected:

| Property | Site | Guide |
| --- | --- | --- |
| Container width | 1180px | 1140px |
| Scroll reveal | 24px rise · 900ms | 18px rise · 700ms |
| Gilt hairline | reconciled to the guide | inset 6px · radius 16px · alpha .32 |

Adopt in stages: paper first, motifs second, petals last. If it starts to feel themed, remove a texture.

---

## 12. Accessibility

- Essential text meets WCAG AA contrast in both modes. Keep focus indicators and essential control boundaries at 3:1 or higher.
- Accent faces are never used for anything a guest must read to act.
- Torn edges and both Section band variants contain no content.
- The accordion and RSVP panels manage `aria-expanded`/`aria-hidden` and focus.
- Drifting petals, falling snowflakes, and cameos are decorative, `aria-hidden`, and removed under reduced motion.
- Ornament is hidden from assistive technology.
- The leaf icon is paired with text wherever it carries meaning.
