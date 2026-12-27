// KScope page, part 5 of 11: drawing: the spectrum, the channels' bars, the waterfall.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- drawing ----
const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
document.documentElement.classList.toggle('touch', TOUCH);
if (TOUCH)
  // a phone or tablet: a tap listens there - no zoom of the page, no dragging the scale or the line, no long-press centring
  // (a computer zooms as it likes)
  document.querySelector('meta[name=viewport]').content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
const spec = $('spec'),
  wf = $('wf');
let W = 0,
  H = 0,
  WH = 0;
const L = 44,
  B = 30,
  T = 20; /* T: room for the ▲ over the dBm scale */
function size() {
  // the picture fills its pane: the spectrum over the waterfall
  const box = $('pic'),
    colW = Math.max(100, box.clientWidth),
    ph = Math.max(160, box.clientHeight);
  const sh = Math.round(Math.max(Math.min(110, ph - 50), Math.min(ph - 50, ph * (S.ratio || 0.6))));
  $('swSplit').style.top = sh - 4 + 'px';
  spec.setAttribute('height', String(sh));
  wf.setAttribute('height', String(Math.max(1, ph - sh)));
  for (const c of [spec, wf]) {
    c.style.width = colW + 'px';
    c.style.height = c.getAttribute('height') + 'px';
    c.width = Math.round(colW * dpr);
    c.height = Math.round(c.getAttribute('height') * dpr);
  }
  W = spec.width;
  H = spec.height;
  WH = wf.height;
  drawSpec();
  drawWf();
}
const YLO = () => S.ylo,
  YHI = () => S.yhi;
const squeeze = (p) =>
  p > 0 && p < 1 ? (p + Math.sqrt(p)) / 2 : p; /* F4HWN: half linear, half square root - the bottom (the noise) stretched, the top kept (F4HWN's Rssi2PX) */
const unsqueeze = (q) => {
  if (q <= 0 || q >= 1) return q;
  const r = (-1 + Math.sqrt(1 + 8 * q)) / 2;
  return r * r;
};
const Y = (d) => {
  let p = (d - YLO()) / (YHI() - YLO());
  if (f4()) p = squeeze(Math.max(0, Math.min(1, p)));
  // F4HWN: clamped to the scale (Rssi2PX)
  return (T + (1 - p) * (H / dpr - B - T)) * dpr;
};
const dbAtY = (y) => {
  let q = 1 - (y / dpr - T) / (H / dpr - B - T);
  if (f4()) q = unsqueeze(q);
  return YLO() + q * (YHI() - YLO());
};
function autoY() {
  // grows at once, shrinks only after a while and by more than 5 dB: no jumping
  if (S.yManual || S.floor === undefined || f4()) return;
  const mx = Math.max(...S.cur.slice(0, S.scan.count).filter((v) => v !== null && v !== undefined), S.floor + 30, thr() + 5);
  const lo = Math.max(-150, Math.floor((Math.min(S.floor, thr()) - 10) / 10) * 10),
    hi = Math.min(0, Math.max(lo + 50, Math.ceil((mx + 15) / 10) * 10)); /* room above the strongest */
  const now = performance.now();
  if (lo < S.ylo || hi > S.yhi) {
    S.ylo = Math.min(S.ylo, lo);
    S.yhi = Math.max(S.yhi, hi);
    S.shrinkT = 0;
  } else if (lo - S.ylo >= 10 || S.yhi - hi >= 10) {
    if (!S.shrinkT) S.shrinkT = now;
    else if (now - S.shrinkT > 15000) {
      S.ylo = lo;
      S.yhi = hi;
      S.shrinkT = 0;
    }
  } else S.shrinkT = 0; /* by time, not by sweeps */
}
function fitY() {
  const t = thr();
  if (t < S.ylo + 3) S.ylo = Math.floor((t - 10) / 10) * 10;
  if (t > S.yhi - 3) S.yhi = Math.ceil((t + 10) / 10) * 10;
}
const RM = 8; // the trace to the right edge (the last label is kept inside)
const X = (k) => (L + (S.scan && S.scan.count > 1 ? k / (S.scan.count - 1) : 0) * (W / dpr - L - RM)) * dpr;
function yArrows(g) {
  if (TOUCH) return; // ▲ over the dBm scale, ▼ under it, as the numbers: the wheel stretches it, a drag moves it
  const x = ((L - 7) / 2 + 2) * dpr,
    a = 4 * dpr,
    h = 5 * dpr,
    tri = (y, up) => {
      g.beginPath();
      g.moveTo(x - a, up ? y + h : y);
      g.lineTo(x + a, up ? y + h : y);
      g.lineTo(x, up ? y : y + h);
      g.closePath();
      g.fill();
    };
  tri(6 * dpr, true);
  tri(H - 9 * dpr, false); /* a little in from the edges */
}
const smooth = () => $('smoothAnim').checked; /* ⚙ Smooth animation */
const traceMode = () => {
  const v = segVal('trace').v;
  return v === 'f4hwn' && S.scan && S.scan.kind === 'list' ? 'live' : v;
  // channels in F4HWN are drawn as Live: the radio has no such picture of channels, and its scale of every sweep would make the bars breathe
  // ⚙ Trace: live, avg, hold
};
const ok = (v) => v !== null && v !== undefined;
const f4 = () => traceMode() === 'f4hwn'; /* ⚙ Trace F4HWN: drawn as the radio's own spectrum (armel's spectrum.c) */
function feed(k, x) {
  // what the trace draws for point k, from each new reading
  if (!S.disp) S.disp = [];
  if (!ok(x)) {
    S.disp[k] = x;
    return;
  }
  const d = S.disp[k],
    m = traceMode();
  S.disp[k] =
    !ok(d) || m === 'live'
      ? x
      : m === 'avg'
        ? d * 0.7 + x * 0.3
        : x >= d
          ? x
          : (d + x) / 2; /* Average: 3/10 of the new; F4HWN: up at once, down by half a sweep */
  if (m === 'f4hwn' && S.scan && S.scan.kind === 'range' && S.scan.count > 128) {
    /* F4HWN over 128 points: 128 slots, each point read into its own, up at once, down by a quarter (SetRssiHistory) */
    if (!S.slot) S.slot = [];
    const sl = Math.min(127, Math.floor((k * 128) / S.scan.count)),
      p = S.slot[sl];
    S.slot[sl] = !ok(p) || x >= p ? x : (3 * p + x) / 4;
  }
}
function f4Y() {
  // F4HWN: the scale every sweep from the weakest reading to 5 dB over the strongest, at least 10 dB (UpdateScanInfo / FinalizeCompletedSweep)
  const r = S.cur.slice(0, S.scan.count).filter(ok);
  if (!r.length) return;
  const lo = Math.min(...r),
    hi = Math.min(10, Math.max(Math.max(...r) + 5, lo + 10));
  S.ylo = lo;
  S.yhi = hi;
}
const lerp = (a, b, f) => (!ok(a) && !ok(b) ? null : !ok(a) ? b : !ok(b) ? a : a + (b - a) * f); /* InterpolateRssi: a missing side takes the other */
function target() {
  // the values to draw; F4HWN in a range: 128 columns, each with its neighbours, then read back at the points
  const d = S.disp || [];
  if (!f4() || !S.scan || S.scan.kind !== 'range') {
    S.f4col = null;
    return d;
  }
  const n = S.scan.count,
    src = n > 128 ? S.slot || [] : d,
    m = Math.min(n, 128),
    col = new Array(128);
  for (let x = 0; x < 128; x++) {
    const p = m > 1 ? (x * (m - 1)) / 127 : 0,
      i = Math.floor(p);
    col[x] = lerp(src[i], src[Math.min(i + 1, m - 1)], p - i);
  } /* BuildSpectrumTopY */
  let prev = col[0];
  for (let x = 1; x < 127; x++) {
    const c = col[x],
      nx = col[x + 1];
    if (!ok(c)) {
      prev = c;
      continue;
    }
    let sm = c,
      q = 1;
    if (ok(prev)) {
      sm += prev;
      q++;
    }
    if (ok(nx)) {
      sm += nx;
      q++;
    }
    prev = c;
    col[x] = sm / q;
  } /* SmoothTopY */
  S.f4col = col;
  const o = new Array(n);
  for (let k = 0; k < n; k++) {
    const p = n > 1 ? (k * 127) / (n - 1) : 0,
      i = Math.floor(p);
    o[k] = lerp(col[i], col[Math.min(i + 1, 127)], p - i);
  }
  return o;
}
function f4peak(col) {
  // F4HWN's dotted peak line, a column at a time on the screen's height: held 15 frames (about 1.5 s), then down 2 of its 32 pixels a frame (about 0.1 s)
  const now = performance.now(),
    dt = S.pkT ? Math.min(1000, now - S.pkT) : 0;
  S.pkT = now;
  if (!S.pkq) {
    S.pkq = [];
    S.pkAge = [];
  }
  for (let x = 0; x < 128; x++) {
    const v = col[x];
    if (!ok(v)) {
      S.pkq[x] = null;
      continue;
    }
    const q = squeeze(Math.max(0, Math.min(1, (v - YLO()) / (YHI() - YLO())))),
      p = S.pkq[x];
    if (!ok(p) || q >= p) {
      S.pkq[x] = q;
      S.pkAge[x] = 0;
    } else if ((S.pkAge[x] += dt) > 1500) S.pkq[x] = Math.max(q, p - ((dt / 100) * 2) / 32);
  }
}
const shown = () => {
  const t = target();
  return smooth() && S.view && S.view.length === t.length ? S.view : t;
}; /* what the spectrum draws */
function glide() {
  // S.view (drawn) glides to S.cur (measured); the ring's level too; one frame at a time until they meet
  const c = target(),
    v = (S.view = S.view || []);
  let far = 0;
  for (let k = 0; k < c.length; k++) {
    const a = c[k];
    if (a === null || a === undefined) {
      v[k] = a;
      continue;
    }
    if (v[k] === null || v[k] === undefined || a >= v[k]) {
      v[k] = a;
      continue;
    }
    const d = a - v[k];
    v[k] += d * 0.25;
    if (Math.abs(d) > 0.4) far = 1;
    else v[k] = a;
  } /* a signal at once, its fall gliding (armel's attack / decay) */
  v.length = c.length;
  const lv = S.state.mode === 'listen' ? S.state.level : null;
  if (lv !== null) {
    if (S.lvView === undefined || S.lvView === null) S.lvView = lv;
    const d = lv - S.lvView;
    if (d >= 0) S.lvView = lv;
    else {
      S.lvView += d * 0.25;
      if (d < -0.4) far = 1;
      else S.lvView = lv;
    }
  } else S.lvView = null;
  S.glideOn = far;
  drawSpec(true);
  if (far) requestAnimationFrame(glide);
}
function drawSpec(fromGlide) {
  if (smooth() && !fromGlide) {
    if (!S.glideOn) {
      S.glideOn = 1;
      requestAnimationFrame(glide);
    }
    return;
  } /* Smooth: every redraw goes through the glide */
  if (S.frozen) return;
  emptyState();
  const g = spec.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.font = `${11 * dpr}px ${FONT}`;
  g.lineWidth = dpr;
  g.strokeStyle = 'rgba(255,255,255,.08)';
  g.fillStyle = '#9fb3b8';
  const gs = S.yhi - S.ylo > 80 ? 20 : S.yhi - S.ylo < 30 ? 5 : 10; /* a narrow scale (Radio) a mark every 5 dB */
  if (!TOUCH && S.scan) {
    g.save();
    g.beginPath();
    g.rect(2 * dpr, T * dpr, (L - 5) * dpr, H - (T + B) * dpr);
    g.clip();
    g.strokeStyle = 'rgba(255,255,255,.05)';
    g.lineWidth = dpr;
    g.beginPath(); /* a faint hatch on the dBm margin: it can be dragged up and down */
    const hh = H - (T + B) * dpr;
    for (let x = -hh; x < L * dpr; x += 6 * dpr) {
      g.moveTo(x, H - B * dpr);
      g.lineTo(x + hh, T * dpr);
    }
    g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.08)';
    g.lineWidth = dpr;
  }
  g.textAlign = 'right';
  for (let d = Math.ceil(S.ylo / gs) * gs; d <= S.yhi; d += gs) {
    g.beginPath();
    g.moveTo(L * dpr, Y(d));
    g.lineTo(W, Y(d));
    g.stroke();
    g.fillText(String(d), (L - 7) * dpr, Y(d) + 4 * dpr);
  }
  g.textAlign = 'center';
  g.fillText('dBm', ((L - 7) / 2) * dpr + 2 * dpr, H - 12 * dpr);
  yArrows(g);
  g.textAlign = 'start'; /* the numbers in the gutter, the unit once, centred; ▲ ▼: the scale moves with the mouse */
  $('specTitle').textContent = S.scan && S.scan.kind === 'list' ? 'Channels' : 'Spectrum';
  // what is swept, whatever tab is open
  document.querySelector('.hist').classList.remove('hidden');
  document.querySelector('.wfnote .hint').textContent =
    S.scan && S.scan.kind === 'list'
      ? 'click a bar or a column: listen · ? for more'
      : 'click: listen · drag across: zoom · wheel: zoom · right click: center · ? for more';
  if (!S.scan) return;
  const n = S.scan.count;
  if (S.scan.kind === 'range') {
    const span = lastF() - S.scan.first,
      tick = [10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000].find((t) => span / t <= 10) || 5000000;
    for (let f = Math.ceil(S.scan.first / tick) * tick; f <= S.scan.first + span; f += tick) {
      const x = X(fK(f));
      g.beginPath();
      g.moveTo(x, T * dpr);
      g.lineTo(x, H - B * dpr);
      g.stroke();
      const lb = fmt(f).replace(/\.?0+$/, ''),
        lw = g.measureText(lb).width;
      if (x - lw / 2 >= L * dpr + 70 * dpr && x + lw / 2 <= W - 70 * dpr) g.fillText(lb, x - lw / 2, H - 12 * dpr);
    }
    {
      const e0 = fmt(S.scan.first),
        e1 = fmt(S.scan.first + span);
      g.fillStyle = '#9fb3b8';
      g.fillText(e0, L * dpr + 4 * dpr, H - 12 * dpr);
      g.fillText(e1, W - g.measureText(e1).width - 6 * dpr, H - 12 * dpr);
      g.fillStyle = '#9fb3b8';
    } /* the two ends, kept inside */
    const line = (arr, style, w) => {
      g.beginPath();
      g.strokeStyle = style;
      g.lineWidth = w * dpr;
      let on = false;
      for (let k = 0; k < n; k++) {
        const v = arr[k];
        if (v === undefined || v === null) {
          on = false;
          continue;
        }
        const y = Y(Math.max(YLO(), Math.min(YHI(), v)));
        on ? g.lineTo(X(k), y) : g.moveTo(X(k), y);
        on = true;
      }
      g.stroke();
    }; /* the line kept on the scale */
    const L0 = S.state.mode === 'listen'; /* while it listens the sweep is old: faded */
    const rows = [];
    S.bandRows = 0;
    for (const bd of bandsAll()) {
      /* the common bands in view: dashed edges, a bracket with the name */
      const ba = Math.max(bd.a, S.scan.first),
        bb = Math.min(bd.b, S.scan.first + span);
      if (bb <= ba) continue;
      const xa = X(fK(ba)),
        xb = X(fK(bb));
      if (xb - xa < 24 * dpr && bd.a > S.scan.first) continue;
      let row = fb0() ? 1 : 0;
      while (rows.some((r) => r.row === row && !(xb < r.xa || xa > r.xb))) row++;
      rows.push({ row, xa, xb });
      S.bandRows = Math.max(S.bandRows, row + 1);
      const yb = (T + 4 + row * 13) * dpr;
      g.save();
      g.setLineDash([5 * dpr, 4 * dpr]);
      g.strokeStyle = 'rgba(179,197,202,.28)';
      g.lineWidth = dpr;
      for (const [f0, x0] of [
        [bd.a, xa],
        [bd.b, xb]
      ])
        if (f0 >= S.scan.first && f0 <= S.scan.first + span) {
          g.beginPath();
          g.moveTo(x0, yb);
          g.lineTo(x0, H - B * dpr);
          g.stroke();
        }
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(xa, yb);
      g.lineTo(xb, yb);
      g.stroke();
      g.font = `600 ${10 * dpr}px ${FONT}`;
      const tw = g.measureText(bd.name).width;
      if (xb - xa > tw + 10 * dpr) {
        g.fillStyle = 'rgba(27,36,39,.95)';
        g.fillRect((xa + xb) / 2 - tw / 2 - 4 * dpr, yb - 6 * dpr, tw + 8 * dpr, 12 * dpr);
        g.fillStyle = 'rgba(179,197,202,.75)';
        g.fillText(bd.name, (xa + xb) / 2 - tw / 2, yb + 4 * dpr);
      }
      g.restore();
      g.font = `${11 * dpr}px ${FONT}`;
    }
    const fa = Math.max(6400000, S.scan.first),
      fb = Math.min(10800000, S.scan.first + span); /* the FM chip's band in view */
    if (fb > fa) {
      S.bandRows = Math.max(S.bandRows, 1);
      const xa = X(fK(fa)),
        xb = X(fK(fb));
      g.save();
      g.setLineDash([5 * dpr, 4 * dpr]);
      g.strokeStyle = 'rgba(240,160,48,.32)';
      g.lineWidth = 1.2 * dpr;
      for (const [f0, x0] of [
        [6400000, xa],
        [10800000, xb]
      ])
        if (f0 >= S.scan.first && f0 <= S.scan.first + span) {
          g.beginPath();
          g.moveTo(x0, (T + 4) * dpr);
          g.lineTo(x0, H - B * dpr);
          g.stroke();
        } /* from the bracket down */
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(xa, (T + 4) * dpr);
      g.lineTo(xb, (T + 4) * dpr);
      g.stroke();
      g.font = `600 ${10.5 * dpr}px ${FONT}`;
      const t = 'FM broadcast · the FM receiver plays here',
        tw = g.measureText(t).width;
      g.fillStyle = 'rgba(27,36,39,.95)';
      g.fillRect((xa + xb) / 2 - tw / 2 - 6 * dpr, (T - 2) * dpr, tw + 12 * dpr, 13 * dpr);
      g.fillStyle = 'rgba(240,160,48,.6)';
      g.fillText(t, (xa + xb) / 2 - tw / 2, (T + 8) * dpr);
      g.restore();
      g.font = `${11 * dpr}px ${FONT}`;
    }
    if (f4()) {
      // F4HWN: the line filled to the bottom (its checkerboard body), the dotted peak line a column at a time
      const sv = shown();
      g.beginPath();
      let on = false,
        x1 = 0;
      for (let k = 0; k < n; k++) {
        const v = sv[k];
        if (!ok(v)) continue;
        const x = X(k);
        if (!on) {
          g.moveTo(x, H - B * dpr);
          on = true;
        }
        g.lineTo(x, Y(v));
        x1 = x;
      }
      if (on) {
        g.lineTo(x1, H - B * dpr);
        g.closePath();
        const ty = S.learning ? 0 : Y(thr());
        g.save();
        g.clip();
        g.fillStyle = L0 ? 'rgba(46,66,70,.35)' : 'rgba(46,66,70,.6)';
        g.fillRect(0, ty, W, H);
        g.fillStyle = L0 ? 'rgba(240,160,48,.14)' : 'rgba(240,160,48,.28)';
        g.fillRect(0, 0, W, ty);
        g.restore();
      } /* see-through (the grid shows), the top bar's dark green inside; over the threshold orange, as the channels' bars */
      if (S.f4col) {
        f4peak(S.f4col);
        const pw = W / dpr - L - RM,
          ph = H / dpr - B - T;
        g.beginPath();
        g.setLineDash([2 * dpr, 2 * dpr]);
        g.strokeStyle = L0 ? 'rgba(240,160,48,.25)' : 'rgba(240,160,48,.7)';
        g.lineWidth = dpr;
        let o2 = false;
        for (let x = 0; x < 128; x++) {
          const q = S.pkq[x];
          if (!ok(q)) {
            o2 = false;
            continue;
          }
          const px = (L + (x / 127) * pw) * dpr,
            py = (T + (1 - q) * ph) * dpr;
          o2 ? g.lineTo(px, py) : g.moveTo(px, py);
          o2 = true;
        }
        g.stroke();
        g.setLineDash([]);
      }
    } else line(S.peak, L0 ? 'rgba(240,160,48,.2)' : 'rgba(240,160,48,.45)', 1);
    if (f4()) {
      const ty = S.learning ? 0 : Y(thr()); /* F4HWN's line: light, in the bars' tone; orange over the threshold */
      g.save();
      g.beginPath();
      g.rect(0, ty, W, H);
      g.clip();
      line(shown(), L0 ? 'rgba(111,145,154,.5)' : '#6f919a', 1.5);
      g.restore();
      g.save();
      g.beginPath();
      g.rect(0, 0, W, ty);
      g.clip();
      line(shown(), L0 ? 'rgba(240,160,48,.45)' : '#f0a030', 1.5);
      g.restore();
    } else line(shown(), L0 ? 'rgba(238,243,244,.35)' : '#eef3f4', 1.5);
    if (S.hov && S.hov.k < n) {
      const hv = shown()[S.hov.k];
      if (hv !== null && hv !== undefined) {
        g.strokeStyle = '#f0a030';
        g.lineWidth = 1.5 * dpr;
        g.beginPath();
        g.arc(X(S.hov.k), Y(Math.max(YLO(), Math.min(YHI(), hv))), 4 * dpr, 0, 7);
        g.stroke();
        g.lineWidth = dpr;
      }
    } /* the point under the pointer: a small ring */
    if (S.scan.center) {
      const x = X(fK(S.scan.center));
      g.setLineDash([3 * dpr, 4 * dpr]);
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = dpr;
      g.beginPath();
      g.moveTo(x, T * dpr);
      g.lineTo(x, H - B * dpr);
      g.stroke();
      g.setLineDash([]);
    }
    if (S.selA !== undefined) {
      // zoom by dragging: where it starts, where it ends, how wide
      const fx = (x) => {
        const r = spec.getBoundingClientRect(),
          k = Math.max(0, Math.min(n - 1, Math.round(((x - L) / (r.width - L - RM)) * (n - 1))));
        return kF(k);
      };
      const xa = S.selA * dpr;
      g.strokeStyle = 'rgba(240,160,48,.9)';
      g.lineWidth = dpr;
      g.beginPath();
      g.moveTo(xa, T * dpr);
      g.lineTo(xa, H - B * dpr);
      g.stroke();
      const tag = (x, t, al) => {
        g.font = `${11.5 * dpr}px ${FONT}`;
        const w = g.measureText(t).width + 10 * dpr,
          x0 = al === 'r' ? x - w : al === 'c' ? x - w / 2 : x;
        const ty = al === 'c' ? T + 34 : T + 58;
        g.fillStyle = 'rgba(16,24,27,.95)';
        g.fillRect(x0, ty * dpr, w, 18 * dpr);
        g.strokeStyle = 'rgba(240,160,48,.8)';
        g.strokeRect(x0, ty * dpr, w, 18 * dpr);
        g.fillStyle = '#f0a030';
        g.fillText(t, x0 + 5 * dpr, (ty + 13) * dpr);
      }; /* the width above, the ends under it, all under the channel names */
      if (S.selB === undefined) tag(xa, fmt(fx(S.selA)), 'l');
      else {
        const x0 = Math.min(S.selA, S.selB) * dpr,
          x1 = Math.max(S.selA, S.selB) * dpr,
          f0 = fx(Math.min(S.selA, S.selB)),
          f1 = fx(Math.max(S.selA, S.selB));
        g.fillStyle = 'rgba(240,160,48,.18)';
        g.fillRect(x0, T * dpr, x1 - x0, H - B * dpr - T * dpr);
        g.strokeStyle = 'rgba(240,160,48,.7)';
        g.strokeRect(x0, T * dpr, x1 - x0, H - B * dpr - T * dpr);
        tag(x0, fmt(f0), 'r');
        tag(x1, fmt(f1), 'l');
        const w = (f1 - f0) / 100;
        tag((x0 + x1) / 2, w >= 1000 ? (w / 1000).toFixed(2) + ' MHz' : w.toFixed(1) + ' kHz', 'c');
      }
      g.font = `${11 * dpr}px ${FONT}`;
    }
    g.fillStyle = 'rgba(215,230,234,.9)';
    g.lineWidth = dpr;
    let lastEnd = [-1e9, -1e9];
    for (const c of S.channels.slice().sort((a, b) => a.freq - b.freq)) {
      const k = fK(c.freq);
      if (k < 0 || k > n - 1) continue;
      const x = X(k) - 4 * dpr,
        w = 8.5 * dpr + g.measureText(c.name).width,
        row = x > lastEnd[0] + 6 * dpr ? 0 : x > lastEnd[1] + 6 * dpr ? 1 : -1;
      if (row < 0) continue;
      const y = (22 + (S.bandRows ? S.bandRows * 13 + 9 : 0) + row * 14) * dpr;
      // the small triangle pointing down at the channel's frequency is drawn, not a font's sign: the same on every system
      g.beginPath();
      g.moveTo(x + 0.5 * dpr, y - 6.5 * dpr);
      g.lineTo(x + 5.5 * dpr, y - 6.5 * dpr);
      g.lineTo(x + 3 * dpr, y - 2 * dpr);
      g.closePath();
      g.fill();
      g.fillText(c.name, x + 8.5 * dpr, y);
      // 9 px more under the bands' rows: a second row (LPD under 70 cm) would touch the names
      lastEnd[row] = x + w;
    }
  } else {
    const bw = (W - L * dpr - 10 * dpr) / n;
    const roomy = bw >= 46 * dpr; /* many channels: names upright inside the bars, no numbers over them */
    // crowded: a name every few channels, so they do not lie on each other; the one under the pointer, the one listened to and the marked ones
    // always
    const every = Math.max(1, Math.ceil((11 * dpr) / bw)),
      hk = S.hov ? S.hov.k : -1,
      lk = S.state.mode === 'listen' ? listK() : -1;
    const sv = shown(),
      tg = target();
    for (let k = 0; k < n; k++) {
      const v = sv[k],
        x = L * dpr + slot(k) * bw + bw * 0.18,
        w = bw * 0.64,
        mk = !!(S.marks && S.marks.has(S.scan.mems[k]));
      if (k === hk) {
        g.fillStyle = 'rgba(255,255,255,.07)';
        g.fillRect(x - bw * 0.18, T * dpr, bw, H - (T + B) * dpr);
      } /* the channel under the pointer: its strip lit */
      if (v !== undefined && v !== null) {
        const vt = Math.max(S.ylo, Math.min(S.yhi - 2, v));
        // not over the scale - as high as the ring at most
        const own =
          $('auto').checked && $('showCthr').checked && S.cthr && S.cthr[k] > 0 && S.cthr[k] < 255
            ? S.cthr[k] - 160
            : thr(); /* orange over its own threshold, when it has one */
        const over = v >= own && !S.learning;
        g.fillStyle = over ? '#f0a030' : mk ? '#8e7b7a' : '#5d7b82';
        g.fillRect(x, Y(vt), w, H - B * dpr - Y(vt)); /* a marked channel's bar: lightly in the mark's colour (orange over the threshold as any) */
        if (mk) {
          g.fillStyle = MARK;
          g.fillRect(x, Y(vt), w, Math.min(3 * dpr, H - B * dpr - Y(vt)));
        }
        if (k === hk) {
          g.strokeStyle = over ? 'rgba(238,243,244,.95)' : '#f0a030';
          // orange; white on an orange bar
          g.lineWidth = 1.5 * dpr;
          g.strokeRect(x - dpr, Y(vt) - dpr, w + 2 * dpr, H - B * dpr - Y(vt) + dpr);
          g.lineWidth = dpr;
        } /* and its bar outlined */
        if (bw >= 26 * dpr) {
          g.fillStyle = '#eef3f4';
          g.textAlign = 'center';
          g.fillText(String(Math.round(tg[k] ?? v)), x + w / 2, Y(vt) - 5 * dpr);
        }
      }
      if (mk) {
        g.fillStyle = MARK;
        g.beginPath();
        g.moveTo(x + w / 2 - 5 * dpr, (T + 14) * dpr);
        g.lineTo(x + w / 2 + 5 * dpr, (T + 14) * dpr);
        g.lineTo(x + w / 2, (T + 22) * dpr);
        g.closePath();
        g.fill();
      } /* a marked channel: a pointer over it (under the picture's words, top right), its name in the mark's colour */
      g.fillStyle = mk ? MARK : '#cfdde0';
      g.textAlign = 'center';
      if (roomy) g.fillText(S.scan.names[k].slice(0, Math.floor(bw / (7 * dpr))), x + w / 2, H - 12 * dpr);
      else if (slot(k) % every === 0 || k === hk || k === lk || mk) {
        g.save();
        g.translate(x + w / 2 + 3.5 * dpr, H - B * dpr - 4 * dpr);
        g.rotate(-Math.PI / 2);
        g.textAlign = 'left';
        g.font = `${k === hk ? '600 ' : ''}${10 * dpr}px ${FONT}`;
        g.fillStyle = mk ? MARK : k === hk ? '#ffffff' : 'rgba(238,243,244,.85)';
        g.fillText(S.scan.names[k] || fmt(S.scan.freqs[k]), 0, 0);
        g.restore();
      }
      if ($('auto').checked && $('showCthr').checked && S.cthr && S.cthr[k] > 0 && S.cthr[k] < 255) {
        const yy = Y(S.cthr[k] - 160),
          strong = false; /* each channel's own threshold: a thin mark always, its value with the option */
        g.setLineDash([4 * dpr, 3 * dpr]);
        g.strokeStyle = strong ? '#f0a030' : 'rgba(240,160,48,.55)';
        g.lineWidth = (strong ? 2 : 1.2) * dpr;
        g.beginPath();
        g.moveTo(x - 3 * dpr, yy);
        g.lineTo(x + w + 3 * dpr, yy);
        g.stroke();
        g.setLineDash([]);
        if (strong) {
          g.fillStyle = '#f0a030';
          g.font = `${9.5 * dpr}px ${FONT}`;
          g.textAlign = 'center';
          g.fillText(String(S.cthr[k] - 160), x + w / 2, yy - 3 * dpr);
          g.font = `${11 * dpr}px ${FONT}`;
          g.textAlign = 'start';
        }
      }
      g.textAlign = 'start';
    }
  }
  if ((S.learning || S.ruleHold) && S.state.mode !== 'listen') {
    /* what it waits for, in words (a channel warm-up is by time too) */
    const msg = S.ruleHold
      ? 'measuring how loud the radio hears while listening (silent) - it does not stop yet...'
      : S.scan.kind === 'list'
        ? `warming up: learning each channel's noise, sweep ${(S.sweeps || 0) + 1} - it does not stop yet...`
        : `warming up: whole sweep ${Math.min(warmN(), (S.sweeps || 0) + 1)} of ${warmN()} (every pass), it does not stop yet...`;
    {
      g.fillStyle = '#1b2427';
      g.fillRect(W - 18 * dpr - g.measureText(msg).width, 9 * dpr, g.measureText(msg).width + 12 * dpr, 19 * dpr);
    } /* a mark's pointer, a band's or a channel's name may be under the words */
    g.fillStyle = '#9fb3b8';
    g.textAlign = 'right';
    g.fillText(msg, W - 12 * dpr, 22 * dpr);
    g.textAlign = 'start';
  } /* top right, where the picture's words are (not low over the waterfall) */
  else if (S.scan.kind === 'list' && $('auto').checked && $('showCthr').checked && S.cthr && S.cthr.some((v) => v > 0)) {
    g.fillStyle = '#9fb3b8';
    g.textAlign = 'right';
    g.fillText('Auto: each channel its own threshold (the marks); rest the mouse on a bar for its values', W - 12 * dpr, 22 * dpr);
    g.textAlign = 'start';
  } else {
    g.setLineDash([6 * dpr, 5 * dpr]);
    g.strokeStyle = '#f0a030';
    g.lineWidth = 1.5 * dpr;
    g.beginPath();
    g.moveTo(L * dpr, Y(thr()));
    g.lineTo(W, Y(thr()));
    g.stroke();
    g.setLineDash([]);
    {
      const tt = `threshold ${thr()} dBm`,
        tw = g.measureText(tt).width;
      {
        g.fillStyle = 'rgba(27,36,39,.82)';
        g.fillRect(W - 16 * dpr - tw, Y(thr()) - 18 * dpr, tw + 8 * dpr, 15 * dpr);
      } /* a dark back: orange words are lost on an orange bar */
      g.fillStyle = '#f0a030';
      g.textAlign = 'right';
      g.fillText(tt, W - 12 * dpr, Y(thr()) - 6 * dpr);
      g.textAlign = 'start';
    }
  }
  if (S.state.fm && S.scan.kind === 'range') {
    // the FM chip's station: a green line and a bubble with its level from the sweep
    const ff = S.state.fm * 10000,
      k1 = Math.round(fK(ff));
    if (k1 >= 0 && k1 <= n - 1) {
      const x = X(k1),
        lv = shown()[k1];
      g.strokeStyle = 'rgba(74,222,107,.9)';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.moveTo(x, T * dpr);
      g.lineTo(x, H - B * dpr);
      g.stroke();
      if (lv !== null && lv !== undefined) {
        const y = Y(Math.max(YLO() + 2, Math.min(YHI() - 2, lv)));
        g.beginPath();
        g.arc(x, y, 7 * dpr, 0, 7);
        g.stroke();
        g.fillStyle = '#4ade6b';
        g.beginPath();
        g.arc(x, y, 2.5 * dpr, 0, 7);
        g.fill();
        const t1 = `${(S.state.fm / 10).toFixed(1)} MHz · FM receiver`,
          t2 = `${Math.round(target()[k1] ?? lv)} dBm`;
        // the reading, whole (the drawn point may be between two while it glides)
        // as the Main bubble: the level is the sweep's at that point (the FM chip gives none)
        g.font = `600 ${12 * dpr}px ${FONT}`;
        const w = Math.max(g.measureText(t1).width, g.measureText(t2).width) + 16 * dpr,
          bx = x + 14 * dpr + w > W ? x - 14 * dpr - w : x + 14 * dpr,
          by = Math.max(T * dpr, y - 20 * dpr);
        g.fillStyle = 'rgba(16,24,27,.92)';
        g.strokeStyle = '#4ade6b';
        g.lineWidth = dpr;
        g.beginPath();
        g.roundRect ? g.roundRect(bx, by, w, 38 * dpr, 7 * dpr) : g.rect(bx, by, w, 38 * dpr);
        g.fill();
        g.stroke();
        g.fillStyle = '#eef3f4';
        g.fillText(t1, bx + 8 * dpr, by + 15 * dpr);
        g.font = `${11 * dpr}px ${FONT}`;
        g.fillStyle = '#b3c5ca';
        g.fillText(t2, bx + 8 * dpr, by + 30 * dpr);
      }
    }
  }
  if (S.state.mode === 'listen') {
    // the station listened to: a ring with a dot on it, and a bubble with what it is
    const k0 = S.scan.kind === 'range' ? Math.round(fK(S.state.freq)) : listK();
    if (k0 >= 0 && k0 <= n - 1) {
      const x = S.scan.kind === 'range' ? X(k0) : L * dpr + ((slot(k0) + 0.5) * (W - L * dpr - 10 * dpr)) / n,
        lv = S.state.level !== null ? (smooth() && S.lvView !== null && S.lvView !== undefined ? S.lvView : S.state.level) : shown()[k0],
        y = Y(Math.max(S.ylo + 2, Math.min(S.yhi - 2, lv === undefined || lv === null ? S.ylo : lv)));
      g.strokeStyle = '#4ade6b';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.arc(x, y, 7 * dpr, 0, 7);
      g.stroke();
      g.fillStyle = '#4ade6b';
      g.beginPath();
      g.arc(x, y, 2.5 * dpr, 0, 7);
      g.fill();
      const nm = nameL(),
        t1 = nm || fmt(S.state.freq) + ' MHz',
        t2 = (nm ? fmt(S.state.freq) + ' MHz · ' : '') + (lv === null || lv === undefined ? '' : Math.round(S.state.level ?? S.cur[k0] ?? lv) + ' dBm');
      g.font = `600 ${12 * dpr}px ${FONT}`;
      const w = Math.max(g.measureText(t1).width, g.measureText(t2).width) + 16 * dpr,
        bx = x + 14 * dpr + w > W ? x - 14 * dpr - w : x + 14 * dpr,
        by = Math.max(T * dpr, y - 20 * dpr);
      g.fillStyle = 'rgba(16,24,27,.92)';
      g.strokeStyle = '#4ade6b';
      g.lineWidth = dpr;
      g.beginPath();
      g.roundRect ? g.roundRect(bx, by, w, 38 * dpr, 7 * dpr) : g.rect(bx, by, w, 38 * dpr);
      g.fill();
      g.stroke();
      g.fillStyle = '#eef3f4';
      g.fillText(t1, bx + 8 * dpr, by + 15 * dpr);
      g.font = `${11 * dpr}px ${FONT}`;
      g.fillStyle = '#b3c5ca';
      g.fillText(t2, bx + 8 * dpr, by + 30 * dpr);
    }
  }
  if (S.pendingListen && S.scan.kind === 'range' && S.state.mode !== 'listen') {
    const k = fK(S.pendingListen.f); /* where it will listen: the line only, until it does */
    if (k >= 0 && k <= n - 1) {
      g.strokeStyle = 'rgba(74,222,107,.9)';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.moveTo(X(k), T * dpr);
      g.lineTo(X(k), H - B * dpr);
      g.stroke();
    }
  }
  if (S.state.mode === 'listen') {
    const k = S.scan.kind === 'range' ? fK(S.state.freq) : listK();
    if (k >= 0 && k <= n - 1) {
      const x = S.scan.kind === 'range' ? X(k) : L * dpr + ((slot(k) + 0.5) * (W - L * dpr - 10 * dpr)) / n;
      g.strokeStyle = 'rgba(74,222,107,.9)';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.moveTo(x, T * dpr);
      g.lineTo(x, H - B * dpr);
      g.stroke();
    }
  }
}
function emptyState() {
  // nothing swept yet: what to do, with the buttons for it
  const on = linked(),
    wait = !!S.port && !on,
    show = wait || !S.scan; /* connected, KScope not answering: this panel over the picture too */
  if (S.gateOn !== on) {
    S.gateOn = on;
    document.body.classList.toggle('noradio', !on);
    document.querySelectorAll('.sidescroll .card, .actcard, #lsActs, #srcRow').forEach((e) => {
      e.inert = !on;
    });
  } /* no radio (or its app not started): the cards pale, no clicks or keys into them */
  {
    const off = show && !on;
    if (S.picOff !== off) {
      S.picOff = off;
      const pc = $('pic').parentElement;
      pc.classList.toggle('picoff', off);
      pc.querySelectorAll('.pichead, .wfnote').forEach((e) => {
        e.inert = off;
      });
    }
  } /* no radio and nothing swept: the picture's card pale too, the panel's words clear over it (a picture left by a radio that went stays as it is) */
  $('picEmpty').classList.toggle('hidden', !show);
  if (!show) return;
  $('peTitle').textContent = on ? 'Ready' : wait ? 'Start KScope on the radio' : 'Connect your radio';
  $('peSub').textContent = on
    ? 'Choose a range, your channels or a frequency on the right, then press Start.'
    : wait
      ? 'The radio is connected, KScope is not running on it: start it (F, 7). The page finds it by itself.'
      : 'Start KScope on the radio (F, 7), plug in the USB cable, then Connect radio. Or look around first with the made-up demo radio.';
  $('peBtns').classList.toggle('hidden', on || wait);
  $('peRadios').classList.toggle('hidden', on || wait); /* the radios it is for: only while none is there */
  if (!S.scan || wait) $('sub').textContent = on ? 'choose what to scan' : wait ? 'KScope is not running on the radio' : 'connect a radio, or try without one';
}
let wfOff = null;
const wfData = []; /* the picture, and the readings it was made of (newest first): a new width redraws it from them */
function cmap(t) {
  t = Math.max(0, Math.min(1, t));
  const s = [
    [20, 28, 40],
    [30, 60, 120],
    [40, 150, 170],
    [240, 200, 60],
    [255, 90, 40]
  ];
  const p = t * (s.length - 1),
    i = Math.floor(p),
    k = p - i,
    a = s[i],
    b = s[Math.min(i + 1, s.length - 1)];
  return a.map((x, j) => Math.round(x + (b[j] - x) * k));
}
function wfCols() {
  // the waterfall's columns: a point each, or (more points than pixels) a pixel each
  const n = S.scan.count;
  if (S.scan.kind !== 'range') return n;
  const px = Math.max(1, Math.floor(wf.width - (L + RM) * dpr));
  return n > px ? px : n;
}
const wfSpan = () =>
  80 -
  0.6 *
    Math.max(0, Math.min(100, Number($('wfCon').value) || 0)); /* Contrast: how many dB the colours cover - 80 at the left, 50 in the middle, 20 at the right */
function paintRow(g, y, r, cols) {
  // one row; a column over several points shows their strongest, so a narrow signal never falls between pixels (as other firmwares' spectrums do)
  const n = r.v.length,
    im = g.createImageData(cols, 1);
  for (let c = 0; c < cols; c++) {
    const a = cols === n ? c : Math.floor((c * n) / cols),
      b = cols === n ? c + 1 : Math.max(a + 1, Math.floor(((c + 1) * n) / cols));
    let v = null,
      live = false;
    for (let k = a; k < b; k++) {
      const x = r.v[k];
      if (x !== null && x !== undefined && (v === null || x > v)) v = x;
      if (k === r.k0) live = true;
    }
    let col = v === null ? [27, 36, 39] : cmap((v - r.lo) / wfSpan());
    if (r.k0 >= 0 && !live) col = col.map((x) => Math.round(x * 0.3 + 12)); /* while it listens: the old sweep faded, the station's column live */
    im.data.set([...col, 255], c * 4);
  }
  g.putImageData(im, 0, y);
}
function wfBuild(cols) {
  // the picture again from the readings (a new width, or a new scan)
  wfOff = document.createElement('canvas');
  wfOff.width = cols;
  wfOff.height = 180;
  wfOff.n = S.scan.count;
  const g = wfOff.getContext('2d');
  wfData.forEach((r, y) => {
    if (r.v.length === S.scan.count) paintRow(g, y, r, cols);
  });
}
function addRow(listening) {
  // a waterfall row (nothing green on the waterfall)
  if (!S.scan) return;
  const n = S.scan.count,
    lo = $('wfAuto').checked && S.floor !== undefined ? S.floor - 3 : -125;
  const k0 = !listening ? -1 : S.scan.kind === 'range' ? Math.round(fK(S.state.freq)) : listK();
  const v = S.cur.slice(0, n);
  if (k0 >= 0 && k0 < n && S.state.level !== null) v[k0] = S.state.level;
  wfData.unshift({ v, k0, lo });
  if (wfData.length > 180) wfData.length = 180;
  const cols = wfCols();
  if (!wfOff || wfOff.width !== cols || wfOff.n !== n) wfBuild(cols);
  else {
    const g = wfOff.getContext('2d');
    g.drawImage(wfOff, 0, 1);
    paintRow(g, 0, wfData[0], cols);
  }
  S.wfRows++;
  S.wfT = performance.now();
  drawWf();
}
function drawWf() {
  if (S.frozen) return;
  const g = wf.getContext('2d');
  g.fillStyle = '#1b2427';
  g.fillRect(0, 0, wf.width, WH);
  if (!wfOff || !S.scan) return;
  if (S.scan.kind === 'range' && wfOff.width !== wfCols() && wfData.length) wfBuild(wfCols()); /* resized: the columns again */
  g.imageSmoothingEnabled = false;
  const age = performance.now() - (S.wfT || 0),
    dy = smooth() && age < 200 ? (-(1 - age / 200) * WH) / 180 : 0; /* Smooth: the new row slides in */
  if (dy && !S.wfAnim) {
    S.wfAnim = 1;
    requestAnimationFrame(() => {
      S.wfAnim = 0;
      drawWf();
    });
  }
  if (S.scan.kind === 'range') {
    // point k's column centred where the spectrum draws k (X(k)), so the two line up at any number of points; the half columns at the ends clipped
    const n = S.scan.count,
      pw = wf.width - (L + RM) * dpr,
      cw = n > 1 ? pw / (n - 1) : pw;
    g.save();
    g.beginPath();
    g.rect(L * dpr, 0, pw, WH);
    g.clip();
    g.drawImage(wfOff, 0, 0, wfOff.width, wfOff.height, L * dpr - cw / 2, dy, cw * n, WH);
    g.restore();
  } else {
    const n = S.scan.count,
      bw = (wf.width - L * dpr - 10 * dpr) / n;
    for (let k = 0; k < n; k++) g.drawImage(wfOff, k, 0, 1, wfOff.height, L * dpr + slot(k) * bw + bw * 0.18, dy, bw * 0.64, WH);
    for (let k = 0; k < n; k++)
      if (S.marks && S.marks.has(S.scan.mems[k])) {
        g.fillStyle = MARK;
        g.fillRect(L * dpr + slot(k) * bw + bw * 0.18, 0, bw * 0.64, 3 * dpr);
      } /* a marked channel: a cap in the mark's colour */
    if (S.hov && S.hov.k < n) {
      g.strokeStyle = overThr(S.hov.k) ? 'rgba(238,243,244,.9)' : '#f0a030';
      g.lineWidth = dpr;
      g.strokeRect(L * dpr + slot(S.hov.k) * bw + bw * 0.18 - dpr, 0.5 * dpr, bw * 0.64 + 2 * dpr, WH - dpr);
    }
  } /* the channel under the pointer */
  g.fillStyle = '#9fb3b8';
  g.font = `${11 * dpr}px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('now', ((L - 7) / 2) * dpr + 2 * dpr, 12 * dpr);
  g.textAlign = 'start';
  const per = S.sweepT.length > 1 ? (S.sweepT[S.sweepT.length - 1] - S.sweepT[0]) / (S.sweepT.length - 1) / 1000 : 0;
  if (per > 0) {
    // time marks in the margin: a row is a sweep, 180 rows top to bottom
    const rowPx = WH / 180,
      every = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200].find((t) => (t / per) * rowPx >= 34 * dpr) || 1800;
    g.textAlign = 'right';
    g.strokeStyle = 'rgba(159,179,184,.5)';
    g.lineWidth = dpr;
    for (let t = every; ; t += every) {
      const y = (t / per) * rowPx;
      if (y > WH - 6 * dpr) break;
      g.beginPath();
      g.moveTo((L - 4) * dpr, y);
      g.lineTo(L * dpr, y);
      g.stroke();
      g.fillText(t % 60 ? `-${t}s` : `-${t / 60}m`, (L - 7) * dpr, y + 4 * dpr);
    }
    g.textAlign = 'start';
  }
  $('wfSub').textContent = per ? `newest on top · the last ${Math.round(180 * per)} s` : 'newest on top';
}
