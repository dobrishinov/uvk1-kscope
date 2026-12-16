"""The page with its demo radio: basics."""

import os

from common import A, block, check, linked, settled, URL, warmed


@block('basics')
async def connect_range_channels_and_first_layout(b):
    # This block takes two pictures of the demo (the README's were these up to 1.0.0; now they are real ones): the page as a new visitor gets it (first_load), with one thing set back - Start on
    # connect - because the block starts each scan itself.
    pg = await (await b.new_context(first_load=True, viewport=dict(width=1440, height=1010), device_scale_factor=1.5)).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    await pg.goto(URL)
    await pg.evaluate("document.getElementById('autoStart').checked = false")
    await settled(pg)
    pe = await pg.evaluate(
        "(() => { const r = document.getElementById('pic').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height"
        " * 0.55); return !!e.closest('#picEmpty'); })()"
    )
    hs = await pg.evaluate("['conn', 'connect', 'demoBtn', 'menuBtn'].map((i) => Math.round(document.getElementById(i).getBoundingClientRect().height))")
    check('before a radio: the panel over the whole picture (nothing to grab under it); the top bar boxes one height', pe and len(set(hs)) == 1, f'{pe} {hs}')
    await pg.click('#demoBtn')
    await linked(pg)
    check('demo: connected, the channels read', 'demo radio' in await pg.inner_text('#connText') and await pg.evaluate('kscope.channels.length') == 12)
    await pg.click('#act button[data-v="1"]')
    await pg.fill('#thr', '-100')
    await pg.dispatch_event('#thr', 'change')
    await pg.click('#go')
    await pg.wait_for_timeout(14000)
    check(
        'range: sweeps drawn, the waterfall filling',
        'sweeps/s' in await pg.inner_text('#sweepInfo') and await pg.evaluate('kscope.wfRows') > 5,
        await pg.inner_text('#sweepInfo'),
    )
    await pg.mouse.move(700, 250)
    await settled(pg)
    await pg.screenshot(path=os.path.join(A.shots, 'page-range.png'), full_page=True)
    check('log: one row a signal (only logged)', 1 <= await pg.locator('#log tr').count() <= 6, f"{await pg.locator('#log tr').count()} rows")
    await pg.click('#act button[data-v="0"]')
    await settled(pg)
    await pg.fill('#thr', '-100')
    await pg.dispatch_event('#thr', 'change')
    await pg.click('#mode button[data-mode=channels]')
    await settled(pg)
    await pg.click('#go')
    await warmed(pg)
    # with the defaults of 0.8.0 (each channel its own threshold, noisy channels ignored) the demo's steady stations are part of their
    # channels' noise: the scan stops on the next station that comes up after the warm-up (some tens of seconds in the demo)
    try:
        await pg.wait_for_function("kscope.state.mode === 'listen'", timeout=75000)
    except Exception:
        pass
    await settled(pg)
    check('channels: swept, stopped on a station and listening', await pg.evaluate('kscope.state.mode') == 'listen' and 'MHz' in await pg.inner_text('#lf'))
    await pg.screenshot(path=os.path.join(A.shots, 'page-channels.png'), full_page=True)
    await pg.click('#resume')
    await settled(pg)
    check('resume from the page', await pg.evaluate('kscope.state.mode') in ('list', 'listen'))
    # the layout
    doc = await pg.evaluate('[document.documentElement.scrollHeight, innerHeight]')
    check('the page fills the window (no page scroll on a computer)', doc[0] <= doc[1] + 1, f'{doc}')
    await pg.click('#helpBtn')
    await settled(pg)
    v1 = await pg.is_visible('#helpBox')
    await pg.keyboard.press('Escape')
    await settled(pg)
    check('? opens the mouse and keys, Esc closes it', v1 and not await pg.is_visible('#helpBox'))
    await pg.click('#mode button[data-mode=range]')
    await pg.click('#go')
    await warmed(pg)
    await pg.mouse.click(5, 300)
    await pg.keyboard.press(' ')
    await settled(pg)
    p1 = await pg.evaluate('kscope.state.paused')
    await pg.keyboard.press(' ')
    await settled(pg)
    check('Space: Pause, then Resume', p1 and not await pg.evaluate('kscope.state.paused'))
    bx = await pg.locator('#swSplit').bounding_box()
    h0 = (await pg.locator('#spec').bounding_box())['height']
    await pg.mouse.move(bx['x'] + 300, bx['y'] + 4)
    await pg.mouse.down()
    await pg.mouse.move(bx['x'] + 300, bx['y'] + 64, steps=4)
    await pg.mouse.up()
    await settled(pg)
    h1 = (await pg.locator('#spec').bounding_box())['height']
    bx = await pg.locator('#hsplit').bounding_box()
    a0 = (await pg.locator('.acttab').bounding_box())['height']
    await pg.mouse.move(bx['x'] + 300, bx['y'] + 3)
    await pg.mouse.down()
    await pg.mouse.move(bx['x'] + 300, bx['y'] - 57, steps=4)
    await pg.mouse.up()
    await settled(pg)
    a1 = (await pg.locator('.acttab').bounding_box())['height']
    r1 = await pg.evaluate('kscope.ratio')
    check('the splitters: the spectrum taller, Activity taller', h1 > h0 + 40 and a1 > a0 + 40, f'spectrum {h0} -> {h1}, activity {a0} -> {a1}')
    await pg.reload()
    await settled(pg)
    a2 = (await pg.locator('.acttab').bounding_box())['height']
    r2 = await pg.evaluate('kscope.ratio')
    check('... kept after a reload', abs(a2 - a1) < 2 and r1 and abs(r2 - r1) < 0.001, f'spectrum share {r1} -> {r2}, activity {a2}')
    await pg.evaluate("document.querySelector('#demoBtn').click()")
    await linked(pg)
    await pg.click('#go')
    await warmed(pg)
    sb = await pg.locator('#spec').bounding_box()
    await pg.mouse.move(sb['x'] + sb['width'] - 6, sb['y'] + 60)
    await settled(pg)
    tb, pb = await pg.locator('#tip').bounding_box(), await pg.locator('#pic').bounding_box()
    check(
        'the card under the pointer stays inside the picture at the right edge',
        tb['x'] >= pb['x'] and tb['x'] + tb['width'] <= pb['x'] + pb['width'] and tb['height'] < 60,
        f'{tb}',
    )
    await pg.click('#step button[data-v="1250"]')
    await settled(pg)
    info = await pg.inner_text('#stepInfo')
    await pg.click('#step button[data-v="833"]')
    await settled(pg)
    check(
        'Step: the 8.33 kHz airband step is offered for the sweep and for tuning',
        '1201 points' in await pg.inner_text('#stepInfo') and await pg.locator('#tuneStep button[data-v="833"]').count() == 1,
        await pg.inner_text('#stepInfo'),
    )
    await pg.click('#step button[data-v="1250"]')
    await settled(pg)
    await pg.fill('#from', '18')
    await pg.fill('#to', '630')
    await settled(pg)
    check(
        'Step: the points it gives in words; steps that need more than 9000 points greyed',
        '801 points' in info and await pg.is_disabled('#step button[data-v="250"]') and not await pg.is_disabled('#step button[data-v="100000"]'),
        info,
    )
    await pg.fill('#from', '430')
    await pg.fill('#to', '440')
    await pg.dispatch_event('#to', 'change')
    await pg.click('#mode button[data-mode=freq]')
    await pg.fill('#lsF', '145.500')
    await pg.press('#lsF', 'Enter')
    await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 14550000", timeout=20000)  # after the warm-up's sweeps
    await pg.click('#tuneStep button[data-v="1250"]')
    await pg.click('#tuneUp')
    await settled(pg)
    check(
        'Frequency: + tunes a step at once while it listens there',
        await pg.input_value('#lsF') == '145.5125' and await pg.evaluate('kscope.state.freq') == 14551250,
        f"{await pg.input_value('#lsF')} {await pg.evaluate('kscope.state.freq')}",
    )
    check('... the frequencies used are under it, the last first', (await pg.inner_text('#recent')).startswith('145.5125'), await pg.inner_text('#recent'))
    await pg.fill('#lsF', '433.500')
    await settled(pg)
    t1 = await pg.inner_text('#go')
    await pg.click('#go')
    await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43350000", timeout=20000)
    check(
        'Frequency: listening on one, another typed: the button is Listen and one click goes there',
        'Listen' in t1 and await pg.evaluate('kscope.state.freq') == 43350000 and 'Pause' in await pg.inner_text('#go'),
        f"{t1} -> {await pg.evaluate('kscope.state.freq')}",
    )
    await pg.click('#go')
    await settled(pg)
    t2 = await pg.inner_text('#go'), await pg.evaluate('kscope.state.mode')
    await pg.click('#go')
    await pg.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43350000", timeout=20000)
    check(
        'Frequency: Pause, then Resume there again',
        'Resume' in t2[0] and t2[1] == 'idle' and await pg.evaluate('kscope.state.freq') == 43350000 and 'Pause' in await pg.inner_text('#go'),
        f"{t2}",
    )
    await pg.click('#mode button[data-mode=range]')
    await pg.click('#rmode button[data-v=cs]')
    await pg.fill('#span', '5')
    await pg.dispatch_event('#span', 'change')
    await pg.fill('#ctr', '446.00625')
    await pg.dispatch_event('#ctr', 'change')
    check(
        'Range: the width tidied to 5.000, a 5-decimal center kept',
        await pg.input_value('#span') == '5.000' and await pg.input_value('#ctr') == '446.00625',
        f"{await pg.input_value('#span')} {await pg.input_value('#ctr')}",
    )
    await pg.click('#rmode button[data-v=ft]')
    await pg.click('#bands button[data-r="430,440"]')
    await pg.click('#mode button[data-mode=freq]')
    n0 = await pg.locator('#recent .rchip').count()
    await pg.click('#recent .rchip:first-child .rx')
    await settled(pg)
    check('Recent: × takes one out', await pg.locator('#recent .rchip').count() == n0 - 1, f'{n0} -> {await pg.locator("#recent .rchip").count()}')
    await pg.evaluate("document.querySelector('#fmList [data-p=\"0\"]').click()")
    await settled(pg)
    fm1 = await pg.evaluate('kscope.state.fm')
    await pg.click('#mode button[data-mode=freq]')
    await pg.click('#recent .rchip:first-child [data-f]')
    await pg.wait_for_timeout(1200)
    fr = await pg.evaluate('kscope.state.freq')
    check(
        'the FM receiver playing, then a frequency of yours: one click, listening there, the spectrum around it',
        await pg.evaluate('kscope.state.mode') == 'listen'
        and await pg.evaluate('kscope.manual')
        and await pg.evaluate(
            f"(kscope.scan && kscope.scan.kind === 'range' && Math.abs(kscope.scan.first + (kscope.scan.count - 1) * kscope.scan.step / 2 - {fr}) <="
            " kscope.scan.step * 2)"
        )
        and not await pg.evaluate('kscope.state.fm'),
        f"{await pg.evaluate('kscope.state.mode')} {await pg.inner_text('#sub')}",
    )
    await pg.evaluate("document.querySelector('#fmList [data-p=\"0\"]').click()")
    await settled(pg)
    fm1 = await pg.evaluate('kscope.state.fm')
    await pg.click('#mode button[data-mode=channels]')
    await pg.click('#go')
    await warmed(pg)
    check(
        'FM chip playing, then a channel scan: the FM chip off, the channels swept',
        fm1 == 1001 and not await pg.evaluate('kscope.state.fm') and await pg.evaluate('kscope.state.mode') in ('list', 'listen'),
        f"fm {fm1} -> {await pg.evaluate('kscope.state.fm')}, {await pg.evaluate('kscope.state.mode')}",
    )
    check('... and no FM / main receiver button in a channel scan', not await pg.is_visible('#srcRow'))
    check('no page errors', not errs, '; '.join(errs[:2]))
