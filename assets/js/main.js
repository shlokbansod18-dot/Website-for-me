(function () {
  'use strict';
  var lenis = null;
  var K = window.KADAM, $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var inr = function (n) { return '₹' + n.toLocaleString('en-IN'); };
  var byId = function (id) { return K.shoes.find(function (s) { return s.id === id; }); };
  var RANGE = { women: [3, 8], men: [6, 12], junior: [1, 5] };
  var WHO = { women: 'Women', men: 'Men', junior: 'Juniors' };
  var CHART = [[1, 33, 20.5], [2, 34, 21.3], [3, 36, 22.2], [4, 37, 23], [5, 38, 23.9], [6, 39.5, 24.7], [7, 41, 25.6], [8, 42, 26.4], [9, 43, 27.3], [10, 44.5, 28.1], [11, 46, 29], [12, 47, 29.8]];

  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'style') Object.keys(props.style).forEach(function (s) { n.style.setProperty(s, props.style[s]); });
      else if (k in n) n[k] = props[k]; else n.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  }
  var checked = function (name) { var i = document.querySelector('input[name="' + name + '"]:checked'); return i && i.value; };
  var check = function (name, v) { var i = document.querySelector('input[name="' + name + '"][value="' + v + '"]'); if (i) i.checked = true; };

  /* ---------- the range ---------- */
  var prices = [], cards = [], dots = [];
  K.shoes.forEach(function (s, i) {
    var p = el('strong'), buy = el('button', { type: 'button', className: 'btn', textContent: 'Choose size', 'aria-label': 'Choose size for ' + s.name, onclick: function () { openPick(s); } });
    // Scale each name so every one spans the panel, whatever its length.
    var fs = Math.min(25, 124 / s.name.length) + 'vw';
    var card = el('article', { className: 'card', style: { '--room': s.room, '--kink': s.ink, '--fs': fs } }, [
      el('h3', { textContent: s.name }),
      el('img', { src: 'assets/img/' + s.id + '.webp', width: 1460, height: 690, loading: i ? 'lazy' : 'eager', alt: s.name + ' sneaker. ' + s.note }),
      el('div', { className: 'card-foot' }, [
        el('div', {}, [el('p', { className: 'line', textContent: s.line }), el('p', { className: 'note', textContent: s.note })]),
        el('div', { className: 'card-buy' }, [p, buy])
      ])
    ]);
    prices.push(p); cards.push(card); $('track').append(card);
    var d = el('button', { type: 'button', 'aria-label': s.name, onclick: function () { jump(i); }, style: { '--room': s.room, '--kink': s.ink } }, [el('i')]);
    dots.push(d); $('dots').append(d);
  });
  function setPrices() {
    var v = inr(checked('who') === 'junior' ? K.price.junior : K.price.adult);
    prices.forEach(function (p) { p.textContent = v; });
  }
  $('who').addEventListener('change', setPrices); setPrices();
  function mark(i) { dots.forEach(function (d, k) { d.setAttribute('aria-current', k === i); }); }
  mark(0);
  document.querySelectorAll('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { openPick(byId(b.dataset.pick), b.dataset.who); }); });

  /* ---------- size picker ---------- */
  var pick = $('pick'), current = null;
  var priceOf = function () { return current.custom ? K.price.custom : checked('pwho') === 'junior' ? K.price.junior : K.price.adult; };
  function drawSizes() {
    var r = RANGE[checked('pwho')], keep = checked('size'); $('sizes').replaceChildren();
    for (var i = r[0]; i <= r[1]; i++) $('sizes').append(el('label', {}, [el('input', { type: 'radio', name: 'size', value: String(i), checked: String(i) === keep }), el('span', { textContent: i })]));
    $('pickPrice').textContent = inr(priceOf());
  }
  function openPick(s, who, size) {
    current = s;
    pick.style.setProperty('--room', s.room);
    $('pickImg').src = s.img || 'assets/img/' + s.id + '.webp'; $('pickImg').alt = s.name + ' sneaker';
    $('pickName').textContent = s.name; $('pickNote').textContent = s.note;
    $('pickErr').textContent = ''; $('sizes').replaceChildren();
    check('pwho', who || checked('who')); check('width', 'Standard'); drawSizes();
    if (size) check('size', size);
    open(pick);
  }
  $('pickWho').addEventListener('change', drawSizes);
  $('sizes').addEventListener('change', function () { $('pickErr').textContent = ''; });
  $('pickForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var size = checked('size');
    if (!size) { $('pickErr').textContent = 'Pick a size first.'; $('sizes').querySelector('input').focus(); return; }
    var item = { name: current.name, note: current.note, room: current.room, img: current.img || 'assets/img/' + current.id + '-s.webp', who: checked('pwho'), size: size, width: checked('width'), price: priceOf(), qty: 1 };
    var key = function (b) { return [b.name, b.note, b.who, b.size, b.width].join('|'); };
    var same = bag.find(function (b) { return key(b) === key(item); });
    if (same) same.qty = Math.min(9, same.qty + 1); else bag.push(item);
    saveBag(); pick.close(); bump(); $('checkoutMsg').textContent = ''; open($('bag'));
  });
  function open(d) { if (lenis) lenis.stop(); d.showModal(); }
  function bump() { var b = $('bagOpen'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('close', function () { if (lenis && !document.querySelector('dialog[open]')) lenis.start(); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });

  /* ---------- bag ---------- */
  var bag = [];
  // Only accept saved rows that look exactly like ours. Anything else is dropped.
  try {
    bag = (JSON.parse(localStorage.getItem('kadam-bag-2')) || []).filter(function (b) {
      return b && WHO[b.who] && b.qty > 0 && b.qty < 10 && typeof b.name === 'string' && typeof b.note === 'string' &&
        [K.price.adult, K.price.junior, K.price.custom].indexOf(b.price) > -1 && /^(assets\/img\/|data:image\/webp|data:image\/png)/.test(b.img) && /^#[0-9a-f]{6}$/i.test(b.room);
    });
  } catch (e) { bag = []; }
  function saveBag() { try { localStorage.setItem('kadam-bag-2', JSON.stringify(bag)); } catch (e) { /* private mode: bag lasts for this visit */ } drawBag(); }
  function drawBag() {
    var n = 0, total = 0;
    $('bagList').replaceChildren.apply($('bagList'), bag.map(function (b, i) {
      n += b.qty; total += b.qty * b.price;
      var step = function (d) { return function () { b.qty = Math.min(9, b.qty + d); if (b.qty < 1) bag.splice(i, 1); saveBag(); }; };
      return el('li', {}, [
        el('div', { className: 'pic', style: { '--room': b.room } }, [el('img', { src: b.img, alt: '' })]),
        el('div', {}, [
          el('strong', {}, [el('span', { textContent: b.name }), el('span', { textContent: inr(b.price * b.qty) })]),
          el('small', { textContent: WHO[b.who] + ', UK ' + b.size + ', ' + String(b.width).toLowerCase() }),
          el('div', { className: 'qty' }, [
            el('button', { type: 'button', textContent: '−', 'aria-label': 'One less ' + b.name, onclick: step(-1) }), el('output', { textContent: b.qty }),
            el('button', { type: 'button', textContent: '+', 'aria-label': 'One more ' + b.name, onclick: step(1) }),
            el('button', { type: 'button', className: 'rm', textContent: 'Remove', 'aria-label': 'Remove ' + b.name, onclick: function () { bag.splice(i, 1); saveBag(); } })
          ])
        ])
      ]);
    }));
    $('bagCount').textContent = n; $('bagTotal').textContent = inr(total);
    $('bagList').hidden = $('bagFoot').hidden = !n; $('bagEmpty').hidden = !!n;
  }
  drawBag();
  $('bagOpen').addEventListener('click', function () { $('checkoutMsg').textContent = ''; open($('bag')); });
  $('checkout').addEventListener('click', function () { $('checkoutMsg').textContent = 'This is a demo shop, so checkout is switched off. Nothing has been charged.'; });

  /* ---------- phone menu ---------- */
  function menu(open) { $('nav').classList.toggle('open', open); $('menuBtn').setAttribute('aria-expanded', open); $('menuBtn').textContent = open ? 'Close' : 'Menu'; }
  $('menuBtn').addEventListener('click', function () { menu(!$('nav').classList.contains('open')); });
  $('menu').addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('nav').classList.contains('open')) { menu(false); $('menuBtn').focus(); } });

  /* ---------- size finder ---------- */
  CHART.forEach(function (r) { $('chart').append(el('tr', {}, [el('td', { textContent: r[0] }), el('td', { textContent: r[1] }), el('td', { textContent: r[2].toFixed(1) + ' cm' })])); });
  function setFit() {
    var cm = +$('cm').value, i = CHART.findIndex(function (r) { return cm <= r[2]; }), r = CHART[i];
    $('cmOut').textContent = cm.toFixed(1) + ' cm';
    [].forEach.call($('chart').children, function (n, k) { n.classList.toggle('me', k === i); });
    var who = r && Object.keys(RANGE).filter(function (w) { return r[0] >= RANGE[w][0] && r[0] <= RANGE[w][1]; }).map(function (w) { return WHO[w].toLowerCase(); });
    $('fitUk').textContent = r ? r[0] : '12+';
    $('fitOut').textContent = r ? 'EU ' + r[1] + '. We make it for ' + who.join(' and ') + '.' : 'That is longer than our biggest size, UK 12.';
  }
  $('cm').addEventListener('input', setFit); setFit();

  /* ---------- make yours: three tinted layers over one photo ---------- */
  var PARTS = [['suede', 'Suede'], ['lace', 'Leather'], ['sole', 'Sole']];
  var SW = [['Espresso', '#3E241D'], ['Cherry', '#A3182B'], ['Mango', '#EFA21F'], ['Pistachio', '#8DA877'], ['Ink', '#23407F'], ['Plum', '#56276F'], ['Blush', '#EBB6BA'], ['Chalk', '#F1ECE2']];
  var SOFT = [['Ice', '#BFD3E6'], ['Blush', '#F0BFC2'], ['Butter', '#F4D982'], ['Lilac', '#C9B3E6'], ['Mint', '#BFDCC4'], ['Olive', '#667A41'], ['Tomato', '#E2503A'], ['Chalk', '#F1ECE2']];
  var SOLES = [['Cream', '#E9E2D5'], ['White', '#FAFAF8'], ['Ice', '#C5D7E7'], ['Butter', '#F3DE9F'], ['Blush', '#F0C9CA'], ['Gum', '#B9804B'], ['Espresso', '#4A2E26'], ['Pistachio', '#A9BF94']];
  var SETS = { suede: SW, lace: SOFT, sole: SOLES }, mine = { suede: 1, lace: 3, sole: 0 };
  var cv = $('makeCanvas'), cx = cv.getContext('2d'), tmp = document.createElement('canvas'), tx = tmp.getContext('2d'), art = null;
  tmp.width = cv.width; tmp.height = cv.height;
  function mix(a, b, k) { // blend two hex colours
    var h = function (c, i) { return parseInt(c.substr(i, 2), 16); };
    return '#' + [1, 3, 5].map(function (i) { return Math.round(h(a, i) * (1 - k) + h(b, i) * k).toString(16).padStart(2, '0'); }).join('');
  }
  PARTS.forEach(function (p) {
    var set = SETS[p[0]], name = el('span', { textContent: set[mine[p[0]]][0] });
    var row = el('div', { className: 'sw' }, set.map(function (c, i) {
      return el('label', { title: c[0] }, [el('input', { type: 'radio', name: 'part-' + p[0], value: String(i), checked: mine[p[0]] === i, 'aria-label': c[0], onchange: function () { mine[p[0]] = i; name.textContent = c[0]; paint(); } }), el('i', { style: { '--c': c[1] } })]);
    }));
    $('swatches').append(el('fieldset', { className: 'part' }, [el('legend', {}, [p[1], name]), row]));
  });
  $('makePrice').textContent = inr(K.price.custom);
  function paint() {
    var su = SW[mine.suede][1], le = SOFT[mine.lace][1];
    var dark = mine.lace === 5 || mine.lace === 6;
    $('make').style.setProperty('--room', dark ? mix(le, '#ffffff', .68) : le);
    $('make').style.setProperty('--kink', mine.suede > 5 ? '#2B1712' : su);
    $('makeName').textContent = SW[mine.suede][0];
    $('makeName').style.setProperty('--n', Math.min(17, 84 / SW[mine.suede][0].length));
    cv.setAttribute('aria-label', 'Your sneaker: ' + noteOf());
    if (!art) return;
    cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(art.base, 0, 0);
    PARTS.forEach(function (p) {
      var c = SETS[p[0]][mine[p[0]]][1];
      tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height); tx.drawImage(art[p[0]], 0, 0);
      tx.globalCompositeOperation = 'multiply'; tx.fillStyle = mix(c, '#ffffff', .03); tx.fillRect(0, 0, tmp.width, tmp.height);
      tx.globalCompositeOperation = 'destination-in'; tx.drawImage(art[p[0]], 0, 0);
      cx.drawImage(tmp, 0, 0);
    });
  }
  function noteOf() { return PARTS.map(function (p) { return SETS[p[0]][mine[p[0]]][0] + ' ' + p[1].toLowerCase(); }).join(', '); }
  function loadArt() {
    var names = ['base', 'suede', 'lace', 'sole'];
    return Promise.all(names.map(function (n) {
      return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = 'assets/img/' + (n === 'base' ? n : 'part-' + n) + '.webp'; });
    })).then(function (a) { art = {}; names.forEach(function (n, i) { art[n] = a[i]; }); paint(); }).catch(function () {
      var i = new Image(); i.onload = function () { cx.drawImage(i, 0, 0); }; i.src = 'assets/img/gulkand.webp';
    });
  }
  $('makeAdd').addEventListener('click', function () {
    var img = 'assets/img/kaapi-s.webp';
    try { var o = el('canvas', { width: 520, height: 246 }); o.getContext('2d').drawImage(cv, 0, 0, 520, 246); img = o.toDataURL('image/webp', .85); } catch (e) { /* opened as a file: the browser blocks reading the canvas */ }
    openPick({ custom: true, name: 'Yours', note: noteOf(), room: $('make').style.getPropertyValue('--room'), img: img });
  });
  paint();
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); loadArt(); } }, { rootMargin: '100% 0px' }).observe($('make'));

  /* ---------- motion ---------- */
  var still = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 821px)');
  var track = $('track'), canMove = window.gsap && window.ScrollTrigger;

  function jump(i) {
    if (root.classList.contains('live') && wide.matches) {
      var r = $('range'), y = r.getBoundingClientRect().top + scrollY + (r.offsetHeight - innerHeight) * i / (cards.length - 1);
      if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo(0, y);
    } else track.scrollTo({ left: cards[i].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
  }
  // Smooth links. If the page was still settling on the way, a second hop lands it exactly.
  function glide(node, again) {
    lenis.scrollTo(node, { duration: again ? .4 : 1.5, onComplete: function () {
      if (!again && Math.abs(node.getBoundingClientRect().top) > 3) glide(node, true);
    } });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'), node = a && document.querySelector(a.getAttribute('href'));
    if (!node || !lenis || a.className === 'skip') return;
    e.preventDefault(); lenis.start(); glide(node);
    history.replaceState(null, '', a.getAttribute('href'));
    node.setAttribute('tabindex', '-1'); node.focus({ preventScroll: true });
  });
  track.addEventListener('scroll', function () { // phones swipe the row
    var mid = track.scrollLeft + track.clientWidth / 2, best = 0;
    cards.forEach(function (c, i) { if (c.offsetLeft < mid) best = i; });
    mark(best);
  }, { passive: true });

  if (!canMove) return;
  gsap.registerPlugin(ScrollTrigger);
  // Where each exploded layer sits in its 1080 x 1080 photo, and how far it moves to close up.
  var BOX = [[313, 43, 793, 129], [431, 130, 676, 337], [92, 290, 998, 592], [96, 615, 988, 729], [84, 745, 1002, 904], [81, 907, 1004, 1040]];
  var SHUT = [[0, 270], [26, 205], [0, 72], [0, -110], [0, -170], [0, -292]];
  var layer = [];
  document.querySelectorAll('#layers img').forEach(function (n) {
    var i = +n.dataset.l, b = BOX[i]; layer[i] = n;
    n.style.left = b[0] / 10.8 + '%'; n.style.top = b[1] / 10.8 + '%'; n.style.width = (b[2] - b[0]) / 10.8 + '%';
  });

  gsap.matchMedia().add({ ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 821px)' }, function (ctx) {
    if (!ctx.conditions.ok) return;
    var W = ctx.conditions.wide;
    root.classList.add('live');
    lenis = window.Lenis ? new Lenis({ lerp: .09 }) : null;
    var tick = function (t) { lenis.raf(t * 1000); };
    if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }

    /* arrival, once */
    if (scrollY < 40) {
      gsap.from('.letters i', { yPercent: 118, duration: 1.3, ease: 'expo.out', stagger: .07 });
      gsap.from('#shoebox', { yPercent: -90, rotation: -24, duration: 1.7, ease: 'expo.out', delay: .25 });
      gsap.from('#intro', { autoAlpha: 0, duration: .8, delay: 1 });
    }

    /* hero: turn, open, explain, close */
    var pct = function (v, i, axis) { return v / (axis ? BOX[i][3] - BOX[i][1] : BOX[i][2] - BOX[i][0]) * 100; };
    var shut = function (i) { return { xPercent: pct(SHUT[i][0], i, 0), yPercent: pct(SHUT[i][1], i, 1) }; };
    layer.forEach(function (n, i) { gsap.set(n, shut(i)); });
    gsap.set(layer[0], { autoAlpha: 0 }); gsap.set('#layers', { autoAlpha: 0 }); gsap.set('#side', { autoAlpha: 0 });
    var side = W ? 21 : 0, steps = gsap.utils.toArray('.parts li');
    var t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom bottom', scrub: W ? .6 : .3, invalidateOnRefresh: true } });
    t.to('#intro', { autoAlpha: 0, y: -40, duration: .45 }, .1)
      .to('.letters i', { y: function (i) { return -innerHeight * (.95 + Math.abs(2 - i) * .16); }, duration: 1.35, ease: 'power1.in' }, .15)
      .fromTo('#quarter', { rotation: 0, scale: 1, xPercent: 0, yPercent: 0 }, { rotation: 34, scale: .84, yPercent: 0, duration: 1.3, ease: 'power1.inOut', immediateRender: false }, .1)
      .to('#quarter', { autoAlpha: 0, duration: .22 }, 1.2)
      .fromTo('#side', { rotation: -9, scale: W ? 1.28 : 1.06 }, { rotation: 0, scale: W ? 1.32 : 1.08, duration: .4, ease: 'power2.out' }, 1.12)
      .to('#side', { scale: 1, duration: .26, ease: 'power1.in' }, 1.54)
      .to('#side', { autoAlpha: 1, duration: .2 }, 1.12)
      .fromTo('#shadow', { opacity: 0 }, { opacity: .8, duration: .4 }, 1.3)
      .set('#layers', { autoAlpha: 1 }, 1.78)
      .to('#side', { autoAlpha: 0, duration: .16 }, 1.8)
      .to('#shadow', { opacity: 0, duration: .3 }, 1.8)
      .to(layer[0], { autoAlpha: 1, duration: .3 }, 1.95)
      .to(layer, { xPercent: 0, yPercent: 0, duration: 1, ease: 'power2.inOut' }, 1.8)
      .to('#shoebox', { xPercent: -50 + side, yPercent: W ? -48 : -63, scale: W ? 1.06 : .86, duration: 1, ease: 'power1.inOut' }, 1.8)
      .set('.parts', { autoAlpha: 1 }, 2.4);
    steps.forEach(function (s, i) {
      var a = 2.65 + i * .62;
      t.fromTo(s, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: .16, ease: 'power2.out', immediateRender: false }, a)
        .to(layer[i], { xPercent: W ? -9 : 0, scale: 1.09, duration: .2, ease: 'power2.out' }, a)
        .to(layer.filter(function (n, k) { return k !== i; }), { opacity: .4, duration: .18 }, a)
        .to(s, { autoAlpha: 0, y: -46, duration: .14 }, a + .48)
        .to(layer[i], { xPercent: 0, scale: 1, duration: .16 }, a + .48)
        .to(layer, { opacity: 1, duration: .1 }, a + .52);
    });
    var z = 2.65 + 6 * .62 + .05;
    layer.forEach(function (n, i) { t.to(n, Object.assign({ duration: .6, ease: 'power3.in' }, shut(i)), z); });
    t.to(layer[0], { autoAlpha: 0, duration: .2 }, z + .4)
      .to('#shoebox', { xPercent: -50, yPercent: W ? -40 : -44, scale: W ? 1.25 : 1.02, duration: .6, ease: 'power2.inOut' }, z)
      .to('#side', { autoAlpha: 1, duration: .1 }, z + .56)
      .set('#layers', { autoAlpha: 0 }, z + .68)
      .to('#stage', { backgroundColor: '#2B1712', duration: .3 }, z + .5)
      .fromTo('#side', { scale: 1 }, { scale: 1.05, duration: .12, ease: 'power2.out', immediateRender: false }, z + .62)
      .to('#side', { scale: 1, duration: .3 }, z + .74)
      .fromTo('#outro', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out' }, z + .65)
      .to({}, { duration: .55 }, z + 1);

    /* the shoe leans towards the pointer at rest */
    var lean = null;
    if (W && matchMedia('(hover: hover)').matches) {
      var qx = gsap.quickTo('#shoebox', 'x', { duration: 1, ease: 'power3' }), qy = gsap.quickTo('#shoebox', 'y', { duration: 1, ease: 'power3' });
      lean = function (e) { qx((e.clientX / innerWidth - .5) * 34); qy((e.clientY / innerHeight - .5) * 26); };
      $('stage').addEventListener('pointermove', lean);
    }

    /* range: the row slides sideways while names and shoes move at their own speed */
    if (W) {
      var n = cards.length, len = function () { return innerWidth * (n - 1); };
      var h = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#range', start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true, onUpdate: function (s) { mark(Math.round(s.progress * (n - 1))); } } });
      h.to(track, { x: function () { return -len(); }, duration: n - 1 }, 0);
      cards.forEach(function (c, i) {
        var name = c.querySelector('h3'), img = c.querySelector('img');
        gsap.set(name, { yPercent: -50 }); gsap.set(img, { xPercent: -50, yPercent: -50 });
        if (i) h.fromTo(name, { xPercent: 42 }, { xPercent: 0, duration: 1 }, i - 1).fromTo(img, { x: function () { return innerWidth * .3; }, rotation: 16 }, { x: 0, rotation: 0, duration: 1 }, i - 1);
        if (i < n - 1) h.fromTo(name, { xPercent: 0 }, { xPercent: -42, duration: 1, immediateRender: false }, i).fromTo(img, { x: 0, rotation: 0 }, { x: function () { return -innerWidth * .3; }, rotation: -16, duration: 1, immediateRender: false }, i);
      });
    }

    /* photos settle inside their frames */
    gsap.utils.toArray('.ph img').forEach(function (n) { gsap.fromTo(n, { scale: 1.28, yPercent: -5 }, { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: n.parentNode, start: 'top bottom', end: 'bottom 60%', scrub: true } }); });
    gsap.fromTo('#makeCanvas', { xPercent: -26, rotation: -8 }, { xPercent: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: '#make', start: 'top 90%', end: 'top 10%', scrub: true } });
    gsap.fromTo('.foot-shoe', { yPercent: 40, rotation: 22 }, { yPercent: 0, rotation: -8, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    return function () {
      if (lean) $('stage').removeEventListener('pointermove', lean);
      if (lenis) { gsap.ticker.remove(tick); lenis.destroy(); lenis = null; }
      root.classList.remove('live');
    };
  });
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
}());
