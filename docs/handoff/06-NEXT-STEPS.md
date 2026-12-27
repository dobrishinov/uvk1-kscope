# KScope handoff, part 6: what to do next

The full reasoning is in `../AUDIT.md`. This is the order.

## Waiting for the owner

- **1.0.2: page 1.0.2 / KScope-PC 1.0.2 (23 December 2026), his to publish.** The battery's code ran two hours on his radio as a test
  build; an app of 7802 bytes was on his radio, and Main to the FM receiver has no hiss there; the final one (the per cent sent, too) he has yet to
  put on. It also runs on his UV-K10 Pro with F4HWN v8: UV Studio installed the same file. F4HWN v8 has a new app file format (header 2),
  v7 takes only the old one (header 1): `KScope-PC.app` stays in the old one, which UV Studio puts on both. UV-K1 with v8: not tried.
  When both are tried through, take "experimental" away: `peRadios` in `web/index.html`, the README, the manuals, the guide (EN and BG). Rows A49 - A56 of `../TESTING.md` as
  he goes; the page's larger port buffer is not proven on a radio (he saw 9342 samples lost once). Then the replies on
  #13 (Paolo; he was told STATE, it became a frame of its own, 0x8A), and #5 - #11 closed.
- 1.0.1 (16 December 2026) is published; Erik's airband channels: #2 and #3 are closed.

- **1.0.0: page 1.0.0 / KScope-PC 1.0.0 (made as 0.8.0 / 0.2.1; 12 December 2026): the first public version, his to publish.** `../RELEASE.md` has the steps: the
  repository, the About text, Pages, the tag and the Release with `KScope-PC.app`. Then, on the real address: does the browser offer
  to install it, does the installed KScope open, does the address open with the network off (both were tested here only with a local
  server), and does the workflow run green (it has never run on GitHub).
- **App 0.2.0 on his radio: tried by him on 7 December 2026 with page 0.7.4, and it works** (the name KScope-PC in the list, FM OFF).
  On 10 December he saw a few dots on its screen and reproduced them (Space on the page, the FM radio to the computer at 38.4k).
- **App 1.0.0 (0.2.1's code and the scan of all 1024 channels): tried by the owner on his UV-K1 on 13 December 2026: a channel scan of 123 channels with VHF and UHF mixed in the memory (the false stops of the first build found, the two passes fixed them, 0.5 s a sweep at Fast), broadcast FM on the FM chip beside a sweep of 88 - 108 MHz with its sound on the computer, the Audio view, a range of 18 - 226 MHz, a scan list (PMR).** Still to try, rows A32 - A45 of `../TESTING.md` (A42 the guide, A43 the app from the page): no dots, not PAUSED after Resume, the backlight going
  off with the radio's screen saver set in its menu, a channel scan, Mode on a typed frequency, the squelch and a new threshold, the sound's fades on the computer, a tab in the background, a long recording, M on the radio while the FM receiver plays.
- **Page 1.0.0 with the radio: the channels, FM, the Audio view and a range seen (above).** Also new for him to see: the scan starting by itself on connect (Start on connect is on by default
  now - but his browser keeps his own settings: a new profile or cleared site data shows the new defaults), Fast as the speed, +15 dB,
  the sound at 38.4k RAW, "Radio App 1.0.0" in the top bar, the menu's foot, Download the radio app, the guide.
- **Small things seen while the screens were photographed, not changed:** with the FM chip playing and nothing scanned (idle) the
  radio's screen still says only "CONNECTED: CHOOSE ON THE PAGE" (the FM line is drawn on the range screen only); the page starts the
  FM chip beside a scan, so this is rare. `EXIT STOP` on the scanning screens leaves the app (the manual says so).
- **Ideas from this round, not built:** an "Install" row in ⚙ when the browser offers installing (now only the browser's own button);
  real channels-a-second numbers from his radio for the README (done: 123 channels in 0.5 s at Fast, 13 December 2026; the bench gave about 4700 points a second at Fast, 800 at Normal, 190
  at Precise; the bench does not time the chip, so no number is promised in the documents).

- **Page 0.73 (7 December 2026): not seen on his computer yet.** Icons in the bar, the bubbles' words on their middle, three more ?
  marks: all of it looks. His computer may not have Inter (Segoe UI then): the centring was measured in five fonts here, not in that
  one (row A21 of `../TESTING.md`).
- **Page 0.72 (7 December 2026): not tried on a radio.** His list after 0.71 on the radio: the speaker after the app starts again while
  paused, the noise at Continue from an empty frequency, the sweep paused for the FM radio in the Audio view, the lines in the bar
  (rows A18 - A20 of `../TESTING.md`). 0.71's own points he found working: the scan running while the app is left and started again.
- Page 0.71, as it was written before his try: The owner tried page 0.70 on the radio (with app 0.20 or 0.19: he did not say) and came
  back with a list, not with faults: the bar's order, Audio plainly off, the pinned card's line, the sound's waterfall going on under RF, and the radio's speaker
  for some seconds after the app is left and started again (rows A16 - A17 of `../TESTING.md`). He did not say whether the FM radio's
  burst at its start (app 0.20, row A15) is gone: ask.
- Page 0.70 and app 0.20, as it was written before his try: Rows A12 - A15 of `../TESTING.md`: the squelch of the computer's
  sound (is a word's start whole? is 0.4 s of hang right?), the Audio view on real speech and music, the dBm scale, and with app 0.20
  the FM radio's start with Audio Out on Computer (is the burst from the radio's speaker gone, or only shorter?). `KScope-0.19.app`
  with page 0.69 is the pair to go back to.
- **The USB audio on the radio: tried by the owner with page 0.68 and app 0.19 (6 December 2026), and it works** (clean, nothing lost,
  the radio's buffer up to 184 of 446 at 38.4 kHz, the FM radio beside a sweep, the backlight, the battery). To try with page 0.69: the
  radio away and back with Audio Out on Computer (does the sound come back by itself within a few seconds?), the voice filter, a recording.
  What follows was the list before his try.
- The USB AUDIO line on the radio's screen (0.19 drew it, the owner's radio never showed it, and why was not found): taken out in
  0.20 at his word. 148 bytes of assets came back.
- The USB audio's first list (page 0.68, app 0.19): With `KScope-0.19.app`: Sound: Computer while it listens to a station
  (is it the station? clean?), the three rates, RAW, the FM receiver while a sweep runs, the numbers (lost, the radio's buffer), the
  radio's screen (USB AUDIO, standing still, right again after), the saver coming on while it streams, an hour of it. `KScope-0.18.app`
  with page 0.67 is the version to go back to.

- His try of page 0.67 with app 0.18 on the radio (the stable pair), by the release checklist on top of `../TESTING.md`: the lists of 0.57 - 0.64 (CHANGELOG.md; 0.65 and 0.66 only tidied the code), the level over
  the noise in the now card (is the noise mark where an empty channel reads?), and once more a stop
  and its end at Fast, Normal and Precise (the page's own end rules are gone: only the radio ends a stop).

Answered on 2 December 2026: 0.53 stops after a change of speed; the listening level is the same with Gain
Max and Gain Auto; the two channel options stay two ticks with the common line the default.

## Before the public version

AUDIT.md, "Second pass": P1 - P9 are done in page 0.57, with the Threshold card's tidy-up (the note in the ?,
the caption "Channels", "A threshold per channel"). P3 was done as words in the card under the pointer
("about N while listening"); drawing every level corrected: not wanted now (the owner, at 0.58).

## Steps

| Step | What | Where |
|---|---|---|
| 1 | Done: the owner's measurements | the radio |
| 2 | Done, page 0.54: no silent measuring beside the FM receiver; the countdown; the measured difference shown; Warm-up hidden in Channels; the dead pieces removed | `web/` |
| 3 | Done, app 0.18 and page 0.55: the listening threshold in the radio (the stop's threshold + an offset from the page); the page's two end rules were removed in 0.57 (the page needs app 0.18) | `app/`, `web/` |
| 4 | Dropped by the owner: the Threshold card's two ticks stay as they are | - |
| 5 | Done in 0.65 and 0.66: `kscope.js` split into ten scripts, lines to 160 characters, the state listed with a comment a field, the history out of the comments. Left out: a new settings key (no gain now, a risk to saved settings) | `web/` |
| 6 | Done in 0.66 and 0.67: the page's tests a file a theme, waiting for the page and not for the clock, a fault for each theme caught; the browser tests and the names check in the workflow (to be seen green on GitHub). The demo reads low in a sweep since 0.55. Open: the same in the emulator | `tests/`, the emulator |
| 7 | The release. Done in 0.66: the checklist (`../TESTING.md`), README and its pictures, the steps (`../RELEASE.md`). The owner's: the checklist on the radio, the push to GitHub, Pages, the Release | docs, the owner |

Each step is a version of its own, tried on the radio before the next.

## Parked

- **TODO: ask F4HWN for each channel's modulation in the app API** (issue #2). `A->mr(APP_MR_READ, i, &c)` gives a channel's
  `rx_frequency` and `name` only; `app_mr_channel_t` is 16 bytes with one spare byte, where the modulation (FM / AM / USB) could go.
  With it, a channel scan could listen in each channel's own mode (an AM channel outside 108 - 137 MHz plays as FM now, with Mode
  Auto). Until then: Mode AM by hand, or Mode Auto in the airband (1.0.1). A per-channel mode set on the page was not chosen.
  **Asked of F4HWN's author** (December 2026, tracked in issue #12): the modulation through the API (the spare byte of
  `app_mr_channel_t` is padding, so an ABI change, or a new `APP_MR_*` operation), or whether `sys_storage_read` may read the channel
  records: their layout is not part of the app API, so KScope does not rely on it without his word.

- The FM receiver drops at each sweep when a range goes past 840 MHz.
- "With 512 points the step goes back to 50k": likely the fault fixed in 0.60 (the step was set again from Points at every load). To confirm with the owner.
- The dBm correction by the VFO's band.

## Ideas after 1.0

A view "dB over each point's noise"; waterfall contrast; Average with a thin Live line behind; a tone filter
per channel; a priority channel; centring on a station when a range stops; a second reading near the
threshold; a fading trail on the spectrum.

## An idea kept for later: noise reduction for the sound

The owner hears a light hiss behind the FM radio on the computer and asked whether the page can clean it. Measured on his two
recordings (FM radio, 38.4 kHz, 7 December 2026):

- The music averages -32 dB under full scale and peaks at -18: it uses 267 of the converter's 2048 steps (13 %).
- Under it lies a steady hiss of about -61 dB (some -104 dB per Hz over 15 kHz, where FM has no programme; the same in both
  recordings, so it is the radio's path, not the station). About 30 dB under the music. No hum, no whistle, no 19 kHz pilot.
- A filter cannot take it out (it is everywhere the music is). A spectral gate was tried on the recordings (frames of 1024, the
  noise measured in the band over 15.5 kHz, a decision-directed gain with a floor of -8 dB "light" or -15 dB "strong"): the hiss band
  fell 2 - 7 dB in the quiet moments, the loud music changed 0.1 - 0.35 dB. **He listened and did not like either**, so it is not
  in the page. It may still be a good idea done better: a gentler gain, longer frames, or only for speech (the main receiver), where a
  gate between words is the squelch's job now. For rates under 38.4 kHz there is no empty band to measure the noise in; the noise
  would have to be followed another way (minimum statistics), and recordings at those rates are needed first.
- **A part of that hiss is the main receiver's sweep** (found on 7 December 2026 from a third recording, pausing and resuming): -104 dB
  per Hz while it sweeps, -108 paused, and the part it adds pulses about every 43 ms. Page 0.72 pauses the sweep for the FM radio in
  the Audio view (⚙ Pause sweep for FM in Audio). What is left, about -108, is the radio's path.
- The better cure is at the source: a higher level into the converter. The app cannot do it - the firmware gives it no call for the
  FM chip's volume. A firmware change (or a call added to the app API) would.
