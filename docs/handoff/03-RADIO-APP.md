# KScope handoff, part 3: the radio app

The app is **KScope-PC** since 0.2.0 (the file `KScope-PC.app`, the name in the radio's Apps list; `APP_NAME` in `build.sh`). On its own
screen the corner still says `KSCOPE`: the owner's choice, and the text is in the assets. The sources keep their names (`kscope_app.c` ...).

`app/`: `kscope_app.c` (the 4 KiB), `kscope.h` (the state and the enums), the code blobs in the assets - `scr_idle.c`,
`scr_range.c`, `scr_list.c`, `scr_listen.c` (the screens, behind the helpers of `blob_lib.*`), `cmd_blob.c` (the rare
commands) and `audio_blob.c` (the USB audio) - `gen_assets.py`, `build.sh`, `sdk/` (the firmware's app API).

## Building

`bash app/build.sh` needs `arm-none-eabi-gcc` (13.2) and Python 3. It prints the size:

```
KScope-PC.app 1.0.2: 4024 of 4096 B used (72 free), 3726 B of assets
```

The overlay is 4096 bytes and the link fails over it. The assets are 3840 bytes at most (`pack_app.py` refuses more).
The version is in two places (`gen_assets.py` takes the first for the radio's top line too, since 1.0.2): `APP_VER` in `build.sh` (the text UV Studio and the radio show: "1.0.0") and the byte in `send_state`
(`p[8] = 102`). The page reads that byte as three digits (102: 1.0.2; 21: 0.2.1, 20: 0.2.0, 19: 0.1.9). The next app is byte 103, "1.0.3".
1.0.0 is 0.2.1's code with the version and the channel scan of every ticked channel (below, and `docs/PROTOCOL.md`: LIST_START, THR). After a build: `cp app/KScope-PC.app web/` and `APP` in `web/core.js` (the page
carries it; the workflow checks it). `../RELEASE.md`, "The versions": the first number is shared with the page.

## The audit of 0.2.0 (10 December 2026): six fixes in 0.2.1

The owner saw a few dots on the radio's screen (over "THE" of the FM line, then elsewhere after FM OFF), and asked for the whole app to be
gone through again. Found and fixed:

1. **The dots.** `draw()` cleared the frame buffer and only then (in `run()`) stopped the sampler, whose DMA ring *is* the frame buffer.
   The clear takes about 20 us and a sample comes every 26 us at 38.4k: often one landed on the cleared screen. Stepped through in the
   bench: 21.5 us from the clear's start to the sampler's stop. Now `draw()` calls `halt()` first. The owner reproduced it on his radio
   (Space on the page, FM to the computer at 38.4k) before the fix. `tests/test_audio.js` holds it: its sampler model now writes what
   was due when the timer is stopped, as the chip does.
2. **PAUSED after Resume.** `C_RESUME` did not set `g.dirty`. Without the sound streaming the 500 ms redraw hid it; while it streams
   the screen only redraws on a change, so it stayed on PAUSED - exactly the Audio view's own pause and resume for the FM radio.
3. **The screen saver.** With `--screensaver` the firmware sends APP_KEY_SAVER when the radio's saver (its menu) starts; the app took
   it for a key and called `backlight_on()`, which ends the saver: the backlight never went off. And the saver draws its logo or matrix
   into the frame buffer - the sound's ring. 0.2.1 is packed without the flag: the backlight goes off after the radio's own time.
4. **A channel scan's length** is what the radio read (`fill_cache()` returns it), not more than that whatever the page said: a lost
   frame of the ticks would have swept the last list's leftovers.
5. **A text 2 bytes too long**, harmless as built but a fault: the range screen's `t[24]` took `"FM 105.400 ON THE FM CHIP"` (25
   letters and its end); the 2 bytes over landed on a saved register its caller does not use again. The text is shorter now,
   `"FM 105.400 ON FM CHIP"` (21 and its end), and the buffer stays 24: the longest any station number can write is 23. (A first 0.2.1
   made the buffer 28 instead; the shorter text keeps the stack at 340 bytes and 4 bytes of assets.)
6. **The squelch's Auto while staying** (found in the second pass): it opens on the threshold the radio had when it began to listen,
   and a new threshold from the page (the line dragged, typed) did not reach it until the next LISTEN. `C_RULE` now moves it while the
   radio stays where the page said (`g.stay`); a stop of its own keeps the channel's threshold it stopped on. 24 bytes of code.

7. **A mark where the sound starts again** (asked by the owner with the fades on the page): the audio blob sets `s.start` (0x08) when
   it starts and puts it in the cfg of the first frame it sends, then clears it. The page fades out and in there. 16 bytes of assets;
   the audio blob is the arena's size, so the stack lost them too (340 -> 324).

And one on the page's side, found with them: the radio sets its demodulator (FM / AM / USB) and the AGC for a gain step when it
starts listening (`listen_on`), and the Receiver card only sent `C_RX`; listening on a typed frequency, a new Mode or Gain changed
nothing until the next tune (the filter, a register, did). The page now sends the LISTEN there again after it (`web/controls.js`).

Gone through and found right: every command's lengths and offsets (LIST_ADD, THR, FMCH, LIST_START's name), the receive buffer (72
of 80), `send()`'s frame, the sampler's stop on every way out (EXIT, the cable pulled, FM off, a new frequency, any blob), RAW put back,
the three other screens' buffers, the FM stations' frames, the list names. Known and left: the radio keeps 32 skipped frequencies of a
range (the page up to 64; past 32 the radio stops a moment on them again and the page skips them again) - more costs stack it has not
got.

## The byte budget

Three things are short, and each was measured in the emulator (`tests/fuzz_kscope.js` prints the stack):

| | Has | Used | Note |
|---|---|---|---|
| The overlay (code) | 4096 | 4024 | 0.18 had 32 free; 0.19 moved the rare commands into a blob; 0.2.1: 288 free; 1.0.0 (all 1024 channels, two passes): 224 free; 1.0.1 (8.33k, Auto AM on its own stops): 168 free; 1.0.2 (the battery; it went in only with `st_t` put in order: bytes, u16, u32, arrays, which gave about 150 bytes back): 72 free |
| The assets | 3840 | 3726 | 1.0.2: the blobs got shorter with `st_t`'s new order; 114 free. 1.0.0: the commands' blob reads the ticked channels in the sweep's order for an Unskip (+124); 46 free. Before: the texts, the helper library (816), four screens, the commands (724), the audio (1048). 0.20 took the USB AUDIO texts out: 148 bytes back; 0.2.0 added FM OFF: 20; 0.2.1's shorter FM line gave 4 back, its start mark took 16 (the audio blob sets the arena: 1082) |
| The stack | 4092 at launch | least left 1068 (1.0.2; 1084 with 1.0.0, 324 with 0.2.1, 340 with 0.2.0) | the firmware wants 240 kept. The state `st_t` is about 2.7 KiB of it: the channels' thresholds 1024 (the table of 256 frequencies, 1536, went in 1.0.0), the arena 1070 |

- The order of the fields in `st_t` (`kscope.h`) matters: the first fields have short offsets. Since 1.0.2: bytes, u16, u32, then the arrays. In 0.16 a new byte in the
  first line cost 36 bytes more than the same byte at the end. What only blobs use is at the end.
- The compiler flags in `build.sh` were chosen for size, one by one. Do not tidy them.
- A blob that grows over the arena makes the arena grow (`BLOB_MAX`) and the stack shrink: watch the fuzz test's number.

## The battery (1.0.2)

While an app runs the firmware's main loop does not, so nobody reads the battery: `draw_battery()` drew the level of the moment the
app started, and there was no warning (issue #13: a radio ran down to 5.3 V in a day). `battery()` in `kscope_app.c` runs once a
second and sends 0x8A (`docs/PROTOCOL.md`).

- **No stream:** `battery_sample()`, the firmware's own. It changes one of four readings and shows their mean.
- **While the sound streams, NEVER `battery_sample()`:** `BOARD_ADC_GetBatteryInfo()` waits for the end-of-conversion flag with no
  way out, and the stream's DMA takes that flag: the app would hang. Stopping the stream for it (tried, 20 ms) is heard on music.
- So there the ADC's **inserted ("injected") conversion** reads channel 8: `JSQR = 8 << 15`, then `CR2 |= 0x20F000` (JSWSTART, JEXTTRIG,
  JEXTSEL 111), the result in `JDR1`, read a second later. It has no DMA, so it does not get into the sound. A reading takes 4.5 us
  (41.5 + 12.5 cycles of 12 MHz), the time between two samples is 26 us at 38.4k.
- It is a bare number. The firmware's calibration is not in the app API, so: four `battery_sample()` before the stream starts give
  the volts V0, the first inserted number of the stream is R0, and then V = V0 x R / R0. On his radio: 2284 at 7.77 V and 2443 at
  8.31 V, both 7 % up. The first two calls after a start have no number yet and send V0; a number of 0 is no number (else 0.00 V).
- **It must not meet a sample.** The first build started it at any moment: now and then, minutes apart, the sound stopped until the
  page asked for it again (1.5 s). Since it starts only with `TIM3_CNT` 300 - 700 (a sample is under way for the first 216 cycles),
  with the interrupts off between the look and the start: two hours, 7102 readings, no stop. That the meeting was the cause is the
  likely reading of it, not proved. A watch stays: no sample for a second, and the stream is started anew.
- **The per cent goes with it** (`sys_battery_percent`, the firmware's `BATTERY_VoltsToPercent`). The page made it itself from v7's curves at first:
  on a UV-K10 Pro with F4HWN v8, whose battery has a type and a curve of its own, it said 25 % where the radio said 42 % (7.60 V).
- The bench has no inserted conversion: `tests/test_audio.js` models it from the chip's header.

## The blobs and the arena (0.19)

`run(k)` copies blob `k` from the assets into the arena (`g.arena`, part of the state on `app_main`'s stack), adds the
arena's address to the words its last bytes list, and calls it with the API and the state. 0 - 3 are the screens (the helper
library first, then the screen); 4 is `cmd_blob.c`; 5 is `audio_blob.c`.

- **The commands' blob** handles CHANNELS, RX, FMCH, UNSKIP and AUDIO: it reads the frame in `g.rx` and sends its own frames
  (built in place: this is the app's deepest point). Nothing of the app's code is reached from a blob: only the API and the state.
- **The audio blob** starts the stream and stays: it sets `g.pump`. From then `wait(ms)` - every dwell, the 20 ms of
  listening - is `g.pump(ms)`, which empties the ring into frames for that long. `halt()` is `g.pump(AUDIO_STOP)`: the blob stops
  the sampler, puts the registers back and clears `g.pump`.
- Because the arena is one, **every `run()` halts the stream first**; so do `aud()` (the receiver moves) and `fm_play()`. The main
  loop starts it again when there is something to hear (`g.mode == M_LISTEN || g.fmf`) and the page wants it (`g.acfg & AUDIO_ON`).
- While it streams no screen is drawn on a timer; a change (`g.dirty`) draws once, which stops and restarts the stream (about 0.1 s).
- The ring is the display's frame buffer (`A->fb`, 896 bytes: 446 samples from an even address). The LCD keeps what was sent to it.
  The app handles `APP_KEY_WAKE` (the saver ended) by drawing again.
- The sample index (`g.aidx`) is in the state, so it goes on over a restart: the page sees no lost samples there.
- **Not known:** whether the firmware writes the frame buffer by itself while an app runs (its screen saver). If it does: noise in
  the sound for that moment, no fault. To be heard on a radio.

## How it works

- `app_main`: saves the registers it changes (the input path, REG_43 filter, REG_13 gain, REG_51 tone), then
  loops: `poll_serial`, then by mode: listening (measure every 20 ms, STATE every 200 ms), sweeping (16
  `step`s a turn), or idle. The keys: M pause / continue (while the FM chip plays: the chip off, and the range screen's key row says FM OFF then - 0.2.0), F skip, EXIT stop and leave.
- `tune(f)`: the input path (VHF / UHF LNA at 280 MHz), the frequency, REG_30 off and on.
- `measure()`: waits `dwell` ms (the page's Speed: 0, 1 or 5), waits for the glitch indicator (REG_63 under
  200, at most 50 polls), throws one RSSI read away, then `rssi_dbm()` + 160 as a byte.
- `step()`: the next point; over its threshold (`cthr` of the channel, or the common `thr`) and the action
  is Listen: `listen_on`.
- `listen_on`: AGC on, the audio by the amplifier, the tone detector on. `listen_off`: back to the sweep.
- While listening the level is compared with `lthr`: the stop's threshold + `loff` (RULE's 4th byte, 0.18).
  Under it for Carry on: back to the sweep. The Auto squelch opens over it.
- A sweep of more than 128 points goes in 4 interlaced passes (every 4th point).
- Channels: every ticked one, up to all 1024; no table (1.0.0): `step()` takes the next channel from `next_ch()`, which finds the
  next ticked channel (`ticked()`) and reads its frequency from the radio's memory (`chf()`). Two passes a sweep (`g.band`): the
  channels on the VHF input (under 280 MHz, `F_VHF`) by number, then those on the UHF input. In channel order alone the owner's
  memory, which pairs each VHF channel with a UHF one, jumped bands at every step: the level was read before the receiver had
  settled, the noise 15 - 25 dB high and jumpy, and it stopped on nothing for 0.4 - 2 s (13 December 2026; VHF or UHF alone: no
  false stops). Each channel is read twice a sweep (once in the other pass, to see its band). `start()` begins every scan at the
  first channel. Up to 0.2.1 a table of 256 sorted by frequency
  (6 bytes a channel); its 1.5 KB went, `cthr` grew to 1024 places: the least stack left went from 324 to about 1080 bytes.
  Skips: 32 range frequencies; a channel by a threshold of 255 (a Skip and an Unskip by frequency read the ticked channels again).
- 18 - 630 and 840 - 1300 MHz.
- No frame from the computer for 5 s: no computer.
- 0.19: every wait is `wait(ms)`, which is the audio's `pump` while the sound streams (above).
- 0.20: the firmware's `fm_enter` opens the speaker itself. `fm_play` closes it again at once when the page said the sound does not
  go to the radio's speaker (`AUDIO_TOLD` set by the commands' blob when AUDIO comes, and `AUDIO_SPK` clear); before, it was closed
  when the stream started, after the screen was drawn, and the FM radio was heard for that moment. The screens no longer say USB AUDIO
  (the owner's radio never showed it); while the stream is on the listening screen has no level line.

## Commands and frames

`docs/PROTOCOL.md` has every one. The frame is `AB CD type len payload sum`. RX (0x14) filter values: 0 the
VFO's, 1 25k, 2 12.5k, 3 6.25k, 4 AM, 5 the wide filter of the radio's own spectrum (0.17).

## What the firmware gives an app

- A memory channel: its frequency and name only. Not its modulation, width or tone.
- `rssi_dbm()`: the level corrected for the **RX VFO's** band, whatever frequency the app tuned.
- `set_agc(false)` fixes the gain at the chip's table step 3.

## Tried and taken back

- **0.13:** the main receiver off beside the FM chip: no difference on the radio.
- **0.16:** a stop waited up to 40 ms for the chip's squelch bit (REG_0C bit 1). On the radio nothing stopped
  at all, also with the radio's Squelch at 0: the bit is not set during the sweep. It passed in the emulator.
