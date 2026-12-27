# KScope handoff, part 0: start here

23 December 2026. KScope 1.0.2 - page 1.0.2, radio app KScope-PC 1.0.2: the radio's battery read all the time and shown on the page (issue #13), a note when the radio's app is older than the page's, the mode Auto took, the page's version, the channel's number in the tip, the app's version on the radio's screen, two repairs of the page's looks (#5 - #11). The battery's code was tried on his radio for two hours. Before it 1.0.1 (16 December 2026, published): the 8.33k step for the airband (issue #3, PR #4) and Mode Auto's AM on the radio's own stops (issue #2). 1.0.0 (published on GitHub) was the first public version. It was made as page 0.8.0 and app 0.2.1 (the owner tried app 0.2.0 on his radio with page 0.7.4 and found the dots that 0.2.1 fixes); 1.0.0 adds the version rule, the radio app inside the page and the scan of all 1024 channels; tried by the owner on his UV-K1 on 13 December 2026: a channel scan of 123 channels with VHF and UHF mixed in the memory (the false stops of the first build found, the two passes fixed them, 0.5 s a sweep at Fast), broadcast FM on the FM chip beside a sweep of 88 - 108 MHz with its sound on the computer, the Audio view, a range of 18 - 226 MHz, a scan list (PMR).

| Part | File | What |
|---|---|---|
| 0 | `00-START-HERE.md` | The owner, the versions, the rules, how to deliver |
| 1 | `01-PRODUCT.md` | What KScope is and does; every setting and its default |
| 2 | `02-PAGE.md` | The page's code: where things are, the flows, the storage |
| 3 | `03-RADIO-APP.md` | The radio app: structure, the byte budget, building |
| 4 | `04-RADIO-FACTS.md` | What was measured on the real radio and read in the firmware |
| 5 | `05-TESTS.md` | The tests, how to run them, what they cannot see |
| 6 | `06-NEXT-STEPS.md` | What to do next, in order |
| - | `90-HISTORY.md` | The old single handoff file (pages 0.22 - 0.53), kept for detail |
| - | `../AUDIT.md` | The audit of 2 December 2026 and the plan to 1.0 |
| - | `../PROTOCOL.md`, `../TESTING.md`, `../../CHANGELOG.md` | Every frame; the radio checks; every version |
| - | `../MANUAL.md`, `../MANUAL.bg.md`, `../RELEASE.md` | The users' manual in English and Bulgarian; how a version is published |

## The owner

Georgi (GitHub `dobrishinov`), a licensed radio amateur in Plovdiv. He writes in Bulgarian: answer in
Bulgarian. Product text, code and documents are in English.

How he works:

- Analysis and pictures before changes; a plan agreed before building. "давай" means go ahead.
- Short, direct answers. Plain words: he does not know the code's names.
- Everything tested before delivery; a clear report of what was done and what was not.
- He tests on a real UV-K1 and reports in words and screenshots. His reports are often several things at
  once: answer each.
- Until 0.7.4 he saw the page in Segoe UI (Windows) and this workspace in Inter; letters sit about a pixel lower in Segoe UI. Since 0.8.0
  the page carries its own font (Selawik, part 2), so both see the same. The tests still check alignment in other fonts (TeX Gyre Heros).
- He can always go back: "version 1" is page 0.41 (he has `KScope_v1_page-0.41.zip`).

## Versions

- **1.0.0 and the rule (12 December 2026).** The page and the radio app each have three numbers; the first is shared (a page 1.x works
  with every radio app 1.x from `APP_MIN`), the other two are each its own. The page carries the radio app it was tested with
  (`web/KScope-PC.app`, `APP` in `web/core.js`). `../RELEASE.md`, "The versions".
- **Three numbers since 0.8.0 / 0.2.0.** Before it the versions were written with two: page 0.74 is 0.7.4, app 0.20 is 0.2.0,
  0.19 is 0.1.9, 0.18 is 0.1.8. The app's number travels as one byte (20): the page writes it with three numbers. The changelog and the
  older documents keep the two-number names for what was made under them.
- Page **1.0.2**: `web/` (no build step). It needs radio app 1.0.0 or newer of the same first number and says so for another (8.33k is greyed
  with an app older than 1.0.1); it carries `KScope-PC.app` 1.0.2 (Settings, Download the radio app).
- Radio app **KScope-PC 1.0.2** (`KScope-PC.app`, 1.0.1 and the battery; in the radio's Apps list "KScope-PC", on its screen `KSCOPE`): 4024 of 4096 bytes of
  code, **72 free**; 3726 of 3840 bytes of assets; the least stack 1068 bytes (240 must stay free). It sweeps every ticked channel, all 1024: the VHF input's by number, then the UHF input's. Built by `app/build.sh`. The owner chose the name so that it says the app needs a
  computer; the project, the repository and the page stay "KScope".
- **Version 2** is page 0.64 with app 0.18, kept whole before the code was tidied (`KScope_v2_page-0.64.zip`);
  version 1 is page 0.41. Either can be gone back to.
- App 0.16 does not exist any more: it was taken back (part 4 says why). 0.17 added the wide filter; 0.18 the
  listening offset.

## Rules that were learned the hard way

1. **A green test is not the radio.** The emulator differs from the chip in two places (part 5). Anything
   about levels, timing or the chip's squelch needs a try on the radio before it is called done.
2. **One change, then the radio.** Several changes in one version made the owner's reports hard to read.
3. **Say what a default changes.** A new default (Average, Precise, Filter Auto) changed what he saw; two of
   them had to be changed back.
4. **The app is nearly full.** Measure the size before promising a radio feature (part 3).
5. `web/kscope.css` is ordered by area: add a rule to its area, not at the end.
6. Icons are named in the script (`#i-${name}`): a search for an id does not find every use. A test checks
   that every icon on the page exists.
7. No firmware but F4HWN is named in the page, its code or the documents ("another firmware", not its name).

## Delivering

The owner wants, for every version:

- `kscope-page-vX.html`: the page as one file (`python3 tools/bundle.py web kscope-page-vX.html`);
- **one zip** `KScope-X-all.zip` with one folder inside: the radio app (`KScope-PC.app`), the one-file page,
  `uvk1-kscope/` (the whole repository, the page as separate html / css / js) and the handoff;
- pictures when something visible changed;
- a short report in Bulgarian: what changed, what was tested, what he should try on the radio.

Before zipping: remove `__pycache__`, and from `app/` the built files (`KScope-PC.app`, `*.elf`, `*.map`,
`*.bin`, `kscope_assets.h`). A clean unzip must build the identical app.

## The repository

```
app/      the radio app (C), build.sh, sdk/
web/      index.html, kscope.css, protocol.js, demo.js, usbaudio.js, battery.js, and the page's script in eleven parts:
          core.js, link.js, frames.js, scan.js, draw.js, mouse.js, controls.js, audio.js, panes.js, store.js, start.js;
          manifest.webmanifest, sw.js, icons/ (installing, and the page with no internet)
index.html, sw.js   the front door of GitHub Pages (on to web/), with its own small service worker
tests/    test_kscope.js, test_audio.js, fuzz_kscope.js (the app in the emulator); e2e_radio.py, e2e_page.py (browser);
          page/ (the page's checks, a file a theme)
tools/    bundle.py (one-file page), narrow.py (370 px check, the narrowest rail), doc/ (the radio's screens as pictures for the documents),
          dev/ (no name declared twice, the formatting, the proof that a tidy-up changed nothing, faults.py)
docs/     MANUAL.md, MANUAL.bg.md, RELEASE.md, AUDIT.md, HANDOFF.md (index), handoff/, PROTOCOL.md, TESTING.md, images/
CHANGELOG.md, README.md, README.bg.md, LICENSE (Apache-2.0), NOTICE, .github/workflows/build.yml
```

Not yet on GitHub: 1.0.0 is made to be the first public version (`dobrishinov/uvk1-kscope`, Pages from the root, a Release with `KScope-PC.app`); `../RELEASE.md` has the steps, which are the owner's to do. The tests
need the owner's emulator, `dobrishinov/uvk1-app-bench` (public), next to this repository.
