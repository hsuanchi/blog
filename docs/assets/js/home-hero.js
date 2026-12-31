/* Homepage hero: what data does for an online shop. Three problems every shop has, one per card, go through the
   same three steps: 收集, 洞察, 自動化. The middle of the clock says which problem and which step it is.
   One turn of the clock is one day in a made-up shop: a dot is 15 minutes of orders, the outer ring is today and
   every ring inwards is one day back.
   There are three fixed drawings (desktop, tablet, phone) that scale with the column. The name, the tagline and
   the buttons are real HTML over the canvas: assets/css/home-hero.css places them and colours the first paint.
   A frame depends on nothing but the time, so the picture can stop, jump or change its layout at any moment. */
(() => {
  const root = document.querySelector('#maxlist-home .mh-hero');
  const canvas = root && root.querySelector('canvas');
  const g = canvas && canvas.getContext('2d');
  if (!g) return;

  // The same media queries place the HTML in home-hero.css.
  const NARROW = matchMedia('(max-width: 700px)');
  const MEDIUM = matchMedia('(max-width: 960px), (max-width: 1100px) and (orientation: portrait)');
  const CALM = matchMedia('(prefers-reduced-motion: reduce)');

  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const blend = (a, b, t) => {
    const to = channels(b);
    return `rgb(${channels(a).map((v, i) => Math.round(lerp(v, to[i], t))).join()})`;
  };

  // ---- The shop: 32 days of orders from a fixed seed, so everyone sees the same numbers ----

  // five products: price, and how many go into a large order
  const PRICE = [980, 780, 450, 680, 320];
  const BULK = [[3, 4, 5], [4, 5, 6], [6, 8, 10], [4, 5, 6], [8, 10, 12]];
  const BULK_HOURS = [7.4, 9.7, 10.9, 12.2, 13.6, 15, 16.2, 17.5, 18.9, 20.1, 21, 21.9, 22.9];
  const DAYS = 32;
  const SLOTS = 96; // quarters of an hour in a day
  const DAY_LENGTH = 20; // seconds one day takes on screen

  const random = (seed) => () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const bump = (h, middle, width) => Math.exp(-((h - middle) ** 2) / (2 * width * width));

  const days = (() => {
    const r = random(23);
    // what sells depends on the hour: coffee in the morning, candles at night
    const pick = (h, d) => {
      const weights = [
        1 + .75 * bump(h, 13.5, 3) + .3 * Math.sin(d * 1.3),
        .95 + .5 * bump(h, 10, 3) + .3 * Math.sin(d * .9 + 1),
        .65 + 1.5 * bump(h, 8.5, 2.6) + .25 * Math.sin(d * 1.7 + 2),
        .62 + 1.25 * bump(h, 21.8, 2.3) + .25 * Math.sin(d * 1.1 + 4),
        .6 + .35 * Math.sin(d * .7 + 3)
      ].map((v) => Math.max(0, v));
      let u = r() * weights.reduce((a, b) => a + b);
      for (let i = 0; i < weights.length; i++) if ((u -= weights[i]) < 0) return i;
      return 0;
    };
    return Array.from({ length: DAYS }, (_, d) => {
      const weekend = d % 7 > 4;
      const noon = .44 + r() * .25;
      const evening = .74 + r() * .3;
      const lift = d % 9 === 4 ? 1.25 : 1;
      const bulk = new Set(BULK_HOURS.map((h) => Math.floor((h + (r() - .5) * .7) * 4)));
      const orders = [];
      for (let i = 0; i < SLOTS; i++) {
        const h = (i + .5) / 4;
        const busy = clamp((noon * bump(h, 12.4, 1.35) + evening * bump(h, 21.3, 1.9) * (weekend ? .85 : 1)
          + .36 * bump(h, 16, 2.6) * (weekend ? 1.5 : 1) + .32 * bump(h, 8.8, 1.3) + .045) * lift * (.62 + r() * .7));
        for (let j = Math.round(busy * 8.6); j > 0; j--) {
          const at = (i + r()) / 4;
          const item = pick(at, d);
          const units = r() < .84 ? 1 : 2;
          orders.push({ h: at, item, units, total: PRICE[item] * units });
          r(); // keeps the sequence, and with it the numbers, the design was chosen with
        }
        if (bulk.has(i)) {
          const item = pick(h, d);
          const units = BULK[item][Math.floor(r() * 3)];
          orders.push({ h, item, units, total: PRICE[item] * units, large: true });
          r();
        }
      }
      const count = Array(SLOTS).fill(0);
      for (const order of orders) count[Math.floor(order.h * 4)]++;
      return { busy: count.map((n) => clamp(n / 9.4)) };
    });
  })();
  const day = (b) => days[((b % DAYS) + DAYS) % DAYS];
  const split = (t) => { const d = t / DAY_LENGTH; const b = Math.floor(d); return [b, (d - b) * 24]; };

  // ---- Colours ----

  const INK = '#171512';
  const CREAM = '#fff6e8';
  const PAPER = '#fffdf8';
  const FIELD = '#f9e4bb';
  const ORANGE = '#e8603c';
  const LINE = '#e4e1da';
  // dots run from a quiet quarter to a busy one, and end in the brick red of the article covers
  const ON_PAPER = {
    ground: PAPER, border: LINE, hand: ORANGE, sweep: '232,96,60', glow: .3,
    dots: ['#e8dfd2', '#d3c6b5', '#b5a592', '#a07a6c', '#f2a27b', '#ea7650', '#d4512f', '#8f4038']
  };
  const ON_FIELD = {
    ground: FIELD, hand: '#d2522e', sweep: '210,82,46', glow: .34,
    dots: ['#edd1a0', '#dfb585', '#d39265', '#e07046', '#c94d2b', '#934a42', '#692c29']
  };
  // a card on its own, and while its problem is being solved
  const REST = { ground: '#fffefa', done: INK, waiting: '#786b5b', track: '#eee6d8', fill: INK };
  const BUSY = { ground: ORANGE, line: '#fffaf1', track: '#c24a28', fill: '#fffaf1' };

  // ---- Drawing tools. All sizes are units of the current drawing ----

  const SANS = '"Noto Sans TC",sans-serif';
  let phone = false;
  let radius = 24;

  const text = (value, x, y, font, color, align = 'left') => {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'alphabetic';
    g.fillText(value, x, y);
  };
  const angle = (part) => part * TAU - Math.PI / 2;
  const box = (x, y, w, h, r) => {
    const q = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + q, y);
    g.arcTo(x + w, y, x + w, y + h, q);
    g.arcTo(x + w, y + h, x, y + h, q);
    g.arcTo(x, y + h, x, y, q);
    g.arcTo(x, y, x + w, y, q);
    g.closePath();
  };
  const ball = (x, y, r, color) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = color; g.fill(); };
  const within = (x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(); g.restore(); };
  // borderFrom: the left part of a tile that goes without its hairline
  const tile = ([x, y, w, h], { ground, border }, draw, borderFrom = 0) => {
    g.save();
    g.translate(x, y);
    box(.5, .5, w - 1, h - 1, radius);
    g.fillStyle = ground;
    g.fill();
    if (border) within(borderFrom, 0, w - borderFrom, h, () => { box(.5, .5, w - 1, h - 1, radius); g.strokeStyle = border; g.lineWidth = 1; g.stroke(); });
    box(.5, .5, w - 1, h - 1, radius);
    g.clip();
    draw(w, h);
    g.restore();
  };

  const shades = (look) => look.shades || (look.shades = Array.from({ length: 65 }, (_, i) => {
    const u = clamp(i / 64 * 1.1) * (look.dots.length - 1);
    const k = Math.min(look.dots.length - 2, Math.floor(u));
    return blend(look.dots[k], look.dots[k + 1], u - k);
  }));

  // the dotted clock; view is the part of the drawing that shows [x0, y0, x1, y1]
  const clock = ({ cx, cy, outer, inner, rings }, look, t, [x0, y0, x1, y1]) => {
    const [b, h] = split(t);
    const part = h / 24;
    const hand = angle(part);
    const turn = ease(clamp(part / .06)); // after midnight yesterday steps one ring inwards
    const gap = (outer - inner) / rings;
    const unit = gap / 13.8;
    const colors = shades(look);
    if (g.createConicGradient) {
      const sweep = g.createConicGradient(hand - TAU * .17, cx, cy);
      sweep.addColorStop(0, `rgba(${look.sweep},0)`);
      sweep.addColorStop(.168, `rgba(${look.sweep},${look.glow})`);
      sweep.addColorStop(.1701, `rgba(${look.sweep},0)`);
      sweep.addColorStop(1, `rgba(${look.sweep},0)`);
      g.fillStyle = sweep;
      g.beginPath();
      g.arc(cx, cy, outer, 0, TAU);
      g.arc(cx, cy, inner - 8 * unit, 0, TAU, true);
      g.fill();
    }
    for (let k = 0; k <= rings; k++) {
      const { busy } = day(b - k);
      const place = k ? k - 1 + turn : 0;
      if (place > rings - .02) continue;
      const r = outer - gap * .5 - place * gap;
      const limit = TAU * r / SLOTS * .6;
      const fade = 1 - clamp((place - rings * .45) / (rings * .55)) * .66;
      for (let i = 0; i < SLOTS; i++) {
        if (!k && i / SLOTS > part) continue;
        const a = angle((i + .5) / SLOTS);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (x < x0 - 9 || y < y0 - 9 || x > x1 + 9 || y > y1 + 9) continue;
        const lag = k ? 9 : (part - i / SLOTS) * DAY_LENGTH; // today's dots pop up behind the hand
        const pop = lag < .7 ? 1 + 1.1 * Math.pow(1 - lag / .7, 2) : 1;
        const lit = k ? Math.max(0, 1 - ((part - i / SLOTS) % 1 + 1) % 1 * 16) : 0; // the hand lights up the days before
        g.globalAlpha = k ? Math.min(1, fade + lit * .4) : 1;
        ball(x, y, Math.min((1.05 + busy[i] * 5.9) * (.42 + .58 * r / outer) * unit, limit) * pop * (1 + lit * .22), colors[Math.round(busy[i] * 64)]);
      }
    }
    g.globalAlpha = 1;
    const cos = Math.cos(hand);
    const sin = Math.sin(hand);
    g.strokeStyle = look.hand;
    g.lineWidth = phone ? 2.2 : 2.8;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx + cos * (inner - 8 * unit), cy + sin * (inner - 8 * unit));
    g.lineTo(cx + cos * (outer + 4), cy + sin * (outer + 4));
    g.stroke();
  };

  // ---- The story: every problem takes three steps, and the three problems follow each other ----

  const STEPS = ['收集', '洞察', '自動化'];
  const PROBLEMS = [
    { name: '購物車沒結帳', middle: ['購物車', '沒結帳'], steps: ['記下誰放了沒買', '多半是晚上走掉', '隔天早上自動提醒'] },
    { name: '商品快賣完', middle: ['商品', '快賣完'], steps: ['每小時記一次庫存', '托特包只夠賣 3 天', '自動通知補貨'] },
    { name: '熟客沒回來', middle: ['熟客', '沒回來'], steps: ['記下上次哪天買', '超過 30 天難回來', '第 25 天自動送券'] }
  ];
  const STARTS = [0, 3.1, 6.7]; // seconds after which each step begins
  const TURN = 32 / 3; // seconds for one problem; the whole story fits a whole number of 32-day rounds
  const FIRST = 9; // the moment the first problem begins

  const story = (t) => {
    const round = Math.floor((t - FIRST) / TURN);
    const since = t - FIRST - round * TURN;
    const step = since >= STARTS[2] ? 2 : since >= STARTS[1] ? 1 : 0;
    return {
      active: (round % 3 + 3) % 3, since, step, stepSince: since - STARTS[step],
      part: STARTS.map((from, i) => clamp((since - from) / ((STARTS[i + 1] || TURN) - from))),
      out: clamp((TURN - since) / .3) // fades before the next problem
    };
  };

  // three arcs around the middle, one per step
  const progress = ({ cx, cy, inner }, { part, out }) => {
    const r = inner - (phone ? 2 : 3);
    const arc = (from, length, color) => { g.strokeStyle = color; g.beginPath(); g.arc(cx, cy, r, from, from + length); g.stroke(); };
    g.lineCap = 'round';
    g.lineWidth = phone ? 4 : 6;
    part.forEach((p, i) => {
      const from = angle(i / 3) + .06;
      const full = TAU / 3 - .12;
      arc(from, full, '#eee6d8');
      if (p <= 0) return;
      g.globalAlpha = out;
      arc(from, full * Math.max(.02, p), ORANGE);
      g.globalAlpha = 1;
    });
  };
  const middle = ({ cx, cy, inner }, { active, step, since, stepSince, out }) => {
    const u = inner / 92;
    const large = phone ? 20 : 31 * u;
    const say = (value, y, font, color) => text(value, cx, cy + y, font, color, 'center');
    g.globalAlpha = Math.min(clamp(since / .3), out);
    say(PROBLEMS[active].middle[0], phone ? -9 : -16 * u, `900 ${large}px ${SANS}`, INK);
    say(PROBLEMS[active].middle[1], phone ? 14 : 20 * u, `900 ${large}px ${SANS}`, INK);
    g.globalAlpha = Math.min(clamp(stepSince / .25), out);
    say(STEPS[step] + '中', phone ? 34 : 50 * u, `700 ${phone ? 12 : Math.max(14, 16 * u)}px ${SANS}`, '#c9451e');
    g.globalAlpha = 1;
  };

  const check = (x, y) => {
    ball(x, y, 12, INK);
    g.strokeStyle = CREAM;
    g.lineWidth = 2.2;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(x - 4.6, y + .4);
    g.lineTo(x - 1.4, y + 3.6);
    g.lineTo(x + 4.8, y - 3.4);
    g.stroke();
  };
  const card = (place, i, now) => {
    const { name, steps } = PROBLEMS[i];
    const on = i === now.active;
    const done = i < now.active;
    const heat = on ? clamp(now.since / .25) * now.out : 0;
    const look = on ? BUSY : REST;
    const line = on ? steps[now.step] : done ? steps[2] : '排隊中';
    const color = on ? BUSY.line : done ? REST.done : REST.waiting;
    const shown = on ? clamp(now.stepSince / .25) * now.out : 1;
    tile(place, { ground: blend(REST.ground, ORANGE, heat), border: heat > .5 ? '' : LINE }, (w, h) => {
      if (phone) { // one row, with a dot per step
        const y = h / 2 + 5;
        text(name, 16, y, `700 14.5px ${SANS}`, INK);
        g.globalAlpha = shown;
        text(line, 122, y, `${on ? 700 : 500} 14px ${SANS}`, color);
        g.globalAlpha = 1;
        STEPS.forEach((_, j) => ball(w - 54 + j * 13, h / 2, 4, done || (on && j <= now.step) ? look.fill : on ? look.track : '#e4d8c4'));
        return;
      }
      const top = (h - 160) / 2;
      text(name, 24, top + 42, `700 18px ${SANS}`, INK);
      if (done) check(w - 36, top + 36);
      g.globalAlpha = shown;
      text(line, 24, top + 74, `${on ? 700 : 500} ${on ? 18 : 15.5}px ${SANS}`, color);
      g.globalAlpha = 1;
      STEPS.forEach((step, j) => {
        const x = 24 + j * 65;
        const p = done ? 1 : on ? now.part[j] : 0;
        const bar = (width, fill) => { box(x, top + 106, width, 7, 3.5); g.fillStyle = fill; g.fill(); };
        bar(59, look.track);
        if (p > 0) bar(59 * p, look.fill);
        text(step, x, top + 136, `${on && j === now.step ? 700 : 500} 13.5px ${SANS}`, on || done ? INK : REST.waiting);
      });
    });
  };

  // ---- The three drawings. Up to `edge` the sheet is the butter yellow field, beyond it white ----

  const sheet = ({ size: [W, H], face, cards, edge = 0, margin = 8, radius = 24, phone = false }) => ({
    size: [W, H], radius, phone,
    frame(t) {
      const now = story(t);
      // a clear margin keeps the dots away from the cards
      const clear = (ground) => cards.forEach(([x, y, w, h]) => { box(x - margin, y - margin, w + margin * 2, h + margin * 2, radius + margin); g.fillStyle = ground; g.fill(); });
      tile([0, 0, W, H], ON_PAPER, () => {
        clock(face, ON_PAPER, t, [edge, 0, W, H]);
        clear(PAPER);
        if (edge) within(0, 0, edge, H, () => {
          g.fillStyle = FIELD;
          g.fillRect(0, 0, edge, H);
          clock(face, ON_FIELD, t, [0, 0, edge, H]);
          clear(FIELD);
        });
        progress(face, now);
        middle(face, now);
        cards.forEach((place, i) => card(place, i, now));
      }, edge);
    }
  });
  const desktop = () => sheet({
    size: [1268, 528], edge: 640, face: { cx: 802, cy: 264, outer: 302, inner: 92, rings: 15 },
    cards: [16, 184, 352].map((y) => [1014, y, 238, 160])
  });
  const tablet = () => sheet({
    size: [760, 624], edge: 503, face: { cx: 592, cy: 206, outer: 222, inner: 78, rings: 10 },
    cards: [17, 263, 509].map((x) => [x, 431, 234, 176])
  });
  const phoneSheet = () => sheet({
    size: [358, 660], face: { cx: 179, cy: 334.5, outer: 138, inner: 58, rings: 9 },
    cards: [480, 540, 600].map((y) => [10, y, 338, 50]), margin: 0, radius: 19, phone: true
  });

  // ---- Running it ----

  const DRAWINGS = { phone: phoneSheet(), tablet: tablet(), desktop: desktop() };
  const at = (seconds) => 704 + FIRST + seconds; // seconds into the story, some weeks after the first order
  const button = root.querySelector('.mh-hero-pause');
  const STILL = 30; // the last problem being solved: the most telling moment for a picture that stands still
  let drawing = null;
  let width = 0;
  let height = 0;
  let density = 0;
  let now = at(CALM.matches ? STILL : .3);
  let origin = 0;
  let request = 0;
  let running = false;
  let visible = true;
  let held = CALM.matches;
  let cost = 0;
  let skip = false;

  const draw = () => {
    if (!width) return;
    const scale = density * width / drawing.size[0];
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, ...drawing.size);
    drawing.frame(now);
  };
  const tick = (stamp) => {
    if (!running) return;
    request = requestAnimationFrame(tick);
    // where drawing is slow every second frame is left out, so that the page itself stays quick
    if (cost > 9 && (skip = !skip)) return;
    now = (stamp - origin) / 1000;
    const begun = performance.now();
    draw();
    cost += (performance.now() - begun - cost) * .08;
  };
  const sync = () => {
    const run = !held && visible && !document.hidden;
    if (run !== running) {
      running = run;
      cancelAnimationFrame(request);
      if (run) { origin = performance.now() - now * 1000; request = requestAnimationFrame(tick); }
    }
    if (!button) return;
    button.hidden = false;
    button.dataset.state = held ? 'paused' : 'playing';
    button.setAttribute('aria-label', held ? '播放動畫' : '暫停動畫');
  };
  const fit = () => {
    const next = DRAWINGS[NARROW.matches ? 'phone' : MEDIUM.matches ? 'tablet' : 'desktop'];
    const size = [root.clientWidth, root.clientHeight, Math.min(3, window.devicePixelRatio || 1)];
    if (next === drawing && size[0] === width && size[1] === height && size[2] === density) return;
    if (next !== drawing) {
      drawing = next;
      ({ radius, phone } = drawing);
    }
    [width, height, density] = size;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    draw();
    root.dataset.drawn = '';
  };
  const hold = (value) => { held = value; sync(); };

  if (button) button.addEventListener('click', () => hold(!held));
  CALM.addEventListener('change', () => { if (CALM.matches) now = at(STILL); hold(CALM.matches); draw(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; sync(); }).observe(root);
  new ResizeObserver(fit).observe(root);
  for (const query of [NARROW, MEDIUM]) query.addEventListener('change', fit);
  // for tests and screenshots
  root.hero = { hold, seek(seconds) { hold(true); now = at(seconds); draw(); }, get time() { return now; } };
  fit();
  sync();

  // the canvas asks for its own characters: the page alone would not load all of them
  const used = '中排隊' + STEPS.join('') + PROBLEMS.flatMap(({ name, steps }) => [name, ...steps]).join('');
  const fonts = ['500 14px "Noto Sans TC"', '700 16px "Noto Sans TC"', '900 31px "Noto Sans TC"'];
  if (document.fonts) Promise.all(fonts.map((font) => document.fonts.load(font, used).catch(() => {}))).then(() => { draw(); root.dataset.ready = ''; });
})();
