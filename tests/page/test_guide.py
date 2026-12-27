"""The page with its demo radio: the guide."""

from common import block, check, linked, settled, URL

OPEN = "!!document.querySelector('.kg-back')"
SUBJECTS = "globalThis.KScopeGuide.map((g) => g.id)"


@block('guide')
async def guide_opens_reads_finds_and_closes(b):
    m = await (await b.new_context(viewport=dict(width=1280, height=860))).new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    m.on('console', lambda x: errs.append(x.text) if x.type == 'error' else None)
    await m.goto(URL)
    await settled(m)

    # the book button in the top bar opens it, at the first subject the first time
    await m.click('#guideBtn')
    check('the book button opens the guide', await m.evaluate(OPEN))
    first = await m.evaluate("document.querySelector('.kg-dlg article h4').textContent")
    check('the first time: the first subject', first == await m.evaluate("globalThis.KScopeGuide[0].title"), first)

    # every subject: its button, its title, its text, nothing wider than the window
    ids = await m.evaluate(SUBJECTS)
    bad = []
    for i in ids:
        await m.click(f'.kg-dlg nav button[data-id="{i}"]')
        r = await m.evaluate(
            """(i) => {
              const a = document.querySelector('.kg-dlg article'), g = globalThis.KScopeGuide.find((x) => x.id === i);
              return { t: a.querySelector('h4').textContent === g.title, n: a.children.length - 1 === g.blocks.length,
                       on: document.querySelector('.kg-dlg nav .on').dataset.id === i, wide: a.scrollWidth > a.clientWidth + 1 };
            }""",
            i,
        )
        if not (r['t'] and r['n'] and r['on']) or r['wide']:
            bad.append(f'{i}: {r}')
    check(f'every subject shows its title and all its text ({len(ids)})', len(ids) >= 15 and not bad, '; '.join(bad[:3]))
    sc = await m.evaluate(
        "(() => { const n = document.querySelector('.kg-dlg nav'); return [n.scrollHeight, n.clientHeight, getComputedStyle(n).overflowY]; })()"
    )
    check('the subjects that do not fit scroll in their column', sc[0] <= sc[1] or sc[2] in ('auto', 'scroll'), f'{sc}')

    # the search: a word in many subjects, a word in none, a found subject opened
    await m.fill('.kg-find', 'squelch')
    hs = await m.evaluate("[...document.querySelectorAll('.kg-dlg article h4')].map((h) => h.textContent)")
    check('the search finds a word in more than one subject', len(hs) >= 2, f'{hs}')
    await m.fill('.kg-find', 'qwzx')
    none = await m.evaluate("document.querySelector('.kg-dlg .kg-none') && document.querySelector('.kg-dlg .kg-none').textContent")
    check('a word that is nowhere: says so', bool(none) and 'qwzx' in none, f'{none}')
    await m.fill('.kg-find', 'squelch')
    await m.click('.kg-dlg article h4 a >> nth=1')
    t = await m.evaluate("[document.querySelector('.kg-find').value, document.querySelectorAll('.kg-dlg article h4').length]")
    check('a found subject clicked: opens it, the search emptied', t == ['', 1], f'{t}')
    at = await m.evaluate("document.querySelector('.kg-dlg nav .on').dataset.id")

    # Esc closes it; it opens again at the subject read last
    await m.keyboard.press('Escape')
    check('Esc closes it', not await m.evaluate(OPEN))
    await m.click('#guideBtn')
    again = await m.evaluate("document.querySelector('.kg-dlg nav .on').dataset.id")
    check('it opens again at the subject read last', again == at, f'{at} -> {again}')

    # outside the window closes it, and nothing under it is clicked
    go = await m.evaluate("document.getElementById('go').textContent")
    bx = await m.evaluate("(() => { const r = document.getElementById('go').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")
    inside = await m.evaluate(
        "(([x, y]) => document.elementFromPoint(x, y).closest('.kg-dlg') !== null)",
        bx,
    )
    if inside:  # Start under the window: a corner of the page instead
        bx = [6, 856]
    await m.mouse.click(*bx)
    check('a click outside closes it', not await m.evaluate(OPEN))
    check('... and does not press what is under it', await m.evaluate("document.getElementById('go').textContent") == go)

    # the gear's last row opens it, and its X closes it; one window only
    await m.click('#menuBtn')
    await m.click('#guideRow')
    check("the gear's last row opens it, the menu closed", await m.evaluate(OPEN + " && document.getElementById('menu').classList.contains('hidden')"))
    await m.evaluate("document.getElementById('guideBtn').click()")
    check('opened twice: one window', await m.evaluate("document.querySelectorAll('.kg-back').length") == 1)
    await m.click('.kg-x')
    check('its X closes it', not await m.evaluate(OPEN))

    # the page's keys rest while it is open: Space, the arrows
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#bands button[data-r="430,440"]')
    if 'Pause' not in await m.evaluate("document.getElementById('go').textContent"):
        await m.click('#go')
    await m.wait_for_function("kscope.state.mode === 'range'", timeout=30000)
    await settled(m)
    before = await m.evaluate("[document.getElementById('go').textContent, document.getElementById('auto').checked, rangeInputs().join('-')]")
    await m.click('#guideBtn')
    await m.click('.kg-dlg article')
    for k in ('Space', 'ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowRight'):
        await m.keyboard.press(k)
    await m.wait_for_timeout(400)
    after = await m.evaluate("[document.getElementById('go').textContent, document.getElementById('auto').checked, rangeInputs().join('-')]")
    # (an arrow up or down takes the threshold off Auto: Auto still on is the arrows unheard; Auto moves the number by itself)
    check('Space and the arrows: the scan, Auto threshold and the range as they were', before == after and before[1], f'{before} -> {after}')
    await m.keyboard.press('Escape')
    await m.keyboard.press('ArrowUp')
    auto = await m.evaluate("document.getElementById('auto').checked")
    check("closed: the arrows are the page's again (Auto off)", not auto)

    check('no page errors', not errs, '; '.join(errs[:2]))
    await m.close()


@block('guide', 'phone')
async def guide_on_a_phone(b):
    tc = await b.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
    m = await tc.new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    await m.goto(URL)
    await settled(m)
    bar = await m.evaluate("(() => { const r = document.getElementById('guideBtn').getBoundingClientRect(); return [r.width, r.right]; })()")
    check('a phone: the book button whole in the top bar', bar[0] > 20 and bar[1] <= 390, f'{bar}')
    await m.tap('#guideBtn')
    r = await m.evaluate("""(() => {
          const d = document.querySelector('.kg-dlg').getBoundingClientRect(), n = document.querySelector('.kg-dlg nav'),
            a = document.querySelector('.kg-dlg article');
          return { d: [Math.round(d.left), Math.round(d.right)], chips: getComputedStyle(n).flexDirection === 'row' || getComputedStyle(n).display === 'flex',
                   scroll: n.scrollWidth > n.clientWidth, page: document.documentElement.scrollWidth, wide: a.scrollWidth > a.clientWidth + 1 };
        })()""")
    check('a phone: the window inside the screen', r['d'][0] >= 0 and r['d'][1] <= 390 and r['page'] <= 390, f'{r}')
    check('a phone: the subjects a row of chips that scrolls', r['chips'] and r['scroll'], f'{r}')
    check('a phone: no text wider than the window', not r['wide'], f'{r}')
    pics = """(() => { const c = document.querySelector('.kg-pics'); if (!c) return null; const s = [...c.querySelectorAll('svg')], p = [...c.querySelectorAll('p')], R = (e) => e.getBoundingClientRect();
          return { n: [s.length, p.length], drawn: s.every((e) => e.querySelectorAll('use').length === 2 && [...e.querySelectorAll('use')].every((u) => document.querySelector(u.getAttribute('href')) && u.getBBox().width > 10)),
                   under: p.every((e, i) => R(e).top >= R(s[i]).bottom), beside: p.every((e, i) => R(e).left >= R(s[i]).right), inside: s.concat(p).every((e) => R(e).left >= R(c).left && R(e).right <= R(c).right), text: c.textContent }; })()"""
    c = await m.evaluate(pics)
    check('a phone: the three cables, each with its words under it', c and c['n'] == [3, 3] and c['drawn'] and c['under'] and c['inside'], f'{c}')
    w = await (await b.new_context(viewport=dict(width=1280, height=900))).new_page()
    await w.goto(URL)
    await w.click('#guideBtn')
    c = await w.evaluate(pics)
    check('... on a computer beside it; USB-C to USB-C is to try, the Kenwood cable is not the one', c and c['drawn'] and c['beside'] and c['inside'] and 'To try: USB-C to USB-C. Works on computers' in c['text'] and 'Not this: the Kenwood' in c['text'], f'{c}')
    await w.fill('.kg-find', 'kenwood')
    c = await w.evaluate(pics)
    check('... and the search finds them', c and c['n'] == [3, 3], f'{c}')
    await w.close()
    last = (await m.evaluate(SUBJECTS))[-1]
    await m.tap(f'.kg-dlg nav button[data-id="{last}"]')
    seen = await m.evaluate(
        """(i) => { const b = document.querySelector(`.kg-dlg nav button[data-id="${i}"]`).getBoundingClientRect(),
                  n = document.querySelector('.kg-dlg nav').getBoundingClientRect(); return b.left >= n.left - 1 && b.right <= n.right + 1; }""",
        last,
    )
    check('a phone: the chip of the open subject in sight', seen)
    await m.tap('.kg-x')
    check('a phone: its X closes it', not await m.evaluate(OPEN))
    check('a phone: no page errors', not errs, '; '.join(errs[:2]))
    await m.close()

    # a small phone: no book in the bar (the settings would go to a second row); the settings' last row opens it
    m = await (await b.new_context(viewport=dict(width=360, height=760), is_mobile=True, has_touch=True)).new_page()
    await m.goto(URL)
    await settled(m)
    r = await m.evaluate(
        "[getComputedStyle(document.getElementById('guideBtn')).display, Math.round(document.getElementById('menuBtn').getBoundingClientRect().top),"
        " Math.round(document.getElementById('connect').getBoundingClientRect().top)]"
    )
    check('360 px: no book in the top bar, the settings on its row', r[0] == 'none' and r[1] == r[2], f'{r}')
    await m.tap('#menuBtn')
    await m.tap('#guideRow')
    check("360 px: the settings' last row opens the guide", await m.evaluate(OPEN))
    await m.close()
