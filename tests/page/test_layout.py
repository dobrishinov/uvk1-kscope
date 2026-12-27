"""The page with its demo radio: layout."""

from common import block, check, linked, settled, URL, warmed


@block('layout')
async def narrowest_controls_with_a_wide_font(b):
    # the controls at their narrowest with a wide font (wider than Segoe UI): nothing runs out of a card
    q = await (await b.new_context(viewport=dict(width=1280, height=900))).new_page()
    await q.goto(URL)
    await q.add_style_tag(content="body, button, input, select { font-family: 'DejaVu Sans', Verdana, sans-serif !important; }")
    await q.evaluate("document.documentElement.style.setProperty('--rw', '370px'); window.dispatchEvent(new Event('resize'))")
    await q.click('#demoBtn')
    await linked(q)
    st = await q.evaluate("""() => { const g = document.getElementById('step'); g.style.letterSpacing = '.09em'; fitStep();
        const r = [parseFloat(getComputedStyle(g).fontSize), [...g.children].every((x) => x.scrollWidth <= x.clientWidth)]; g.style.letterSpacing = ''; fitStep(); return r; }""")
    check("the Step grid's words too wide for a narrow rail: a size or two smaller, each whole in its button", st[0] < 13 and st[1], f'{st}')
    await q.click('#bands button[data-r="88,108"]')
    await q.click('#go')
    await warmed(q)
    out = """
        () => {
          const o = [];
          for (const c of document.querySelectorAll('.side .card')) {
            if (!c.offsetParent) continue;
            const cr = c.getBoundingClientRect();
            for (const e of c.querySelectorAll('*')) {
              if (!e.offsetParent || e.closest('.chl, .groups, .fmrows, .sklist')) continue;
              const r = e.getBoundingClientRect();
              if (r.width && (r.right > cr.right - 2 || r.left < cr.left + 2)) o.push((c.id || c.className) + ' > ' + (e.id || e.tagName));
            }
          }
          return o;
        }
        """
    o1 = await q.evaluate(out)
    await q.click('#mode button[data-mode=channels]')
    await settled(q)
    o2 = await q.evaluate(out)
    check('the controls at 370 px (the narrowest rail) with a wide font: nothing runs out of a card (FM chip playing; Channels)', not o1 and not o2, f'{o1[:3]} {o2[:3]}')
    hs = await q.evaluate("""
        () => {
          const h = (s) => [
            ...new Set([...document.querySelectorAll(s)].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().height)))
          ];
          return {
            seg: h('.seg, .groupbar'),
            field: h('.side .in:not(.rtile .in):not(.tunein .in)'),
            band: h('.bands button'),
            small: h('.btn.small, .icon2')
          };
        }
        """)
    await q.click('#mode button[data-mode=range]')
    await settled(q)
    hs['seg'] = sorted(
        set(
            hs['seg']
            + (
                await q.evaluate(
                    "[...document.querySelectorAll('.seg')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().height))"
                )
            )
        )
    )
    hs['band'] = sorted(set(await q.evaluate("[...document.querySelectorAll('.bands button')].map((e) => Math.round(e.getBoundingClientRect().height))")))
    check(
        'one height for the controls: every segment, field and band 32, small and icon buttons 28',
        hs['seg'] == [32] and set(hs['field']) <= {32} and hs['band'] == [32] and hs['small'] == [28],
        f'{hs}',
    )
    await q.evaluate(
        "() => { window.__t = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) {"
        " window.__t.push(String(t)); return f.call(this, t, ...a); }; }"
    )
    await settled(q)
    tx = await q.evaluate('window.__t.filter((t) => /FM receiver|receiver\\)/.test(t)).slice(0, 4)')
    check(
        "the FM receiver's bubble: its frequency · FM receiver, the level with no '(main receiver)'",
        any(t.endswith('MHz · FM receiver') for t in tx) and not any('receiver)' in t for t in tx),
        f'{tx}',
    )
    await q.click('#rmode button[data-v=cs]')
    await q.fill('#span', '10')
    await q.dispatch_event('#span', 'change')
    wv = await q.evaluate("(() => { const e = document.getElementById('span'); return [e.value, e.scrollWidth, e.clientWidth]; })()")
    check(
        '± Width at 370 px with a wide font: 10.000 shows whole (no arrow over it)',
        wv[0] == '10.000' and wv[1] <= wv[2] and await q.get_attribute('#span', 'list') is None,
        f'{wv}',
    )


@block('layout')
async def button_words_hints_and_the_scale(b):
    # every button's words on its middle in a font whose letters sit low (as Segoe UI); Trace's ? at the end; out of F4HWN the scale again; Main for
    # broadcast FM shows Squelch; a group's own count; the hatch on the dBm margin
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.add_style_tag(content='body, button, input, select { font-family: "TeX Gyre Heros", sans-serif !important; }')
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    await m.click('#menuBtn')
    await settled(m)
    cen = await m.evaluate("""
        (() => {
          const bad = [],
            raw = [];
          let n = 0;
          for (const b of document.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            if ([...b.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) raw.push(b.id || b.textContent.trim());
            const s = [...b.children].find((x) => x.tagName === 'SPAN' && x.textContent.trim());
            if (!s) continue;
            const q = s.getBoundingClientRect();
            n++;
            const d = Math.abs((q.top + q.bottom) / 2 - (r.top + r.bottom) / 2);
            if (d > 0.8) bad.push([b.id || b.textContent.trim().slice(0, 12), +d.toFixed(2)]);
          }
          const tr = document.querySelector('.mtrace'),
            sg = tr.querySelector('.seg').getBoundingClientRect(),
            qm = tr.querySelector('.qm').getBoundingClientRect();
          return [n, raw, bad, qm.left >= sg.right, Math.round(document.getElementById('menu').getBoundingClientRect().right - qm.right)];
        })()
        """)
    check(
        'every button with words has them in a span on its middle (a font whose letters sit low, as Segoe UI); none with bare text',
        cen[0] > 40 and cen[1] == [] and cen[2] == [],
        f'{cen[0]} buttons; bare {cen[1][:5]}; off {cen[2][:5]}',
    )
    check('⚙ Trace: its ? after the three choices, at the row\'s end as the other rows', cen[3] is True and cen[4] <= 24, f'{cen[3:]}')
    await m.keyboard.press('Escape')
    await m.click('#lists button[data-l="vhf"]')
    c1 = await m.inner_text('#selCount')
    await m.click('#selNone')
    c2 = await m.inner_text('#selCount')
    await m.click('#selAll')
    c3 = await m.evaluate("[document.getElementById('selCount').innerText, kscope.sel.size]")
    await m.click('#lists button[data-l="all"]')
    c4 = await m.inner_text('#selCount')
    check(
        'a group counts its own ("6 of 6 here · 12 selected in all"); None and Select all act on the group shown',
        c1 == '6 of 6 here · 12 selected in all'
        and c2 == '0 of 6 here · 6 selected in all'
        and c3 == ['6 of 6 here · 12 selected in all', 12]
        and c4 == '12 of 12 selected',
        f'{c1} | {c2} | {c3} | {c4}',
    )
    await m.close()
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=30000)
    await settled(m)
    v0 = await m.evaluate("[!document.getElementById('srcRow').classList.contains('hidden'), !document.getElementById('lsActs').classList.contains('hidden')]")
    await m.click('#srcSeg button[data-v="main"]')
    await settled(m)
    v1 = await m.evaluate("[!document.getElementById('srcRow').classList.contains('hidden'), !document.getElementById('lsActs').classList.contains('hidden')]")
    check(
        'broadcast FM: with the FM receiver only "Listen on"; Main chosen: Squelch is shown too (it decides the sound there)',
        v0 == [True, False] and v1 == [True, True],
        f'{v0} -> {v1}',
    )
    await m.click('#bands button[data-r="430,440"]')
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=30000)
    await settled(m)
    await m.click('#menuBtn')
    await m.click('#trace button[data-v="f4hwn"]')
    await settled(m)
    await m.evaluate("kscope.yManual = true; kscope.ylo = -112; kscope.yhi = -100;")
    await m.click('#trace button[data-v="live"]')
    await settled(m)
    sc = await m.evaluate("[kscope.yManual, kscope.ylo, kscope.yhi]")
    await m.evaluate("kscope.yManual = true; kscope.ylo = -120; kscope.yhi = -60;")
    await m.click('#trace button[data-v="avg"]')
    await settled(m)
    sc2 = await m.evaluate("[kscope.yManual, kscope.ylo, kscope.yhi]")
    check(
        'a scale dragged in F4HWN does not stay for Live (the picture was too tall, the bars gone); between Live and Average a dragged scale is kept',
        sc[0] is False and sc[2] - sc[1] >= 50 and sc2 == [True, -120, -60],
        f'{sc} {sc2}',
    )
    await m.keyboard.press('Escape')
    await m.click('#trace button[data-v="live"]') if await m.is_visible('#trace') else None
    ht = await m.evaluate("""
        (() => {
          kscope.test.drawSpec();
          const c = document.getElementById('spec'),
            g = c.getContext('2d'),
            d = g.getImageData(3, Math.round(c.height * 0.45), 8, 14).data;
          let n = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 0 && d[i] < 40) n++;
          return n;
        })()
        """)
    check('a faint hatch on the dBm margin (it can be dragged)', ht >= 4, f'{ht} faint pixels in a 8 x 14 patch')
    await m.click('#mode button[data-mode=channels]')
    ln = await m.evaluate(
        "(() => { kscope.listNames[1] = '<i>x'; document.querySelector('#lists button[data-l=all]').click(); const b = document.querySelector('#lists"
        " button[data-l=\\'1\\']'); return [b.textContent.includes('<i>x'), !!b.querySelector('i')]; })()"
    )
    check('a scan list\'s name from the radio is shown as text, not read as markup', ln == [True, False], f'{ln}')
    check(
        'the unused commands are gone from protocol.js (ALIVE is used again since 0.8.0: the answer to the radio\'s frames)',
        await m.evaluate("!KScopeProtocol.cmd.stay && !KScopeProtocol.cmd.listClear && typeof KScopeProtocol.cmd.alive === 'function'"),
    )
    await m.close()


@block('layout')
async def now_card_words_contrast_and_saved(b):
    # the now card's words with no scale, Contrast at the left, the Marked star, Saved at the end of the Scan card, the dBm line
    m = await (await b.new_context(viewport=dict(width=1440, height=1000), device_scale_factor=2)).new_page()
    e61 = []
    m.on('pageerror', lambda e: e61.append(str(e)))
    await m.goto(URL)
    geo = (
        "(() => { const bar = [...document.querySelectorAll('#lsAnim, #lmBox')].find((e) => e.getBoundingClientRect().height > 0).getBoundingClientRect(), t ="
        " document.getElementById('ll').getBoundingClientRect(), sep = document.querySelector('.nc-sep').getBoundingClientRect(); return [+(t.top -"
        " bar.bottom).toFixed(1), +(sep.top - t.bottom).toFixed(1), document.querySelector('.nc-main').getBoundingClientRect().height]; })()"
    )
    n0 = await m.evaluate(geo)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#bands button[data-r="430,440"]')
    await m.click('#act button[data-v="2"]')
    await m.click('#go')
    await warmed(m)
    n1 = await m.evaluate(geo)
    check(
        'the now card with no scale (idle, sweeping): its words on the middle between the bar and the line (they sat low); the card still 93 px',
        abs(n0[0] - n0[1]) <= 1 and abs(n1[0] - n1[1]) <= 1 and n0[2] == 93 and n1[2] == 93,
        f'{n0} {n1}',
    )
    wfl = await m.evaluate(
        "(() => { const n = document.querySelector('.wfnote'), c = document.querySelector('.wfc').getBoundingClientRect(), r = n.getBoundingClientRect();"
        " return [n.innerText.includes('Waterfall'), !!document.getElementById('wfTitle'), Math.round(c.left - r.left), document.querySelector('.wfc"
        " span').textContent]; })()"
    )
    check('under the waterfall the word "Waterfall" is gone; Contrast stands at the left in its place', wfl == [False, False, 0, 'Contrast'], f'{wfl}')
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    await m.click('.chl label:nth-of-type(1) .flag')
    await settled(m)
    stc = await m.evaluate("""
        [...document.querySelectorAll('#lists button')].slice(0, 4).map((b) => {
          const r = b.getBoundingClientRect(),
            s = b.querySelector('span').getBoundingClientRect(),
            g = b.querySelector('svg');
          return [
            b.dataset.l,
            Math.abs((s.top + s.bottom) / 2 - (r.top + r.bottom) / 2) < 0.6,
            g ? Math.abs((g.getBoundingClientRect().top + g.getBoundingClientRect().bottom) / 2 - (r.top + r.bottom) / 2) < 0.6 : true
          ];
        })
        """)
    check(
        'the Marked group\'s star is on its word\'s middle, and every group\'s word on its button\'s middle',
        [x[0] for x in stc] == ['all', 'vhf', 'uhf', 'marked'] and all(x[1] and x[2] for x in stc),
        f'{stc}',
    )
    sv = []
    for md in ('range', 'channels', 'freq'):
        await m.click(f'#mode button[data-mode={md}]')
        await settled(m)
        sv.append(await m.evaluate("""
            (() => {
              const c = document.getElementById('scanCard'),
                s = document.getElementById('setups'),
                vis = [...c.children].filter((e) => e.getBoundingClientRect().height > 0);
              const box = document
                .getElementById(kscope.mode === 'range' ? 'rangeBox' : kscope.mode === 'channels' ? 'chanBox' : 'freqBox')
                .getBoundingClientRect();
              return [vis[vis.length - 1] === s, s.getBoundingClientRect().top >= box.bottom];
            })()
            """))
    check(
        'Saved is at the end of the Scan card: under Sweep in Range, under Speed and the note in Channels, under the note in Frequency',
        sv == [[True, True]] * 3 and e61 == [],
        f'{sv} {e61[:2]}',
    )
    await m.click('#mode button[data-mode=range]')
    await m.click('#act button[data-v="0"]')
    await m.wait_for_function("kscope.state.mode === 'listen'", timeout=90000)
    await settled(m)
    ls = await m.evaluate(
        "(() => { const lb = document.querySelector('#nScale b').getBoundingClientRect(), t = document.getElementById('ll').getBoundingClientRect(); return"
        " +(t.top - lb.bottom).toFixed(1); })()"
    )
    check('listening: the line with the dBm stands a little lower under the scale (2 px more)', ls >= 4.5, f'{ls} px under the scale\'s words')
    await m.close()


@block('layout')
async def small_screen_card_order(b):
    # a small screen: the spectrum first, then the now card, then Scan, Receiver, Threshold, Activity
    for w in (390, 800):
        m = await (await b.new_context(viewport=dict(width=w, height=900))).new_page()
        await m.goto(URL)
        await settled(m)
        od = await m.evaluate(
            "['.piccard', '.nowwrap', '#scanCard', '#rxCard', '#stopCard', '.actcard'].map((s) =>"
            " Math.round(document.querySelector(s).getBoundingClientRect().top))"
        )
        check(f'{w} px: the spectrum first, then the now card, Scan, Receiver, Threshold, Activity', od == sorted(od), f'{od}')
        await m.close()


@block('layout')
async def activity_narrow_and_every_width(b):
    # Activity in a narrow window: one line a row, the tags whole (short: Main, FM, Now · FM)
    m = await (await b.new_context(viewport=dict(width=540, height=1500))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#bands button[data-r="430,440"]')
    await m.click('#act button[data-v="0"]')
    await m.click('#go')
    await m.wait_for_function("kscope.state.mode === 'listen'", timeout=60000)
    await settled(m)
    await m.click('#resume')
    await settled(m)
    await m.click('#bands button[data-r="88,108"]')
    await m.wait_for_function("!!kscope.state.fm", timeout=30000)
    await settled(m)
    nr = await m.evaluate(
        "[[...document.querySelectorAll('.acttab .tag')].map((t) => [t.innerText, Math.round(t.getBoundingClientRect().height)]),"
        " [...document.querySelectorAll('.acttab tbody tr')].map((t) => Math.round(t.getBoundingClientRect().height)), (() => { const a ="
        " document.querySelector('.acttab'); return a.scrollWidth - a.clientWidth; })()]"
    )
    check(
        'Activity at 540 px: one line a row, the tags whole and short (Now · FM, Main), nothing cut',
        all(h <= 20 for _, h in nr[0]) and all(h <= 34 for h in nr[1]) and nr[0][0][0].strip() == 'Now · FM' and nr[2] <= 0,
        f'{nr}',
    )
    await m.close()
    for w, h in [(390, 844), (800, 1000), (1024, 768)]:
        q = await (await b.new_context(viewport=dict(width=w, height=h))).new_page()
        await q.goto(URL)
        await q.evaluate("document.querySelector('#demoBtn').click()")
        await linked(q)
        await q.evaluate("document.querySelector('#go').click()")
        await settled(q)
        r = await q.evaluate(
            "[document.documentElement.scrollWidth, innerWidth, document.getElementById('scanCard').getBoundingClientRect().width,"
            " document.getElementById('spec').getBoundingClientRect().height]"
        )
        check(
            f'{w} px wide: nothing runs off to the side, the controls full size, the spectrum tall enough',
            r[0] <= r[1] and r[2] >= min(330, w - 30) and r[3] >= 150,
            f'{r}',
        )
