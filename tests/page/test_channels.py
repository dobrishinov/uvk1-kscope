"""The page with its demo radio: channels."""

from common import block, check, linked, settled, URL


@block('channels', 'threshold', 'layout')
async def marks_select_buttons_tips_csv_and_errors(b):
    # the page's zoom on a computer, the FM receiver's rows, the Threshold card's options, Select / Unselect, a channel's mark, the tips, the CSV,
    # an error of the page's own
    m = await (await b.new_context(viewport=dict(width=1440, height=1000), accept_downloads=True)).new_page()
    await m.goto(URL)
    hd = await m.evaluate(
        "[document.querySelector('meta[name=viewport]').content, getComputedStyle(document.documentElement).touchAction,"
        " !!document.querySelector('meta[name=description]').content, document.querySelector('link[rel=icon]').href.startsWith('data:image/svg'),"
        " document.querySelector('meta[name=theme-color]').content]"
    )
    check(
        'on a computer the page may be zoomed (no user-scalable=no, touch-action auto); a description, an icon and a theme colour in the head',
        'user-scalable' not in hd[0] and hd[1] == 'auto' and hd[2:4] == [True, True] and hd[4].startswith('#'),
        f'{hd}',
    )
    await m.click('#demoBtn')
    await m.wait_for_timeout(400)
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=30000)
    await m.wait_for_timeout(500)
    await m.click('#srcSeg button[data-v="main"]')
    await m.wait_for_timeout(600)
    od = await m.evaluate(
        "[document.getElementById('srcRow').getBoundingClientRect().top, document.getElementById('lsActs').getBoundingClientRect().top,"
        " !!document.getElementById('rxfNote'), document.getElementById('rxf').title]"
    )
    check(
        'broadcast FM with Main: "Listen on" stays on top, Squelch comes under it; what Filter Auto chose is in the row\'s hint, no line under it',
        0 < od[0] < od[1] and od[2] is False and 'Auto now:' in od[3],
        f'{od}',
    )
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    th = await m.evaluate("""
        [
          !document.getElementById('chThr').classList.contains('hidden'),
          document.querySelector('#chThr .subh').textContent,
          document.getElementById('cthrRow').innerText.trim(),
          !!document.querySelector('#stopCard .note'),
          document.querySelector('#stopCard h3 .qm').dataset.tip.includes('Start goes back to Auto')
        ]
        """)
    check(
        'Threshold: the two channel options under "Channels", "A threshold per channel"; the note is in the ?',
        th == [True, 'Channels', 'A threshold per channel', False, True],
        f'{th}',
    )
    await m.click('#lists button[data-l="vhf"]')
    await m.fill('#chFind', '145')
    await m.wait_for_timeout(200)
    sb = await m.evaluate(
        "(() => { const t = (i) => Math.round(document.getElementById(i).getBoundingClientRect().top); return [document.getElementById('selAll').innerText,"
        " document.getElementById('selNone').innerText, t('selAll') === t('selNone') && t('selNone') === t('selOnly'), (() => { const c ="
        " document.getElementById('selCount'); return c.scrollWidth <= c.clientWidth + 1; })(), document.getElementById('selCount').innerText]; })()"
    )
    check(
        'Channels: "Select N" / "Unselect N" (not Tick / Untick); the three buttons on one row together, the count whole (not cut)',
        sb[0].startswith('Select ') and sb[1].startswith('Unselect ') and sb[2] and sb[3],
        f'{sb}',
    )
    await m.fill('#chFind', '')
    await m.click('#lists button[data-l="all"]')
    await m.wait_for_timeout(200)
    await m.click('.chl label:nth-of-type(3) .flag')
    await m.wait_for_timeout(700)  # what follows in this block leans on this time (the warm-up's words, the card under the pointer)
    try:  # and the settings are written a moment after the change: that is waited for
        await m.wait_for_function("(JSON.parse(localStorage.getItem('kscope-settings-v1') || '{}').marks || []).length === 1", timeout=5000)
    except Exception:
        pass
    fg = await m.evaluate(
        "[kscope.marks.size, document.querySelectorAll('.chl .flag.on').length, JSON.parse(localStorage.getItem('kscope-settings-v1')).marks.length]"
    )
    await m.click('#go')
    await settled(m)
    await m.evaluate(
        "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__ft = []; CanvasRenderingContext2D.prototype.fillText = function (s, x, y) {"
        " window.__ft.push([String(s), x, y]); return f.apply(this, arguments); }; })()"
    )
    await settled(m)
    wy = await m.evaluate(
        "(() => { const w = window.__ft.filter((x) => x[0].startsWith('warming up')); return w.length ? [w[0][2], 22 * devicePixelRatio] : null; })()"
    )
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await m.wait_for_timeout(600)
    mk = await m.evaluate("""
        (() => {
          const c = document.getElementById('spec'),
            k = kscope.scan.mems.findIndex((i) => kscope.marks.has(i)),
            x = Math.round(
              kscope.test.X(0) * 0 + (44 * devicePixelRatio + ((kscope.scan.pos[k] + 0.5) * (c.width - 44 * devicePixelRatio - 10 * devicePixelRatio)) / kscope.scan.count)
            );
          kscope.test.drawSpec();
          const d = c.getContext('2d').getImageData(x - 1, 0, 3, 60).data;
          let blue = 0,
            top = -1;
          for (let i = 0; i < d.length; i += 4)
            if (d[i] > 230 && d[i + 1] > 100 && d[i + 1] < 150 && d[i + 2] > 80 && d[i + 2] < 125) {
              blue++;
              if (top < 0) top = Math.floor(i / 12);
            }
          return [k, blue, top];
        })()
        """)
    check(
        'a channel\'s mark: marked, kept in the browser, a pointer in the mark\'s colour over its bar, under the picture\'s top line of words',
        fg == [1, 1, 1] and mk[0] >= 0 and mk[1] >= 3 and mk[2] >= 28,
        f'{fg} {mk}',
    )
    check('the warm-up\'s words on a channel scan are top right (they lay on the bars)', wy is not None and abs(wy[0] - wy[1]) < 1, f'{wy}')
    await m.click('#act button[data-v="2"]')
    await settled(m)
    bx = await m.locator('#wf').bounding_box()
    n = await m.evaluate("kscope.scan.count")
    k = 7
    x = bx['x'] + 44 + (await m.evaluate(f"kscope.scan.pos[{k}]") + 0.5) * (bx['width'] - 44 - 10) / n  # its slot: the picture stands by frequency
    await m.mouse.move(x, bx['y'] + 40)
    await m.wait_for_timeout(300)
    hv = await m.evaluate(
        "[kscope.hov && kscope.hov.k, document.getElementById('wfCur').classList.contains('hidden'), getComputedStyle(document.getElementById('tip')).display]"
    )
    same = []
    for i in range(4):
        await m.wait_for_timeout(900)
        same.append(await m.evaluate("(() => { const v = kscope.cur[kscope.hov.k]; return document.getElementById('tip').innerText.includes(v + ' dBm'); })()"))
    # (not while the demo radio has just stopped on a station: then what it reads listening is what it shows - the check failed once in a
    # full run for that)
    ab = await m.evaluate(
        "(() => { const st = kscope.state; kscope.state = Object.assign({}, st, { mode: 'list' }); kscope.loff = 17; kscope.test.hoverTip();"
        " const t = document.getElementById('tip').innerText; kscope.state = st; return t; })()"
    )
    check(
        'the pointer on a channel\'s waterfall column: that channel (no line beside its middle), its card shown and kept up to date while the pointer rests',
        hv == [k, True, 'block'] and all(same),
        f'{hv} {same}',
    )
    check(
        'the card says what the radio would read there while listening when the sweep reads low ("about N while listening")', 'while listening' in ab, ab[:90]
    )
    await m.mouse.move(5, 5)
    await settled(m)
    cr = await m.evaluate("""
        (() => {
          const N = 200,
            s = kscope.scan;
          kscope.scan = {
            kind: 'list',
            count: N,
            freqs: Array.from({ length: N }, (_, i) => 40000000 + i * 1250),
            names: Array.from({ length: N }, (_, i) => 'CH' + i),
            mems: Array.from({ length: N }, (_, i) => 500 + i),
            group: 'x'
          };
          kscope.cur = new Array(N).fill(-120);
          kscope.disp = kscope.cur.slice();
          kscope.view = [];
          document.getElementById('smoothAnim').checked = false;
          kscope.test.hover(34, { clientX: 300, clientY: 300 }, 'spec');
          window.__ft.length = 0;
          kscope.test.drawSpec();
          const names = window.__ft.filter((x) => /^CH\\d+$/.test(x[0])).map((x) => x[0]);
          kscope.test.hoverEnd();
          kscope.scan = s;
          document.getElementById('smoothAnim').checked = true;
          return [names.length, names.includes('CH34'), names.includes('CH0') && !names.includes('CH1')];
        })()
        """)
    check(
        '200 channels in the window: a name every few channels (they lay on each other), the one under the pointer always',
        20 < cr[0] < 100 and cr[1] and cr[2],
        f'{cr}',
    )
    await m.evaluate("kscope.log.unshift({ t: new Date(), last: new Date(), times: 1, kind: 'hit', freq: 14550000, peak: -70, length: 3, name: '=SUM(A1)' })")
    await m.click('#menuBtn')
    async with m.expect_download() as dl:
        await m.click('#csv')
    csv = open(await (await dl.value).path()).read()
    check(
        'the CSV: a name that begins with = is written with an apostrophe before it (not a formula); a negative number stays a number',
        "\"'=SUM(A1)\"" in csv and '"-70"' in csv,
        csv[-120:],
    )
    await m.evaluate("kscope.test.pageError(new Error('test'))")
    await settled(m)
    er = await m.evaluate("[...document.querySelectorAll('.toast, #toast')].map((e) => e.textContent).join(' ')")
    check('an error of the page\'s own is said ("KScope hit an error ... reload the page")', 'KScope hit an error' in er, er[:80])
    await m.close()


@block('channels', 'listen')
async def level_over_the_noise_and_two_on_a_frequency(b):
    # the level over the noise in the now card; the bars' outline and tip; two channels on one frequency; a channel's play button
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    e58 = []
    m.on('pageerror', lambda e: e58.append(str(e)))
    await m.goto(URL)
    await m.evaluate("KScopeDemo.extra = [[12, 14550000, 'SIMPLEX B', 1]]")  # a second channel on SIMPLEX's frequency
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=range]')
    await m.click('#pts button[data-v="128"]')
    await m.click('#bands button[data-r="88,108"]')
    s1 = await m.evaluate("document.querySelector('#step button.on').dataset.v")
    await m.click('#pts button[data-v="512"]')
    await m.click('#bands button[data-r="144,146"]')
    await m.click('#bands button[data-r="88,108"]')
    s2 = await m.evaluate("document.querySelector('#step button.on').dataset.v")
    check('the FM bc band sets the step to 100 kHz, whatever Points is (it was 250k at 128 points)', s1 == '10000' and s2 == '10000', f'{s1} {s2}')
    await m.click('#menuBtn')
    await m.click('#trace button[data-v="f4hwn"]')
    await m.keyboard.press('Escape')
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    await m.click('#selAll')
    idle = await m.evaluate("[document.getElementById('nMark').classList.contains('hidden'), document.getElementById('nScale').children.length]")
    await m.click('.chl label:nth-of-type(3) .flag')
    await m.click('#act button[data-v="2"]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await settled(m)
    f4 = await m.evaluate(
        "(() => { const T = kscope.test; kscope.disp[5] = -60; T.feed(5, -100); const lin = Math.abs(T.Y(-110) + T.Y(-70) - 2 * T.Y(-90)); return"
        " [kscope.disp[5], lin < 1]; })()"
    )
    check('Trace F4HWN in a channel scan draws as Live: a bar falls at once (not by half), the scale is the plain one', f4 == [-100, True], f'{f4}')
    n = await m.evaluate("kscope.scan.count")
    bx = await m.locator('#spec').bounding_box()
    pos = await m.evaluate("kscope.scan.pos")  # a channel's place in the sweep (channel order) -> its slot in the picture (by frequency)
    cx = lambda k: bx['x'] + 44 + (pos[k] + 0.5) * (bx['width'] - 44 - 10) / n
    ka, kb, kh, kp, kk = await m.evaluate("['SIMPLEX', 'SIMPLEX B', 'HOME', 'PMR 3', 'KARDZHALI'].map((x) => kscope.scan.names.indexOf(x))")
    # a function in brackets: it is called below with a channel's place after it
    edge = """
        ((k) => {
          const c = document.getElementById('spec'),
            T = kscope.test,
            bw = (c.width - 44 - 10) / kscope.scan.count,
            x = Math.round(44 + kscope.scan.pos[k] * bw + bw * 0.18),
            v = Math.max(kscope.ylo, Math.min(kscope.yhi - 2, kscope.cur[k])),
            y = Math.round((T.Y(v) + T.Y(kscope.ylo)) / 2);
          const d = c.getContext('2d').getImageData(x - 3, y, 5, 1).data;
          let o = 0,
            w = 0;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i] > 215 && d[i + 1] > 130 && d[i + 1] < 185 && d[i + 2] < 90) o++;
            if (d[i] > 205 && d[i + 1] > 205 && d[i + 2] > 205) w++;
          }
          return [o, w];
        })
        """
    await m.mouse.move(cx(kh), bx['y'] + 200)
    await settled(m)
    eg = await m.evaluate(edge + f"({kh})")
    tip = await m.evaluate("document.getElementById('tip').innerHTML")
    await m.mouse.move(cx(kk), bx['y'] + 200)
    await settled(m)
    eo = await m.evaluate(edge + f"({kk})")
    check(
        'the outline under the pointer is orange on a grey bar and white on an orange one',
        eg[0] >= 1 and eg[1] == 0 and eo[1] >= 1,
        f'grey bar {eg}, orange bar {eo}',
    )
    check(
        'the card under the pointer: the frequency, the channel\'s name in bold, its number (1.0.2), then the level',
        tip.startswith('<b>433.000 MHz</b> · <b>HOME</b> · <b style="color:var(--amber)">Ch 11</b> · -1') and ' dBm' in tip,
        tip[:70],
    )
    await m.mouse.click(cx(kb), bx['y'] + 300)
    await settled(m)
    await m.mouse.move(5, 5)
    await settled(m)
    db = await m.evaluate(
        "[kscope.state.mode, kscope.state.freq, document.getElementById('ln').textContent, document.querySelector('#logLive tr td:nth-child(3)').textContent]"
    )
    await m.mouse.click(cx(ka), bx['y'] + 300)
    await settled(m)
    await m.mouse.move(5, 5)
    await settled(m)
    da = await m.evaluate(
        "[document.getElementById('ln').textContent, document.querySelector('#logLive tr td:nth-child(3)').textContent, document.querySelector('#log tr"
        " td:nth-child(3)').textContent]"
    )
    check(
        'two channels on one frequency: a click on the second listens to it by its own name (the now card, Activity); then the first',
        ka >= 0 and pos[kb] == pos[ka] + 1 and db == ['listen', 14550000, 'SIMPLEX B', 'SIMPLEX B'] and da == ['SIMPLEX', 'SIMPLEX', 'SIMPLEX B'],
        f'{ka} {kb} {db} {da}',
    )
    ns = await m.evaluate("""
        (() => {
          const ll = document.getElementById('ll'),
            nz = +/\\((-?\\d+) dBm\\)/.exec(ll.querySelector('b').title)[1],
            tk = document.querySelector('#nMark .tick');
          return [
            document.getElementById('nMark').classList.contains('hidden'),
            Math.abs(parseFloat(tk.style.left) - ((nz + 130) / 90) * 100) < 0.6,
            [...document.querySelectorAll('#nScale b')].slice(0, 3).map((b) => b.textContent),
            ll.querySelector('b').textContent,
            +ll.querySelector('b').textContent.replace(/[^0-9]/g, '') === Math.max(0, kscope.state.level - nz),
            Math.round(document.querySelector('.nc-main').getBoundingClientRect().height),
            nz,
            kscope.floor
          ];
        })()
        """)
    check(
        'listening: a mark on the level bar at the noise, a scale "noise, +10, +20 ..." under it, the level over the noise in the text ("+N dB"); nothing of it'
        ' when not listening, the card the same height',
        idle == [True, 0]
        and ns[0] is False
        and ns[1]
        and ns[2] == ['noise', '+10', '+20']
        and ns[3].startswith('+')
        and ns[3].endswith(' dB')
        and ns[4]
        and ns[5] == 93
        and abs(ns[6] - ns[7]) <= 8,
        f'{idle} {ns}',
    )
    await m.evaluate("[...document.querySelectorAll('.chl label')].find((l) => l.querySelector('.n').textContent === 'HOME').querySelector('.play').click()")
    await settled(m)
    pl = await m.evaluate("[kscope.scan.kind, kscope.state.mode, kscope.state.freq, kscope.lwant && kscope.lwant.k, document.getElementById('ln').textContent]")
    check(
        'a channel\'s play button, the channel in the scan shown: as a click on its bar (the picture stays the channels\')',
        pl == ['list', 'listen', 43300000, kh, 'HOME'],
        f'{pl}',
    )
    await m.evaluate("kscope.demo.low = true")
    await m.click('#speedC button[data-v="0"]')
    await settled(m)
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold && kscope.sweeps > 3", timeout=60000)
    await settled(m)
    b0 = await m.evaluate(f"kscope.cur[{kh}]")
    await m.mouse.click(cx(kh), bx['y'] + 300)
    await settled(m)
    b1 = await m.evaluate(f"[kscope.cur[{kh}], kscope.lbar && kscope.lbar.k]")
    await m.mouse.click(cx(kp), bx['y'] + 300)
    await settled(m)
    b2 = await m.evaluate(f"[kscope.cur[{kh}], kscope.cur[{kp}], kscope.lbar && kscope.lbar.k]")
    await m.click('#resume')
    await settled(m)
    await m.mouse.move(5, 5)
    check(
        'a sweep that reads low (as the radio): the bar of the channel listened to rises to the listening level; listening on another, the first is back at the'
        ' sweep\'s reading (it stayed up and orange)',
        b0 < -135 and b1[0] > b0 + 15 and b1[1] == kh and abs(b2[0] - b0) <= 4 and b2[1] > b0 + 15 and b2[2] == kp,
        f'{b0} -> {b1} -> {b2}',
    )
    st = await m.evaluate("""
        (() => {
          const f = document.querySelector('.chl .flag.on'),
            o = document.querySelector('.chl .flag:not(.on)');
          return [
            f.querySelector('use').getAttribute('href'),
            getComputedStyle(f.querySelector('.ic')).fill !== 'none',
            getComputedStyle(o.querySelector('.ic')).fill,
            getComputedStyle(f).borderTopColor
          ];
        })()
        """)
    check(
        'the mark is a star: outlined, filled and in the mark\'s colour (coral) when on',
        st[0] == '#i-star' and st[1] and st[2] == 'none' and st[3] == 'rgb(255, 122, 102)',
        f'{st}',
    )
    await m.click('#lists button[data-l="uhf"]')
    await m.click('#selNone')
    await m.click('#lists button[data-l="all"]')
    await settled(m)
    await m.evaluate("[...document.querySelectorAll('.chl label')].find((l) => l.querySelector('.n').textContent === 'HOME').querySelector('.play').click()")
    await settled(m)
    p2 = await m.evaluate("[kscope.scan.kind, !!kscope.pendingListen || kscope.state.mode === 'listen']")
    check('the play button of a channel that is not in the scan: the spectrum around it, as before', p2 == ['range', True] and e58 == [], f'{p2} {e58[:2]}')
    await m.close()


@block('channels', 'trace')
async def by_number_the_icon_and_f4hwn_trace(b):
    # channels by number in the picture, the icon before the name, F4HWN's new trace
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    e59 = []
    m.on('pageerror', lambda e: e59.append(str(e)))
    await m.goto(URL)
    lg = await m.evaluate(
        "(() => { const s = document.querySelector('.logo svg.lg'); return [!!s, s && getComputedStyle(s).stroke, s &&"
        " Math.round(s.getBoundingClientRect().width), document.querySelector('.logo').textContent.trim()]; })()"
    )
    check('the page icon\'s line stands before the name in the top bar, in the name\'s orange', lg == [True, 'rgb(240, 160, 48)', 26, 'KScope' + await m.evaluate('PAGE')], f'{lg}')
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    await m.click('#act button[data-v="2"]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await settled(m)
    o0 = await m.evaluate(
        "[kscope.scan.at.map((k) => kscope.scan.freqs[k]).every((f, i, a) => !i || f >= a[i - 1]), document.querySelectorAll('.chl .grp').length,"
        " kscope.sweeps]"
    )
    await m.click('#menuBtn')
    await m.click('#chOrder button[data-v="num"]')
    await m.keyboard.press('Escape')
    await settled(m)
    o1 = await m.evaluate("""
        (() => {
          const s = kscope.scan,
            nums = s.at.map((k) => s.mems[k]);
          return [
            nums.every((v, i) => !i || v > nums[i - 1]),
            s.mems.every((v, i) => { const u = (k) => +(s.freqs[k] >= 28000000); return !i || u(i) > u(i - 1) || (u(i) === u(i - 1) && v > s.mems[i - 1]); }),
            document.querySelectorAll('.chl .grp').length,
            [...document.querySelectorAll('.chl label .no')].map((e) => +e.textContent).every((v, i, a) => !i || v > a[i - 1]),
            kscope.sweeps,
            kscope.learning
          ];
        })()
        """)
    n = await m.evaluate("kscope.scan.count")
    bx = await m.locator('#spec').bounding_box()
    wb = await m.locator('#wf').bounding_box()
    sx = lambda s: bx['x'] + 44 + (s + 0.5) * (bx['width'] - 44 - 10) / n
    await m.mouse.move(sx(1), bx['y'] + 300)
    await settled(m)
    h1 = await m.evaluate("[kscope.scan.mems[kscope.hov.k], kscope.scan.names[kscope.hov.k]]")
    await m.mouse.move(sx(1), wb['y'] + 40)
    await settled(m)
    h2 = await m.evaluate("kscope.scan.mems[kscope.hov.k]")
    await m.mouse.click(sx(1), bx['y'] + 300)
    await settled(m)
    await m.mouse.move(5, 5)
    l1 = await m.evaluate("[kscope.state.mode, kscope.state.freq, document.getElementById('ln').textContent]")
    check(
        '⚙ Channels by Number: the bars, the waterfall columns and the list stand by the radio\'s memory number (by frequency before); the radio\'s sweep'
        ' stays in its order (the VHF input\'s channels by number, then the UHF input\'s) and is not started again',
        o0[:2] == [True, 2] and o1[:4] == [True, True, 0, True] and o1[4] >= o0[2] and o1[5] is False,
        f'{o0} {o1}',
    )
    check(
        'by Number: the second place is channel 02 under the pointer (spectrum and waterfall), and a click listens to it',
        h1 == [1, 'KARDZHALI'] and h2 == 1 and l1 == ['listen', 43350000, 'KARDZHALI'],
        f'{h1} {h2} {l1}',
    )
    await settled(m)
    await m.reload()
    await settled(m)
    sv = await m.evaluate("document.querySelector('#chOrder button.on').dataset.v")
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#menuBtn')
    await m.click('#trace button[data-v="f4hwn"]')
    await m.evaluate("document.getElementById('smoothAnim').checked = false")
    await m.keyboard.press('Escape')
    check('the order is kept in the browser', sv == 'num', sv)
    await m.click('#mode button[data-mode=range]')
    await m.fill('#from', '430')
    await m.fill('#to', '440')
    await m.dispatch_event('#to', 'change')
    await m.click('#pts button[data-v="128"]')
    await m.click('#act button[data-v="2"]')
    await m.click('#go')
    await m.wait_for_function(
        "kscope.scan && kscope.scan.kind === 'range' && !kscope.learning && !kscope.ruleHold && kscope.cur.filter((v) => v > -90).length >= 1", timeout=90000
    )
    await settled(m)
    f4 = await m.evaluate("""
        (() => {
          const T = kscope.test,
            c = document.getElementById('spec'),
            g = c.getContext('2d');
          kscope.frozen = false;
          kscope.view = [];
          T.drawSpec();
          const tg = T.target(),
            th = +document.getElementById('thr').value;
          const hi = tg.findIndex((v) => v > th + 6),
            lo = tg.findIndex((v, i) => i > 3 && v < th - 4 && tg[i - 1] < th - 4 && tg[i + 1] < th - 4);
          const near = (k, f) => {
            const x = Math.round(T.X(k)),
              y = Math.round(T.Y(tg[k])),
              d = g.getImageData(x - 2, y - 3, 5, 7).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (f(d[i], d[i + 1], d[i + 2])) n++;
            return n;
          };
          const orange = (r, gg, b) => r > 200 && gg > 120 && gg < 190 && b < 110,
            tone = (r, gg, b) => r > 80 && r < 135 && gg > 115 && gg < 165 && b > 125 && b < 175,
            white = (r, gg, b) => r > 215 && gg > 215 && b > 215;
          return [hi >= 0 && lo >= 0, near(hi, orange), near(lo, tone), near(lo, white), near(lo, orange)];
        })()
        """)
    check(
        'Trace F4HWN in a range: the line is light in the bars\' tone (not white) under the threshold and orange over it',
        f4[0] and f4[1] >= 2 and f4[2] >= 2 and f4[3] == 0 and e59 == [],
        f'{f4} {e59[:2]}',
    )
    await m.close()
    ph = await (await b.new_context(viewport=dict(width=340, height=700), has_touch=True, is_mobile=True)).new_page()
    await ph.goto(URL)
    await settled(ph)
    pl = await ph.evaluate("[getComputedStyle(document.querySelector('.logo svg.lg')).display, document.documentElement.scrollWidth <= innerWidth]")
    check('a phone 340 px wide: no icon before the name (the room is the connection\'s), nothing wider than the screen', pl == ['none', True], f'{pl}')
    await ph.close()


@block('channels', 'layout')
async def names_under_bands_scales_and_versions(b):
    # the names under the bands, a dBm scale for each kind of picture, "Radio App" in the top bar
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    e62 = []
    m.on('pageerror', lambda e: e62.append(str(e)))
    await m.goto(URL)
    vt0 = await m.evaluate("document.querySelector('.mfoot').innerText")
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#bands button[data-r="430,440"]')
    await m.click('#act button[data-v="2"]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'range' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await settled(m)
    await m.evaluate(
        "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__f2 = []; CanvasRenderingContext2D.prototype.fillText = function (s, x, y) {"
        " window.__f2.push([String(s), x, y]); return f.apply(this, arguments); }; })()"
    )
    await settled(m)
    nb = await m.evaluate(
        "(() => { const t = window.__f2, lpd = t.find((x) => x[0] === 'LPD'), nm = t.filter((x) => kscope.channels.some((c) => c.name === x[0])); return"
        " [kscope.bandRows, lpd ? lpd[2] : null, Math.min(...nm.map((x) => x[2]))]; })()"
    )
    check(
        'a range with two rows of bands (70 cm, LPD under it): the channels\' names start clear of the lower row (11 px letters: 15 px or more under its line)',
        nb[0] == 2 and nb[1] is not None and nb[2] - nb[1] >= 15,
        f'{nb}',
    )
    bx = await m.locator('#spec').bounding_box()
    wheel = (
        "(d) => { const c = document.getElementById('spec'), r = c.getBoundingClientRect(); for (let i = 0; i < 3; i++) c.dispatchEvent(new WheelEvent('wheel',"
        " { deltaY: d, clientX: r.left + 20, clientY: r.top + 200, bubbles: true, cancelable: true })); return [kscope.yManual, kscope.ylo, kscope.yhi]; }"
    )
    y1 = await m.evaluate(wheel, 100)
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning", timeout=60000)
    await settled(m)
    y2 = await m.evaluate("[kscope.yManual, kscope.ylo, kscope.yhi]")
    y3 = await m.evaluate(wheel, -100)
    await m.click('#mode button[data-mode=range]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'range' && kscope.sweeps >= 1", timeout=60000)
    y4 = await m.evaluate("[kscope.yManual, kscope.ylo, kscope.yhi]")
    await m.click('#mode button[data-mode=channels]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && kscope.sweeps >= 1", timeout=60000)
    y5 = await m.evaluate("[kscope.yManual, kscope.ylo, kscope.yhi]")
    check(
        'the dBm scale moved in a range stays the range\'s: the channels come with their own (automatic), and one moved there stays theirs; back in the range'
        ' its own again',
        y1[0] is True and y1[1] != -130 and y2[0] is False and y2[1] != y1[1] and y3[0] is True and y3[1] != y2[1] and y4 == y1 and y5 == y3 and e62 == [],
        f'range {y1} | channels {y2} -> {y3} | range again {y4} | channels again {y5} {e62[:2]}',
    )
    vt1 = await m.evaluate("[document.querySelector('.mfoot').innerText, document.getElementById('connText').innerText]")
    check(
        'the menu\'s foot says "KScope Page N" (and "Radio App N" with a radio); the demo is not a radio app',
        vt0.startswith('KScope Page ') and vt0.endswith('GitHub') and 'Radio App' not in vt0 and 'Radio App' not in vt1[0] and vt1[1].startswith('demo radio'),
        f'{vt0} | {vt1}',
    )
    await m.close()


@block('channels', 'layout')
async def step_833_the_airband(b):
    # 1.0.1 (issue #3, PR #4): the 8.33k step, 25/3 kHz exact. Offered in Step and in Frequency's tuning; Points never picks it; Air sets it;
    # the frequency at each place is the airband's channel to the 10 Hz; tuning by it snaps to that grid; greyed with a radio app older than
    # 1.0.1; kept over a reload; the six-column Step grid at the narrowest width
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    e = []
    m.on('pageerror', lambda x: e.append(str(x)))
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=range]')
    has = await m.evaluate(
        "[!!document.querySelector('#step button[data-v=\"833\"]'), document.querySelector('#step button[data-v=\"833\"]').disabled,"
        " document.querySelector('#tuneStep button[data-v=\"833\"]') && document.querySelector('#tuneStep button[data-v=\"833\"]').textContent,"
        " getComputedStyle(document.getElementById('step')).gridTemplateColumns.split(' ').length, document.querySelectorAll('#step button').length]"
    )
    check('8.33k is offered in Step (not greyed with the demo) and in Frequency\'s tuning; Step is six columns, its eleven buttons two rows', has == [True, False, '8.33k', 6, 11], f'{has}')
    picks = await m.evaluate(
        """(async () => {
          const out = [];
          for (const pts of ['128', '256', '512', '1024']) {
            document.querySelector(`#pts button[data-v="${pts}"]`).click();
            for (const [a, c] of [['145', '146'], ['118', '137'], ['430', '440'], ['144', '146'], ['118', '118.5']]) {
              document.getElementById('from').value = a; document.getElementById('to').value = c;
              stepFromPoints();
              out.push(document.querySelector('#step button.on').dataset.v);
            }
          }
          return out;
        })()"""
    )
    check('Points never picks 8.33k (145 - 146 MHz at 128 points wants 7.9 kHz: 12.5k, as before)', '833' not in picks and picks[0] == '1250', f'{picks}')
    await m.click('#pts button[data-v="256"]')
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#bands button[data-r="118,137"]')
    s1 = await m.evaluate("document.querySelector('#step button.on').dataset.v")
    await m.click('#pts button[data-v="1024"]')
    await m.click('#bands button[data-r="118,137"]')
    s2 = await m.evaluate("[document.querySelector('#step button.on').dataset.v, document.getElementById('stepInfo').textContent]")
    check('Air sets 8.33k whatever Points is: 2281 points across 19 MHz', s1 == '833' and s2[0] == '833' and s2[1].startswith('2281 points'), f'{s1} {s2}')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'range' && kscope.scan.step === 833", timeout=30000)
    r = await m.evaluate(
        """(() => {
          const s = kscope.scan, bad = [];
          for (let k = 0; k < s.count; k++) {
            const exact = 11800000 + (k * 2500) / 3;
            if (Math.abs(kF(k) - exact) > 0.5 || Math.round(fK(kF(k))) !== k) bad.push(k);
          }
          return [s.first, s.count, kF(1), kF(3), kF(2279), lastF(), bad.length, document.getElementById('sub').textContent];
        })()"""
    )
    check(
        'the range at 8.33k: 2281 places, each the airband channel to the 10 Hz (118.00833, 118.025, 136.99167, the last 137.000), each place read back from its frequency',
        r[:7] == [11800000, 2281, 11800833, 11802500, 13699167, 13700000, 0] and 'step 8.33 kHz' in r[7],
        f'{r}',
    )
    t = await m.evaluate(
        """(() => {
          document.querySelector('#tuneStep button[data-v="833"]').click();
          const f = document.getElementById('lsF'), out = [];
          f.value = '118.000'; tune(1); out.push(f.value); tune(1); out.push(f.value); tune(1); out.push(f.value);
          f.value = '118.004'; tune(1); out.push(f.value);
          f.value = '118.004'; tune(-1); out.push(f.value);
          document.querySelector('#tuneStep button[data-v="2500"]').click();
          return out;
        })()"""
    )
    check('tuning by 8.33k: 118.00833, 118.01667, 118.025; from 118.004 up to 118.00833 and down to 117.99167 (on the 25/3 kHz grid)', t == ['118.00833', '118.01667', '118.025', '118.00833', '117.99167'], f'{t}')
    old = await m.evaluate(
        """(() => {
          const d = kscope.demo, p = kscope.port, i = kscope.info;
          kscope.demo = null; kscope.port = {}; kscope.info = { version: '1.0.0' };
          stepInfo();
          const b = document.querySelector('#step button[data-v="833"]'),
            r = [b.disabled, b.title, document.querySelector('#step button.on').dataset.v];
          document.querySelector('#bands button[data-r="118,137"]').click();
          r.push(document.querySelector('#step button.on').dataset.v);
          kscope.info = { version: '1.0.1' };
          stepInfo();
          r.push(b.disabled);
          kscope.demo = d; kscope.port = p; kscope.info = i;
          stepInfo();
          return r;
        })()"""
    )
    check(
        'a radio app 1.0.0: 8.33k greyed ("Needs Radio App 1.0.1"), the step chosen goes to 12.5k, Air gives Points\' step; with 1.0.1 it is there again',
        old[0] is True and old[1].startswith('Needs Radio App 1.0.1') and old[2] == '1250' and old[3] not in ('833', '') and old[4] is False,
        f'{old}',
    )
    await m.click('#bands button[data-r="118,137"]')
    await m.wait_for_timeout(1300)
    await m.reload()
    kept = await m.evaluate("document.querySelector('#step button.on').dataset.v")
    check('8.33k is kept over a reload', kept == '833', kept)
    check('no page errors with 8.33k', not e, f'{e}')
    n = await (await b.new_context(viewport=dict(width=340, height=700))).new_page()
    await n.goto(URL)
    await n.click('#demoBtn')
    await linked(n)
    fit = await n.evaluate(
        "Array.from(document.querySelectorAll('#step button')).map((x) => [x.textContent, x.scrollWidth <= x.clientWidth + 1, x.getBoundingClientRect().width])"
    )
    await n.evaluate("document.querySelector('#mode button[data-mode=freq]').click()")
    await n.wait_for_timeout(300)
    fit += await n.evaluate(
        "Array.from(document.querySelectorAll('#tuneStep button')).map((x) => [x.textContent, x.scrollWidth <= x.clientWidth + 1, x.getBoundingClientRect().width])"
    )
    check('at 340 px every Step and tuning button holds its words (8.33k too)', len(fit) == 17 and all(x[1] and x[2] > 20 for x in fit), f'{[x for x in fit if not x[1]] or [round(x[2]) for x in fit]}')
    # the side rail at its narrowest (370 px from 1.0.1; a 340 saved before comes back as 370): Step at its full size, Frequency's six steps whole
    r = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await r.goto(URL)
    await r.evaluate("localStorage.setItem('kscope-layout-v1', JSON.stringify({ rw: 340 }))")
    await r.reload()
    await r.click('#demoBtn')
    await linked(r)
    rw = await r.evaluate(
        "[getComputedStyle(document.documentElement).getPropertyValue('--rw').trim(), Math.round(document.getElementById('scanCard').getBoundingClientRect().width),"
        " getComputedStyle(document.getElementById('step')).fontSize]"
    )
    await r.evaluate("document.querySelector('#mode button[data-mode=freq]').click()")
    await r.wait_for_timeout(300)
    tu = await r.evaluate("Array.from(document.querySelectorAll('#tuneStep button')).map((x) => x.scrollWidth <= x.clientWidth)")
    check(
        'the side rail at its narrowest: a 340 saved comes back as 370 px; Step\'s words at 13 px; Frequency\'s six steps each whole in its button',
        rw[0] == '370px' and rw[2] == '13px' and len(tu) == 6 and all(tu),
        f'{rw} {tu}',
    )
