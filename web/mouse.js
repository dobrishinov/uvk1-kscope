// KScope page, part 6 of 11: the mouse on the spectrum and the waterfall.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- the mouse on the spectrum ----
function kAt(ev) {
  const r = spec.getBoundingClientRect(),
    x = ev.clientX - r.left;
  if (!S.scan || x < L) return null;
  const n = S.scan.count;
  if (S.scan.kind === 'range') return Math.max(0, Math.min(n - 1, Math.round(((x - L) / (r.width - L - RM)) * (n - 1))));
  const sl = Math.max(0, Math.min(n - 1, Math.floor((x - L) / ((r.width - L - 10) / n))));
  return S.scan.at ? S.scan.at[sl] : sl; /* the place under the pointer -> the channel standing there */
}
const freqAt = (k) => (S.scan.kind === 'range' ? kF(k) : S.scan.freqs[k]);
const SCALE_TIP = '<b>The dBm scale</b><br>drag: move it · wheel: stretch it<br>double click: automatic again';
spec.addEventListener('mousemove', (ev) => {
  const r = spec.getBoundingClientRect(),
    y = (ev.clientY - r.top) * dpr;
  if (S.drag) {
    const d = Math.round(dbAtY(y));
    $('thr').value = Math.max(THR_MIN, Math.min(THR_MAX, d));
    showLvl();
    drawSpec();
    return;
  }
  if (S.ydrag) {
    const d = Math.round(((ev.clientY - S.ydrag.y) / (r.height - B - T)) * (S.ydrag.hi - S.ydrag.lo));
    S.yManual = true;
    S.ylo = S.ydrag.lo + d;
    S.yhi = S.ydrag.hi + d;
    drawSpec();
    return;
  }
  if (S.selA !== undefined) {
    S.selB = Math.max(L, Math.min(r.width, ev.clientX - r.left));
    $('tip').style.display = 'none';
    drawSpec();
    return;
  }
  const onScale = ev.clientX - r.left < L; /* the dBm scale is the scale's alone: the threshold line is taken inside the picture */
  spec.style.cursor = onScale || Math.abs(y - Y(thr())) < 6 * dpr ? 'ns-resize' : 'crosshair';
  if (onScale) {
    hoverEnd();
    if (!TOUCH) showTip(ev, SCALE_TIP);
    return;
  }
  const k = kAt(ev);
  if (k === null) {
    hoverEnd();
    return;
  }
  hover(k, ev, 'spec');
});
spec.addEventListener('mouseleave', hoverEnd);
function hover(k, ev, on) {
  const was = S.hov && S.hov.k;
  S.hov = { k, ev, on };
  hoverTip();
  if (was !== k) {
    drawSpec();
    drawWf();
  }
} /* what the pointer is on: its card, and an outline on the spectrum and the waterfall */
function hoverEnd() {
  $('tip').style.display = 'none';
  $('wfCur').classList.add('hidden');
  if (S.hov) {
    S.hov = null;
    drawSpec();
    drawWf();
  }
}
function hoverTip() {
  // the card under the pointer, from the readings now: called again when a sweep ends or the level comes while the pointer rests
  const h = S.hov;
  if (!h || !S.scan || h.k >= S.scan.count) return;
  const k = h.k,
    f = freqAt(k),
    v = S.cur[k],
    nm = S.scan.kind === 'list' ? S.scan.names[k] || '' : nameOf(f),
    no = S.scan.kind === 'list' ? [S.scan.mems[k]] : S.channels.filter((c) => Math.abs(c.freq - f) < 125).map((c) => c.index),
    off = loffNow();
  const lv =
    v === undefined || v === null
      ? '-'
      : `${v} dBm` +
        (off >= 3 && S.state.mode !== 'listen'
          ? ` <span style="color:#b3c5ca">(about ${v + off} while listening)</span>`
          : ''); /* the sweep reads low, by Speed: what the radio would read there if it listened */
  const ct =
    S.scan.kind === 'list' && S.cthr && S.cthr[k]
      ? S.cthr[k] === 255
        ? 'skipped'
        : `usual level ${S.base && S.base[k] !== null ? Math.round(S.base[k]) : '?'} dBm · it stops above ${S.cthr[k] - 160} dBm`
      : '';
  showTip(
    h.ev,
    `<b>${fmt(f)} MHz</b>${nm ? ' · <b>' + esc(nm) + '</b>' : ''}${
      no.length
        ? ` · <b style="color:var(--amber)">Ch ${no
            .slice(0, 4)
            .map((i) => i + 1)
            .join(', ')}</b>`
        : ''
    } · ${lv}${ct ? '<br>' + ct : ''}${h.on === 'wf' ? '<br><span style="color:#b3c5ca">click: listen there</span>' : ''}`
  );
}
const overThr = (k) => {
  const v = shown()[k];
  if (v === undefined || v === null || S.learning) return false;
  return v >= ($('auto').checked && $('showCthr').checked && S.cthr && S.cthr[k] > 0 && S.cthr[k] < 255 ? S.cthr[k] - 160 : thr());
}; /* its bar is orange */
const colX = (k) =>
  S.scan.kind === 'range'
    ? X(k)
    : L * dpr +
      ((slot(k) + 0.5) * (W - L * dpr - 10 * dpr)) /
        S.scan.count; /* the middle of point k's column, in canvas pixels (the spectrum and the waterfall share it) */
function showTip(ev, html) {
  if (TOUCH) return;
  const tip = $('tip'),
    box = tip.parentElement.getBoundingClientRect();
  tip.innerHTML = html;
  tip.style.display = 'block';
  const w = tip.offsetWidth,
    h = tip.offsetHeight;
  let x = ev.clientX - box.left + 16,
    y = ev.clientY - box.top + 16;
  if (x + w > box.width - 6) x = ev.clientX - box.left - w - 16;
  if (y + h > box.height - 6) y = ev.clientY - box.top - h - 12;
  tip.style.left = Math.max(6, x) + 'px';
  tip.style.top = Math.max(6, y) + 'px';
}
function markBand() {
  // the band whose range this is lights up
  const [a, b] = rangeInputs();
  $('bands')
    .querySelectorAll('button')
    .forEach((x) => {
      const [p, q] = x.dataset.r.split(',').map((v) => Math.round(v * 100000));
      x.classList.toggle('on', Math.abs(p - a) < 50 && Math.abs(q - b) < 50);
    });
}
function setRange(a, b, push) {
  // a new range from a zoom: the inputs follow, the sweep restarts
  if (push !== false) {
    S.hist.push(rangeInputs());
    S.redo = [];
  }
  histBtns();
  a = Math.max(1800000, Math.round(a));
  b = Math.min(130000000, Math.round(b));
  if ($('rmode').querySelector('button.on').dataset.v === 'cs') {
    $('ctr').value = fmt((a + b) / 2);
    $('span').value = ((b - a) / 2 / 100000).toFixed(3);
  } else {
    $('from').value = fmt(a);
    $('to').value = fmt(b);
  }
  markBand();
  stepFromPoints();
  S.keepThr = !$('auto').checked;
  startRange(); /* a zoom or a move keeps a Manual threshold */
}
spec.addEventListener(
  'wheel',
  (ev) => {
    if (TOUCH) return; // zoom: the wheel narrows or widens the range around the pointer
    const r0 = spec.getBoundingClientRect();
    if (ev.clientX - r0.left < L) {
      ev.preventDefault();
      S.yManual = true;
      const d = ev.deltaY < 0 ? -10 : 10;
      S.ylo = Math.max(-160, Math.min(S.yhi - 20, S.ylo - d));
      drawSpec();
      return;
    } /* over the dBm scale: stretch it */
    if (!S.scan || S.scan.kind !== 'range' || (!S.port && !S.demo)) return;
    ev.preventDefault();
    const k = kAt(ev);
    if (k === null) return;
    const c = kF(k),
      [a0, b0] = rangeInputs(),
      z = ev.deltaY < 0 ? 0.5 : 2;
    let a = Math.round(c - (c - a0) * z),
      b = Math.round(c + (b0 - c) * z);
    if (b - a < 40000) return;
    a = Math.max(1800000, a);
    b = Math.min(130000000, b);
    if (!S.zoomT) {
      S.hist.push(rangeInputs());
      S.redo = [];
      histBtns();
    }
    clearTimeout(S.zoomT);
    S.zoomT = setTimeout(() => {
      S.zoomT = null;
      setRange(a, b, false);
    }, 350);
    if ($('rmode').querySelector('button.on').dataset.v === 'cs') {
      $('ctr').value = fmt((a + b) / 2);
      $('span').value = ((b - a) / 2 / 100000).toFixed(3);
    } else {
      $('from').value = fmt(a);
      $('to').value = fmt(b);
    }
  },
  { passive: false }
);
spec.addEventListener('mousedown', (ev) => {
  if (ev.button !== 0 || TOUCH) return;
  const r = spec.getBoundingClientRect();
  S.dragged = false;
  if (ev.clientX - r.left >= L && !S.learning && Math.abs((ev.clientY - r.top) * dpr - Y(thr())) < 6 * dpr) {
    S.drag = true;
    S.dragged = true;
    $('auto').checked = false;
    setThrMode();
    ev.preventDefault();
    return;
  }
  if (ev.clientX - r.left < L) {
    S.ydrag = { y: ev.clientY, lo: S.ylo, hi: S.yhi };
    $('tip').style.display = 'none';
    ev.preventDefault();
    return;
  } /* the dBm scale: drag it up or down */
  if (S.scan && S.scan.kind === 'range' && ev.clientX - r.left > L) {
    S.selA = ev.clientX - r.left;
    S.selB = undefined;
    ev.preventDefault();
  }
});
spec.addEventListener('dblclick', (ev) => {
  if (TOUCH) return;
  const r = spec.getBoundingClientRect();
  if (ev.clientX - r.left < L) {
    S.yManual = false;
    S.ylo = -130;
    S.yhi = -40;
    autoY();
    drawSpec();
    return;
  }
});
spec.addEventListener('contextmenu', (ev) => {
  // right click: center the range there
  ev.preventDefault();
  if (TOUCH || !S.scan || S.scan.kind !== 'range' || (!S.port && !S.demo)) return;
  const k = kAt(ev);
  if (k === null) return;
  const c = kF(k),
    [a, b] = rangeInputs(),
    w = (b - a) / 2;
  if ($('rmode').querySelector('button.on').dataset.v === 'cs') $('ctr').value = fmt(c);
  setRange(c - w, c + w);
});
window.addEventListener('mouseup', () => {
  if (S.ydrag) {
    S.ydrag = null;
    return;
  }
  if (S.drag) {
    S.drag = false;
    sendRule();
    drawSpec();
    setTimeout(() => {
      S.dragged = false;
    }, 0);
    return;
  }
  if (S.selA !== undefined) {
    // a drag across: zoom into it
    const a = S.selA,
      b = S.selB;
    S.selA = S.selB = undefined;
    if (b !== undefined && Math.abs(b - a) > 6) {
      S.dragged = true;
      const r = spec.getBoundingClientRect(),
        n = S.scan.count;
      const k = (x) => Math.max(0, Math.min(n - 1, Math.round(((x - L) / (r.width - L - RM)) * (n - 1))));
      const f0 = kF(k(Math.min(a, b))),
        f1 = kF(k(Math.max(a, b)));
      if (f1 - f0 >= 40000) setRange(f0, f1);
      else {
        const c = (f0 + f1) / 2;
        setRange(c - 20000, c + 20000);
      } /* small: 40 kHz around its middle */
    } else drawSpec();
  }
});
wf.addEventListener('mousemove', (ev) => {
  if (S.manual || !S.scan) {
    hoverEnd();
    return;
  }
  const r = wf.getBoundingClientRect(),
    x = ev.clientX - r.left;
  if (x < L) {
    hoverEnd();
    return;
  }
  const k = kAt(ev);
  if (k === null) return;
  $('wfCur').style.left = colX(k) / dpr + 'px';
  $('wfCur').classList.toggle(
    'hidden',
    S.scan.kind === 'list'
  ); /* a range: the line on the point; channels: the column outlined (a line would stand off the channel's middle) */
  hover(k, ev, 'wf');
});
wf.addEventListener('mouseleave', hoverEnd);
wf.addEventListener('click', (ev) => {
  if (S.manual || !S.scan) return;
  const k = kAt(ev);
  if (k === null) return;
  const f = S.scan.kind === 'list' ? S.scan.freqs[k] : freqAt(k);
  if (inPath(f)) pick(k);
});
function pick(k) {
  const f = freqAt(k);
  if (S.scan.kind === 'list') S.lwant = { k, f };
  listenAt(f);
} /* listen on point or channel k of the picture; a channel is remembered by its place: two may share a frequency */
spec.addEventListener('click', (ev) => {
  if (S.dragged) {
    S.dragged = false;
    return;
  }
  const k = kAt(ev);
  // paused too: one click listens, here as on the waterfall
  if (k === null || (!S.port && !S.demo)) return;
  const f = freqAt(k);
  if (!inPath(f)) return;
  pick(k);
});
