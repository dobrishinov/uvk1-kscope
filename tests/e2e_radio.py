#!/usr/bin/env python3
"""The page and the real KScope app together, in one browser: the UV-K1 app bench's emulator runs the app
in the page, behind a stand-in for Web Serial, so every click goes over the app's serial protocol.
  python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web [--chrome PATH] [--shots DIR]
"""

import argparse
import asyncio
import base64
import os
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page'))
from waits import BASE, TRACK, settled, warmed  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('--bench', required=True)
ap.add_argument('--chrome')
ap.add_argument('--whole-pixels', action='store_true', help='letters on whole pixels, as the browser of the GitHub workflow draws them (words up to 5 % wider)')
ap.add_argument('--shots', default='.')
A = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
URL = 'file://' + os.path.abspath(os.path.join(ROOT, 'web', 'index.html'))
APP = base64.b64encode(open(os.path.join(ROOT, 'app', 'KScope-PC.app'), 'rb').read()).decode()
FAKE_SERIAL = r"""
    (() => {
      const toPage = [],
        waiters = [];
      window.__serial = {
        toRadio: [],
        push(bytes) {
          if (bytes[0] === 0xab && bytes[1] === 0xcd && bytes[2] === 0x84 && bytes[4] === 3 && !bytes[11])
            (window.__stops = window.__stops || []).push(bytes[6] | (bytes[7] << 8) | (bytes[8] << 16) | (bytes[9] << 24));
          toPage.push(...bytes);
          while (waiters.length && toPage.length) waiters.shift()();
        },
        open: false
      };
      let rs = null; /* as Web Serial: a new readable at each open; close() refuses while a reader holds it */
      const port = {
        async open() {
          window.__serial.open = true;
          let gone = false;
          rs = new ReadableStream({
            async pull(c) {
              if (!toPage.length) await new Promise((r) => waiters.push(r));
              if (!gone) c.enqueue(new Uint8Array(toPage.splice(0, toPage.length)));
            },
            cancel() {
              gone = true;
            }
          });
        },
        async close() {
          if (rs && rs.locked) throw new DOMException('Cannot cancel a locked stream', 'InvalidStateError');
          window.__serial.open = false;
          rs = null;
        },
        get readable() {
          return rs;
        },
        writable: new WritableStream({
          write(chunk) {
            const q = window.__serial.toRadio;
            q.push(...chunk);
            if (chunk[0] === 0xab && chunk[1] === 0xcd) (window.__serial.sent = window.__serial.sent || []).push(chunk[2]);
            if (q.length > 256) {
              q.splice(0, q.length - 256);
              window.__serial.lapped = (window.__serial.lapped || 0) + 1;
            }
          }
        }) /* the radio's 256-byte ring: a lap loses the oldest bytes */
      };
      Object.defineProperty(navigator, 'serial', { value: { requestPort: async () => port } });
    })();
    """
START_RADIO = r"""
    (app) => {
      const { Radio, KEYS } = globalThis.RadioEmu,
        { Flash, parseApp } = globalThis.ExtFlash,
        { Air } = globalThis.VirtualAir;
      const bytes = Uint8Array.from(atob(app), (c) => c.charCodeAt(0));
      const flash = new Flash();
      flash.install(parseApp(bytes));
      const air = new Air();
      window.__sig = {};
      for (const [f, d] of [
        [43350000, -70],
        [43450000, -88],
        [43912500, -95],
        [14550000, -80],
        [10000000, -60],
        [10450000, -66]
      ])
        window.__sig[f] = air.add({ freq: f, dbm: d, kind: 'carrier' });
      const channels = [
        [0, 14550000, 'SIMPLEX', 1],
        [1, 43350000, 'KARDZHALI', 1],
        [2, 43450000, 'KCHAT', 1],
        [3, 43300000, 'HOME', 2],
        [4, 44600625, 'PMR 1', 2],
        [5, 43912500, 'BEACON', 0]
      ].map(([index, freq, name, list]) => ({ index, freq, name, list }));
      for (let i = 0; i < 114; i++)
        channels.push({
          index: 10 + i,
          freq: (i < 57 ? 14400000 : 43000000) + (i % 57) * 2500,
          name: 'CH ' + (10 + i),
          list: i % 3
        }); /* 120 channels in two bands */
      const S = window.__serial;
      const env = {
        flash,
        air,
        channels,
        listNames: [],
        timing: 'cycles',
        vfo: { rx: 43450000, power: 2, modulation: 0, bandwidth: 0 },
        model: 'k1',
        callsign: 'LZ1AA',
        txAllowed: () => true,
        log: () => {},
        serial: {
          ctl: () => 1 | (S.open ? 2 : 0),
          read: (p, n) => (window.__deaf ? ((S.toRadio.length = 0), new Uint8Array(0)) : new Uint8Array(S.toRadio.splice(0, n))),
          write: (p, b) => {
            if (window.__deaf) return true;
            if (!S.open) return false;
            S.push(b);
            return true;
          }
        }
      };
      const R = new Radio(globalThis.FW, env);
      R.regs[0x30] = 0xbff1;
      R.launch(0);
      window.__radio = R; /* REG_30 as the firmware has it while receiving */
      // TIM3 + ADC1 + DMA1 channel 1, as tests/test_audio.js models them: a 1 kHz tone on the audio pin
      const m = R.mem, dma = (window.__dma = { n: 0, pos: 0, next: 0, on: false, base: 0, samples: 0 });
      const live = () => m.r32(0x40000400) & 1 && (m.r32(0x40020008) & 0x25a1) === 0x25a1 && (m.r32(0x40012408) & 0x1e0100) === 0x180100;
      let busy = false;
      m.writeHooks.push([0x40000400, 0x40000403, (adr, n, v) => { if (!(v & 1)) dma.on = false; }]);
      m.readHooks.push([0x4002000c, 0x4002000f, () => {
        if (busy) return;
        if (!live()) { dma.on = false; return; }
        if (!dma.on) { busy = true; dma.n = m.r32(0x4002000c); busy = false; dma.on = true; dma.pos = 0; dma.next = R.T; dma.base = m.r32(0x40020014); }
        const period = (m.r32(0x4000042c) + 1) / 48000;
        while (dma.next <= R.T) {
          const v = 2048 + Math.round(600 * Math.sin((2 * Math.PI * 1000 * dma.next) / 1000));
          m.write(dma.base + 2 * dma.pos, Uint8Array.from([v & 255, v >> 8]));
          dma.pos = (dma.pos + 1) % dma.n; dma.next += period; dma.samples++;
        }
        m.w32(0x4002000c, dma.n - dma.pos);
      }]);
      setInterval(() => R.run(R.T + 40, 1e9), 40); // the radio runs along with the page
    }
    """
fails = []


def check(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  ({info})' if info else ''), flush=True)
    ok or fails.append(name)


async def start_range(pg, a, b, *_):
    await pg.fill('#from', a)
    await pg.fill('#to', b)
    await pg.evaluate("document.activeElement && document.activeElement.blur()")
    await pg.click('#step button[data-v="2500"]')
    if 'Start' in await pg.inner_text('#go'):
        await pg.click('#go')
    else:
        await pg.dispatch_event('#to', 'change')
        await settled(pg)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': A.chrome} if A.chrome else {}), args=['--no-sandbox', *(['--font-render-hinting=full'] if A.whole_pixels else [])])
        pg = await (await b.new_context(viewport=dict(width=1440, height=1010), device_scale_factor=1.5)).new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(TRACK)
        await pg.add_init_script(BASE)  # the defaults these checks were written with (0.8.0 changed nine: see waits.py)
        await pg.add_init_script(FAKE_SERIAL)
        await pg.goto(URL)
        for f in ('cpu.js', 'flash.js', 'emu.js', 'air.js', 'firmware.js'):
            await pg.add_script_tag(path=os.path.join(A.bench, f))
        await pg.evaluate(START_RADIO, APP)
        await settled(pg)
        await pg.click('#connect')
        await pg.wait_for_timeout(2500)
        check(
            'connected to the app: "Radio App 1.0.2" in the top bar and beside the page\'s version in the menu; the channels',
            'Radio App 1.0.2' in await pg.inner_text('#connText')
            and 'Radio App 1.0.2' in await pg.evaluate("document.getElementById('verText').textContent")
            and await pg.evaluate("document.getElementById('verText').textContent.startsWith('KScope Page ')")
            and await pg.evaluate('kscope.channels.length') == 120,
            f"{await pg.inner_text('#connText')}; {await pg.evaluate('kscope.channels.length')} channels",
        )
        check('the connect button turns into Disconnect', 'Disconnect' in await pg.inner_text('#connect'), await pg.inner_text('#connect'))
        # range, logging only: the sweep runs, the waterfall fills
        await pg.click('#act button[data-v="1"]')
        await settled(pg)
        await start_range(pg, '433.000', '435.000', 'Step', 2500)
        await warmed(pg)
        check(
            'range: sweeps from the app',
            'sweeps/s' in await pg.inner_text('#sweepInfo') and await pg.evaluate('kscope.wfRows') >= 3,
            await pg.inner_text('#sweepInfo'),
        )
        lv = await pg.evaluate('kscope.cur[Math.round((43350000 - kscope.scan.first) / kscope.scan.step)]')
        check('range: the station at 433.500 on the spectrum', lv is not None and lv > -80, f'{lv} dBm')
        await start_range(pg, '144.000', '146.000', 'Step', 2500)
        await warmed(pg)
        lv2 = await pg.evaluate('kscope.cur[Math.round((14550000 - kscope.scan.first) / kscope.scan.step)]')
        check(
            '2 m with the VFO on 70 cm: swept (the radio switches its input), the station at 145.500',
            lv2 is not None and lv2 > -90,
            f'{lv2} dBm; {await pg.inner_text("#sweepInfo")}',
        )
        await start_range(pg, '433.000', '435.000', 'Step', 2500)
        await warmed(pg)
        if A.shots:
            await pg.screenshot(path=os.path.join(A.shots, 'e2e-range.png'), full_page=True)
        # dragging the threshold does not tune the radio
        await pg.evaluate('scrollTo(0, 0)')
        box = await pg.locator('#spec').bounding_box()
        y = await pg.evaluate(
            "(() => { const s = document.getElementById('spec'), k = window.kscope; const H = s.height / Math.min(2, devicePixelRatio || 1); return 10 + (k.yhi"
            " - Number(document.getElementById('thr').value)) / (k.yhi - k.ylo) * (H - 26 - 10); })()"
        )
        await pg.mouse.move(box['x'] + 300, box['y'] + y)
        await pg.mouse.down()
        await pg.mouse.move(box['x'] + 300, box['y'] + y - 40, steps=5)
        await pg.mouse.up()
        await settled(pg)
        check(
            'dragging the threshold: moved, Manual, and no listening started',
            await pg.evaluate('kscope.state.mode') == 'range' and 'Manual' in await pg.inner_text('#thrMode button.on'),
            f"thr {await pg.input_value('#thr')}, mode {await pg.evaluate('kscope.state.mode')}",
        )
        thr_set = await pg.input_value('#thr')
        await pg.evaluate('scrollTo(0, 0)')
        box = await pg.locator('#spec').bounding_box()
        await pg.mouse.move(box['x'] + box['width'] * 0.30, box['y'] + 70)
        await pg.mouse.down()
        await pg.mouse.move(box['x'] + box['width'] * 0.55, box['y'] + 70, steps=6)
        await pg.mouse.up()
        await pg.wait_for_timeout(2500)
        fr, to = float(await pg.input_value('#from')), float(await pg.input_value('#to'))
        check('drag across the spectrum: zoomed into it (and swept)', 433.3 < fr < 434.0 and 433.8 < to < 434.6 and to - fr < 1.0, f'{fr} - {to}')
        check(
            '... the Manual threshold stays after the zoom',
            'Manual' in await pg.inner_text('#thrMode button.on') and await pg.input_value('#thr') == thr_set,
            f"{await pg.inner_text('#thrMode button.on')} {await pg.input_value('#thr')}",
        )
        await pg.click('#back')
        await settled(pg)
        check(
            'back: the range before the zoom',
            abs(float(await pg.input_value('#from')) - 433.0) < 0.01 and abs(float(await pg.input_value('#to')) - 435.0) < 0.01,
        )
        # channels: the list is swept, a bar a channel
        await pg.fill('#thr', '-100')
        await pg.dispatch_event('#thr', 'change')
        await pg.click('#mode button[data-mode=channels]')
        await settled(pg)
        await pg.click('#go')
        await warmed(pg)
        n = await pg.evaluate('kscope.scan && kscope.scan.count')
        got = await pg.evaluate('kscope.cur.filter((v) => v !== undefined).length')
        check(
            'channels: all 120 ticked swept (more than 64; the radio reads each from its memory), a level for each',
            n == 120 and got == n,
            f'{got} of {n} levels; {await pg.inner_text("#sweepInfo")}',
        )
        # each bar is the channel the radio measured there: the memory mixes VHF and UHF channels (0 VHF, 1 - 5 UHF, 10 - 66 VHF, 67 - 123 UHF);
        # the radio sweeps the VHF input's channels by number, then the UHF input's, and the page takes the same order. A station's level on
        # its own channel's bar, the empty channels at the noise
        bars = await pg.evaluate("""
            (() => {
              const s = kscope.scan, c = kscope.cur, k0 = s.freqs.findIndex((f) => f >= 28000000), on = [43350000, 43450000, 43912500, 14550000];
              const empty = s.freqs.map((f, k) => (on.some((x) => Math.abs(f - x) < 100000) ? -999 : c[k]));
              return [c[s.freqs.indexOf(43350000)], c[s.freqs.indexOf(14550000)], Math.max(...empty), k0, s.freqs.slice(0, k0).every((f) => f < 28000000)
                && s.freqs.slice(k0).every((f) => f >= 28000000), s.mems.slice(0, 3)];
            })()
            """)
        check(
            'channels: each bar is the channel the radio measured (a memory that mixes VHF and UHF: the VHF input\'s channels first, then the UHF'
            ' input\'s) - 433.500 and 145.500 on their own bars, the empty ones at the noise',
            bars[0] > -85 and bars[1] > -95 and bars[2] < -100 and bars[4] and bars[5] == [0, 10, 11],
            f'433.500 {bars[0]}, 145.500 {bars[1]}, the loudest empty one {bars[2]}; UHF from place {bars[3]}; first {bars[5]}',
        )
        if A.shots:
            await pg.screenshot(path=os.path.join(A.shots, 'e2e-channels.png'), full_page=True)
        # listen: stop on a station (threshold -100, Listen)
        await pg.click('#act button[data-v="0"]')
        try:
            await pg.wait_for_function("kscope.state.mode === 'listen'", timeout=20000)  # a channel warm-up of up to 5 s, then the silent calibration
        except Exception:
            pass
        await settled(pg)
        lf = await pg.evaluate("[kscope.loff, kscope.info.version]")
        check(
            'the radio is 1.0.1, so the page leaves the end of a stop to it (the offset measured and sent)',
            lf[1] == '1.0.2' and lf[0] is not None,
            f'{lf}',
        )
        check(
            'stops on a station and listens (audio on the radio)',
            await pg.evaluate('kscope.state.mode') == 'listen' and await pg.evaluate('__radio.audioPath'),
            f"mode {await pg.evaluate('kscope.state.mode')}",
        )
        await pg.click('#resume')
        await settled(pg)
        check('the listening went into the activity list (from the states)', await pg.evaluate("kscope.log.some((e) => !e.logged)"))
        check('Continue: back to the sweep', await pg.evaluate('kscope.state.mode') in ('list', 'listen'))
        cth0 = await pg.evaluate('kscope.cthr ? kscope.cthr.filter((v) => v > 0 && v < 255).length : 0')
        await pg.click('#showCthr')
        await pg.wait_for_timeout(2500)  # in the Threshold card, for channels
        cth = await pg.evaluate('kscope.cthr ? kscope.cthr.filter((v) => v > 0).length : 0')
        check(
            'channels: one common threshold by default; each its own with the option (learned and sent)',
            cth0 == 0 and cth >= 100,
            f'default {cth0}, with the option {cth} of 120',
        )
        await pg.click('#showCthr')
        await pg.click('#go') if 'Pause' in await pg.inner_text('#go') else None
        await pg.evaluate("window.__stopNow = true")
        await settled(pg)
        await pg.click('#mode button[data-mode=freq]')
        await pg.fill('#lsF', '434.500')
        await pg.click('#go')
        await pg.wait_for_timeout(2500)
        around = await pg.evaluate(
            "(kscope.scan && kscope.scan.kind === 'range' && Math.abs(kscope.scan.first + (kscope.scan.count - 1) * kscope.scan.step / 2 - 43450000) <="
            " kscope.scan.step * 2)"
        )
        check(
            'Frequency: the spectrum around it (as Center ± width), listening there and staying, the button is Pause',
            await pg.evaluate('kscope.state.mode') == 'listen'
            and await pg.evaluate('kscope.state.freq') == 43450000
            and await pg.evaluate('kscope.state.stay')
            and around
            and 'Spectrum' in await pg.inner_text('#specTitle')
            and 'Pause' in await pg.inner_text('#go'),
            f"{await pg.inner_text('#sub')}; {await pg.inner_text('#go')}",
        )
        # the radio sets its mode (and the AGC for a gain step) when it starts listening: a change while it stays there tells it again
        await pg.evaluate("window.__serial.sent = []")
        await pg.click('#rxm button[data-v="2"]')
        await pg.wait_for_timeout(800)
        sent = await pg.evaluate("window.__serial.sent")
        check(
            'Mode AM while it listens on a typed frequency: the receiver, then the listening again (the radio sets its mode when it starts listening)',
            20 in sent
            and 8 in sent
            and sent.index(8) > sent.index(20)
            and await pg.evaluate('kscope.state.mode') == 'listen'
            and await pg.evaluate('kscope.state.freq') == 43450000
            and await pg.evaluate('kscope.state.stay'),
            f'sent {sent}',
        )
        await pg.click('#rxm button[data-v="0"]')
        await pg.wait_for_timeout(800)
        # a hidden tab: the browser may hold the page's timers back to once a minute, and the radio takes the computer for gone after 5 s with
        # no frame. The HELLO's ticks are a worker's; and whatever the radio sends is answered with an ALIVE. With the ticks stopped (as if
        # held back), the radio goes on as long as it is answered. A sweep has its own frames (the rule after a sweep): listening has none.
        has_worker = await pg.evaluate('!!kscope.tickWorker')
        await pg.evaluate(
            "kscope.__tick = kscope.tickWorker && kscope.tickWorker.onmessage; if (kscope.tickWorker) kscope.tickWorker.onmessage = null; window.__serial.sent"
            " = []"
        )
        await pg.wait_for_timeout(11000)
        ka = await pg.evaluate(
            "[kscope.state.mode, kscope.state.freq, window.__serial.sent.filter((t) => t === 14).length, window.__serial.sent.filter((t) => t === 1).length,"
            " window.__serial.sent.length]"
        )
        await pg.evaluate("if (kscope.tickWorker) kscope.tickWorker.onmessage = kscope.__tick")
        check(
            'the HELLO ticks from a worker; with them stopped for 11 s (a hidden tab) while it listens there (nothing else to send), the page answers'
            ' the radio\'s states with ALIVE and it stays',
            has_worker and ka[0] == 'listen' and ka[1] == 43450000 and ka[2] >= 5 and ka[3] == 0,
            f'worker {has_worker}; {ka[0]} {ka[1]}; ALIVE {ka[2]}, HELLO {ka[3]}, frames sent {ka[4]}',
        )
        await pg.click('#go')
        await warmed(pg)
        check(
            'Pause: the radio waits (idle), the button is Resume', await pg.evaluate('kscope.state.mode') == 'idle' and 'Resume' in await pg.inner_text('#go')
        )
        await pg.click('#mode button[data-mode=range]')
        await pg.click('#act button[data-v="0"]')
        await pg.click('#go')
        await warmed(pg)
        for _ in range(20):
            if await pg.evaluate("kscope.state.mode") == 'listen' and await pg.is_visible('#skip'):
                break
            await settled(pg)
        skf = await pg.evaluate('kscope.state.freq')
        await pg.click('#skip')
        await settled(pg)
        check(
            'Skip: the radio tells it back, the page lists the station it was on',
            await pg.is_visible('#skipBox') and await pg.evaluate(f'(kscope.skips || []).includes({skf})'),
            await pg.inner_text('#skipList'),
        )
        await pg.click('#rxf button[data-v="2"]')
        await pg.click('#rxg button[data-v="3"]')
        await settled(pg)
        check(
            'Receiver card: the 12.5 kHz filter and a gain step reach the radio',
            await pg.evaluate('__radio.regs[0x43]') == 0x4048 and await pg.evaluate('__radio.regs[0x13]') == 0x033A,
        )
        await pg.click('#rxf button[data-v="a"]')
        await pg.click('#rxg button[data-v="0"]')
        await pg.click('#act button[data-v="2"]')
        await start_range(pg, '88.000', '108.000')
        await warmed(pg)
        fa = await pg.evaluate("[kscope.scan.step, __radio.regs[0x43], document.getElementById('rxf').title]")
        check(
            'Filter Auto - a range with a step of 15 kHz or more gets the spectrum\'s wide filter 0x3628 at the radio (else the VFO\'s), the page says so',
            (fa[1] == 0x3628) == (fa[0] >= 1500) and 'Auto' in fa[2],
            f'step {fa[0]}, REG_43 {fa[1]:#06x}, {fa[2]}',
        )
        await pg.evaluate('scrollTo(0, 0)')
        box = await pg.locator('#spec').bounding_box()
        r = await pg.evaluate("(() => { const s = kscope.scan, k = Math.round((10000000 - s.first) / s.step); return k / (s.count - 1); })()")
        cx, cy = box['x'] + 44 + r * (box['width'] - 44 - 8), box['y'] + 70  # above the threshold line
        await pg.mouse.click(cx, cy)
        await settled(pg)
        try:  # the radio's state with the station can come after settled() (it failed once in a run at 0.8.0 with the chip already on 100.0)
            await pg.wait_for_function("kscope.state.fm === 1000 && __radio.fm.on", timeout=5000)
        except Exception:
            pass
        check(
            'FM player: a click on a broadcast station plays it on the FM chip while the sweep goes on',
            await pg.evaluate('__radio.fm.on')
            and await pg.evaluate('kscope.state.fm') == 1000
            and await pg.evaluate("kscope.state.mode") == 'range'
            and await pg.is_visible('#fmBtns'),
            f"fm {await pg.evaluate('__radio.fm.on')} {await pg.evaluate('__radio.fm.freq')}, mode {await pg.evaluate('kscope.state.mode')}",
        )
        w0 = await pg.evaluate('kscope.wfRows')
        await pg.wait_for_timeout(1500)
        check('... the waterfall keeps moving while it plays', await pg.evaluate('kscope.wfRows') > w0)
        check('◀ ▶ enabled: another station is over the threshold', not await pg.is_disabled('#fmNext'))
        await pg.click('#fmNext')
        await pg.wait_for_timeout(700)
        check(
            'Station ▶: the next station over the threshold (104.5)',
            await pg.evaluate('kscope.state.fm') == 1045 and await pg.evaluate('__radio.fm.freq') == 1045,
            f"{await pg.evaluate('kscope.state.fm')}",
        )
        await pg.evaluate("document.getElementById('thr').value = -40; document.getElementById('thr').dispatchEvent(new Event('change'))")
        await pg.wait_for_timeout(2500)
        check('◀ ▶ disabled: the threshold is over every station', await pg.is_disabled('#fmNext'))
        await pg.evaluate("document.getElementById('thr').value = -100; document.getElementById('thr').dispatchEvent(new Event('change'))")
        check('the radio\'s saved FM stations listed', await pg.evaluate('(kscope.fmList || []).length') == 48)
        # M on the radio while the FM chip plays (its key row says FM OFF): the chip goes off and stays off. With On a signal: Listen the page
        # puts the strongest station on the FM chip at a sweep's end by itself - after M it did that too, and M looked like "next"
        await pg.click('#act button[data-v="0"]')
        try:
            await pg.wait_for_function('kscope.state.fm > 0 && __radio.fm.on', timeout=10000)
        except Exception:
            pass
        fm_before = await pg.evaluate('kscope.state.fm')
        await pg.evaluate("__radio.key = RadioEmu.KEYS.MENU; setTimeout(() => { __radio.key = 19; }, 150)")
        try:
            await pg.wait_for_function('kscope.state.fm === 0', timeout=5000)
        except Exception:
            pass
        s0 = await pg.evaluate('kscope.sweeps')
        try:
            await pg.wait_for_function(f'kscope.sweeps >= {s0} + 3', timeout=20000)
        except Exception:
            pass
        m_off = await pg.evaluate("[kscope.state.fm, __radio.fm.on, !!kscope.fmHold, kscope.sweeps - " + str(s0) + ", kscope.state.mode]")
        check(
            'M on the radio while the FM chip plays: the chip goes off and stays off while the sweep goes on (the page takes no station by itself)',
            fm_before > 0 and m_off[0] == 0 and m_off[1] is False and m_off[2] and m_off[3] >= 3 and m_off[4] == 'range',
            f'was {fm_before}; after M and {m_off[3]} sweeps: fm {m_off[0]}, chip {m_off[1]}, held {m_off[2]}, {m_off[4]}',
        )
        await pg.click('#act button[data-v="2"]')
        await pg.click('#bands button[data-r="430,440"]')
        await settled(pg)
        try:  # the new sweep starts when the radio has answered, which settled() does not wait for (it missed once in three runs at 0.8.0)
            await pg.wait_for_function('kscope.scan.first === 43000000 && !__radio.fm.on', timeout=5000)
        except Exception:
            pass
        check(
            'a band outside 64 - 108 MHz: the FM chip off, the new sweep',
            not await pg.evaluate('__radio.fm.on') and await pg.evaluate("kscope.scan.first") == 43000000,
            f"fm {await pg.evaluate('__radio.fm.on')}",
        )
        check('... and no FM / main receiver button outside the FM band', not await pg.is_visible('#srcRow'))
        await pg.click('#act button[data-v="0"]')
        await start_range(pg, '99.000', '101.000')
        await warmed(pg)
        for _ in range(30):
            if await pg.evaluate("kscope.state.fm"):
                break
            await settled(pg)
        check(
            'a stop of its own on a broadcast station: the FM chip takes it, the sweep goes on',
            await pg.evaluate('__radio.fm.on') and await pg.evaluate("kscope.state.mode") == 'range',
            f"mode {await pg.evaluate('kscope.state.mode')} fm {await pg.evaluate('kscope.state.fm')}",
        )
        await pg.click('#fmStop')
        await settled(pg)
        check('■ Stop: the FM chip off', not await pg.evaluate('__radio.fm.on'))
        check(
            'the FM chip\'s listening is in Activity, and the Receiver card shows Main receiver after Stop',
            await pg.evaluate('kscope.log.some((e) => e.fm)') and await pg.evaluate("document.querySelector('#fmSnd button.on').dataset.v") == 'main',
        )
        await pg.click('#srcSeg button[data-v="chip"]')  # the Receiver switch: FM chip
        await pg.click('#act button[data-v="0"]')
        await start_range(pg, '433.000', '435.000')
        await warmed(pg)
        for _ in range(20):
            if await pg.evaluate("kscope.state.mode") == 'listen':
                break
            await pg.wait_for_timeout(300)
        wl0 = await pg.evaluate('kscope.wfRows')
        await pg.wait_for_timeout(1500)
        check(
            'while it listens after a stop of its own, the waterfall goes on',
            await pg.evaluate('kscope.state.mode') != 'listen' or await pg.evaluate('kscope.wfRows') > wl0,
            f"{wl0} -> {await pg.evaluate('kscope.wfRows')}",
        )
        rows0 = await pg.evaluate('kscope.wfRows')
        await pg.click('#skipClear')
        await pg.wait_for_timeout(800)
        check(
            'clear the skipped list: no restart (the waterfall keeps its rows)',
            await pg.evaluate('kscope.wfRows') >= rows0 and not await pg.is_visible('#skipBox'),
            f"{rows0} -> {await pg.evaluate('kscope.wfRows')} rows",
        )
        # Skipped is kept in the browser; the radio (started again) forgot it: its first stop there is skipped at once, then the radio keeps it
        await start_range(pg, '433.400', '433.600')  # one station only (the air's carriers never end: on a range with two it would stay on the other)
        # a stop IN the new range: the radio was listening before it (on a stop of its own), and a wait for 'listen' alone could end on that
        # old state before the radio had the range. That was this check's rare failure (0.63, 0.67, once in 15 runs at 0.2.1, once at 1.0.0): it read
        # the state of the new range's first moment (range, frequency 0), put the skips around 0 Hz, and the radio stopped on the station.
        try:
            await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq >= 43340000 && kscope.state.freq <= 43360000", timeout=30000)
        except Exception:
            pass
        st0 = await pg.evaluate("[kscope.state.mode, kscope.state.freq]")
        # what the page and the radio were at, kept so that a failure says why
        was = await pg.evaluate("""
            JSON.stringify({
              paused: kscope.state.paused,
              learning: kscope.learning,
              ruleHold: kscope.ruleHold,
              measuring: !!kscope.calib,
              sweeps: kscope.sweeps,
              waits: kscope.pendingListen,
              manual: kscope.manual,
              sent: (window.__serial.sent || []).slice(-16)
            })
            """)
        fsk = st0[1]  # where it stops (the strongest bin of the station)
        await pg.evaluate(f"kscope.skips = Array.from({{ length: 25 }}, (_, i) => {fsk} - 3000 + 250 * i); window.__serial.sent = []; window.__stops = []")
        # the station's bins (it is 25 kHz wide over the threshold), as Skip pressed on each would leave them. Both sides of where it stopped: the
        # rule comes in the middle of a sweep, so the first stop is not always the station's lower edge
        t0 = await pg.evaluate('Date.now()')
        s0 = await pg.evaluate('kscope.sweeps')
        await pg.click('#resume')
        try:
            await pg.wait_for_function(f'kscope.sweeps >= {s0} + 2', timeout=60000)
        except Exception:
            pass
        n1 = await pg.evaluate('window.__serial.sent.filter((t) => t === 10).length')
        s1 = await pg.evaluate('kscope.sweeps')
        stops = await pg.evaluate('window.__stops || []')
        try:
            await pg.wait_for_function(f'kscope.sweeps >= {s1} + 3', timeout=40000)
        except Exception:
            pass
        n2 = await pg.evaluate('window.__serial.sent.filter((t) => t === 10).length')
        rows = await pg.evaluate(f"kscope.log.filter((e) => e.freq >= {fsk} - 3000 && e.freq <= {fsk} + 3000 && e.t >= {t0}).length")
        check(
            'skipped ones the radio forgot (it started again): each skipped at once at its first stop, then sweeps without stopping, nothing in Activity',
            n1 >= 1
            and n1 == len(set(stops))
            and n2 == n1
            and rows == 0
            and await pg.evaluate('kscope.sweeps') >= s1 + 3
            and await pg.evaluate("kscope.state.mode") != 'listen',
            f'stopped at {st0} ({was}); SKIP sent {n1} (one a stop: {len(set(stops))} bins) then {n2}, rows {rows}, sweeps {s0} -> {s1} ->'
            f' {await pg.evaluate("kscope.sweeps")}',
        )
        await pg.evaluate("document.getElementById('skipClear') && document.getElementById('skipClear').click()")
        await settled(pg)
        # the FM chip playing, then a channel scan: the chip goes off, the radio stops on channels again
        await pg.click('#act button[data-v="2"]')
        await start_range(pg, '88.000', '108.000')
        await warmed(pg)
        await pg.evaluate('scrollTo(0, 0)')
        box = await pg.locator('#spec').bounding_box()
        r = await pg.evaluate("(() => { const s = kscope.scan, k = Math.round((10000000 - s.first) / s.step); return k / (s.count - 1); })()")
        await pg.mouse.click(box['x'] + 44 + r * (box['width'] - 44 - 8), box['y'] + 70)
        await settled(pg)
        fm1 = await pg.evaluate('__radio.fm.on')
        await pg.click('#act button[data-v="0"]')
        await pg.click('#mode button[data-mode=channels]')
        await pg.click('#go')
        await warmed(pg)
        check(
            'FM chip playing, then a channel scan: the FM chip off, the channels swept',
            fm1
            and not await pg.evaluate('__radio.fm.on')
            and not await pg.evaluate('kscope.state.fm')
            and await pg.evaluate('kscope.state.mode') in ('list', 'listen'),
            f"fm before {fm1}, after {await pg.evaluate('__radio.fm.on')}, {await pg.evaluate('kscope.state.mode')}",
        )
        for _ in range(30):
            if await pg.evaluate('kscope.state.mode') == 'listen':
                break
            await pg.wait_for_timeout(300)
        check(
            '... and it stops on a channel again (with the FM chip on it never did)',
            await pg.evaluate('kscope.state.mode') == 'listen',
            await pg.evaluate('kscope.state.mode'),
        )
        # the FM chip playing, then a frequency of yours: one press, the Signal view (the app reports the chip off first)
        await pg.click('#mode button[data-mode=range]')
        await pg.click('#act button[data-v="2"]')
        await start_range(pg, '88.000', '108.000')
        await warmed(pg)
        await pg.evaluate('scrollTo(0, 0)')
        box = await pg.locator('#spec').bounding_box()
        r = await pg.evaluate("(() => { const s = kscope.scan, k = Math.round((10000000 - s.first) / s.step); return k / (s.count - 1); })()")
        await pg.mouse.click(box['x'] + 44 + r * (box['width'] - 44 - 8), box['y'] + 70)
        await settled(pg)
        fm2 = await pg.evaluate('__radio.fm.on')
        await pg.click('#mode button[data-mode=freq]')
        await pg.fill('#lsF', '433.500')
        await pg.click('#go')
        await pg.wait_for_timeout(2000)
        check(
            'FM receiver playing, then a typed frequency: one press, listening there, the spectrum around it',
            fm2
            and not await pg.evaluate('__radio.fm.on')
            and await pg.evaluate('kscope.state.mode') == 'listen'
            and await pg.evaluate('kscope.state.freq') == 43350000
            and await pg.evaluate(
                "(kscope.scan && kscope.scan.kind === 'range' && Math.abs(kscope.scan.first + (kscope.scan.count - 1) * kscope.scan.step / 2 - 43350000) <="
                " kscope.scan.step * 2)"
            ),
            f"fm {fm2}, {await pg.evaluate('kscope.state.mode')} {await pg.inner_text('#sub')}",
        )
        # a channel scan, Manual threshold: Skip, then the threshold moved (arrow keys): the radio does not stop there again (a 0 sent for
        # the skipped one would make it stop there again)
        await pg.click('#mode button[data-mode=channels]')
        await pg.click('#act button[data-v="0"]')
        await pg.evaluate("kscope.sel = new Set([1, 3, 4]); kscope.skips = []")  # KARDZHALI the only station
        await pg.click('#go')
        try:
            await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43350000 && !kscope.state.stay", timeout=30000)
        except Exception:
            pass
        await pg.click('#thrMode button[data-v=manual]')
        await pg.evaluate("window.__serial.sent = []")
        await pg.click('#skip')
        await settled(pg)
        await pg.evaluate("window.__stops = []; document.activeElement && document.activeElement.blur()")
        for _ in range(3):
            await pg.keyboard.press('ArrowUp')
            await settled(pg)  # up: noise on the other channels does not stop it
        await pg.wait_for_timeout(2500)
        nsk = await pg.evaluate('window.__serial.sent.filter((t) => t === 10).length')
        st = await pg.evaluate('window.__stops')
        check(
            'channels, Manual: Skip, then the threshold moved: it never stops there again (one SKIP, the one pressed)',
            nsk == 1 and 43350000 not in st,
            f'SKIP sent {nsk}, stops after {sorted(set(st))}, {await pg.evaluate("kscope.state.mode")}',
        )
        await pg.evaluate("document.getElementById('skipClear') && document.getElementById('skipClear').click()")
        await settled(pg)
        await pg.click('#connect')
        await settled(pg)
        check(
            'Disconnect: the Connect your radio panel stays (the radio\'s idle after our STOP is not a restart: no sweep starts under the panel)',
            await pg.is_visible('#picEmpty') and 'Connect your radio' in await pg.inner_text('#peTitle') and await pg.evaluate('kscope.scan') is None,
        )
        check('Disconnect: the radio stopped first (the FM chip off)', not await pg.evaluate('__radio.fm.on'))
        check(
            'Disconnect: the port let go, the button back to Connect radio',
            'Connect radio' in await pg.inner_text('#connect') and not await pg.evaluate('__serial.open'),
        )
        # the radio on the cable, KScope not running (the radio just switched on: its firmware takes what comes); KScope started later; then left and back
        await pg.evaluate("window.__deaf = true")
        await pg.click('#connect')
        await pg.wait_for_timeout(3000)
        check(
            'connected, KScope not running: "Start KScope on the radio", Start greyed (not Ready)',
            await pg.is_visible('#picEmpty') and 'Start KScope' in await pg.inner_text('#peTitle') and await pg.is_disabled('#go'),
            await pg.inner_text('#connText'),
        )
        await pg.evaluate("window.__deaf = false")
        await pg.wait_for_timeout(5000)
        check(
            '... KScope started: found by itself, the channels read then (without them no channel scan could start until a reload)',
            'Radio App 1.0.2' in await pg.inner_text('#connText') and await pg.evaluate('kscope.channels.length') == 120 and not await pg.is_disabled('#go'),
            f"{await pg.inner_text('#connText')}, {await pg.evaluate('kscope.channels.length')} channels",
        )
        await pg.click('#act button[data-v="2"]')
        await pg.click('#mode button[data-mode=channels]')
        await pg.click('#go')
        await pg.wait_for_timeout(2500)
        check(
            '... Start channel scan: it sweeps the channels',
            await pg.evaluate("kscope.state.mode") in ('list', 'listen') and await pg.evaluate('kscope.scan.kind') == 'list',
            await pg.evaluate('[kscope.state.mode, kscope.scan && kscope.scan.count]'),
        )  # the ticks kept from before
        await pg.evaluate("window.__deaf = true")
        await pg.wait_for_timeout(9000)
        check(
            'KScope left on the radio (still on the cable): the page says so, Start greyed',
            await pg.is_visible('#picEmpty') and 'Start KScope' in await pg.inner_text('#peTitle') and await pg.is_disabled('#go'),
            await pg.inner_text('#connText'),
        )
        await pg.evaluate("window.__deaf = false")
        await pg.wait_for_timeout(5000)
        check(
            '... KScope back: the channel scan carries on',
            await pg.evaluate("kscope.state.mode") in ('list', 'listen')
            and await pg.evaluate("kscope.scan.kind") == 'list'
            and not await pg.is_visible('#picEmpty'),
            f"{await pg.evaluate('kscope.state.mode')}",
        )
        # the sound to the computer, with the real app (0.19): the page asks, the app samples (the model above) and sends its frames between
        # its own; the page counts and plays them
        await pg.click('#mode button[data-mode="range"]')
        await start_range(pg, '433.400', '433.600')
        await warmed(pg)
        await pg.evaluate('listenAt(43350000)')  # as a click on the spectrum there
        try:
            await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43350000", timeout=30000)
        except Exception:
            pass
        await pg.click('#snd button[data-v="pc"]')
        try:
            await pg.wait_for_function('kscope.aud && kscope.aud.clock.taken > 30000', timeout=30000)
        except Exception:
            pass
        lcd0 = await pg.evaluate('Array.from(__radio.lcd).join()')
        s0 = await pg.evaluate('kscope.state.mode')
        await pg.wait_for_timeout(1200)  # time itself: the screen must stand, the states must go on coming
        au = await pg.evaluate("""
            (() => {
              const a = kscope.aud || { clock: {} };
              return {
                rate: a.rate,
                taken: a.clock.taken,
                lost: a.clock.lost,
                over: a.clock.overruns,
                ring: a.clock.ringMax,
                line: document.getElementById('audChip').textContent + ' | ' + document.getElementById('aStats').textContent,
                timer: __radio.mem.r32(0x40000400) & 1,
                ringLen: __dma.n,
                playing: !!(kscope.player && kscope.player.on)
              };
            })()
            """)
        check(
            'Sound: Computer with the real app: it samples into its ring of 446 and its frames come between KScope\'s own; the page counts 19.2 kHz,'
            ' nothing lost, and plays',
            s0 == 'listen'
            and au['rate'] == 19200
            and au['taken'] > 30000
            and au['lost'] == 0
            and not au['over']
            and au['timer'] == 1
            and au['ringLen'] == 446
            and au['playing']
            and 'kB/s' in au['line']
            and '19.2 kHz · STD' in au['line']
            and await pg.evaluate("kscope.state.mode") == 'listen',
            f"{s0}; {au}",
        )
        check(
            'while it streams the radio\'s screen stands; Sound back to Radio: the app stops sampling',
            await pg.evaluate('Array.from(__radio.lcd).join()') == lcd0,
        )
        await pg.click('#snd button[data-v="radio"]')
        await pg.wait_for_timeout(600)
        check(
            '... the timer is off, and the screen is drawn again',
            not await pg.evaluate('__radio.mem.r32(0x40000400) & 1') and await pg.evaluate('Array.from(__radio.lcd).join()') != lcd0,
        )
        # the radio's app left and started again (EXIT, then KScope from the menu) while Audio Out is Computer: the new app knows nothing.
        # The page starts the scan again and tells it where the sound goes first: its speaker stays closed, the sound comes to the computer
        await pg.click('#snd button[data-v="pc"]')
        try:
            await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.aud && kscope.aud.clock.taken > 10000", timeout=30000)
        except Exception:
            pass
        await pg.evaluate("__radio.key = RadioEmu.KEYS.EXIT")
        try:
            await pg.wait_for_function("__radio.mode !== 'app'", timeout=10000)
        except Exception:
            pass
        left = await pg.evaluate("__radio.mode")
        await pg.evaluate("""
            (() => {
              __radio.key = 19;
              window.__serial.sent = [];
              window.__spk = 0;
              window.__again = performance.now();
              clearInterval(window.__spkT);
              window.__spkT = setInterval(() => { if (__radio.mode === 'app' && __radio.audioPath) window.__spk++; }, 10);
              __radio.launch(0);
            })()
            """)
        try:
            await pg.wait_for_function("window.__serial.sent.includes(2) && kscope.state.mode === 'range'", timeout=40000)
            await warmed(pg)
            await pg.evaluate('listenAt(43350000)')  # a click on the station again: the scan came back by itself, a click's listening does not
            AGAIN = "kscope.state.mode === 'listen' && kscope.aud.t0 > window.__again && kscope.aud.clock.taken > 10000"
            await pg.wait_for_function(AGAIN, timeout=40000)
        except Exception:
            pass
        back = await pg.evaluate("""
            (() => {
              clearInterval(window.__spkT);
              const s = window.__serial.sent;
              const a = kscope.aud.clock;
              const fresh = kscope.aud.t0 > window.__again && performance.now() - kscope.aud.tLast < 500;
              const at = (c) => s.indexOf(c);
              return { mode: kscope.state.mode, sq: at(13), audio: at(23), range: at(2), spk: window.__spk, taken: a.taken, fresh, sent: s.slice(0, 14) };
            })()
            """)
        check(
            'the radio\'s app left and started again with Audio Out on Computer: the page tells it squelch off and the stream on before the scan, the'
            ' radio\'s speaker is never open, and the sound comes to the computer again',
            left != 'app'
            and 0 <= back['sq'] < back['range']
            and 0 <= back['audio'] < back['range']
            and back['spk'] == 0
            and back['mode'] == 'listen'
            and back['fresh']
            and back['taken'] > 10000,
            f'left as {left}; {back}',
        )
        await pg.click('#snd button[data-v="radio"]')
        await settled(pg)
        check(
            'the radio\'s 256-byte receive ring never lapped',
            not await pg.evaluate('__serial.lapped || 0'),
            f"{await pg.evaluate('__serial.lapped || 0')} laps",
        )
        check('no page errors', not errs, '; '.join(errs[:2]))
        await b.close()


asyncio.run(main())
print(f'{len(fails)} FAILED' if fails else 'PASS')
sys.exit(1 if fails else 0)
