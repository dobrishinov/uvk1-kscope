# Changelog

Versions have three numbers from 0.8.0 / 0.2.0 on. The entries below them keep the names they were made under: page 0.74 is 0.7.4,
app 0.20 is 0.2.0, 0.19 is 0.1.9, 0.18 is 0.1.8.

## KScope 1.0.2 (page 1.0.2, radio app KScope-PC 1.0.2): the radio's battery

- **The battery is read all the time** (issue #13, reported by goopaga, Paolo IU4MJW, thank you). KScope-PC drew the battery on the
  radio's screen but never took a new reading, and while an app runs the firmware takes none either: the screen showed for a day what
  it had read at the start, and the radio ran down with no warning. Now the radio app reads it once a second. While the sound goes to
  the computer it does so between two samples of the sound, with the ADC's inserted conversion: the sound does not stop for it. Tried on
  the owner's UV-K1 as a test build: two hours at 38.4 kHz, 7102 readings, no stop. While the sound streams the radio's screen stands
  (a redraw would cut the sound), so there the page is the one to look at.
- **The battery on the page:** `73 % · 7.95 V` in the top bar, at every width (on a row of its own where there is no room). Amber from
  20 %, red from 5 % with one notice, which stays until it is closed; a new one only after the battery was over 10 %. The per cent is
  the radio's own, made by its firmware for the battery type set on it, so it follows the radio's screen on every radio. Nothing in the bar moves when the numbers change.
- **A new frame in the protocol, BATTERY (0x8A):** the battery type, the volts and the per cent, once a second, for programs of others too
  (`docs/PROTOCOL.md`). STATE is as it was.
- **An older radio app says so** (#5): "Radio App 1.0.1 · 1.0.2 available" in the top bar and one note with what is new and where to
  get it, each time the radio comes or another app is started on it, with no reload. Nothing is blocked. "1.0.2 available" is a link to the
  latest release.
- **The mode it listens in** (#6): `AM · Auto` or `FM · Auto` in the top card is what Mode Auto took; `AM`, `FM`, `USB` alone is chosen by
  hand.
- **The page's version beside its name** (#7), small, up at the name's end, on a phone too (and in the settings' foot, as before). The icon before
  the name is a little smaller, and to 900 px the name stands without it.
- **The radio app's version on the radio's screen** (#9): `KSCOPE 1.0.2` at the top left. The word in the middle (USB, PAUSED, LISTEN, STAY) moved
  three pixels to the right, and touches neither the version nor the battery, also at 100 % or with the battery in volts.
- **The channel's number in the tip** (#8): `Ch 10` after the name, as in the channel list and as `CH-0010` on the radio; in a range all
  the channels on that frequency.
- **From Main to the FM receiver without the hiss** (Audio Out: Computer; heard on the owner's radio, and gone there with this app). The FM chip was heard from the moment it
  was turned on, while it still tuned. It is muted for its first 200 ms now, as it already was (60 ms) from one station to another.
- **FM to Main: the voice filter waits for the change.** It could come some 10 ms early, on the last of the FM station.
- **More room for the sound on the computer.** The page opened the port with the browser's own buffer, 255 bytes, 4 ms of the sound at
  38.4k, and the radio holds only 11 ms: a page busy for longer could make the radio wait and lose samples. It now asks for 64 KB, about a
  second. Not yet measured with a radio: the count of lost samples in the top bar tells.
- **The cable: USB-C to USB-C works on computers, too** (tried by the owner). 1.0.1's documents and guide said that it does not. The radio does not
  charge over it, the noise of the 5 V line is not there, and on a phone it may not work; the ordinary USB-C to USB-A cable stays the
  recommended one. A new picture, `docs/images/usb-cables.svg`, in place of `usb-cable-a.svg`, and the three cables drawn in the page's guide
  (Getting started, What you need).
- **F4HWN v8 and the UV-K10 Pro: experimental.** F4HWN v8 came out on 22 December 2026. The same `KScope-PC.app`, installed with UV Studio,
  runs on the owner's UV-K10 Pro with v8; the UV-K1 with v8 is not tried yet. "Connect your radio" on the page names the radios and their
  firmware, and says what is experimental.
- **"not connected"** stands on the middle of its bubble (#10: with no capitals it looked low).
- **Step on a small screen** (up to 620 px) is as wide as the card (#11); how many points it makes stands at the right of its name.
- Between 901 and 1240 px with Audio Out: Computer the top bar has two rows: the kB/s and the battery are on the second.
  No line before REC there: nothing on its left to part it from.
- The radio app needs F4HWN's system information service (`--require sysinfo`), which its Fusion edition - the one with apps - has. 4024 of
  4096 bytes of code (72 free), assets 3726 of 3840, least stack 1068 bytes. Its byte in STATE is 102. The fields of `st_t` were put in order
  of size: that made the room.
- Tests: the battery in the bench (with and without the sound, at the three rates, each reading between two samples, a reading of 0, a
  sampler that stands); the FM chip's start (muted, let through, first sent); the top line of its screen; a page theme `battery`; seventeen new planted faults; `--whole-pixels`
  draws the words as wide as GitHub's browser does (a phone's top bar had two rows there, at 385 - 390 px).

## KScope 1.0.1 (page 1.0.1, radio app KScope-PC 1.0.1): 8.33 kHz for the airband, AM on the radio's own stops

- **The step 8.33k** (issue #3, asked by ErikS-web; PR #4 by kanalia7355 showed the way, thank you). It is the airband's channel
  spacing, 25/3 kHz **exact**: the radio app 1.0.1 sweeps point k at `first + floor((2500k + 1) / 3)` in 10 Hz, so every point is an
  airband channel to the 10 Hz (118.00833, 118.01667, 118.025 ... 136.99167). A plain 8.330 kHz step would drift 0.0033 kHz a point,
  7.6 kHz across 118 - 137 MHz, nearly a whole channel at the top. The page draws, reads and listens with the same formula; the
  demo radio sweeps it too.
  - **Air** sets 8.33k (as FM bc sets 100k). **Points never picks it**: elsewhere it is no raster.
  - Frequency's tuning has 8.33k too: + and - move along the 25/3 kHz grid (from 118.004: 118.00833 up, 117.99167 down).
  - The Step grid has six columns (two rows of 6 + 5); with a font wider than the page's own its words get a size smaller rather than overflow.
  - **The side rail is 370 px at its narrowest** (it was 340; 370 stays the default). At 340, Frequency's six tuning steps ran 1 - 2 px
    out of their buttons and Step's words had to shrink; a narrower width saved before comes back as 370.
  - With a radio app older than 1.0.1, 8.33k is greyed ("Needs Radio App 1.0.1"), and a saved 8.33k becomes 12.5k.
- **Mode Auto is AM in the airband also where the sweep stops by itself** (issue #2, by ErikS-web). The page sent AM for its own
  listening, but the radio's own stops always listened in FM. Now the radio app listens in AM on a stop in 108 - 137 MHz with Mode
  Auto. A channel scan cannot yet listen in each channel's stored mode (FM / AM / USB): F4HWN's app API gives a channel's frequency
  and name only. Asked of F4HWN (`docs/handoff/06-NEXT-STEPS.md`); until then, Mode AM by hand for AM channels outside the airband.
- The channels' search box: "Find: name or frequency" sat about 1 px low; now on the magnifier's line (seen by the owner).
- `.gitignore`: `Thumbs.db` (as on GitHub).
- **The cable, said plainly** in the README, the manual (EN and BG), the guide and the release checklist: an ordinary USB-C to USB-A
  data cable, not the Kenwood two-pin programming cable (K1); KScope talks to the radio only over USB-C. A phone or a
  USB-C-only computer needs a USB-C to USB-A adapter (OTG). A picture of both (the owner's). It was said here that a USB-C to USB-C cable
  does not work: that was wrong, see 1.0.2.
- The radio app: 3928 of 4096 bytes of code (168 free), assets unchanged, least stack 1084 bytes. Its byte in STATE is 101.
- Tests: the app's 8.33k points and its AM on a stop in the bench (both fail with 1.0.0's code); a page block for 8.33k (offered,
  never from Points, Air, the exact points, tuning, greyed with 1.0.0, kept over a reload, a phone, the narrowest rail); 7 new faults.

## KScope 1.0.0 (page 1.0.0, radio app KScope-PC 1.0.0): the first public version

The owner's list of 7 December 2026 for the version that goes to GitHub; each visible part shown to him as a picture first. It was
made as page 0.8.0 and radio app 0.2.1, and is published as 1.0.0 (below); the parts that name 0.8.0 and 0.2.1 are that work.

**1.0.0, and the radio app inside the page (12 December 2026, the owner's wish)**

- **The versions.** The page and the radio app are both 1.0.0. Each keeps a version of its own, of three numbers, and the first
  number is shared: a page 1.x works with every radio app 1.x from 1.0.0 on; both go to 2.0.0 together only if what they say to
  each other changes. A page alone raises only its own number, and nobody reinstalls the radio app for it (`docs/RELEASE.md`, "The
  versions").
- **Download the radio app** in the settings: the page carries `KScope-PC.app`, the one it was tested with (its version at the
  right of the row). The service worker keeps it, so it downloads with no internet; the one-file page has it inside. The menu's
  foot says **Releases** (it said Radio app).
- The page asks for radio app 1.0.0 or newer ("update it to 1.0.0"); a radio app with another first number gets "newer than this
  page". The radio app's byte in STATE is its three digits: 100 is 1.0.0 (the page read 100 as 0.10.0 before).
- The radio app 1.0.0 is 0.2.1's code, its version (the text and the byte), and the scan of all 1024 channels (below). The workflow checks that the copy the page
  carries is the one built, byte for byte, with the version the page says. New page tests (the download, from the page, from the
  one file and with no internet; the versions) and two faults for them.
- **A channel scan takes every ticked channel, all 1024 of the radio's memory if you like** (it was up to 256). The radio no longer
  reads the channels into a table and sorts them by frequency: it keeps only which are ticked, and reads each channel's frequency from
  its memory when its turn comes. The table's 1.5 KB went; each channel's own threshold now has 1024 places, so THR takes a u16 first
  place. The radio's least stack went from 324 to 1084 bytes; the code is 3872 of 4096 bytes.
- **The order: the channels on the VHF input (under 280 MHz) by number, then those on the UHF input by number.** The first build swept
  in channel order alone; on the owner's radio, whose memory pairs each VHF channel with a UHF one, it jumped bands at every step, the
  levels were read before the receiver had settled (the noise 15 - 25 dB high and jumpy) and it stopped on nothing for 0.4 - 2 s, again
  after each Continue. With VHF or UHF alone it did not. Now the receiver changes band twice a sweep, as when it was sorted by frequency.
  Each scan also starts at its first channel (a new scan in the middle of a sweep began where the last one was: its first sweep's
  places were off). The page sweeps in the same order and still shows the channels by frequency, or by number (⚙ Channels by). New
  checks: all 1024 ticked (the two passes, a threshold at place 1022), a new scan in the middle of a sweep, and with the real app and
  the page together each bar is the channel the radio measured (a memory that mixes VHF and UHF).
- **The pictures of the page** in the READMEs and the manuals are real ones from the owner's UV-K1 (13 December 2026): broadcast FM on
  the FM chip beside a sweep, 123 channels, a range of 18 - 226 MHz, the Audio view (`docs/images/kscope-*.png`); the picture for links
  and the post covers are made from them. The test that took the README's pictures of the demo now takes them for itself only.
- The final check before publishing: `APP_AUDIO` is gone (every radio app from 1.0.0 sends its sound) and the manuals no longer ask for
  0.1.9; the Bulgarian README, NOTICE and the handoff brought up to date. A picture for links to the page and the
  repository (`docs/images/social-preview.png`, named by `og:image` in both `index.html` files).

**The guide on the page (12 December 2026, the owner's wish; still 0.8.0)**

- **The KScope guide**: the book in the top bar (before the settings), and the last row of the settings. A window with 18 subjects
  on the left and the text of one on the right: getting started, the page at a glance, the radio app, a range, channels, Frequency,
  the picture, the threshold, listening, broadcast FM, the sound, the Audio view and recording, Activity, the keys, how to scan, the
  settings, help, and the words you will meet. A search finds a word in every subject; a subject found opens with a click. It opens
  at the subject read last; Esc, its X or a click outside closes it, and the page's keys (Space, the arrows) rest while it is open.
  On a phone the subjects are a row of chips. In English: the page's font has no Cyrillic; the manual is in Bulgarian too.
- The window is `web/guide.js`; the text is `web/guide-text.js`. New page tests
  (theme `guide`) and three faults for them.

**The radio app 0.2.1 (10 December 2026)**

The owner saw a few dots on the radio's screen with 0.2.0 and reproduced them; the whole app was gone through again for it.

- **No dots on the radio's screen.** The sound to the computer is sampled into the screen's memory; the screen was cleared a moment
  before the sampler stopped, and a sample could land on it (more likely at 38.4k). The sampler now stops first.
- **Not stuck on PAUSED.** A Resume from the page while the sound went to the computer (the Audio view's own pause and resume) left
  the radio's screen on PAUSED. It is redrawn now.
- **The radio's screen saver.** Set in its menu, the app ended it at once and the backlight never went off (and the saver would have
  drawn into the sound's memory). The app no longer asks for the saver: the backlight goes off after the radio's time.
- **A channel scan sweeps what the radio read**, never more than that whatever count the page sent.
- **A text 2 bytes too long** on the range screen: the FM line, shorter now (`FM 105.400 ON FM CHIP`), fits its buffer. Harmless as
  built.
- **The squelch's Auto follows the threshold** while the radio stays where the page said: a new threshold (the line dragged, typed)
  reached it only at the next listen.
- On the page: **a new Mode or Gain while listening on a typed frequency** now reaches the radio. It sets them when it starts
  listening, so the page tells it to listen there again; before, they changed nothing until the next tune.
- **A mark where the sound starts again.** The first audio frame after the stream started (again) has cfg bit 3: a new source (the
  FM chip and the main receiver), a new frequency, a redraw. The page fades out and in there (below). A page before 0.8.0 would leave
  that one frame out.
- On the page: **the sound on the computer never starts or stops at once.** It fades in and out over 20 ms: at a start and an end,
  after it ran dry, at the radio's mark (the FM chip to the main receiver and back; the voice filter changes there too), at a new
  rate (nothing waiting is dropped any more), when the squelch opens (15 ms), when the volume moves, and with Radio or Mute.
- On the page: **M on the radio (FM OFF) keeps the FM receiver off.** With On a signal: Listen the page puts the strongest station
  on it at a sweep's end by itself, and did so after M too: a moment later another station played, and M looked like "next". The
  page now tells M from what it asked for itself and holds, as after the FM card's Stop.
- On the page: **a recording is kept in blocks** of a million samples: an hour at 38.4 kHz is 276 MB, as the file. It was an array a
  frame, some 1.3 GB an hour - enough to bring the tab down.
- On the page: **a tab in the background keeps the radio going.** The radio takes the computer for gone after 5 s with no frame, and
  a hidden tab's timers can be held back to once a minute: listening, it went to WAITING. The page now answers the radio's frames
  with an ALIVE, and its HELLO is ticked by a worker.
- On the page: **a network that does not answer** (a Wi-Fi with no internet, a weak signal) is waited for 3 s, then the page opens
  from what was kept. It waited for the browser to give up.
- On the page: **the threshold goes down to -128 dBm**, the lowest the radio can be told (one signed byte). It went to -140, and the
  radio stopped from -128 while the line stood lower.
- Version **0.2.1** (byte 21). The code is 3808 of 4096 bytes (288 free), the assets 3670 of 3840, the least stack 324 bytes. New
  checks in `tests/test_audio.js` (the screen the same with the sound and without it, after each of 12 commands; the sampler model now
  writes what was due when it is stopped, as the chip) and `tests/test_kscope.js` (the saver, a short list, the squelch and a new threshold) and
  `tests/e2e_radio.py` (Mode on a typed frequency): they fail on 0.2.0 and pass on 0.2.1. Not tried on a radio yet: `docs/TESTING.md`,
  rows A32 - A41.

**The radio app (0.2.0, 7 December 2026)**

- **Its name is KScope-PC**: in the radio's Apps list and as its file, `KScope-PC.app`. The owner's wish: the name says that the app
  only works with a computer. On its own screen the corner still says `KSCOPE`; the project, the repository and the page stay KScope.
- **`[M] FM OFF`.** While the FM receiver plays, M turns it off first (as before), and the key row of the range screen now says so; it
  said PAUSE (or RESUME), which M did only at the second press. After the station is off the row is PAUSE / RESUME again. Found while
  the screens were photographed for the manual.
- Version **0.2.0** (three numbers; the byte the page reads is 20, as 0.20's). The code is 3788 of 4096 bytes as before, the assets
  3658 of 3840 (20 more: the words and the choice), the least stack 340 bytes. Tried by the owner on his radio on 7 December 2026.

**The page**

- **It can be installed, and opens with no internet.** A manifest and icons (the page's own mark) make Chrome and Edge offer to
  install it from GitHub Pages; a service worker keeps the page's files in the browser - the network first, so a new version shows as
  soon as there is internet, and what was kept when there is none. The address on the radio's screen (the repository's root, which
  only sends the browser on to `web/`) has a small service worker of its own, so that address opens with no internet too. From a
  file on the disk nothing changes; the one-file page has no manifest link.
- **Nine defaults changed** (for a new visitor; settings already in a browser stay): Start on connect on; A threshold per channel and
  Ignore channels noisy from the start on; Carry on 2 s (3); Margin +15 (+10); Speed Fast for a range (Normal) and for channels
  (Precise); the USB audio at 38.4k (19.2k) and RAW (STD). With Start on connect on, the demo radio scans by itself too. With the two
  channel ticks on, a station that is on the air from the start of a channel scan is taken for its channel's noise and does not stop
  the scan while it stays on (the manual says so, and how to turn it off); the scan stops on what comes up later.
- The README's two pictures of the page are taken with these defaults.
- **Versions with three numbers:** the page is 0.8.0; the app's version is written "0.2.0" ("Radio App 0.2.0" in the top bar; an older
  one "0.1.9", "0.1.8"), and compared part by part. The texts that name the app the page needs say 0.1.8 and 0.1.9.
- **The menu's foot:** the versions at the left; at the right **Radio app** (the latest release, where `KScope-PC.app` is) and
  **GitHub**. With a radio connected the links stand under the versions. The message for an app that is too old names `KScope-PC.app`
  and where to get it.
- **No line before Audio Out when it stands alone** (Radio, Mute): the lines in the top bar only part things, and there was nothing
  before it to part. With Computer they stay.
- The page's description (for search engines and for sharing) says what it is in the owner's words: an SDR-like spectrum and
  waterfall, a very fast channel scanner, the radio's sound over USB.

**Found by the owner the same day, with the 0.8.0 page, and put right before it is published (still 0.8.0)**

- **An error in the console** - "Cannot read properties of null (reading '64')". The channels' thresholds go to the radio 64 channels a
  frame, with a wait between the frames. With more than 64 channels in the scan, a range started while the frames were still going
  (Range, a band, Frequency) made the next frame look for the channels' frequencies, which a range does not have. An old fault; with "A
  threshold per channel" on by default the thresholds are sent in every channel scan, so it shows more easily. Nothing broke by it (the
  frames left over belonged to a scan that was over). Now the sending ends when the scan it started for is no longer the one going on.
- **The sound's waterfall keeps time.** In the Audio view it got a row only while sound came, so with the sweep going on it stood on
  the last thing heard, under "no sound now", and "the last 18 s" was not true. Now it gets a row every tenth of a second either way:
  empty while no sound comes. What was heard slides down and is gone in 18 s, and the silence between two stops is a dark band. A
  picture paused by hand stands as before. The owner chose this of three ways shown in words.
- **The settings menu kept its width.** With Audio Out on Computer and no sound coming, the one line of the sound's numbers is a
  sentence ("none: the radio sends while it listens or its FM radio plays"); it could not wrap, so it widened the menu's column and
  pushed the menu's right half out of the window (the owner's screenshot). The sentence wraps now, and the menu's column is the menu's
  width whatever is written in it.
- **The sound's line fades out.** When the sound stops (Audio view, Smooth animation on) the line glided down and vanished at once
  when the words "no sound now" took its place. Now it fades while it glides down - gone 0.7 s after the last sound - and the words
  come up after it in 0.3 s. From 0.2 s without a frame nothing new is measured: the last line is what glides, and the waterfall's
  rows are empty from there (they repeated the last sound for 0.7 s). With Smooth animation off it is as it was.
- **NOTICE and the comments no longer name where the USB audio's code came from.** The radio app is the same byte for byte (comments
  only).

**The documents**

- **README in English and Bulgarian** (`README.md`, `README.bg.md`), rewritten for a first visitor: what it does, the two parts, how
  to use and install it, what it is not.
- **A manual in English and Bulgarian** (`docs/MANUAL.md`, `docs/MANUAL.bg.md`): every screen of the radio app with a picture, every
  card and setting of the page, the sound on the computer, the defaults, the limits, what to do when something is wrong.
- **The radio's screens as pictures with notes**, ten of them and an overview, in the look of the owner's other apps' documents:
  `tools/doc/capture.js` takes every screen from the real app in the bench, `tools/doc/make_pics.py` draws them
  (`docs/images/radio*.png`). The old overview was out of date (its FM picture showed no FM).
- `docs/RELEASE.md`: the steps of the first publication, with the text for the repository's About line; the release carries
  `KScope-PC.app` under that name. `docs/TESTING.md`: rows A22 - A26. The handoff, the audit's state line and the protocol's note on
  the version byte follow.

**The page carries its font (9 December 2026, the owner's wish; still 0.8.0)**

- **Selawik instead of the system's font.** Until now the page asked for Inter and fell back to whatever the system had (Segoe UI on
  the owner's Windows, something else elsewhere), so it looked different from one computer to the next. Now it carries Selawik -
  Microsoft's open stand-in for Segoe UI, SIL Open Font License 1.1 - as two small files of its own (`web/fonts/`, regular and
  semibold, 15 KB each, as released), with the licence beside them and a line in NOTICE. Nothing is fetched from anywhere else.
- The files' two sets of line metrics are overridden with Windows' set, so a line is laid out the same on every system. There is no
  Bold file: what was 700 is 600 (the Semibold file), and the browser is told not to fake one. The canvases (the spectrum, the
  waterfall, the sound's picture) are written in the same font and drawn again once it has loaded.
- The page as one file has the two files inside it (about 40 KB more); the service worker keeps them for use with no internet.
- **The audit that went with it**, before against after, at seven widths from 1440 to 340 px and in six states (no radio, a range,
  channels and listening, the sound on the computer, recording, the menu): no box of the page changed its size (only the inline boxes
  of some words are a pixel taller, which moves nothing); no word is cut or out of its box that was not so before, and fewer are (the
  font is narrower than Inter, about as Segoe UI); in every control the words sit within 0.4 px of the middle (one borderless link:
  0.9 px). The digits are all one width, so the numbers do not jump. Not in the font, and so from the system's: Cyrillic, and a few
  signs (−, ▾, ★) - the page's icons are its own drawings.
- A check that both files are loaded and used by the page, its controls and the canvases, and that the one-file page has them
  inside; a planted fault for it.
- **No sign from the system's font, no emoji** (the owner: "one look everywhere"). The font has no arrows, no triangles, no gear, so
  those came from each system's own font - and a gear or a play sign can come out as a colour emoji on some phones and Macs. Now the
  page shows none of them: the small triangles before the channels' names on the spectrum are drawn; in the help ("Mouse and keys")
  the close button, undo / redo, the play sign and the four arrow keys are the page's own drawn icons, as on its buttons; the tips
  and the message for an old radio app say it in words ("the Up and Down arrow keys", "the download button", "Settings, at the
  bottom: Radio app"). The help also says "end KScope-PC" now. Two invisible no-break spaces went too.
- A check that every sign the page shows is in its font - its words (the hidden help, menu and tips too), its fields, everything the
  canvases write while it scans and plays - and that none stands outside a comment in its files; a planted fault for it.

**The last pass before publishing (the owner: "ready for GitHub? polish everything")**

- **The manual in the form of the owner's other apps' manuals** (he named Thermo's): the title and a Contents line, then What it does,
  Install and first start, the radio app's screens each with its picture and a table of its parts, Keys, the page card by card, the
  sound on the computer, Settings and what is saved (with the defaults), How it works, Levels and accuracy (with what was measured on
  a UV-K1), How to scan: situation by situation, Limits, Troubleshooting (You see / Likely / Do), Testing without a radio, Building,
  Versions. English and Bulgarian say the same, section for section.
- **The README in the same family's form**, in both languages: Features, the two parts, Requirements, Install, Quick start, Keys on
  the radio, How it works, Limitations, Good to know, Build, Tests, Repository, License.
- **`HANDOFF.md` in the repository's root:** one current file that is enough to take the work over - the state, the owner, the
  repository, how to build and test, the versions, the rules, delivering - with the seven parts in `docs/handoff/` behind it.
- **More exact about a station that is on the air when a channel scan starts:** with "Ignore channels noisy from the start" it is
  taken for its channel's noise *while it stays on*; when it goes quiet the channel's threshold comes down again (the code always
  did this; the first text said the scan would not stop on it at all).
- `tools/dev/links.py`: every relative link, picture and #heading in the documents is there (86 of them); the workflow runs it.

**The tests**

- The page's checks start from the nine old defaults (`BASE` in `tests/page/waits.py`, set before each page's first look), so each
  still checks what it was written for; a new theme, **install**, opens the page as a new visitor and checks the real defaults, the
  demo starting by itself, the foot, the lines in the bar, the manifest and its icons, that the service worker keeps every file the
  page loads under the page's version, and - with a local server that is then stopped - that the address and the page open again and
  the demo radio scans.
- The app's tests: two more checks for the FM OFF row (`tests/test_audio.js`).
- Everything was run for this version, before the points above: the page with its demo radio 230 checks, three times, all passing; the app in the bench 47 and 29
  checks and the random commands, passing; 23 planted faults, each caught (two new ones for the install theme); the narrow-screen
  check; names and formatting. The page with the real app in the bench: 52 checks - one of them (the new sweep after leaving the FM
  band) failed once in the first run and passed in the three after it; its wait looked only at the page's timers and now waits for
  the radio's answer too.
- For the points above (the owner's wish: for a small change only what it touches): the themes they touch, each run after its change - audio and
  threshold after the first three (70 checks), audio, layout, phone, settings and listen after the menu and the fade (152 checks) -
  and the page with the real app (52) both times, all passing; the planted faults of those themes caught, four of them new (27 in all
  now); the narrow-screen check; names and formatting; the app built again: the same bytes. Basics, waterfall, trace, receiver, fm,
  channels, noradio and install were not run again.
- **Then, on the final files, everything once more:** the page with its demo radio 234 checks, the page with the real app 52, the app in
  the bench 47 and 29 and the random commands, all passing; 27 planted faults, each caught; the narrow-screen check; names (249),
  formatting, the documents' links and pictures; the app built again: the same bytes.
- **For the signs** (a small change: only what it touches): the themes install, basics, channels, layout and phone (118 checks), the page
  with the real app (52), all passing; the planted faults of those themes caught (29 in all now).
- **And once more with the font, on the final files (9 December):** the page with its demo radio 235 checks, the page with the real
  app 52, the app in the bench 47 and 29 and the random commands, all passing; 28 planted faults, each caught; the narrow-screen check;
  names (250), formatting, the documents' links; the app built again: the same bytes; the one-file page with the font inside it.
- Not tested, and the owner's to see after publishing: installing from the real GitHub Pages address, the address with the network
  off there, the workflow on GitHub (it has never run there), page 0.8.0 with a radio, and the font on Windows, macOS and a phone (it
  was seen here in Chromium on Linux only).

## Page 0.74: a lighter top bar - the sweep's numbers under the waterfall, no noise chip (app 0.20 unchanged)

The owner's list of 7 December 2026 (the place chosen from three shown as pictures). The page only.

- **The sweep's numbers left the top bar** ("401 points · 0.5 s a sweep · 1.8 sweeps/s", and what stood in their chip: the channels'
  count, "at most 9000 points", "sweep paused · Audio view"). They stand under the waterfall on the right, before "newest on top · the
  last 99 s" (`#sweepInfo`). On a medium window the chip was hidden; there the mouse hints in the middle give way and the numbers stay
  whole. On a phone: Contrast, and what fits of the numbers.
- **The noise chip is gone** from the bar: the noise is in the Threshold card's header and on the top card's scale.
- The bar now holds only the sound: with Audio Out on Radio the headphones and the three choices; with Computer also the kB/s, REC and
  the volume. The line before the kB/s chip went with the chips it parted it from.
- **REC** in its button is as light as the time beside it (500; it was 700).
- **The top card's line of words** has more air over it under the scale (5 px; it was 2), and its last letter is no longer cut where
  the words just fit (seen with Segoe UI: the w of "Audio view"): the line keeps 3 px of room at its end.
- Tests: at the owner's wish not everything is run for small changes. Run for this one: the themes it touches (audio, basics, phone,
  layout, listen: 163 checks) and the test with the real app (52), all passing; each planted fault's place in the page was found, the
  faults themselves were not run again.

## Page 0.73: icons in the top bar, the bubbles' words on their middle, a ? for each sound setting (app 0.20 unchanged)

The owner's list of 7 December 2026, each part shown to him as a picture first. The page only.

- **Icons in the top bar instead of words:** a USB plug before the kB/s (he chose the plug of three), REC inside its button beside the
  dot (recording: the dot red and the time beside REC), a speaker before the volume, headphones before Audio Out (of two). Each keeps
  its hint, and "Volume" and "Audio Out" as its name for a screen reader. The bar is shorter for it: the words no longer have to give
  way under 1380 px. On a phone the headphones go (the three choices say what it is), on the narrowest the speaker too.
- **The words on the middle of their bubbles.** In the chips of the top bar the text sat above the middle - 1.5 px with Inter - and how
  far depends on the font (on a computer without Inter the page uses the system's, Segoe UI on Windows). Now the chips' words and the
  connection's are trimmed to their capitals, as the buttons' already were, and the padding makes up the 26 px: within half a pixel
  of the middle in the five fonts tried (Inter, Fira Sans, DejaVu Sans, Carlito, Liberation Sans). In the recording button the dot,
  REC and the time are one size and sit on one line.
- **⚙ USB audio: a ? for Path, Rate and Voice filter**, at the end of their rows in one line with the others. The section's own ? now
  says only what the section is.
- Tests: 220 checks for the page (the audio theme 40), 52 with the real app, 21 planted faults, each caught.

## Page 0.72: nothing from the speaker after the app starts again, the squelch shut between stops, a quiet FM radio in the Audio view (app 0.20 unchanged)

The owner's list after trying 0.71 on the radio (7 December 2026). The page only.

- **The radio's app left and started again while the scan was paused**, then Start: the radio played on its speaker for some seconds.
  0.71 told the new app where the sound goes only when the page started the scan again by itself; paused, it does not. Now it is one
  rule in one place (`write()`): an idle radio may be a new app, so before any command that sets it going (a range, a list, a
  listening, the FM radio) the squelch and Audio Out are told. A squelch chosen as Open or Off reaches a new app the same way.
- **Continue from a frequency with no signal let the noise through for a part of a second.** The squelch of the computer's sound was
  shut only while the radio listened; when it carried on, the gate opened and the 0.15 s of noise that waited in the player was heard.
  Now the gate is open only for something to hear: a listening over the threshold (or Open), or the FM radio.
- **⚙ USB audio: Pause sweep for FM in Audio** (ticked by default). The owner heard the FM radio cleaner while the sweep was paused,
  and his recording shows it: the noise over 15.5 kHz (where FM has no programme) is -104 dB per Hz while the main receiver sweeps
  and -108 paused, and what the sweep adds pulses about every 43 ms. So while the Spectrum card shows Audio and the FM radio plays to
  this computer, the page pauses the sweep; RF (or the FM radio off, or Audio Out away from Computer) starts it again. The top card
  says "sweep paused for the Audio view" and the sweep chip says so too. A Pause of the user's own is left alone; Resume pressed
  while the view holds the sweep keeps it running while that view lasts. While it stands nothing new is noted in Activity.
- **Small lines in the top bar** before the kB/s, Rec, Vol and Audio Out (the second of two shown). None on a phone, where these are
  rows of their own.
- Tests: 218 checks for the page (the audio theme 38), 52 with the real app, 21 planted faults, each caught.

## Page 0.71: the sound's things together in the bar, Audio plainly off, the pinned card's line (app 0.20 unchanged)

The owner's list after trying page 0.70 on the radio (7 December 2026; whether with app 0.20 or 0.19 he did not say). The page only.

- **The top bar** (he chose the third of three orders shown): the sweep's chips, then the sound's things together - the kB/s, Rec, Vol,
  Audio Out - and the settings. The kB/s and the recording are about what comes from the radio; the volume is beside Audio Out.
- **RF | Audio: Audio is plainly off** while the sound does not come to this computer: pale, a not-allowed pointer, and a tip at once
  ("Audio: disabled", and why). It is no longer a disabled button (those take no pointer, so they show no tip of ours).
- **Top card always visible** draws an amber line (1 px, `#f0a0309e`) round the top card while it is ticked. A shadow, so the card
  does not move by a pixel.
- **The sound's waterfall goes on while RF is shown**, whenever the sound comes to this computer: chosen later, Audio has the last
  18 s at once. With Audio Out on Radio there is no sound to take, and the old picture goes.
- **The radio's app left and started again** (EXIT, then KScope again) with Audio Out on Computer: the radio played on its speaker for
  some seconds. The page started the scan again but did not say where the sound goes; the check added in 0.69 caught it 1.5 - 3 s
  later. Now the page tells the new app the squelch and the stream first, then starts the scan. With the real app in the emulator:
  the speaker never opens.
- Tests: 213 checks for the page, 52 with the real app (the app leaving and coming back with the sound on the computer), 19 planted
  faults, each caught (this line said 20 in 0.71: a miscount).

## Page 0.70 and app 0.20: the squelch for the computer's sound, the Audio view, the top bar in order

The owner's list after trying 0.69 (7 December 2026). **Neither was tried on a radio yet**: app 0.19 with page 0.69 is the pair to go back to.

The page:

- **The top bar, from the left:** the chips (the sound's kB/s first, then the sweep's and the noise), "Vol" and the slider, "Rec" and its
  button, "Audio Out" and Radio / Computer / Mute, the settings. Vol, Rec and the kB/s come in on the left of Audio Out, which stays
  where it is. As the bar narrows: the noise chip goes (under 1600 px, with Computer), then the words (1380), then the sweep chip
  (1280); the chips give way, Audio Out never. A phone: Vol, Rec and the three choices are a row of their own.
- **A squelch for the sound on this computer.** With Audio Out: Computer the radio's speaker is closed and the page is the squelch: the
  Squelch row is live again. Auto plays only while the level the radio tells (five times a second) is over what the radio's own squelch
  goes by (the threshold, a channel's own where it has one, and what listening reads more); it stays open 0.4 s after. Open plays
  everything, Off nothing. The FM radio always plays. The sound waits 0.15 s in the player, so a word's start is not cut. A recording
  has everything, whatever the squelch.
- **RF | Audio** beside the Spectrum card's title: Audio shows the spectrum and the waterfall of the sound itself, in the card's own
  styles, over the band's picture (which goes on underneath, untouched). 0 to half the rate, in dB under full scale; the scale on the
  left is dragged and stretched like the dBm one; the pointer reads Hz and dB; Contrast and Smooth animation work on it; the waterfall
  is the last 18 s. It shows the sound as it comes from the radio (before the volume, the voice filter and the squelch). It can be
  chosen only while Audio Out is Computer (the sound has to come here to be shown) and goes back to RF by itself.
- **The dBm scale is the scale's alone.** Over it the mouse took the threshold line where the two met; now the line is taken only
  inside the picture, and a hint over the scale says what the mouse does there (drag, wheel, double click).
- The setting "Pin the now card" is called **Top card always visible**.
- Noise reduction for the sound was tried on the owner's two recordings (FM radio, 38.4 kHz) and he did not like it: left out. What was
  measured, and the idea for later, is in `docs/handoff/06-NEXT-STEPS.md`.

The radio app 0.20:

- **The FM radio no longer sounds for a moment on the radio's speaker** when it starts while Audio Out is Computer or Mute. The
  firmware's `fm_enter` opens the speaker itself; the app closed it only when the stream started, after the screen was drawn. Now it
  closes it in the same breath. With Audio Out: Radio, or a page that never said (0.67), the speaker stays open as before. In the
  emulator: closed within a millisecond. Whether nothing at all is heard on a radio is for the owner's ears.
- **The USB AUDIO texts are out** (the owner's radio never showed them and he prefers its usual screens): 148 bytes of assets back.
  While the sound streams the listening screen has no level line (the screen stands still then, and a level that stands says nothing).
- The overlay: 3788 of 4096 bytes (308 free); the assets: 3638 of 3840; the least stack left: 340 bytes.
- Looked at and not possible from the app: a higher level from the FM chip into the converter (the recordings use 13 % of its range).
  The firmware gives the app no call for the FM chip's volume.

The tests: 210 checks for the page (the audio theme 31: the bar's order, the squelch, the Audio view; the threshold theme: the
dBm scale); 27 for the app's sound (the speaker at the FM start, four cases); 16 planted faults, each caught.

## Page 0.69: Audio Out in the top bar, its settings in the menu, recording (app 0.19 unchanged)

The owner tried 0.68 with app 0.19 on the radio (6 December 2026): the sound on the computer is clean with nothing lost at the three
rates; the radio's buffer up to 184 of 446 at 38.4 kHz; the FM radio streams while a sweep runs and the graphs go on; no noise when the
backlight goes off; the battery reads right after EXIT. His list for the page:

- **Audio Out** (it was "Sound") is in the top bar: Radio / Computer / Mute. With Computer the bar also has the volume, a recording
  button and a short chip (the kB/s; green while nothing is lost, amber with how many). The bar stays one row down to 900 px: with
  Computer the noise chip gives way under 1600 px, the name "Audio Out" under 1400, the sweep chip under 1280, and at the tightest the
  chip is cut short (the numbers are whole in ⚙). On a phone Audio Out is a row of its own. Measured from 1920 to 340 px with the longest
  texts (a real radio's, lost samples, a recording's time): nothing runs off the side or over another.
- The now card and the Receiver card are as they were in 0.67. The Squelch row is pale while Audio Out is not Radio, and says why (its
  hint and its ?): while the sound plays on the computer the squelch cannot be chosen.
- **USB audio** is a section of the settings (⚙): Path, Rate, Voice filter, and the numbers under short names: Sound, Data, Rate, Lost,
  Radio buffer, PC buffer.
- **Voice filter** (new, on by default): this computer passes 200 - 3400 Hz, which takes the hiss over the speech away. It stands aside
  for the FM radio (music). It is the player's; the radio and a recording are not changed by it.
- **Recording** (new): the button beside the volume records what comes from the radio; again, and a WAV file is saved (16 bits, the
  radio's rate, named by the frequency and the time). As it came: no volume, no voice filter. An hour at most; it ends by itself.
- **The radio away and back** (the cable, Disconnect and Connect): Audio Out stayed on Computer while the radio played on its speaker,
  and the kB/s stood still. In the emulator the page told the radio again and the sound came back, so the cause on the radio is not
  known; a command lost on the way would do it. Now the page looks twice a second whether the radio did as told - the sound should come
  and does not, or comes unasked (the page was loaded again while the radio streamed) - and tells it again, at most every 3 s. A new
  connection starts a new count (what was lost before is not shown), and a pause of 1.5 s in the sound is not counted as lost samples.
- The radio's screen: the owner saw the usual screens and not the USB AUDIO line the emulator shows, and prefers it as it is. The app is
  left alone; why his radio does not show the line is not known. The README no longer says the screen tells it (its picture is gone).
- A phone with no radio: Audio Out is not shown (nothing to hear), so the bar stays one row as before; it comes with the radio.
- Tests: 200 checks for the page. The audio theme has four blocks and 23 checks (Audio Out's place, the settings, the voice filter, a
  recording's WAV, lost frames, Mute and Radio, the radio away and back, a forgotten stream, an unasked one, the FM radio, what is kept,
  the top bar at five widths, a phone with no radio). `e2e_radio.py` reads the new places. The first full run found what the new bar
  broke on a phone (two rows with no radio); that is the line above.

## Page 0.68 and app 0.19: the radio's sound on the computer (USB audio)

Page 0.67 with app 0.18 stays the last version tried on the radio. **0.68 and 0.19 passed in the emulator and the browser only: the sound
itself, the real ADC and the radio's USB were not heard or measured here.**

- **Sound: Radio / Computer / Mute** in the now card. Computer: what the radio hears is sent over the USB cable and played here, while it
  listens (a stop, a click, Frequency) and while its FM receiver plays (also beside a sweep). Mute: the radio's speaker closed, no stream.
- **USB audio** in the Receiver card, live only with Computer: Path (STD: as the speaker gets it; RAW: no audio filter, the main receiver in
  FM), Rate (9.6k, 19.2k, 38.4k; 19.2k by default), Volume. Under them: kB/s, the rate measured, what was lost of how many, the radio's
  buffer, this computer's. The line in the now card: the rate, the path, kB/s and "nothing lost" or how many.
- Where the sound goes is not kept over a reload (a page may not play before a click); the path, the rate and the volume are.
- With app 0.18 the page works as before; Computer cannot be chosen and says it needs Radio App 0.19.
- The demo radio has a sound: two tones on a station, noise elsewhere, a chord for the FM receiver.
- The page's script has an eleventh part, `audio.js`; `usbaudio.js` has the sample clock and the player (an audio worklet).

**Radio app 0.19** (3776 of 4096 bytes, 320 free; assets 3786 of 3840):

- The sampling: TIM3 starts each ADC conversion, DMA stores it in a ring; the app empties the ring into audio frames
  between its own. Command AUDIO (23). Every wait of the app (a point's dwell, the 20 ms of listening) sends frames while the stream runs.
- It is a code blob in the assets (`audio_blob.c`), copied into the arena and left there while it streams. The arena is the memory the
  screens' blobs run in (now part of the state, 1070 bytes), so while the sound streams no screen is drawn: the screen stands and says
  USB AUDIO with the rate. The ring is the display's frame buffer (446 samples): if the firmware writes there, the worst is noise.
- The commands that come seldom are a second blob (`cmd_blob.c`): the channels' list, the receiver's filter and gain, the FM stations, a
  skip taken back, AUDIO. That freed 300 bytes of the 4 KiB.
- The waiting and the connected screens are drawn by code; they were two pictures of 896 bytes each, and the assets' 3840 bytes had no room
  for them and the audio. The same pixels (compared in the test).
- Least stack left 332 bytes (0.18: 372; the firmware's reserve is 240).
- In the emulator, with a model of TIM3, the ADC and DMA (from the same project): frames at the three rates with nothing lost, also for the FM receiver
  beside a sweep at Fast, Normal and Precise; the ring up to 72 of 446. At 38.4 kHz a Fast sweep is slower while the sound streams (the
  cable carries 66 kB/s): a third of its points a second in the emulator.
- Tests: `tests/test_audio.js` (25 checks, the real app in the emulator), `tests/page/test_audio.py` (the page with the demo: 13 checks),
  `e2e_radio.py` (the page and the real app with the sampler's model: 51 checks, three runs). The page's 177 other checks pass unchanged.
- `e2e_radio.py`'s unsteady check ("skipped ones the radio forgot"): one cause found and fixed in the test - the rule arrives in the middle
  of a sweep, so the first stop is not always the station's lower edge, and the test skipped only upwards from it.

## Page 0.67: the browser tests rewritten; the page and the app are unchanged

The page's scripts differ from 0.66 in the version number only. What changed is how it is tested.

- **A file a theme.** `tests/e2e_page.py` was one file of 853 lines, 405 of them longer than 160 characters
  (the longest 572), its checks in the order they were written. It is a runner of 53 lines now; the checks
  are in `tests/page/test_<theme>.py`, 12 themes, 30 blocks, each block a function that opens its own page.
  `--only theme,theme`, `--block name`, `--list`, `--web folder`. A block may have several themes: the four
  blocks that mixed topics have the themes of what they check (there is no theme "ui" any more).
- **Lines to 160**, one statement a line (Black). The JavaScript the tests run in the page (about 40 scripts) is
  formatted with Prettier. `e2e_radio.py` the same: 60 long lines before, none now.
- **Waiting for the page, not for the clock.** The two files had 307 fixed waits, five minutes of waiting
  in all. 265 of them wait for the page now: until what the action set going is done (`settled`), until
  the radio's channels have come (`linked`), until the warm-up is over (`warmed`). The page is not changed
  for it: the tests count the page's short timers from outside. 42 fixed waits stay, where the test is
  about time itself or where waiting for the page was not enough.
  `e2e_page.py`: about 9 minutes before, 4.5 now. `e2e_radio.py`: 1.7 minutes now.
- **The names without versions.** The 177 + 48 checks are the same ones; their names no longer begin with
  the version they were written in (12 were reworded where the history was inside the name).
- **A block that cannot go on** is one failed check and the others still run (before, the run ended there).
- `tools/dev/faults.py`: a fault put into a copy of the page for each theme; the theme's tests must fail.
- Two checks no longer depend on the version beginning with "0.6" (they would have failed at 1.0).
- How it was checked:
  - the split: each of the 30 blocks has the same statements as before (the syntax trees compared);
    Black's formatting: the same program; the scripts in the page: the same syntax tree each;
  - the 177 checks of the page are the same by name as in 0.66, and all pass, three runs in a row;
  - each fixed wait was replaced only if its block still passed with the replacement, twice or more;
  - a deliberate fault for each of the 12 themes was caught by that theme's tests. The first fault tried
    for "basics" (a frequency written with one decimal less) was not caught by that theme; two checks of
    other themes catch it.
- One check of `e2e_radio.py` is not steady ("skipped ones the radio forgot": once in about thirty runs the
  radio does not stop in a range typed while it was listening, until Continue). It was so at 0.63 too. The
  cause is not found; the check now says what the page was at when it fails (`docs/handoff/05-TESTS.md`).
- Something found on the way: in a script glued together from two strings (a function, then its argument)
  the formatter took the function's brackets off, and the test read a number where it wanted a list. The
  run showed it at once; the brackets are back, with a comment.

## Page 0.66: ready to be public; nothing the user sees changes (app 0.18 unchanged)

- **The state in one place.** `web/core.js` lists every field of the page's state (107) with a line of what it
  holds. A field that has no value yet is written `undefined`; it gets its first value where the code gave it
  before. Four fields nothing read are gone (`step`, `speed`, `readOnce`, `hover`).
- **The history out of the comments.** About 80 comments in the scripts and the stylesheet said in which version
  something changed and what it was before; they say what the code does and why now. The history is here.
  Three comments that the formatting had left one statement away from their code are back at it (`store.js`).
- **No name declared twice.** `tools/dev/names.js` reads the scripts the page loads and fails if two of them
  declare one top-level name (201 names now). `tools/dev/package.json` pins acorn and Prettier.
- **The tests by theme.** `tests/e2e_page.py` has its 30 blocks under 13 themes (`--list`); `--only waterfall,trace`
  runs the themes named. The checks are the same 177, in the same order. Its two README pictures go to the
  system's temporary folder unless `--shots` says where.
- **The workflow** also runs the names check, the formatting check and the two browser tests (written here;
  it has not run on GitHub yet).
- **Documents:** one release checklist of 18 steps on a radio on top of `docs/TESTING.md`; `docs/RELEASE.md`:
  the repository, the page on GitHub Pages, the release.
- How it was checked that nothing changed:
  - the history's comments: every script has the same syntax tree as in 0.65; the stylesheet without its
    comments is the same text;
  - the state: the tree differs from 0.65 in the state object and the version number only; nothing in the
    page asks which fields exist (`in`, `Object.keys`, a spread); the page starts in the same state with the
    same markup and the same stored settings as 0.65 in 8 cases (empty, full and broken settings; a computer
    and a phone);
  - the tests of 0.65 unchanged pass on the new code (177); the tests by theme pass theme by theme and whole;
    the 48 with the app in the emulator; the 340 px check.

## Page 0.65: the code tidied; nothing the user sees changes (app 0.18 unchanged)

Version 2 is page 0.64 with app 0.18, kept whole before this (`KScope_v2_page-0.64.zip`).

- `kscope.js` (one closure, 1179 very long lines) is ten plain scripts by its sections: `core`, `link`,
  `frames`, `scan`, `draw`, `mouse`, `controls`, `panes`, `store`, `start`. No build step: `index.html` loads
  them in that order and they share the page's top-level names. `tools/bundle.py` inlines whatever scripts the
  page loads.
- The scripts and the stylesheet are formatted (Prettier 3, 160 columns, `.prettierrc.json`). Comments that
  made a line too long, or stood before code on its line, are on lines of their own above it.
  Scripts: 339 lines over 160 characters before, 10 now (each one HTML string, which cannot be broken without
  changing the code). Stylesheet: 105 before, none now.
- How it was checked that nothing changed:
  - the ten parts joined are the text of version 2's closure, character for character (before formatting);
  - after formatting each script has the same syntax tree as before and the same comment words; the one
    difference from version 2 is the version number;
  - no part runs, while it loads, a function declared in a later part; none of the 201 top-level names is
    one of the browser's own;
  - the page starts in the same state, with the same markup and the same stored settings as version 2
    (empty, full and broken settings; a computer and a phone);
  - the stylesheet has the same 443 rules in the same order, and every element has the same computed style
    in 8 states at 5 widths;
  - the tests are version 2's, unchanged: 177 of the page (run three times), 48 with the app in the emulator
    (twice), the 340 px check.
- `tools/dev/`: the three small tools used for this (`astcmp.js`, `tidycomments.js`, `tidycss.py`).

## Page 0.64: the picture's card without a radio (app 0.18 unchanged)

- No radio and nothing swept: the picture's card is pale as the others. Its title row (the buttons too) and the
  Contrast line take no click or key; the field is lighter and even (no waterfall, the dBm scale faint). The
  panel "Connect your radio" and its two buttons stay clear over it.
- With a radio or the demo, and for a picture left on the screen after a radio went, nothing changes.

## Page 0.63: the line at rest, no radio, and a look for differences (app 0.18 unchanged)

Asked by the owner:
- The now card's line at rest says why: no radio (or its app not started) - the whole line pale coral; ready -
  pale green; paused - the mark standing still, pale. It was an empty dark line in all three.
- No radio: Scan, Receiver, Threshold, Activity and the now card's Squelch are pale and take no click or key.
  The now card's words, the panel "Connect your radio" and the menu stay as they are. With the demo all is
  active.
- The warm-up's words are top right in a range and in Frequency too, on a dark back (0.57 moved them for
  channels only; in a range they stood low, over the waterfall).

Found by looking for differences:
- README said `*` skips on the radio. It is `F` (the app, and the page's help).
- Paused: one click on the spectrum or a bar listens. It took a double click there and one click on the
  waterfall.
- A frequency is written with the decimals it needs: 446.00625 was "446.006" in the list, under the pointer,
  in the now card, Activity and the CSV (the entry field and Recent had it right).
- The FM stations' ▶ and × are drawn icons as everywhere else (a font's signs looked different on each
  computer).
- The words "threshold N dBm" have their dark back in a range too.
- The demo's chip says "demo radio · connected" as a radio's does (it showed a VFO the radio's app never sends).
- The help (? over the picture) has the star, the list's ▶, the double click on Contrast and the saved
  set-ups; the Trace hint says that F4HWN draws channels as Live.

## Page 0.62: three things of the owner's after 0.61 (app 0.18 unchanged)

- A range with rows of bands at the top (LPD under 70 cm): the channels' names start 9 px lower, clear of the
  lower row.
- The dBm scale is kept apart for the spectrum (Range, Frequency) and for the channels. A scale dragged in one
  stayed for the other, so the bars or the line stood far up or down. Each keeps its own; a double click on the
  scale makes it automatic again, as before.
- The top bar says "Radio App 0.18" for the app on the radio: "KScope 0.18" beside the page's name read as the
  page's version. The menu's foot has both: "KScope Page 0.62 · Radio App 0.18".

## Page 0.61: four things of the owner's after 0.60 (app 0.18 unchanged)

- The now card with no scale (idle, sweeping, the warm-up): its words stand on the middle between the bar and
  the line; they sat low under the scale's empty row. While it listens the line with the dBm is 2 px lower
  under the scale. The card is 93 px as before.
- Under the waterfall the word "Waterfall" is gone; Contrast stands at the left in its place (its word shows
  on a phone too).
- The Marked group's star is on its word's middle. Every group's word is put on its button's middle the same
  way (they sat up to a pixel off on a sharp screen).
- "Saved" is at the end of the Scan card: under Sweep in Range, under Speed and the note in Channels, under
  Recent and the note in Frequency. The top of the card is what is used all the time.

## Page 0.60: Marked, contrast, set-ups, the settings file; two faults (app 0.18 unchanged)

- Channels: a group "Marked" after UHF once a channel has a star: only the marked ones. "Only these" is there
  in every group now (it was only with a search), so the marked ones are selected in one click. With the last
  star gone the group goes.
- Waterfall: "Contrast" beside its name: how many dB the colours cover (80 at the left, 50 in the middle as it
  was, 20 at the right). To the right weak signals stand out. The picture is made again from the readings
  kept; a double click puts it back. Only the picture: the stops do not change. Kept in the browser.
- Scan: "Saved" - set-ups with a name (up to 12): the kind of scan, the range or the channels chosen and their
  group, Points, Step, Speed, Receiver, Threshold (Auto and Margin, or Manual and its value, the channels'
  options, Warm-up), On a signal and Carry on. A click brings one back and, while scanning, starts it at once;
  x takes it out; the same name takes the old one's place.
- ⚙ Export the settings (a file) and Import settings: the choices, the marked channels, the skipped
  frequencies and the set-ups (not Activity: that is the CSV). Import asks first, then the page loads again.
  Only what the page knows is taken from a file, in the shapes it expects.
- Fault: the step was set again from Points at every load, so a step chosen by hand was lost and FM bc came
  back at 250k. The step is kept now. (Likely the "with 512 points the step goes back to 50k" seen once.)
  An FM bc kept at 250k from before goes to 100k once.
- Fault: the ? in the menu sat half a pixel low (an 11 px mark in a 16 px ring): it is 12 px.
- Settings that cannot be read no longer stop the page from starting.

## Page 0.59: channels by number, the icon, the mark's colour, F4HWN's trace (app 0.18 unchanged)

- ⚙ Channels by: Frequency (as before) or Number. By Number the bars, the waterfall's columns and the list
  stand by the radio's memory number (the list without its VHF / UHF captions). Only where they stand changes:
  the radio still sweeps by frequency (small jumps, the levels more exact, one VHF / UHF change a sweep), the
  sweep is not started again, nothing is sent to the radio. Kept in the browser.
- The page icon's line stands before "KScope" in the top bar (not on a phone under 480 px: the room is the
  connection's).
- A marked channel is coral (it was pink).
- Trace F4HWN in a range: a light line in the bars' tone, the inside the top bar's dark green and see-through
  (the grid shows); over the threshold the line and the inside are orange, as the channels' bars. It was a
  white line over a light fill.
- A channel scan: the words "threshold N dBm" have a dark back (orange words were lost on an orange bar, which
  can now stand at the right edge).

## Page 0.58: the level over the noise, and the owner's third list (app 0.18 unchanged)

- The now card, while it listens (and with the FM receiver): a mark on the level bar where the noise is, the
  bar under it dimmed; a scale under the bar in dB over the noise ("noise, +10, +20 ..."); the text says
  "-79 dBm · +18 dB". The noise is the sweep's noise plus what listening reads more (measured at each Start,
  or the usual number for the Speed); the FM receiver's level is the sweep's, over the sweep's noise.
  The card is 19 px taller, in every state (the buttons do not move). An S-meter was looked at and dropped:
  the radio reads about -97 dBm on an empty channel while listening, which is S8.
- Channels: the count says "6 of 6 here · 12 selected in all" again.
- The outline under the pointer is orange; white on an orange bar.
- The card under the pointer: the frequency, the channel's name in bold, then the level.
- Two channels on one frequency: a click listens to the one clicked (the picture, the now card and Activity
  have its name). It was always the first of them. The page keeps the place of the channel chosen; a stop of
  the radio's own on that frequency is still the first one.
- The bar of the channel listened to moves with the listening level, which is higher than a sweep's. When the
  listening went to another channel that bar stayed up and orange. It goes back to the sweep's reading.
- A marked channel: a new colour (pink, not in the waterfall's colours), its bar lightly in that colour with
  a cap, the pointer lower (under the picture's top line of words). The button is a star: outlined, filled
  and pale in the mark's colour when on.
- A channel's play button, when the channel is in the scan shown: as a click on its bar - the picture stays
  the channels'. (It made a spectrum around the channel; it still does for a channel that is not in the scan.)
- The FM bc band sets the step to 100 kHz (Points gave 250k at 128 points).
- Trace F4HWN in a channel scan draws as Live: the radio has no such picture of channels, and its scale of
  every sweep made the bars breathe.
- The demo radio takes more channels for the tests (`KScopeDemo.extra`).

## Page 0.57: the owner's second UI list and P1 - P9 of the audit (app 0.18 unchanged; the page now needs it)

The owner's list:
- Broadcast FM: "Listen on" is the first row and Squelch comes under it, so nothing moves when Squelch appears.
- Channels: the buttons say Select / Unselect ("Select 3", "Unselect 3"; README too). The count is never cut
  and the buttons stay together: all beside the count, or all on the next row (None went alone to a new row).
- Threshold: the two channel options under a small caption "Channels"; "A threshold per channel" (shorter);
  the note about Start and Manual is in the card's ?.
- Receiver: the line under Filter is gone; what Auto chose now is in the Filter row's hint.
- Channels, the pointer on the waterfall: the channel's own column is outlined (the line was a range's and did
  not sit on a channel's middle). A range keeps its line, on the point's column.
- Under the pointer: the bar and its strip are outlined (a small ring on a range's point), and the card's
  numbers follow each sweep while the pointer rests.
- Many channels in the window: a name every few channels, so they do not lie on each other; the channel under
  the pointer, the one listened to and the marked ones always have theirs.
- A flag before each channel's play button marks it: a blue pointer over its bar, its name blue, a blue cap on
  its waterfall column. Kept in the browser.
- The warm-up's words on a channel scan are top right, where the picture's other words are (they lay on the bars).

From the audit:
- P1: an error in the page's own code while it handles a frame is no longer taken for an unplugged radio.
- P2: an error of the page's own is said ("KScope hit an error ... reload the page") and is in the console.
- P3: the card under the pointer says what the radio would read there while listening ("-118 dBm (about -101
  while listening)") when the sweep reads 3 dB or more lower. The drawn levels are still the sweep's.
- P4: the page needs radio app 0.18. For an older one it says "update it to 0.18" and does not scan; its own
  end-of-stop rules, the old filter path and the old INFO paths are removed.
- P5: versions are compared as numbers (0.9 is older than 0.18).
- P6: the page can be zoomed on a computer; on a touch screen it still cannot (the picture takes the pinch).
- P7: a description, an icon and a theme colour in the page's head.
- P8: the CSV: a cell that begins with = + @ (or a - that is not a number) gets an apostrophe before it.
- P9: README says that KScope never transmits, that the page sends nothing to the internet, and that
  listening is regulated by law.

## Page 0.56: the owner's list after 0.55 (app 0.18 unchanged, to the byte)

- Broadcast FM with "Listen on: Main": Squelch is shown too. It was hidden there, so with Squelch Off nothing
  was heard and nothing said why.
- Trace: a dBm scale dragged in F4HWN stayed when Live or Average was chosen - the picture too tall, the channel
  bars off the scale. Into or out of F4HWN the scale is set again; between Live and Average a dragged scale stays.
- Every button's words sit on the button's middle in any font. Only the "On a signal" buttons had their words
  trimmed to the capitals; in Segoe UI (Windows) the others sat about a pixel low. The same for the row labels.
  Words the script writes later are wrapped too (a small observer). ⚙ Trace has its ? at the row's end.
  A number in an entry field cannot be trimmed this way: it stays as the browser places it.
- Channels: a group or a search shows its own count first: "6 of 6 here · 12 ticked in all". Select all and None
  already acted on the group shown (checked again in the demo); the one count for all hid that.
- Threshold: the line "While listening the radio reads N dB more than this sweep" is gone from the card; the
  number is in the hint of "noise" in the card's title.
- The dBm margin of the spectrum has a faint hatch: it can be dragged (not on a touch screen, where it cannot).
- Small: a scan list's name from the radio is written as text (it went in as markup); the message for a browser
  without Web Serial names Chrome on Android (148 and newer); three unused commands left protocol.js; an unused
  constant left the app's header (the built app is the same, byte for byte).

## App 0.18 and page 0.55: the end of a stop is the radio's again

- Measured by the owner (the page's own line in Threshold): listening reads 25 dB more than a Fast sweep, 17 dB
  more than a Normal one, 5 - 6 dB more than a Precise one - the same on VHF and UHF.
- App 0.18: RULE has a 4th byte, that difference in dB. While it listens the radio judges the level against the
  stop's threshold + the difference: a stop ends after Carry on when the station ends, and the Auto squelch of a
  listen you asked for no longer opens on noise. 28 bytes: 4064 of 4096 used, 32 free. The radio reports 18. Without
  the byte (an older page) it behaves as 0.17.
- Page 0.55 sends the difference with the rule: as measured at this Start, or until then (and beside the FM
  receiver, in Frequency) the usual one for the speed (25 / 17 / 6). With app 0.18 the page no longer sends
  Continue itself; its two rules of 0.50 - 0.52 stay only for an older app.
- Found by the new test: the threshold is a signed byte in RULE, so one under -128 dBm wrapped to +126 and nothing
  stopped (possible with a Fast sweep on a quiet band). The page holds it at -128.
- The demo radio is app 0.18 and can read low in a sweep as a real one (`kscope.demo.low = true`, for the tests):
  a test now fails if the offset is lost on the way to the radio.

## Page 0.54: the audit's first step (app 0.17 unchanged)

- A fault the audit found: the silent measuring at the warm-up's end sent LISTEN while the FM receiver played;
  the radio turned the FM receiver off and the page turned it on again - a second of silence at every Start or
  change of speed, filter or gain in the FM band. No measuring beside the FM receiver now (nothing stops there).
- The now card counts the warm-up down: "no stops yet: learning the noise · 3 s left", then "measuring the
  level · 1 s left".
- Threshold shows what the measuring found: "While listening the radio reads N dB more than this sweep".
- Warm-up (1 / 2 / 3 / 5 sweeps) is hidden in Channels: their warm-up is by time.
- Removed, unused: the old squelch-mode and amplifier commands and the HIT frame's reader in protocol.js, four
  ids, one icon, one CSS class, the hidden status span. (The pause icon looked unused and is not: icons are
  named in the script. A test now checks that every icon on the page exists.)
- The owner's answers recorded: the listening level is the same with Gain Max and Gain Auto, so the sweep reads
  low because the level is still rising when it reads, not because of the gain. The two channel options stay
  two ticks, the common line the default.

## Documents, 2 December 2026: the audit and the handoff in parts (page 0.53 and app 0.17 unchanged)

- `docs/AUDIT.md`: what is solid, the findings (behaviour, what to simplify, code, tests, documents), the
  questions only the radio can answer, and the plan to 1.0.
- The handoff in parts, each readable alone: `docs/handoff/00` - `06`; the old single file kept as
  `90-HISTORY.md`; `docs/HANDOFF.md` is the index.
- `tools/bundle.py` (the one-file page) and `tools/narrow.py` (the 340 px check) are in the repository now.
- Corrected: PROTOCOL.md lists RX filter 5; README.md lists Filter Auto.

## Page 0.53: the warm-up in the now card; a station heard in the warm-up does not stay "noise" (app 0.17 unchanged)

- The owner: after a new speed, talking on a channel raised its bar but did not stop the scan; a channel not used
  before did. A new speed starts the scan again: a warm-up (up to 5 s) and the silent measuring, in which it does
  not stop - and the picture's small line saying so was easily missed. Talking in that time, with Ignore channels
  noisy from the start on, the channel learned the station as its noise: its threshold went over it (-27 dBm)
  and came down 0.05 dB a sweep - some 20 minutes.
- The now card says it: WARM-UP, "learning each channel's noise - no stop yet", then "measuring the level
  (silent) - no stop yet"; then RUNNING.
- A channel's loudest noise is kept at most 25 dB over its noise, so it comes down with the noise once the station
  ends: the test above back to about -81 dBm in 30 sweeps.

## Page 0.52: a stop ends at its noise, not at threshold + difference (app 0.17 unchanged)

- The owner: after changing the speed, a signal rose but the scan did not stay on it, also after going back.
  0.51 ended a stop when the level was under the threshold + the measured difference. With Fast that difference
  is big (the sweep reads ~25 dB low) and with Margin +15 the line came out over real stations: the radio stopped,
  and after Carry on the page sent Continue. In the demo it could not be seen (there the difference is 0).
- 0.52 ends a stop when the level is back at that channel's own noise as the radio hears it while listening: its
  sweep noise + the measured difference + 4 dB (a range: the noise floor), whatever the threshold or the Margin.
  A station at -80 while listening, Fast, Margin +15: 0.51 cut it, 0.52 keeps it.
- The measuring is taken from the channel's learned noise (a range: the floor), as the end compares with it.
- The picture says what it waits for: learning each channel's noise, then "measuring how loud the radio hears
  while listening (silent)" - it does not stop yet.
- No other firmware is named any more in the page, its code or these notes.

## Page 0.51: the sweep reads low - measured once, used to end a stop; channels Precise (app 0.17 unchanged)

- The owner's three tries on a quiet channel: listening (the speaker on or off) -90 .. -94 dBm; the sweep read
  -115 on Normal, -98 on Precise. Not the speaker: the sweep reads soon after tuning and the chip's level is still
  rising. So a stop's channel stays "over its threshold" (learned from the sweep) when only noise is left - 0.50
  ended that for strong stations (12 dB under the peak), not for weak ones.
- At the warm-up's end the page listens for a second on the quietest channel or point with the squelch off
  (nothing is heard, no row in Activity) and keeps the difference: listening level - its sweep level. A stop then
  ends (Continue after Carry on) also when the level is under its threshold + that difference. Not when a listen
  was asked for (Frequency, a click); a pause in between ends the measuring. The rule that lets the radio stop goes
  after the thresholds and the measuring.
- Channels: Speed Precise by default (Normal read about 15 dB low there); a Normal saved before opens as Precise.
  The channel warm-up: 2 s and 10 sweeps, or 5 s for a long list (123 channels on Precise: about a second a sweep).
- The ? of Ignore channels noisy from the start no longer names another firmware.

## Page 0.50: a stop that never ended; Live by default (app 0.17 unchanged)

- The owner's pictures: a station on PMR12 at -31 dBm stopped the scan; after it ended the radio read -93 dBm
  there and stayed (19 s, once 54 s), though the sweep had read that channel at about -105. While listening the
  radio reads a few dB more than the sweep did (the speaker and the AGC are on), so the noise stayed over the
  channel's threshold and the radio took it for the station.
- The page ends such a stop: while the radio listens after a stop of its own (not a listen you asked for, not
  Stay), once the level is 12 dB or more under that station's peak for the Carry on time, it sends Continue.
  A weak station fading a few dB is left to the radio's own rule. Carry on "never" turns it off.
- ⚙ Trace is Live by default: the numbers are what the radio reads (Average showed a new station lower, then
  "jumped" when listening, and fell slowly after). An Average saved by an older page opens as Live once.

## Page 0.49: channels with Filter Auto, the first pass, a bar over the scale (app 0.17 unchanged)

- Filter Auto for channels is the VFO's again (0.48: 25k, as F4HWN's channel scanner). On the owner's radio 25k
  raised every channel's level: noisy channels stopped the scan; a station on PMR stopped it on the channels
  beside it first (12.5 kHz apart, all inside a 25k filter), one after another; and the channel's noise stayed
  over its threshold (learned on the other filter), so it never left. F4HWN can use 25k because its squelch also
  looks at the noise; KScope decides on the level alone. A range with a step of 15 kHz or more keeps the wide one.
- A new filter, gain or mode while scanning starts the scan again: the levels change, so the noise and each
  channel's threshold are learned anew (they stayed from the other setting).
- The first pass: a channel scan's warm-up was 2 sweeps - a tenth of a second for a few dozen channels - so a
  noisy channel learned its noise from two readings and still stopped now and then until it had seen more
  (simulated: noise ±7 dB, threshold over its loudest + 4 dB: 7 % of later sweeps over it after 2 sweeps, 0.4 %
  after 10). Now at least 10 sweeps and 2 s. Every channel's threshold reaches the radio before the rule that
  lets it stop (sent together, in that order).
- A bar is orange over its own threshold (with Each channel its own threshold), not the common one.
- A very strong reading: its bar, and the spectrum line, stop at the scale's top, as the ring; while listening a
  strong station grows the scale at once (it grew only after a sweep).

## Page 0.48 and app 0.17: Filter Auto, Ignore channels noisy from the start

- App 0.16 (a stop waited up to 40 ms for the chip's squelch, REG_0C bit 1) is taken back: on the owner's radio
  nothing stopped at all, even with Squelch 0 - the bit is not set during KScope's sweep (the emulator sets it
  for any station, so its test passed). 0.17 is built on 0.15.
- The filter checked: KScope's 25k / 12.5k / 6.25k / AM (0x3028, 0x4048, 0x2058, 0x345C) are exactly F4HWN's
  for the UV-K1 (its BK4829 driver) - nothing wrong there. F4HWN's spectrum writes its own for steps of 15 kHz
  and more: 0x3628. App 0.17 has it as filter 5 (RX); 60 bytes still free. The radio reports 17.
- Filter Auto (the default; a filter chosen before is kept): as F4HWN - a range with a step of 15 kHz or more
  the spectrum's wide filter, a channel scan 25k (its channel scanner), otherwise the VFO's. Sent at every start;
  under the row the page says what Auto chose. With app 0.15 a big step gets 25k.
- Threshold card, channels: Ignore channels noisy from the start (with Auto; it ticks Each channel its own
  threshold). As some firmwares' scanners do (their first sweep's strongest + 4 dB): no 12 dB cap on a
  channel's noise; its threshold goes over the loudest of its noise + 4 dB - anything in the warm-up, later only
  what stays under its threshold (a station over it is not noise), falling 0.05 dB a sweep. A channel noisy at
  -92 .. -86 dBm: threshold about -81 (before: -98, it stopped). A station on air all through the warm-up is
  learned as noise too.

## Page 0.47: Trace F4HWN, closer to the radio; no 0.41 (app 0.15 unchanged)

- 0.46's Trace 0.41 is gone (Live does the same, better; version 1 is kept). Trace is Live, Average (the
  default) and F4HWN.
- Radio is now called F4HWN and follows armel's spectrum.c step by step:
  - over 128 points, 128 slots, each point read into its own: up at once, down by a quarter (SetRssiHistory);
  - 128 columns, linear between the points (BuildSpectrumTopY), each with its two neighbours (SmoothTopY), then
    read back at the points;
  - the scale only from the readings: the weakest to 5 dB over the strongest, at least 10 dB, at most +10 dBm;
    what is outside (the threshold too) is drawn on the edge (Rssi2PX clamps);
  - the dotted peak line a column at a time on the screen's height: held 15 frames (about 1.5 s), then down 2 of
    32 pixels a frame (about 0.1 s) - by time, as the radio redraws, not by sweeps.
- A saved Hold (0.44) or Radio (0.45) opens as F4HWN, a saved 0.41 as Live.

## Page 0.46: Trace 0.41 - the picture of version 1 as an option (app 0.15 unchanged)

- ⚙ Trace has a fourth choice, 0.41: drawn exactly as page 0.41 drew - each sweep as it is, the glide slow both
  up and down, the waterfall a column per point stretched from the left edge (with few points its columns stand
  a little beside the spectrum's points, as then) and its colours and the dBm scale from each sweep's own noise.
  Compared with version 1 on the same readings: the same pixels (390 px, 1024 points: none differ; 1300 px,
  16 points: only the demo's own random rows). The threshold, the stops and clicking stay as in 0.46.

## Page 0.45: Trace Radio - the radio's own spectrum, drawn as F4HWN does (app 0.15 unchanged)

- Read through armel's F4HWN spectrum (spectrum.c, the BK4819 driver): the measuring is the same as ours (the
  glitch wait, the first RSSI read thrown away; with AGC off the chip's gain is fixed on its table's index 3,
  the gain the AGC keeps on noise). What makes the radio's picture "alive" is how it is drawn:
  - each point up at once and down by half a sweep, then smoothed with its two neighbours;
  - the scale every sweep from the weakest reading to 5 dB over the strongest (at least 10 dB), so the noise
    fills the lower part, not 60 dB of room;
  - half linear, half square root: the bottom stretched, the top kept;
  - the line filled (its checkerboard), a dotted peak line held 15 sweeps then falling;
  - it sweeps fast: no wait on a point (our Fast), 128 points.
- ⚙ Trace Radio does all of these in the page (it replaces 0.44's Hold). The threshold stays on the scale and
  dragging it is exact on the stretched scale; a narrow scale has a mark every 5 dB. The waterfall, the threshold
  and the stops keep the real readings.

## Page 0.44: ⚙ Trace - Live, Average, Hold (app 0.15 unchanged)

- The owner's radio showed three humps on 435 - 448 MHz that the page drew as flat noise: the signals were there
  (Activity stopped on 445.450, the peak line had them) but each sweep was drawn as it came, its noise ±7 dB.
- ⚙ Trace, how the spectrum line and the channel bars are drawn: Live (each sweep), Average (3/10 of each new
  reading: the noise of the line about half as unsteady, so weak lasting signals stand out; the default) and Hold
  (as F4HWN's spectrum: up at once, down by half a sweep, each point with its two neighbours). The waterfall,
  the threshold, the stops and the peak line keep the real readings; the numbers over the bars are the drawn values.

## Page 0.43: the waterfall under the spectrum (app 0.15 unchanged)

- A range: each point's column on the waterfall is centred where the spectrum draws that point, so a station's
  line is right under its peak. It was the width split in equal columns from the left edge: with few points the
  columns stood up to half a column off - 40 px at the edges with 16 points, 12 px with 32 on a phone - and a
  click on the column could listen to the next point. The half columns at the two ends are cut, as the spectrum
  starts and ends on a point.

## Page 0.42: the waterfall from armel's ideas (app 0.15 unchanged; 0.41 kept as version 1)

- More points than pixels (512 / 1024 points on a phone or in a narrow window): the waterfall has a column a
  pixel, each the strongest of its points (as other firmwares' spectrums do). It was stretched point by point and a
  pixel showed one of its points: a one-point signal reached the screen 15 times in 40, now 40 in 40. The
  readings of the last 180 rows are kept, so a new width redraws the picture from them.
- The noise floor (the waterfall's colours, "noise …", the automatic threshold): the warm-up takes each sweep's,
  then it follows slowly (3/4 old + 1/4 new) and moves in whole dB only past 1.5 dB (armel's floor), so the
  colours do not change from row to row.
- Smooth animation: a rise is drawn at once, a fall glides (armel's attack / decay); it glided both ways.

## Page 0.41: Activity's arrow (app 0.15 unchanged)

- A phone: Activity closed had its arrow by the title (0.40 hid the tools that pushed it right); now on the right.
- ⚙ Smooth animation on by default, saved under a new name: on again for everyone after 0.40, then as chosen.

## Page 0.40: a phone again, whole numbers (app 0.15 unchanged)

- The waterfall has nothing green on it any more (0.39's line where it listens is gone; the spectrum keeps its
  green line and ring).
- Smooth animation: the numbers over the bars and in the green bubbles were drawn from the gliding value
  (-122.50999999999999), so the bubble grew sideways. Now they show the reading, whole dBm; only the drawing glides.
- Channels: no space under the last channel before the bottom line - the same as the first channel under the top line.
- A phone: Activity closed is its title only (the hidden filter row kept it as tall as open); open, its table
  is up to 62 % of the screen (at most 520 px) - many more rows.
- Under 380 px: a range's numbers a little smaller (with the screen), so RUNNING stays beside them, not over them.

## Page 0.39: smooth, one green line (app 0.15 unchanged)

- A phone: the page no longer zooms with two fingers (the viewport says no user scaling; touch-action pan only).
- Channels: the list has the same space above its top line as below its bottom line (10 px each).
- The waterfall while it listens: the station's column was drawn live and the two columns either side of it
  painted green as "edges" - in a range two thin green lines, in a channel scan the two neighbouring channels
  green. Now one green line on the listened column, from top to bottom, as on the spectrum; nothing else green.
- The listened channel's bar (and a range's trace at that point) moves with the level the radio reports while
  it listens, with the green ring; it stood at the last sweep's value.
- ⚙ Smooth animation (on; saved): the trace, the bars, the ring and the FM bubble glide to each new reading
  (about a quarter of a second, one frame at a time until they meet) and a new waterfall row slides in. Off:
  each reading drawn as it comes.

## Page 0.38: a phone, looked at again (app 0.15 unchanged)

- Touch (a phone or tablet: no hover, a coarse pointer): a tap on the spectrum or the waterfall listens there,
  nothing else - no zoom (wheel, drag across; undo / redo hidden), no dragging the dBm scale or the threshold
  line (the Threshold card has its slider), no long-press centring, no double-tap scale reset, no ▲ ▼ by the
  scale, no hover cards. No blue tap flash or selection on the picture, the cards' titles and the now card.
- A phone's top bar: "noise …" always whole; the sweep chip gives way (…).
- Activity under 520 px: its filter (All / Listened / FM / Noted) on a row of its own, whole.
- Channels: the list ends with a little space and a line before Speed (its last row was cut).

## Page 0.37: a small screen starts with the spectrum (app 0.15 unchanged)

- Under 900 px (one column) the spectrum and waterfall come first, then the now card, then Scan, Receiver,
  Threshold, Activity (the now card was first).

## Page 0.36: Activity in a narrow window (app 0.15 unchanged)

- The owner's picture: in a small window Activity's tags broke over two lines ("Listening now / · FM receiver",
  "Listened on Main / receiver") and the red light was squeezed. Now a tag never breaks (nowrap, the light
  fixed), every cell keeps to one line, and when Activity is narrower than 680 px (a container query) the tags
  say it short - Main, FM, Now · FM - and the cells sit closer; under 540 px a little smaller still. Narrower
  than a phone's table the table scrolls sideways; a row never breaks. Wide: the words as before; the CSV keeps
  the long words.

## Page 0.35: the ? on its words' capitals, the stations' scrollbar off them (app 0.15 unchanged)

- Every ?: the words by it are trimmed to their capitals (`.qt`, `text-box: trim-both cap alphabetic`, and the
  count "(22)" too), so the ? sits on their middle in any font; the 0.31 one-pixel lift (right in Inter only, high
  in Segoe UI - the owner's FM STATIONS) is gone. Measured within 0.12 px in Inter, an Open Sans (Segoe-like)
  and DejaVu Sans.
- FM STATIONS' two rows (and Skipped's three) keep 6 px between the chips and their scrollbar.
- Noted, not changed (the owner's question, left for later): with the range out to 1300 MHz the FM receiver
  drops for about a second each sweep, not up to 717 MHz - most likely the main receiver in its 840 - 1300 MHz
  band (a test: 18 - 850 MHz; a fix: skip 840 - 1300 while the FM receiver plays).

## Page 0.34: the compact now card for good, a channel's ▶ like Frequency, FM STATIONS in the now card (app 0.15 unchanged)

- The now card is always the compact one: the 0.33 setting, its class, its toggling and the old layout's rules
  are gone (one grid in the stylesheet; the tone sits in the text line in the HTML itself).
- A channel's ▶ is always there, outlined (it was only on hover).
- A channel's ▶ and Frequency's Listen work the same way: the spectrum around it (Range's ± Width), then the
  warm-up's whole sweeps (Warm-up: 1 / 2 / 3 / 5) with the green line where it will listen (no dot, no bubble;
  the card: "listens on … after the warm-up"), then the radio listens there and stays. Before, Frequency
  listened after 0.7 s, often before one sweep was whole. − / + while it waits move where it will listen;
  Pause cancels it; another Start cancels it.
- FM STATIONS (the radio's saved stations, + Add playing, Save to radio) is in the now card under Prev / Stop /
  Next, two rows then it scrolls, whenever the FM receiver is the one for broadcast FM; not with Main, not
  elsewhere (it was in the Receiver card).

## Page 0.33: ⚙ Compact now card (app 0.15 unchanged)

- ⚙ "Compact now card" (off by default, remembered): the status on the right of the frequency, both centred on
  one line (the station's name on the MHz baseline, a range or "12 channels" a size smaller), short words
  (Stopped, FM, Listening; Running, Paused and Not running as they are), the tone at the end of the text line;
  the card 74 px high instead of 98 - 24 px more for the cards under it. Off: the card as before.
- ⚙ order: Start on connect, Pin the now card, Compact now card, Auto waterfall colours.

## Page 0.32: the ? drawn, a phone's top bar, the now card proposal (app 0.15 unchanged)

- The ? is drawn (an icon), not a font's "?": the glyph sat up to a pixel off in some circles (Range, Bands,
  Receiver, FM stations) and not in others. FM STATIONS (n) then its ?.
- A phone's top bar keeps one row: logo, the status pill (shrinks; hidden while not connected - the buttons say
  it), Connect / Disconnect / Demo ("Try without a radio" is "Demo" under 520 px) and ⚙ always on the right;
  the sweep chips on a row under it (none while empty). The settings hang from the bar's bottom edge, flush
  right, inside the screen.
- The now card with the status right of the frequency: pictures of three ways in six states (waiting for the
  owner); nothing changed yet.

## Page 0.31: the settings really hang from the bar, the ? audit (app 0.15 unchanged)

- ⚙ Settings: 0.30's square, bar-coloured panel did not show - `.card` (later in the stylesheet) won over
  `.menu`; now `.card.menu`. Checked by a test: no top radius, the bar's colour, right under the bar, flush right.
- The ? by a card's title sits on the middle of the word (Threshold's was low); by CAPITALS a pixel higher.
- ? audit, added: Receiver (in place of "how the radio receives": the descriptions go into ?, live values like
  "noise -123 dBm" stay as the subtitle), Activity, RANGE, BANDS, FM STATIONS, "Each channel its own threshold".
  Not added where the word says it or the block's ? does: Points / Step / Speed (SWEEP), Mode / Filter / Gain
  (Receiver), Recent, the Frequency tab's Step, the Scan tabs (each has its tooltip).

## Page 0.30: type C, ? tips, Frequency without the Signal view (app 0.15 unchanged)

- Type (proposal C): one caption style over a block - 11 px, CAPITALS, 1 - 2 words: RANGE, BANDS, a new SWEEP
  (Points, Step, Speed), ON A SIGNAL (was "When a signal is over it"), RECENT, FM STATIONS, Activity's column
  heads; row labels 13 px, one line ("Over noise" → Margin, the now card's "Receiver" → Listen on); From / To
  in Sentence case; bands, Points and Step 13 px; chips 12 px.
- A ? where a name needs saying: Threshold, Margin, Sweep, On a signal, Carry on, Warm-up, Squelch, Listen on,
  Skipped (and the settings): one tip that floats over everything (a scrolling card would clip its own). The
  notes under the controls stay.
- Activity: the history says "Listened on Main receiver" / "Listened on FM receiver" / "Noted"; the CSV's how
  column the same words.
- Skipped: "N in all" and Clear centred under the word.
- ⚙ Settings hang from the top bar: square at the top, flush right, the bar's colour; the gear lit while open.
- Frequency: no Signal view. Listen (or Enter) shows the spectrum around the frequency - as Range's Center ±
  width, with its ± Width (From / To filled too, Range's own switch untouched) - and the radio listens there and
  stays (until Pause); − / + inside the picture only move the listening. The Signal view's code is gone (its
  scale, its level line, its level-in-time waterfall). No "warming up" line while it listens.
- Tests: the Frequency checks now expect the spectrum around it; Center ± width after it (446.00625 ± 5 →
  441.00625 - 451.00625; back to From - To the same range).

## Page 0.29: one live tag, no "chip", short settings (app 0.15 unchanged)

- Activity's live row: "Listening now · Main receiver" or "Listening now · FM receiver", both with the red,
  beating light.
- "FM chip" is gone from the page: the Receiver switch says Main | FM; tooltips, the now card, the bubble and
  the band label say "FM receiver"; a finished row's tag is "FM". (The code and the CSV still say chip / fm_chip.)
- ⚙ Settings: short names (Pin the now card, Start on connect, Auto waterfall colours), each with a ? on the
  right: hovering it says what it does (clicking it does not tick).
- The right column's scrollbar sits 5 px off the cards, pinned or not (it takes the shell's right margin, the
  cards keep their width; the page measures the scrollbar once).
- Type: proposal C (pictures) waits for the owner.

## Page 0.28: small fixes from the owner (app 0.15 unchanged)

- The ▲ ▼ by the dBm scale a little in from the canvas edges; the bottom row (frequencies, names, dBm) 4 px
  higher so the ▼ under dBm keeps away from the waterfall's "now" (spectrum margins: top 20, bottom 30 px).
- The green FM chip in the top bar is gone (the now card and Activity show it).
- The range over the spectrum ("88.000 - 108.000 MHz · step 100 kHz") and the mouse hints under the waterfall
  sit in the middle of the card (a three-column grid), not between their neighbours.
- Type: an analysis with two proposals (pictures), waiting for the owner's choice - nothing changed yet.

## Page 0.27: the owner's look-and-feel list (app 0.15 unchanged)

- Skipped: Clear is a chip (as the skipped ones), under "N in all". Hidden as soon as broadcast FM is swept for
  the FM chip (Receiver: FM chip), not only once it plays.
- ⚙ "Keep the now card on top (the rest scrolls)", on by default and remembered: off, the whole right column
  scrolls, the now card too.
- Scan: a line between the tabs and Range; "BANDS" over the band buttons (a line over it, one under);
  Range / Channels / Frequency fill the title from "Scan" to the fold arrow.
- The picture: "dBm" and "now" centred in the left margin; a ▲ over the dBm scale and a ▼ under it, in the
  numbers' colour (the wheel over the scale stretches it, a drag moves it). The spectrum's top margin 10 → 18 px
  for the ▲.
- Activity: "FM chip now" has a red light (beating); "Listening now" keeps its dark dot.

## Page 0.26: the radio switched on later, Skipped beside the FM chip (app 0.15 unchanged)

- The owner's bug: the radio switched off (the page: Connect your radio), on again (the page: Ready, though
  KScope was not running), KScope started: Start channel scan did nothing until a reload; Range worked. The page
  sent HELLO, CHANNELS, the rule, squelch, receiver and FM stations once, at Connect - a radio just switched on
  runs its firmware, which took them. The channel list stayed empty ("Tick the channels to sweep"); a range
  needs no list. Now Connect (and the cable back) sends only HELLO; when KScope answers, the page asks for the
  rest. Until then: "Start KScope on the radio" over the picture, "Waiting" in the now card, Start greyed.
- KScope left on the radio while the cable stays (EXIT, or the radio's own menu): three HELLOs unanswered (6 s)
  and the page says so the same way; when KScope is back, a scan that was running carries on.
- Disconnect closes the port for real: the read loop's reader is cancelled first (Web Serial's close() refuses
  a locked port, and 0.25 let that pass quietly: the port stayed open, Connect again could fail to open it).
- Skipped is hidden while the FM chip plays (Prev / Stop / Next go by its stations); back when it stops.
- Tests: the stand-in Web Serial port gets a new readable at each open and refuses close() while it is locked,
  as Chrome's; the bench radio can be "deaf" (KScope not running: its firmware takes the bytes).

## 0.15 (app) with page 0.25: skipped channels stay skipped

- The owner's bug: in a channel scan a station he skipped stopped the scan again, a second Skip held (it was in
  the list from the first). Found three ways it happened, each reproduced on the real app in the bench:
  - The same frequency in two channels (for example in two scan lists): the radio set 255 only on the channel
    it had stopped on; the next one, the same station, stopped it at once. Now (app 0.15) Skip sets 255 on every
    channel on that frequency; the page also sends 255 for all of them (for an app before 0.15).
  - A listen the page asked for (Listen there, a click on a bar) and then Skip: the radio skipped the channel
    it had stopped on before (its stored index), not this one. Now it goes by the frequency (the index is gone).
  - Manual threshold: Auto / Manual, the arrow keys, the line dragged or a typed value sent every channel's
    threshold again as 0 (common), the skipped ones too, unless the page had learned them since: the radio
    stopped there again. Now every threshold frame sends 255 for every skipped channel, as it is when the frame
    goes (a Skip pressed while frames are on their way is not undone either), and a scan starts with them.
  Warm-up itself does not touch skipping; it changes which sweep the first stop and the first own thresholds
  fall in. 0.24's quick skip of a stop on a skipped one stays as the last safety.
- App 0.15: 4036 of 4096 bytes (60 free: the stored channel index went). The radio reports 15.
- Activity: the live row has its own table body, made again only when what plays changes: its dot beats
  (with Note it the rows under it were made again every sweep, and the dot started over each time - it looked
  still). With the system's "reduce motion" it beats slower instead of not at all.
- Skipped: a line over it, three rows of chips before it scrolls, "N in all" and Clear under the word Skipped.
- Disconnect: the radio's idle after our STOP was taken for a restart of its KScope, and 300 ms later a sweep
  was started again under the "Connect your radio" panel (it went away, the spectrum came back). Not any more.

## Page 0.24: Skipped kept and under the buttons, Activity's live row (app 0.14 unchanged)

- Skipped: kept in this browser (a reload, the next day) until you clear it; right under Continue / Skip or
  Prev / Stop / Next in the now card ("Skipped", how many when more than two rows of chips, Clear after the
  chips). The radio's own list goes when its KScope starts again: the first time it stops on a skipped
  frequency the page skips it at once (one SKIP; the radio keeps it from then; nothing in Activity), and a
  "Noted" one there is not listed. A channel scan sends them as before (threshold 255). A command to give the
  radio the list at connect would take the app's last 32 bytes (tried: 4096 of 4096): not done.
- Chips (Skipped, Recent) and icon buttons: the words trimmed to their capitals (`text-box: trim-both cap
  alphabetic`) and the chip's × drawn, so icon and words sit on one line in any font (the frequency was 1.75 px
  over the × in a chip).
- Kept in this browser as well now: the Threshold's Auto / Manual and a Manual value (however set: typed, the
  line dragged, the arrow keys), and Activity's filter. After a reload the first Start keeps a Manual threshold
  (the same scan going on); a later Start goes back to Auto as before. Everything else was kept already.
- Activity: what plays now is its top row - "Listening now" (or "FM chip now") in a full green tag with a
  beating dot, a green tint, its length counting each second, its peak growing; another station: a new live
  row on top, the one before a row under it. Lengths as people say them: 4.2 s, 42 s, 3 min 5 s, 1 h 12 min,
  2 d 3 h. A listening's time is when it began (as its live row showed). The CSV: length_s as before, how
  "fm_chip" for the FM chip.

## Page 0.23: one height for the controls (app 0.14 unchanged)

- One height for the controls (from the owner's picture: the Receiver switch, From - To | Center ± width and
  Speed were three heights): every segment, field, Step button row, band button and the channel groups bar
  is 32 px (a button inside one 26); small and icon buttons in a title 28; the now card's Continue / Skip /
  Prev / Stop / Next 36; Start / Pause, − / + and the frequency box 46. One `--ctl` in the stylesheet sets it.
- ± Width: a plain box like Center (the arrow of its pick list hid the last digit of 10.000; the bands give
  the quick ranges). A comma works as the decimal point there too.
- The FM chip's bubble on the spectrum: "100.1 MHz · FM chip" over "-62 dBm", as the main receiver's bubble
  (frequency over level). It said "-62 dBm (main receiver)": right (the FM chip gives no level, so the level is
  the sweep's at that point) but it read as if the main receiver were playing.

## 0.14 (app) with page 0.22

- A channel scan (LIST_START) turns the FM chip off on the radio itself: beside the FM chip the sweep stops on
  nothing, so a channel scan started with it playing ran on without ever stopping (the page turns it off too,
  since 0.22; now the radio does whatever page sends it). The radio reports 14.
- STOP lets fm_play(0) end a listening and the FM chip (the same, one state report more): 4064 of 4096 bytes,
  32 free (0.12: 20).
- 0.13 was an experiment, not kept: PAUSE with a byte turned the main receiver (BK4819) off while the FM chip
  played (⚙ → Experimental on the page). On the radio it made no difference to the FM chip's reception;
  the byte and the page's option are gone.
- Tests: test_kscope.js starts the radio with REG_30 as the firmware has it while receiving (the emulator
  starts at 0), checks that PAUSE leaves the main receiver on, and that LIST_START with the FM chip playing
  turns it off and sweeps the channels (it fails with 0.12).

## Page 0.22: a new layout, the FM chip's loose ends

- The page fills the window on a computer: no page scroll. Left: the picture (spectrum over waterfall) taking
  the height left, Activity under it. Right, scrolling on its own: the now card (pinned on top), Scan,
  Receiver, Threshold, Skipped (only when something is). Splitters, all remembered (double click: back): the
  controls' width, spectrum / waterfall (new), the picture / Activity. "Reset the pane sizes" in the menu.
- The now card (it was the Scanning card), one height in every state (nothing under it jumps): the state as a
  badge (the tone on its right), the frequency large with the channel's name, a level bar, one line of text
  ("-78 dBm · stays until you press Continue", "back to the sweep when it ends", "until you press Stop");
  the FM chip shown the same way ("FM receiver", 105.4 MHz, its level from the sweep, "using the radio's FM
  chip"); while it sweeps the range or the channels; then Squelch, Continue / Skip (greyed when it is not
  stopped on a signal; green, amber is Start / Pause's) or, for the FM chip, Prev / Stop / Next; under a line
  Start / Pause / Resume (or Listen / Pause / Resume in Frequency), wide, at the bottom. When the Scan tab shows
  another kind than the one running, it says what it starts ("Start range scan", "Start channel scan").
  It stays where it is; only the cards under it scroll, in their own area with a round top edge (the cards
  go under it there, with a shadow) and its own scrollbar beside them.
- Broadcast FM: a "Receiver: Main | FM chip" switch in Squelch's place (it was "Use main / FM receiver",
  a button that ran out of the card when narrow), only where broadcast FM is: the range in 64 - 108 MHz, a
  broadcast station listened to, or the FM chip playing; never in a channel scan. Main: the station on the
  main receiver (it stops there); FM chip: on the chip beside the sweep; Stop: the chip off, the sweep goes on.
- The Threshold card reorganised (under Receiver): Auto | Manual and the value large; the scale under the
  slider; "Over noise +6 / +10 / +15 / +20 dB" in sight (it was under Advanced; in Manual a click goes back to
  Auto); "Each channel its own threshold" here, for Channels (it was in the menu); then "When a signal is over
  it": Listen / Note it / Ignore, Carry on (dimmed when not Listen), Warm-up. Advanced is gone.
- The controls at their narrowest (340 px) with a wide font: every segment fills its row and shrinks with it,
  nothing runs out of a card (Gain, Points and the FM button did).
- A Manual threshold stays when the view zooms or moves (drag, wheel, right click, ← →, undo / redo); Start
  goes back to Auto.
- Scan: a line before and after the band buttons.
- Scan, Range: the range first, in two tall boxes as Frequency's entry (a small caption inside: From / To, or
  Center / ± Width, the value large, MHz in the box), "From - To | Center ± width" as a small switch beside
  RANGE (the "Set by" row is gone), the bands under the boxes. What is typed is tidied on leaving the box
  (430 -> 430.000, the width 5 -> 5.000; 446.00625 stays).
- Scan, Range: Step as buttons (2.5k - 1M) instead of the drop-down, the ones that would need more than 9000
  points greyed, "401 points across 10 MHz" under them; Points as wide as the card.
- Scan, Channels: a search box with a clear ✕; "12 of 12 ticked" then Select all / None (searching: Tick N /
  Untick N / Only these on one line); Speed last, as for a range; the note shortened (the rest on hover).
- Skipped: right under the now card (under Skip; on a phone too), chips as Frequency's Recent: the frequency and
  the channel's name listen there, × stops skipping it, Clear all.
- Scan, Frequency: a large entry with − and + (a step down / up, at once while it listens there; ← → too),
  the tuning step (6.25k - 1M), and the last 6 frequencies used (with the channel's name; × or Clear takes
  them out; a typed broadcast station too), remembered. Listen goes to a newly typed frequency at once while
  it listens on another (it was Stop: two clicks were needed). Pause / Resume as in the other modes (it was
  Stop): Pause stops the listening, the card shows "Paused" and the frequency, Resume listens there again.
  With the FM chip playing, a frequency of yours goes to the Signal view at the first press (it took two: the
  app reports the FM chip off before the listening, and that report ended "your frequency").
- Time marks on the waterfall's margin (-30s, -1m ...).
- The picture: the dBm numbers only, "dBm" once; the channel names over the spectrum light (amber is the
  threshold's); the card under the pointer turns to the left / upwards at the edges (it was squeezed to one
  word a line); the mouse hints in one line under it; the Signal view (Frequency) takes the whole picture
  (the waterfall was one column stretched across).
- Before a scan: "Connect your radio" / "Ready" on a dark panel over the whole picture, with Connect radio
  and Try without a radio (nothing under it can be grabbed).
- The top bar: "Try without a radio" / "Stop demo" as a button (Connect radio is hidden during the demo); the
  logo, boxes and buttons one height with the text in their middle (on a phone too); the FM station in green
  first among the chips; a gear for the menu.
- "?" over the picture opens a window with the mouse, the keys, the radio's keys (MENU, F, EXIT) and the
  panes; Esc closes it. Space: Start / Pause / Resume.
- The menu: two settings, Export the activity (CSV), Reset the pane sizes.
- Messages at the bottom of the page instead of the browser's alert boxes.
- Drawn icons in the buttons (Start, Pause, Stop, Prev, Next, Listen, Note it, Ignore, the channels' ▶).
- Under 900 px one column (it was broken: the controls squeezed to 30 px): the now card, the picture, the
  Threshold, Scan, Receiver, Skipped, Activity.
- One new stylesheet, by area, instead of 17 layers of per-version changes; hover and keyboard focus on every
  button.
- Fixed, the FM chip: with the FM chip playing, Start on Channels left it playing, and beside it the radio
  stops on nothing - the channel scan ran on without ever stopping. Now the page turns the FM chip off first.
  Also: in a channel scan a stop of the radio's own on a broadcast channel, or a click on one, no longer hands
  it to the FM chip (the main receiver listens); a restart (KScope on the radio again, the cable back, start
  when connected) brings the FM station back only into a range that holds it (it came back into channel scans,
  and after the chip had been stopped); FM chip (the switch) while listening on your frequency sweeps the FM
  band and plays it there. The demo radio turns the FM chip off on LISTEN and reports it first, as the app does.
- Fixed: the picture's title said "Channels" over a range when another tab was open (it follows what is swept);
  Auto (the button) set the threshold 10 dB over the noise whatever the margin; a range change
  restarted the sweep over a frequency typed meanwhile; "FM stations in the radio" showed with no radio.
- Tests: e2e_page.py checks the layout (no page scroll, ? and Esc, Space, the splitters kept after a reload,
  the pointer card at the edge, Step, − / + and Recent, the FM chip off for a channel scan, 390 / 800 / 1024 px
  wide, the panel before a radio, the top bar's heights, Listen on another frequency, Recent ×, the controls
  at 340 px with a wide font);
  e2e_radio.py checks a Manual threshold after a zoom, no Receiver switch outside the FM band, and with the
  real app: the FM chip off for a channel scan, which then stops on a channel again.

## Page 0.21 (the app stays 0.12)

- Titles in three parts: the spectrum's range on the left, "Spectrum" in the middle, its buttons on the
  right; Activity's filter on the left, "Activity" in the middle, clear then download on the right.
- Drawn icons for undo, redo, freeze, clear, help and download.
- The first card is "Scanning": the scan's state on top (Running / Paused / Not running / Stopped on a
  signal); "Listening" and "FM receiver" under a line; Prev / Stop / Next for the FM chip with
  "Use main receiver" / "Use FM receiver" under them.
- Activity's frequencies as small buttons.
- From / To laid out on a grid (the To box ran off to the right); no marker before "Advanced".
- The random-command test is in the repository (tests/fuzz_kscope.js, all command types) and in the CI;
  docs/HANDOFF.md for the next session.

## Page 0.20 (the app stays 0.12): an audit of the page

- The waterfall: a line under the pointer with the same card as the spectrum; a click there listens.
  Spectrum and waterfall are one picture (no line between); "Waterfall" and its note in one small line.
- Broadcast FM: one button in the listening card, "Use FM receiver" / "Use main receiver" (the choice in
  the Receiver card and the hint over the picture are gone).
- All twelve bands as buttons again, in frequency order.
- The keyboard: ← → move the view a quarter, ↑ ↓ the threshold by 1 dB (Shift: 5 dB).
- Activity: a click on a frequency goes there and listens (in the range shown, or a range around it);
  the filter on the left (All, Listened, FM, Noted), clear and CSV on the right; "Listened" / "Noted"
  with capitals.
- The FM stations as a tidy grid of rows (▶, the frequency, ×).
- "Advanced" (warm-up, Auto margin) as a proper sub-section with the fold mark on the right.
- One label width for every row; the controls 370 px by default and never under 340 px, so no segment
  is cut.

## Page 0.19 (the app stays 0.12): the page tidied, connection that comes back

- Zooming in or out keeps the FM chip playing while its station is still in the range.
- Every common band in view is drawn like the FM band (dashed edges, a bracket with its name); the channel
  names sit under the brackets.
- The connection comes back by itself: the page asks the radio for its state every 2 s, and when the radio's
  KScope comes back idle (restarted) the scan and the FM station start again; a radio plugged back in (a
  port the page was allowed before) is opened again without Connect.
- "Start the latest scan when connected" also brings back the FM station that was playing.
- Tidier: status chips in the top bar (points and sweeps/s, noise, the FM station); the mouse actions in a
  "?" button over the picture; an "▶ FM chip" hint in the FM band when the FM chip is off; six band buttons
  and "More bands"; the Receiver's FM part only in the FM band; Warm-up and the Auto margin under "More";
  Activity with a filter (All / Listened / Noted / FM), clear and CSV; the line between spectrum and
  waterfall inside the rounded corners.

## Page 0.18 (the app stays 0.12)

- "Start the latest scan when connected" in the menu: once the radio is connected the last kind of scan
  starts again (range, channels or frequency, as left).
- The waterfall right under the spectrum; the two end labels the same colour as the others.
- The controls never narrower than 320 px, and buttons do not wrap (the station buttons broke into two
  lines when narrow).
- The FM band from 64 MHz (the FM chip plays there on the radio) and drawn paler.
- ■ Stop on the FM chip shows "Main receiver" in the Receiver card; "FM chip" there brings it back.
- Center ± width takes any width (in MHz either side), so zooming in Center mode works (the wheel took the
  From / To fields and the width snapped to a few presets).
- The FM chip's listening is written in Activity ("FM chip", how long, its level from the sweep).

## 0.12 (app) and page 0.17

- The radio's range screen: the FM station on the TO line between the two frequencies (it was written over
  the second one).
- The FM chip turns off when the computer goes away (cable pulled, page closed) and at Disconnect (the page
  stops the radio first).
- Another FM station is tuned with the FM chip muted for a moment (no click).
- In the FM band with "FM chip" the radio does not stop on stations (they are on all the time); the page
  gives the strongest one over the threshold to the FM chip. After ■ Stop the sweep simply goes on (before,
  the main receiver stopped on station after station: Continue / Skip flickered).
- The FM band drawn as the firmware sets the chip: 65 - 108 MHz (the chip itself goes to 64, the firmware's
  lowest band is 65 - 76); in orange, the dashed edges from the bracket down.

## Page 0.16 (the app stays 0.11)

- Three panes on a computer: the picture (spectrum and waterfall) and Activity on the left, the controls
  on the right; drag the splitters (the picture taller or shorter, the controls wider or narrower);
  remembered, a double click resets.
- The FM band on the spectrum: dashed lines at 64 and 108 MHz and a bracket on top, "FM broadcast · the FM
  chip plays here".
- The first and the last frequency are written at the ends of the axis, inside.
- ◀ Station / Station ▶ only when another station is over the threshold.
- One set of corner radii: boxes 10 px, the buttons inside them 7 px, standalone buttons 10 px (8 px small).
- The demo radio answers asynchronously, as a real radio does.

## 0.11 (app) and page 0.15

- The FM chip is a player beside the sweep (it was a mode that stopped the sweep): in the FM band the main
  receiver keeps sweeping - the spectrum, the waterfall and the levels move - while the FM chip plays the
  station. A green line and a bubble mark it, with its level from the main receiver.
- The listening card: "FM chip plays 100.1 MHz" with ◀ Station / ■ Stop / Station ▶ (the next or the one
  before among the peaks over the threshold on the live spectrum). While it plays the sweep does not stop.
- A click on a broadcast station, a stop of the radio's own on one, or a typed one (Frequency) all go to the
  player; a typed one sweeps the FM band first. A range outside 64 - 108 MHz turns the FM chip off; Stop by
  hand keeps it off until the next Start. "Main receiver" in the Receiver card listens with the main receiver
  instead.
- The radio's saved FM stations (48) in the Receiver card: play one, take one out, add the one playing,
  Save to radio.
- The radio's range screen shows the FM station when the chip plays.

## Page 0.14 (the app stays 0.10)

- A stop of the radio's own on a broadcast station (87.5 - 108 MHz) goes to the FM chip when "FM chip" is
  chosen (before, only a click did; the scan's own stops stayed on the main receiver).
- A band or a range chosen while the FM chip plays starts the new sweep (it did nothing).
- Skip also for a broadcast station the sweep stopped on: it is left out from then on.

## 0.10 (app) and page 0.13

- Broadcast FM on the radio's FM chip (BK1080): the main receiver finds the stations on the spectrum, a
  click on one in 87.5 - 108 MHz plays it on the FM chip with proper wide-FM sound; Continue goes back to
  the sweep. The Receiver card chooses "FM chip" or "Main receiver" for those clicks. The radio shows
  "FM RADIO" and the station.
- The Receiver card: Mode (Auto / FM / AM / USB), Filter (the VFO's / 25 / 12.5 / 6.25 kHz) and Gain (Auto /
  Max / High / Mid / Low, fixed steps for strong signals near by), with the firmware's register values; put
  back when KScope ends. Remembered in the browser.
- The sub-tone of the station listened to: the chip's CTCSS / DCS detector is read while listening and
  the page shows "Tone: CTCSS 79.7 Hz" or "Tone: DCS D023N" (decoded as the firmware does).
- Protocol: RX (0x14), FM (0x15); STATE has mode 4 (broadcast FM) and the tone detector's registers.

## Page 0.12 (the app stays 0.9)

- The warm-up is a choice: 1, 2 (default), 3 or 5 whole sweeps before the radio may stop. A whole sweep is
  every pass of an interlaced one (4 passes past 128 points), so the picture is full everywhere first.
- Channels: one threshold line for all of them by default - the one you move (Auto sets it from the
  noise). "Channels: each its own threshold (Auto)" in the menu brings back the channels' own thresholds
  (thin marks, the values on hover); off, the radio gets the common threshold for every channel.
- The clear button (⌫) after the pause button; the channel selection controls are small buttons.

## Page 0.11 (the app stays 0.9)

- A warm-up: the first 3 sweeps (2 s at least) only measure, range and channels alike - the picture
  fills and the noise settles before the radio may stop; then it stops on what is over the threshold.
- The threshold's slider thumb stays above the noise bar (it hid under it below the noise).
- A clear button (⌫) over the picture: the peaks, the waterfall and the scale start again, the sweep goes on.
- In the Signal view the threshold line follows the mouse (the view's own scale is used for the mouse too).
- The channel search: "Tick / Untick the N found", and "Only these" (only the found channels stay ticked).
- Channels on Auto: each channel's threshold is a thin mark on its bar at all times; the menu option makes
  the marks bold with their values ("Channels: values on the threshold marks").
- "Center" (American spelling) in this app: "Center ± width".

## Page 0.10 (the app stays 0.9)

- "Listen on" moved: "Scan" now has three kinds - Range, Channels, Frequency; in Frequency the button below
  is Listen / Stop.
- Every card folds (click its title) and the page remembers which.
- The settings menu in sections (Try, Picture, Activity), a proper download icon for the CSV, the link at
  the bottom.
- The skipped list: a small section with a count, chips that wrap neatly, a Clear button.
- The picture no longer grows under the waterfall when the right column is tall (stopped on a station).
- The Signal view: the squelch told beside the level (the trace no longer hides it), the time labels kept
  inside.
- The group box: no stray space under the buttons; the arrows the same height as the buttons.
- Typing a threshold switches to Manual at the first key, and Auto no longer writes over the field while
  you type; on channels Manual means the common threshold on the radio too (the channels' own are cleared).
- The Activity table in a tidy scrolled box with a sticky header; the card titles laid out (title left,
  note right, the fold mark); no number spinners.

## 0.9 (app and page)

- The radio opens and closes the audio by the amplifier only (it was the click-free way on the radio); the
  other two ways and "Keep the speaker's amplifier on" are gone.
- The waterfall goes on while the radio listens after a stop of its own (0.7 - 0.8 restarted its timer at
  every state, so it never ran): the station's column live with green edges, the rest dimmed.
- "Listen on": straight to the frequency, no sweep; the picture becomes "Signal" - its level over the last
  minute with the squelch line and an S-meter, and below its level in time; Stop in the listening card,
  "Start scan" below. The squelch (Auto / Open / Off) shows only while listening.
- "Stay here" removed: "Carry on" ends with "never" (the radio waits for Continue).
- Auto: the margin over the noise can be set (+6 / +10 / +15 / +20 dB). Channels stop only once each has
  its own threshold (after 3 sweeps), so the first sweeps no longer stop on a channel just over a line.
- The dBm scale keeps room above the strongest signal, shrinks only after 15 s (channels jumped), and can
  be dragged up or down on the axis (double click: automatic).
- Spectrum and waterfall in one card with a line between; the waterfall's note at its bottom right.
- On pause a click only shows the frequency; a double click listens.
- A search box for the channels (name or frequency); what you choose (ticks, group, mode, range, points,
  step, speed, margin, carry on, menu) is kept in the browser after a reload.
- The group arrows inside the box, drawn in the text's colour and centred (measured in the test).
- The channels' thresholds explained on hover: "usual level -94 dBm · it stops above -84 dBm".

## 0.8 (app and page)

- Removing a skipped frequency (× or clear) no longer restarts the scan: the radio takes it back (UNSKIP)
  and the picture, the waterfall and the history stay.
- Pause while the radio listens stops listening too, and Resume clears the pause (0.7 paused again after
  Resume when it had stopped on a station).
- "Listen on" a typed frequency: the range around it is swept once (its line in the middle), then the
  radio listens there; the listening card then has Stop (STOP: the radio waits).
- The squelch is a choice in the listening card at all times: Auto / Open / Off.
- The threshold is also a slider (on the noise bar).
- Clicks: one place in the radio opens and closes the audio, by a method chosen in ⚙ "Audio on / off":
  muting the AF (as 0.7), switching the amplifier, or the volume to nothing - to find the click-free way on
  the radio. The squelch no longer switched the AF to FM on an AM station.
- Channels: with each channel's own threshold the common dashed line is not drawn (it was misleading);
  "Show each channel's threshold" draws a dashed mark with its value on every bar.
- The group arrows show (they were drawn 0 pixels wide) and the groups stay in one row.

## 0.7 (app and page)

- The radio's screens are drawn by code blobs in the assets (a helper library and four screens, copied
  into the stack and run there, as KChat's): the code has 964 bytes free again (it was full). Every screen
  checked byte for byte against 0.6; "TO" is back between the range's two ends.
- No click when the radio moves while it listens (the amplifier is no longer switched then; a longer
  settle before the audio opens). The page's option "Keep the speaker's amplifier on" removes the click
  when it stops and carries on too (a little more battery).
- F on the radio tells the page what it skipped (SKIPPED), so the "Skipped" list has every skip.
- The page: "Skip" (with the right hint: channels without limit, range frequencies up to 32, F); the
  skipped list and "Listen on [ ] MHz" in the listening card; "Stay here" only when the radio stopped by
  itself; the band lights up again after undo / redo or typing; "From - To"; the stop card ordered:
  threshold, the three choices, carry on (greyed unless Listen); Speed first for channels; the channels'
  thresholds hidden unless ticked in the menu (the hover tells them); the drag labels with the width
  above; a small drag widens to 40 kHz around its middle; while it listens the spectrum fades and the
  waterfall goes on, the station's column live and edged green; a freeze button; drawn group arrows;
  "read once / read each time" removed from the menu.

## 0.6 (app and page)

- Channels: each its own threshold (Auto: 10 dB over that channel's noise, learned as it sweeps and capped
  12 dB over the common noise), so a noisy UHF channel or a weak one no longer stops the sweep at once.
  Swept sorted by frequency (small jumps, one VHF/UHF change a sweep). "Read each time" removed (read once
  was as fast or faster).
- Skip: a channel without limit (its threshold 255), a range frequency in a list of 32; the page lists the
  skipped ones (× each, clear). On the radio F skips (centred in the key row), M continues.
- No click from the speaker when the receiver moves (the audio muted first; moving while listening keeps
  the amplifier on).
- A pulled cable shows "waiting" again: the page sends ALIVE every 2 s; no frame for 5 s and the radio
  waits (the USB port's open flag stayed set).
- The page: ↶ ↷ undo / redo; the frequencies shown while dragging to zoom (start, end, width); a ring and a
  bubble on the station listened to (its channel's name, or MHz, and level); a steadier dBm scale (grows
  at once, shrinks slowly) that always holds the threshold; the threshold kept between -140 and -20 dBm;
  "When a signal is over the threshold" with three clear choices, the noise / threshold bar and "Carry on"
  as a slider from 0.2 to 20 s (the radio counts in 0.1 s); "Continue" instead of "Scan on"; ▶ on each
  channel to listen there; 16, 32 and 64 points; Speed for channels too; the empty chart's text centred;
  the CSV menu item and the group arrows fixed.
- Protocol: no INFO (the version is in STATE), ALIVE, THR; RULE's carry-on in 0.1 s.

## 0.5 (app and page)

- The radio's screens: the range as its two ends in big digits (MHZ on both), channels as how many, the
  group's name (from the page) and a progress bar; the status word centred; EXIT at the right, WAITING at
  the left. The little spectrum and the four channel rows are gone (they are on the computer). The two
  screens that never change are images in the assets. The listened channel's name shows again.
- The backlight goes off by itself after the radio's own time; only a key turns it on (a stop stays dark).
- Channels read once into RAM at the start (up to 256), as another firmware's spectrum does; "read each
  time" (all read again at every sweep) stays in the ⚙ menu for a while, to compare the speed.
- A range over 128 points is swept in four interlaced passes (F4HWN's spectrum does the same); the radio
  flags the last frame of a sweep. The scan lists' names are sent with the channels.
- The page: one Start / Pause / Resume button; changes apply by themselves while it runs; drag across the
  spectrum to zoom in, ⟲ back, right click to centre, Centre ± width with a centre line; Points (128 - 1024)
  set the step; the dBm scale fits the noise and the signals (the wheel over it stretches it, double click
  resets); Auto threshold at every Start with an Auto / Manual button; the listening card shows Scanning
  (animated), Paused or the station with its buttons; the groups with the lists' names in one scrolled row
  (◀ ▶, wheel); opaque group headers; Export CSV and the channel-reading choice in the ⚙ menu.

## 0.4 (app and page)

- Channels: any number (up to all 1024 memory channels). The page sends which are ticked as a bitmap
  (128 bytes, once); the radio reads each channel's frequency and name from its memory as the sweep
  reaches it, as the firmware's own scanner does. The radio's screen shows the last four measured.
- A squelch while listening: the speaker opens only on a signal over the threshold, the noise between
  transmissions is muted; "Squelch: open" holds it open. A click on the spectrum listens there and stays.
- The page follows each listening from the state frames (start, level, end) for the activity list; the
  radio no longer sends HIT frames (room for the above in the 4 KiB code).
- The page: frequency labels centred on their lines (a label that does not fit is left out, never moved);
  "measuring the noise" at the bottom right; steps of 2.5 and 5 kHz; up to 9000 points; the mouse wheel
  zooms the range around the pointer.

## Page 0.4 (the app stays 0.3)

- Channels: the list goes to the radio one frame at a time. Sent all at once, ~50 channels (336 bytes)
  overran the radio's 256-byte receive ring and part of the list was lost ("nothing after 47").
  tests/e2e_radio.py models the ring now and checks it never laps.
- The right side: one "What to scan" card with Range / Channels; 12 band buttons (CB, 10 m, 6 m, FM bc,
  Air, 2 m, Marine, WX, 70 cm, LPD, PMR, FRS) and any range typed by hand, a 100 kHz step; channels in
  groups (All, VHF, UHF, the radio's scan lists) with Select all / None and a count of the ticked ones.
- Custom checkboxes and thin scrollbars throughout.
- Auto: the threshold line is shown once the noise is known (after the first sweep), not first low and
  then jumping. The spectrum's trace runs to the right edge again, the last frequency kept readable.
- With many channels the names stand upright inside the bars and the numbers above them are left out.

## 0.3

- Any band, whatever the VFO is on: the app switches the receiver's VHF / UHF input for each frequency
  (REG_33, as the firmware's own scanner does) and puts it back when it ends. A range or a channel list
  can cross bands (18 - 630 MHz, 840 - 1300 MHz).
- Auto threshold works from the first sweep: that sweep only measures, then the threshold is set 10 dB over
  the noise (the lower quarter of the levels: with channels, the median could be a station) and the radio
  stops on what is over it. Before, a threshold below the radio's noise stopped it on the first channel.
- Every channel is ticked and can be swept; room at the right of the spectrum for the last frequency.

## 0.2

- The radio's screens of the agreed mock-up: the range's little spectrum, the channels with their names
  (from the memory channels) and level bars, the channel's name while listening. The texts are in the
  app's assets (room in the 4 KiB code).
- The page: Connect turns into Disconnect (and lets the port go); the demo radio moved into the ⚙ menu;
  every control explains itself on hover; the listening buttons are Scan on / Skip this / Stay here.
- Dragging the threshold no longer tunes the radio to where the mouse was let go.
- Auto threshold: 10 dB over the noise (the median of each sweep). The waterfall's colours follow the noise
  floor too (a noisy radio painted everything yellow).
- Log is done by the page from the levels it already has (the radio no longer sends a HIT per point).
- Protocol: LIST_ADD entries carry the memory channel; CHANNEL is the firmware's record; RANGE / LIST_START
  carry the wait in ms. A clearer message when the system refuses the port (it is in use).
- tests/e2e_radio.py: the page and the real app together in one browser.

## 0.1

- First version: the radio app and the page (range, channels, stop and listen, waterfall, activity, CSV).
