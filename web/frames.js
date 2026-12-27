// KScope page, part 3 of 11: frames from the radio: sweeps, the noise and the thresholds, the now card, the FM receiver, Activity.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- frames from the radio ----
function onFrame(f) {
  if (f.kind === 'state' && f.version && (!S.info || (!S.demo && S.info.version !== f.version))) {
    /* the radio's app is here, or another one was started so soon after it that no HELLO was missed */
    if (S.info) onBattery(null);
    S.info = { version: f.version, lo: 1800000, hi: 130000000 };
    $('region').textContent = 'The radio tunes 18 - 630 MHz and 840 - 1300 MHz, and switches between its VHF and UHF inputs by itself.';
    appUp();
  }
  if (f.kind === 'info') {
    S.info = f;
    $('connText').textContent = (S.demo ? 'demo radio' : 'Radio App ' + f.version) + ' · connected';
  } /* as with a radio: the radio's app sends no VFO, so the demo shows none */
  /* the demo radio only (the app sends STATE) */
  else if (f.kind === 'channel') {
    if (!S.channels.some((c) => c.index === f.index)) S.channels.push(f);
  } else if (f.kind === 'listname') S.listNames[f.list] = f.name;
  else if (f.kind === 'fmch') {
    S.fmList = S.fmList || new Array(48).fill(0);
    f.list.forEach((v, i) => {
      if (f.first + i < 48) S.fmList[f.first + i] = v === 0xffff ? 0 : v;
    });
    S.fmDirty = false;
    renderFmList();
  } else if (f.kind === 'skipped') {
    S.skips = S.skips || [];
    if (!S.skips.some((x) => Math.abs(x - f.freq) < 125)) {
      S.skips.push(f.freq);
      save();
    }
    renderSkips();
    if (S.scan && S.scan.kind === 'list' && S.cthr && S.scan.freqs.some((x, k) => Math.abs(x - f.freq) < 125 && S.cthr[k] !== 255)) {
      S.scan.freqs.forEach((x, k) => {
        if (Math.abs(x - f.freq) < 125) S.cthr[k] = 255;
      });
      sendThr(true);
    }
  } /* every channel on that frequency (two lists may hold it) */
  else if (f.kind === 'end' && $('autoStart').checked && !S.autoDone && !running()) {
    S.autoDone = true;
    setTimeout(() => {
      S.lastListen = (loadSaved() || {}).lastListen || null;
      if (!running()) $('go').click();
      setTimeout(fmBack, 600);
    }, 300);
  }
  if (f.kind === 'end') {
    S.listed = true;
    S.channels.sort((a, b) => a.index - b.index);
    const kept = (loadSaved() || {}).sel;
    S.sel = new Set(S.channels.filter((c) => inPath(c.freq) && (!kept || kept.includes(c.index))).map((c) => c.index));
    renderChannels();
  } else if (f.kind === 'points') onPoints(f);
  else if (f.kind === 'state') onState(f);
  else if (f.kind === 'battery') onBattery(f);
}
const inPath = (f) => !S.info || (f >= S.info.lo && f <= S.info.hi && !(f >= 63000000 && f < 84000000));
function onPoints(f) {
  if (!S.scan || f.list !== (S.scan.kind === 'list')) return;
  for (let i = 0; i < f.levels.length; i++) {
    const k = f.first + i * f.stride;
    S.cur[k] = f.levels[i];
    feed(k, f.levels[i]);
    if (f.levels[i] !== null && (S.peak[k] === undefined || f.levels[i] > S.peak[k])) S.peak[k] = f.levels[i];
  }
  if (S.act === 1) logOver(f); // Log: the page writes what went over the threshold
  if (f.end || (f.stride === 1 && f.first + f.levels.length >= S.scan.count)) {
    // a sweep is complete (the radio flags its last frame)
    const lv = S.cur
      .slice(0, S.scan.count)
      .filter((v) => v !== null && v !== undefined)
      .sort((a, b) => a - b);
    if (lv.length) {
      // the noise: the warm-up takes each sweep's, then it follows slowly (3/4 old + 1/4 new) and moves in whole dB only past 1.5 dB, so the
      // waterfall's colours and the threshold keep still (armel)
      const raw = lv[Math.floor(lv.length / 4)];
      S.floorF = S.floorF === undefined || S.learning ? raw : (S.floorF * 3 + raw) / 4;
      if (S.floor === undefined || S.learning || Math.abs(S.floorF - S.floor) >= 1.5) S.floor = Math.round(S.floorF);
      $('floor').textContent = `${S.floor} dBm`;
      showLvl();
      if ($('auto').checked && document.activeElement !== $('thr')) {
        const t = Math.max(THR_MIN, Math.min(-30, S.floor + margin()));
        if (S.learning || Math.abs(t - thr()) >= 2) {
          $('thr').value = t;
          showLvl();
        }
      }
    }
    if (S.scan.kind === 'list') learnChannels();
    if (S.state.fm) {
      fmBtns();
      renderNow();
    } else if (fmRange() && !S.learning && !S.fmHold && Number(segVal('act').v) === 0 && !S.manual) {
      const p = fmPeaks();
      if (p.length) {
        let best = p[0],
          bv = -999;
        for (const f of p) {
          const v = S.cur[Math.round(fK(f * 10000))];
          if (v > bv) {
            bv = v;
            best = f;
          }
        }
        write(P.cmd.fm(best));
      }
    } /* the strongest station to the FM chip */
    if (S.scan.kind !== 'list') S.sweeps = (S.sweeps || 0) + 1;
    // channels sweep in a blink - the warm-up is at least 2 s and 10 sweeps (or 5 s), so each channel's noise is learned from enough readings
    const list = S.scan.kind === 'list';
    const age = performance.now() - S.t0;
    if (S.learning && S.sweeps >= warmN() && age >= (list ? 2000 : 1000) && (!list || S.sweeps >= 10 || age >= 5000)) {
      // channels: 10 sweeps, or 5 s for a long list (123 channels on Precise: about a second a sweep)
      S.learning = false;
      S.loff = undefined;
      loffNote();
      S.ruleHold = true;
      renderNow();
      // not when a listen was asked for (Frequency, a click); not beside the FM receiver (a LISTEN turns it off for a second, and nothing stops there
      // anyway)
      (S.scan.kind === 'list' && $('auto').checked && $('showCthr').checked ? (learnChannels(true), sendThr(true)) : Promise.resolve())
        .then(() => ((S.port || S.demo) && !S.state.paused && !S.manual && S.mode !== 'freq' && !S.state.fm && !fmRange() ? calibrate() : 0))
        .then(() => {
          S.ruleHold = false;
          sendRule();
          renderNow();
        });
      // thresholds, the calibration, then the rule that lets it stop
    } /* channels: every threshold at the radio before it may stop */
    if (S.pendingListen && !S.learning) {
      const p = S.pendingListen;
      S.pendingListen = null;
      S.manual = true;
      S.manualAt = performance.now();
      write(P.cmd.listen(p.f, p.f >= 10800000 && p.f <= 13700000));
    } /* the warm-up's sweeps are in the picture: now it listens there */
    /* warm-up: 3 sweeps (2 s at least) only measure, then it stops on what is over */
    else if (!S.learning && !S.ruleHold && $('auto').checked) sendRule(); /* not while the warm-up's end is still sending (the thresholds, the calibration) */
    if (f4() && !S.yManual) f4Y();
    else autoY();
    if (S.afterSweep) {
      const go = S.afterSweep;
      S.afterSweep = null;
      go();
    }
    if (S.hov) hoverTip(); /* the card under a resting pointer follows the readings */
    addRow();
    const now = performance.now();
    S.sweepT.push(now);
    while (S.sweepT.length > 6) S.sweepT.shift();
    const per = S.sweepT.length > 1 ? (S.sweepT[S.sweepT.length - 1] - S.sweepT[0]) / (S.sweepT.length - 1) / 1000 : 0;
    $('sweepInfo').textContent =
      `${S.scan.count} ${S.scan.kind === 'list' ? 'channels' : 'points'}` +
      (per ? (per < 0.05 ? ' · more than 20 sweeps/s' : ` · ${per.toFixed(1)} s a sweep · ${(1 / per).toFixed(1)} sweeps/s`) : '');
    for (let k = 0; k < S.scan.count; k++) S.peak[k] = S.peak[k] === undefined ? undefined : S.peak[k] - 0.5; // peak hold decays slowly
  }
  drawSpec();
}
function learnChannels(again) {
  // Auto for channels: each channel's own noise, its threshold 10 dB over it
  const n = S.scan.count;
  if (!again) S.sweeps = (S.sweeps || 0) + 1;
  for (let k = 0; k < n && !again; k++) {
    const v = S.cur[k];
    if (v === null || v === undefined) continue;
    const b = S.base[k];
    S.base[k] = b === null ? v : v < b ? (b * 3 + v) / 4 : b + Math.min(0.3, (v - b) / 20); /* falls quickly, rises slowly: the noise, not the stations */
    if (!S.npk) S.npk = [];
    // the loudest of its noise: anything in the warm-up, later only what stays under its threshold (a station over it is not noise); falls 0.05
    // dB a sweep
    const p = S.npk[k],
      th = S.cthr[k] > 0 && S.cthr[k] < 255 ? S.cthr[k] - 160 : thr();
    S.npk[k] = Math.min(S.base[k] + 25, p === null || p === undefined ? v : v > p ? (S.learning || v < th ? v : p) : Math.max(S.base[k], p - 0.05));
    // at most 25 dB over its noise: a station talking during the warm-up would hold it up for 20 minutes; this way it comes down with the noise
  }
  if (!$('auto').checked || !$('showCthr').checked || S.sweeps < Math.min(3, warmN()))
    return; /* ready by the warm-up's end: a sweep later, and that sweep would stop on the common threshold */
  // Ignore channels noisy from the start: no cap, over the loudest of its noise + 4 dB
  // a channel's noise counts up to 12 dB over the common noise: a station that never stops is not noise
  const loud = $('loudCh').checked,
    cap = loud ? Infinity : S.floor === undefined ? -90 : S.floor + 12,
    mg = margin();
  for (let k = 0; k < n; k++)
    S.cthr[k] = skipped({ freq: S.scan.freqs[k] })
      ? 255
      : S.base[k] === null
        ? 0
        : Math.max(
            1,
            Math.min(254, Math.round(Math.max(Math.min(S.base[k], cap) + mg, loud && S.npk[k] !== null && S.npk[k] !== undefined ? S.npk[k] + 4 : -999) + 160))
          );
  sendThr();
}
function sendThr(force) {
  // only what changed by 2 dB or more, a frame (64) at a time, paced
  const now = performance.now();
  if (!force && S.thrT && now - S.thrT < 3000) return;
  S.thrT = now;
  const old = S.sentThr || [],
    sent = (S.sentThr = S.cthr.slice()),
    scan = S.scan,
    cthr = S.cthr;
  let o = 0;
  const go = async () => {
    for (; o < cthr.length; o += 64) {
      // The frames go one at a time with a wait between them. A new scan started meanwhile (a range has no channels, another list has
      // its own thresholds) ends this sending: what is left belongs to a scan that is over.
      if (S.scan !== scan || S.cthr !== cthr) return;
      const part = cthr
        .slice(o, o + 64)
        .map((v, i) => (skipped({ freq: scan.freqs[o + i] }) ? 255 : v)); /* skipped as it is when the frame goes (a Skip may come between) */
      part.forEach((v, i) => {
        sent[o + i] = v;
      });
      if (!force && part.every((v, i) => Math.abs(v - (old[o + i] || 0)) < 2)) continue;
      await write(P.cmd.thr(o, part));
      await sleep(60);
    }
  };
  return go();
}
function logOver(f) {
  // the levels over the threshold, as HITs of the page's own
  for (let i = 0; i < f.levels.length; i++) {
    const v = f.levels[i],
      k0 = f.first + i * f.stride,
      t = S.scan.kind === 'list' && S.cthr && S.cthr[k0] ? S.cthr[k0] - 160 : thr();
    if (v === null || v < t) continue;
    const k = k0,
      freq = S.scan.kind === 'range' ? kF(k) : S.scan.freqs[k];
    onHit({ kind: 'hit', freq, peak: v, length: 0, logged: true });
  }
}
function fmBtns() {
  const p = fmPeaks().filter((x) => x !== S.state.fm);
  $('fmPrev').disabled = $('fmNext').disabled = !p.length;
} /* nothing over the threshold: nowhere to go */
function fmContext() {
  // where broadcast FM is: the FM stations, the Main | FM chip switch (in Squelch's place), the green chip on top
  const lf = S.state.mode === 'listen' ? S.state.freq : 0;
  const fmBand = running() && S.scan.kind === 'range' && isFmBc(S.scan.first) && isFmBc(lastF()); /* the range swept is broadcast FM */
  const src = !!((S.state.fm || (lf ? isFmBc(lf) && (S.manual || chipOk()) : fmBand)) && (S.port || S.demo)); /* elsewhere it is always the main receiver */
  $('srcRow').classList.toggle('hidden', !src);
  $('lsActs').classList.toggle(
    'hidden',
    src && srcNow() !== 'main'
  ); /* with Main the squelch decides the sound, so it is shown (hidden, Squelch Off meant nothing heard and no reason seen) */
  setSeg('srcSeg', $('srcSeg').querySelector(`button[data-v="${srcNow()}"]`));
  skipVis();
  $('fmStations').classList.toggle(
    'hidden',
    !(src && srcNow() === 'chip')
  ); /* FM STATIONS in the now card: while the FM receiver is the one for broadcast FM */
}
const srcNow = () => (S.state.fm ? 'chip' : S.state.mode === 'listen' ? 'main' : segVal('fmSnd').v); /* what plays broadcast FM now (or would) */
const SHORT = {
  'Stopped on a signal': 'Stopped',
  'FM receiver': 'FM',
  'On your frequency': 'Listening'
}; /* the now card's status words, short (it sits right of the frequency) */
function warmLeft() {
  // seconds until it may stop: the rest of the warm-up + the second of measuring; null while a sweep's time is not known
  if (S.ruleHold) return 1;
  const now = performance.now(),
    age = now - S.t0,
    n = S.sweeps || 0,
    per = S.sweepT.length > 1 ? (S.sweepT[S.sweepT.length - 1] - S.sweepT[0]) / (S.sweepT.length - 1) : n ? age / n : null;
  if (per === null) return null;
  const list = S.scan.kind === 'list',
    need = Math.max(0, warmN() - n) * per;
  const ms = list ? Math.max(need, 2000 - age, Math.min(Math.max(0, 10 - n) * per, 5000 - age)) : Math.max(need, 1000 - age);
  return Math.max(1, Math.ceil((Math.max(0, ms) + 1000) / 1000));
}
function noiseScale(nz) {
  // the bar's mark at the noise and the scale in dB over it (the bar is -130 ... -40 dBm); null: nothing (the row stays, empty)
  const key = nz === null ? '' : String(nz);
  $('nMark').classList.toggle('hidden', nz === null);
  $('nScale').parentElement.classList.toggle('noscale', nz === null);
  // no scale: the words on the middle of the room under the bar
  if (S.nzKey === key) return;
  S.nzKey = key;
  if (nz === null) {
    $('nScale').innerHTML = '';
    return;
  }
  const pos = (d) => Math.max(0, Math.min(100, ((d + 130) / 90) * 100)),
    p0 = pos(nz);
  let h = `<b class="n${p0 < 6 ? ' l' : ''}" style="left:${p0}%">noise</b>`;
  $('nMark').firstChild.style.width = p0 + '%';
  $('nMark').lastChild.style.left = p0 + '%';
  for (let d = 5; nz + d <= -40; d += 5) {
    const p = pos(nz + d);
    h += `<i class="${d % 10 ? 'half' : ''}" style="left:${p}%"></i>`;
    if (d % 10 === 0 && p <= 96) h += `<b style="left:${p}%">+${d}</b>`;
  }
  $('nScale').innerHTML = h;
}
function renderNow() {
  // the now card's slots from the state: listening, the FM chip, sweeping, idle; one height in all
  const st = S.state,
    L = st.mode === 'listen',
    F = !!st.fm && !L,
    scanning = st.mode === 'range' || st.mode === 'list',
    card = $('listenCard');
  card.classList.toggle('is-listen', L);
  card.classList.toggle('is-fm', F);
  card.classList.toggle('is-run', !L && !F && scanning && !st.paused);
  {
    const rest = !L && !F && !(scanning && !st.paused),
      paused =
        rest &&
        ((scanning && !!st.paused) ||
          (!!S.freqPaused &&
            S.mode === 'freq' &&
            st.mode === 'idle')); /* the line at rest says why: no radio (coral), ready (green), paused (the mark standing still) */
    card.classList.toggle('is-paused', paused);
    card.classList.toggle('is-off', rest && !paused && !linked());
    card.classList.toggle('is-ready', rest && !paused && linked());
  }
  let title,
    big,
    name = '',
    text,
    lvl = null,
    tone = '',
    nz = null; /* nz: the noise the level stands over */
  if (L) {
    title = S.manual ? 'On your frequency' : 'Stopped on a signal';
    big = `${fmt(st.freq)} <span>MHz</span>`;
    name = nameL(st.freq);
    lvl = st.level;
    nz = S.floor === undefined ? null : S.floor + loffNow(); /* the noise as the radio reads it while listening: the sweep's + what listening reads more */
    text =
      `${st.level === null ? '-' : st.level} dBm · ` +
      (S.manual ? 'until you press Pause' : st.stay ? 'stays until you press Continue' : 'back to the sweep when it ends');
    tone = st.tone || '';
  } else if (F) {
    const f = st.fm * 10000,
      k = S.scan && S.scan.kind === 'range' ? Math.round(fK(f)) : -1,
      v = k >= 0 ? S.cur[k] : null;
    title = 'FM receiver';
    big = `${(st.fm / 10).toFixed(1)} <span>MHz</span>`;
    name = nameOf(f);
    lvl = v === undefined ? null : v;
    nz = S.floor === undefined ? null : S.floor; /* its level is the sweep's: over the sweep's noise */
    text = (lvl === null ? '' : `${lvl} dBm · `) + (S.avPaused && st.paused ? AV_NOTE : "using the radio's FM receiver");
  } else if (scanning && S.scan) {
    const warm = (S.learning || S.ruleHold) && S.act === 0,
      left = warm ? warmLeft() : null; /* the warm-up in the now card, where you look */
    title = st.paused ? 'Paused' : warm ? 'Warm-up' : 'Running';
    big = S.scan.kind === 'range' ? `${fmt(S.scan.first)} - ${fmt(lastF())} <span>MHz</span>` : `${S.scan.count} <span>channels</span>`;
    text =
      S.pendingListen && !st.paused
        ? `listens on ${fmt(S.pendingListen.f)} MHz after the warm-up`
        : st.paused
          ? 'Resume carries on'
          : warm
            ? `no stops yet: ${S.ruleHold ? 'measuring the level' : 'learning the noise'}${left === null ? '' : ` · ${left} s left`}`
            : (S.scan.kind === 'list' ? S.scan.group + ' · ' : '') +
              (S.act === 0 ? 'stops on a signal over the threshold' : S.act === 1 ? 'notes what is over the threshold' : 'just sweeps');
  } else if (S.freqPaused && S.mode === 'freq' && st.mode === 'idle') {
    title = 'Paused';
    big = `${fmt(S.freqPaused)} <span>MHz</span>`;
    name = nameOf(S.freqPaused);
    text = 'Resume listens there again';
  } else {
    const on = linked(),
      wait = !!S.port && !on;
    title = 'Not running';
    big = on ? 'Ready' : wait ? 'Waiting' : 'No radio';
    text = on ? 'Choose what to scan, then Start.' : wait ? 'Start KScope on the radio: F, 7.' : 'Connect the radio, or try without one.';
  }
  $('lsTitle').textContent = SHORT[title] || title;
  $('lf').innerHTML = big;
  $('lf').classList.toggle('sm', !L && !F && title !== 'Paused');
  $('ln').textContent = name || '';
  $('lm').style.width = lvl === null ? '0' : Math.max(0, Math.min(100, ((lvl + 130) / 90) * 100)) + '%';
  $('lmBox').classList.toggle('hidden', !(L || F));
  $('lsAnim').classList.toggle('hidden', L || F);
  $('lsAnim').classList.toggle('on', !L && !F && scanning && !st.paused);
  const ov = lvl === null || nz === null ? null : Math.max(0, Math.round(lvl - nz));
  $('ll').title = L ? text : ''; /* the tag takes room: the whole line in its hint */
  $('ll').innerHTML =
    (L ? modeTag(st) : '') +
    (ov === null ? esc(text) : esc(text).replace(' dBm', ` dBm · <b title="Over the noise the radio reads here (${nz} dBm)">+${ov} dB</b>`)).replace(
      AV_NOTE,
      `<span class="avnote">${AV_NOTE}</span>`
    );
  $('tone').textContent = tone;
  noiseScale(L || F ? nz : null);
  $('scanBtns').classList.toggle('hidden', F);
  $('fmBtns').classList.toggle('hidden', !F);
  $('resume').disabled = !L || S.manual;
  $('skip').disabled = !L || S.manual; /* only when it stopped on a signal */
}
function modeTag(st) {
  // the mode the radio listens in: chosen by hand, or what Auto took. Auto is AM in the airband (108 - 137 MHz), FM elsewhere; a radio app
  // before 1.0.1 took FM for a stop of its own there too
  const m = Number(segVal('rxm').v);
  if (m) return `<span class="md" title="Receiver, Mode: chosen by hand">${['', 'FM', 'AM', 'USB'][m]}</span>`;
  const am = st.freq >= 10800000 && st.freq <= 13700000 && (st.stay || S.manual || !!S.demo || verAtLeast(S.info && S.info.version, '1.0.1'));
  return `<span class="md" title="Mode Auto: AM in the airband (108 - 137 MHz), FM elsewhere">${am ? 'AM' : 'FM'} · Auto</span>`;
}
function showFm() {
  // the FM chip, playing beside the sweep
  const f = S.state.fm;
  if (f) fmBtns();
  renderNow();
  fmContext();
  S.lastListen = f ? { fm: f } : null; /* what comes back after a reconnect: nothing once it is off */
  renderFmList();
}
function fmPeaks() {
  // the stations over the threshold on the live spectrum (one per peak, on 100 kHz)
  if (!S.scan || S.scan.kind !== 'range') return [];
  const out = [],
    n = S.scan.count,
    t = thr();
  for (let k = 0; k < n; k++) {
    const v = S.cur[k];
    if (v === null || v === undefined || v < t) continue;
    if ((k > 0 && S.cur[k - 1] > v) || (k < n - 1 && S.cur[k + 1] >= v)) continue;
    const f = Math.round(kF(k) / 10000);
    if (isFmBc(f * 10000) && !out.includes(f)) out.push(f);
  }
  return out.sort((a, b) => a - b);
}
function fmStep(dir) {
  const p = fmPeaks(),
    cur = S.state.fm || 0;
  const next = dir > 0 ? p.find((f) => f > cur) || p[0] : [...p].reverse().find((f) => f < cur) || p[p.length - 1];
  if (next) write(P.cmd.fm(next));
}
function renderFmList() {
  const L = S.fmList || [];
  $('fmN').textContent = L.filter((v) => v).length ? `(${L.filter((v) => v).length})` : '';
  $('fmSave').disabled = !S.fmDirty;
  if (!S.fmList) return;
  $('fmList').innerHTML =
    L.map((v, i) =>
      v
        ? `<div class="fmrow${S.state.fm === v ? ' on' : ''}"><button data-p="${i}" title="Play it on the FM receiver"><svg class="ic"><use href="#i-play"/></svg></button><b>${(v / 10).toFixed(1)}</b><button data-x="${i}" title="Take it out of the list (Save to radio keeps the change)"><svg class="ic"><use href="#i-x"/></svg></button></div>`
        : ''
    ).join('') || '<span class="empty">None saved.</span>';
}
function playFm(f01) {
  // a station: in the FM band's sweep, then the FM chip on it
  if (!S.port && !S.demo) return;
  S.fmHold = false;
  if (!(running() && S.scan && S.scan.kind === 'range' && isFmBc(S.scan.first) && isFmBc(lastF()))) {
    if (S.mode !== 'range') $('mode').querySelector('button[data-mode=range]').click();
    const fb = $('bands').querySelector('button[data-r="88,108"]');
    if (fb) fb.click();
    startRange();
  }
  write(P.cmd.fm(f01));
}
function showListen() {
  /* a state that is not listening ends "your frequency" - not the one that comes first when the FM chip goes off for it */
  if (S.state.mode === 'listen') S.manualAt = 0; /* the listening asked for has come */
  else if (S.manual && !S.pendingListen && performance.now() - (S.manualAt || 0) > 1500) {
    S.manual = false;
    drawSpec();
    drawWf();
  }
  renderNow();
  fmContext();
}
function onTyped() {
  // listening on the frequency typed (then the button is Stop)
  const st = S.state,
    f = MHz($('lsF').value);
  if (S.pendingListen) return !(f > 0) || Math.abs(f - S.pendingListen.f) < 50; /* on its way there */
  if (!S.manual || !(st.mode === 'listen' || st.fm)) return false;
  return !(f > 0) || Math.abs(f - (st.fm ? st.fm * 10000 : st.freq)) < 50;
}
function setGo() {
  const st = S.state,
    scanning =
      !S.manual && (st.mode === 'range' || st.mode === 'list' || st.mode === 'listen') && S.scan && S.scan.kind === (S.mode === 'range' ? 'range' : 'list');
  const typedPaused = S.freqPaused && Math.abs(MHz($('lsF').value) - S.freqPaused) < 50 && st.mode === 'idle';
  const other = !scanning && running() && !S.manual; /* something else runs: Start starts what the tab shows */
  const [ic, t] =
    S.mode === 'freq'
      ? onTyped()
        ? ['pause', 'Pause']
        : typedPaused
          ? ['play', 'Resume']
          : ['play', 'Listen']
      : S.manual
        ? ['play', 'Start scan']
        : !scanning
          ? ['play', other ? (S.mode === 'range' ? 'Start range scan' : 'Start channel scan') : 'Start']
          : st.paused
            ? ['play', 'Resume']
            : ['pause', 'Pause'];
  if ($('go').dataset.t !== t) {
    $('go').dataset.t = t;
    $('go').innerHTML = `<svg class="ic"><use href="#i-${ic}"/></svg><span>${t}</span>`;
  }
}
const skipped = (c) => (S.skips || []).some((x) => Math.abs(x - c.freq) < 125);
// also while broadcast FM is swept for the FM chip (before it plays)
const skipVis = () =>
  $('skipBox').classList.toggle(
    'hidden',
    !(S.skips || []).length || !!S.state.fm || (!$('srcRow').classList.contains('hidden') && srcNow() === 'chip')
  ); /* not beside the FM chip: Prev / Stop / Next go by its stations */
function renderSkips() {
  const L = S.skips || [];
  skipVis();
  $('skipN').textContent =
    L.length > 1
      ? `${L.length} in all`
      : ''; /* under the now card's buttons, after a line; kept in this browser (save); how many, then Clear, under the word */
  $('skipList').innerHTML = L.map(
    (f, i) =>
      `<span class="rchip"><button data-go="${f}" title="Listen on ${fmt(f)} MHz now (the sweep still skips it)"><span>${fmt(f)}${nameOf(f) ? ` <small>${esc(nameOf(f))}</small>` : ''}</span></button><button class="rx" data-i="${i}" title="Stop on it again"><svg class="ic"><use href="#i-x"/></svg></button></span>`
  ).join('');
}
const loffNote = () => {
  $('floorWrap').title =
    'The noise the Auto threshold is set from (a quarter of the levels of the last sweep are under it).' +
    (S.loff === undefined ? '' : ` While it listens the radio reads ${S.loff} dB more than this sweep read (measured at this Start; the radio allows for it).`);
}; /* in the noise's hint, not a line in the card */
async function calibrate() {
  // how much more the radio reads while it listens than the sweep read (the sweep reads soon after tuning, the level still rising): a short silent
  // listen on the quietest point
  const n = S.scan.count;
  let k = -1,
    lo = 999;
  for (let i = 0; i < n; i++) {
    const v = S.scan.kind === 'list' ? S.base[i] : S.cur[i],
      f = freqAt(i);
    if (v !== null && v !== undefined && v < lo && !skipped({ freq: f }) && inPath(f)) {
      lo = v;
      k = i;
    }
  }
  if (k < 0) return;
  if (S.scan.kind !== 'list' && S.floor !== undefined)
    lo = S.floor; /* a range: the difference from its noise (the floor), as the end of a stop compares with it */
  const c = (S.calib = { f: freqAt(k), lv: [], sent: performance.now() });
  write(P.cmd.sq(2));
  write(P.cmd.listen(c.f, false));
  await sleep(1000); /* Squelch off: nothing is heard */
  const lv = c.lv.slice(1).sort((a, b) => a - b);
  c.done = true;
  write(P.cmd.sq(sqNow()));
  if (S.calib === c) write(P.cmd.resume());
  else return; /* paused or stopped meanwhile: left as it is */
  if (lv.length) S.loff = Math.max(0, Math.round(lv[lv.length >> 1] - lo));
  loffNote();
}
function onState(f) {
  if (S.calib) {
    if (f.mode === 'listen' && f.freq === S.calib.f) {
      if (f.level !== null && !S.calib.done) S.calib.lv.push(f.level);
      return;
    }
    if (S.calib.done || f.paused || (S.calib.sent && performance.now() - S.calib.sent > 300)) S.calib = null;
    else return;
    // a pause, or anything else, ends it
  } /* the calibration's listen: not shown, not in Activity */
  if (f.mode === 'listen' && !f.stay && !S.manual && S.state.mode !== 'listen' && skipped({ freq: f.freq })) {
    if (S.autoSkip !== f.freq || performance.now() - S.autoSkipT > 1500) {
      S.autoSkip = f.freq;
      S.autoSkipT = performance.now();
      write(P.cmd.skip());
    }
    return;
  } /* a stop on a skipped one (the radio started again and forgot its list): skipped at once, the radio keeps it from then */
  const ses0 = S.ses,
    fm0 = S.fmSes;
  if (f.mode === 'idle' && S.expectRun && S.state.mode !== 'idle' && !S.restarting && (S.port || S.demo)) {
    /* the radio's KScope started again (or the cable came back): carry on where it was */
    S.restarting = true;
    setTimeout(() => {
      S.restarting = false;
      if (!S.expectRun || !(S.port || S.demo)) return;
      sendRule(); /* (where the sound goes is told by write(): the radio is idle, and the scan is about to start) */
      sendRx();
      (S.scan && S.scan.kind === 'list' ? startList : startRange)();
      setTimeout(fmBack, 400);
    }, 300);
  }
  if ((f.fm || 0) !== (S.state.fm || 0)) {
    /* the FM chip: a row in Activity when it stops or moves */
    if (S.fmSes) {
      const x = S.fmSes,
        k = S.scan && S.scan.kind === 'range' ? Math.round(fK(x.f * 10000)) : -1;
      onHit({
        kind: 'hit',
        t0: x.t,
        freq: x.f * 10000,
        peak: k >= 0 && S.peak[k] !== undefined ? Math.round(S.peak[k]) : '-',
        length: (new Date() - x.t) / 1000,
        logged: false,
        fm: true
      });
    }
    S.fmSes = f.fm ? { f: f.fm, t: new Date() } : null;
  }
  if ((f.fm || 0) !== (S.state.fm || 0))
    setTimeout(() => {
      showFm();
      skipVis();
    }, 0);
  if (
    f.mode === 'listen' &&
    S.state.mode !== 'listen' &&
    !S.manual &&
    !f.fm &&
    !S.fmHold &&
    chipOk() &&
    isFmBc(f.freq) &&
    segVal('fmSnd').v === 'chip' &&
    !(performance.now() < (S.noTake || 0)) &&
    !skipped({ freq: f.freq })
  )
    write(P.cmd.fm(Math.round(f.freq / 10000))); /* a stop of its own on a broadcast station: the FM chip plays it */
  const into =
    f.mode === 'listen' &&
    S.state.mode !== 'listen'; /* the waterfall timer starts once, when listening starts (started again at every state it would never run out) */
  if (f.mode !== 'listen') {
    clearInterval(S.lwT);
    S.lwT = null;
  } else if (into) {
    clearInterval(S.lwT);
    const per = S.sweepT.length > 1 ? (S.sweepT[S.sweepT.length - 1] - S.sweepT[0]) / (S.sweepT.length - 1) : 500;
    S.lwT = setInterval(
      () => {
        if (S.state.mode === 'listen') addRow(true);
      },
      Math.max(250, Math.min(1000, per))
    );
  }
  if (f.mode !== 'listen' && S.state.mode === 'listen')
    S.lwant = null; /* the listening ended: the next stop is the radio's own (the first channel on that frequency) */
  {
    const k = f.mode === 'listen' && S.scan ? (S.scan.kind === 'range' ? Math.round(fK(f.freq)) : listK(f.freq)) : -1;
    if (!S.lbar || S.lbar.k !== k) barBack(k >= 0 && S.scan && k < S.scan.count ? k : -1);
  } /* the listening left a channel: its bar back to what the sweep read (else it stays up and orange at the listening level) */
  if (f.mode === 'listen' && f.level !== null && S.scan) {
    const k =
      S.scan.kind === 'range' ? Math.round(fK(f.freq)) : listK(f.freq); /* the bar (or the trace's point) where it listens moves with its level, as the ring */
    if (k >= 0 && k < S.scan.count) {
      S.cur[k] = f.level;
      feed(k, f.level);
      autoY();
      if (S.hov && S.hov.k === k) hoverTip();
      // a strong station while listening grows the scale at once, not after a sweep
      if (S.peak[k] === undefined || f.level > S.peak[k]) S.peak[k] = f.level;
    }
  }
  const was = S.state.mode === 'listen' ? S.state : null;
  if (f.mode === 'listen' && (!was || was.freq !== f.freq || (S.ses && S.ses.k !== listK(f.freq)))) {
    if (S.ses) endSession();
    S.ses = { t: new Date(), freq: f.freq, peak: f.level === null ? -160 : f.level, k: listK(f.freq), name: nameL(f.freq) };
  } else if (f.mode === 'listen' && S.ses && f.level !== null) S.ses.peak = Math.max(S.ses.peak, f.level);
  if (f.mode !== 'listen' && S.ses) endSession();
  if (S.state.fm && !f.fm && S.port && performance.now() - (S.fmOffT || 0) > 1500) S.fmHold = true;
  /* FM OFF by M on the radio (the page asked for nothing that turns it off): as the FM card's Stop - the page does not put a station on it
     again by itself (it took the strongest at the next sweep's end: it looked like M was "next"); a click on a station, or Start, does */
  S.state = f;
  const L = f.mode === 'listen';
  audioGate(); /* the level just told opens or closes the squelch of the sound on this computer */
  avSweep(); /* ⚙ Pause sweep for FM in Audio */
  showListen();
  setGo();
  drawSpec();
  if (S.ses !== ses0 || S.fmSes !== fm0) renderLog(); /* a new station on top of Activity, the one before a row under it */
}
function onHit(f) {
  if (!f) return renderLog();
  const now = new Date(),
    same = f.logged && S.log.find((e) => e.logged && Math.abs(e.freq - f.freq) < 125 && now - e.last < 15000);
  if (same) {
    same.last = now;
    same.peak = Math.max(same.peak, f.peak);
    same.length = (now - same.t) / 1000;
    same.times++;
  } else {
    S.log.unshift({ t: f.t0 || now, last: now, times: 1, ...f, name: f.name || nameOf(f.freq) });
    if (S.log.length > 500) S.log.pop();
  } /* a listening: the time it began (as its live row showed) */
  renderLog();
}
const fmtDur = (s, whole) => {
  /* a length as people say it: 4.2 s, 42 s, 3 min 5 s, 1 h 12 min, 2 d 3 h (whole: no tenths, for the one counting) */
  if (!(s >= 0)) return '-';
  if (s < 10 && !whole) return s.toFixed(1) + ' s';
  if (s < 60) return Math.floor(s) + ' s';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${Math.floor(s % 60)} s`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ${m % 60} min` : `${Math.floor(h / 24)} d ${h % 24} h`;
};
function liveRows() {
  // what plays now (the main receiver, the FM chip): on top of Activity, its length counting
  const L = [],
    af = segVal('actF').v;
  if (S.ses && S.state.mode === 'listen' && (af === 'all' || af === 'listened'))
    L.push({ live: 'listen', t: S.ses.t, freq: S.ses.freq, name: S.ses.name, peak: S.ses.peak > -160 ? S.ses.peak : '-' });
  if (S.fmSes && (af === 'all' || af === 'fm')) {
    const f = S.fmSes.f * 10000,
      k = S.scan && S.scan.kind === 'range' ? Math.round(fK(f)) : -1;
    L.push({ live: 'fm', t: S.fmSes.t, freq: f, peak: k >= 0 && S.peak[k] !== undefined ? Math.round(S.peak[k]) : '-' });
  }
  return L;
}
const liveLen = (e) => fmtDur((new Date() - e.t) / 1000, true);
const howOf = (e) => (e.logged ? 'Noted' : `Listened on ${e.fm ? 'FM' : 'Main'} receiver`); /* the same words in the CSV */
function renderLog() {
  const af = segVal('actF').v,
    shownLog = S.log.filter((e) => af === 'all' || (af === 'fm' ? e.fm : af === 'logged' ? e.logged : !e.logged && !e.fm)),
    live = liveRows();
  const go = (f) => `<a href="#" data-go="${f}" title="Go there and listen">${fmt(f)}</a>`,
    key = live.map((e) => `${e.live}${+e.t}`).join();
  if (key !== S.liveKey) {
    /* the live rows (own tbody) made again only when what plays changes: their dot keeps beating while the rows under them come and go */
    S.liveKey = key;
    $('logLive').innerHTML = live
      .map(
        (e) =>
          `<tr class="live"><td>${e.t.toLocaleTimeString()}</td><td class="k">${go(e.freq)}</td><td>${esc(e.name || nameOf(e.freq) || '-')}</td><td class="pk">${e.peak} dBm</td><td class="len">${liveLen(e)}</td><td><span class="tag now"><i></i><span><span class="tl">Listening now · </span><span class="ts">Now · </span>${e.live === 'fm' ? 'FM' : 'Main'}<span class="tl"> receiver</span></span></span></td></tr>`
      )
      .join('');
    clearInterval(S.liveT);
    S.liveT = live.length ? setInterval(tickLive, 1000) : null;
  }
  $('log').innerHTML =
    (shownLog.length || live.length ? '' : '<tr><td colspan="6" class="empty">Nothing here.</td></tr>') +
    shownLog
      .slice(0, 60)
      .map(
        (e) =>
          `<tr><td>${e.t.toLocaleTimeString()}</td><td class="k">${go(e.freq)}</td><td>${esc(e.name || '-')}</td><td>${e.peak} dBm</td><td>${e.length ? fmtDur(e.length) : '-'}</td><td><span class="tag ${e.logged ? 'c' : 'v'}">${e.logged ? 'Noted' : `<span class="tl">Listened on </span>${e.fm ? 'FM' : 'Main'}<span class="tl"> receiver</span>`}</span></td></tr>`
      )
      .join('');
}
function tickLive() {
  // once a second: the live rows' length and peak, nothing else redrawn
  const live = liveRows(),
    rows = $('logLive').querySelectorAll('tr.live');
  if (live.map((e) => `${e.live}${+e.t}`).join() !== S.liveKey) return renderLog();
  live.forEach((e, i) => {
    rows[i].querySelector('.len').textContent = liveLen(e);
    rows[i].querySelector('.pk').textContent = `${e.peak} dBm`;
  });
}
function endSession() {
  const x = S.ses;
  S.ses = null;
  onHit({ kind: 'hit', t0: x.t, freq: x.freq, peak: x.peak, length: (new Date() - x.t) / 1000, logged: false, name: x.name });
}
function barBack(k) {
  // the bar the listening moved: back to the sweep's reading; k: the one it moves now (-1 none)
  const b = S.lbar;
  S.lbar = k >= 0 ? { k, v: S.cur[k] } : null;
  if (!b || !S.scan || b.k >= S.scan.count) return;
  S.cur[b.k] = b.v;
  if (S.disp) S.disp[b.k] = b.v;
  if (S.view && S.view.length > b.k) S.view[b.k] = b.v;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
