# The studio

Every product shot on this site is rendered here, from two inputs: the
garment geometry in `symbols.svg`, and real cloth sampled out of the
brand's own poster photography in `tex/`.

```bash
node maskgen.mjs     # geometry -> high-res layer masks (needs playwright)
python3 products.py  # masks + cloth -> ../../assets/img/shot/*.jpg
python3 plates.py    # the two real Regan cut-outs onto the same sweep
```

## How a shot is made

`maskgen.mjs` renders each garment four times in headless Chromium, once
per layer, flat white on transparent: the body, the accent panels, the
seams, and the hardware. That gives `cloth.py` clean antialiased masks at
900x1170 without needing a rasteriser installed.

`cloth.py` is a small shader:

1. **Height field.** A blurred mask gives the piece volume. Two bands of
   warped fractal noise, stretched hard along y, become hanging folds; the
   seam mask is subtracted so creases pull the surface in. The warp matters
   - without it the folds run dead straight and the cloth reads as timber.
2. **Normals** off the gradient of that field.
3. **Three lights.** Key upper-left, fill right, a rim behind for edge
   separation, plus Lambert diffuse and a Blinn-Phong lobe for sheen.
   Ambient is scaled by the dome so edges fall off.
4. **Albedo.** The colourway multiplied by real weave. The weave is the
   high-passed detail of actual fabric in the posters, so a Velora shirt is
   lit with Velora cotton rather than procedural noise.
5. **Plate.** A sweep backdrop with a light pool and vignette, the
   silhouette cast down-right at two blur radii for the shadow, a dark
   hairline at the contact edge, and film grain over everything.

Materials are presets in `MATERIALS`: fold depth, weave strength, specular
amount and exponent, sheen tint, ambient, and which weave to use. `silk`
is a tight bright lobe, `knit` is deep folds and almost no specular,
`metal` is a very tight lobe with the folds nearly off.

`products.py` holds the catalogue: one row per product, naming its symbol,
its two colours, its materials and its drape. Drape scales fold width -
drop it toward 0.4 for a shoe or a watch, keep it near 1.0 for a coat.

## Changing a colourway

Edit the row in `products.py` and re-run it. Nothing else needs to change:
the pages reference `assets/img/shot/<slug>.jpg` by name.
