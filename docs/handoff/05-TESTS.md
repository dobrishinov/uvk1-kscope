# KScope handoff, part 5: the tests

## Running them

The emulator (`dobrishinov/uvk1-app-bench`) next to the repository; Playwright with Chromium for the two
browser tests; `app/KScope-PC.app` built.

```
bash app/build.sh
WEB=../uvk1-app-bench/web node tests/test_kscope.js      # the app in the emulator: 56 checks
WEB=../uvk1-app-bench/web node tests/test_audio.js       # the app's USB audio in the emulator: 43 checks
WEB=../uvk1-app-bench/web node tests/fuzz_kscope.js      # random commands, garbage, cable, keys
python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web # the page and the real app in one browser: 56 checks
python3 tests/e2e_page.py                                # the page with its demo radio: 310 checks
python3 tests/e2e_page.py --whole-pixels                 # the same with the words as wide as GitHub's browser draws them: both before a push
python3 tests/e2e_page.py --only waterfall,trace         # the blocks of those themes
python3 tests/e2e_page.py --block picture_card_pale      # one block
python3 tests/e2e_page.py --list                         # the 16 themes and the blocks of each
python3 tools/narrow.py web out/                         # the controls at 370 px with a wide font
python3 tools/dev/faults.py                              # 63 faults put in the page, one or more a theme: its tests must fail
(cd tools/dev && npm install && node names.js && npm run format-check)   # no name twice; the formatting
python3 tools/dev/links.py                               # the documents: every relative link, picture and #heading is there
```

Each prints `ok` or `FAIL` a check and `PASS` or `N FAILED` at the end. `e2e_page.py` takes about four and a
half minutes, `e2e_radio.py` about two. **All of them were run on the final files of page 1.0.0 and app 1.0.0 and pass, with the page with the real app** (the first public version: the
case for running everything). The owner's standing wish since 0.74: for a small change run only the themes it touches. The workflow runs every one of
them on a push except `faults.py` (the browser tests were added to it in 0.66 and have not run on GitHub yet).

## What each covers

- `test_kscope.js`: the app over its serial port as the page drives it: every command, a stop and its end,
  skips, the FM player, the filter values, the keys, the screens.
- `fuzz_kscope.js`: six runs of random frames and events; no fault; the least stack left is 1084 bytes with 1.0.0 (324 with 0.2.1, 340 with 0.2.0, 332 with 0.19, 372 with 0.18).
- `test_audio.js`: the USB audio of the real app: frames at the three rates, nothing lost, the tone on the audio pin, the stream
  stopping and coming back with the receiver, the FM receiver beside a sweep at every speed, RAW, EXIT, the registers put back; the two
  idle screens against the pictures they replaced (`tests/screens/`); and (0.20) the speaker at the FM chip's start - the bench's
  `fm_enter` does not open the speaker as the firmware's does, so the test does it and looks when the app closes it. **The bench has no TIM3, ADC trigger or DMA: the test carries a
  model of them, written from the chip's header.** Since 0.2.1 the model also writes what was due
  when the timer is stopped (as the chip, which writes each sample when it is due): that is what showed 0.2.0's dots. `e2e_radio.py` has the same model in the page.
- `e2e_radio.py`: the page against the real app through a stand-in for Web Serial: connect, channels, a
  stop, skip, the receiver's registers at the chip, the FM receiver, reconnecting, the app leaving and
  coming back. One page, one sequence from the first check to the last.
- `e2e_page.py`: the page with `demo.js`: layouts, the drawing, the settings and their storage, the
  thresholds, the warm-up's order of frames, the end of a stop (states fed by hand).

## How the page's tests are built

```
tests/e2e_page.py        the runner: the options, which blocks run, PASS or FAILED
tests/page/common.py     the options, URL, check(), @block, the browser the blocks get
tests/page/waits.py      settled(), linked(), warmed(): waiting for the page; BASE: the defaults the checks start from (e2e_radio.py uses them too)
tests/page/test_<theme>.py   the blocks of a theme
```

- A **block** is one `async def name(b)` with `@block('theme', ...)` over it. It opens its own page in the
  browser `b`, does things, and calls `check(name, ok, info)` for each thing it looks at. Blocks do not
  depend on each other: any one runs alone. A block that raises counts as one failure and the rest go on.
- **The defaults the checks start from (0.8.0).** Nine defaults changed in 0.8.0 (part 1). The checks were written with the old ones, so
  every page a block opens gets them back before its first look (`BASE`, an init script: only when nothing is saved in the browser).
  `b.new_context(first_load=True)` opens the page without that, as a new visitor gets it: the theme `install` does.
- One block is not on the old defaults: `connect_range_channels_and_first_layout` (basics) takes two pictures of the demo (they were the README's until
  the owner's real ones took their place, 1.0.0: `docs/images/kscope-*.png`), so it opens
  the page as a new visitor gets it (only Start on connect is set back: the block starts its scans itself). Its channel scan waits
  for the first stop, which with the new defaults comes when a station of the demo comes up after the warm-up (up to 75 s).
- **The font in the tests (0.8.0).** The page carries Selawik, so the browser tests see the letters a visitor sees (until then this
  workspace drew Inter and the owner saw Segoe UI). The checks that force another font with `!important` (`tools/narrow.py` with a
  wide one, the centring checks with TeX Gyre Heros and others) stay: a browser may not take the page's font. `first_load_as_it_is`
  checks that both files are loaded and used.
- **The theme install** (`test_install.py`): first load, and the page from a web server - a local one on a free port, serving the
  repository as GitHub Pages does (the front door and `web/`); it is stopped, and the address must open again from what the two
  service workers kept. With `--web` on another folder (the one-file page, a fault's copy) it serves that folder alone.
- A block may have more than one theme (`@block('channels', 'layout')`): it runs when any of them is asked for.
- **Waiting.** After an action the test waits for the page, not for a time:
  `settled(page)` - what the action set going is done (none of the page's own short timers waits, three
  frames in a row); `linked(page)` - the radio answers and its channels have come; `warmed(page)` - a scan
  is on and its warm-up is over (before that nothing stops, and the silent measuring swallows the radio's
  states). The page is not changed for this: the tests count its `setTimeout`s from outside (`TRACK` in
  `waits.py`). A fixed `wait_for_timeout` is left only where the test is about time itself (a station
  that lasts three seconds, Carry on, the waterfall's rows while listening, a stream that must stay off): 26 in the page's
  tests, 20 in `e2e_radio.py`.
- `e2e_radio.py`'s check "a band outside 64 - 108 MHz: the FM chip off, the new sweep" failed once in four runs at 0.8.0: `settled()`
  counts the page's timers, not the radio's answers. It waits for the new sweep itself now. If another check of that file misses
  once and passes again, look for the same thing.
- One block leans on time more than the others: `marks_select_buttons_tips_csv_and_errors` (its fixed waits stayed; replacing them
  made later checks of the same block fail). It failed once in a full run at 0.68 on a mark not yet written; that wait is for the
  settings now.
- A new check goes into the block that already has the page in the state it needs, or into a new block
  in the theme's file. After changing tests: `python3 tools/dev/faults.py` - a test that cannot fail
  checks nothing.
- The Python is formatted with Black, 160 columns (`pyproject.toml`): `black tests tools/dev/faults.py`.
- To see what the page sends in the demo: wrap `kscope.demo.write`. To feed states by hand: set
  `kscope.demo.onBytes = () => {}` first, or the demo's own states mix in.
- The scripts the tests run in the page are JavaScript inside `"""` strings, formatted with Prettier. One
  of them (`edge` in `test_channels.py`) is a function in brackets that is called by adding `(k)` after
  it: its brackets must stay.

## One check that was not steady (found at 0.2.1)

`e2e_radio.py`, "skipped ones the radio forgot": it failed once in four runs at 0.63, once in about thirty at 0.67 and once in
fifteen at 0.2.1. The state it keeps for a failure showed why at 0.2.1: the radio at `range` and frequency 0, the warm-up not over, no
SKIP sent. The radio was listening on a stop of its own when the new range was typed, and the test's wait for `listen` could end on
that old state: it read the first moment of the new range, put the skips around 0 Hz, and the radio then stopped on the station as it
should. The fault was in the test, not in the page or the app: it now waits for a stop inside the new range.

## What they cannot see

**The sound.** Nothing here hears: that the samples are the radio's audio, that the rate is right on the chip, that the cable keeps up,
that nothing writes into the frame buffer while it is the ring - all of it is for a radio and ears.


The emulator and the demo differ from the radio in two places, and both let a fault through:

1. **The chip's squelch bit.** The emulator sets REG_0C bit 1 for any station on the frequency. The radio
   never sets it during KScope's sweep. App 0.16 passed here and never stopped there.
2. **The sweep's level.** In the emulator the sweep reads what listening reads. On the radio it reads
   5 - 25 dB less, by Speed. The demo radio can do the same since 0.55 (`kscope.demo.low = true`; a test
   overrides `kscope.demo.level` to switch a station on and off): the 0.55 checks run a real stop and its end
   that way. The emulator cannot yet.

Also: the levels' noise in the demo is about ±1 dB (on the radio ±7), so the Trace choices look alike there.

Until the emulator models these (AUDIT.md, D1), anything about levels, timing or the squelch is not done
before the owner tried it.

## The radio checklist

`docs/TESTING.md`, newest rows first. Confirmed by the owner for 0.53: after a change of speed the scan
stops again once the warm-up is over. Confirmed for 0.54: the FM receiver plays through a
Start; the countdown shows; the numbers are in part 4. For 0.55 with app 0.18: a stop ends by itself after
Carry on, for a strong and a weak station, at Fast, Normal and Precise; the page still stops after a change
of speed.

## Proving that a tidy-up changed nothing

`tools/dev/` has what 0.65 and 0.66 used (`cd tools/dev && npm install` once: acorn and Prettier).

- `names.js`: no top-level name declared in two of the page's scripts (the workflow runs it).

- `astcmp.js OLD_DIR NEW_DIR file.js ...`: each script's syntax tree is the same in both folders (positions and
  the spelling of numbers and quotes set aside), and the comments have the same words.
- `tidycomments.js file.js ...` after Prettier: a comment that makes its line longer than 160, or stands before
  code on its line, goes on lines of its own above; one inside a statement goes above the statement.
  `tidycss.py` does the first for the stylesheet. Run Prettier and the tool in turn until nothing moves.
- The stylesheet was compared in the browser: the rules read back from the page (the same, in order) and every
  element's computed style in several states and widths. Use the one-file page for this: a linked
  stylesheet's rules cannot be read from disk.
- The start was compared with the version before: `kscope` (the state), the markup and `localStorage`.
