// KScope page, part 7 of 11: the controls: buttons and fields, listening on a frequency, the receiver, the channel list.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- the controls ----
$('connect').onclick = connect;
$('demoBtn').onclick = () => setDemo(!S.demo);
$('peDemo').onclick = () => setDemo(true);
$('peConnect').onclick = connect;
const help = (on) => {
  $('helpBox').classList.toggle('hidden', !on);
  if (on) $('helpClose').focus();
};
$('helpBtn').onclick = () => help(true);
$('helpClose').onclick = () => help(false);
$('helpBox').onclick = (e) => {
  if (e.target === $('helpBox')) help(false);
};
$('menuBtn').onclick = (e) => {
  e.stopPropagation();
  $('menu').classList.toggle('hidden');
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('#menu') && e.target.id !== 'menuBtn') $('menu').classList.add('hidden');
});
// the guide (guide.js, its text guide-text.js): the book in the top bar, and the settings' last row. It opens at the subject last read
const GUIDE = {
  title: 'The KScope guide',
  sub: 'what KScope does, simply',
  subjects: () => globalThis.KScopeGuide,
  pics: globalThis.KScopeGuidePics,
  remember: 'kscope-guide-at',
  onclose: () => (S.guide = null)
};
function guideOpen() {
  $('menu').classList.add('hidden');
  if (S.guide) return; /* open already: one window */
  help(false);
  S.guide = KGuide.open(GUIDE);
}
$('guideBtn').onclick = guideOpen;
$('guideRow').onclick = guideOpen;
$('appVer').textContent = 'KScope-PC ' + APP; /* the radio app this page carries */
function carryRow() {
  $('carryRow').classList.toggle('carry-off', S.act !== 0);
} /* Carry on is Listen's */
const fb0 = () => S.scan && S.scan.kind === 'range' && Math.min(10800000, lastF()) > Math.max(6400000, S.scan.first);
let BANDS = null;
function bandsAll() {
  // the bands of the buttons and of "More bands" (not FM bc: the FM chip's band is drawn on its own)
  if (!BANDS) {
    BANDS = [...$('bands').querySelectorAll('button')]
      .filter((e) => e.dataset.r || e.value)
      .map((e) => {
        const [a, b] = (e.dataset.r || e.value).split(',').map(Number);
        return { a: Math.round(a * 100000), b: Math.round(b * 100000), name: e.textContent.trim() };
      })
      .filter((x) => x.name !== 'FM bc' && x.b > x.a);
  }
  return BANDS;
}
const isFmBc = (f) => f >= 6400000 && f <= 10800000; /* the FM chip's bands: 64 - 108 MHz (heard on the radio at 64) */
const chipOk = () =>
  !(S.scan && S.scan.kind === 'list'); /* the FM chip plays beside a range, not beside a channel scan (the radio would not stop on any channel) */
function fmBack() {
  // after a restart: the FM station again, only if the range still holds it
  const L = S.lastListen;
  if (!L || !L.fm || !S.scan || S.scan.kind !== 'range') return;
  const f = L.fm * 10000;
  if (f >= S.scan.first && f <= lastF()) write(P.cmd.fm(L.fm));
}
function listenAt(f, manual) {
  // listen there; a broadcast station goes to the FM chip if chosen
  if (!S.port && !S.demo) return;
  if (isFmBc(f) && segVal('fmSnd').v === 'chip' && (manual || chipOk())) {
    if (manual) {
      S.manual = false;
      playFm(Math.round(f / 10000));
      return;
    }
    write(P.cmd.fm(Math.round(f / 10000)));
    return;
  } else write(P.cmd.listen(f, f >= 10800000 && f <= 13700000));
  if (manual !== undefined) S.manual = manual;
}
function centreOn(f) {
  // the spectrum around f (Range's Center ± width, its ± Width), the warm-up's whole sweeps, then it listens there and stays
  const w = Math.round(
    Math.max(0.01, parseFloat(String($('span').value).replace(',', '.')) || 1.6) * 100000
  ); /* From / To and Center both filled: Range's own switch untouched */
  $('ctr').value = fmt(f);
  $('from').value = fmt(f - w);
  $('to').value = fmt(f + w);
  tidy('ctr');
  markBand();
  stepFromPoints();
  startRange();
  S.manual = true;
  S.manualAt = performance.now();
  S.pendingListen = { f }; /* the green line marks it meanwhile; the dot and the card only once it listens */
}
const listenTyped = () => {
  // a typed frequency: the spectrum around it (as Range's Center ± width), and the radio stays on it
  const f = MHz($('lsF').value);
  if (!(f >= 1800000 && f <= 130000000)) {
    $('lsF').select();
    return;
  }
  if (!S.port && !S.demo) return;
  S.recent = [f, ...(S.recent || []).filter((x) => Math.abs(x - f) >= 50)].slice(0, 6);
  renderRecent();
  save();
  S.freqPaused = 0;
  if (isFmBc(f) && segVal('fmSnd').v === 'chip') {
    S.manual = false;
    S.manualAt = 0;
    playFm(Math.round(f / 10000));
    return;
  } /* a broadcast station: the FM band swept, the FM receiver on it */
  S.manual = true;
  S.manualAt = performance.now();
  const inView = S.scan && S.scan.kind === 'range' && running() && f > S.scan.first && f < lastF();
  if (inView) {
    if (S.pendingListen) S.pendingListen.f = f;
    else listenAt(f);
    setGo();
    drawSpec();
    return;
  } /* tuned inside the picture (− / +): only the listening moves (still warming up: where it will listen) */
  centreOn(f);
  setGo();
};
const fmtIn = (f) => (f / 100000).toFixed(5).replace(/0{1,2}$/, ''); /* 145.500, 446.00625 */
function tune(dir) {
  // a step up or down: at once while it listens on your frequency
  const st = Number(segVal('tuneStep').v),
    f0 = MHz($('lsF').value),
    f =
      st === ST833
        ? Math.floor(
            (2500 * ((f0 >= 1800000 ? Math.round((f0 * 3) / 2500) : 0) + dir) + 1) / 3
          ) /* 25/3 kHz from 0: on the airband's channels (each 25k is three) */
        : ((f0 >= 1800000 ? Math.round(f0 / st) : 0) + dir) * st;
  if (!(f >= 1800000 && f <= 130000000)) return;
  $('lsF').value = fmtIn(f);
  if ((S.manual && S.state.mode === 'listen') || S.pendingListen) listenTyped();
}
function renderRecent() {
  const L = S.recent || [];
  $('recentBox').classList.toggle('hidden', !L.length);
  $('recent').innerHTML = L.map(
    (f) =>
      `<span class="rchip"><button data-f="${f}" title="Listen on ${fmtIn(f)} MHz"><span>${fmtIn(f)}${nameOf(f) ? ` <small>${esc(nameOf(f))}</small>` : ''}</span></button><button class="rx" data-x="${f}" title="Take it out"><svg class="ic"><use href="#i-x"/></svg></button></span>`
  ).join('');
}
$('tuneDn').onclick = () => tune(-1);
$('tuneUp').onclick = () => tune(1);
$('tuneStep').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) setSeg('tuneStep', b);
};
$('recent').onclick = (e) => {
  const x = e.target.closest('[data-x]');
  if (x) {
    S.recent = (S.recent || []).filter((f) => f !== Number(x.dataset.x));
    renderRecent();
    save();
    return;
  }
  const b = e.target.closest('[data-f]');
  if (!b) return;
  $('lsF').value = fmtIn(Number(b.dataset.f));
  listenTyped();
};
$('recentClear').onclick = () => {
  S.recent = [];
  renderRecent();
  save();
};
$('lsF').onkeydown = (e) => {
  if (e.key === 'Enter') listenTyped();
};
$('lsF').oninput = () => setGo();
$('thrR').oninput = () => {
  $('thr').value = $('thrR').value;
  $('auto').checked = false;
  setThrMode();
  fitY();
  drawSpec();
};
$('thrR').onchange = sendRule;
$('holdR').oninput = () => {
  $('holdV').textContent = holdS() === 'never' ? 'never' : holdS() + ' s';
  save();
};
$('holdR').onchange = sendRule;
$('loudCh').onchange = () => {
  if ($('loudCh').checked && !$('showCthr').checked) $('showCthr').checked = true;
  if (S.scan && S.scan.kind === 'list') learnChannels(true);
  drawSpec();
  save();
}; /* it needs each channel's own threshold */
$('showCthr').onchange = () => {
  if (!$('showCthr').checked) $('loudCh').checked = false;
  if ($('showCthr').checked) {
    if (S.scan && S.scan.kind === 'list') learnChannels(true);
  } else manualChannels();
  drawSpec();
}; /* off: one line for all, the radio uses the common threshold */
$('auto').onchange = () => {
  if ($('auto').checked && S.floor !== undefined) {
    $('thr').value = Math.max(THR_MIN, Math.min(-30, S.floor + margin()));
    sendRule();
    drawSpec();
  }
};
$('mode').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('mode', b);
  S.mode = b.dataset.mode;
  setTimeout(renderNow, 0);
  $('chThr').classList.toggle('hidden', S.mode !== 'channels');
  $('warmRow').classList.toggle('hidden', S.mode === 'channels'); /* channels: their warm-up is by time */
  setGo();
  $('rangeBox').classList.toggle('hidden', S.mode !== 'range');
  $('chanBox').classList.toggle('hidden', S.mode !== 'channels');
  $('freqBox').classList.toggle('hidden', S.mode !== 'freq');
  if (!S.manual) $('specTitle').textContent = S.mode === 'channels' ? 'Channels' : 'Spectrum';
  if (S.mode === 'freq') $('lsF').focus();
};
$('speedC').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('speedC', b);
  applySoon('list');
};
$('wfCon').oninput = () => {
  if (S.scan && wfOff) {
    wfBuild(wfCols());
    drawWf();
  }
};
$('wfCon').ondblclick = () => {
  $('wfCon').value = 50;
  $('wfCon').oninput();
  save();
}; /* the picture again from the readings kept; a double click: the middle */
$('chOrder').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('chOrder', b);
  orderScan();
  renderChannels();
  drawSpec();
  drawWf();
  save();
}; /* only where they stand: nothing is sent to the radio */
$('trace').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const was = traceMode();
  setSeg('trace', b);
  if ((was === 'f4hwn') !== f4()) S.yManual = false;
  // into or out of F4HWN: its scale is its own, so a scale dragged there is not kept for Live
  S.disp = [];
  S.slot = [];
  S.pkq = [];
  S.pkAge = [];
  S.cur.forEach((x, k) => feed(k, x));
  S.view = [];
  if (!S.yManual) {
    if (f4()) {
      if (S.scan) f4Y();
    } else {
      S.ylo = -130;
      S.yhi = -40;
      autoY();
    }
  }
  drawSpec();
  save();
}; /* a new way to draw: from the last readings */
for (const id of ['speed', 'act'])
  $(id).onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setSeg(id, b);
    if (id === 'act') {
      S.act = Number(b.dataset.v);
      sendRule();
      carryRow();
      renderNow();
    } else applySoon(S.scan ? S.scan.kind : 'range');
  };
$('bands').onclick = (e) => {
  const c = e.target.closest('button');
  if (!c) return;
  const [a, b] = c.dataset.r.split(',').map(Number);
  $('bands')
    .querySelectorAll('button')
    .forEach((x) => x.classList.toggle('on', x === c));
  if ($('rmode').querySelector('button.on').dataset.v === 'cs') {
    $('ctr').value = ((a + b) / 2).toFixed(3);
    $('span').value = ((b - a) / 2).toFixed(3);
  } else {
    $('from').value = a.toFixed(3);
    $('to').value = b.toFixed(3);
  }
  if (c.dataset.r === '88,108') setStep(10000);
  else if (c.dataset.r === '118,137' && !no833()) setStep(ST833); /* the airband: its 8.33k channels (12.5k with an older radio app, as Points) */
  else stepFromPoints(); /* broadcast FM: 100 kHz, the stations' raster (Points alone would give 250k at 128) */
  applySoon('range');
};
for (const id of ['from', 'to', 'ctr', 'span'])
  $(id).oninput = () => {
    markBand();
    stepInfo();
  };
$('thr').oninput = () => {
  if ($('auto').checked) {
    $('auto').checked = false;
    setThrMode();
  }
};
$('thr').onchange = () => {
  const v = thr();
  if (String(v) !== $('thr').value) {
    $('thr').value = v;
  }
  $('auto').checked = false;
  setThrMode();
  sendRule();
  fitY();
  drawSpec();
  showLvl();
};
$('go').onclick = () => {
  const st = S.state,
    scanning =
      !S.manual && (st.mode === 'range' || st.mode === 'list' || st.mode === 'listen') && S.scan && S.scan.kind === (S.mode === 'range' ? 'range' : 'list');
  if (S.mode === 'freq') {
    if (onTyped()) {
      S.freqPaused = S.pendingListen ? S.pendingListen.f : st.fm ? st.fm * 10000 : st.freq;
      S.pendingListen = null;
      S.manual = false;
      S.expectRun = false;
      write(P.cmd.stop());
    } else listenTyped();
    return;
  } /* Pause: the radio stops listening; Resume: there again */
  if (!scanning) {
    S.manual = false;
    if (S.mode === 'range') startRange();
    else startList();
  } else {
    if (S.avPaused && st.paused) {
      // the page paused it for the Audio view and the user says Resume: it runs, and is left running while this view lasts
      S.avPaused = false;
      S.avKeep = true;
      write(P.cmd.resume());
      return;
    }
    S.expectRun = !!st.paused;
    write(st.paused ? P.cmd.resume() : P.cmd.pause());
  }
};
const running = () => S.scan && (S.state.mode === 'range' || S.state.mode === 'list' || S.state.mode === 'listen');
function applySoon(kind) {
  // a change while it runs applies by itself, half a second after the last
  clearTimeout(S.applyT);
  S.applyT = setTimeout(() => {
    if (running() && S.scan.kind === kind && !S.manual) (kind === 'range' ? startRange : startList)();
  }, 500); /* not over a frequency you went to meanwhile */
}
const tidy = (id) => {
  const v = parseFloat(String($(id).value).replace(',', '.'));
  if (v > 0) $(id).value = id === 'span' ? v.toFixed(3) : fmtIn(Math.round(v * 100000));
};
for (const id of ['from', 'to', 'ctr'])
  $(id).addEventListener('change', () => {
    tidy(id);
    stepFromPoints();
    applySoon('range');
  });
$('span').onchange = () => {
  tidy('span');
  stepFromPoints();
  applySoon('range');
};
$('step').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  setStep(Number(b.dataset.v));
  applySoon('range');
  save();
};
$('pts').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('pts', b);
  stepFromPoints();
  applySoon('range');
};
$('rmode').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const [a, z] = rangeInputs();
  setSeg('rmode', b);
  const cs = b.dataset.v === 'cs';
  $('ftRow').classList.toggle('hidden', cs);
  $('csRow').classList.toggle('hidden', !cs);
  if (cs) {
    $('ctr').value = fmt((a + z) / 2);
    $('span').value = ((z - a) / 2 / 100000).toFixed(3);
  } else {
    $('from').value = fmt(a);
    $('to').value = fmt(z);
  }
  stepFromPoints();
  applySoon('range');
};
function histBtns() {
  $('back').disabled = !S.hist.length;
  $('fwd').disabled = !(S.redo && S.redo.length);
}
$('clearPic').onclick = () => {
  S.peak = [];
  S.wfRows = 0;
  wfOff = null;
  wfData.length = 0;
  S.yManual = false;
  S.ylo = -130;
  S.yhi = -40;
  if (S.floor !== undefined) autoY();
  drawSpec();
  drawWf();
};
$('freeze').onclick = () => {
  S.frozen = !S.frozen;
  $('freeze').classList.toggle('on', S.frozen);
  $('freeze').title = S.frozen
    ? 'The picture is frozen: click to go live again'
    : 'Freeze the picture to look at it (the radio carries on and the activity list fills). Again: live';
  if (!S.frozen) {
    drawSpec();
    drawWf();
  }
};
$('back').onclick = () => {
  const r = S.hist.pop();
  if (!r) return;
  (S.redo = S.redo || []).push(rangeInputs());
  setRange(r[0], r[1], false);
};
$('fwd').onclick = () => {
  const r = (S.redo || []).pop();
  if (!r) return;
  S.hist.push(rangeInputs());
  setRange(r[0], r[1], false);
};
$('thrMode').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.v === 'auto') goAuto();
  else {
    $('auto').checked = false;
    setThrMode();
    sendRule();
    drawSpec();
  }
};
$('marginS').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('marginS', b);
  goAuto();
}; /* a margin: Auto with it, at once */
$('gl').onclick = () => {
  $('lists').scrollLeft -= 140;
};
$('gr').onclick = () => {
  $('lists').scrollLeft += 140;
};
$('lists').addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      $('lists').scrollLeft += e.deltaY;
    }
  },
  { passive: false }
);
S.act = 0;
function autoFilter() {
  // Filter Auto, as F4HWN: a range with a step of 15 kHz or more its spectrum's wide filter, channels 25k (its channel scan), else the VFO's
  if (!S.scan) return [0, ''];
  if (S.scan.kind === 'list')
    return [
      0,
      "Auto now: the VFO's (a wider one hears the channels beside: PMR is 12.5 kHz apart)."
    ]; /* not 25k: KScope stops on the level alone, F4HWN's squelch also on the noise */
  if (S.scan.step >= 1500) return [5, "Auto now: the wide filter of the radio's own spectrum (a step of 15 kHz or more)."];
  return [0, "Auto now: the VFO's (a step under 15 kHz)."];
}
function sendRx() {
  const v = segVal('rxf').v,
    a = v === 'a' ? autoFilter() : [Number(v), ''];
  if (!S.rxfTitle) S.rxfTitle = $('rxf').title;
  $('rxf').title = S.rxfTitle + (a[1] ? ' ' + a[1] : ''); /* what Auto chose, in the hint */
  write(P.cmd.rx(Number(segVal('rxm').v), a[0], Number(segVal('rxg').v)));
}
for (const id of ['rxm', 'rxf', 'rxg'])
  $(id).onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setSeg(id, b);
    save();
    if (running() && !S.manual) (S.scan.kind === 'list' ? startList : startRange)();
    else {
      sendRx();
      if (S.manual && S.state.mode === 'listen') listenAt(S.state.freq);
    } /* listening on a typed frequency: the radio sets its mode and the AGC for a gain when it starts listening, so it is told to listen there again */
  }; /* a new filter, gain or mode while scanning starts again: the levels change, so the noise and the thresholds are learned anew */
$('fmSnd').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('fmSnd', b);
  save();
  if (S.state.fm && b.dataset.v === 'main') {
    const f = S.state.fm * 10000;
    write(P.cmd.fm(0));
    write(P.cmd.listen(f, false));
  } else if (b.dataset.v === 'chip') {
    S.fmHold = false;
    if (S.state.mode === 'listen' && isFmBc(S.state.freq)) {
      if (S.manual) {
        S.manual = false;
        playFm(Math.round(S.state.freq / 10000));
      } else if (chipOk()) write(P.cmd.fm(Math.round(S.state.freq / 10000)));
    } else sendRule();
  }
};
$('srcSeg').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || b.dataset.v === srcNow()) return;
  const v = b.dataset.v;
  $('fmSnd').querySelector(`button[data-v="${v}"]`).click();
  if (v === 'chip' && S.state.mode !== 'listen') fmHintGo();
  fmContext();
}; /* Main: the station on the main receiver (it stops there); FM chip: the station (or the strongest) on the chip */
const fmHintGo = () => {
  S.fmHold = false;
  setSeg('fmSnd', $('fmSnd').querySelector('button[data-v="chip"]'));
  save();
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
  sendRule();
};
$('fmPrev').onclick = () => fmStep(-1);
$('fmNext').onclick = () => fmStep(1);
$('fmStop').onclick = () => {
  S.fmHold = true;
  write(P.cmd.fm(0));
  setSeg('fmSnd', $('fmSnd').querySelector('button[data-v="main"]'));
  save();
  // the source is the main receiver now, as the card shows
}; /* stopped by hand: no taking over again until the next Start */
$('fmList').onclick = (e) => {
  const p = e.target.closest('[data-p]'),
    x = e.target.closest('[data-x]');
  if (p) playFm(S.fmList[Number(p.dataset.p)]);
  if (x) {
    S.fmList[Number(x.dataset.x)] = 0;
    S.fmList = [...S.fmList.filter((v) => v), ...S.fmList.filter((v) => !v)];
    S.fmDirty = true;
    renderFmList();
  }
};
$('fmAdd').onclick = () => {
  const f = S.state.fm;
  if (!f || !S.fmList || S.fmList.includes(f)) return;
  const i = S.fmList.indexOf(0);
  if (i < 0) {
    toast('The radio keeps 48 FM stations: take one out first.');
    return;
  }
  S.fmList[i] = f;
  S.fmDirty = true;
  renderFmList();
};
$('fmSave').onclick = async () => {
  const L = S.fmList.map((v) => v || 0xffff);
  await write(P.cmd.fmWrite(0, L.slice(0, 24)));
  await sleep(80);
  await write(P.cmd.fmWrite(24, L.slice(24)));
  S.fmDirty = false;
  renderFmList();
  setTimeout(() => write(P.cmd.fmRead()), 300);
};
$('sqm3').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('sqm3', b);
  write(P.cmd.sq(sqNow()));
  audioGate(); /* with Audio Out: Computer the page is the squelch */
};
$('resume').onclick = () => write(P.cmd.resume());
$('skip').onclick = () => {
  S.noTake = performance.now() + 1500;
  write(P.cmd.skip());
  // on the FM chip: the main receiver takes it for a moment, then skips it
}; /* the radio answers SKIPPED: the list fills from that (F on the radio too) */
$('skipList').onclick = (e) => {
  const x = e.target.closest('[data-i]');
  if (x) {
    const f = S.skips.splice(Number(x.dataset.i), 1)[0];
    renderSkips();
    unskip(f);
    save();
    return;
  }
  const g = e.target.closest('[data-go]');
  if (g) listenAt(Number(g.dataset.go));
};
$('skipClear').onclick = () => {
  S.skips = [];
  renderSkips();
  unskip(0);
  save();
};
function unskip(f) {
  // the radio takes it back in: no restart, the picture stays
  write(P.cmd.unskip(f));
  if (S.scan && S.scan.kind === 'list' && S.cthr) {
    for (let k = 0; k < S.scan.count; k++) if (S.cthr[k] === 255 && (!f || Math.abs(S.scan.freqs[k] - f) < 125)) S.cthr[k] = 0;
    learnChannels(true);
  }
}
const inGroup = (c) =>
  S.list === 'all' ||
  (S.list === 'marked' && S.marks.has(c.index)) ||
  (S.list === 'vhf' && c.freq < 28000000) ||
  (S.list === 'uhf' && c.freq >= 28000000) ||
  String(c.list) === S.list ||
  (c.list === 25 && /^\d+$/.test(S.list));
$('lists').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  S.list = b.dataset.l;
  renderChannels();
};
const listChanged = () => applySoon('list');
const shownNow = () => {
  const q = ($('chFind').value || '').trim().toLowerCase();
  return S.channels.filter((c) => inGroup(c) && (!q || (c.name || '').toLowerCase().includes(q) || fmt(c.freq).includes(q)));
};
$('chFind').oninput = renderChannels;
$('sideScroll').addEventListener('scroll', () => $('sideScroll').classList.toggle('scrolled', $('sideScroll').scrollTop > 2), { passive: true });
$('chFindX').onclick = () => {
  $('chFind').value = '';
  renderChannels();
  $('chFind').focus();
};
$('selAll').onclick = () => {
  for (const c of shownNow()) if (inPath(c.freq)) S.sel.add(c.index);
  renderChannels();
  listChanged();
  save();
};
$('selOnly').onclick = () => {
  S.sel = new Set(
    shownNow()
      .filter((c) => inPath(c.freq))
      .map((c) => c.index)
  );
  renderChannels();
  listChanged();
  save();
};
$('selNone').onclick = () => {
  for (const c of shownNow()) S.sel.delete(c.index);
  renderChannels();
  listChanged();
  save();
};
function renderChannels() {
  const lists = [...new Set(S.channels.map((c) => c.list).filter((l) => l > 0 && l < 25))].sort((a, b) => a - b);
  if (S.list === 'marked' && !S.marks.size) S.list = 'all';
  const groups = [
    ['all', 'All'],
    ['vhf', 'VHF'],
    ['uhf', 'UHF'],
    ...(S.marks.size ? [['marked', 'Marked']] : []),
    ...lists.map((l) => [String(l), 'List ' + l + (S.listNames[l] ? ' · ' + S.listNames[l] : '')])
  ];
  $('lists').innerHTML = groups
    .map(
      ([k, t]) =>
        `<button data-l="${k}" class="${S.list === k ? 'on' : ''}${k === 'marked' ? ' gm' : ''}" title="${k === 'all' ? 'Every channel' : k === 'vhf' ? 'Channels below 280 MHz' : k === 'uhf' ? 'Channels above 280 MHz' : k === 'marked' ? 'The channels you marked with a star' : "The radio's scan list " + k}">${k === 'marked' ? '<svg class="ic gstar"><use href="#i-star"/></svg>' : ''}${esc(t)}</button>`
    )
    .join('');
  if (S.listed && !groups.some(([k]) => k === S.list)) {
    S.list = 'all';
    return renderChannels();
  } /* a group that is not there (a set-up or a file from another radio) */
  const q = ($('chFind').value || '').trim().toLowerCase();
  const shown = S.channels
    .filter((c) => inGroup(c) && (!q || (c.name || '').toLowerCase().includes(q) || fmt(c.freq).includes(q)))
    .sort(
      (a, b) => (byNum() ? 0 : (a.freq >= 28000000) - (b.freq >= 28000000)) || a.index - b.index
    ); /* VHF first, then UHF; ⚙ Channels by Number: by number only */
  // a group or a search: its own count first (Select all and None act on what is shown)
  $('selCount').textContent =
    S.list === 'all' && !q
      ? `${S.sel.size} of ${S.channels.length} selected`
      : `${shown.filter((c) => S.sel.has(c.index)).length} of ${shown.length} here · ${S.sel.size} selected in all`;
  const qq = ($('chFind').value || '').trim(),
    nf = shown.length;
  $('selAll').textContent = qq ? `Select ${nf}` : 'Select all';
  $('selNone').textContent = qq ? `Unselect ${nf}` : 'None';
  $('selOnly').classList.toggle('hidden', !qq && S.list === 'all'); /* in a group too (Marked: only the marked ones) */
  if (!S.channels.length) {
    $('chl').innerHTML = '<div class="empty">Connect a radio to read its channels.</div>';
    return;
  }
  let html = '',
    last = '';
  for (const c of shown) {
    const band = c.freq < 28000000 ? 'VHF' : 'UHF';
    if (S.list === 'all' && !byNum() && band !== last) {
      html += `<div class="grp">${band}</div>`;
      last = band;
    }
    const full = false;
    html += `<label title="${esc(c.name || '')} ${fmt(c.freq)} MHz${full ? ' - 64 are selected already' : ''}"><input type="checkbox" data-i="${c.index}" ${S.sel.has(c.index) ? 'checked' : ''} ${inPath(c.freq) && !full ? '' : 'disabled'}>
        <span class="no">${String(c.index + 1).padStart(2, '0')}</span><span class="n">${esc(c.name || '-')}</span><span class="f">${fmt(c.freq)}</span><button class="flag${S.marks.has(c.index) ? ' on' : ''}" data-m="${c.index}" title="Mark this channel in the picture, to find it among the others"><svg class="ic"><use href="#i-star"/></svg></button><button class="play" data-f="${c.freq}" data-c="${c.index}" title="Listen on this channel now (and stay): as a click on it in the picture"><svg class="ic"><use href="#i-play"/></svg></button></label>`;
  }
  $('chl').innerHTML = html || '<div class="empty">No channels in this group.</div>';
  renderRecent();
}
$('chl').addEventListener('click', (e) => {
  const fl = e.target.closest('.flag');
  if (fl) {
    e.preventDefault();
    const i = Number(fl.dataset.m);
    if (S.marks.has(i)) S.marks.delete(i);
    else S.marks.add(i);
    renderChannels();
    drawSpec();
    drawWf();
    save();
    return;
    // the list again: the Marked group comes and goes with the first and the last star
  } /* the flag: marked on the picture, kept */
  const b = e.target.closest('.play');
  if (!b) return;
  e.preventDefault();
  const f = Number(b.dataset.f); /* a channel's ▶: as a typed frequency - the spectrum around it, the warm-up's sweeps, then it listens */
  if (!S.port && !S.demo) return;
  if (isFmBc(f) && segVal('fmSnd').v === 'chip') {
    playFm(Math.round(f / 10000));
    return;
  }
  const k = S.scan && S.scan.kind === 'list' && S.mode === 'channels' ? S.scan.mems.indexOf(Number(b.dataset.c)) : -1;
  if (k >= 0 && inPath(f)) {
    S.manual = false;
    pick(k);
    return;
  } /* a channel of the scan in the picture: as a click on its bar (the picture stays the channels') */
  S.freqPaused = 0;
  centreOn(f);
  setGo();
});
$('chl').onchange = (e) => {
  const i = Number(e.target.dataset.i);
  if (e.target.checked) S.sel.add(i);
  else S.sel.delete(i);
  renderChannels();
  listChanged();
  save();
};
$('log').onclick = $('logLive').onclick = (e) => {
  const a = e.target.closest('[data-go]');
  if (!a) return;
  e.preventDefault();
  goTo(Number(a.dataset.go));
};
function goTo(f) {
  // a frequency from Activity: in the range shown - listen there; else around it
  if (!S.port && !S.demo) return;
  if (isFmBc(f) && segVal('fmSnd').v === 'chip') {
    playFm(Math.round(f / 10000));
    return;
  }
  if (S.scan && S.scan.kind === 'range' && running() && f >= S.scan.first && f <= lastF()) {
    listenAt(f);
    return;
  }
  if (S.mode !== 'range') $('mode').querySelector('button[data-mode=range]').click();
  setSeg('rmode', $('rmode').querySelector('button[data-v=cs]'));
  $('ftRow').classList.add('hidden');
  $('csRow').classList.remove('hidden');
  $('ctr').value = fmt(f);
  if (!(parseFloat(String($('span').value).replace(',', '.')) > 0)) $('span').value = '1.600';
  markBand();
  stepFromPoints();
  startRange();
  setTimeout(() => write(P.cmd.listen(f, f >= 10800000 && f <= 13700000)), 700);
}
$('actF').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg('actF', b);
  onHit(null);
};
$('actClear').onclick = () => {
  S.log = [];
  onHit(null);
};
$('actCsv').onclick = () => $('csv').click();
$('csv').onclick = () => {
  const rows = [['time', 'frequency_mhz', 'name', 'peak_dbm', 'length_s', 'how']].concat(
    S.log.map((e) => [e.t.toISOString(), fmt(e.freq), e.name, e.peak, e.length ? e.length.toFixed(1) : '', howOf(e)])
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(
      [
        rows
          .map((r) =>
            r
              .map((x) => {
                let v = String(x);
                if (/^[=+@\t\r]/.test(v) || (/^-/.test(v) && isNaN(Number(v)))) v = "'" + v;
                // not a formula for a spreadsheet
                return `"${v.replace(/"/g, '""')}"`;
              })
              .join(',')
          )
          .join('\n')
      ],
      { type: 'text/csv' }
    )
  );
  a.download = 'kscope-activity-' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.csv';
  a.click();
};
if (!('serial' in navigator)) $('connect').title = 'Web Serial is needed: Chrome or Edge on a computer, or Chrome 148 or newer on Android';
