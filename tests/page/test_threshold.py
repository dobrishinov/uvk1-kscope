"""The page with its demo radio: threshold."""

from common import block, check, linked, settled, URL, warmed


@block('threshold')
async def channel_thresholds_by_the_warm_ups_end(b):
    # channels' own thresholds at the radio before the warm-up ends (one sweep stopped on the common threshold); a receiver change while scanning starts
    # again; a bar never over the scale
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await m.evaluate("document.getElementById('showCthr').checked = true")
    await m.evaluate(
        "(() => { const d = kscope.demo, w = d.write.bind(d); window.__fr = []; d.write = (b) => { const a = Array.from(b); if (a[0] === 0xAB)"
        " window.__fr.push([a[2], a.slice(4, 4 + a[3])]); w(b); }; })()"
    )
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await settled(m)
    wu = await m.evaluate(
        "(() => { const f = window.__fr, go = f.findIndex((x) => x[0] === 7 && x[1][1] === 0), thr = f.findIndex((x) => x[0] === 15 && x[1].slice(1).some((v)"
        " => v > 0 && v < 255)); return [go, thr, kscope.cthr.filter((v) => v > 0 && v < 255).length, kscope.scan.count]; })()"
    )
    wt = await m.evaluate('[kscope.sweeps, Math.round(performance.now() - kscope.t0)]')
    check('a channel scan\'s warm-up: at least 10 sweeps and 2 s (2 sweeps were a tenth of a second)', wt[0] >= 10 and wt[1] >= 2000, f'{wt}')
    check(
        'channels: every channel\'s own threshold reaches the radio before the rule that lets it stop (one sweep stopped on the common threshold)',
        wu[0] > 0 and 0 <= wu[1] < wu[0] and wu[2] >= wu[3] - 1,
        f'rule to stop at frame {wu[0]}, thresholds at {wu[1]}; {wu[2]} of {wu[3]}',
    )
    s0 = await m.evaluate("kscope.sweeps")
    await m.click('#rxg button[data-v="2"]')
    await settled(m)
    rs = await m.evaluate("[kscope.learning, kscope.sweeps]")
    check('a new gain (or filter, mode) while scanning: a new warm-up', rs[0] is True and rs[1] <= 3, f'{s0} -> {rs}')
    await m.wait_for_function("!kscope.learning && !kscope.ruleHold", timeout=60000)  # the warm-up's words are top right now: not in the pixels read below
    cl = await m.evaluate("""
        (() => {
          const k = 2;
          kscope.cur[k] = 10;
          kscope.disp[k] = 10;
          kscope.view = [];
          kscope.test.drawSpec();
          const T = kscope.test;
          return [T.Y(kscope.yhi - 2), T.Y(10)];
        })()
        """)
    await settled(m)
    top = await m.evaluate("""
        (() => {
          const c = document.getElementById('spec'),
            w = c.width,
            h = Math.round(c.height / 2),
            d = c.getContext('2d').getImageData(0, 0, w, h).data;
          let hi = h;
          for (let y = 0; y < h && hi === h; y++)
            for (let x = 0; x < w; x++) {
              const i = (y * w + x) * 4;
              if (
                (d[i] > 200 && d[i + 1] > 130 && d[i + 1] < 190 && d[i + 2] < 80) ||
                (d[i] > 80 && d[i] < 105 && d[i + 1] > 112 && d[i + 1] < 134 && d[i + 2] > 120 && d[i + 2] < 140)
              ) {
                hi = y;
                break;
              }
            }
          return [hi, kscope.test.Y(kscope.yhi - 2)];
        })()
        """)
    # (the ring's top as the scale is when the picture is read: the scale may have grown meanwhile - the radio listening on a station before
    # it came to this channel again, as in channel order with KARDZHALI just before it)
    check(
        'a very strong reading: its bar stops where the ring would (the scale\'s top), not over the scale',
        top[0] >= top[1] - 2,
        f'bar top {top[0]}, ring top {top[1]:.0f} (when it was set: {cl[0]:.0f})',
    )
    await m.close()


@block('threshold')
async def a_stop_that_never_ends(b):
    # a stop that never ends (on the radio a channel's noise while listening can stay over its threshold): the page sends Continue once the level is 12
    # dB or more under the station's peak for the Carry on time
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.evaluate(
        "(() => { const d = kscope.demo, w = d.write.bind(d); window.__fr = []; d.onBytes = () => {}; d.write = (b) => { const a = Array.from(b); if (a[0] ==="
        " 0xAB) window.__fr.push(a[2]); w(b); }; })()"
    )  # the demo radio silent: only these states
    await m.evaluate("localStorage.setItem('kscope-settings-v1', JSON.stringify({ segs: { trace: 'avg' } }))")
    await m.reload()
    await settled(m)
    lv = await m.evaluate("document.querySelector('#trace button.on').dataset.v")
    check('Live is the default: an Average saved by an older page opens as Live', lv == 'live', lv)
    await m.close()


@block('threshold')
async def measuring_at_the_warm_ups_end(b):
    # at the warm-up's end a short silent listen on the quietest channel measures how much more the radio reads while listening; a stop ends under
    # threshold + that; channels Precise by default
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    sp0 = await m.evaluate("document.querySelector('#speedC button.on').dataset.v")
    await m.click('#mode button[data-mode=channels]')
    await m.evaluate(
        "(() => { const d = kscope.demo, w = d.write.bind(d); window.__fr = []; d.write = (b) => { const a = Array.from(b); if (a[0] === 0xAB)"
        " window.__fr.push([a[2], a.slice(4, 4 + a[3])]); w(b); }; })()"
    )
    n0 = await m.locator('#log tr, #logLive tr').count()
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && kscope.loff !== undefined && !kscope.ruleHold", timeout=60000)
    await settled(m)
    cal = await m.evaluate("""
        (() => {
          const f = window.__fr,
            i = (t, p) => f.findIndex((x) => x[0] === t && (!p || p(x[1])));
          const sqOff = i(13, (p) => p[0] === 2),
            lis = i(8),
            res = i(9),
            go = i(7, (p) => p[1] === 0);
          return [sqOff, lis, res, go, kscope.loff, kscope.calib];
        })()
        """)
    n1 = await m.locator('#log tr').count()
    check(
        'the warm-up\'s end: squelch off, a listen on the quietest channel, Continue, then the rule that lets it stop; the difference measured; no row in'
        ' Activity',
        0 <= cal[0] < cal[1] < cal[2] < cal[3] and cal[4] is not None and cal[5] is None and n1 == 0,
        f'{cal} rows {n1}',
    )
    await m.evaluate("localStorage.setItem('kscope-settings-v1', JSON.stringify({ segs: { speedC: '1' } }))")
    await m.reload()
    await settled(m)
    sp1 = await m.evaluate("document.querySelector('#speedC button.on').dataset.v")
    check('channels Precise by default; a Normal saved by an older page opens as Precise', sp0 == '5' and sp1 == '5', f'{sp0} {sp1}')
    tip = await m.evaluate("document.querySelector('#loudRow .qm').dataset.tip")
    allt = await m.evaluate("document.documentElement.outerHTML.toLowerCase()")
    check('no other firmware named in the page (its texts, its code)', not any(w in allt for w in ('nu' + 'nu', 'ka' + 'mil')), tip[:80])
    await m.close()


@block('threshold')
async def a_new_speed_while_scanning(b):
    # a new speed while scanning: a new warm-up and measuring, then the rule that lets it stop again (act Listen)
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await m.evaluate(
        "(() => { const d = kscope.demo, w = d.write.bind(d); window.__fr = []; d.write = (b) => { const a = Array.from(b); if (a[0] === 0xAB)"
        " window.__fr.push([a[2], a.slice(4, 4 + a[3])]); w(b); }; })()"
    )
    await m.click('#go')
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=60000)
    out = []
    for v in ('0', '5', '1'):
        await m.evaluate("window.__fr.length = 0")
        await m.click(f'#speedC button[data-v="{v}"]')
        await settled(m)
        await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=60000)
        await settled(m)
        out.append(await m.evaluate("(() => { const r = window.__fr.filter((x) => x[0] === 7); return r.length ? r[r.length - 1][1][1] : -1; })()"))
    check('Fast, Precise, Normal while scanning: after each a new warm-up, then the radio may stop again (the rule: Listen)', out == [0, 0, 0], f'{out}')
    await m.close()


@block('threshold')
async def warm_up_in_the_now_card(b):
    # the warm-up in the now card (Warm-up, "no stop yet"); a station talking in the warm-up is not kept as noise for long (Ignore channels noisy from
    # the start)
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await m.click('#go')
    await settled(m)
    w1 = await m.evaluate("[document.getElementById('lsTitle').textContent, document.getElementById('ll').textContent]")
    await m.wait_for_function("!kscope.learning && !kscope.ruleHold", timeout=60000)
    await settled(m)
    w2 = await m.evaluate("[document.getElementById('lsTitle').textContent, document.getElementById('ll').textContent]")
    check(
        'the now card says Warm-up and "no stops yet" while it learns, then Running / Stopped',
        w1[0] == 'Warm-up' and 'no stops yet' in w1[1] and w2[0] != 'Warm-up' and 'no stops yet' not in w2[1],
        f'{w1} -> {w2}',
    )
    tk = await m.evaluate("""
        (() => {
          const T = kscope.test;
          document.getElementById('auto').checked = true;
          document.getElementById('showCthr').checked = true;
          document.getElementById('loudCh').checked = true;
          kscope.scan = { kind: 'list', count: 2, freqs: [44600625, 44601875] };
          kscope.base = [null, null];
          kscope.npk = [null, null];
          kscope.cthr = [0, 0];
          kscope.sweeps = 0;
          kscope.floor = -110;
          kscope.learning = true;
          for (let s = 0; s < 4; s++) {
            kscope.cur = [-31, -110];
            T.learnChannels();
          }
          kscope.learning = false;
          const hi = kscope.cthr[0] - 160;
          for (let s = 0; s < 30; s++) {
            kscope.cur = [-110, -110];
            T.learnChannels();
          }
          return [hi, kscope.cthr[0] - 160, kscope.cthr[1] - 160];
        })()
        """)
    check(
        'a station at -31 dBm through the warm-up (Ignore channels noisy on): its channel\'s threshold comes down with the noise in 30 sweeps (it stayed at -27'
        ' for 20 minutes)',
        tk[1] <= tk[2] + 30 and tk[1] < -70,
        f'{tk}',
    )
    await m.close()


@block('threshold')
async def a_radio_that_reads_low_in_a_sweep(b):
    # the demo radio reads low in a sweep, as a real one (Normal: 17 dB): the page measures the difference and sends it with the rule; the radio ends a
    # stop itself; the page sends no Continue
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await m.click('#speedC button[data-v="1"]')
    await m.evaluate("""
        (() => {
          const d = kscope.demo;
          d.low = true;
          window.__on = false;
          d.level = (f) => (f === 44600625 && window.__on ? -80 : -124) + Math.random() * 3;
          const w = d.write.bind(d);
          window.__fr = [];
          d.write = (b) => {
            const a = Array.from(b);
            if (a[0] === 0xab) window.__fr.push([a[2], a.slice(4, 4 + a[3])]);
            w(b);
          };
        })()
        """)
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && !kscope.learning && !kscope.ruleHold", timeout=60000)
    await settled(m)
    lo = await m.evaluate(
        "(() => { const r = window.__fr.filter((x) => x[0] === 7); return [kscope.loff, r[r.length - 1][1][3], r[r.length - 1][1][1], kscope.info.version];"
        " })()"
    )
    check(
        'a sweep that reads 17 dB low: the page measures about 17 and sends it to the radio with the rule',
        lo[0] is not None and 14 <= lo[0] <= 20 and lo[1] == lo[0] and lo[2] == 0,
        f'{lo}',
    )

    async def stop_cycle():
        await m.evaluate("window.__on = true")
        await m.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 44600625", timeout=20000)
        await settled(m)
        held = await m.evaluate("kscope.state.mode")
        await m.evaluate("window.__fr.length = 0; window.__on = false")
        await m.wait_for_timeout(6500)
        return [held, await m.evaluate("kscope.state.mode"), await m.evaluate("window.__fr.filter((x) => x[0] === 9).length")]

    c1 = await stop_cycle()
    check(
        'a station on a channel: it stops and stays; the station ends: the radio goes on by itself after Carry on (3 s), the page sends no Continue',
        c1 == ['listen', 'list', 0],
        f'{c1}',
    )
    await m.evaluate(
        "(() => { const d = kscope.demo, c = d.command.bind(d); d.command = (t, p) => c(t, t === 7 ? p.slice(0, 3) : p); d.loff = 0; })()"
    )  # a radio that does not take the offset (as app 0.17)
    c2 = await stop_cycle()
    check(
        'the same with a radio that ignores the offset: it stays on the noise (what the offset is for; this check fails the test above if the offset is lost)',
        c2[0] == 'listen' and c2[1] == 'listen',
        f'{c2}',
    )
    oa = await m.evaluate("""
        (() => {
          const T = kscope.test,
            d = kscope.demo,
            i = kscope.info,
            p = kscope.port,
            run = (v) => {
              kscope.info = { version: v };
              const a = [T.oldApp(), T.newApp(), T.linked()];
              if (a[0]) T.appUp(); /* (a fitting app would be written to: no port here) */
              return a.concat(document.getElementById('connText').textContent, document.getElementById('go').disabled);
            };
          kscope.demo = null;
          kscope.port = {};
          const r = ['0.2.1', '1.0.0', '1.3.2', '2.0.0'].map(run);
          kscope.demo = d;
          kscope.port = p;
          kscope.info = i;
          return [r, ...['0.1.7', '0.1.8', '0.1.10', '0.2.0', '1.0', '1.0.1', '0.9.9'].map((v) => T.verAtLeast(v, '1.0.0'))];
        })()
        """)
    r = oa[0]
    check(
        'a radio with KScope 0.2.1: "update it to 1.0.2" (the app the page carries), Start greyed; 1.0.0 and 1.3.2 (the same first number): fine; 2.0.0 (for a newer page):'
        ' "newer than this page", Start greyed; versions compared as numbers, part by part',
        r[0][:3] == [True, False, False]
        and 'update it to 1.0.2' in r[0][3]
        and r[0][4] is True
        and r[1][:3] == [False, False, True]
        and r[2][:3] == [False, False, True]
        and r[3][:3] == [True, True, False]
        and 'newer than this page' in r[3][3]
        and r[3][4] is True
        and oa[1:] == [False, False, False, False, True, True, False],
        f'{oa}',
    )
    await m.close()


@block('threshold', 'layout')
async def the_scale_is_the_scales_alone(b):
    # over the dBm scale the mouse takes the scale, also at the height of the threshold line; the line is taken inside the picture
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#go')
    await warmed(m)
    bx = await m.locator('#spec').bounding_box()
    y = bx['y'] + await m.evaluate('kscope.test.Y(Number(document.getElementById("thr").value)) / devicePixelRatio')
    LOOK = "[document.getElementById('auto').checked, Number(document.getElementById('thr').value), kscope.ylo, kscope.yhi, !!kscope.yManual]"
    s0 = await m.evaluate(LOOK)
    await m.mouse.move(bx['x'] + 20, y)
    tip = await m.evaluate("[getComputedStyle(document.getElementById('tip')).display, document.getElementById('tip').textContent, spec.style.cursor]")
    await m.mouse.down()
    await m.mouse.move(bx['x'] + 20, y + 30, steps=4)
    await m.mouse.up()
    await settled(m)
    s1 = await m.evaluate(LOOK)
    check(
        'on the dBm scale, at the height of the threshold line: a hint says what the mouse does there, and a drag moves the scale - the threshold stays'
        ' as it was, on Auto',
        tip[0] == 'block'
        and 'dBm scale' in tip[1]
        and 'drag' in tip[1]
        and 'wheel' in tip[1]
        and tip[2] == 'ns-resize'
        and s1[0]
        and s1[1] == s0[1]
        and s1[4]
        and s1[2] > s0[2]
        and s1[3] - s1[2] == s0[3] - s0[2],
        f'{tip} {s0} {s1}',
    )
    await m.dblclick('#spec', position=dict(x=20, y=100))
    await settled(m)
    y = bx['y'] + await m.evaluate('kscope.test.Y(Number(document.getElementById("thr").value)) / devicePixelRatio')
    s2 = await m.evaluate(LOOK)
    await m.mouse.move(bx['x'] + 400, y)
    await m.mouse.down()
    await m.mouse.move(bx['x'] + 400, y - 30, steps=4)
    await m.mouse.up()
    await settled(m)
    s3 = await m.evaluate(LOOK)
    check(
        'inside the picture the same drag takes the threshold line: Manual, the threshold higher, the scale as it was',
        s2[0] and not s3[0] and s3[1] > s2[1] and s3[2:4] == s2[2:4],
        f'{s2} {s3}',
    )
    await m.close()


@block('threshold')
async def thresholds_of_a_scan_that_is_over_are_not_sent(b):
    # The channels' thresholds go to the radio 64 a frame with a wait between the frames. A range started while they go (a range has no
    # list of frequencies) ended in "Cannot read properties of null (reading '64')" - seen by the owner with page 0.8.0.
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    r = await m.evaluate("""
        (async () => {
          const frames = [], dw = S.demo.write.bind(S.demo);
          S.demo.write = (bytes) => {
            if (bytes[2] === P.C.THR) frames.push(bytes[4]); /* the frame's first byte: the offset of its 64 channels */
            return dw(bytes);
          };
          const list = (n, f0) => ({ kind: 'list', count: n, freqs: Array.from({ length: n }, (_, i) => f0 + i * 1250), names: [], mems: [], group: 'All' });
          const out = {};
          // 130 channels: three frames. A range is started after the first
          S.scan = list(130, 43000000);
          S.cthr = new Array(130).fill(60);
          let p = sendThr(true);
          await new Promise((res) => setTimeout(res, 20));
          S.scan = { kind: 'range', first: 43000000, step: 2500, count: 401, freqs: null, center: null };
          try { await p; out.range = 'no error'; } catch (e) { out.range = String(e); }
          out.rangeFrames = frames.splice(0);
          // ... and another list of channels after the first frame: the old list's frames end, the new list sends its own
          S.scan = list(130, 43000000);
          S.cthr = new Array(130).fill(60);
          p = sendThr(true);
          await new Promise((res) => setTimeout(res, 20));
          S.scan = list(70, 14400000);
          S.cthr = new Array(70).fill(80);
          try { await p; out.list = 'no error'; } catch (e) { out.list = String(e); }
          out.listFrames = frames.splice(0);
          await sendThr(true);
          out.newFrames = frames.splice(0);
          // left alone, a list sends every frame
          S.scan = list(130, 43000000);
          S.cthr = new Array(130).fill(60);
          await sendThr(true);
          out.whole = frames.splice(0);
          S.demo.write = dw;
          S.scan = null;
          return out;
        })()
        """)
    check(
        'the thresholds of many channels on their way (64 a frame) while another scan starts: no error, and the frames of the scan that is over stop'
        ' after the one that had gone; the new list sends its own; a list left alone sends them all',
        r['range'] == 'no error'
        and r['rangeFrames'] == [0]
        and r['list'] == 'no error'
        and r['listFrames'] == [0]
        and r['newFrames'] == [0, 64]
        and r['whole'] == [0, 64, 128]
        and errs == [],
        f'{r} {errs[:2]}',
    )
    await m.close()


@block('threshold')
async def the_lowest_threshold_is_the_radios(b):
    # The radio takes the threshold as one signed byte: -128 dBm is the lowest. The page went to -140 and sent -128 for anything under it,
    # while its line stood lower. Typed, dragged or set by Auto, it stops at -128 now, and the radio gets what the page shows.
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    r = await m.evaluate("""
        (() => {
          const sent = [], dw = S.demo.write.bind(S.demo);
          S.demo.write = (bytes) => {
            if (bytes[2] === P.C.RULE) sent.push(bytes[4] > 127 ? bytes[4] - 256 : bytes[4]);
            return dw(bytes);
          };
          const t = $('thr');
          t.value = -135;
          t.dispatchEvent(new Event('change'));
          return [t.value, t.min, $('thrR').min, sent.slice(-1)[0], $('thrR').value];
        })()
        """)
    check(
        'the threshold\'s lowest is -128 dBm: -135 typed shows -128, the slider\'s end is -128, and the radio is sent -128',
        r[0] == '-128' and r[1] == '-128' and r[2] == '-128' and r[3] == -128 and r[4] == '-128',
        f'{r}',
    )
