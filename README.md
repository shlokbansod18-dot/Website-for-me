# VELORA

A website for **Velora**, a small-run clothing house. Aubergine and camel,
editorial, built around two hand-written WebGL scenes and a scroll-linked
motion system where JavaScript writes one number per element and CSS does all
the animating.

Three pages, no build step, no runtime dependencies. Open `index.html` and it
runs.

| | |
|---|---|
| **index.html** | Eight chapters: hero with the silk shader, manifesto, collection grid, pinned horizontal lookbook, the linen cutting-room chapter, materials with the orb shader, editorial split, newsletter |
| **lookbook.html** | SS26 plates in an asymmetric editorial grid, with category filters |
| **about.html** | The atelier: process steps, partner cities, house rules |

> **On the brand values:** the palette is taken from the supplied Velora logo,
> sampled off the artwork itself: aubergine `#49204A` and camel `#C28C6A`. The
> type scale and motion values were designed for this build. Everything lives
> in **`assets/css/tokens.css`**, so a further change is a one-file edit. See
> [BRAND.md](BRAND.md) for the full rationale.

---

## Run it

```bash
# any static server; the ES modules need http(s), not file://
npx http-server -p 8000 -c-1
# → http://localhost:8000
```

## Deploy

It is a static site, so anything works. For GitHub Pages: **Settings → Pages →
Deploy from branch**, pick this branch and the root folder. No CI needed.

---

## Structure

```
index.html · lookbook.html · regan.html · lingerie.html · about.html
assets/
  css/
    tokens.css      ← colour, type scale, spacing, motion, @property layer. START HERE.
    main.css        ← reset, typography, nav, chrome, motion primitives, scroll engine
    sections.css    ← per-section layout and choreography
    fabric.css      ← procedural fabric artwork
  fonts/            ← self-hosted Archivo · Instrument Serif · Inter Tight · Geist Mono
  img/              ← the logo, keyed off its artwork into alpha masks
    regan/          ← the two real Regan products: alpha-keyed heroes + colourway tiles
    shot/           ← the rendered product photography, one jpg per colourway
  js/
    main.js         ← entry point
    smooth.js       ← inertial scroll (drives real scroll, so sticky still works)
    scrollfx.js     ← the scroll engine: writes --p, builds the chapter rail
    motion.js       ← reveals, split text, cursor, magnetic, counters, filters
    scenes.js       ← the two GLSL scenes
  vendor/           ← three.js r180 (MIT), vendored, no CDN
tools/
  render/           ← the studio: geometry + real cloth → assets/img/shot. See its README.
```

---

## How the scroll animation works

`scrollfx.js` is the only thing that reads scroll position. Once per frame it
measures every `[data-fx]` element and writes a single normalised number,
`--p` (0 to 1), onto it. It never touches `style.transform`. Every movement on
the page is then a `calc()` in CSS against that number.

`tokens.css` registers the whole number layer with `@property`, which is what
makes the arithmetic work: a registered custom property resolves as a real
number inside `calc()` instead of being pasted in as text, and `inherits:`
decides whether descendants and pseudo-elements can read it.

| Property | Inherits | What it is |
|---|---|---|
| `--p` | no | the raw progress the engine writes |
| `--q` `--e` `--ei` | yes | eased copies: expo-out for arrivals, quad-in for departures |
| `--vel` | yes | smoothed scroll velocity on `:root`, signed, clamped to ±1 |
| `--n` `--local` | no | a card's index in the sticky stack, and its own settle |

Four measuring modes, picked per element with `data-fx`:

| Mode | Progress runs from | Used for |
|---|---|---|
| `enter` | element top crossing the viewport | arrivals; tune with `data-fx-from` / `data-fx-to` |
| `through` | element centre, across the whole passage | parallax; depth set by `style="--depth:8"` |
| `cover` | top to bottom of a tall section | the sticky card stack |
| `exit` | element leaving upward | the hero's departure |

Two things ride on velocity rather than position: media breathes slightly on
fast scroll (`--vel` squared, so direction does not matter), and the marquees
drift against the flick.

### Progressive enhancement

Two gate classes keep the page honest when the engine is not running:

- **`has-js`** is set by an inline script in `<head>`, before first paint.
  Everything that only JavaScript can undo (the preloader, the reveal start
  states) is behind it, so with JavaScript off the document is simply a
  complete, fully visible page.
- **`has-fx`** is added by `main.js` only when motion is wanted. Every
  scroll-linked rule in section 8 of `main.css` sits behind it, so reduced
  motion and no-JS both get the static layout rather than elements stuck at
  `opacity: 0`.

Under `prefers-reduced-motion: reduce` the engine sets each `--p` once, adds
`.is-in`, and never starts a frame loop. The sticky card stack unpins into a
plain column, because without the settle a pinned card is just covered
mid-sentence.

### Reading chrome

A 2px progress bar across the top, a chapter rail down the right edge with a
live `03 / 08` counter, and both of them re-coloured by class (never by
`mix-blend-mode`, which turns ember teal over linen) when a light chapter is
under them. The rail is built from whatever sections carry `data-chapter`, so
adding a chapter to a page is one attribute. It steps aside when the footer
arrives.

---

## Changing things

**Colours and type.** `assets/css/tokens.css`. Components only ever reference
the functional aliases (`--fg`, `--accent`, `--rule`), so changing the palette
values re-skins all three pages. The WebGL scenes read `--ember`, `--bone` and
`--clay` from the same file at runtime.

**Swapping in real photography.** Every fabric plate is procedural SVG. To use
a real photo, replace the `.fabric` block and keep the wrapper:

```html
<div class="media" data-media-in>
  <div class="media__inner" data-fx="through" style="--depth:8">
    <img src="assets/img/drape-coat.jpg" alt="The Drape Coat in ember cupro-silk">
  </div>
</div>
```

The wrapper supplies the aspect ratio, hover scale, parallax and clip reveal,
so the motion carries over unchanged. Only `alt` is on you.

**Copy and prices.** Prices are `₹` in the markup; search `₹` to change
currency. Product names, materials and the manifesto are plain text in the HTML.

**The newsletter form** is client-side only. It validates and confirms, but
posts nowhere. Point `[data-signup]` at your provider in `motion.js`.

---

## Notes

**Accessibility.** Semantic landmarks, one `<h1>` per page, a skip link,
visible focus rings, `aria-current` on the active nav item, `aria-pressed` on
the filters, and screen-reader labels on split headlines. Every animation
collapses under `prefers-reduced-motion: reduce`, including the WebGL, which is
never even fetched, and the still fabric artwork stands in for it. Content is
fully readable with JavaScript disabled.

**Performance.** No CDN, no framework, no build. three.js (~330 KB) is loaded
lazily via dynamic `import()` only after first paint and only when a scene is
actually wanted, so it never blocks rendering. Both scenes cap DPR at 1.75 and
stop rendering when scrolled out of view. The scroll loop reads every rect
first and writes afterwards, skips elements whose progress has not moved, and
rests when nothing is animating. Fonts are subset and preloaded.

**On phones.** The pinned horizontal lookbook becomes a native swipe strip
below 760px, which saves three screens of vertical scrolling, and the sticky
card stack becomes a plain column. The chapter rail hides below 1080px.

**Security.** Every page ships a `Content-Security-Policy` meta tag with
`default-src 'self'`. Nothing is fetched off-origin (the fonts and three.js are
vendored), the one inline script is pinned by SHA-256 hash, and `form-action` is
`'none'` because the newsletter form posts nowhere. `style-src` allows inline
styles, which the scroll engine needs to write custom properties onto elements.
`frame-ancestors` cannot be set from a meta tag, so add `X-Frame-Options:
DENY` at the host if you want clickjacking protection too.

**The logo.** `assets/img/` holds the supplied logo cut into five pieces
(lockup, lockup with tagline, mark, wordmark, stacked) as alpha PNGs, keyed off
the original artwork. They are painted with `mask-image` and
`background-color`, not placed as `<img>`, so each one takes the colour of
whatever chapter it sits on: camel on aubergine, a deeper camel over the light
chapter where camel would only reach 2.4:1. Nothing about the mark ever
rotates.

**Browser support.** Any evergreen browser. Without WebGL the scenes are
replaced by still artwork; without JavaScript everything remains readable.
Browsers that do not support `@property` fall back to the static layout, since
`has-fx` arithmetic simply does not resolve.

**Licences.** three.js is MIT (`assets/vendor/THREE-LICENSE.txt`). The four
typefaces are SIL OFL 1.1 (`assets/fonts/OFL.txt`).
