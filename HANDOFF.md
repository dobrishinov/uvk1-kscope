# KScope - handoff

13 December 2026. **KScope 1.0.0** - page 1.0.0, radio app **KScope-PC 1.0.0** (made as page 0.8.0 and app 0.2.1): the first public version, ready to be put on GitHub.

This file is enough to take the work over. The depth is in `docs/handoff/` (seven parts, each readable alone) and is linked from here where it matters. Users read `README.md` and `docs/MANUAL.md` (both also in Bulgarian), not this.

## 1. What it is

A scanner for the Quansheng UV-K1 / UV-K5 V3 on the F4HWN firmware (v7, app API level 4; v8 and the UV-K10 Pro experimental), in two parts:

- **KScope-PC**, an app on the radio (`app/`, C, a 4 KiB overlay): steps the receiver over a range or a list of memory channels, sends the level of each point over USB serial, stops on a signal and listens, plays broadcast FM on the radio's FM chip, and (since 0.1.9) sends the sound it hears.
- **The page** (`web/`, plain HTML, CSS and scripts, no build step, Web Serial): sends the commands and draws a spectrum, a waterfall and an activity list; plays and records the sound; has a made-up radio for trying it without one; installs as an app and opens with no internet.

## 2. The state

| | State |
|---|---|
| Radio app 1.0.2 | 4024 of 4096 bytes of code (72 free; 1.0.1 had 168), 3726 of 3840 bytes of assets, least stack 1068 bytes (240 must stay free). 1.0.2 reads the battery (`docs/handoff/03-RADIO-APP.md`, "The battery"). 0.2.1's code, and a channel scan of every ticked channel, all 1024 (no table of 256): the VHF input's by number, then the UHF input's. The audit of 10 December 2026: six fixes on 0.2.0, a mark where the sound starts again, and one fix on the page (part 3). 0.2.0 was tried by the owner on his UV-K1 on 7 December 2026; 1.0.0 tried by the owner on his UV-K1 on 13 December 2026: a channel scan of 123 channels with VHF and UHF mixed in the memory (the false stops of the first build found, the two passes fixed them, 0.5 s a sweep at Fast), broadcast FM on the FM chip beside a sweep of 88 - 108 MHz with its sound on the computer, the Audio view, a range of 18 - 226 MHz, a scan list (PMR). `bash app/build.sh` gives the same bytes every time |
| Page 1.0.2 | all tests pass (below). It carries the radio app 1.0.2 (Settings, Download the radio app; offline too). The in-page guide (12 December 2026, 18 subjects, English only: the font has no Cyrillic). With app 1.0.0 on his radio (13 December 2026, as the line above); the rest of rows A32 - A45 of `docs/TESTING.md` as he goes |
| Installing, no internet | tested with a local server that is then stopped. **Not tested on GitHub Pages itself** |
| The workflow | `.github/workflows/build.yml` builds the app and runs every test, about 10 minutes, on every push. Once `e2e_radio.py` failed there and passed on the same commit run again (timing on a shared machine): Re-run failed jobs |
| Documents | README and the manual in English and Bulgarian; the radio's screens as pictures; PROTOCOL, TESTING, RELEASE; this handoff |
| GitHub | published: 1.0.0 (13 December 2026) and 1.0.1 (16 December); 1.0.2 is his to publish. The steps: `docs/RELEASE.md` |

What to do next, in order: `docs/handoff/06-NEXT-STEPS.md`.

## 3. The owner, and how he works

Georgi (GitHub `dobrishinov`), a licensed radio amateur in Plovdiv. He writes in Bulgarian: answer in Bulgarian. Product text, code and documents are in English; the README and the manual also in Bulgarian.

- **Pictures and an answer before changes.** He often writes "answer first": then nothing is changed until he says "давай" (go). For anything visible, a picture or a mock-up first.
- **Short, direct answers in plain words.** He does not know the code's names. A clear report each time: done, not done, not verifiable here.
- **He tests on a real UV-K1** and reports in words and screenshots, often several things at once: answer each.
- **For a small change, run only the tests it touches** (his standing wish). Run everything for a version that goes out.
- **The page carries its font** (Selawik, in `web/fonts/`, since 0.8.0), so he and every visitor see the same letters; before that he saw Segoe UI and this workspace Inter. The layout tests still try other fonts, for a browser that does not take the font.
- **No firmware but F4HWN is named** in the page, the code or the documents ("another firmware"). Nor are his projects that are not published.
- He can go back: "version 1" is page 0.41, "version 2" is page 0.64 with app 0.18 (he has both zips).

## 4. The repository

```
app/         the radio app: kscope_app.c (the 4 KiB), kscope.h, blobs in the assets (scr_*.c, cmd_blob.c, audio_blob.c),
             gen_assets.py (the texts), build.sh, sdk/ (the firmware's app API and packer)
web/         index.html, kscope.css, protocol.js, demo.js, usbaudio.js, battery.js, guide.js and guide-text.js (the guide), and the page's script in eleven parts
             (core, link, frames, scan, draw, mouse, controls, audio, panes, store, start);
             fonts/ (Selawik: two woff2 files and their licence), manifest.webmanifest, sw.js, icons/ (installing, no internet)
index.html, sw.js   the front door of GitHub Pages: on to web/, with its own small service worker
docs/        MANUAL.md, MANUAL.bg.md, PROTOCOL.md, TESTING.md, RELEASE.md, AUDIT.md, HANDOFF.md (the parts' index),
             handoff/ (the seven parts and the old history), images/
tests/       test_kscope.js, test_audio.js, fuzz_kscope.js (the app in the emulator); e2e_page.py, e2e_radio.py (a browser);
             page/ (the page's checks, a file a theme)
tools/       bundle.py (the page as one file), narrow.py (370 px, the narrowest rail), doc/ (the radio's screens as pictures),
             dev/ (names, formatting, faults.py)
README.md, README.bg.md, CHANGELOG.md, HANDOFF.md, LICENSE (Apache-2.0), NOTICE, .github/workflows/build.yml
```

The emulator is the owner's `dobrishinov/uvk1-app-bench` (public), checked out next to this repository.

## 5. How to

```
bash app/build.sh                                          # app/KScope-PC.app; prints the sizes
WEB=../uvk1-app-bench/web node tests/test_kscope.js        # the app in the emulator: 56 checks
WEB=../uvk1-app-bench/web node tests/test_audio.js         # its USB audio: 43 checks
WEB=../uvk1-app-bench/web node tests/fuzz_kscope.js        # random commands; prints the least stack
python3 tests/e2e_page.py                                  # the page with its made-up radio: 308 checks, 16 themes
python3 tests/e2e_page.py --only audio,threshold           # some themes;  --block NAME one block;  --list all of them
python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web   # the page and the real app together: 56 checks
python3 tools/dev/faults.py                                # 62 faults put in the page: each must be caught
python3 tools/narrow.py web out/                           # the controls at 370 px with a wide font
(cd tools/dev && npm install && node names.js && npm run format-check)   # 259 names, none twice; Prettier
black --check tests                                        # the tests' formatting (160 columns)
python3 tools/dev/links.py                                 # every link and picture in the documents
python3 tools/bundle.py web kscope-page-v1.0.2.html        # the page as one file (the radio app inside)
WEB=../uvk1-app-bench/web node tools/doc/capture.js && python3 tools/doc/make_pics.py   # the radio's screens as pictures
python3 tests/e2e_page.py --only basics --shots /tmp           # two pictures of the demo (the documents' pictures of the page are real ones: docs/images/kscope-*.png)
```

Opening the page: `web/index.html` from the disk works (Web Serial allows a local file). Installing and the service workers need a server: `python3 -m http.server` in the repository's root, then `http://localhost:8000/`.

## 6. Versions

Three numbers since page 0.8.0 and app 0.2.0; 1.0.0 is the first public version. Where each is written:

- **The rule** (`docs/RELEASE.md`, "The versions"): three numbers each; the first is shared (a page 1.x works with every radio app 1.x from `APP_MIN`; a change the old one cannot follow is 2.0.0 for both); the other two are each its own.
- **The page:** `PAGE` in `web/core.js`, the footer's text in `web/index.html`, `VERSION` in `web/sw.js` (a test holds the three together), the first line of both manuals, the top of `CHANGELOG.md`.
- **The app:** `APP_VER` in `app/build.sh` (the text the radio and UV Studio show) and the byte in the STATE frame (`p[8] = 102` in `app/kscope_app.c`): its three digits, 102 is 1.0.2. With a new radio app write `APP_NEWS` in `web/core.js` too: what an older one misses.
- **The app the page carries:** `web/KScope-PC.app` (copied from `app/` after a build) and `APP` in `web/core.js`; the workflow and a test hold both to the build.
- `APP_MIN` (`web/link.js`, 1.0.0) is the oldest app the page works with; every one of them sends its sound (`audioOk()` in `web/audio.js`; `APP_AUDIO`, 0.1.9, is gone with 1.0.0).
- Older entries of the changelog and the older documents keep the two-number names they were made under: page 0.74 is 0.7.4, app 0.19 is 0.1.9.

## 7. Rules that were learned the hard way

1. **A green test is not the radio.** The emulator does not time the receiver chip and has no model of its squelch; anything about levels, timing or sound needs a try on the radio before it is called done (`docs/handoff/05-TESTS.md`).
2. **One change, then the radio.** Several changes in one version made his reports hard to read.
3. **Say what a default changes.** Nine defaults changed in 0.8.0; the two channel ticks make a station that is on the air at Start part of its channel's noise while it stays on. He was told.
4. **The app is nearly full.** 72 bytes of code and 114 of assets are free (the stack has room now: 1068 bytes least); measure before promising a radio feature (`docs/handoff/03-RADIO-APP.md`).
5. **The page's tests start from the old defaults** (`BASE` in `tests/page/waits.py`), so that each still checks what it was written for. The theme `install` and the block that takes the README's pictures open the page as a new visitor gets it.
6. **Anything the page sends in parts with waits between** must end when the scan it started for is over (`sendThr` in `web/frames.js`: his console error at 0.8.0).
7. **The font:** `--font` in `web/kscope.css` and `FONT` in `web/core.js` are one list (a canvas does not inherit the page's font). The two
   font files are Microsoft's as released: do not subset or edit them (the licence keeps the name Selawik for the unchanged files).
   There is no Bold and no italic file: 600 is the Semibold file, none is faked. No Cyrillic in it. **Show no sign the font does not
   have** (arrows, triangles, a gear, emoji): draw it or say it in words - a test fails otherwise.
8. `web/kscope.css` is ordered by area: add a rule to its area, not at the end. Icons are named in the script (`#i-${name}`): a search for an id does not find every use.
9. After changing tests run `tools/dev/faults.py` for the themes touched: a test that cannot fail checks nothing.
10. **The radio's frame buffer is the sound's ring.** While the sound goes to the computer the sampler writes into the screen's memory:
    stop it (`halt()`) before anything touches that memory - the clear in `draw()` included (0.2.0's dots). The app is packed without
    `--screensaver` for the same reason (the saver draws there), and so the radio's own saver only turns the backlight off.
11. **A change of the radio's screen needs `g.dirty`.** While the sound streams the screen is redrawn only on a change (0.2.0 stayed on
    PAUSED after a Resume).
12. **The page carries the radio app.** After a change of the app: `bash app/build.sh`, `cp app/KScope-PC.app web/`, `APP` in
    `web/core.js`, and a new page version with it. The workflow fails otherwise (`docs/RELEASE.md`, "The versions").

## 8. Delivering to the owner

For every version: `kscope-page-vX.html` (the page as one file) and **one zip** `KScope-X-all.zip` with one folder inside - `KScope-PC.app`, the one-file page, `uvk1-kscope/` (the whole repository), the handoff and the audit as one file, the pictures - and a short report in Bulgarian: what changed, what was tested, what he should try on the radio. For publishing also `uvk1-kscope-X.zip`: the repository alone, as it goes to GitHub. Before zipping: no `__pycache__`, no built files in `app/` (`web/KScope-PC.app` stays: the page carries it); a clean unzip must build the identical app; no firmware but F4HWN named anywhere.

## 9. The parts

| Part | What |
|---|---|
| [docs/handoff/00-START-HERE.md](docs/handoff/00-START-HERE.md) | the owner, the versions, the rules, delivering - at more length |
| [docs/handoff/01-PRODUCT.md](docs/handoff/01-PRODUCT.md) | what it does; every setting and its default; how a stop works |
| [docs/handoff/02-PAGE.md](docs/handoff/02-PAGE.md) | the page's code: the eleven parts, the flows, the storage, the sound, installing |
| [docs/handoff/03-RADIO-APP.md](docs/handoff/03-RADIO-APP.md) | the radio app: structure, the byte budget, the blobs, building |
| [docs/handoff/04-RADIO-FACTS.md](docs/handoff/04-RADIO-FACTS.md) | what was measured on the real radio and read in the firmware; what did not work |
| [docs/handoff/05-TESTS.md](docs/handoff/05-TESTS.md) | the tests: how they are built, what they cannot see |
| [docs/handoff/06-NEXT-STEPS.md](docs/handoff/06-NEXT-STEPS.md) | what waits for the owner, what to do next, ideas |
| [docs/handoff/90-HISTORY.md](docs/handoff/90-HISTORY.md) | the old single handoff file, pages 0.22 - 0.53 |
| [docs/AUDIT.md](docs/AUDIT.md) | the audit of 2 December 2026 and the plan to 1.0 |
| [docs/PROTOCOL.md](docs/PROTOCOL.md), [docs/TESTING.md](docs/TESTING.md), [docs/RELEASE.md](docs/RELEASE.md) | every frame; the checks on a radio; publishing |
