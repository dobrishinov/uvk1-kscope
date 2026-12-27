// KScope page, part 2 of 11: the link: Web Serial to the radio, the demo radio, the connection in the top bar.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- the link ----
const STARTS = [P.C.RANGE, P.C.LIST_START, P.C.LISTEN, P.C.FM]; /* the commands that set the radio going */
async function write(bytes) {
  // An idle radio may be an app that just started (EXIT and KScope again on the radio): it knows nothing of Audio Out or the squelch.
  // So before anything sets it going from idle, it is told - or it would play on its own speaker until the page noticed.
  if (STARTS.includes(bytes[2]) && S.state.mode === 'idle' && !S.state.fm && (S.port || S.demo)) soundApply();
  // what turns the FM chip off when the page asks: FM 0, a listening, a channel scan, Stop. The FM chip off with none of them was M on
  // the radio (onState)
  if ((bytes[2] === P.C.FM && !bytes[4] && !bytes[5]) || [P.C.LISTEN, P.C.LIST_START, P.C.STOP].includes(bytes[2])) S.fmOffT = performance.now();
  if (S.demo) S.demo.write(bytes);
  else if (S.writer)
    try {
      await S.writer.write(bytes);
    } catch (e) {
      disconnect('write failed: ' + e.message);
    }
}
const parser = new P.Parser((t, p) => {
  S.lastRx = performance.now();
  onFrame(P.decode(t, p));
});
if ('serial' in navigator && navigator.serial.addEventListener)
  navigator.serial.addEventListener('connect', (e) => {
    if (!S.port && !S.demo && S.wantPort) openPort(e.target, true);
  }); /* the cable back in: connect again by itself */
async function connect() {
  if (S.port) {
    S.wantPort = false;
    S.expectRun = false;
    await write(P.cmd.stop());
    await sleep(100);
    disconnect('not connected');
    return;
  } /* the radio stops (the FM chip too), then the port goes; its idle is ours, not a restart (a restart would start a sweep again under the panel) */
  if (!('serial' in navigator)) {
    toast('This browser has no Web Serial: use Chrome or Edge on a computer (or Chrome 148 or newer on Android), or try the demo.');
    return;
  }
  let port;
  try {
    port = await navigator.serial.requestPort();
  } catch (e) {
    return;
  } // the chooser was closed
  await openPort(port, false);
}
// bufferSize: what the browser holds until the page reads it. Its own is 255 bytes, 4 ms of the sound at 38.4k: a page busy for longer (a
// redraw, another tab) made the radio wait, and the radio holds 11 ms. 64 KB is a second (1.0.2)
const PORT_OPEN = { baudRate: 38400, bufferSize: 65536 };
async function openPort(port, again) {
  if (S.port) await closePort();
  try {
    await port.open(PORT_OPEN);
  } catch (e) {
    if (e.name === 'InvalidStateError') {
      try {
        await port.close();
        await port.open(PORT_OPEN);
      } catch (e2) {
        if (!again) openFailed(e2);
        return;
      }
    } else {
      if (!again) openFailed(e);
      return;
    }
  }
  S.port = port;
  S.writer = port.writable.getWriter();
  S.channels = [];
  S.listed = false;
  S.info = null;
  S.updTold = undefined;
  S.miss = 0;
  S.wantPort = true;
  setConn(true, 'connected: start KScope on the radio');
  readLoop(port);
  S.helloT = performance.now();
  await write(P.cmd.hello()); /* the rest when KScope answers (appUp): a radio just switched on runs its firmware, which takes what comes before */
}
function appUp() {
  // KScope on the radio answered: after Connect, the radio switched on, KScope started later, or back after a while
  $('connText').textContent = (S.demo ? 'demo radio · ' : 'Radio App ' + S.info.version + ' · ') + 'connected';
  S.miss = 0; /* "Radio App": beside the page's name a bare "KScope 0.18" reads as the page's version */
  if (newApp()) {
    setConn(true, `Radio App ${S.info.version}: newer than this page`);
    toast(
      `The radio has KScope ${S.info.version}, made for a newer page. Open this page again with internet to get the newest, or put this page's KScope-PC ${APP} on the radio (Settings, at the bottom: Download the radio app).`
    );
    return;
  }
  if (oldApp()) {
    setConn(true, `Radio App ${S.info.version}: update it to ${APP}`);
    toast(
      `The radio has KScope ${S.info.version}. This page needs ${APP_MIN} or newer: put the new KScope-PC.app on the radio (Settings, at the bottom: Download the radio app).`
    );
    return;
  } /* one app version, no paths for older ones */
  stepInfo(); /* 8.33k greyed with a radio app older than 1.0.1 */
  if (updApp() && S.updTold !== S.info.version) {
    S.updTold = S.info.version; /* once for each time the radio, or its app, comes */
    toast(
      `The radio has KScope-PC ${S.info.version}; this page carries ${APP}. New in it: ${APP_NEWS}. Put it on the radio when you can: Settings, Download the radio app.`
    );
  }
  if (S.port) {
    if (!S.listed) write(P.cmd.channels());
    sendRule();
    audioReset(); /* a new connection: what was lost before is not this one's */
    soundApply(); /* the squelch, and where the sound goes */
    sendRx();
    write(P.cmd.fmRead());
    // the channels, the rule, squelch, receiver, FM stations: now it hears them (sent at Connect only, they are lost when the app starts later: no
    // channel scan until a reload)
  }
  if (S.demo && S.snd !== 'radio') soundApply(); /* a new demo radio knows nothing of where the sound goes */
  setConn(true, $('connText').textContent);
  if (S.port && S.expectRun && S.scan)
    setTimeout(() => {
      if (!S.expectRun || !S.port || !S.info || running()) return;
      (S.scan.kind === 'list' ? startList : startRange)();
      setTimeout(fmBack, 400);
    }, 900); /* it was gone while scanning: carry on */
}
function appGone() {
  // no answer to three HELLOs: KScope is not running on the radio (left with EXIT, or the radio just came on)
  S.info = null;
  S.updTold = undefined;
  onBattery(null);
  S.miss = 0;
  S.state = { mode: 'idle' };
  setConn(true, 'connected: start KScope on the radio');
}
function openFailed(e) {
  toast(
    'Could not open the port (' +
      e.message +
      ').\n\n' +
      'It is usually in use by another program or tab: close UV Studio (every tab, not only Disconnect), CHIRP, ' +
      'any other KScope tab and serial terminals. Then unplug the radio, plug it in again, reload this page and Connect.\n\n' +
      "Also check that you chose the radio's port: on Windows, the COM port that appears in Device Manager when you plug the radio in."
  );
}
async function closePort() {
  const p = S.port;
  S.port = null;
  try {
    if (S.writer) S.writer.releaseLock();
  } catch (e) {
    /* */
  }
  S.writer = null;
  try {
    if (S.reader) await S.reader.cancel();
  } catch (e) {
    /* unplugged: it went by itself */
  } /* the read loop lets go of the port: close() refuses a locked one, and Connect again found it still open */
  try {
    await p.close();
  } catch (e) {
    /* the read loop may still hold it: it lets go when the port closes */
  }
}
async function readLoop(port) {
  while (port.readable && S.port === port) {
    const reader = (S.reader = port.readable.getReader());
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        try {
          parser.push(value);
          keepAlive();
        } catch (e) {
          pageError(e);
        }
      }
    } catch (e) {
      /* an error of the page's own while it handles a frame is not "unplugged" */
      /* unplugged */
    } finally {
      reader.releaseLock();
    }
    if (S.port === port) {
      disconnect('the radio was disconnected');
      break;
    }
  }
}
function disconnect(why) {
  S.autoDone = false;
  S.expectRun = false;
  if (S.port) closePort();
  S.info = null;
  setConn(false, why || 'not connected');
}
function helloTick() {
  if (!(S.port || S.demo)) return;
  if (S.port && S.info) {
    S.miss = (S.lastRx || 0) < (S.helloT || 0) ? (S.miss || 0) + 1 : 0;
    if (S.miss >= 3) appGone();
  } /* three HELLOs unanswered (6 s): KScope is not there */
  S.helloT = performance.now();
  write(P.cmd.hello());
}
// The radio takes it that the computer is gone when no frame of the page's came for 5 s. A hidden tab's own timers can be held back by the
// browser (Chrome: to once a minute after a while, unless the tab plays sound); a worker's timer is not. So a worker ticks the HELLO, and the
// page's own timer only where there is no worker. And whatever the radio sends is answered with an ALIVE (keepAlive, in readLoop).
function tickEvery(ms, fn) {
  const own = () => {
    if (!S.ticker) S.ticker = setInterval(fn, ms);
  };
  try {
    const w = new Worker(URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms});`], { type: 'text/javascript' })));
    w.onmessage = () => fn();
    w.onerror = () => {
      w.terminate();
      own();
    };
    S.tickWorker = w;
  } catch (e) {
    own(); /* a page that may not start a worker */
  }
}
tickEvery(2000, helloTick);
function keepAlive() {
  // the radio sends (its sweep, its state while it listens, its sound): the page answers, at most every 1.5 s. No timer needed for that
  const now = performance.now();
  if (S.port && now - (S.aliveT || 0) >= 1500 && now - (S.helloT || 0) >= 1500) {
    S.aliveT = now;
    write(P.cmd.alive());
  }
}
setInterval(() => {
  if ((S.learning || S.ruleHold) && S.scan && running()) renderNow();
}, 500); /* the warm-up's seconds */
// HELLO: keeps the radio's computer link and brings its state - a radio that came back idle is started again
// the radio waits for the computer when this stops (a pulled cable)
function startDemo(on) {
  if (S.port) {
    toast('Disconnect the radio first.');
    return;
  }
  if (!on) {
    S.expectRun = false;
    if (S.demo) {
      S.demo.write(P.cmd.stop());
      S.demo.close();
    }
    S.demo = null;
    S.info = null;
    S.channels = [];
    renderChannels();
    setConn(false, 'not connected');
    return;
  }
  const demo = new globalThis.KScopeDemo.DemoPort((b) => {
    if (S.demo === demo) parser.push(b);
  }); /* what it still says after Stop demo is not a radio's */
  S.demo = demo;
  S.channels = [];
  setConn(true, 'demo radio (made up)');
  write(P.cmd.hello());
  write(P.cmd.channels());
  sendRule();
  write(P.cmd.fmRead());
}
const narrowTop = matchMedia('(max-width: 520px)');
narrowTop.addEventListener('change', () => setConn(!!(S.port || S.demo), $('connText').textContent)); /* a phone: Demo, the status only when connected */
const verAtLeast = (v, min) => {
  const a = String(v || '0')
      .split('.')
      .map(Number),
    b = min.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return true;
}; /* as numbers, part by part (as text, '0.1.10' would be older than '0.1.8') */
const APP_MIN = '1.0.0'; /* the oldest radio app this page works with. The first number is the protocol's: a page 1.x works with
   every radio app 1.x from APP_MIN on, and with no app of another first number (docs/RELEASE.md, "The versions") */
const major = (v) => Number(String(v || '0').split('.')[0]);
const newApp = () => !!S.info && !S.demo && major(S.info.version) > major(PAGE); /* a radio app made for a newer page */
const oldApp = () => !!S.info && !S.demo && (!verAtLeast(S.info.version, APP_MIN) || major(S.info.version) !== major(PAGE));
const updApp = () => !!S.info && !S.demo && !oldApp() && !newApp() && !verAtLeast(S.info.version, APP); /* it works, but the page carries a newer one */
const no833 = () => !!S.info && !S.demo && !verAtLeast(S.info.version, '1.0.1'); /* the step 8.33k: the radio app sweeps it from 1.0.1 */
const linked = () => !!(S.demo || (S.port && S.info && !oldApp())); /* a radio with KScope running on it (or the demo) */
function setConn(on, text) {
  $('connDot').classList.toggle('off', !on);
  $('connText').textContent = text;
  if (on && updApp())
    $('connText').innerHTML =
      `Radio App ${esc(S.info.version)} · <a class="upd" href="https://github.com/dobrishinov/uvk1-kscope/releases/latest" target="_blank" rel="noopener" title="Open the latest release on GitHub: what is new, and KScope-PC.app for the radio">${APP} available</a>`;
  $('pageVer').textContent = PAGE;
  $('verText').textContent =
    `KScope Page ${PAGE}` +
    (S.info && !S.demo && S.info.version ? ` · Radio App ${S.info.version}` : ''); /* the two versions in one place, each with its name (the menu's foot) */
  $('go').disabled = !on || !linked();
  if (!on) {
    onBattery(null);
    S.scan = null;
    S.state = { mode: 'idle' };
  }
  showListen();
  setGo(); /* Start only once KScope answered */
  $('connect').classList.toggle('hidden', !!S.demo); /* the demo: Stop demo first, then Connect */
  $('connect').textContent = S.port ? 'Disconnect' : 'Connect radio';
  $('connect').classList.toggle('on', !!S.port);
  $('demoBtn').classList.toggle('hidden', !!S.port);
  $('demoBtn').textContent = S.demo ? 'Stop demo' : narrowTop.matches ? 'Demo' : 'Try without a radio';
  document.querySelector('.top').classList.toggle('discon', !S.port && !S.demo);
  emptyState();
}
const setDemo = (on) => startDemo(on);
