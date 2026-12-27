# KScope's serial protocol

The radio app (KScope-PC) and the KScope page talk over the radio's USB-C serial port (the app owns it while it runs: the firmware's command parser and K5Viewer leave it alone). Frequencies are in the radio's unit, **10 Hz** (433.500 MHz = 43350000). Levels are **dBm + 160** in one byte (0 = not measured: outside the RF path).

Every frame, both ways: `AB CD type len payload[len] sum`, where `sum` is the 8-bit sum of `type`, `len` and the payload. A frame with a wrong sum is dropped. `len` is at most 72.

## From the page to the radio

| Type | Name | Payload | What the radio does |
|---|---|---|---|
| 01 | HELLO | - | sends STATE (since 0.6 the version is in STATE; no INFO) |
| 02 | RANGE | u32 first, u16 step, u16 count, u8 wait | sweeps `count` points from `first` (step 833 is 8.33k, 25/3 kHz exact from 1.0.1: point k is `first + floor((2500k + 1) / 3)` in 10 Hz, so 118.00833, 118.01667, 118.025; an app before 1.0.1 takes 833 as 8.330 kHz, and the page greys 8.33k for it), clipped to the RF path of the VFO's frequency; wait: ms more on each point (0-9; the page sends 0 Fast, 1 Normal, 5 Precise) |
| 03 | LIST_CLEAR | - | not used since 0.6 (the page sends every byte of the bitmap and of the thresholds) |
| 04 | LIST_ADD | u8 byte offset, then bytes of a bitmap | ticks memory channels: bit `i & 7` of byte `i >> 3` is memory channel `i` (all 1024: 128 bytes, sent in two frames). The radio reads each ticked channel's frequency and name from its memory as the sweep reaches it |
| 05 | LIST_START | u8 wait, u16 count, u8 flags (unused), up to 12 chars name | sweeps every ticked channel, up to all 1024: **the channels on the VHF input (under 280 MHz) by number, then those on the UHF input by number**, reading each one's frequency from the radio's memory when its turn comes (1.0.0: no table, so no limit; up to 0.2.1 it read up to 256 once and sorted them by frequency. Channel order alone jumped bands at every step on a memory that pairs VHF and UHF channels: the levels were read before the receiver settled). Each scan starts at its first channel. The positions in POINTS and THR follow that order; a ticked channel that cannot be read keeps its place, level 0. `count` is held to the number ticked. The name (the group, e.g. "LIST 1  ROAD") is shown on the radio  0.14: the FM chip off first (beside it the sweep stops on nothing) |
| 06 | CHANNELS | - | sends a CHANNEL for every memory channel in use, then END |
| 07 | RULE | i8 threshold dBm, u8 action, u8 carry on, u8 offset dB (optional, app 0.18) | action 0: stop and listen; otherwise do not stop (the page logs from the levels itself). Carry on: in **0.1 s** (since 0.6) after the signal drops below the threshold; 255 = never (it waits for Continue). The threshold is a signed byte: -128 dBm is the lowest (page 0.55 holds it there; before, a lower one wrapped and nothing stopped). Offset: how many dB more the radio reads while listening than in the sweep; while it listens the radio judges the level (the end of a stop, the Auto squelch) against the stop's threshold + the offset. Without the byte the offset stays as it was (0 at the start) |
| 08 | LISTEN | u32 frequency, u8 AM | listens there and stays until RESUME or SKIP; already listening, it only moves (the audio muted while it does: no click). Stay here = LISTEN on the same frequency |
| 09 | RESUME | - | clears the pause, and while listening goes back to the sweep |
| 0A | SKIP | - | while listening: back to the sweep, and never stops there again until KScope ends - every channel on that frequency gets the threshold 255 (no limit; 0.14 and before: only the channel it had stopped on), a range frequency goes into a list of 32 |
| 0B | PAUSE | - | pauses the sweep; while listening it stops listening too (0.8) |
| 0C | STAY | - | not used since 0.6 (LISTEN on the same frequency) |
| 0D | SQ | u8 mode | the squelch while listening: 0 auto (the speaker opens on a signal over the threshold), 1 open (noise too), 2 off (closed) |
| 0E | ALIVE | - | "the page is here", no answer. Since page 0.8.0 the page sends it in answer to the radio's frames, at most every 1.5 s (the HELLO every 2 s is a timer, which a browser can hold back in a hidden tab). With no frame for 5 s the radio stops and shows "waiting" (a pulled cable: the USB port's open flag stays set until the radio is switched off) |
| 11 | UNSKIP | u32 frequency | takes a skipped frequency back (0: all) - the range's list and a channel's 255; no restart |
| 12 | STOP | - | stops listening and sweeping: idle |
| 13 | SQM | - | 0.8 only (the way to switch the audio; since 0.9 always the amplifier, the click-free one) |
| 14 (0x14 = 20) | RX | u8 mode, u8 filter, u8 gain | the receiver (0.10): mode 0 auto (AM in the airband, else FM; from 1.0.1 also on the radio's own stops in a sweep), 1 FM, 2 AM, 3 USB (the chip's BASEBAND2); filter 0 the VFO's, 1 25 kHz, 2 12.5 kHz, 3 6.25 kHz, 4 AM (REG_43, the firmware's values), 5 the wide filter of F4HWN's spectrum for steps of 15 kHz and more (0x3628; app 0.17, older apps take it as 0); gain 0 auto (AGC while listening), 1-4 fixed steps strongest first (REG_13, the firmware's AGC table). Put back at exit |
| 15 (0x15 = 21) | FM | u16 frequency in 0.1 MHz, 0 = off | the FM chip (BK1080) plays the station as a player beside the sweep (0.11; in 0.10 it was a mode that stopped the sweep): the sweep goes on and does not stop on stations while it plays; FM again only retunes; 0, STOP, M or EXIT turn it off. 100 kHz steps (the firmware sets the chip in 0.1 MHz); bands 87.5-108, 76-108, 76-90, 65-76 MHz |
| 16 (0x16 = 22) | FMCH | none, or u8 first + u16 each | the radio's saved FM stations (48, 0.1 MHz, FFFF empty): none = read them (two FMCH frames back); with data = write them from "first" and save (the firmware's SETTINGS_SaveFM) |
| 17 (0x17 = 23) | AUDIO | u8 cfg | the radio's sound over USB (0.19): bits 0-1 the rate (9.6 kHz << r: 9.6, 19.2, 38.4), bit 4 RAW (no RX audio filter, no AFC, the discriminator's output; the main receiver in FM only), bit 5 the FM chip's sound on the radio's speaker too, bit 6 the stream on. The radio streams while it listens and while the FM chip plays, and stops by itself otherwise; the main receiver's speaker stays the squelch's (the page sends SQ 2 with the stream) |
| 10 | AMP | - | 0.7 - 0.8 only |
| 0F | THR | u16 first place (1.0.0; a u8 before), then a byte each, up to 1024 places | each channel's own threshold, by its place in the sweep: dBm + 160; 0 = the common threshold, 255 = skipped. The page learns each channel's noise and sets it 10 dB over (Auto) |

## From the radio to the page

| Type | Name | Payload |
|---|---|---|
| 81 | INFO | not sent since 0.6 |
| 82 | POINTS | u8 kind: bit 0 list, bit 5 every 4th point (an interlaced pass: the levels are first, first + 4, ...), bit 6 the last frame of a sweep; u16 first index, u8 n, n levels. A range over 128 points is swept in four interlaced passes, as F4HWN's spectrum does, so the whole range shows at once and then fills in |
| 83 | CHANNEL | u16 index, u8 scan list (0 none, 1-24, 25 every list), u8 0, u32 frequency, 11 bytes name (NUL-terminated), u8 0 - the firmware's app_mr_channel_t after the first 4 bytes |
| 84 | STATE | u8 mode (0 idle, 1 range, 2 list, 3 listening, 4 broadcast FM), u8 paused, u32 listening frequency, u8 level, u8 staying, u8 version (the app's number in one byte, its three digits: 100 is 1.0.0; 20 was 0.2.0, 19 0.1.9, 11 the 0.11 of before; the page writes it so), then (0.10) REG_68, REG_69, REG_6A as u16 each while listening - the chip's CTCSS / DCS detector, decoded by the page as the firmware does - and (0.11) u16 the FM chip's station (0.1 MHz, 0 = off) |
| 85 | HIT | not sent since 0.4: the page follows each listening from STATE (when it starts, its level, when it ends) |
| 86 | END | - (the end of the channels) |
| 87 | LISTNAME | u8 list (1-24), 4 chars name - sent before END for every scan list that has a name |
| 89 | FMCH | u8 first, 24 × u16: the radio's saved FM stations, two frames (0 and 24) |
| 8A | BATTERY | u8 battery type set on the radio (0 1600, 1 2200, 2 3500, 3 1400, 4 2500 mAh, 5 the UV-K10 Pro's 2600), u16 volts in 10 mV steps (little-endian: 795 is 7.95 V), u8 per cent, as the radio's own firmware counts it for that battery - app 1.0.2, once a second in every mode, also while the sound streams. Take the per cent from here: the curves are the firmware's and differ from radio to radio. A new frame, not more bytes in STATE: the page takes a STATE that comes unasked for news of the radio. Clients that do not know it leave it out |
| 88 | SKIPPED | u32 frequency - whenever a station is skipped, by SKIP or by F on the radio, so the page can list it |

### The sound's frames (0.19)

While the stream is on, between its own frames the radio sends an audio frame:

`A5 5A | cfg | n | index (16 bits LE) | fill | payload | sum`

- `cfg`: as in AUDIO, with bit 2 set (12 bits a sample); `n`: samples in the frame, 36 (62 bytes: one USB packet)
- `cfg` bit 3 (app 0.2.1): the first frame after the stream started, or started again (the receiver moved, the FM chip took over or
  gave back, the screen was drawn, a rare command ran). What comes before it is another sound, or a moment earlier: the page fades
  out and in there instead of joining the two. Pages before 0.8.0 take a frame with bit 3 for a bad one and leave it out.
- `index`: the first sample's number on the radio's sample clock; a jump is lost samples. It goes on over a restart of the stream
- `fill`: the most samples that waited in the radio's ring since the last frame, in eights (255: the ring ran over). The ring is 446 samples
- payload: 12 bits a sample, 3 bytes for 2 (`a & FF`, `a >> 8 | (b & F) << 4`, `b >> 4`); a sample is 0 - 4095 around 2048
- `sum`: the bytes from `cfg` to the end of the payload, added

A parser takes whichever frame starts where it stands: `AB CD` or `A5 5A`. Data: 16.5, 33 or 66 kB/s.

While the stream runs the radio's screen stands still: its frame buffer is the ring. (0.19 drew a USB AUDIO line before it started; the
owner's radio never showed it, and 0.20 does not draw it.) A new frequency or station stops
the stream for about a tenth of a second (the receiver moves, the screen is drawn), and it starts again by itself.

The radio sends STATE whenever its mode changes, and every 0.2 s while it listens. Every channel listened to is its receive frequency (a repeater's output); the memory service gives no transmit frequency.

The page sends a long command (the bitmap) one frame at a time, 60 ms apart: the radio receives into a 256-byte ring that it reads between measurements.

## The receiver's range and inputs

The receiver tunes 18 - 630 MHz and 840 - 1300 MHz (INFO gives 18 - 1300; 630 - 840 MHz is reported as 0, not measured). Since 0.3 the app switches the input path for each frequency as the firmware's `BK4819_PickRXFilterPathBasedOnFrequency` does: REG_33 bit 2 (GPIO4, VHF LNA) below 280 MHz, bit 3 (GPIO3, UHF LNA) above; the value the firmware left is put back when the app ends. (0.1 and 0.2 stayed in the RF path of the VFO's frequency.)
