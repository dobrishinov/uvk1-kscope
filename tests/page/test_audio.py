"""The page with its demo radio: audio."""

import struct

from common import URL, block, check, linked, settled, warmed

# what the page told the radio since the last look: the squelch, and the stream (rate, RAW, the FM receiver's speaker, on)
TOLD = """
(() => {
  const out = window.__told || [];
  window.__told = [];
  return out;
})()
"""
WATCH = """
(() => {
  window.__told = [];
  const w = kscope.demo.write.bind(kscope.demo);
  kscope.demo.write = (b) => {
    if (b[2] === 13) window.__told.push('sq ' + b[4]);
    if (b[2] === 23) window.__told.push('audio ' + (b[4] & 3) + (b[4] & 0x10 ? ' raw' : '') + (b[4] & 0x20 ? ' speaker' : '') + (b[4] & 0x40 ? ' on' : ''));
    return w(b);
  };
})()
"""
LOOK = """
(() => {
  const a = kscope.aud, p = kscope.player, el = (id) => document.getElementById(id), shown = (e) => e.offsetParent !== null;
  const rows = Object.fromEntries([...el('aStats').querySelectorAll('dt')].map((d) => [d.textContent, d.nextElementSibling.textContent]));
  return {
    snd: kscope.snd,
    rate: a ? a.rate : 0,
    taken: a ? a.clock.taken : 0,
    lost: a ? a.clock.lost : 0,
    playing: !!(p && p.on && p.ctx.state === 'running'),
    chip: shown(el('audChip')) ? el('audChip').textContent : null,
    chipClass: el('audChip').className,
    rows,
    bar: [shown(el('aVol')), shown(el('aRec'))],
    setOff: el('audSect').classList.contains('off') && el('aPath').inert && el('aRate').inert && el('aClean').disabled,
    sqOff: el('lsActs').classList.contains('sqoff') && el('sqm3').inert,
    sqWhy: el('lsActs').title,
    sqTip: el('lsActs').querySelector('.qm').dataset.tip,
    gate: kscope.gate,
    pcOff: el('snd').querySelector('[data-v=pc]').disabled,
    need: !el('audNeed').classList.contains('hidden')
  };
})()
"""
CHIP_HAS_RATE = "/kB\\/s/.test(document.getElementById('audChip').textContent)"


async def in_menu(m, selector):
    """A click on something in the settings (the menu opens for it and closes again)."""
    await m.click('#menuBtn')
    await m.click(selector)
    await m.keyboard.press('Escape')
    await settled(m)


@block('audio')
async def audio_out_to_the_computer(b):
    # Audio Out: Radio / Computer / Mute in the top bar, with the volume, the recording and the kB/s; the stream's settings and its
    # numbers in the settings, live only with Computer
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    await m.goto(URL)
    await settled(m)
    v0 = await m.evaluate(LOOK)
    where = await m.evaluate(
        "[!!document.querySelector('.top #snd'), !!document.querySelector('#menu #aPath') && !!document.querySelector('#menu #aRate') &&"
        " !!document.querySelector('#menu #aStats'), document.querySelector('.top #aoutL').getAttribute('aria-label'),"
        " document.getElementById('lsActs').closest('.card').querySelector('#snd'), document.getElementById('rxCard').textContent.includes('USB audio')]"
    )
    check(
        'Audio Out is in the top bar and the USB audio settings in the settings; the now card and the Receiver card are as they were (no Sound row, no'
        ' USB audio there)',
        where == [True, True, 'Audio Out', None, False],
        f'{where}',
    )
    ORDER = """
        (() => {
          const x = (i) => Math.round(document.getElementById(i).getBoundingClientRect().left);
          const icon = (sel) => { const u = document.querySelector(sel + ' use'); return u ? u.getAttribute('href') : ''; };
          const rec = document.getElementById('aRec');
          return [
            ['audChip', 'aRecG', 'aRec', 'aVolG', 'aVol', 'aoutL', 'snd', 'menuBtn'].map(x),
            [icon('#audChip'), icon('#aVolG .aout-l'), icon('#aoutL')],
            [rec.querySelector('.rectxt').textContent, [...rec.children].map((c) => c.className || c.id).join(' ')]
          ];
        })()
        """
    check(
        'no radio: Audio Out is on Radio; the volume, the recording and the numbers are not in the bar; the settings are pale and take no click',
        v0['snd'] == 'radio' and v0['setOff'] and not v0['pcOff'] and not v0['need'] and v0['chip'] is None and v0['bar'] == [False, False] and not v0['sqOff'],
        f'{v0}',
    )
    await m.click('#demoBtn')
    await linked(m)
    await m.evaluate(WATCH)
    await m.click('#go')
    await warmed(m)
    await m.evaluate('listenAt(43350000)')  # as a click on the spectrum there: a station of the demo
    await m.wait_for_function("kscope.state.mode === 'listen'")
    await m.evaluate(TOLD)
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function('kscope.aud && kscope.aud.clock.taken > 15000', timeout=15000)
    await m.wait_for_function(CHIP_HAS_RATE, timeout=15000)
    v = await m.evaluate(LOOK)
    told = await m.evaluate(TOLD)
    check(
        'Computer while it listens: the radio is told (squelch off, the stream on at 19.2 kHz), the sound comes and plays, nothing lost',
        told == ['sq 2', 'audio 1 on'] and v['rate'] == 19200 and v['lost'] == 0 and v['playing'],
        f'{told}; {v["taken"]} samples, lost {v["lost"]}, playing {v["playing"]}',
    )
    kbs = float(v['chip'].split('kB/s')[0])
    check(
        'the top bar now has the volume, the recording button and a short chip: the kB/s (33 at 19.2 kHz), green while nothing is lost',
        v['bar'] == [True, True] and 22 < kbs < 45 and v['chip'].strip().endswith('kB/s') and 'good' in v['chipClass'],
        f'{v["chip"]!r} ({v["chipClass"]})',
    )
    r = v['rows']
    check(
        'the settings have the numbers under short names: Sound, Data, Rate, Lost, Radio buffer, PC buffer',
        list(r) == ['Sound', 'Data', 'Rate', 'Lost', 'Radio buffer', 'PC buffer']
        and r['Sound'] == '19.2 kHz · STD'
        and r['Data'].endswith('kB/s')
        and r['Lost'].startswith('0 of ')
        and r['Radio buffer'].endswith('/ 446')
        and r['PC buffer'].endswith('ms'),
        f'{r}',
    )
    xs, icons, rec = await m.evaluate(ORDER)
    moved = await m.evaluate(
        "[!!document.querySelector('.wfnote #sweepInfo'), !document.querySelector('.top #sweepInfo, .top #chipSweep'), !document.getElementById('chipNoise')]"
    )
    check(
        'the bar holds only the sound\'s things, from the left: the kB/s with a USB plug, the button with REC in it, a speaker and the volume,'
        ' headphones and Audio Out\'s three choices, the settings; the sweep\'s numbers stand under the waterfall, and no noise chip is left',
        xs == sorted(xs)
        and len(set(xs)) == len(xs)
        and icons == ['#i-usb', '#i-vol', '#i-head']
        and rec == ['REC', 'recdot rectxt aRecT']
        and moved == [True, True, True],
        f'{xs} {icons} {rec}',
    )
    # the words on the middle of their bubbles in any font: trimmed to the capitals, 26 px high; the plug on the middle of its chip; in the
    # recording button the dot, REC and the time on one line
    MID = """
        (() => {
          const el = (id) => document.getElementById(id), mid = (e) => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; };
          const cs = (e) => getComputedStyle(e), chip = el('audChip'), a = chip;
          return {
            trim: [cs(el('audTxt')).textBoxTrim, cs(el('connText')).textBoxTrim, cs(el('aRec').querySelector('.rectxt')).textBoxTrim],
            h: [Math.round(chip.getBoundingClientRect().height * 10) / 10, cs(el('aRec').querySelector('.rectxt')).fontWeight],
            pad: Math.abs(parseFloat(cs(chip).paddingTop) - parseFloat(cs(chip).paddingBottom)),
            plug: Math.abs(mid(a.querySelector('svg')) - mid(a)),
            words: Math.abs(mid(el('audTxt')) - mid(a)),
            rec: [...el('aRec').children].filter((c) => c.offsetParent).map((c) => Math.round((mid(c) - mid(el('aRec'))) * 10) / 10),
            icons: [Math.abs(mid(el('aVolG').querySelector('svg')) - mid(el('aVol'))), Math.abs(mid(el('aoutL')) - mid(el('snd')))]
          };
        })()
        """
    await m.click('#aRec')
    await m.wait_for_function("document.getElementById('aRecT').textContent !== ''", timeout=5000)
    mid = await m.evaluate(MID)
    await m.click('#aRec')
    check(
        'the bubbles\' words are trimmed to their capitals (on the middle in any font) in bubbles 26 px high; the plug and the words on the middle of'
        ' the chip; recording, the dot, REC and the time on one line; the speaker and the headphones level with what they stand by',
        mid['trim'] == ['trim-both'] * 3
        and mid['h'] == [26, '500']
        and mid['pad'] < 0.05
        and mid['plug'] <= 0.5
        and mid['words'] <= 0.5
        and len(mid['rec']) == 3
        and all(abs(v) <= 0.5 for v in mid['rec'])
        and all(v <= 0.5 for v in mid['icons']),
        f'{mid}',
    )
    # the settings: a ? for Path, Rate and Voice filter, at the end of their rows in one line with the others
    await m.click('#menuBtn')
    QS = """
        (() => {
          const q = (sel) => document.querySelector(sel), right = (e) => Math.round(e.getBoundingClientRect().right);
          const row = (sel) => q(sel).closest('.mrow');
          const rows = { path: row('#aPath'), rate: row('#aRate'), clean: row('#aClean'), fm: row('#aFmPause'), pin: row('#pinNow') };
          const look = (r) => { const m = r.querySelector('.qm'); return m ? [right(m), (m.dataset.tip || '').length, r.lastElementChild === m] : null; };
          return Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, look(r)]));
        })()
        """
    qs = await m.evaluate(QS)
    await m.hover('#aRate ~ .qm')
    await settled(m)
    tip = await m.inner_text('#qtip') if await m.is_visible('#qtip') else ''
    await m.keyboard.press('Escape')
    await settled(m)
    check(
        '⚙ USB audio: Path, Rate and Voice filter each have a ? at the end of the row, in one line with the others; Rate\'s says what the three are for',
        all(qs[k] and qs[k][1] > 40 and qs[k][2] for k in ('path', 'rate', 'clean', 'fm'))
        and len({qs[k][0] for k in qs}) == 1
        and '19.2k' in tip
        and 'speech' in tip,
        f'{qs} {tip[:50]!r}',
    )
    check(
        'with Computer the settings are live; the Squelch row is live too and its ? says the page is the squelch now',
        not v['setOff'] and not v['sqOff'] and v['sqWhy'] == '' and 'this page is the squelch' in v['sqTip'],
        v['sqTip'],
    )
    # the squelch of the computer's sound: Auto on a station lets it through; on an empty frequency it closes; Open plays the noise; Off nothing
    GATE = '((v) => [kscope.gate, kscope.player.open, v < 0.02 ? 0 : v > 0.98 ? 1 : v])(kscope.player.gate.gain.value)'  # 0 closed, 1 open
    g_station = await m.evaluate(GATE)
    await m.evaluate('listenAt(43200000)')  # nothing there: the noise
    await m.wait_for_function(
        "kscope.state.mode === 'listen' && kscope.state.freq === 43200000 && kscope.state.level !== null && kscope.gate === false", timeout=8000
    )
    await m.wait_for_function('kscope.player.gate.gain.value < 0.02', timeout=5000)
    g_empty = await m.evaluate(GATE)
    lost_then = await m.evaluate('[kscope.aud.clock.taken > 0, kscope.aud.tLast > performance.now() - 700]')
    await m.click('#sqm3 button[data-v="1"]')
    await m.wait_for_function('kscope.player.gate.gain.value > 0.98', timeout=5000)
    g_open = await m.evaluate(GATE)
    await m.click('#sqm3 button[data-v="2"]')
    await m.wait_for_function('kscope.player.gate.gain.value < 0.02', timeout=5000)
    g_off = await m.evaluate(GATE)
    await m.click('#sqm3 button[data-v="0"]')
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43350000 && kscope.gate === true", timeout=8000)
    await m.wait_for_function('kscope.player.gate.gain.value > 0.98', timeout=5000)
    g_back = await m.evaluate(GATE)
    told_sq = await m.evaluate(TOLD)
    check(
        'the squelch of the sound on this computer: Auto plays the station and is silent on an empty frequency (the sound still comes); Open plays the'
        ' noise, Off nothing; the radio\'s own squelch stays off (its speaker is closed)',
        g_station == [True, True, 1]
        and g_empty == [False, False, 0]
        and lost_then == [True, True]
        and g_open == [True, True, 1]
        and g_off == [False, False, 0]
        and g_back == [True, True, 1]
        and all(x == 'sq 2' for x in told_sq if x.startswith('sq')),
        f'{g_station} {g_empty} {lost_then} {g_open} {g_off} {g_back} {told_sq}',
    )
    # from an empty frequency the radio carries on: nothing may be heard at that moment (0.15 s of the noise still waits in the player)
    await m.evaluate('listenAt(43200000)')
    await m.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43200000 && kscope.gate === false", timeout=8000)
    await m.wait_for_function('kscope.player.gate.gain.value < 0.02', timeout=5000)
    await m.click('#act button[data-v="1"]')  # Note it: the sweep does not stop again by itself
    await m.evaluate("""
        (() => {
          window.__leak = 0;
          window.__leakT = setInterval(() => {
            if (kscope.state.mode !== 'listen' && !kscope.state.fm) window.__leak = Math.max(window.__leak, kscope.player.gate.gain.value, kscope.gate ? 1 : 0);
          }, 5);
        })()
        """)
    await m.click('#resume')
    await m.wait_for_function("kscope.state.mode === 'range'", timeout=8000)
    await m.wait_for_timeout(600)  # time itself: the squelch must stay closed while what waited in the player runs out
    leak = await m.evaluate('clearInterval(window.__leakT), window.__leak')
    check(
        'Continue from an empty frequency: the squelch of the computer\'s sound stays closed while the radio sweeps - the noise that waited in the'
        ' player is not heard',
        leak < 0.05,
        f'the most the gate let through while sweeping: {leak}',
    )
    await m.click('#act button[data-v="0"]')
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_function("kscope.state.mode === 'listen' && kscope.state.freq === 43350000 && kscope.gate === true", timeout=8000)
    await m.evaluate(TOLD)
    # the voice filter: on for the main receiver while its box is ticked
    f0 = await m.evaluate('[kscope.player.clean, kscope.player.hp.frequency.value, kscope.player.lp1.frequency.value]')
    await in_menu(m, '#aClean')
    await m.wait_for_function('!kscope.player.clean && kscope.player.hp.frequency.value === 10 && kscope.player.lp1.frequency.value === 20000', timeout=5000)
    f1 = await m.evaluate('[kscope.player.clean, kscope.player.hp.frequency.value, kscope.player.lp1.frequency.value]')
    await in_menu(m, '#aClean')
    check('Voice filter: this computer passes 200 - 3400 Hz; unticked, everything', f0 == [True, 200, 3400] and f1 == [False, 10, 20000], f'{f0} {f1}')
    # the rate and the path
    await m.evaluate(TOLD)
    await in_menu(m, '#aRate button[data-v="0"]')
    await m.wait_for_function('kscope.aud && kscope.aud.rate === 9600 && kscope.aud.clock.taken > 3000', timeout=15000)
    told = await m.evaluate(TOLD)
    await in_menu(m, '#aPath button[data-v="1"]')
    await m.wait_for_function("kscope.aud && kscope.aud.raw && document.getElementById('aStats').textContent.includes('RAW')", timeout=15000)
    told += await m.evaluate(TOLD)
    v = await m.evaluate(LOOK)
    check(
        'Rate 9.6k, then Path RAW (in the settings): the radio is told each, the frames come at the new rate and say RAW',
        told == ['sq 2', 'audio 0 on', 'sq 2', 'audio 0 raw on'] and v['rate'] == 9600 and v['rows']['Sound'] == '9.6 kHz · RAW',
        f'{told}; {v["rows"]["Sound"]}',
    )
    # recording
    await m.wait_for_function(CHIP_HAS_RATE, timeout=15000)
    await m.click('#aRec')
    await m.wait_for_function("document.getElementById('aRec').classList.contains('on') && kscope.rec && kscope.rec.n > 9600", timeout=15000)
    shown = await m.evaluate("document.getElementById('aRecT').textContent")
    kept = await m.evaluate("[kscope.rec.blocks.length, kscope.rec.blocks[0].length, kscope.rec.blocks[0] instanceof Int16Array, kscope.rec.n]")
    async with m.expect_download() as dl:
        await m.click('#aRec')
    d = await dl.value
    data = open(await d.path(), 'rb').read()
    fmt = struct.unpack('<4sI4s4sIHHIIHH4sI', data[:44])
    check(
        'the recording button: the time runs beside it; again, and a WAV file comes: 16 bits, one channel, the radio\'s rate, named by the frequency;'
        ' kept meanwhile in blocks of a million samples (not an array a frame: an hour was 1.3 GB)',
        shown.startswith('0:0')
        and d.suggested_filename.startswith('kscope-433.500-')
        and d.suggested_filename.endswith('.wav')
        and fmt[0] == b'RIFF'
        and fmt[2] == b'WAVE'
        and fmt[5:7] == (1, 1)
        and fmt[7] == 9600
        and fmt[10] == 16
        and fmt[12] == len(data) - 44
        and len(data) - 44 >= 2 * 9600
        and kept[0] == 1
        and kept[1] == 1 << 20
        and kept[2] is True
        and len(data) - 44 >= 2 * kept[3]
        and not await m.evaluate("document.getElementById('aRec').classList.contains('on')"),
        f'{d.suggested_filename}; {len(data)} bytes, {fmt[7]} Hz; the time said {shown!r}',
    )
    peak = max(abs(struct.unpack_from('<h', data, 44 + 2 * i)[0]) for i in range(0, 4000))
    check('... and the sound is in it at full scale (the radio\'s 12 bits times 16)', 4000 < peak <= 32767, f'peak {peak}')
    # samples lost on the way are counted, and said
    await m.evaluate('kscope.demo.adrop = 0.25')
    await m.wait_for_function("kscope.aud.clock.lost > 0 && /lost/.test(document.getElementById('audChip').textContent)", timeout=15000)
    await m.evaluate('kscope.demo.adrop = 0')
    await m.wait_for_timeout(300)  # a loss is counted when the next frame comes: the last one, too
    await m.wait_for_function(
        "document.getElementById('audChip').textContent.replace(/ /g, '').includes(kscope.aud.clock.lost + 'lost') &&"
        " document.getElementById('aStats').textContent.replace(/ /g, '').includes(kscope.aud.clock.lost + 'of')",
        timeout=15000,
    )
    v = await m.evaluate(LOOK)
    check(
        'frames lost on the way: the samples are counted as lost; the chip says how many and is amber, the settings say of how many',
        v['lost'] > 0
        and v['lost'] % 36 == 0
        and 'bad' in v['chipClass']
        and 'lost' in v['chip']
        and v['rows']['Lost'].replace(' ', '').startswith(f'{v["lost"]}of'),
        f'{v["chip"]!r}; {v["rows"]["Lost"]}',
    )
    # Mute, then Radio
    await m.evaluate(TOLD)
    await m.click('#snd button[data-v="mute"]')
    await settled(m)
    t1 = await m.evaluate(TOLD)
    n1 = await m.evaluate('kscope.aud.clock.taken')
    await m.wait_for_timeout(600)  # time itself: nothing more may come
    v1 = await m.evaluate(LOOK)
    n2 = await m.evaluate('kscope.aud.clock.taken')
    await m.click('#snd button[data-v="radio"]')
    await settled(m)
    t2 = await m.evaluate(TOLD)
    v2 = await m.evaluate(LOOK)
    check(
        'Mute: the stream off and the radio\'s speaker closed, the bar back to the three choices, nothing plays; Radio: the squelch as chosen, the'
        ' speaker back',
        t1 == ['sq 2', 'audio 0 raw']
        and n2 == n1
        and v1['chip'] is None
        and v1['bar'] == [False, False]
        and not v1['playing']
        and v1['setOff']
        and v1['sqOff']
        and 'Mute' in v1['sqWhy']
        and t2 == ['sq 0', 'audio 0 raw speaker']
        and not v2['sqOff']
        and v2['sqWhy'] == '',
        f'{t1}, {n2 - n1} samples after; {t2}',
    )
    # nothing to hear: the sweep
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function('kscope.aud && kscope.aud.clock.taken > 2000', timeout=15000)
    await m.click('#act button[data-v="1"]')  # On a signal: Note it - or the sweep stops again at once, on the same station's next point
    await m.click('#resume')
    await m.wait_for_function("kscope.state.mode !== 'listen' && /no sound now/.test(document.getElementById('audChip').textContent)", timeout=15000)
    check('back in the sweep there is nothing to hear: the chip says "no sound now"', True, await m.evaluate("document.getElementById('audChip').textContent"))
    # an app that does not send the sound
    await m.evaluate("kscope.__demo = kscope.demo; kscope.demo = null; kscope.port = {}; kscope.info = { version: '0.1.8' }")
    await m.wait_for_function("document.getElementById('snd').querySelector('[data-v=pc]').disabled", timeout=5000)
    v = await m.evaluate(LOOK)
    hint = await m.evaluate("document.getElementById('aout').title")
    await m.evaluate("kscope.demo = kscope.__demo; kscope.port = null; kscope.info = { version: '0.1.9' }")
    check(
        'a radio with app 0.1.8: Computer cannot be chosen, and the page says Audio Out: Computer needs Radio App 1.0.0',
        v['pcOff'] and v['need'] and 'Radio App 1.0.0' in hint and '0.1.8' in hint,
        hint,
    )
    check('no page errors', not errs, '; '.join(errs[:2]))


@block('audio')
async def the_radio_goes_and_comes_back(b):
    # the radio away and back, a command lost, a stream nobody asked for: the page sees whether the radio did as told, and tells it again
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#go')
    await warmed(m)
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_function("kscope.state.mode === 'listen'")
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function('kscope.aud && kscope.aud.clock.taken > 15000', timeout=15000)
    await m.evaluate('kscope.demo.adrop = 0.3')
    await m.wait_for_function('kscope.aud.clock.lost > 0', timeout=15000)
    # the radio goes (Stop demo) and comes back (a new demo radio, which knows nothing): Audio Out is still Computer
    await m.click('#demoBtn')
    await m.wait_for_function("!kscope.demo && document.getElementById('audChip').textContent === 'no radio'", timeout=5000)
    gone = await m.evaluate("[kscope.snd, document.querySelector('#snd button.on').dataset.v]")
    await m.click('#demoBtn')
    await linked(m)
    await m.evaluate(WATCH)
    await m.click('#go')
    await warmed(m)
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_function("kscope.state.mode === 'listen' && kscope.aud && kscope.aud.clock.taken > 15000", timeout=20000)
    await m.wait_for_function(CHIP_HAS_RATE, timeout=15000)
    v = await m.evaluate(LOOK)
    check(
        'the radio away and back with Audio Out on Computer: it stays on Computer, the new radio is told, the sound comes again, and the count is'
        ' new (what was lost before is not shown)',
        gone == ['pc', 'pc'] and v['snd'] == 'pc' and v['playing'] and v['lost'] == 0 and 'good' in v['chipClass'] and v['rows']['Lost'].startswith('0 of'),
        f'{gone}; {v["chip"]!r}; lost {v["lost"]}',
    )
    # the radio forgot (its app started again, or the command never arrived): the sound should come and does not
    await m.evaluate('kscope.demo.acfg = 0; window.__told = []')
    await m.wait_for_function("(window.__told || []).includes('audio 1 on')", timeout=12000)
    n0 = await m.evaluate('kscope.aud.clock.taken')
    await m.wait_for_function(f'kscope.aud.clock.taken > {n0} + 5000 || (kscope.aud.clock.taken < {n0} && kscope.aud.clock.taken > 5000)', timeout=15000)
    told = await m.evaluate(TOLD)
    check(
        'the radio forgot the stream while the page plays: within seconds the page tells it again and the sound is back',
        'audio 1 on' in told and 'sq 2' in told,
        f'{told}',
    )
    # the radio's app left and started again (EXIT on the radio, then KScope again): it knows nothing and says it is idle. The page starts the
    # scan again - and tells it where the sound goes first, or the radio would play on its speaker until the page noticed
    await m.evaluate("""
        (() => {
          window.__order = [];
          const w = kscope.demo.write.bind(kscope.demo);
          kscope.demo.write = (b) => {
            if (b[2] === 13) window.__order.push('sq ' + b[4]);
            if (b[2] === 23) window.__order.push('audio' + (b[4] & 0x40 ? ' on' : ''));
            if (b[2] === 2) window.__order.push('range');
            return w(b);
          };
          const d = kscope.demo;
          d.mode = 0; d.listen = null; d.acfg = 0; d.paused = 0;
          d.state();
        })()
        """)
    await m.wait_for_function("window.__order.includes('range')", timeout=8000)
    order = await m.evaluate('window.__order.slice()')
    check(
        'the radio\'s app started again while Audio Out is Computer: the page tells it squelch off and the stream on before it starts the scan again',
        'sq 2' in order and 'audio on' in order and order.index('sq 2') < order.index('range') and order.index('audio on') < order.index('range'),
        f'{order}',
    )
    # the same while the scan is paused: the page does not start anything by itself; at Start the new app is told first
    await m.wait_for_function("kscope.state.mode === 'range' && !kscope.learning", timeout=20000)
    await m.click('#go')
    await m.wait_for_function('kscope.state.paused', timeout=5000)
    await m.evaluate("""
        (() => {
          window.__order = [];
          const d = kscope.demo;
          d.mode = 0; d.listen = null; d.acfg = 0; d.paused = 0;
          d.state();
        })()
        """)
    await m.wait_for_function("kscope.state.mode === 'idle'", timeout=5000)
    await m.wait_for_timeout(700)  # time itself: nothing may start by itself
    alone = await m.evaluate('window.__order.slice()')
    await m.click('#go')
    await m.wait_for_function("window.__order.includes('range')", timeout=8000)
    order2 = await m.evaluate('window.__order.slice()')
    check(
        'the radio\'s app started again while the scan was paused: nothing starts by itself; at Start the page tells it squelch off and the stream'
        ' on before the scan (it knows nothing of Audio Out)',
        'range' not in alone
        and 'sq 2' in order2
        and 'audio on' in order2
        and order2.index('sq 2') < order2.index('range')
        and order2.index('audio on') < order2.index('range'),
        f'{alone} then {order2}',
    )
    # the other way: the radio streams and the page did not ask (the page was loaded again while it streamed)
    await m.click('#snd button[data-v="radio"]')
    await settled(m)
    await m.evaluate('kscope.demo.acfg = 0x41; window.__told = []')
    await m.wait_for_function("(window.__told || []).includes('audio 1 speaker')", timeout=12000)
    n1 = await m.evaluate('kscope.aud.clock.taken')
    await m.wait_for_timeout(700)  # time itself: nothing more may come
    check(
        'a stream nobody asked for (Audio Out is Radio): the page turns it off',
        await m.evaluate('kscope.aud.clock.taken') == n1 and not await m.evaluate('kscope.demo.acfg & 0x40'),
    )


@block('audio', 'fm')
async def fm_receiver_to_the_computer_and_what_is_kept(b):
    # the FM receiver plays beside the sweep: its sound streams while the radio sweeps; the settings are kept, where the sound goes is not
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.evaluate(WATCH)
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#go')
    await warmed(m)
    await m.evaluate("kscope.demo.write(KScopeProtocol.cmd.fm(1001))")
    await m.wait_for_function('kscope.state.fm === 1001', timeout=15000)
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function('kscope.aud && kscope.aud.clock.taken > 15000', timeout=15000)
    s0 = await m.evaluate('kscope.sweeps')
    await m.wait_for_function(f'kscope.sweeps >= {s0} + 2', timeout=15000)
    await m.wait_for_function(CHIP_HAS_RATE, timeout=15000)
    v = await m.evaluate(LOOK)
    clean = await m.evaluate("[document.getElementById('aClean').checked, kscope.player.clean]")
    check(
        'the FM receiver beside a sweep: its sound comes to the computer while the sweep goes on; the voice filter stands aside for it (music)',
        v['lost'] == 0
        and v['playing']
        and await m.evaluate("kscope.state.mode") == 'range'
        and v['rows']['Sound'].startswith('19.2 kHz')
        and clean == [True, False],
        f'{v["chip"]!r}; the box and the filter: {clean}',
    )
    # ⚙ Pause sweep for FM in Audio: the card shows Audio while the FM radio plays - the sweep stands, and says why; RF starts it again
    SW = """
        (() => {
          const el = (id) => document.getElementById(id), n = el('ll').querySelector('.avnote');
          return {
            paused: !!kscope.state.paused, radio: !!kscope.demo.paused, fm: kscope.state.fm, note: n ? n.textContent : '',
            amber: n ? getComputedStyle(n).color : '', chip: el('sweepInfo').textContent, go: el('go').textContent.trim(), by: !!kscope.avPaused,
            sound: performance.now() - kscope.aud.tLast < 500
          };
        })()
        """
    chip_run = await m.evaluate("document.getElementById('sweepInfo').textContent")
    await m.click('#specView button[data-v="audio"]')
    await m.wait_for_function('kscope.state.paused && kscope.avPaused', timeout=5000)
    await settled(m)
    a1 = await m.evaluate(SW)
    sw0 = await m.evaluate('kscope.sweeps')
    await m.wait_for_timeout(900)  # time itself: no sweep may end while it stands, and the sound must go on
    a1b = await m.evaluate('[kscope.sweeps, performance.now() - kscope.aud.tLast < 500]')
    check(
        '⚙ Pause sweep for FM in Audio (ticked by default): with Audio chosen while the FM radio plays the sweep stands and the FM radio plays on; the'
        ' top card says "sweep paused for the Audio view" in amber, the sweep chip says so too, Start reads Resume',
        a1['paused']
        and a1['radio']
        and a1['fm'] == 1001
        and a1['note'] == 'sweep paused for the Audio view'
        and a1['amber'] == 'rgb(240, 160, 48)'
        and a1['chip'] == 'sweep paused · Audio view'
        and a1['go'] == 'Resume'
        and a1b == [sw0, True],
        f'{a1} {a1b}',
    )
    await m.click('#specView button[data-v="rf"]')
    await m.wait_for_function('!kscope.state.paused && !kscope.avPaused', timeout=5000)
    await m.wait_for_function(f'kscope.sweeps > {sw0}', timeout=10000)
    a2 = await m.evaluate(SW)
    check(
        'back on RF the sweep runs again by itself, and the card and the chip say the usual',
        not a2['paused'] and a2['note'] == '' and 'points' in a2['chip'],
        f'{a2}',
    )
    # a pause of the user's own is not undone by the view; a Resume pressed while the view holds the sweep is kept while the view lasts
    await m.click('#go')
    await m.wait_for_function('kscope.state.paused', timeout=5000)
    await m.click('#specView button[data-v="audio"]')
    await settled(m)
    await m.click('#specView button[data-v="rf"]')
    await settled(m)
    await m.wait_for_timeout(500)  # time itself: nothing may resume
    own = await m.evaluate(SW)
    await m.click('#go')
    await m.wait_for_function('!kscope.state.paused', timeout=5000)
    await m.click('#specView button[data-v="audio"]')
    await m.wait_for_function('kscope.state.paused && kscope.avPaused', timeout=5000)
    await m.click('#go')
    await m.wait_for_function('!kscope.state.paused', timeout=5000)
    await m.wait_for_timeout(1900)  # time itself: it must not be paused again while this view lasts
    kept_on = await m.evaluate(SW)
    await m.click('#specView button[data-v="rf"]')
    await settled(m)
    await m.click('#specView button[data-v="audio"]')
    await m.wait_for_function('kscope.state.paused && kscope.avPaused', timeout=5000)
    again = await m.evaluate(SW)
    await in_menu(m, '#aFmPause')
    await m.wait_for_function('!kscope.state.paused && !kscope.avPaused', timeout=5000)
    await m.wait_for_timeout(1900)  # time itself: unticked, Audio leaves the sweep alone
    unticked = await m.evaluate(SW)
    await in_menu(m, '#aFmPause')
    await m.wait_for_function('kscope.state.paused && kscope.avPaused', timeout=5000)
    await m.click('#specView button[data-v="rf"]')
    await m.wait_for_function('!kscope.state.paused', timeout=5000)
    check(
        'your own Pause is not undone by leaving Audio; Resume pressed while Audio holds the sweep keeps it running while that view lasts (the next'
        ' time it is held again); unticked, the sweep is left alone',
        own['paused'] and not own['by'] and not kept_on['paused'] and not kept_on['by'] and again['paused'] and again['by'] and not unticked['paused'],
        f'own {own["paused"]}/{own["by"]}; resumed {kept_on["paused"]}; again {again["paused"]}; unticked {unticked["paused"]}',
    )
    # Mute while the FM receiver plays, and a station started while Mute: the radio is told to keep it off its speaker
    await m.click('#snd button[data-v="mute"]')
    await settled(m)
    await m.evaluate(TOLD)
    await m.evaluate("kscope.demo.write(KScopeProtocol.cmd.fm(1045))")
    await m.wait_for_function("(window.__told || []).some((x) => x.startsWith('audio'))", timeout=5000)
    told = await m.evaluate(TOLD)
    check(
        'Mute, and another FM station starts: the radio is told again (its FM receiver opens its speaker by itself)',
        'audio 1' in told and 'sq 2' in told,
        f'{told}',
    )
    # kept: the rate, the path, the volume, the voice filter; not where the sound goes
    await m.click('#snd button[data-v="pc"]')  # the settings take clicks only with Computer
    await settled(m)
    await in_menu(m, '#aRate button[data-v="2"]')
    await in_menu(m, '#aPath button[data-v="1"]')
    await in_menu(m, '#aClean')
    await m.evaluate("(() => { const v = document.getElementById('aVol'); v.value = 80; v.dispatchEvent(new Event('input')); })()")
    await settled(m)
    await m.wait_for_function("(JSON.parse(localStorage.getItem('kscope-settings-v1') || '{}')).aVol === '80'", timeout=5000)
    await m.reload()
    await settled(m)
    k = await m.evaluate(
        "[document.querySelector('#aRate button.on').dataset.v, document.querySelector('#aPath button.on').dataset.v, document.getElementById('aVol').value,"
        " document.getElementById('aClean').checked, kscope.snd, document.querySelector('#snd button.on').dataset.v]"
    )
    check(
        'after a reload: Rate 38.4k, Path RAW, the volume and the voice filter are kept; Audio Out starts on Radio (a page may not play before a click)',
        k == ['2', '1', '80', False, 'radio', 'radio'],
        f'{k}',
    )


@block('audio', 'layout', 'phone')
async def audio_out_fits_the_top_bar(b):
    # the top bar with Audio Out on Computer (the widest it gets): one row on a computer, nothing off the side at any width
    out = []
    ok = True
    for w, h in ((1440, 900), (1180, 800), (960, 800), (390, 800), (340, 700)):
        m = await (await b.new_context(viewport=dict(width=w, height=h))).new_page()
        await m.goto(URL)
        await m.click('#demoBtn')
        await linked(m)
        await m.click('#go')
        await warmed(m)
        await m.evaluate('listenAt(43350000)')
        await m.wait_for_function("kscope.state.mode === 'listen'")
        await m.click('#snd button[data-v="pc"]')
        await m.wait_for_function(CHIP_HAS_RATE, timeout=15000)
        r = await m.evaluate("""
            (() => {
              const top = document.querySelector('.top').getBoundingClientRect(),
                kids = ['snd', 'aVol', 'aRec', 'audChip', 'menuBtn'].map((i) => document.getElementById(i).getBoundingClientRect());
              // no two of them over each other; all inside the window
              let clash = 0;
              for (let i = 0; i < kids.length; i++)
                for (let j = i + 1; j < kids.length; j++) {
                  const a = kids[i], c = kids[j];
                  if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) clash++;
                }
              const inside = kids.every((k) => k.width > 20 && k.right <= innerWidth + 1);
              return [document.documentElement.scrollWidth, innerWidth, Math.round(top.height), clash, inside];
            })()
            """)
        # the most it ever holds: a real radio's texts, lost samples in the chip, a recording's time
        await m.click('#aRec')
        worst = await m.evaluate("""
            (() => {
              clearInterval(kscope.audT);
              document.getElementById('connText').textContent = 'Radio App 1.0.2 · connected';
              document.getElementById('demoBtn').textContent = 'Disconnect';
              document.getElementById('audTxt').textContent = '66.1 kB/s · 12 345 lost';
              document.getElementById('aRecT').textContent = '59:59';
              const ids = ['connect', 'demoBtn', 'snd', 'aVol', 'aRec', 'audChip', 'menuBtn'],
                kids = ids.map((i) => document.getElementById(i).getBoundingClientRect());
              let clash = 0;
              for (let i = 0; i < kids.length; i++)
                for (let j = i + 1; j < kids.length; j++) {
                  const a = kids[i], c = kids[j];
                  if (!a.width || !c.width) continue;
                  if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) clash++;
                }
              const dot = document.querySelector('#aRec .recdot').getBoundingClientRect();
              const named = document.getElementById('aoutL').offsetParent !== null; /* the headphones before Audio Out */
              return [document.documentElement.scrollWidth - innerWidth, clash, Math.round(dot.width), named];
            })()
            """)
        lines = await m.evaluate("[...document.querySelectorAll('#aout .aout-g')].filter((g) => g.offsetWidth).map((g) => getComputedStyle(g, '::before').display !== 'none')")
        if w > 900:
            ok = ok and lines[0] == (w > 1240)  # the chips on a row of their own: no line before REC (seen by the owner)
        out.append(f'{w} px: {r} {worst} lines {lines}')
        ok = ok and r[0] <= r[1] and r[3] == 0 and r[4] and (r[2] == 56 if w > 1240 else 56 < r[2] <= 110 if w > 900 else True)
        ok = ok and worst[0] <= 0 and worst[1] == 0 and worst[2] == 10 and (worst[3] if w > 900 else True)
        await m.close()
    check(
        'Audio Out on Computer in the top bar: one row of 56 px on a computer, two from 901 to 1240 px (1.0.2: the kB/s and the battery on the second), a row of its own on a phone; nothing overlaps or runs off the side, also with a'
        ' real radio\'s texts, lost samples and a recording; the headphones stand before it on a computer; the line before REC only where the chips are beside it',
        ok,
        '; '.join(out),
    )
    # a phone with no radio: nothing to hear, so Audio Out is not there and the bar stays one row; with a radio it is
    m = await (await b.new_context(viewport=dict(width=390, height=800))).new_page()
    await m.goto(URL)
    await settled(m)
    LOOK_BAR = "[getComputedStyle(document.getElementById('aout')).display, Math.round(document.querySelector('.top').getBoundingClientRect().height)]"
    n0 = await m.evaluate(LOOK_BAR)
    await m.click('#demoBtn')
    await linked(m)
    n1 = await m.evaluate(LOOK_BAR)
    check(
        'a phone with no radio: Audio Out is not shown and the top bar is one row; with a radio it is there',
        n0[0] == 'none' and n0[1] <= 60 and n1[0] != 'none',
        f'{n0} {n1}',
    )
    await m.close()


@block('audio', 'layout')
async def rf_or_audio_in_the_spectrum_card(b):
    # RF | Audio beside the card's title: the sound's own spectrum and waterfall over the band's, only while the sound comes to this computer
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#go')
    await warmed(m)
    VIEW = """
        (() => {
          const el = (id) => document.getElementById(id), sv = el('specView'), a = sv.querySelector('[data-v=audio]'), shown = (e) => e.offsetParent !== null;
          const cs = getComputedStyle(a);
          const t = el('specTitle').getBoundingClientRect(), s = sv.getBoundingClientRect();
          return {
            on: kscope.av.on,
            pick: sv.querySelector('.on').dataset.v,
            dis: a.classList.contains('off') && a.getAttribute('aria-disabled') === 'true',
            why: a.dataset.tip || '',
            pale: Number(cs.opacity) < 0.5 && cs.cursor === 'not-allowed',
            beside: s.left > t.right && s.left - t.right < 30 && Math.abs(s.top + s.height / 2 - t.top - t.height / 2) < 6,
            canv: [shown(el('aspec')), shown(el('awf'))],
            sub: shown(el('subA')) ? el('subA').textContent : null,
            rf: shown(el('sub')),
            hint: shown(el('hintA'))
          };
        })()
        """
    v0 = await m.evaluate(VIEW)
    await m.hover('#specView button[data-v="audio"]')
    await settled(m)
    tip0 = await m.inner_text('#qtip') if await m.is_visible('#qtip') else ''
    off = await m.locator('#specView button[data-v="audio"]').bounding_box()
    await m.mouse.click(off['x'] + off['width'] / 2, off['y'] + off['height'] / 2)  # as a hand does: the test's own click waits for it to be enabled
    await settled(m)
    v0b = await m.evaluate(VIEW)
    await m.mouse.move(700, 700)
    check(
        'RF | Audio stands beside the card\'s title; with Audio Out on Radio the picture is the band\'s (RF) and Audio is plainly off: pale, a'
        ' not-allowed pointer, a tip at once that says "disabled" and why, and a click does nothing',
        v0['beside']
        and v0['pick'] == 'rf'
        and v0['dis']
        and v0['pale']
        and 'disabled' in tip0
        and 'Audio Out: Computer' in tip0
        and v0['canv'] == [False, False]
        and v0['rf']
        and not v0b['on']
        and v0b['pick'] == 'rf',
        f'{v0} {tip0!r}',
    )
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_function("kscope.state.mode === 'listen'")
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function(CHIP_HAS_RATE, timeout=15000)
    rf_before = await m.evaluate("spec.toDataURL().length")
    # the sound is taken for the view while RF is shown: its waterfall is there the moment Audio is chosen
    await m.wait_for_function('!kscope.av.on && kscope.av.rows.length >= 15', timeout=15000)
    await m.click('#specView button[data-v="audio"]')
    kept = await m.evaluate("""
        (() => {
          const d = awf.getContext('2d').getImageData(Math.round(awf.width / 2), Math.round((awf.height * 8) / 180), 1, 1).data;
          return [kscope.av.on, kscope.av.rows.length, d[0] + d[1] + d[2] > 150];
        })()
        """)
    check(
        'while RF is shown the sound\'s waterfall goes on underneath: chosen after a second and a half, Audio has those rows at once, and drawn',
        kept[0] and kept[1] >= 15 and kept[2],
        f'{kept}',
    )
    await m.wait_for_function('kscope.av.on && kscope.av.db && kscope.av.rows.length >= 20', timeout=15000)
    PEAK = """
        (() => {
          const v = kscope.av, hz = kscope.aud.rate / 1024, at = (f) => Math.max(...[-1, 0, 1].map((d) => v.db[Math.round(f / hz) + d]));
          const noise = [3000, 4000, 5000, 6000].map(at).reduce((a, b) => a + b) / 4;
          // the waterfall's picture: in the newest row the tones are the strong colour (red), the noise between them is not
          const g = v.off.getContext('2d'), px = (f) => g.getImageData(Math.round(f / hz), 0, 1, 1).data[0]; /* red: the strong end of the colours */
          const box = (c) => { const r = c.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
          return { tone: Math.round(Math.max(at(800), at(1000))), noise: Math.round(noise), rows: v.rows.length,
            wf: [Math.max(px(800), px(1000)), Math.max(px(4000), px(5000))],
            same: [String(box(aspec)) === String(box(spec)), String(box(awf)) === String(box(wf))],
            px: [aspec.width === spec.width, awf.height === wf.height] };
        })()
        """
    v1 = await m.evaluate(VIEW)
    p1 = await m.evaluate(PEAK)
    check(
        'with Computer, Audio: the sound\'s spectrum and waterfall lie over the band\'s, the same size; the header says what it is (0 - 9.6 kHz at 19.2 kHz)',
        v1['on']
        and v1['pick'] == 'audio'
        and not v1['dis']
        and v1['canv'] == [True, True]
        and p1['same'] == [True, True]
        and p1['px'] == [True, True]
        and not v1['rf']
        and '0 - 9.6 kHz' in (v1['sub'] or '')
        and v1['hint'],
        f'{v1} {p1}',
    )
    check(
        'the station\'s tones (800 and 1000 Hz, half of full scale: about -12 dB) stand 30 dB and more over the rest, and are the bright columns of the'
        ' waterfall\'s newest row',
        -20 < p1['tone'] < -8 and p1['tone'] - p1['noise'] > 30 and p1['wf'][0] > 200 and p1['wf'][1] < 150,
        f'{p1}',
    )
    # the mouse: a reading in Hz and dB; the dB scale dragged and put back; the band's picture underneath untouched by it
    bx = await m.locator('#aspec').bounding_box()
    await m.mouse.move(bx['x'] + 44 + (bx['width'] - 52) * 1000 / 9600, bx['y'] + 150)
    tip = await m.evaluate("document.getElementById('tip').textContent")
    await m.mouse.move(bx['x'] + 20, bx['y'] + 150)
    tip2 = await m.evaluate("document.getElementById('tip').textContent")
    s0 = await m.evaluate('[kscope.av.lo, kscope.av.hi, kscope.ylo, kscope.yhi]')
    await m.mouse.down()
    await m.mouse.move(bx['x'] + 20, bx['y'] + 190, steps=4)
    await m.mouse.up()
    s1 = await m.evaluate('[kscope.av.lo, kscope.av.hi, kscope.ylo, kscope.yhi]')
    await m.dblclick('#aspec', position=dict(x=20, y=150))
    s2 = await m.evaluate('[kscope.av.lo, kscope.av.hi, kscope.ylo, kscope.yhi]')
    hz = int(''.join(ch for ch in tip.split('Hz')[0] if ch.isdigit()))
    check(
        'the pointer reads Hz and dB there; its dB scale is dragged and a double click puts it back; the band\'s own scale is not touched',
        950 < hz < 1050
        and 'dB' in tip
        and 'dB scale' in tip2
        and s1[0] > s0[0]
        and s1[1] - s1[0] == s0[1] - s0[0]
        and s2[:2] == [-110, -20]
        and s1[2:] == s0[2:] == s2[2:],
        f'{tip!r} {tip2!r} {s0} {s1} {s2}',
    )
    # no sound for a while (the sweep goes on): the waterfall keeps time - empty rows on top, what was heard slides down under them
    ROWS = """
        (() => {
          const r = kscope.av.rows, g = kscope.av.off.getContext('2d'), top = Array.from(g.getImageData(100, 0, 1, 1).data.slice(0, 3));
          return { n: r.length, empty: r.findIndex((x) => x), heard: r.some((x) => x), top: top.join() };
        })()
        """
    await m.click('#act button[data-v="1"]')  # Note it: back in the sweep nothing stops, so no sound comes
    # how the line and the words are drawn from here on, 25 times a second for two seconds (their opacity, as the drawing sets it)
    await m.evaluate("""
        (() => {
          window.__fade = [];
          const t0 = performance.now(), iv = setInterval(() => {
            __fade.push([kscope.av.lineA, kscope.av.msgA]);
            if (performance.now() - t0 > 2000) clearInterval(iv);
          }, 40);
        })()
        """)
    await m.click('#resume')
    await m.wait_for_function("kscope.state.mode !== 'listen' && kscope.av.rows.length && kscope.av.rows[0] === null", timeout=15000)
    await m.wait_for_timeout(1200)  # the check is about time: a row every tenth of a second
    q1 = await m.evaluate(ROWS)
    await m.wait_for_function('__fade.length >= 40 && kscope.av.msgA === 1', timeout=5000)
    fd = await m.evaluate('__fade')
    line, words = [x[0] for x in fd], [x[1] for x in fd]
    part_l, part_w = sorted({round(x, 2) for x in line if 0 < x < 1}), sorted({round(x, 2) for x in words if 0 < x < 1})
    check(
        'the sound stops (Smooth animation on): the line fades out over half a second, not at once, and only when it is gone do the words "no sound'
        ' now" come up, fading in',
        line[0] == 1
        and line[-1] == 0
        and len(part_l) >= 3
        and words[-1] == 1
        and len(part_w) >= 2
        and all(w == 0 for x, w in zip(line, words) if x > 0)
        and all(b <= a + 1e-9 for a, b in zip(line, line[1:])),
        f'the line {part_l[::-1]}, the words {part_w}',
    )
    # ⚙ while no sound comes: its one long line ("none: the radio sends ...") wraps, and the menu keeps its width and its place
    await m.click('#menuBtn')
    await settled(m)
    mn = await m.evaluate("""
        (() => {
          const menu = document.getElementById('menu'), b = menu.getBoundingClientRect();
          const past = (e) => e.offsetParent && e.getBoundingClientRect().right > b.right + 0.5;
          const over = Array.from(menu.querySelectorAll('*')).filter(past).map((e) => e.id || e.className);
          const dd = document.querySelector('#aStats dd');
          return { w: Math.round(b.width), right: Math.round(b.right), win: innerWidth, scroll: menu.scrollWidth - menu.clientWidth, over: over.slice(0, 4),
            data: document.getElementById('aStats').innerText.replace(/\\s+/g, ' '), lines: Math.round(dd.getBoundingClientRect().height) };
        })()
        """)
    await m.keyboard.press('Escape')
    await settled(m)
    check(
        'the settings while no sound comes: the long line of the sound\'s numbers wraps (two lines), nothing in the menu runs past its right edge, the'
        ' menu is as wide as ever and inside the window',
        mn['w'] == 316 and mn['right'] <= mn['win'] and mn['scroll'] <= 0 and mn['over'] == [] and 'none: the radio sends' in mn['data'] and mn['lines'] > 24,
        f'{mn}',
    )
    await m.click('#freeze')
    q2 = await m.evaluate(ROWS)
    await m.wait_for_timeout(600)
    q3 = await m.evaluate(ROWS)
    await m.click('#freeze')
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_function("kscope.state.mode === 'listen' && kscope.av.rows[0] !== null && kscope.av.rows[0] !== undefined", timeout=15000)
    q4 = await m.evaluate(ROWS)
    await m.click('#act button[data-v="0"]')
    check(
        'no sound (the sweep goes on): the sound\'s waterfall keeps time - an empty row every tenth of a second on top (the picture\'s ground), what was'
        ' heard sliding down under them; a paused picture stands; the sound again: its rows on top of the empty ones',
        q1['empty'] >= 8 and q1['heard'] and q1['top'] == '27,36,39' and q3['empty'] == q2['empty'] and q4['empty'] == 0 and q4['top'] != '27,36,39',
        f'{q1} | paused {q2["empty"]} -> {q3["empty"]} | the sound again {q4}',
    )
    # another rate: another scale; then away from Computer: back to RF by itself, the band's picture there again
    await in_menu(m, '#aRate button[data-v="2"]')
    await m.wait_for_function(
        "kscope.aud && kscope.aud.rate === 38400 && kscope.av.db && /19.2 kHz/.test(document.getElementById('subA').textContent)", timeout=15000
    )
    p2 = await m.evaluate(PEAK)
    await m.click('#snd button[data-v="radio"]')
    await settled(m)
    v2 = await m.evaluate(VIEW)
    await m.wait_for_function('kscope.av.rows.length === 0', timeout=5000)  # no sound to come: the old picture goes
    gone_rows = await m.evaluate('kscope.av.rows.length')
    await m.wait_for_function("kscope.state.mode === 'listen'")
    rf_after = await m.evaluate("spec.toDataURL().length")
    check(
        'at 38.4 kHz the same tones are found on a scale to 19.2 kHz; with Audio Out back on Radio the card is RF again by itself and the band\'s picture'
        ' is drawn',
        -20 < p2['tone'] < -8
        and p2['tone'] - p2['noise'] > 30
        and not v2['on']
        and v2['pick'] == 'rf'
        and v2['dis']
        and v2['canv'] == [False, False]
        and v2['rf']
        and rf_before > 5000
        and rf_after > 5000
        and gone_rows == 0,
        f'{p2} {v2} {rf_before} {rf_after} rows {gone_rows}',
    )
    check('no page errors with the Audio view', not errs, f'{errs}')
    await m.close()


@block('audio', 'fm')
async def smooth_starts_stops_and_the_fm_chip_to_the_main_receiver(b):
    # 0.8.0: nothing starts or stops at once. The radio (app 0.2.1) marks the first frame after its stream started again; the player fades
    # out what came before it and fades in what comes after, and the voice filter changes there (the FM chip has none, the main receiver has).
    # Radio or Mute fades the sound out before the player stops.
    m = await (await b.new_context(viewport=dict(width=1440, height=1000))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#go')
    await warmed(m)
    await m.evaluate("kscope.demo.write(KScopeProtocol.cmd.fm(1001))")
    await m.wait_for_function('kscope.state.fm === 1001', timeout=15000)
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function('kscope.player && kscope.player.on && kscope.player.fill > 0.1', timeout=15000)
    await m.evaluate("""
        (() => {
          const p = kscope.player, sp = p.spliced.bind(p);
          window.__sp = [];
          p.spliced = () => { window.__sp.push([p.cleanWant, p.clean]); sp(); window.__sp.at(-1).push(p.clean); };
          window.__marks = 0;
          const pu = p.push.bind(p);
          p.push = (s, splice) => { if (splice) window.__marks++; pu(s, splice); };
        })()
        """)
    c0 = await m.evaluate('kscope.player.clean')
    await m.evaluate("document.querySelector('#fmSnd button[data-v=\"main\"]').click()")  # FM radio: Main receiver (the FM card's choice)
    await m.wait_for_function("kscope.state.mode === 'listen' && !kscope.state.fm && window.__sp.length > 0", timeout=15000)
    sp = await m.evaluate('[window.__marks, window.__sp, kscope.player.clean]')
    check(
        'the FM chip, then the main receiver: the radio\'s mark reaches the player, which tells back when it plays the splice; the voice filter'
        ' changes there (off for the FM chip, on for the main receiver), not when the state came',
        c0 is False and sp[0] >= 1 and sp[1][0] == [True, False, True] and sp[2] is True,
        f'marks {sp[0]}; at the splice (wanted, was, then): {sp[1]}',
    )
    await m.click('#snd button[data-v="radio"]')
    st = await m.evaluate(
        "new Promise((res) => { const p = kscope.player, a = [p.master.gain.value]; setTimeout(() => { a.push(p.master.gain.value, p.ctx.state); res(a); },"
        " 200); })"
    )
    check('Radio: the computer\'s sound fades out (20 ms), then the player stops', st[1] == 0 and st[2] == 'suspended', f'{st}')
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function("kscope.player.on && kscope.player.ctx.state === 'running' && kscope.player.master.gain.value === 1", timeout=5000)
    check('Computer again: the player runs, from silence (its worklet fades the sound in)', True)
