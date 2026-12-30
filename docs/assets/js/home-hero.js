/* Homepage hero: one turn of the clock is one day in a made-up shop, and that day runs the whole picture.
   A dot is 15 minutes of orders. The outer ring is today and every ring inwards is one day back. All cards read
   the same orders, so the count, the revenue, the ranking and the large orders always agree.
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
  const spring = (t, damping, speed) => {
    if (t <= 0) return 0;
    const d = speed * Math.sqrt(1 - damping * damping);
    return 1 - Math.exp(-damping * speed * t) * (Math.cos(d * t) + damping * speed / d * Math.sin(d * t));
  };
  const amount = (n) => Math.round(n).toLocaleString('en-US');
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const faded = (hex, a) => `rgba(${channels(hex).join()},${a})`;
  const blend = (a, b, t) => {
    const to = channels(b);
    return `rgb(${channels(a).map((v, i) => Math.round(lerp(v, to[i], t))).join()})`;
  };

  // ---- The shop: 32 days of orders from a fixed seed, so everyone sees the same numbers ----

  const GOODS = ['帆布托特包', '保溫杯', '濾掛咖啡', '香氛蠟燭', '羊毛襪'];
  const PRICE = [980, 780, 450, 680, 320];
  const BULK = [[3, 4, 5], [4, 5, 6], [6, 8, 10], [4, 5, 6], [8, 10, 12]];
  const BULK_HOURS = [7.4, 9.7, 10.9, 12.2, 13.6, 15, 16.2, 17.5, 18.9, 20.1, 21, 21.9, 22.9];
  const DAYS = 32;
  const SLOTS = 96; // quarters of an hour in a day
  const DAY_LENGTH = 15; // seconds one day takes on screen
  const REPORT_HOUR = 9;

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
      orders.sort((a, b) => a.h - b.h);
      const money = [0]; // revenue after each order
      const raw = Array(SLOTS).fill(0);
      const count = Array(SLOTS).fill(0);
      const sold = Array.from({ length: SLOTS + 1 }, () => GOODS.map(() => 0)); // units sold before each slot
      for (const order of orders) {
        const slot = Math.floor(order.h * 4);
        money.push(money[money.length - 1] + order.total);
        raw[slot] += order.total;
        count[slot]++;
        sold[slot + 1][order.item] += order.units;
      }
      for (let i = 1; i <= SLOTS; i++) GOODS.forEach((_, p) => { sold[i][p] += sold[i - 1][p]; });
      const curve = raw.map((_, i) => {
        let sum = 0;
        let weight = 0;
        for (let j = -5; j <= 5; j++) {
          if (raw[i + j] === undefined) continue;
          const w = 1 - Math.abs(j) / 6;
          sum += raw[i + j] * w;
          weight += w;
        }
        return sum / weight;
      });
      return { orders, money, sold, curve, busy: count.map((n) => clamp(n / 9.4)), large: orders.filter((order) => order.large) };
    });
  })();
  const day = (b) => days[((b % DAYS) + DAYS) % DAYS];
  const split = (t) => { const d = t / DAY_LENGTH; const b = Math.floor(d); return [b, (d - b) * 24]; };
  // orders and revenue of a day up to an hour
  const until = (b, h) => {
    const { orders, money } = day(b);
    let low = 0;
    let high = orders.length;
    while (low < high) { const middle = low + high >> 1; if (orders[middle].h <= h) low = middle + 1; else high = middle; }
    return [low, money[low]];
  };
  // units per product in the last 24 hours
  const lastDay = (t) => {
    const [b, h] = split(t);
    const x = Math.min(SLOTS - .001, h * 4);
    const i = Math.floor(x);
    const at = ({ sold }, p) => lerp(sold[i][p], sold[i + 1][p], x - i);
    return GOODS.map((_, p) => at(day(b), p) + day(b - 1).sold[SLOTS][p] - at(day(b - 1), p));
  };
  const bestSeller = Math.max(...days.flatMap((_, b) => Array.from({ length: 12 }, (_, i) => Math.max(...lastDay((b + i / 12) * DAY_LENGTH)))));
  const bestQuarter = Math.max(...days.flatMap(({ curve }) => curve));
  // ranks averaged over a short while, so two products glide past each other instead of jumping
  const ranks = (t) => {
    const sums = GOODS.map(() => 0);
    let weight = 0;
    for (let k = -8; k <= 8; k++) {
      const w = 1 - Math.abs(k) / 9;
      const units = lastDay(t + k * .032);
      weight += w;
      units.forEach((v, i) => units.forEach((other, j) => { if (other > v || (other === v && j < i)) sums[i] += w; }));
    }
    return sums.map((v) => v / weight);
  };
  // large orders, newest first; age is in seconds on screen
  const largeOrders = (t) => {
    const [b, h] = split(t);
    return [b, b - 1, b - 2].flatMap((d) => day(d).large.slice().reverse()
      .map((order) => ({ ...order, age: (b - d + (h - order.h) / 24) * DAY_LENGTH })).filter((order) => order.age >= 0));
  };

  // ---- Colours ----

  const INK = '#171512';
  const CREAM = '#fff6e8';
  const PAPER = '#fffdf8';
  const FIELD = '#f9e4bb';
  const ORANGE = '#e8603c';
  const LINE = '#e4e1da';
  const PRODUCTS = [ORANGE, '#2a211b', '#f2a27b', '#935250', '#cdb898'];
  // dots run from a quiet quarter to a busy one, and end in the brick red of the article covers
  const ON_PAPER = {
    ground: PAPER, border: LINE, count: INK, time: '#c9451e', label: '#6b5f53', hour: '#7a6d58', hand: ORANGE, sweep: '232,96,60', glow: .3,
    dots: ['#e8dfd2', '#d3c6b5', '#b5a592', '#a07a6c', '#f2a27b', '#ea7650', '#d4512f', '#8f4038']
  };
  const ON_FIELD = {
    ground: FIELD, hand: '#d2522e', sweep: '210,82,46', glow: .34,
    dots: ['#edd1a0', '#dfb585', '#d39265', '#e07046', '#c94d2b', '#934a42', '#692c29']
  };
  const REVENUE = { ground: ORANGE, label: INK, number: '#fffaf1', line: CREAM, area: '150,40,8' };
  const ORDERS = { ground: '#fffefa', border: LINE, rule: '#efebe2' };
  const RANKING = { ground: '#fffefa', border: LINE, label: '#6a5e50' };
  const REPORT_BUTTER = { ground: '#fdf4de', badge: INK, label: '#6a5334', track: '#ead6ab' };
  const REPORT_PEACH = { ground: '#fcd9c8', badge: INK, label: '#6a4636', track: '#f0b99f' };

  // ---- Drawing tools. All sizes are units of the current drawing ----

  const SANS = '"Noto Sans TC",sans-serif';
  const LATIN = '"Inter Tight","Noto Sans TC",sans-serif';
  const FLIGHT = .55; // seconds a dot needs from the clock to a card
  let phone = false;
  let pad = 24;
  let radius = 24;
  let report = REPORT_BUTTER;

  const text = (value, x, y, font, color, align = 'left') => {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'alphabetic';
    g.fillText(value, x, y);
  };
  const title = (value, color) => text(value, pad, pad + 13, `700 ${phone ? 14.5 : 16.5}px ${SANS}`, color);
  const clockTime = (h) => [h, h % 1 * 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':');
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
  const clockFace = ({ cx, cy, inner }, look, t) => {
    const [b, h] = split(t);
    const u = inner / 84;
    const up = phone ? -4 * u : 0;
    const line = (value, y, font, color) => text(value, cx, cy + y, font, color, 'center');
    for (const hour of [0, 6, 12, 18]) {
      const r = inner - (phone ? 12 : 16) * Math.min(1.1, u);
      text(String(hour), cx + Math.cos(angle(hour / 24)) * r, cy + Math.sin(angle(hour / 24)) * r + 4.5, `600 ${phone ? 10.5 : 12}px ${LATIN}`, look.hour, 'center');
    }
    line(clockTime(h), (phone ? -22 : -28) * u + up, `700 ${(phone ? 16 : 15) * u}px ${LATIN}`, look.time);
    line(amount(until(b, h)[0]), 14 * u + up, `700 ${(phone ? 44 : 46) * u}px ${LATIN}`, look.count);
    line('今天的訂單', (phone ? 33 : 36) * u + up, `500 ${Math.max(11.5, (phone ? 13 : 13.5) * u)}px ${SANS}`, look.label);
    if (phone) line('示範數據', 50 * u + up, `400 10.5px ${SANS}`, look.label);
  };

  // ---- The cards ----

  const trace = (curve, x, px, py) => {
    const n = Math.floor(x);
    const at = (i) => curve[Math.min(SLOTS - 1, i)];
    g.moveTo(px(0), py(at(0)));
    for (let i = 1; i <= n; i++) g.lineTo(px(i), py(at(i)));
    const y = lerp(at(n), at(n + 1), x - n);
    g.lineTo(px(x), py(y));
    return [px(x), py(y)];
  };
  const listRow = (h) => {
    const low = h < 130;
    const row = low ? (phone ? 28 : 30) : (phone ? 33 : 40);
    const top = low ? pad + (phone ? 20 : 22) : pad + 28;
    return { low, row, top, dot: [pad + 5, top + 2 + row / 2] };
  };
  const badge = (w, h) => {
    const flat = h < 150;
    const size = flat ? .72 : clamp(Math.min(w - pad * 2, h - pad * 2 - 62) / 62, .8, 1.55);
    return { flat, size, x: pad + 24 * size, y: flat ? h / 2 : pad + 24 * size };
  };
  const cards = {
    revenue(w, h, t) {
      const look = REVENUE;
      const [b, hour] = split(t);
      const x = Math.min(hour * 4, SLOTS - 1);
      const low = h < 150;
      g.font = `700 100px ${LATIN}`;
      const size = Math.min(low ? (phone ? 38 : 44) : 54, (w - pad * 2) / g.measureText('NT$388,888').width * 100);
      g.font = `700 ${size}px ${LATIN}`;
      const left = low ? pad + g.measureText('NT$388,888').width + 16 : 0;
      const width = low ? w - pad - left : w;
      const base = low ? h - pad + 2 : h;
      const height = low ? h - pad * 2 - 10 : h * .4;
      const px = (i) => left + width * i / (SLOTS - 1);
      const py = (v) => base - (low ? 0 : 7) - height * v / bestQuarter;
      if (width > 34) within(low ? left - 4 : 0, 0, w, h, () => {
        g.beginPath();
        trace(day(b - 1).curve, SLOTS - 1, px, py);
        g.strokeStyle = faded(look.line, lerp(1, .5, clamp(hour / 24 * DAY_LENGTH / .5)));
        g.lineWidth = low ? 1.6 : 2;
        g.stroke();
        g.beginPath();
        const [endX, endY] = trace(day(b).curve, x, px, py);
        g.lineTo(endX, base);
        g.lineTo(left, base);
        g.closePath();
        const area = g.createLinearGradient(0, base - height, 0, base);
        area.addColorStop(0, `rgba(${look.area},.66)`);
        area.addColorStop(1, `rgba(${look.area},.2)`);
        g.fillStyle = area;
        g.fill();
        g.beginPath();
        trace(day(b).curve, x, px, py);
        g.strokeStyle = look.line;
        g.lineWidth = low ? 2.4 : 3;
        g.lineJoin = 'round';
        g.stroke();
        ball(endX, endY, low ? 4 : 5.5, look.line);
      });
      title('今日營收', look.label);
      const y = pad + (low ? (phone ? 19 : 22) : 24) + size * .82;
      text('NT$' + amount(until(b, hour)[1]), pad - 1, y, `700 ${size}px ${LATIN}`, look.number);
      if (!low) text('昨天此時 NT$' + amount(until(b - 1, hour)[1]), pad, y + 27, `500 ${phone ? 13 : 14}px ${LATIN}`, look.label);
    },
    report(w, h, t) {
      const look = report;
      const { flat, size, x, y } = badge(w, h);
      const hour = split(t)[1];
      const since = (hour - REPORT_HOUR) / 24 * DAY_LENGTH - FLIGHT;
      const sent = since > 0;
      const ring = 24 * size;
      g.lineWidth = 4 * size;
      g.strokeStyle = look.track;
      g.beginPath();
      g.arc(x, y, ring - 2 * size, 0, TAU);
      g.stroke();
      if (!sent) {
        g.strokeStyle = look.badge;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(x, y, ring - 2 * size, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(hour / REPORT_HOUR, .001, 1));
        g.stroke();
      } else {
        const scale = spring(since, .5, 10);
        const down = clamp((since - .12) * 5);
        const up = clamp((since - .28) * 5);
        g.save();
        g.translate(x, y);
        g.scale(scale, scale);
        ball(0, 0, ring, look.badge);
        if (down > 0) {
          g.scale(size, size);
          g.strokeStyle = CREAM;
          g.lineWidth = 4.2;
          g.lineCap = g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(-10, 1);
          g.lineTo(-10 + 7.5 * down, 1 + 7.5 * down);
          if (up > 0) g.lineTo(-2.5 + 13 * up, 8.5 - 16 * up);
          g.stroke();
        }
        g.restore();
      }
      const state = sent ? '報表已寄出' : '報表整理中';
      const when = sent ? '今天 09:00 自動' : '09:00 自動寄出';
      if (flat) {
        text(state, x + ring + 11, h / 2 - 2, `700 ${w < 190 ? 14.5 : 16.5}px ${SANS}`, INK);
        text(w < 230 ? '09:00 自動' : when, x + ring + 11, h / 2 + 18, `500 13px ${LATIN}`, look.label);
      } else {
        text(state, pad, h - pad - 23, `700 19px ${SANS}`, INK);
        text(when, pad, h - pad + 1, `500 14.5px ${LATIN}`, look.label);
      }
    },
    orders(w, h, t) {
      const { low, row, top } = listRow(h);
      const size = phone ? 12.5 : 14.5;
      const room = h - top;
      const rows = low || (room - 2) % row < row * .6 ? Math.min(room, row * Math.max(1, Math.floor((room - (low ? 8 : 2)) / row)) + 1) : room;
      within(0, top, w, rows, () => {
        let y = top + 2;
        for (const order of largeOrders(t)) {
          const since = order.age - FLIGHT;
          if (since < 0) continue;
          y -= (1 - ease(clamp(since / .42))) * row; // a new order pushes the list down
          if (y > h) break;
          const fresh = 1 - clamp((since - .2) / 1.3);
          if (fresh > 0) {
            g.fillStyle = faded(ORANGE, .16 * fresh);
            box(pad / 2, y + 2, w - pad, row - 4, 9);
            g.fill();
          }
          const middle = y + row / 2;
          ball(pad + 5, middle, phone ? 4.2 : 5, PRODUCTS[order.item]);
          text(GOODS[order.item], pad + (phone ? 16 : 19), middle + size * .35, `500 ${size}px ${SANS}`, INK);
          text('$' + amount(order.total), w - pad, middle + size * .35, `600 ${size}px ${LATIN}`, INK, 'right');
          if (!low) { g.fillStyle = ORDERS.rule; g.fillRect(pad, y + row - .5, w - pad * 2, 1); }
          y += row;
        }
      });
      title('大單通知', INK);
    },
    ranking(w, h, t) {
      title('熱銷排行', INK);
      text('近 24 小時', w - pad, pad + 12, `500 13px ${SANS}`, RANKING.label, 'right');
      const units = lastDay(t);
      const place = ranks(t);
      const size = 14.5;
      const top = pad + 30;
      const row = Math.min(44, (h - top - pad + 8) / GOODS.length);
      const bar = Math.min(20, row * .56);
      const left = pad + size * 5 + 12;
      GOODS.map((_, i) => i).sort((a, b) => units[a] - units[b]).forEach((i) => {
        const y = top + (place[i] + .5) * row;
        const width = Math.max(6, (w - left - pad - 32) * units[i] / bestSeller);
        const steady = 1 - .85 * Math.sin(Math.PI * (place[i] % 1));
        g.globalAlpha = steady;
        text(GOODS[i], pad, y + size * .36, `500 ${size}px ${SANS}`, INK);
        g.globalAlpha = 1;
        box(left, y - bar / 2, width, bar, 5);
        g.fillStyle = PRODUCTS[i];
        g.fill();
        g.globalAlpha = steady;
        text(amount(units[i]), left + width + 7, y + size * .34, `600 ${size - 1}px ${LATIN}`, INK);
        g.globalAlpha = 1;
      });
    }
  };
  const LOOKS = { revenue: REVENUE, orders: ORDERS, ranking: RANKING, get report() { return report; } };
  const card = (name, place, t) => tile(place, LOOKS[name], (w, h) => cards[name](w, h, t));

  // a dot leaves the clock and lands in a card; (mx, my) bends its way
  const fly = ([x0, y0], [x1, y1], [mx, my], age, color, size) => {
    if (age < 0 || age >= FLIGHT) return;
    for (let j = 54; j >= 0; j--) {
      const p = ease(clamp(age / FLIGHT - j * .0036));
      const q = 1 - p;
      g.globalAlpha = j ? .13 * (1 - j / 55) : 1;
      ball(q * q * x0 + 2 * q * p * mx + p * p * x1, q * q * y0 + 2 * q * p * my + p * p * y1, lerp(size + 2.5, size, p) * (1 - j / 62), color);
    }
    g.globalAlpha = 1;
  };
  // the clock sends its large orders, and at nine the report, to the cards that are standing still
  const over = ([x0, y0], [x1, y1]) => [(x0 + x1) / 2, Math.min(y0, y1) - 34];
  const send = (places, { cx, cy, outer }, [x0, y0, x1, y1], t, color, bend = { orders: over, report: over }) => {
    const from = (h) => [clamp(cx + Math.cos(angle(h / 24)) * (outer - 8), x0 + 8, x1 - 8), clamp(cy + Math.sin(angle(h / 24)) * (outer - 8), y0 + 8, y1 - 8)];
    if (places.orders) {
      const [x, y, , h] = places.orders;
      const [dx, dy] = listRow(h).dot;
      const end = [x + dx, y + dy];
      largeOrders(t).slice(0, 3).forEach((order) => fly(from(order.h), end, bend.orders(from(order.h), end), order.age, color || PRODUCTS[order.item], phone ? 4.2 : 5));
    }
    if (places.report) {
      const [x, y, w, h] = places.report;
      const spot = badge(w, h);
      const end = [x + spot.x, y + spot.y];
      fly(from(REPORT_HOUR), end, bend.report(from(REPORT_HOUR), end), (split(t)[1] - REPORT_HOUR) / 24 * DAY_LENGTH, color || report.badge, 6);
    }
  };

  // ---- The three drawings. Each has its own layouts, and at certain hours one gives way to the next ----

  const stage = (h, hours) => {
    let i = hours.length - 1;
    hours.forEach((from, j) => { if (h >= from) i = j; });
    return [i, ((h - hours[i]) % 24 + 24) % 24 / 24 * DAY_LENGTH];
  };

  // The clock stands on the sheet, and four times a day the cards beside it change places. `move` says where a card is
  // `since` seconds after such a change, or null while it is away. On a desktop and a tablet the sheet has two colours:
  // up to `edge` it is the butter yellow field.
  const spread = ({ size: [W, H], face, layouts, move, bend, edge = 0, margin = 8, pad = 24, radius = 24, phone = false, report = REPORT_BUTTER }) => {
    const hours = [4.5, 10.5, 16.5, 22.5];
    const place = (name, k, i, since) => {
      const from = layouts[(i + 3) % 4][name];
      const to = layouts[i][name];
      if (!from && !to) return null;
      if (from && to && from.every((v, j) => v === to[j])) return to;
      return move(from, to, since, k);
    };
    return {
      size: [W, H], pad, radius, phone, report, still: 20.6,
      frame(t) {
        const [i, since] = stage(split(t)[1], hours);
        const settled = {};
        const field = (draw) => { if (edge) within(0, 0, edge, H, draw); };
        tile([0, 0, W, H], ON_PAPER, () => {
          clock(face, ON_PAPER, t, [edge, 0, W, H]);
          clockFace(face, ON_PAPER, t);
          field(() => { g.fillStyle = FIELD; g.fillRect(0, 0, edge, H); clock(face, ON_FIELD, t, [0, 0, edge, H]); });
          ['revenue', 'orders', 'ranking', 'report'].forEach((name, k) => {
            const at = place(name, k, i, since);
            if (!at) return;
            if (layouts[i][name] && since > 1.1) settled[name] = at;
            // a clear margin keeps the dots away from the card
            const clear = () => { box(at[0] - margin, at[1] - margin, at[2] + margin * 2, at[3] + margin * 2, radius + margin); g.fill(); };
            g.fillStyle = PAPER;
            clear();
            if (at[0] < edge) field(() => { g.fillStyle = FIELD; clear(); });
            card(name, at, t);
          });
        }, edge);
        // over the field the flying dots are orange, beyond it they carry the product's colour
        within(edge, 0, W, H, () => send(settled, face, [0, 0, W, H], t, '', bend));
        field(() => send(settled, face, [0, 0, W, H], t, ORANGE, bend));
      }
    };
  };
  // one card after the other goes away, and comes back to its new place from there
  const inTurn = (away) => (from, to, since, k) => {
    const start = k * .13;
    if (since < .34 + start) {
      const p = clamp((since - start) / .36);
      return from && p < 1 ? away(from, p * p * p) : null;
    }
    return to ? away(to, 1 - spring(since - .34 - start, .86, 10)) : null;
  };
  const desktop = () => {
    const x = 1022, w = 230, tall = 190, low = 92, a = 16, gap = 12;
    return spread({
      size: [1268, 528], edge: 640, face: { cx: 802, cy: 264, outer: 302, inner: 92, rings: 15 },
      move: inTurn(([left, top, width, height], part) => [left + part * (width + 40), top, width, height]),
      layouts: [
        { report: [x, a, w, low], revenue: [x, a + low + gap, w, tall], orders: [x, a + low + tall + gap * 2, w, tall] },
        { revenue: [x, a, w, tall], report: [x, a + tall + gap, w, low], ranking: [x, a + low + tall + gap * 2, w, tall] },
        { orders: [x, a, w, tall], revenue: [x, a + tall + gap, w, tall], report: [x, a + tall * 2 + gap * 2, w, low] },
        { ranking: [x, a, w, tall], revenue: [x, a + tall + gap, w, tall], report: [x, a + tall * 2 + gap * 2, w, low] }
      ]
    });
  };
  const tablet = () => {
    const y = 417, w = 234, h = 190, [a, b, c] = [17, 263, 509].map((x) => [x, y, w, h]);
    return spread({
      size: [760, 624], edge: 503, face: { cx: 592, cy: 206, outer: 222, inner: 70, rings: 11 },
      move: inTurn(([left, top, width, height], part) => [left, top + part * (height + 40), width, height]),
      // these ways keep clear of the name and the buttons: orders drop down first, the report passes under the note
      bend: { orders: ([x0], [, y1]) => [x0, y1 - 40], report: ([x0, y0], [x1, y1]) => [(x0 + x1) / 2, (y0 + y1) / 2 - 6] },
      layouts: [
        { report: a, revenue: b, orders: c },
        { ranking: a, report: b, revenue: c },
        { report: a, orders: b, revenue: c },
        { ranking: a, revenue: b, report: c }
      ]
    });
  };

  const phoneSheet = () => {
    const W = 358, H = 660, x = 10, h = 80, wide = W - 20, half = 164, right = x + half + 10;
    const lower = H - 10 - h;
    const upper = lower - 10 - h;
    const aside = ([left, top, width, height], part) => [left + (left === x ? -1 : 1) * part * right, top, width, height];
    return spread({
      size: [W, H], face: { cx: W / 2, cy: 334.5, outer: 138, inner: 58, rings: 9 }, margin: 0,
      pad: 16, radius: 19, phone: true, report: REPORT_PEACH,
      // the two half cards make way to the sides, the wide one changes rows, and they return to where it was
      move: (from, to, since) => {
        if (to[2] === wide) return [x, from[1] + (to[1] - from[1]) * spring(since - .28, .9, 10), wide, h];
        return since < .56 ? aside(from, Math.pow(clamp(since / .34), 3)) : aside(to, 1 - spring(since - .56, .86, 10));
      },
      layouts: [
        { report: [x, upper, half, h], orders: [right, upper, half, h], revenue: [x, lower, wide, h] },
        { revenue: [x, upper, wide, h], orders: [x, lower, half, h], report: [right, lower, half, h] },
        { orders: [x, upper, half, h], report: [right, upper, half, h], revenue: [x, lower, wide, h] },
        { revenue: [x, upper, wide, h], report: [x, lower, half, h], orders: [right, lower, half, h] }
      ]
    });
  };

  // ---- Running it ----

  const DRAWINGS = { phone: phoneSheet(), tablet: tablet(), desktop: desktop() };
  const at = (hour) => (DAYS + 3 + hour / 24) * DAY_LENGTH;
  const button = root.querySelector('.mh-hero-pause');
  let drawing = null;
  let width = 0;
  let height = 0;
  let density = 0;
  let now = at(7.7);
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
      ({ pad, radius, phone, report } = drawing);
      if (CALM.matches && held) now = at(drawing.still);
    }
    [width, height, density] = size;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    draw();
    root.dataset.drawn = '';
  };
  const hold = (value) => { held = value; sync(); };

  if (button) button.addEventListener('click', () => hold(!held));
  CALM.addEventListener('change', () => { if (CALM.matches) now = at(drawing.still); hold(CALM.matches); draw(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; sync(); }).observe(root);
  new ResizeObserver(fit).observe(root);
  for (const query of [NARROW, MEDIUM]) query.addEventListener('change', fit);
  // for tests and screenshots
  root.hero = { hold, seek(hour) { hold(true); now = at(hour); draw(); }, get time() { return now; } };
  fit();
  sync();

  // the canvas asks for its own characters: the page alone would not load all of them
  const used = '今日營收昨天此時大單通知近小時熱銷排行報表已寄出整理中自動的訂單示範數據' + GOODS.join('') + 'NT$0123456789:,';
  const fonts = ['400 13px "Noto Sans TC"', '500 14px "Noto Sans TC"', '700 16px "Noto Sans TC"', '500 14px "Inter Tight"', '600 14px "Inter Tight"', '700 40px "Inter Tight"'];
  if (document.fonts) Promise.all(fonts.map((font) => document.fonts.load(font, used).catch(() => {}))).then(() => { draw(); root.dataset.ready = ''; });
})();
