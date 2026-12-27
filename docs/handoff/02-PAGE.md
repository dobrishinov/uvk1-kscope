# KScope handoff, part 2: the page's code

`web/`: `index.html`, `kscope.css`, `protocol.js` (building and reading frames), `demo.js` (a made-up radio
that answers the protocol), `usbaudio.js` (the sound's sample clock and player), `battery.js` (the radio's battery in the bar, its notice; 1.0.2), `guide.js` and `guide-text.js` (the guide) and the page's script in eleven parts. No build step: open `web/index.html` or serve
the folder. `tools/bundle.py` makes the one-file page from whatever scripts `index.html` loads.

## The eleven parts

Until 0.64 they were one file, `kscope.js`, one closure. They are plain scripts now, loaded in this order, and
they share the page's top-level names: a function or a constant of one part is used in another by its name,
as before. Nothing is exported and nothing is imported. Two rules follow from that:

- a name declared at the top of a part is a name for the whole page (250 of them at 0.8.0; none is one of the
  browser's own): a new one must not repeat an old one;
- code that runs while a part loads may use only what that part or an earlier one declares. What runs later
  (a handler, a timer, a frame from the radio) may use anything.

`S` holds all the state: `core.js` lists its 107 fields with a line of what each holds. A field with no
value yet is `undefined` there and gets its first value where that is first known; a new field is added to
the list first. `window.kscope = S` for the tests, `S.test` what they call; `$` is `getElementById`.

Comments say what the code does and why. What changed in which version is in CHANGELOG.md, not in the code.

`tools/dev/names.js` fails if two scripts declare one top-level name; the workflow runs it.

| Part | What | Main functions |
|---|---|---|
| `core.js` | the state, the names every part uses, the page's own errors | `S`, `$`, `fmt`, `MHz`, `PAGE`, `nameOf`, `listK`, `orderScan`, `slot`, `segVal`, `setSeg`, `pageError` |
| `link.js` | Web Serial, the demo radio, the top bar | `write`, `connect`, `openPort`, `readLoop`, `appUp`, `appGone`, `closePort`, `disconnect`, `startDemo`, `setConn` |
| `frames.js` | frames from the radio | `onFrame`, `onPoints`, `learnChannels`, `sendThr`, `warmLeft`, `noiseScale`, `renderNow`, `calibrate`, `onState`, the FM receiver (`fmBtns`, `fmContext`, `playFm`), Activity (`renderLog`, `tickLive`, `endSession`) |
| `scan.js` | starting a sweep | `rangeInputs`, `stepFromPoints`, `startRange`, `startList`, `resetData`, `sendRule`, `setThrMode`, `goAuto`, `toast` |
| `draw.js` | the spectrum, the bars, the waterfall | `size`, `autoY`, `feed`, `target`, `f4Y`, `f4peak`, `glide`, `drawSpec`, `emptyState`, `cmap`, `wfCols`, `paintRow`, `wfBuild`, `addRow`, `drawWf` |
| `mouse.js` | the mouse on the picture | `kAt`, `hover`, `hoverTip`, `showTip`, `pick`, zoom, the threshold's drag, clicks |
| `controls.js` | the controls | the handlers, `listenAt`, `centreOn`, `tune`, `applySoon`, `autoFilter`, `sendRx`, `renderChannels` |
| `audio.js` | the radio's sound on this computer: Audio Out | `audioOk`, `sqNow`, `soundApply`, `audioUi`, `onAudio`, `audioStats`, `recStart`, `recStop` |
| `panes.js` | folded cards, the panes' sizes | `dragSplit`, the splitters |
| `store.js` | what is kept | `cleanSaved`, the set-ups, the settings file, `snapshot`, `save`, `restore` |
| `start.js` | the start | the settings come back, the first drawing, `window.kscope`, `S.test` |

The code is formatted with Prettier 3 (`.prettierrc.json`: 160 columns, single quotes). Ten lines are longer:
each is one HTML string.

## The guide (0.8.0)

The book in the top bar (`#guideBtn`) and the settings' last row (`#guideRow`) call `guideOpen()` in `controls.js`, which opens
`KGuide.open(GUIDE)`; `S.guide` holds the open window (one at a time) and is emptied by its `onclose`.

- `guide.js` is the window: subjects on the left, one subject's text on
  the right, a search across all, Esc / its X / a click outside close it, the subject read last kept (`kscope-guide-at`). Under
  700 px the subjects are a row of chips. Its icons are its own (`KGuide.ICONS`); KScope added radio, range, bars, thr, fm, keys,
  help.
- `guide-text.js` is the text: `globalThis.KScopeGuide`, a list of `{ id, title, icon, blocks }`; a block is `['p', text]`,
  `['h', text]`, `['steps', [..]]`, `['note', text]` or `['dl', [[term, meaning], ..]]`. Only signs the font has (no arrows, no
  emoji: the install test reads every script); keys are named in words ("Left / Right arrow"). Change it with the manual.
- Under 385 px the book is hidden (`#guideBtn`): it would push the settings to a second row; the settings' row stays.
- While it is open the page's own keys rest (the first line of the keydown handler in `panes.js`).
- The CSS is the part of `kscope.css` that starts with `/* the guide (guide.js ...`: its colours are the page's (`--kg-*` set
  from the page's variables).

## The font (0.8.0)

The page carries its font, **Selawik** (Microsoft's open stand-in for Segoe UI; SIL Open Font License 1.1): `web/fonts/selawk.woff2`
(regular), `selawksb.woff2` (semibold) and `OFL.txt`, the files as released. The owner chose it, with the rules that
go with it.

- `@font-face` twice at the top of `kscope.css`: Regular for the weights 100 - 549, Semibold for 550 - 1000. There is no Bold file and
  `font-synthesis-weight: none` keeps the browser from faking one: what was 700 is 600 now. No italic file: do not use italic.
- The files carry two sets of line metrics (Windows reads one, other systems the other). `ascent-override`, `descent-override` and
  `line-gap-override` are Windows' set, so a line is laid out the same on every system.
- `--font` (`kscope.css`) is the list for the page; `FONT` (`core.js`) is the same list for the canvases, which do not inherit it
  (`draw.js`, `audio.js`). `start.js` asks for both files and draws the canvases again when they are there.
- `font-display: block`: the words wait for the font (the files are 15 KB each) and do not flash in another one.
- **No Cyrillic and no Greek** in it: such letters come from the next font of the list. Channel names come from the radio, which has
  only Latin letters; only what is typed (a set-up's name, Find) can have them.
- **Only signs the font has.** No arrows, triangles, gear, ✕, emoji: they would come from each system's font (on some a colour
  emoji). What the page needs of them is drawn - SVG icons (`i-kl`, `i-kr`, `i-ku`, `i-kd` are the arrow keys of the help), a path
  on the canvas (the triangle before a channel's name) - or said in words. `first_load_as_it_is` fails on any sign outside the font
  (`SELAWIK_RANGES` in `tests/page/test_install.py`, its cmap), in the page, the canvases and the files outside comments.
- The one-file page: `tools/bundle.py` puts the two files in as `data:` URLs (the same bytes), about 40 KB more. `web/sw.js` keeps the
  two files for use with no internet. Opened from the disk (`web/index.html`) Chrome and Edge load them from the folder.
- The sizes: 13.5 px text, 12.5 px small, 15 px titles, 11 px the smallest. Selawik is a little
  narrower than Inter at the same size, about as Segoe UI.

## Installing, and the page with no internet (0.8.0)

- `web/manifest.webmanifest` (the name, its own window, `start_url` and `scope` `./`, three icons from the page's mark in `web/icons/`)
  and `<link rel="manifest">` in `index.html` make the page installable from https (GitHub Pages).
- `web/sw.js` keeps the page's files in the browser (`FILES`: every file the page loads; the cache is `kscope-` + `VERSION`, the
  page's version). **The network first**: with internet the page is always the newest, and what came is kept; with none, what was
  kept. An older version's cache is deleted when a new worker takes over. Only this origin's GET requests are touched.
- **The network is waited for 3 s** (`WAIT`), then what was kept answers (if nothing was kept, the network after all). A network
  that takes the connection and never answers - a Wi-Fi with no internet behind it, a weak signal - made the page wait for the
  browser to give up (over a minute in the test). After such a wait the next 20 s answer from what was kept at once (`slowUntil`),
  so the page's files do not each wait 3 s; the network's answer, when it comes, is still kept. The front door's worker waits 3 s
  too: the two addresses together open in about 6 s. Tested with a socket that accepts and never answers, and a server that
  forbids the browser's own cache (GitHub Pages lets the browser keep its files 10 minutes, and then nothing goes to the network).
- `start.js` registers it, only on https or this computer's own address (`localhost`, `127.0.0.1`). From a file there is no service
  worker and none is needed. `tools/bundle.py` leaves the manifest's link out of the one-file page.
- **The front door.** The address on the radio's screen is the repository's root, whose `index.html` only sends the browser on to
  `web/`. A service worker in `web/` cannot answer for the root, so the root has its own small one (`sw.js` beside `index.html`,
  cache `kscope-front-door`): it keeps that one page. `index.html` registers it and then goes on (at once where there can be no
  service worker; a meta refresh after 3 s if scripts are off).
- A new version of the page: raise `PAGE` (`core.js`), the footer's text in `index.html` and `VERSION` in `sw.js`.
  `tests/page/test_install.py` fails if `VERSION` or `FILES` no longer match the page.
- Tested with a local server that is then stopped (the page must open again from what was kept). Not tested: GitHub Pages itself,
  and the browser's own install window.

## M on the radio while the FM receiver plays (0.8.0)

`S.fmHold` keeps the page from putting a station on the FM receiver by itself (the strongest at a sweep's end, with On a signal:
Listen; a stop of its own on a broadcast station). The FM card's Stop set it; M on the radio (FM OFF) did not, so the page took the
strongest station again a moment later. `write()` notes when the page sends something that turns the FM receiver off (`S.fmOffT`:
FM 0, LISTEN, LIST_START, STOP); a STATE whose `fm` went to 0 more than 1.5 s after that is M on the radio, and holds (`onState`).
A click on a station (`playFm`) or Start lets go. `e2e_radio.py` presses M in the bench (it failed without: 104.5, then 100.0).

## The radio's link in a hidden tab (0.8.0)

The radio takes the computer for gone after 5 s with no frame of the page's (it stops, the FM chip too, and shows WAITING). The page
said it was there with a HELLO every 2 s from a timer, and a hidden tab's timers are held back by Chrome (to once a minute after 5
minutes hidden, unless the tab plays sound). A sweep has frames of its own (the rule after each sweep); listening, a paused sweep with
the FM chip, have none. Two things now, each enough alone:

- `tickEvery()` (`link.js`): the HELLO is ticked by a worker made from a Blob (`S.tickWorker`); a worker's timer is not held back. Where
  no worker can be made, the page's own `setInterval` (`S.ticker`).
- `keepAlive()`: each read from the port is answered with an ALIVE (no answer from the radio), at most every 1.5 s and not right
  after a HELLO.

`e2e_radio.py` stops the worker's ticks for 11 s while the radio listens on a typed frequency: it must still listen (without
`keepAlive` it went idle). Not tested: a real hidden tab in Chrome (the test browser does not hold timers back).

## The thresholds' frames and a new scan (0.8.0)

`sendThr` (`frames.js`) sends the channels' thresholds 64 a frame with a wait between the frames, so it runs over many turns of the page.
It keeps the scan and the list it started for and ends when `S.scan` or `S.cthr` is another one: a range has no `freqs`, and reading
them there was the owner's console error at 0.8.0. Anything else that sends in parts with waits between must do the same.

## Versions with three numbers (0.8.0), the rule and the radio app inside (1.0.0)

`protocol.js` writes the app's version byte as three digits (100: "1.0.0", 20: "0.2.0"); `verAtLeast` (`link.js`) compares part by
part. `APP_MIN` is `1.0.0`; `oldApp()` is an app before it or with another first number than `PAGE`, `newApp()` one with a bigger
first number (its own words: "newer than this page"). `audioOk()` (`audio.js`) is a fitting app (`APP_AUDIO`, 0.1.9, went with 1.0.0: every app from `APP_MIN` sends its sound). The footer of the menu: `#verText` (the
page's version, and the app's with a radio), then `.mlinks`: Releases (the latest release) and GitHub.

The page carries the radio app: `web/KScope-PC.app`, the row `#appRow` (an `<a download>`) with `#appVer` (`'KScope-PC ' + APP`,
`APP` in `core.js`). `sw.js` keeps it with the page's files (FILES), so it downloads with no internet; `tools/bundle.py` puts it in
the one-file page as a data address. `the_radio_app_it_carries` (theme install) and the workflow hold the copy to `bash app/build.sh`.

## The sound on the computer (app 0.19 and newer)

- `protocol.js`'s parser takes two kinds of frame: KScope's (`AB CD`) and the sound's (`A5 5A`, the audio frame) -> `parser.onAudio`.
- **Audio Out** in the top bar, which holds only the sound (0.74: the sweep's numbers are `#sweepInfo` under the waterfall, in
  `.wfr` before `#wfSub`; the noise chip is gone): from the left `.chips2` with `#audChip` - a USB plug and its words in
  `#audTxt`, then `#aout`: REC (`#aRecG`: the dot, `.rectxt`, the time `#aRecT`), the volume (`#aVolG`: a speaker), Audio Out (`#aoutL`:
  headphones; `#snd`), then the settings. Icons are symbols in the page's sprite (`i-usb`, `i-vol`, `i-head`).
- **The bubbles' words on their middle** (`.chip`, `#connText`, `#audTxt`): `text-box: trim-both cap alphabetic` and a padding of
  `(26px - 1cap) / 2`, inside `@supports` (older browsers keep the flex centring). A chip that is shown or hidden by a rule uses
  `display: var(--chip-d, inline-flex)`: an inline-flex chip's words are an anonymous box that cannot be trimmed. Vol, Rec and `#audChip` are there only with Computer (`.aout.pc`). `#aout` never
  shrinks; the chips do. The stream's settings and the numbers are in the menu (`#audSect`: `#aPath`, `#aRate`, `#aClean`, `#aStats`).
  The now card and the Receiver card have nothing of it but the Squelch row.
- `S.snd` is where the sound goes: `radio`, `pc` or `mute`. `soundApply()` tells the radio: the squelch (`sqNow()`: the user's choice
  with Radio, Off otherwise - the radio's speaker is the squelch's) and, for an app that has it (`audioOk()`), AUDIO: the rate, RAW,
  the FM receiver's speaker, the stream on. It is called on a click, after Connect (`appUp`), and when a FM station starts while Mute.
- `onAudio(f)`: the sample clock (`KScopeAudio.SampleClock`) counts what was lost from the frames' indexes; a gap is filled with a
  straight line (`bridge`); the samples go to the player. Nothing is played during the page's own silent measuring (`S.calib`).
- The player (`KScopeAudio.Player`) is an audio worklet, started by the click on Computer (a browser plays only after a click, so
  where the sound goes is not kept over a reload). It resamples to the sound card's rate and trims its speed by up to 2 % to keep about
  0.15 s waiting: the radio's clock has no crystal (the owner's radio: 38253 Hz for 38400).
- **Nothing starts or stops at once** (0.8.0, `FADE` 20 ms in `usbaudio.js`): the worklet fades the sound in when it starts (and after
  it ran dry), fades out the last 20 ms of what came when nothing more comes, and fades out and in at a **splice**: where the radio
  started its stream again (app 0.2.1 marks that frame: cfg bit 3, `f.start`; the FM chip and the main receiver, a new frequency, a
  redraw, a rare command) or the rate changed - each part plays at its own rate, nothing waiting is dropped. The worklet counts what
  was written and read from the start (`wc`, `rd`); a splice is a place in that count. It tells the page when it plays one
  (`spliced()`), and the voice filter changes there (else when what waits has played). The volume glides (10 ms); the filter's
  corners glide (15 ms); the squelch opens over 15 ms; Radio and Mute fade the sound out (`master`, 20 ms) before the context is
  suspended. Checked headless (the worklet's code run in Node: no step larger than the tone's own at a start, a splice with another
  DC and phase, an end, a rate change, the volume from 1 to 4) and in the browser (theme `audio`).
- `audioStats()` twice a second: the chip in the top bar and the numbers in the settings. kB/s is over the last two seconds; the
  rate is over the whole stream, once 5 s have told it.
- The same timer **checks that the radio did as told** and tells it again (at most every 3 s): Computer, something to hear for 1.5 s and
  no frame; or frames while Audio Out is not Computer. A new connection (`appUp`) and a pause of 1.5 s start a new count.
- **Voice filter**: three biquads after the worklet (a high-pass at 200 Hz, a fourth-order low-pass at 3400 Hz); off, their corners
  move out of the way. Not for the FM radio (`S.state.fm`).
- **Recording** (`recStart`, `recStop`): the frames' samples (gaps bridged) into a `KScopeAudio.Recorder`: blocks of a million samples, 16
  bits each, already as the WAV holds them (an hour at 38.4 kHz: 276 MB; it was an array a frame, some 1.3 GB). `parts()` gives the
  WAV's head and the blocks, and the file is a Blob of them. An hour at most (`REC_MAX`), then it is saved by itself.
- **The squelch of the computer's sound** (`audioGate()`, called for every STATE): with Computer the radio is told squelch Off (its
  speaker closed) and the page gates the player (`Player.setGate`, a gain node after the filters): Auto open while `S.state.level` is at
  or over `listenThr()` (the threshold, a channel's own, plus `loffNow()` - what the radio's squelch goes by) and `SQ_HANG` (0.4 s)
  after; Open always; Off never; the FM radio always; between stops (the radio sweeps) always shut, or the noise that waited in the
  player would be heard when the radio carries on. The Squelch row is pale only with Mute.
- **The Audio view** (RF | Audio, `#specView`; the end of `audio.js`): two canvases of its own (`#aspec`, `#awf`) lie over the band's
  two, sized after them (`avSize`), shown by the class `aview` on the card. `avFeed` keeps the last 1024 samples as they came;
  `avTick` (20 a second) makes the spectrum (a Hann window, `avFft`, dB under full scale) and every second tick a waterfall row;
  `avDraw` draws both with the band's margins, fonts and colours (`cmap`, `wfSpan`). The band's picture and its mouse are not touched.
  `avUi` (from `audioUi`) lets Audio be chosen only with Computer and an app that sends the sound, and goes back to RF otherwise;
  the button is then `.off` with `aria-disabled` and a `data-tip` (the ? tips' code in `store.js` serves `.hastip` too), not `disabled`.
  When the sound stops (0.8.0): from `AV_QUIET` (0.2 s with no frame) nothing new is measured; with Smooth animation `avTick` lowers the
  last line 3 dB a tick and `avDraw` fades it (`S.av.lineA`, gone at 0.7 s, when `avLive` ends), then the words fade in (`S.av.msgA`).
  The waterfall keeps time (0.8.0): a row every second tick whether sound comes or not - `null` in `S.av.rows` for a tenth of a second
  with none, painted as the picture's ground; with nothing but empty rows left the list is emptied and nothing is moved.
  `avTick` runs while the sound can come, whichever of the two is shown (so the waterfall is whole when Audio is chosen), and draws
  only for Audio.
- **A new app is told first.** `write()` (`link.js`): before a command that sets the radio going (`STARTS`: RANGE, LIST_START, LISTEN, FM)
  while its last state is idle, `soundApply()` - the squelch and Audio Out. An idle radio may be an app that just started and knows
  neither. This covers the scan the page starts again by itself, a Start after a pause, a click on the spectrum, the FM radio.
- **⚙ Pause sweep for FM in Audio** (`avSweep()`, called for every STATE, from `audioUi` and when the view changes): while `S.av.on`,
  Computer, the FM radio plays and a sweep is on, PAUSE once (`S.avPaused`; again after 1.5 s if the radio did not take it); when one of
  these ends, RESUME if it is still paused. `S.avKeep`: the user pressed Resume meanwhile (`$('go')`), so it is left running until the
  view changes. A pause that was the user's (`paused` already, `S.avPaused` not set) is never undone. The top card's line is `AV_NOTE`.
- ⚙ Top card always visible: `.side:not(.unpin) .nowcard` has a 1 px amber ring (a box-shadow).
- The demo radio sends a sound too (`demo.js`, `audio()`); `kscope.demo.adrop = 0.25` leaves frames out, for the tests.

## The flows worth knowing

**A sweep ends** (`onPoints`, the radio flags its last frame): the noise floor (`S.floorF` followed slowly,
`S.floor` in whole dB), the automatic threshold, `learnChannels`, the warm-up's end, `autoY`, a waterfall
row (`addRow`).

**The warm-up's end:** `S.learning = false`, `S.ruleHold = true`; then, in this order: `sendThr(true)` (each
channel's threshold), `calibrate()` (the silent measuring; `S.loff`), `sendRule()`; `S.ruleHold = false`.
While `S.learning` or `S.ruleHold` the rule sent is "no stop".

**Channels' thresholds** (`learnChannels`): `S.base[k]` the channel's noise (falls quickly, rises slowly),
`S.npk[k]` the loudest of its noise (at most 25 dB over `S.base[k]`), `S.cthr[k]` what the radio gets
(dBm + 160; 0 = the common one; 255 = skipped). Without "Ignore channels noisy" a channel's noise counts
only up to 12 dB over the common floor.

**The end of a stop:** the radio's from app 0.18. `sendRule()` sends `loffNow()` with the rule: `S.loff` as
measured, or `LOFF` by speed. The page's own end-of-stop block is gone in 0.57
(the page needs app 0.18: `APP_MIN`, `verAtLeast`, `oldApp()`, `linked()`; `appUp()` refuses an older app).

**Drawing:** `feed(k, x)` keeps `S.disp[k]` by the Trace choice; `target()` gives the values to draw (F4HWN:
128 smoothed columns read back at the points); `glide()` moves `S.view` to them a frame at a time when
Smooth animation is on (a rise at once, a fall gliding); `drawSpec` draws `shown()`. `Y(d)` and `dbAtY(y)`
are each other's inverse (F4HWN stretches the bottom of the scale: `squeeze`, `unsqueeze`).

**The waterfall:** `wfData` keeps the readings of the last 180 rows; `wfOff` is the picture, a column a point
or, with more points than pixels, a column a pixel showing the strongest of its points; `wfBuild` paints it
again for a new width. In a range a point's column is centred where the spectrum draws that point.

**Receiver:** `sendRx()` at every Start and on a change; a change while scanning starts the scan again.

## Storage (localStorage)

| Key | What |
|---|---|
| `kscope-settings-v1` | every setting, the range, the lists, the skips, the threshold; `traceSet`, `speedCSet` mark settings saved since the defaults changed |
| `kscope-layout-v1` | the controls' width, the spectrum's share, Activity's height |
| `kscope-folds-v1` | the folded cards |
| `kscope-guide-at` | the guide's subject read last |

`restore()` holds five one-time migrations of old saved values (AUDIT.md, B4).

## The test hook

`S.test = { calibrate, onState, learnChannels, autoFilter, addRow, drawSpec, drawWf, wfCols, X, Y, dbAtY,
feed, target, f4Y, f4peak, wfOff }`. The page tests call these directly.

## Words on buttons

Every button's and row label's words are in a `span.qt`, which the stylesheet trims to the capitals
(`text-box: trim-both cap alphabetic`), so they sit on the middle in any font. `capWrap` does it at the start
and a MutationObserver for whatever the script writes later (`CAPS` lists the selectors). Set a button's words
with `textContent` as before.

## Touch and small screens

`TOUCH` (no hover, a coarse pointer) sets `touch` on `<html>`: a tap listens; no zoom, no dragging, no hover
cards. The page does not zoom (viewport, `touch-action`). Breakpoints in `kscope.css`: 900 px (one column),
520 px, 380 px; the Activity table has a container query (680, 540 px).

## Added in 0.57

- **Errors:** `pageError(e)` (console + a toast) from `window` `error` / `unhandledrejection` and from the
  `try` around `parser.push` in `readLoop`: an error of the page's own is no longer a disconnect.
- **Under the pointer:** `S.hov = { k, ev, on }` set by `hover()`, cleared by `hoverEnd()`; `hoverTip()` writes
  the card and is called again at each sweep's end and on a listening state. `drawSpec` and `drawWf` read
  `S.hov` for the outline. `colX(k)` is a column's middle for both kinds of scan.
- **Flags:** `S.marks` (a Set of memory channel numbers), the `.flag` button in a channel's row, saved as
  `marks`; drawn in the bars loop (pointer, name, bar) and in the waterfall (a cap), in the mark's colour (a star since 0.58, coral since 0.59).
- **Crowded names:** in the bars loop `every = ceil(11 px / bar width)`.
- **CSV:** a cell that begins with `= + @`, a tab, a CR, or a `-` that is not a number gets a leading `'`.
- **Head:** the viewport allows zoom; `TOUCH` rewrites it to no zoom; description, theme colour, an SVG icon.
- `S.test` also has `oldApp, linked, verAtLeast, appUp, hover, hoverEnd, hoverTip, pageError`.

## Added in 0.58

- **The level over the noise:** `noiseScale(nz)` fills `#nMark` (the mark and the dimmed part) and `#nScale`
  (the row is there in every state); `renderNow` gives it `S.floor + loffNow()` while listening, `S.floor`
  with the FM receiver, `null` otherwise, and writes "+N dB" into `#ll` (now `innerHTML`, escaped).
- **The channel listened to:** `S.lwant = { k, f }` set by `pick(k)` (a click on a bar or a column, a row's
  play button), cleared when a listening ends and in `resetData`. `listK(f)` is its place (the chosen one, else
  the first on that frequency), `nameL(f)` its name; a session keeps `k` and `name` for Activity.
- **The bar after listening:** `S.lbar = { k, v }` is the sweep's reading of the bar the listening moves;
  `barBack(k)` in `onState` puts it back when the listening goes elsewhere or ends.
- `traceMode()` gives `live` for `f4hwn` in a channel scan. `overThr(k)`: the bar is orange. `MARK`: the
  mark's colour (`--mark` in the styles). The bands' handler sets 100 kHz for `88,108`.
- `demo.js`: `KScopeDemo.extra`, more channels, set before the demo starts.

## Added in 0.59

- **Channels by Number:** `byNum()`, `orderScan()` fills `S.scan.at[place] = k` and `S.scan.pos[k] = place`
  (`k` is the radio's index, by frequency); `slot(k)` is the place. Every x of a channel goes through `slot`
  (the bars, the ring, the listening line, the waterfall's columns, `colX`), and `kAt` turns a place back into
  `k`. All data stays by `k`. `renderChannels` sorts the list by number and drops the band captions.
- **F4HWN's trace** in `drawSpec`: the fill and the line are drawn twice, clipped under and over `Y(thr())`.
- **The top bar:** `svg.lg` in `.logo`. `MARK` and `--mark` are coral.

## Added in 0.60

- **`snapshot()`** is the settings as one object; `save()` writes it (not while `S.noSave`), the export and
  `setupNow()` read it. `cleanSaved(v, part)` is the only way in for settings from outside (a file, a
  set-up): a whitelist of keys, short plain strings, whole numbers in range. `restore()` skips a choice whose
  control is not there and is called in a `try`.
- **Set-ups:** `S.setups = [{ name, words, p }]`; `renderSetups`, `applySetup` (sets the controls without
  their handlers, then starts the scan if one runs, else sends the receiver and the rule), `cleanSetups`.
- **The step over a reload:** `restore()` sets it after the other choices and `S.stepKept` keeps the start
  from calling `stepFromPoints()`. `fmStepSet` in the saved object marks the one-time FM bc change.
- **Marked:** `S.list === 'marked'` in `inGroup`, `groupName` and the groups' row; a star's click renders the
  list again. **Contrast:** `wfSpan()` in `paintRow`; `#wfCon` builds the picture again with `wfBuild`.

## Changed in 0.61

- `.nc-main` gets the class `noscale` from `noiseScale(null)`: the scale's row is taken by the words, which
  stand on the middle (`.nb-text` over rows 3 - 4). The last row of the grid is `1fr`.
- `#setups` is the last child of `#scanCard`. `#wfTitle` is gone. `.groups button` is an inline flex box.

## Changed in 0.62

- **Two dBm scales:** `resetData()` (every Start) keeps `S.ylo`, `S.yhi` and `S.yManual` per kind of picture
  in `S.ySave` (`spec` for a range, `list` for channels) and brings the other kind's back; `S.yKind` is the
  kind shown.
- **The versions:** the page's is `PAGE`; the app's is `S.info.version`. `setConn()` writes the menu's foot
  (`#verText`); the top bar says "Radio App N".

## Changed in 0.63

- **The line at rest:** `renderNow()` gives `#listenCard` one of `is-off`, `is-ready`, `is-paused` (beside
  `is-run`, `is-listen`, `is-fm`); the styles colour `.sweep` by them.
- **No radio:** `emptyState()` sets `body.noradio` and `inert` on the cards when `linked()` changes. The tests
  connect the demo before they use a control.
- `fmt(f)` writes the decimals a frequency needs (it is what `fmtIn` was). A click on the spectrum listens
  while paused too; the double click's own path is gone.

## Changed in 0.64

- `emptyState()` gives `.piccard` the class `picoff` (and `inert` to its title row and the Contrast line) while
  the panel is shown and no radio is linked; the styles make the field lighter and hide the waterfall.
