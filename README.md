# Kadam

A one-page site for Kadam, a made-up sneaker brand for ages 10 to 60. Plain HTML, CSS and JavaScript, with no build step.

## See it

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Change it

- **Names, prices and colours:** `assets/js/range.js`. Prices are in rupees: adults ₹8,999, juniors ₹5,999, your own design ₹10,499.
- **Words on the page:** `index.html`
- **Look:** `assets/css/style.css`
- **Scrolling, bag, sizes and the shoe designer:** `assets/js/main.js`
- **Photos:** `assets/img`. Each shoe has a large file (`pista.webp`) and a small one (`pista-s.webp`).

## Before selling for real

- Checkout is switched off. It needs a payment provider and a server that checks prices.
- Delivery, returns and size details are samples. Replace them with your own.
- The shoes and photos were made with AI image tools. Use photos of the real product.
- Check that the name "Kadam" is free to use as a trademark.
- Give `og:image` in `index.html` a full web address once the site has a domain.

## Credits

- Scrolling: [GSAP](https://gsap.com) (GSAP standard licence) and [Lenis](https://github.com/darkroomengineering/lenis) (MIT)
- Typefaces: Mona Sans and Anek, both under the SIL Open Font Licence. Licence texts are in `assets/fonts`.
