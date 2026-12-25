# KADAM

A sneaker shop concept for ages 10 to 60. Plain HTML, CSS and JavaScript, with no build step.

## See it

    python3 -m http.server 8000

Then open http://localhost:8000. Double-clicking `index.html` also works, but shows still photos in place of the 3D shoe, because browsers block 3D files opened that way.

To put it online, upload `index.html` and the `assets` folder to any static host. Then set the full web address in the `DEPLOY STEP` tag in `index.html`.

## Change things

| What | Where |
| --- | --- |
| Shoe names, colours, prices (₹) | `assets/js/range.js` |
| Words on the page | `index.html` |
| Age advice, size chart | `assets/js/main.js` |
| Look and layout | `assets/css/style.css` |

The product photos in `assets/img` are renders of the 3D shoe. A new colour in `range.js` also needs new photos.

`assets/js/shoe3d.js` is built from `src/shoe3d.js`. Only rebuild it if you edit that file:

    npm i three@0.180 esbuild
    npx esbuild src/shoe3d.js --bundle --minify --format=iife --global-name=Shoe3D --outfile=assets/js/shoe3d.js

## Not real yet

Checkout is switched off. Prices, delivery times, returns, washing and foam details are sample copy, so replace them before selling anything.

## Credits

- 3D shoe adapted from [Materials Variants Shoe](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe), © 2021 Shopify, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Recoloured, original marks removed. Keep this credit on the site while you use the shoe.
- Anek typeface by Ek Type, SIL Open Font License (`assets/fonts/OFL.txt`).
- [three.js](https://threejs.org), MIT.
