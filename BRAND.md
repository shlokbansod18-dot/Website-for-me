# VELORA — Brand System

> **Note on provenance:** the colour is the brand's own, sampled directly off
> the supplied logo artwork: aubergine `#49204A` for the ground, camel
> `#C28C6A` for the ink. Everything built on top of those two (the tonal
> ladder, the type scale, the motion values) was designed for this build.
> Every value lives in `assets/css/tokens.css`, so a change is a single-file
> edit, not a rebuild.

---

## 1. Positioning

**Velora** is a small-run clothing house. Fourteen pieces a season, engineered
natural fibre, cut for drape. The design language follows from the product:
restraint, one decisive accent, and generous space.

Voice: plain, specific, slightly severe. Concrete nouns and real numbers
("148 GSM", "two hundred per run") over adjectives. Never exclamatory.

---

## 2. Colour

Two colours carry the brand, and both come from the logo. The page ground sits
a shade below the logo's own aubergine so the mark can be laid on it as a
raised surface rather than disappearing into it.

| Token | Hex | Role |
|---|---|---|
| `--plum` | `#49204A` | The logo's own aubergine |
| `--ink` | `#1E0C1F` | Base canvas, a shade below the logo |
| `--ink-900` | `#2A1029` | Raised surface, menu |
| `--ink-800` | `#351835` | Cards, media wells |
| `--ink-700` | `#4A2449` | Hairlines on dark |
| `--bone` | `#F4EDE6` | Primary type, light surfaces |
| `--bone-dim` | `#D9CCC0` | Secondary type |
| `--sand` | `#A890A2` | Captions, metadata |
| `--ember` | `#C28C6A` | **The accent** — the logo's camel |
| `--ember-lit` | `#DDA685` | Accent hover / glow |
| `--ember-ink` | `#7F5438` | The accent on linen |
| `--clay` | `#8E6349` | Gradient partner, tertiary |
| `--linen` | `#E7E0D4` | The light chapter's canvas |
| `--linen-deep` | `#D8CFC0` | Raised cards on linen |

**Rules**

- The camel is never a background for body copy, only for chips, buttons,
  the accent marquee, and single highlighted words.
- **The camel does not survive the light chapter.** On linen it reaches only
  2.4:1, so `.section--invert` swaps `--accent` for `--ember-ink` (`#7F5438`,
  5.3:1), a deeper cut of the same hue rather than a different colour.
- Components reference the functional aliases (`--fg`, `--accent`, `--rule`),
  never raw hex. Re-skinning means editing the ten values above.
- Body text on `--ink` uses `--bone` (16.1:1) or `--bone-dim` (11.8:1).
  `--sand` (6.4:1) is reserved for uppercase metadata at ≥ 12px. The camel
  reaches 6.4:1 on the dark ground.
- **One tonal break per page.** "The Cut" inverts to linen and ink. It exists
  so the dark reads as a decision rather than a default, and so the collection
  that follows lands harder. `.section--invert` redefines the whole local
  palette (`--fg`, `--rule`, `--bg-elev`), so components inside it need no
  special-casing. The nav, the chapter rail and the counter all flip to ink
  over it, by class rather than by `mix-blend-mode`, which turns ember teal
  against linen.

---

## 3. Typography

Four families, each with one job.

| Role | Family | Usage |
|---|---|---|
| Display | **Archivo** (variable, `wdth 62–125`, `wght 100–900`) | Headlines, set uppercase at `wght 800` / `wdth 112%`. The width axis is what makes it read bold and modern rather than merely heavy. |
| Accent | **Instrument Serif** *italic* | One emphasised word per headline. The serif/grotesque contrast is the whole typographic idea — use it sparingly or it stops working. |
| Body | **Inter Tight** | Paragraphs, product names, UI. |
| Mono | **Geist Mono** | Eyebrows, metadata, buttons, prices. Always uppercase, `0.14–0.22em` tracking. |

All four are **self-hosted** from `assets/fonts/` (latin + latin-ext variable
subsets). No third-party request at runtime.

**Scale** — fluid, `clamp()`-based, `--step--2` through `--step-6`, tuned
between a 380px and 1600px viewport. Headline line-height `0.86`, tracking
`-0.035em`; body `1.55` / `-0.005em`.

---

## 4. Motion

One easing curve carries the house style: `--ease-out` (`cubic-bezier(0.16, 1,
0.30, 1)`) — a fast expo-out that settles rather than bounces.

Motion here has two layers, and the difference matters.

**Fire-once primitives** play on arrival, then stop. They carry the smaller
moments.

| Primitive | Behaviour |
|---|---|
| Mask reveal | Text lines slide up from behind a clipped edge, staggered `60ms` |
| Fade-rise | Blocks rise `34px` into place, staggered `90ms` |
| Clip wipe | Media uncovers top-to-bottom |
| Scale settle | Media eases from `1.18` to `1.0` |
| Word dim | Manifesto words light up as they pass the reading line |

**Scroll-linked motion** is tied to position, so it runs backwards when the
reader does. This is what the page is actually built on, and it is what
separates it from a site that merely fades things in. One engine writes a
normalised `--p` per element and CSS does the rest in `calc()`.

| Coupling | Behaviour |
|---|---|
| Arrival | Rise and fade on an expo-out curve, `data-fx="enter"` |
| Parallax | Media drifts against scroll, depth `5–12%`, `data-fx="through"` |
| Hero exit | Scrim deepens, canvas pushes to `1.14`, the three title lines leave at different rates |
| Card stack | Sticky cards recede to `0.955` and `65%` opacity as the next slides over |
| Velocity | Media breathes on a fast flick; marquees drift with the throw |
| Rule draw | Dividers and eyebrow hairlines scale from the left as they arrive |

Durations: `0.32s` / `0.6s` / `0.95s` / `1.4s`. Nothing exceeds `1.6s`.

**Signature element.** The chapter rail: eight ticks down the right edge, the
active one drawn in ember, with a live counter above it and a hairline progress
bar across the top. It is the one piece a visitor would recognise again, and
it gives the long scroll a sense of position.

**Every one of these collapses to a static, fully visible layout under
`prefers-reduced-motion: reduce`,** including the WebGL scenes, which are
never loaded at all. The scroll engine resolves each element once and never
starts a frame loop; the sticky stack unpins into a plain column. With
JavaScript off the page is a complete static document, because every state
only JavaScript can undo sits behind a `has-js` class set before first paint.

---

## 5. The 3D objects

Two shader scenes, both hand-written GLSL over a vendored three.js.

- **Silk** (hero) — a 280×190 plane displaced by an *anisotropic* height field:
  high frequency across x, almost none across y. That asymmetry is what makes
  it read as hanging cloth instead of terrain. Ember is confined to the top of
  the elevation range and to the satin sheen along each crease.
- **Orb** (materials) — a 72-subdivision icosphere morphed by three clean
  noise octaves, lit warm with a cool fill from below.

Both cap device pixel ratio at 1.75, pause when scrolled off-screen, and fall
back to still procedural artwork if WebGL is unavailable.

---

## 6. The logo

The supplied artwork is cut into five pieces in `assets/img/`: the horizontal
lockup, the lockup with the tagline, the mark alone, the wordmark alone, and
the stacked lockup. Each is an alpha PNG keyed off the original by projecting
every pixel onto the aubergine-to-camel axis, which keeps the hairline serifs
intact and leaves no fringe.

They are painted as `mask-image` over `background-color`, never placed as an
`<img>`. One file therefore serves every context: camel in the nav, deeper
camel over the light chapter, and a soft camel glow in the footer sign-off.

**The mark never rotates, tilts or tumbles.** It appears in four places and is
still in all of them: the nav (settling by a few pixels once the page leaves
the hero), the preloader (wiping up once from its baseline), the divider
between the manifesto and the collection, and the footer sign-off, where it is
uncovered from the bottom by scroll and carries the tagline beneath it.

---

## 7. Artwork

There is no photography in this repository. Every fabric plate is generated
in-browser: an SVG turbulence field displaces a brand gradient into drape
shapes, a second softened turbulence is lit as a height field for fold relief,
and CSS adds weave and sheen on top. See `assets/css/fabric.css` and the
`<filter id="drape-*">` definitions in each page.

Swapping in real photography is a direct replacement — see the README.

### 7a. The studio

Every product on the site is a rendered photograph, made in
`tools/render/`. Two things go in: garment geometry, and real cloth.

The geometry is fourteen flats drawn as `<symbol>` paths in
`tools/render/symbols.svg`. Headless Chromium renders each one four times,
flat white on transparent, once per layer: body, accent panels, seams,
hardware. Those masks are the renderer's input, which is why no SVG
machinery ships to the browser any more.

The cloth is real. `tools/render/tex/` holds four weaves high-passed out of
the brand's own poster photography: the shirt's cotton twill and ivory
poplin, the jacket's bonded face and its canvas. Colour is thrown away and
only the weave survives, so the same fabric can carry any colourway.

`cloth.py` lights it. A blurred mask gives the piece volume; two bands of
warped fractal noise stretched along y become hanging folds; the seam mask
is subtracted so creases pull the surface in. Normals come off that height
field and meet three lights, a key upper-left, a fill from the right and a
rim behind, with a Blinn-Phong lobe for sheen. The weave multiplies the
albedo. Then a sweep backdrop, the silhouette cast down-right at two blur
radii, a dark hairline at the contact edge, and grain.

The warp on the fold noise is not optional. Without it the folds run dead
straight and every garment reads as painted timber.

Materials are presets: `silk` is a tight bright lobe, `knit` is deep folds
and almost no specular, `metal` turns the folds off and the lobe up.
`drape` scales fold width per product, near 1.0 for a coat, around 0.4 for
a shoe or a watch.

To change a colourway, edit its row in `tools/render/products.py` and
re-run. The pages reference `assets/img/shot/<slug>.jpg` by name.

### 7b. The Regan photography

Two real garments are shot, not drawn. `assets/img/regan/` holds
`shirt-hero.png` and `jacket-hero.png`, cut out of their marketing posters
by a numpy background mask, flood-filled and connected-component filtered in
ImageMagick, then eroded and feathered in PIL and quantised to 256 colours
with no dithering (87 KB and 126 KB, down from about 520 KB and 660 KB).
Quantise without dithering: a dithered gradient bands visibly on the ivory
panels.

The six colourway tiles (`shirt-1..3.jpg`, `jacket-1..3.jpg`) are not keyed.
Their backdrops are scaled per channel so every one lands on the same ivory
`#F3EEE6`, which is what a real shop does and leaves no edge artefacts.
