"""The page with its demo radio: phone."""

from common import block, check, linked, settled, URL, warmed


@block('phone')
async def phone_top_bar(b):
    # a phone's top bar: one row - logo, (status), Connect / Demo, ⚙ on the right; the settings hang from the bar
    for w in (360, 390):
        m = await (await b.new_context(viewport=dict(width=w, height=760))).new_page()
        await m.goto(URL)
        await settled(m)
        r0 = await m.evaluate(
            "(() => { const g = document.getElementById('menuBtn').getBoundingClientRect(), c = document.getElementById('connect').getBoundingClientRect(), d ="
            " document.getElementById('demoBtn').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect(); return"
            " [Math.round(g.top), Math.round(c.top), Math.round(d.top), Math.round(innerWidth - g.right), Math.round(t.height),"
            " document.getElementById('demoBtn').textContent]; })()"
        )
        await m.click('#demoBtn')
        await linked(m)
        await m.click('#go')
        await warmed(m)
        await m.click('#menuBtn')
        await settled(m)
        r1 = await m.evaluate(
            "(() => { const g = document.getElementById('menuBtn').getBoundingClientRect(), d = document.getElementById('demoBtn').getBoundingClientRect(), n ="
            " document.getElementById('menu').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect(); return [Math.round(g.top),"
            " Math.round(d.top), Math.round(n.top - t.bottom), Math.round(innerWidth - n.right), Math.round(n.left)]; })()"
        )
        check(
            f'{w} px: Connect, Demo and ⚙ on one row, ⚙ on the right; in the demo Stop demo and ⚙ stay there;'
            ' the settings right under the bar, flush right, inside the screen',
            r0[0] == r0[1] == r0[2] and r0[3] <= 14 and r0[4] <= 60 and r0[5] == 'Demo' and r1[0] == r1[1] and r1[2] == 0 and r1[3] == 0 and r1[4] >= 0,
            f'{r0} {r1}',
        )
        await m.close()


@block('phone')
async def phone_no_zoom_list_and_green_line(b):
    # no page zoom on a phone; the channel list's spaces even; one green line where it listens (no green neighbours); the listened bar moves with its
    # level; Smooth animation
    tc = await b.new_context(viewport=dict(width=360, height=780), is_mobile=True, has_touch=True)
    m = await tc.new_page()
    await m.goto(URL)
    await settled(m)
    zm = await m.evaluate("[document.querySelector('meta[name=viewport]').content, getComputedStyle(document.documentElement).touchAction]")
    check(
        'a phone: the page does not zoom (viewport no user scaling, touch-action pan only)',
        'user-scalable=no' in zm[0] and 'maximum-scale=1' in zm[0] and zm[1] == 'pan-x pan-y',
        f'{zm}',
    )
    await tc.close()
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    sm0 = await m.evaluate("document.getElementById('smoothAnim').checked")
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    sp = await m.evaluate(
        "(() => { const c = document.querySelector('.chl'), a = c.getBoundingClientRect(); c.scrollTop = 1e6; const l ="
        " [...c.querySelectorAll('label')].pop().getBoundingClientRect(), f = c.firstElementChild.getBoundingClientRect(); const r = [Math.round(a.top -"
        " c.previousElementSibling.getBoundingClientRect().bottom), Math.round(c.nextElementSibling.getBoundingClientRect().top - a.bottom),"
        " Math.round(a.bottom - 1 - l.bottom)]; c.scrollTop = 0; r.push(Math.round(c.firstElementChild.getBoundingClientRect().top - a.top - 1)); return r;"
        " })()"
    )
    check(
        'the channel list: the same space above its top line as below its bottom line; inside, the last channel on the bottom line as the first under the top'
        ' line',
        sp[0] == sp[1] and sp[0] >= 8 and sp[2] == sp[3] == 0,
        f'{sp}',
    )
    await m.click('#act button[data-v="0"]')
    await m.fill('#thr', '-100')
    await m.dispatch_event('#thr', 'change')
    await m.click('#go')
    await m.wait_for_function("kscope.state.mode === 'listen' && kscope.state.level !== null", timeout=30000)
    await m.wait_for_timeout(2500)
    fol = await m.evaluate(
        "(() => { const k = kscope.scan.freqs.indexOf(kscope.state.freq); return [k >= 0 && kscope.cur[k] === kscope.state.level, (() => { const tg ="
        " kscope.test.target(); return kscope.view.length === tg.length && tg.every((v, i) => v === null || v === undefined || Math.abs(v - kscope.view[i]) <"
        " 6); })()]; })()"
    )
    gr = await m.evaluate("""
        (() => {
          const c = document.getElementById('wf'),
            d = c.getContext('2d').getImageData(0, 6, c.width, 1).data,
            xs = [];
          for (let x = 0; x < c.width; x++) {
            const r = d[x * 4],
              g = d[x * 4 + 1],
              b = d[x * 4 + 2];
            if (g > 170 && r < 130 && b < 150) xs.push(x);
          }
          return xs.length ? [xs.length, xs[xs.length - 1] - xs[0]] : [0, 0];
        })()
        """)
    check('a channel scan listening: nothing green on the waterfall (no line, no green neighbours)', gr[0] == 0, f'{gr}')
    check('the listened channel\'s bar follows its level (as the green ring); the drawn bars glide to the readings', fol == [True, True], f'{fol}')
    txt = await m.evaluate(
        "(() => { const out = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) {"
        " out.push(String(s)); return f.call(this, s, ...a); }; window.__txt = out; return 1; })()"
    )
    await m.wait_for_timeout(2500)
    bad = await m.evaluate("window.__txt.filter((s) => /^-?\\d+\\.\\d+( dBm)?$/.test(s) || /\\d\\.\\d+ dBm/.test(s)).slice(0, 5)")
    check(
        'Smooth animation: the numbers on the bars and in the green bubble whole dBm (the bubble kept growing with decimals)',
        bad == [] and len(await m.evaluate('window.__txt')) > 50,
        f'{bad}',
    )
    await m.click('#menuBtn')
    await settled(m)
    await m.click('#smoothAnim')
    await settled(m)
    sv = await m.evaluate("[document.getElementById('smoothAnim').checked, JSON.parse(localStorage.getItem('kscope-settings-v1') || '{}').smoothOn]")
    await m.reload()
    await settled(m)
    sv.append(await m.evaluate("document.getElementById('smoothAnim').checked"))
    await m.evaluate(
        "(() => { const v = JSON.parse(localStorage.getItem('kscope-settings-v1')); delete v.smoothOn; v.smoothAnim = false;"
        " localStorage.setItem('kscope-settings-v1', JSON.stringify(v)); })()"
    )
    await m.reload()
    await settled(m)
    check('Smooth animation: an Off kept under the old key is not carried over', await m.evaluate("document.getElementById('smoothAnim').checked"))
    check('⚙ Smooth animation: on by default, off is saved and kept after a reload', sm0 is True and sv == [False, False, False], f'{sm0} {sv}')
    await m.close()


@block('phone')
async def phone_activity_and_narrow_now_card(b):
    # a phone: Activity closed is its title only, open it is tall; under 380 px the range and RUNNING side by side (a wide font too)
    for w, font in ((320, 'DejaVu Sans'), (340, None), (360, None)):
        tc = await b.new_context(viewport=dict(width=w, height=760), is_mobile=True, has_touch=True)
        m = await tc.new_page()
        await m.goto(URL)
        if font:
            await m.add_style_tag(content='* { font-family: "%s" !important; }' % font)
        await settled(m)
        at = await m.evaluate("Math.round(document.querySelector('.acttab').getBoundingClientRect().height)")
        await m.evaluate("document.querySelector('.actcard > h3').click()")
        await settled(m)
        ah = await m.evaluate("Math.round(document.querySelector('.actcard').getBoundingClientRect().height)")
        arr = await m.evaluate(
            "Math.round(parseFloat(getComputedStyle(document.querySelector('.actcard > h3'), '::after').marginLeft))"
        )  # the gap left of the arrow: big = the arrow on the right
        await m.evaluate("document.querySelector('.actcard > h3').click()")
        await m.tap('#demoBtn')
        await linked(m)
        await m.fill('#from', '438.8')
        await m.dispatch_event('#from', 'change')
        await m.fill('#to', '458.8')
        await m.dispatch_event('#to', 'change')
        await m.evaluate("document.getElementById('go').click()")
        await settled(m)
        gp = await m.evaluate(
            "(() => { const f = document.getElementById('lf'), l = document.querySelector('.nc-head .lt'); return [f.innerText, l.innerText,"
            " Math.round(l.getBoundingClientRect().left - f.getBoundingClientRect().right)]; })()"
        )
        check(f'{w} px phone: Activity closed, its arrow on the right (not by the title)', arr > 150, f'{arr}')
        check(
            f'{w} px phone{" (" + font + ")" if font else ""}: Activity closed only its title, open {at} px tall; the range beside RUNNING, not under it',
            ah <= 56 and at >= 300 and gp[1] in ('RUNNING', 'WARM-UP') and '-' in gp[0] and gp[2] >= 4,
            f'{ah} {at} {gp}',
        )
        await tc.close()


@block('phone')
async def touch_a_tap_listens(b):
    # a touch phone: a tap listens (spectrum and waterfall), no zoom (no undo / redo), no long-press centring; noise whole on top; Activity's filter whole
    tc = await b.new_context(viewport=dict(width=360, height=780), is_mobile=True, has_touch=True)
    m = await tc.new_page()
    await m.goto(URL)
    await settled(m)
    await m.tap('#demoBtn')
    await linked(m)
    await m.tap('#go')
    await m.wait_for_timeout(3500)
    ch = await m.evaluate(
        "(() => { const n = document.querySelector('.wfr').getBoundingClientRect(), c = document.querySelector('.wfc').getBoundingClientRect(); return"
        " [document.getElementById('sweepInfo').textContent.includes('points') && n.width > 40 && n.right <= innerWidth && n.left >= c.right + 8,"
        " document.documentElement.classList.contains('touch'), getComputedStyle(document.getElementById('back')).display]; })()"
    )
    bx = await m.locator('#wf').bounding_box()
    await m.touchscreen.tap(bx['x'] + bx['width'] * 0.2, bx['y'] + 40)
    await settled(m)
    t1 = await m.evaluate("kscope.state.mode")
    await m.tap('#resume')
    await settled(m)
    r0 = await m.evaluate("[kscope.scan.first, kscope.hist.length]")
    sb = await m.locator('#spec').bounding_box()
    await m.touchscreen.tap(sb['x'] + sb['width'] * 0.7, sb['y'] + 60)
    await m.wait_for_timeout(1500)
    t2 = [await m.evaluate("kscope.state.mode"), r0 == await m.evaluate("[kscope.scan.first, kscope.hist.length]")]
    af = await m.evaluate(
        "(() => { const s = document.getElementById('actF').getBoundingClientRect(), c = document.querySelector('.acttab').getBoundingClientRect(); return"
        " [Math.round(s.width - c.width), [...document.querySelectorAll('#actF button')].every((x) => x.scrollWidth <= x.clientWidth)]; })()"
    )
    check(
        'a touch phone: noise whole on top; a tap on the waterfall or the spectrum listens, nothing zooms (no undo / redo); Activity\'s filter a whole row',
        ch == [True, True, 'none'] and t1 == 'listen' and t2 == ['listen', True] and abs(af[0]) <= 2 and af[1],
        f'{ch} {t1} {t2} {af}',
    )
    await tc.close()


@block('phone', 'battery')
async def one_row_with_no_radio_at_every_phone(b):
    # with no radio the bar is one row on every phone from 360 px, with room to spare: another computer's browser draws the words wider
    out = []
    for w in (360, 375, 384, 385, 388, 390, 393, 412, 430, 431, 480):
        m = await (await b.new_context(viewport=dict(width=w, height=800))).new_page()
        await m.goto(URL)
        await settled(m)
        r = await m.evaluate("""(() => {
              const t = document.querySelector('.top'), cs = getComputedStyle(t), k = [...t.children].filter((e) => e.offsetWidth);
              const need = k.reduce((s, e) => s + e.getBoundingClientRect().width + (e.classList.contains('menuwrap') ? 0 : parseFloat(getComputedStyle(e).marginRight)), 0) + parseFloat(cs.columnGap) * (k.length - 1);
              return [t.offsetHeight, Math.round((t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - need) * 10) / 10];
            })()""")
        out.append((w, *r))
        await m.close()
    check('a phone with no radio: the top bar on one row from 360 px on, with room to spare', all(h == 50 and room >= 5 for _, h, room in out), f'{out}')
