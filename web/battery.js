// The radio's battery (frame 0x8A, once a second): a chip in the top bar and one notice when it is nearly flat.

// The per cent is the radio's: its firmware makes it, by the curve of its own battery, and the radio's screen shows the same.
const bat = { last: [], shown: null, told: false };

// f = { volts, percent } from decode(0x8A); null when the radio is gone; percent null: not told, the volts alone. The middle of the last
// five readings, shown anew only when it has moved by 0.02 V: a number that goes to and fro says nothing.
function onBattery(f) {
  if (!f || !(f.volts > 3)) {
    bat.last = [];
    bat.shown = null;
    return showBattery(null);
  }
  bat.last = [...bat.last, f].slice(-5);
  const m = [...bat.last].sort((a, b) => a.volts - b.volts)[bat.last.length >> 1];
  if (bat.shown && Math.abs(m.volts - bat.shown.volts) < 0.015) return;
  bat.shown = m;
  showBattery(bat.shown);
}

function showBattery(b) {
  const c = document.getElementById('batChip'),
    told = !!b && typeof b.percent === 'number',
    low = told && b.percent <= 5;
  c.classList.toggle('bad', low);
  c.classList.toggle('warn', told && !low && b.percent <= 20);
  if (!b) {
    c.replaceChildren();
    return;
  }
  const w = told ? Math.max(1, (11.4 * b.percent) / 100).toFixed(1) : 0,
    volts = b.volts.toFixed(2) + ' V';
  c.innerHTML = `<svg viewBox="0 0 19 11" aria-hidden="true"><rect x=".7" y=".7" width="15" height="9.6" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="16.6" y="3.5" width="1.7" height="4" rx=".8" fill="currentColor"/><rect x="2.5" y="2.5" width="${w}" height="6" rx=".8" fill="currentColor"/></svg><span>${told ? b.percent + ' % · ' : ''}${volts}</span>`;
  c.title = `The radio's battery: ${told ? b.percent + ' %, ' : ''}${volts}${told ? ', as the radio counts it by its battery type' : ''}${low ? '. EXIT KScope-PC and charge it' : ''}`;
  if (told && b.percent > 10) bat.told = false; // charged: the next time it is told again
  if (low && !bat.told) {
    bat.told = true;
    notice(
      `The radio's battery is low: ${b.percent} %, ${volts}`,
      'EXIT KScope-PC and charge it. While an app runs, the firmware gives no warning of its own.'
    );
  }
}

// One notice, till it is closed; the phone buzzes once.
function notice(title, text) {
  let box = document.getElementById('notices');
  if (!box) {
    box = document.createElement('div');
    box.id = 'notices';
    document.body.append(box);
  }
  box.style.setProperty('--bar-h', document.querySelector('.top').offsetHeight + 'px');
  if (navigator.vibrate) navigator.vibrate([90, 60, 90]);
  const n = document.createElement('div'),
    nb = document.createElement('div'),
    b = document.createElement('b'),
    t = document.createElement('div'),
    x = document.createElement('button');
  n.className = 'notice';
  n.setAttribute('role', 'alert');
  nb.className = 'nb';
  b.textContent = title;
  t.textContent = text;
  x.className = 'x';
  x.type = 'button';
  x.title = 'Close';
  x.setAttribute('aria-label', 'Close');
  x.textContent = '×';
  x.onclick = () => n.remove();
  nb.append(b, t);
  n.append(nb, x);
  box.prepend(n);
}
