"""The page with its demo radio: noradio."""

from common import block, check, linked, settled, URL, warmed


@block('noradio')
async def line_at_rest_and_pale_cards(b):
    # the line at rest, the cards without a radio, and what the look for differences found
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    e63 = []
    m.on('pageerror', lambda e: e63.append(str(e)))
    await m.goto(URL)
    await settled(m)
    g0 = await m.evaluate("""
        (() => {
          const c = document.getElementById('scanCard'),
            r = document.getElementById('mode').getBoundingClientRect(),
            hit = document.elementFromPoint(r.left + 20, r.top + 10);
          return [
            document.body.classList.contains('noradio'),
            ['scanCard', 'rxCard', 'stopCard', 'lsActs'].every((i) => document.getElementById(i).inert),
            document.querySelector('.actcard').inert,
            getComputedStyle(c).opacity,
            !c.contains(hit),
            getComputedStyle(document.getElementById('lsActs')).opacity,
            getComputedStyle(document.getElementById('lsAnim')).backgroundColor,
            document.getElementById('listenCard').classList.contains('is-off')
          ];
        })()
        """)
    await m.click('#menuBtn')
    await m.click('#chOrder button[data-v="num"]')
    mn = await m.evaluate("document.querySelector('#chOrder button.on').dataset.v")
    await m.click('#chOrder button[data-v="freq"]')
    await m.keyboard.press('Escape')
    await m.click('#demoBtn')
    await linked(m)
    g1 = await m.evaluate(
        "[document.body.classList.contains('noradio'), document.getElementById('scanCard').inert,"
        " getComputedStyle(document.getElementById('scanCard')).opacity, getComputedStyle(document.getElementById('lsAnim')).backgroundColor,"
        " document.getElementById('listenCard').classList.contains('is-ready'), document.getElementById('connText').innerText]"
    )
    check(
        'no radio: Scan, Receiver, Threshold, Activity and Squelch are pale and take no click or key (the menu still works); the line is pale coral',
        g0 == [True, True, True, '0.42', True, '0.42', 'rgba(255, 122, 102, 0.42)', True] and mn == 'num',
        f'{g0} {mn}',
    )
    check(
        'with a radio (the demo) they are back; idle: the line pale green; the demo\'s chip says "demo radio · connected" as a radio\'s does',
        g1 == [False, False, '1', 'rgba(74, 222, 107, 0.3)', True, 'demo radio · connected'],
        f'{g1}',
    )
    await m.click('#bands button[data-r="430,440"]')
    await m.click('#act button[data-v="2"]')
    await m.evaluate(
        "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__f3 = []; CanvasRenderingContext2D.prototype.fillText = function (s, x, y) {"
        " window.__f3.push([String(s), x, y]); return f.apply(this, arguments); }; })()"
    )
    await m.click('#go')
    await warmed(m)
    wr = await m.evaluate(
        "(() => { const w = window.__f3.filter((x) => x[0].startsWith('warming up')); return w.length ? [w[0][2], 22 * devicePixelRatio,"
        " document.getElementById('listenCard').classList.contains('is-run')] : null; })()"
    )
    check(
        'the warm-up\'s words in a range are top right too (they stood low, over the waterfall)', wr is not None and abs(wr[0] - wr[1]) < 1 and wr[2], f'{wr}'
    )
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await m.click('#go')
    await m.wait_for_timeout(700)
    ps = await m.evaluate(
        "(() => { const i = document.querySelector('#lsAnim i'), s = getComputedStyle(i); return [kscope.state.paused,"
        " document.getElementById('listenCard').classList.contains('is-paused'), s.opacity, s.animationName,"
        " getComputedStyle(document.getElementById('lsAnim')).backgroundColor]; })()"
    )
    check('paused: the line\'s mark stands still and pale (the line was empty)', ps[:4] == [True, True, '0.5', 'none'], f'{ps}')
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await m.click('#go')
    await warmed(m)
    n = await m.evaluate("kscope.scan.count")
    bx = await m.locator('#spec').bounding_box()
    pos = await m.evaluate("kscope.scan.pos")  # the place in the sweep -> the slot in the picture
    cx = lambda k: bx['x'] + 44 + (pos[k] + 0.5) * (bx['width'] - 44 - 10) / n
    kp = await m.evaluate("kscope.scan.names.indexOf('PMR 1')")
    await m.mouse.move(cx(kp), bx['y'] + 300)
    await settled(m)
    tp = await m.evaluate(
        "[document.getElementById('tip').innerText, [...document.querySelectorAll('.chl label')].find((l) => l.querySelector('.n').textContent === 'PMR"
        " 1').querySelector('.f').textContent, [...document.querySelectorAll('.chl label')].find((l) => l.querySelector('.n').textContent ==="
        " 'SIMPLEX').querySelector('.f').textContent]"
    )
    p0 = await m.evaluate("[kscope.state.paused, kscope.state.mode]")
    await m.mouse.click(cx(kp), bx['y'] + 300)
    await settled(m)
    p1 = await m.evaluate("[kscope.state.mode, kscope.state.freq, document.getElementById('lf').innerText]")
    check(
        'a frequency is written with the decimals it needs: 446.00625 in the list and under the pointer (it was 446.006), 145.500 as before',
        tp[0].startswith('446.00625 MHz') and 'double click' not in tp[0] and tp[1] == '446.00625' and tp[2] == '145.500' and p1[2].startswith('446.00625'),
        f'{tp} {p1}',
    )
    check(
        'paused: one click on a bar listens, as one click on the waterfall did (it took a double click)',
        p0 == [True, 'list'] and p1[:2] == ['listen', 44600625],
        f'{p0} {p1}',
    )
    tx = await m.evaluate(
        "[document.getElementById('helpBox').innerText.includes('a star'), document.getElementById('helpBox').innerText.includes('paused: double click'),"
        " document.querySelector('#trace').parentElement.querySelector('.qm').dataset.tip.includes('Channels are drawn as Live')]"
    )
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#go')
    await warmed(m)
    fmi = await m.evaluate(
        "[document.querySelectorAll('#fmList .fmrow').length, document.querySelectorAll('#fmList .fmrow button svg').length,"
        " /[▶×]/.test(document.getElementById('fmList').textContent)]"
    )
    check(
        'the FM stations\' two buttons are drawn icons (a font\'s ▶ and × looked different on each computer); the help and the Trace hint say what is new',
        fmi[0] >= 1 and fmi[1] == 2 * fmi[0] and fmi[2] is False and tx == [True, False, True] and e63 == [],
        f'{fmi} {tx} {e63[:2]}',
    )
    await m.close()


@block('noradio')
async def picture_card_pale(b):
    # the picture's card without a radio
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    e64 = []
    m.on('pageerror', lambda e: e64.append(str(e)))
    await m.goto(URL)
    await settled(m)
    po = (
        "(() => { const c = document.querySelector('.piccard'), s = (q) => getComputedStyle(document.querySelector(q)); const b ="
        " document.querySelector('.pe-box').getBoundingClientRect(), hit = document.elementFromPoint(b.left + b.width / 2, b.top + 20); return"
        " [c.classList.contains('picoff'), s('.pichead').opacity, s('.wfnote').opacity, document.querySelector('.pichead').inert, s('#spec').opacity,"
        " s('#wf').opacity, s('.pe-box').opacity, !!hit.closest('.pe-box'), getComputedStyle(document.getElementById('peDemo')).pointerEvents]; })()"
    )
    p0 = await m.evaluate(po)
    await m.click('#peDemo')
    await settled(m)
    p1 = await m.evaluate(
        "[document.querySelector('.piccard').classList.contains('picoff'), getComputedStyle(document.querySelector('.pichead')).opacity,"
        " document.querySelector('.pichead').inert, getComputedStyle(document.getElementById('wf')).opacity, document.getElementById('peTitle').textContent]"
    )
    check(
        'no radio: the picture\'s card is pale too (the title row and the Contrast line take no click, the field lighter and even, no waterfall), the panel'
        ' "Connect your radio" clear over it and its buttons work',
        p0 == [True, '0.42', '0.42', True, '0.35', '0', '1', True, 'auto'] and p1 == [False, '1', False, '1', 'Ready'] and e64 == [],
        f'{p0} {p1} {e64[:2]}',
    )
    await m.close()


@block('noradio', 'phone')
async def the_radios_on_connect_your_radio(b):
    # "Connect your radio" names the radios and their firmware, and what is experimental; with a radio there it does not
    for w, h, rows in ((1280, 860, 1), (360, 740, 3)):
        m = await (await b.new_context(viewport=dict(width=w, height=h))).new_page()
        await m.goto(URL)
        r = await m.evaluate("""(() => {
              const R = (e) => e.getBoundingClientRect(), box = R(document.querySelector('.pe-box')), pic = R(document.getElementById('picEmpty')), t = [...document.querySelectorAll('#peRadios span')];
              return { text: t.map((e) => e.textContent), note: document.querySelector('#peRadios small').textContent, rows: new Set(t.map((e) => Math.round(R(e).top))).size,
                       inside: box.top >= pic.top && box.bottom <= pic.bottom && t.every((e) => R(e).left >= box.left && R(e).right <= box.right), side: document.documentElement.scrollWidth - innerWidth };
            })()""")
        check(
            f'{w} px: "Connect your radio" names the radios and their firmware, whole and inside the picture; F4HWN v8 and the UV-K10 Pro are experimental',
            r['text'] == ['UV-K1 F4HWN v7, v8', 'UV-K5 V3 F4HWN v7, v8', 'UV-K10 Pro F4HWN v8'] and 'experimental' in r['note'] and r['rows'] == rows and r['inside'] and r['side'] <= 0,
            f'{r}',
        )
        await m.evaluate("document.getElementById('demoBtn').click()")
        await linked(m)
        await settled(m)
        gone = await m.evaluate("document.getElementById('peRadios').offsetWidth")
        check(f'{w} px: ... and not when a radio is there', gone == 0, f'{gone}')
        await m.close()
