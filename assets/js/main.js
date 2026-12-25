(function () {
  'use strict';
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

  /* ---------- tiles ---------- */
  var BIG = { anar: 1, chandi: 1, jamun: 1, gulaab: 1 };
  var prices = [];
  K.shoes.forEach(function (s) {
    var p = el('span', { className: 'p' }); prices.push(p);
    $('tiles').append(el('article', { className: 'tile' + (BIG[s.id] ? ' big' : ''), style: { '--room': s.room, '--on': s.text } }, [
      el('h3', { textContent: s.name }), el('p', { className: 'note', textContent: s.note }),
      el('div', { className: 'shot' }, [el('img', {
        loading: 'lazy', alt: s.name + ' sneaker in ' + s.note.toLowerCase(),
        srcset: 'assets/img/' + s.id + '-640.webp 640w, assets/img/' + s.id + '.webp 1000w',
        sizes: '(max-width:560px) 90vw, (max-width:1080px) 48vw, ' + (BIG[s.id] ? '46vw' : '28vw'), src: 'assets/img/' + s.id + '.webp'
      })]),
      el('div', { className: 'tile-foot' }, [p, el('button', { type: 'button', textContent: 'Choose size', 'aria-label': 'Choose size for ' + s.name, onclick: function () { openPick(s); } })])
    ]));
  });
  function setPrices() {
    var v = inr(checked('who') === 'junior' ? K.price.junior : K.price.adult);
    prices.forEach(function (p) { p.textContent = v; });
  }
  $('who').addEventListener('change', setPrices); setPrices();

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
    pick.showModal();
  }
  $('pickWho').addEventListener('change', drawSizes);
  $('sizes').addEventListener('change', function () { $('pickErr').textContent = ''; });
  $('pickForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var size = checked('size');
    if (!size) { $('pickErr').textContent = 'Pick a size first.'; $('sizes').querySelector('input').focus(); return; }
    var item = { name: current.name, note: current.note, room: current.room, img: current.img || 'assets/img/' + current.id + '-640.webp', who: checked('pwho'), size: size, width: checked('width'), price: priceOf(), qty: 1 };
    var key = function (b) { return [b.name, b.note, b.who, b.size, b.width].join('|'); };
    var same = bag.find(function (b) { return key(b) === key(item); });
    if (same) same.qty = Math.min(9, same.qty + 1); else bag.push(item);
    saveBag(); pick.close(); $('checkoutMsg').textContent = ''; $('bag').showModal();
  });
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });

  /* ---------- bag ---------- */
  var bag = [];
  // Only accept saved rows that look exactly like ours. Anything else is dropped.
  try {
    bag = (JSON.parse(localStorage.getItem('kadam-bag')) || []).filter(function (b) {
      return b && WHO[b.who] && b.qty > 0 && b.qty < 10 && typeof b.name === 'string' && typeof b.note === 'string' &&
        [K.price.adult, K.price.junior, K.price.custom].indexOf(b.price) > -1 && /^(assets\/img\/|data:image\/webp|data:image\/png)/.test(b.img) && /^#[0-9a-f]{6}$/i.test(b.room);
    });
  } catch (e) { bag = []; }
  function saveBag() { try { localStorage.setItem('kadam-bag', JSON.stringify(bag)); } catch (e) { /* private mode: bag lasts for this visit */ } drawBag(); }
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
  $('bagOpen').addEventListener('click', function () { $('checkoutMsg').textContent = ''; $('bag').showModal(); });
  $('checkout').addEventListener('click', function () { $('checkoutMsg').textContent = 'This is a demo shop, so checkout is switched off. Nothing has been charged.'; });

  /* ---------- phone menu ---------- */
  function menu(open) { $('nav').classList.toggle('open', open); $('menuBtn').setAttribute('aria-expanded', open); $('menuBtn').textContent = open ? 'Close' : 'Menu'; }
  $('menuBtn').addEventListener('click', function () { menu(!$('nav').classList.contains('open')); });
  $('menu').addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('nav').classList.contains('open')) { menu(false); $('menuBtn').focus(); } });

  /* ---------- ages ---------- */
  var LINE = ['anar', 'kesar', 'neem', 'neel', 'gulaab', 'chandi', 'jamun', 'kohl'];
  var SCALE = [.62, .68, .75, .82, .88, .94, 1, 1.02];
  var TOP = [13, 17, 24, 32, 40, 47, 54, 60];
  LINE.forEach(function (id, i) { $('line').append(el('img', { src: 'assets/img/line-' + id + '.webp', alt: '', loading: 'lazy', style: { '--s': SCALE[i] } })); });
  for (var t = 10; t <= 60; t++) $('ticks').append(el('i', { className: t % 10 ? '' : 'ten' }, t % 10 ? [] : [el('b', { textContent: t })]));
  var ADVICE = [
    [13, 'Room to grow', 'Feet can jump a size in a few months at this age. Leave a thumb’s width at the front and check again each term.', 'Light and bendy', 'Pull-tight, no knots', 'junior'],
    [17, 'School, sport, everything after', 'One pair has to do the whole day. Go up to adult sizes once you pass a UK 5.', 'Medium, quick to spring back', 'Flat laces', 'both'],
    [35, 'On your feet and on the move', 'Commutes, gym, dinner. If your shoes feel tight by evening, try wide before you try a bigger size.', 'Medium, quick to spring back', 'Flat laces', 'adult'],
    [49, 'All day, without thinking about it', 'Long hours standing ask more of the heel. This foam is a touch denser there, and feels the same up front.', 'Denser under the heel', 'Flat laces', 'adult'],
    [60, 'Steady and easy to put on', 'Feet get wider with the years, so start with wide. Stretch laces turn it into a slip-on, and the tall heel loop helps you pull it on.', 'Softest, on the widest base', 'Stretch laces, tie once', 'adult']
  ];
  function setAge() {
    var a = +$('age').value, d = ADVICE.find(function (x) { return a <= x[0]; });
    var on = TOP.findIndex(function (m) { return a <= m; });
    [].forEach.call($('line').children, function (n, i) { n.classList.toggle('on', i === on); });
    $('adAge').textContent = a; $('adFoam').textContent = d[3]; $('adLace').textContent = d[4];
    if ($('adTitle').textContent !== d[1]) { $('adTitle').textContent = d[1]; $('adText').textContent = d[2]; }
    $('adPrice').textContent = d[5] === 'both' ? inr(K.price.junior) + ' up to UK 5, then ' + inr(K.price.adult) : inr(K.price[d[5]]);
    $('age').setAttribute('aria-valuetext', a + ' years. ' + d[1]);
  }
  $('age').addEventListener('input', setAge); setAge();

  /* ---------- size finder ---------- */
  CHART.forEach(function (r) { $('chart').append(el('tr', {}, [el('td', { textContent: r[0] }), el('td', { textContent: r[1] }), el('td', { textContent: r[2].toFixed(1) + ' cm' })])); });
  function setFit() {
    var cm = +$('cm').value, i = CHART.findIndex(function (r) { return cm <= r[2]; }), r = CHART[i];
    $('cmOut').textContent = cm.toFixed(1) + ' cm';
    [].forEach.call($('chart').children, function (n, k) { n.classList.toggle('me', k === i); });
    var who = r && Object.keys(RANGE).filter(function (w) { return r[0] >= RANGE[w][0] && r[0] <= RANGE[w][1]; }).map(function (w) { return WHO[w].toLowerCase(); });
    $('fitOut').textContent = r ? 'You are a UK ' + r[0] + ', EU ' + r[1] + '. We make it for ' + who.join(' and ') + '.' : 'That is longer than our biggest size, UK 12.';
  }
  $('cm').addEventListener('input', setFit); setFit();

  /* ---------- make your own ---------- */
  var PARTS = [['knit', 'Knit'], ['bars', 'Bars'], ['sole', 'Sole'], ['trim', 'Laces and lining']];
  var SW = [['Pomegranate', '#8E0E24'], ['Indigo', '#1C3A92'], ['Leaf', '#0E5A41'], ['Plum', '#592468'], ['Saffron', '#F0730A'], ['Rose', '#EE93A3'], ['Silver', '#ECEDEF'], ['Kohl', '#1B191C']];
  var ROOM = ['anar', 'neel', 'neem', 'jamun', 'kesar', 'gulaab', 'chandi', 'kohl'];
  var mine = { knit: 2, bars: 4, sole: 6, trim: 7 };
  PARTS.forEach(function (p) {
    var name = el('span', { textContent: SW[mine[p[0]]][0] });
    var row = el('div', { className: 'sw' }, SW.map(function (c, i) {
      return el('label', { title: c[0] }, [el('input', { type: 'radio', name: 'part-' + p[0], value: String(i), checked: mine[p[0]] === i, 'aria-label': c[0], onchange: function () { mine[p[0]] = i; name.textContent = c[0]; paintMine(); } }), el('i', { style: { '--c': c[1] } })]);
    }));
    $('parts').append(el('fieldset', { className: 'part' }, [el('legend', {}, [p[1], name]), row]));
  });
  $('makePrice').textContent = inr(K.price.custom);
  var myColors = function () { var o = {}; PARTS.forEach(function (p) { o[p[0]] = SW[mine[p[0]]][1]; }); return o; };
  function paintMine(now) {
    var r = byId(ROOM[mine.knit]);
    $('make').style.setProperty('--room', r.room); $('make').style.setProperty('--on', r.text);
    if (shoe && where === 'make') { shoe.colors(myColors(), now); wake(); }
  }
  $('makeAdd').addEventListener('click', function () {
    var r = byId(ROOM[mine.knit]), img = 'assets/img/' + r.id + '.webp';
    if (shoe && where === 'make') img = snapshot();
    openPick({ custom: true, name: 'Yours', note: PARTS.map(function (p) { return SW[mine[p[0]]][0] + ' ' + p[1].toLowerCase(); }).join(', '), room: r.room, img: img });
  });

  /* ---------- 3D: one canvas, moved to whichever section is on screen ---------- */
  var shoe = null, where = null, raf = 0, last = 0, vis = { hero: true, make: false };
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = matchMedia('(max-width: 860px)');
  var hero = $('top'), stage = $('heroStage'), word = document.querySelector('.word');
  var beats = [].slice.call(document.querySelectorAll('.beat'));
  var P = 0, target = 0, turn = { y: -.55, x: .16, vy: 0, drag: false };

  // progress, rotation x y z, position x y (share of view), width (share of view)
  var WIDE = [
    [0, .1, .42, 0, 0, .03, .56], [.1, .1, .42, 0, 0, .03, .56],
    [.27, .22, -.42, .1, .27, -.02, .98], [.4, .28, -.55, .12, .27, -.02, 1],
    [.54, -.95, .5, .32, -.24, 0, .6], [.66, -1, .62, .3, -.24, 0, .6],
    [.8, .18, 2.62, 0, .22, 0, .54], [1, .2, 5.6, 0, .22, 0, .54]
  ];
  var TALL = [
    [0, .1, .42, 0, 0, .12, .88], [.1, .1, .42, 0, 0, .12, .88],
    [.27, .25, -.5, .1, .12, .16, 1.5], [.4, .3, -.62, .12, .12, .16, 1.55],
    [.54, -.95, .5, .32, 0, .16, .92], [.66, -1, .62, .3, 0, .16, .94],
    [.8, .18, 2.62, 0, 0, .16, .88], [1, .2, 5.6, 0, 0, .16, .88]
  ];
  var BANDS = [[-1, 0, .07, .13], [.2, .26, .38, .44], [.49, .55, .65, .7], [.76, .81, 2, 3]];
  var TOUR = [[0, 'anar'], [.79, 'neel'], [.86, 'neem'], [.93, 'jamun']];
  var smooth = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  var tour = '';

  function heroFrame(p) {
    var F = narrow.matches ? TALL : WIDE, i = 1;
    while (i < F.length - 1 && p > F[i][0]) i++;
    var a = F[i - 1], b = F[i], k = i === F.length - 1 ? (p - a[0]) / (b[0] - a[0]) : smooth(a[0], b[0], p);
    var v = function (n) { return a[n] + (b[n] - a[n]) * k; };
    if (shoe && where === 'hero') Object.assign(shoe.pose, { rx: v(1), ry: v(2), rz: v(3), x: v(4), y: v(5), s: narrow.matches ? v(6) : v(6) * Math.min(1, stage.clientHeight * 1.9 / stage.clientWidth) });
    word.style.opacity = 1 - smooth(.09, .2, p);
    word.style.transform = 'translateY(' + (-62 - smooth(.05, .2, p) * 22) + '%)';
    beats.forEach(function (n, j) {
      var B = BANDS[j], o = smooth(B[0], B[1], p) * (1 - smooth(B[2], B[3], p));
      if (n._o === o) return; n._o = o;
      n.style.opacity = o; n.style.visibility = o > .01 ? 'visible' : 'hidden';
      n.style.transform = 'translateY(' + (p < B[1] ? (1 - o) * 28 : (o - 1) * 28) + 'px)';
    });
    var id = TOUR.reduce(function (c, s) { return p >= s[0] ? s[1] : c; }, 'anar');
    if (id !== tour) {
      tour = id; var s = byId(id);
      hero.style.setProperty('--room', s.room); hero.style.setProperty('--on', s.text);
      if (shoe && where === 'hero') shoe.colors(s.c);
    }
  }
  function readScroll() {
    var r = hero.getBoundingClientRect(), d = r.height - innerHeight;
    target = d > 0 ? Math.max(0, Math.min(1, -r.top / d)) : 0;
    $('nav').classList.toggle('solid', r.bottom <= 80);
    if (root.classList.contains('live') && vis.hero) wake();
  }
  addEventListener('scroll', readScroll, { passive: true });

  function mount(name) {
    if (!shoe || where === name) return;
    where = name;
    var box = $(name === 'hero' ? 'heroMount' : 'makeMount');
    if (name === 'make') box.replaceChildren(shoe.canvas); else box.append(shoe.canvas);
    size();
    if (name === 'make') { shoe.colors(myColors(), true); } else shoe.colors(byId(tour || 'anar').c, true);
    wake();
  }
  function size() {
    if (!shoe || !where) return;
    var box = shoe.canvas.parentNode;
    shoe.resize(box.clientWidth, box.clientHeight, Math.min(devicePixelRatio || 1, narrow.matches ? 1.75 : 2));
    wake();
  }
  function makePose() {
    Object.assign(shoe.pose, narrow.matches ? { rx: turn.x, ry: turn.y, rz: 0, x: 0, y: -.03, s: .82 } : { rx: turn.x, ry: turn.y, rz: 0, x: -.17, y: 0, s: .5 });
  }
  function wake() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    var dt = Math.min(.05, (now - last) / 1000), go = false; last = now;
    if (vis.hero && root.classList.contains('live')) {
      P += (target - P) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - P) < .0002) P = target; else go = true;
      heroFrame(P);
    }
    if (where === 'make' && vis.make) {
      if (!turn.drag && Math.abs(turn.vy) > .02) { turn.y += turn.vy * dt; turn.vy *= Math.exp(-dt * 3); go = true; }
      makePose();
    }
    if (shoe && where && vis[where] && shoe.render(1 - Math.exp(-dt * 6))) go = true;
    if (go) raf = requestAnimationFrame(frame);
  }
  function snapshot() {
    // Draw and read in the same task, then shrink so it fits in saved storage.
    makePose(); shoe.render(1);
    var c = shoe.canvas, w = Math.min(c.width * (narrow.matches ? 1 : .6), c.height * 1.3), h = w / 1.3, sx = narrow.matches ? (c.width - w) / 2 : Math.max(0, c.width * .33 - w / 2);
    var o = el('canvas', { width: 520, height: 400 });
    o.getContext('2d').drawImage(c, sx, (c.height - h) / 2, w, h, 0, 0, 520, 400);
    return o.toDataURL('image/webp', .85);
  }

  var mk = $('makeMount'), px = 0, py = 0, pt = 0;
  mk.append(el('img', { src: 'assets/img/neem.webp', alt: '', loading: 'lazy' }));
  mk.addEventListener('pointerdown', function (e) { turn.drag = true; turn.vy = 0; px = e.clientX; py = e.clientY; pt = e.timeStamp; mk.setPointerCapture(e.pointerId); });
  mk.addEventListener('pointermove', function (e) {
    if (!turn.drag) return;
    var dx = (e.clientX - px) * .009, ms = Math.max(1, e.timeStamp - pt);
    turn.y += dx; turn.vy = Math.max(-6, Math.min(6, dx / ms * 1000));
    if (e.pointerType === 'mouse') turn.x = Math.max(-1.2, Math.min(1.4, turn.x + (e.clientY - py) * .007));
    px = e.clientX; py = e.clientY; pt = e.timeStamp; wake();
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { mk.addEventListener(n, function (e) { if (still.matches || e.timeStamp - pt > 80) turn.vy = 0; turn.drag = false; wake(); }); });
  mk.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: -.3, ArrowRight: .3 }[e.key]; if (!d) return;
    e.preventDefault(); turn.y += d; wake();
  });

  var booting = null;
  function boot() {
    return booting || (booting = new Promise(function (ok, no) {
      var s = el('script', { src: 'assets/js/shoe3d.js' }); s.onload = ok; s.onerror = no; document.head.append(s);
    }).then(function () { return window.Shoe3D.createShoe({ base: 'assets/model/' }); }).then(function (o) {
      shoe = o;
      shoe.canvas.addEventListener('webglcontextlost', function () { shoe = null; where = null; root.classList.remove('live', 'ready'); });
      place();
      requestAnimationFrame(function () { root.classList.add('ready'); });
    }).catch(function () { root.classList.remove('live'); clearHero(); }));   // still photos take over
  }
  function clearHero() {
    beats.concat(word).forEach(function (n) { n.removeAttribute('style'); n._o = null; });
    hero.removeAttribute('style'); tour = '';
  }
  function place() { if (vis.make) mount('make'); else if (vis.hero && root.classList.contains('live')) mount('hero'); }

  new IntersectionObserver(function (es) {
    es.forEach(function (e) { vis[e.target === hero ? 'hero' : 'make'] = e.isIntersecting; });
    if (vis.make) boot();
    place(); wake();
  }, { rootMargin: '20% 0px' }).observe(hero);
  var mo = new IntersectionObserver(function (es) {
    vis.make = es[0].isIntersecting; if (vis.make) boot(); place(); wake();
  }, { rootMargin: '40% 0px' });
  mo.observe($('make'));

  function mode() {
    if (still.matches || location.protocol === 'file:') { root.classList.remove('live'); clearHero(); }
    else { root.classList.add('live'); heroFrame(P); boot(); }
    readScroll(); place();
  }
  still.addEventListener('change', mode);
  addEventListener('resize', function () { size(); readScroll(); });
  document.addEventListener('visibilitychange', wake);
  paintMine(true); mode();
}());
