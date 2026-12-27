# KScope handoff, part 1: the product

## What it is

A scanner for the Quansheng UV-K1 (also UV-K5 V3) on the F4HWN firmware, v7.0.0, app API level 4. F4HWN v8 and the UV-K10 Pro: experimental (said on the page's "Connect your radio", in the README, the manuals and the guide).

- A small **app on the radio** (KScope-PC since 0.2.0) steps the receiver (BK4819) over a range or a list of memory channels, reads
  the level at each point and sends the levels over the USB-C serial port. It stops on a signal over the
  threshold and plays it on the radio's speaker. It also plays broadcast FM on the radio's FM chip (BK1080).
- A **web page** (Web Serial: Chrome, Edge) sends the commands and draws a spectrum, a waterfall and an
  activity list. "Try without a radio" runs a made-up radio.

The radio sends levels, not I/Q samples; since app 0.1.9 also the sound it hears, when the page asks (Audio Out: Computer). The page
can be installed and opens with no internet (0.8.0: part 2). The users' manual is `docs/MANUAL.md` (and `.bg.md`): what a user sees is
said there, and what follows here is for whoever changes it.

## The page

- **Top bar:** connection, Connect / Disconnect, the demo, the sweep's size and speed, the noise, ⚙.
- **Left:** the picture (spectrum over waterfall) and Activity.
- **Right:** the now card (what the radio does now; Squelch; Continue / Skip; Skipped; Start / Pause), then
  Scan, Receiver, Threshold. Under 900 px one column: picture, now card, the rest.

Three kinds of scan: **Range** (from - to or centre ± width, bands, points, step, speed), **Channels**
(the radio's memory channels by list, selected), **Frequency** (listen on one frequency with the spectrum
around it).

## Settings and defaults (page 0.8.0)

Nine defaults changed in 0.8.0 at the owner's wish (7 December 2026): Start on connect, the two channel ticks, Carry on, Margin, the two
Speeds, the USB audio's Path and Rate. Someone who already has settings in the browser keeps them: only a new visitor gets the new ones.
**What the two channel ticks change as defaults (said to the owner):** a station that is on the air from the start of a channel scan is
taken for its channel's noise and does not stop the scan while it stays on; the scan stops on what comes up later. (When it goes
quiet the channel's noise falls at once and its threshold is at most 25 dB + 4 over it, then falls 0.05 dB a sweep: `learnChannels`.) In the demo the steady stations
(KARDZHALI, BEACON) no longer stop a channel scan; the first stop comes after some tens of seconds, on a station that comes and goes.
The page's tests start from the nine old values (`BASE` in `tests/page/waits.py`); `first_load_as_it_is` checks the real ones.

| Where | Setting | Choices | Default |
|---|---|---|---|
| ⚙ | Start on connect | on / off | on (0.8.0; it was off). The demo radio starts by itself too |
| ⚙ | Top card always visible (the now card pinned; an amber line round it says so) | on / off | on |
| ⚙ | Auto waterfall colours | on / off | on |
| ⚙ | Smooth animation | on / off | on |
| ⚙ | Channels by | Frequency, Number (where they stand in the picture and the list; the radio sweeps the same way either way: its VHF input's channels by number, then its UHF input's) | Frequency |
| ⚙ | Trace | Live, Average, F4HWN | Live |
| Waterfall's line | Contrast | 80 ... 20 dB over the colours | the middle (50 dB) |
| Scan, at the card's end | Saved | set-ups with a name, up to 12 | none |
| Scan, Range | Points | 16 ... 1024 | 512 |
| Scan, Range | Step | 2.5k ... 1M | from the points |
| Scan, Range | Speed | Fast (0 ms), Normal (1 ms), Precise (5 ms a point) | Fast (0.8.0; it was Normal) |
| Scan, Channels | Speed | the same | Fast (0.8.0; it was Precise) |
| Receiver | Mode | Auto, FM, AM, USB | Auto (AM in the airband) |
| Receiver | Filter | Auto, VFO, 25k, 12.5k, 6.25k | Auto |
| Receiver | Gain | Auto, Max, High, Mid, Low | Auto |
| Threshold | Auto / Manual | | Auto (every Start goes back to Auto) |
| Threshold | Margin | +6, +10, +15, +20 dB over the noise | +15 (0.8.0; it was +10) |
| Threshold, under "Channels" | A threshold per channel | on / off | on (0.8.0; it was off) |
| Threshold, under "Channels" | Ignore channels noisy from the start | on / off (turns the one above on) | on (0.8.0; it was off) |
| Threshold | On a signal | Listen, Note it, Ignore | Listen |
| Threshold | Carry on | 0.2 s ... 20 s, never | 2 s (0.8.0; it was 3 s) |
| Threshold | Warm-up (a range; hidden in Channels) | 1, 2, 3, 5 sweeps | 2 |
| Now card | Squelch (the radio's speaker with Audio Out: Radio; the sound on this computer with Computer; pale with Mute) | Auto, Open, Off | Auto |
| Top bar | Audio Out (not kept: a browser plays only after a click) | Radio, Computer, Mute | Radio |
| Top bar, with Computer | the volume (a speaker and a slider); REC (a button: a WAV file of what came from the radio) | a slider; a button | the middle |
| ⚙ USB audio, with Computer | Path | STD (standard: as the speaker gets it), RAW | RAW (0.8.0; it was STD) |
| ⚙ USB audio, with Computer | Rate | 9.6k, 19.2k, 38.4k | 38.4k (0.8.0; it was 19.2k) |
| ⚙ USB audio, with Computer | Voice filter (200 - 3400 Hz; not for the FM radio) | on / off | on |
| ⚙ USB audio, with Computer | Pause sweep for FM in Audio (the sweep stands while the card shows Audio and the FM radio plays) | on / off | on |
| Spectrum card, with Computer | RF, Audio (the band's picture, or the sound's own spectrum and waterfall; not kept) | RF, Audio | RF |

Kept in the browser: all of the above, the range, the selected channels, the marked channels (a star
before a channel's play button marks it in the picture: coral pointer, name, bar and waterfall cap), the skipped frequencies, a Manual
threshold, the pane sizes, the folded cards. Not kept: Activity's rows, the zoom.

## What the three Trace choices draw

Only the spectrum line and the channel bars. The waterfall, the threshold, the stops and Activity always
use the readings.

- **Live:** each sweep as it is.
- **Average:** 3/10 of each new reading. The noise a steady line; a short signal shows lower and later.
- **F4HWN:** as the radio's own spectrum: up at once and down by half a sweep; 128 columns, each with its
  neighbours; the scale each sweep from the weakest reading to 5 dB over the strongest, stretched at the
  bottom; the line filled; a dotted peak line held about 1.5 s. Not for comparing levels.

## Filter Auto

Sent at every Start; a line under the row says what it chose.

- A range with a step of 15 kHz or more: the wide filter of the radio's own spectrum (app 0.17; the page needs 0.18 anyway).
- Channels, and smaller steps: the VFO's. (25k for channels was tried in 0.48 and taken back: part 4.)

## How a stop works (page 0.55, app 0.18)

1. **Warm-up.** Nothing stops. A range: the chosen number of sweeps and 1 s. Channels: 2 s and 10 sweeps,
   or 5 s. The now card says WARM-UP and counts the seconds down.
2. **Thresholds.** A range: the noise (the level a quarter of the points are under) + Margin. Channels with
   "Each its own": each channel's noise + Margin, sent to the radio.
3. **A silent measuring** (1 s, squelch off, the quietest point): how much more the radio reads while
   listening than the sweep read. The result is in the hint of "noise" in the Threshold card's title. Not
   beside the FM receiver.
4. **The rule** that lets the radio stop is sent last, with the measured difference (the offset).
5. **The stop:** the radio stops when a point is over its threshold and listens.
6. **The end:** while it listens the radio compares the level with the stop's threshold + the offset, and
   goes on when it is under that for Carry on. The Auto squelch uses the same line.

Before the measuring is done, and where there is none (beside the FM receiver, Frequency), the offset is the
usual one for the speed: 25 dB Fast, 17 Normal, 6 Precise. With a radio app before 0.18 the page ends a stop
itself (Continue when the level is 12 dB under the station's peak, or back at the channel's noise).

## Decisions of the owner to keep

- The amplifier switches the audio (click-free on the radio).
- Each channel's own threshold, and "Ignore channels noisy from the start", are two separate ticks (asked again on 2 December 2026:
  they stay so). Both are on by default since 0.8.0 (they were off: one common line).
- No automatic FM station preview; Prev / Next only.
- The FM band drawn 64 - 108 MHz. "Center" spelling. Capitals on labels and buttons.
- The compact now card always. Skipped under the now card's buttons, kept in the browser.
- Trace: Live by default; three choices; the one named after his firmware is "F4HWN".
- More in `90-HISTORY.md`, "Decisions the owner made".

## Under the pointer (0.57)

The point or channel under the pointer is outlined in orange (white on an orange bar): a lit strip and the
bar's outline (a small ring on a range's point), the channel's waterfall column (a range: a line on the point's column). The card's numbers
follow each sweep while the pointer rests. When the sweep reads 3 dB or more under listening the card adds
"(about N while listening)". With many channels in the window a name is drawn every few channels; the one
under the pointer, the one listened to and the marked ones always. The card reads: frequency, name in bold,
level.

## The radio app the page needs (0.57; 1.0.0)

App 1.0.0 or newer of the same first number. For an older one the page says "Radio App x: update it to 1.0.0", for one with
another first number "Radio App x: newer than this page"; neither scans, and the toast says where the app is (⚙ > Download the
radio app: the page carries it). The demo radio reports 0.1.8 and is always taken.

## The level over the noise (0.58)

While it listens the now card has a mark on the level bar at the noise (the bar is -130 ... -40 dBm), a scale
under it in dB over the noise, and "+N dB" after the dBm in the text. The radio's dBm are not calibrated and
an empty channel reads about -97 dBm while listening (S8), so an S-meter was dropped. Decided by the owner:
no corrected drawing of the spectrum's levels for now.

## Channels, decided at 0.58

- Two channels may share a frequency: the one clicked is the one listened to and named.
- A channel's play button: as a click on its bar when the channel is in the scan shown; else the spectrum
  around it.
- Trace F4HWN draws channels as Live. The FM bc band's step is 100 kHz.

## Set-ups and the settings file (0.60)

A set-up is the part of the settings that says what is scanned and how: the kind of scan, the range (or the
frequency, or the channels chosen and their group), Points, Step, Speed, Receiver, the threshold's choices,
On a signal and Carry on. Not in it: Trace, Channels by, Squelch, the marks, the skipped frequencies.
⚙ Export writes everything kept in the browser but the pane sizes; Import replaces it after a question and
loads the page again. The channels of a set-up are memory numbers: on another radio they are other channels.

The group "Marked" holds the channels with a star; "Only these" is in every group.
