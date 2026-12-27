"""The page with its demo radio: the radio's battery in the top bar, and the small things of 1.0.2 (issues #5 - #8, #13)."""

import json

from common import block, check, linked, settled, URL

PLACES = (
    "[...document.querySelector('.top').querySelectorAll('.logo,.pill,.btn,.chip,.aout,.icon-btn,.seg')]"
    ".filter((e) => e.offsetWidth && !e.closest('.menu')).map((e) => { const r = e.getBoundingClientRect(); return [e.id || e.className, r.x, r.y, r.width].join(' '); })"
)


@block('battery')
async def battery_in_the_bar(b):
    # nothing without a radio; the demo's 7.95 V is 73 %; per cent and volts at every width; nothing in the bar moves with the numbers
    moved, out, n = [], [], 0
    for w in (1900, 1440, 1301, 1300, 1100, 1060, 901, 900, 820, 700, 620, 600, 521, 430, 390, 360, 320):
        m = await (await b.new_context(viewport=dict(width=w, height=800))).new_page()
        await m.goto(URL)
        none = await m.evaluate("document.getElementById('batChip').offsetWidth")
        await m.evaluate("document.getElementById('demoBtn').click()")
        await m.wait_for_function("/73 % · 7\\.95 V/.test(document.getElementById('batChip').textContent)", timeout=10000)
        await m.evaluate("clearInterval(kscope.demo.batTimer); audioStats = () => {}")
        for snd in ('radio', 'pc'):
            await m.evaluate("(s) => { document.querySelector(`#aout .seg button[data-v=${s}]`).click(); if (s === 'pc') document.getElementById('audTxt').textContent = '67.7 kB/s · 1 234 lost'; }", snd)
            ref = None
            for v, pc in ((8.40, 100), (7.95, 73), (7.20, 5), (6.90, 3), (6.40, 0)):
                r = await m.evaluate(
                    "([v, pc]) => { onBattery(null); onBattery({ volts: v, percent: pc }); const t = document.querySelector('.top'), c = document.getElementById('batChip').getBoundingClientRect();"
                    " return [%s, t.scrollWidth <= t.clientWidth && c.left >= 0 && c.right <= innerWidth && c.bottom <= t.getBoundingClientRect().bottom, document.getElementById('batChip').innerText]; }" % PLACES,
                    [v, pc],
                )
                n += 1
                ref = ref or r
                if json.dumps(r[0]) != json.dumps(ref[0]):
                    moved.append((w, snd, v))
                if not r[1] or f'{pc} % · {v:.2f} V' not in r[2] or none:
                    out.append((w, snd, v, r[2], none))
        await m.close()
    check('the battery: per cent and volts at seventeen widths, Audio Out Radio and Computer, inside the bar; no chip without a radio', not out, f'{n} looked at {out[:3]}')
    check('... and nothing in the bar moves when the numbers change (100 % to 0 %)', not moved, f'{moved[:3]}')


@block('battery')
async def battery_colours_notice_and_the_radio_gone(b):
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    e = []
    m.on('pageerror', lambda x: e.append(str(x)))
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.wait_for_function("document.getElementById('batChip').textContent")
    await m.evaluate("clearInterval(kscope.demo.batTimer)")
    fr = await m.evaluate("[KScopeProtocol.decode(0x8a, [5, 0xf8, 2, 42]), KScopeProtocol.decode(0x8a, [3, 0x1b, 3]), KScopeProtocol.decode(0x8a, [3]).kind]")
    check(
        'the frame 0x8A: the type, the volts (u16, 10 mV) and the per cent; without it the volts; one cut short is no battery',
        fr == [{'kind': 'battery', 'type': 5, 'volts': 7.6, 'percent': 42}, {'kind': 'battery', 'type': 3, 'volts': 7.95, 'percent': None}, 'unknown'],
        f'{fr}',
    )
    say = await m.evaluate("""[[5, 0xf8, 2, 42], [3, 0xf8, 2, 27], [9, 0xf8, 2, 1], [9, 0xf8, 2]].map((p) => { onBattery(null); onBattery(KScopeProtocol.decode(0x8a, p));
        const c = document.getElementById('batChip'), r = [c.innerText, c.classList.contains('bad') || c.classList.contains('warn')]; document.querySelectorAll('.notice').forEach((n) => n.remove()); bat.told = false; return r; })""")
    check(
        'the per cent is the one the radio says, whatever the battery type (each radio has its own curve); a radio that says none: the volts alone, no colour',
        say == [['42 % · 7.60 V', False], ['27 % · 7.60 V', False], ['1 % · 7.60 V', True], ['7.60 V', False]],
        f'{say}',
    )
    seq = await m.evaluate(
        """(() => {
          const put = ([v, pc]) => { for (let i = 0; i < 5; i++) onBattery({ volts: v, percent: pc }); const c = document.getElementById('batChip'); return [c.classList.contains('warn'), c.classList.contains('bad'), document.querySelectorAll('.notice').length]; };
          const out = [[7.95, 73], [7.35, 11], [7.0, 4], [6.9, 3], [7.28, 7], [6.9, 3]].map(put);
          const text = document.querySelector('.notice').innerText;
          document.querySelector('.notice .x').click();
          out.push(put([6.8, 3]), put([7.6, 27]), put([7.0, 4]));
          return [out, text];
        })()"""
    )
    check(
        'amber from 20 %, red from 5 %; one notice, which stays till it is closed; no second one until the battery was over 10 % again',
        seq[0] == [[False, False, 0], [True, False, 0], [False, True, 1], [False, True, 1], [True, False, 1], [False, True, 1], [False, True, 0], [False, False, 0], [False, True, 1]]
        and '4 %, 7.00 V' in seq[1] and 'EXIT KScope-PC' in seq[1],
        f'{seq}',
    )
    still = await m.evaluate("(() => { onBattery(null); for (let i = 0; i < 5; i++) onBattery({ volts: 7.95, percent: 73 }); const a = document.getElementById('batChip').innerText; for (const v of [7.96, 7.94, 5.1, 7.95, 7.96]) onBattery({ volts: v, percent: Math.round(v * 9) }); return [a, document.getElementById('batChip').innerText]; })()")
    check('a reading out of line, or a hundredth to and fro, changes nothing (the middle of five, from 0.02 V on)', still[0] == still[1], f'{still}')
    await m.click('#demoBtn')
    await m.wait_for_timeout(200)
    gone = await m.evaluate("[document.getElementById('batChip').offsetWidth, document.getElementById('batChip').textContent]")
    check('the radio gone: no battery', gone == [0, ''] and not e, f'{gone} {e}')
    await m.wait_for_timeout(800)
    off = await m.evaluate("[document.getElementById('connText').textContent, S.info, document.getElementById('toast').classList.contains('hidden'), document.getElementById('verText').textContent === 'KScope Page ' + PAGE]")
    check('Stop demo: "not connected", and nothing the demo still says is taken for a radio (an old one, to update)', off == ['not connected', None, True, True], f'{off}')
    await m.click('#demoBtn')
    await m.wait_for_timeout(1700)
    again = await m.evaluate("[document.getElementById('connText').textContent, !!S.info, document.getElementById('batChip').textContent !== '']")
    check('... and the demo starts again as the first time', again[0].startswith('demo radio') and again[1:] == [True, True], f'{again}')


@block('battery')
async def versions_mode_tag_and_channel_number(b):
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    v = await m.evaluate("[document.getElementById('pageVer').innerText, PAGE]")
    check('the page\'s version is beside its name (#7)', v[0] == v[1], f'{v}')
    look = """(() => {
        const box = (e) => e.getBoundingClientRect(), mid = (r) => (r.top + r.bottom) / 2, logo = document.querySelector('.logo'), top = document.querySelector('.top');
        const v = box(document.getElementById('pageVer')), b = box(logo.querySelector('b')), icon = box(logo.querySelector('.lg')), ao = box(document.getElementById('aout')), bat = box(document.getElementById('batChip'));
        return { icon: icon.width, up: v.top - box(logo).top, over: b.right - v.left, inBar: v.top >= box(top).top, shown: v.width > 20, gap: box(document.getElementById('conn')).left - v.right,
          together: Math.abs(mid(ao) - mid(bat)) < 2, bar: top.offsetHeight, wide: document.documentElement.scrollWidth - innerWidth };
      })()"""
    await m.click('#demoBtn')
    await m.wait_for_function("document.getElementById('batChip').textContent")
    seen = {}
    for w in (1440, 901, 900, 768, 521, 412, 361):
        await m.set_viewport_size(dict(width=w, height=900))
        await m.wait_for_timeout(120)
        seen[w] = await m.evaluate(look)
    check(
        'the version is small and up at the name\'s end at every width, clear of the connection; the icon 26 px, from 901 px on',
        all(x['shown'] and x['inBar'] and x['up'] == -2 and 5 <= x['over'] <= 9 and x['gap'] >= 8 and x['wide'] <= 0 and x['icon'] == (26 if w > 900 else 0) for w, x in seen.items()),
        f'{seen}',
    )
    check(
        'to 900 px Audio Out and the battery are on one row, the second: the battery never on a row alone',
        all(x['together'] and (x['bar'] == 56 if w > 900 else 86 <= x['bar'] <= 92) for w, x in seen.items()),
        f"{[(w, x['together'], x['bar']) for w, x in seen.items()]}",
    )
    await m.set_viewport_size(dict(width=1440, height=900))
    await m.click('#demoBtn')
    up = await m.evaluate(
        """(() => {
          const out = [], told = () => { const t = document.getElementById('toast'), r = t.classList.contains('hidden') ? '' : t.textContent; t.classList.add('hidden'); return r; };
          const w0 = write; write = () => {}; kscope.port = {}; told();
          for (const x of ['1.0.0', '1.0.0', APP, '1.9.0']) { kscope.info = { version: x, lo: 1800000, hi: 130000000 }; appUp(); out.push([document.getElementById('connText').textContent, !!document.querySelector('#connText .upd'), told(), document.getElementById('go').disabled]); }
          kscope.port = null; kscope.info = null; write = w0; setConn(false, 'not connected');
          return [out, APP];
        })()"""
    )
    o, app = up
    check(
        'a radio app older than the page\'s: the bar says which one is there and which one to get, one note at the first connection, Start works; the same or a newer one: nothing (#5)',
        o[0][:2] == [f'Radio App 1.0.0 · {app} available', True] and app in o[0][2] and o[0][3] is False and o[1][:3] == [f'Radio App 1.0.0 · {app} available', True, '']
        and o[2][:3] == [f'Radio App {app} · connected', False, ''] and o[3][1:3] == [False, ''],
        f'{o}',
    )
    tag = await m.evaluate(
        """(() => {
          const t = (f, stay, ver, mode) => { kscope.info = { version: ver }; S.manual = false; setSeg('rxm', document.querySelector(`#rxm button[data-v="${mode}"]`)); return modeTag({ freq: f, stay }).replace(/<[^>]*>/g, ''); };
          const r = [t(11850000, false, '1.0.2', 0), t(14550000, false, '1.0.2', 0), t(11850000, false, '1.0.0', 0), t(11850000, true, '1.0.0', 0), t(14550000, false, '1.0.2', 2), t(11850000, false, '1.0.2', 1), t(14550000, false, '1.0.2', 3)];
          setSeg('rxm', document.querySelector('#rxm button[data-v="0"]')); kscope.info = null;
          return r;
        })()"""
    )
    check('the mode it listens in: Auto is AM in the airband and FM elsewhere (FM for the own stops of an app before 1.0.1), or the one chosen by hand (#6)',
          tag == ['AM · Auto', 'FM · Auto', 'FM · Auto', 'AM · Auto', 'AM', 'FM', 'USB'], f'{tag}')
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && kscope.sweeps > 1", timeout=30000)
    await settled(m)
    tip = await m.evaluate(
        """(() => {
          const k = kscope.scan.names.indexOf('AIR TWR'), c = kscope.channels.find((x) => x.name === 'AIR TWR'), ev = { clientX: 300, clientY: 300 };
          S.hov = { k, ev, on: 'spec' }; hoverTip();
          return [document.getElementById('tip').innerText, c.index + 1, document.querySelector(`.play[data-c="${c.index}"]`).closest('label').querySelector('.no').textContent];
        })()"""
    )
    check('the tip over a channel has its number, the one of the channel list and of the radio (from 1) (#8)', f'Ch {tip[1]} ' in tip[0].replace('·', ' ·') and int(tip[2]) == tip[1], f'{tip}')


@block('battery', 'layout')
async def not_connected_and_step_on_a_small_screen(b):
    out = []
    for w in (340, 360, 390, 430, 600):
        m = await (await b.new_context(viewport=dict(width=w, height=900))).new_page()
        await m.goto(URL)
        await settled(m)
        out.append(
            await m.evaluate(
                "(() => { const g = document.getElementById('step'), r = g.closest('.row'), l = r.querySelector('label').getBoundingClientRect(), i = document.getElementById('stepInfo').getBoundingClientRect();"
                " return [innerWidth, r.offsetWidth - g.offsetWidth, getComputedStyle(g.children[3]).fontSize, Math.abs(l.top - i.top) < 2 && i.left > l.left + 40 && i.bottom <= g.getBoundingClientRect().top + 1,"
                " [...g.children].every((x) => x.scrollWidth <= x.clientWidth)]; })()"
            )
        )
        await m.close()
    check('a small screen: Step as wide as the card, its words at 13 px and whole, the points at the right of its name (#11)', all(o[1] == 0 and o[2] == '13px' and o[3] and o[4] for o in out), f'{out}')
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    y = "(() => { const c = document.getElementById('conn').getBoundingClientRect(), t = document.getElementById('connText').getBoundingClientRect(); return (t.top + t.bottom) / 2 - (c.top + c.bottom) / 2; })()"
    a = await m.evaluate(y)
    await m.click('#demoBtn')
    await linked(m)
    c = await m.evaluate(y)
    check('"not connected", with no capitals, stands a pixel higher than the words with them (#10)', abs(a - c + 1) < 0.3, f'{a:.2f} {c:.2f}')


@block('battery', 'noradio')
async def a_radio_comes_with_an_older_app(b):
    # a made-up serial port: how the page opens it, and what it says each time a radio (or another app on it) comes, with no reload
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    e = []
    m.on('pageerror', lambda x: e.append(str(x)))
    await m.add_init_script("""
        (() => {
          const on = {}, port = { opened: [], async open(o) { port.opened.push(o); port.readable = new ReadableStream({ start(c) { port.c = c; } }); port.writable = new WritableStream({}); }, async close() {} };
          Object.defineProperty(navigator, 'serial', { value: { requestPort: async () => port, getPorts: async () => [], addEventListener: (t, f) => (on[t] = on[t] || []).push(f) } });
          window.__p = { port, come: () => on.connect.forEach((f) => f({ target: port })), gone: () => port.c.error(new DOMException('gone', 'NetworkError')),
            state: (v) => port.c.enqueue(KScopeProtocol.frame(0x84, [0, 0, 0, 0, 0, 0, 0, 0, v, 0, 0, 0, 0, 0, 0, 0, 0])), bat: () => port.c.enqueue(KScopeProtocol.frame(0x8a, [3, 0x1b, 3, 73])) };
        })()""")
    await m.goto(URL)
    look = """(() => { const t = document.getElementById('toast'), r = [document.getElementById('connText').textContent, t.classList.contains('hidden') ? '' : t.textContent.slice(0, 30), document.getElementById('batChip').textContent]; t.classList.add('hidden'); return r; })()"""

    async def see(js):
        await m.evaluate(js)
        await m.wait_for_timeout(250)
        return await m.evaluate(look)

    await m.click('#connect')
    await m.wait_for_timeout(200)
    app = await m.evaluate('APP')
    o = await m.evaluate('__p.port.opened[0]')
    check('the port is opened with room for a second of the sound (the browser\'s own is 255 bytes, 4 ms)', o.get('bufferSize', 255) >= 65536, f'{o}')
    r = [await see('__p.state(101)'), await see('__p.state(101)')]
    await m.evaluate('__p.gone()')
    await m.wait_for_timeout(200)
    await m.evaluate('__p.come()')
    await m.wait_for_timeout(200)
    await see('__p.state(101)')
    ln = await m.evaluate("(() => { const a = document.querySelector('#connText a.upd'); return a && [a.textContent, a.href, a.target, a.rel, a.title.length > 20]; })()")
    await m.hover('#connText a.upd')
    under = await m.evaluate("getComputedStyle(document.querySelector('#connText a.upd')).textDecorationLine")
    check(
        '"1.0.2 available" is a link to the latest release, in a new tab, underlined under the pointer',
        ln == [f'{app} available', 'https://github.com/dobrishinov/uvk1-kscope/releases/latest', '_blank', 'noopener', True] and under == 'underline',
        f'{ln} {under}',
    )
    await m.evaluate('__p.gone()')
    await m.wait_for_timeout(200)
    await m.evaluate('__p.come()')
    await m.wait_for_timeout(200)
    r += [await see('__p.state(101)'), await see(f"__p.state({app.replace('.', '')}); __p.bat()"), await see('__p.state(100)')]
    old = lambda v: f'Radio App {v} · {app} available'
    check(
        'an older radio app is told about each time the radio comes, with no reload, and once each time; another app started on the radio is seen at once (the battery of the one before goes)',
        r[0][:2] == [old('1.0.1'), 'The radio has KScope-PC 1.0.1;'] and r[1][:2] == [old('1.0.1'), ''] and r[2][:2] == r[0][:2]
        and r[3][:2] == [f'Radio App {app} · connected', ''] and '7.95 V' in r[3][2] and r[4] == [old('1.0.0'), 'The radio has KScope-PC 1.0.0;', ''] and not e,
        f'{r} {e}',
    )
