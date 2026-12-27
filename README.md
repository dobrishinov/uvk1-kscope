# KScope

[![Build](https://github.com/dobrishinov/uvk1-kscope/actions/workflows/build.yml/badge.svg)](https://github.com/dobrishinov/uvk1-kscope/actions/workflows/build.yml)

**English** · [Български](README.bg.md)

KScope puts a Quansheng **UV-K1 / UV-K5 V3** with the [F4HWN firmware](https://github.com/armel/uv-k1-k5v3-firmware-custom) on your computer's screen: an **SDR-like spectrum and waterfall** of any range the radio receives, a **very fast scanner** for its memory channels, and the **radio's sound over the same USB cable** - which the radio does not do by itself. No extra hardware: a small app on the radio, a page in the browser, one USB-C cable.

**Open the page: [dobrishinov.github.io/uvk1-kscope](https://dobrishinov.github.io/uvk1-kscope/)** - with a radio, or with **Try without a radio** to look around first.

![KScope on a real UV-K1: the main receiver sweeps 88 - 108 MHz while the FM chip plays 105.4, its sound on the computer](docs/images/kscope-fm.png)

**The manual** - every screen, key and setting, the sound on the computer, how it works, levels and accuracy, situations, limits, troubleshooting, testing: [English](docs/MANUAL.md) · [Български](docs/MANUAL.bg.md).

**The guide** - on the page itself, the book in the top bar: the page and the radio explained simply, by subject, with a search.

## Features

- An SDR-like spectrum and waterfall of any range, 2.5 kHz - 1 MHz steps (8.33 kHz for the airband too), up to 1024 points, with the names of your memory channels over their frequencies
- A very fast scanner for the radio's memory channels and scan lists, all 1024 if you like: a bar and a waterfall column for each; 123 channels take 0.5 s on a UV-K1 at Fast (about 250 a second)
- Each channel its own threshold, from its own noise; channels that are noisy from the start do not stop the scan
- Stops on a signal, plays it, and carries on a moment after it ends - or only notes it
- A threshold that follows the noise, or stands where you drag it; a click anywhere to listen
- The radio's sound over the same USB cable, with no audio cable: on the radio's speaker or on the computer, volume, squelch, recording to WAV, up to 38.4 kHz, also straight from the receiver (RAW)
- Two waterfalls: the band (RF), and the sound's own spectrum and waterfall (Audio)
- Two receivers at once: broadcast FM on the radio's FM chip, in wide FM, while the main receiver sweeps
- The radio's battery on the page, in per cent and volts, with a warning when it is low (the firmware gives none while an app runs)
- An activity list of what was heard - when, where, how strong, how long - exported as CSV
- Set-ups with a name, skipped frequencies, marked channels; receiver mode, filter and gain; the sub-tone of what it listens to
- A page that installs like an app and works with no internet; it sends nothing anywhere and loads nothing from elsewhere, not even a font
- A made-up radio to try it all without a radio

![The Channels view: 123 memory channels, a bar, a threshold and a waterfall column for each](docs/images/kscope-channels.png)

![A range of 18 - 226 MHz in one sweep: the spectrum, the waterfall, the names of your channels over their frequencies](docs/images/kscope-range.png)

![The Audio view: the sound of an FM station over the USB cable, its own spectrum and waterfall](docs/images/kscope-audio.png)

The pictures are from a real UV-K1.

## The two parts

| Part | Where | What it does |
|---|---|---|
| **KScope-PC** (`KScope-PC.app`) | on the radio | steps the receiver, measures, listens, sends the levels and the sound over USB. On its own it only waits for the computer - hence the name |
| **KScope**, the page | Chrome or Edge on the computer | sends the commands, draws everything, plays and records the sound |

## Requirements

- A Quansheng UV-K1 or UV-K5 V3 with F4HWN v7 (app API level 4)
- **Experimental for now:** F4HWN v8 on these radios, and the UV-K10 Pro with [its own F4HWN v8](https://github.com/armel/uv-k10pro-firmware-custom). Install the same `KScope-PC.app` with UV Studio. If something does not work, [tell](https://github.com/dobrishinov/uvk1-kscope/issues) which radio and which firmware
- A USB cable that carries data: see [The cable](#the-cable)
- Chrome or Edge (Web Serial); on Android, Chrome 148 or newer

## The cable

- An ordinary **USB-C to USB-A** cable that carries data (as for a phone): USB-C into the radio, USB-A into the computer. A cable that only charges shows no port. On a computer with USB-C only, use a USB-C to USB-A adapter (OTG) in front of the cable
- To try, if you like: **USB-C to USB-C**. It has worked on computers; the radio does not charge over it, and the noise that the ordinary cable brings in on its 5 V line is not there. On a phone it may not work
- **Not** the Kenwood programming cable with two round pins for the side jack

![An ordinary USB-C to USB-A data cable, or USB-C to USB-C to try, not the Kenwood two-pin programming cable](docs/images/usb-cables.svg)

## Install

1. Open the page: [dobrishinov.github.io/uvk1-kscope](https://dobrishinov.github.io/uvk1-kscope/). It needs no installing; if you like, install it from the browser (the button at the right end of the address bar): it then has its own window, and opens with no internet.
2. Get the radio app from the page: the settings (⚙), **Download the radio app** gives `KScope-PC.app`, the version that goes with this page. The page keeps it, so this works with no internet too. Each [release](https://github.com/dobrishinov/uvk1-kscope/releases/latest) has it as well.
3. Install it on the radio with UV Studio, from the local file. Then close UV Studio: one program at a time can hold the radio's port.

## Quick start

**1. Start KScope-PC on the radio** (`F`, `7`, KScope-PC). It shows the page's address and waits.

**2. Connect.** Plug the USB-C cable into the radio and the computer, open the page, press **Connect radio** and choose the radio's port. The scan starts by itself.

**3. Choose what to scan** in the Scan card: a **Range** (type it, or pick a band), your **Channels**, or one **Frequency**.

**4. Listen.** Over the threshold the radio stops and plays the signal, and carries on after it ends. Click the spectrum, a bar or the waterfall to listen anywhere; **Continue** and **Skip** are in the top card.

**5. The sound on the computer.** Audio Out: **Computer** in the top bar. **REC** records it; RF | **Audio** shows it.

On the radio:

![KScope-PC on the radio: waiting, connected, scanning, listening](docs/images/radio.png)

## Keys on the radio

| Key | Waiting, connected | Scanning | Listening | An FM station plays |
|---|---|---|---|---|
| `MENU` | - | pause / resume | continue scanning | the station off |
| `F` | - | - | skip this frequency | - |
| `EXIT` | leave KScope-PC | stop and leave | stop and leave | the station off, and leave |

The page's mouse and keys are in the [manual](docs/MANUAL.md#4-keys).

## How it works

For each point the app tunes the receiver, waits a moment, reads the level and sends it; the page draws every sweep. With the threshold on Auto the page takes the noise of each sweep and puts the threshold a margin over it - for channels, each channel's own. The radio itself stops on what is over the threshold and listens; while it does, and while an FM station plays, it can sample its audio line and send the sound too. The page talks only to the radio, through the browser's Web Serial. More in the [manual](docs/MANUAL.md#8-how-it-works); the frames are in [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Limitations

- It looks like an SDR; it is not one. The radio sends signal levels point by point, not I/Q samples: one frequency is heard at a time, and the spectrum is as fine as the radio's channel filter
- The receiver tunes 18 - 630 MHz and 840 - 1300 MHz
- The radio's dBm are not calibrated, and a fast sweep reads lower than listening does ([manual, section 9](docs/MANUAL.md#9-levels-and-accuracy))
- While KScope-PC runs it owns the radio's USB port: UV Studio cannot use it meanwhile
- With the sound on the computer the radio's screen stands still

## Good to know

- **KScope never transmits.** The app only receives; the radio's PTT does nothing while it runs.
- **The page sends nothing to the internet.** No account, no tracking, no outside resource. Settings, skipped stations and the activity list stay in your browser.
- **Listening is regulated by law in many places:** what you may receive, and what you may do with what you hear, depends on your country. That is yours to know and keep.

## Build

`bash app/build.sh` builds `app/KScope-PC.app` (arm-none-eabi-gcc 13.2, Python 3); the result is the same byte for byte every time. The page has no build step: `web/` is the page; `python3 tools/bundle.py web kscope-page-vX.html` makes it one file.

## Tests

With the [UV-K1 app bench](https://github.com/dobrishinov/uvk1-app-bench) (an emulator of the radio) next to this repository:

- `node tests/test_kscope.js`, `node tests/test_audio.js`, `node tests/fuzz_kscope.js` - the app in the bench (`WEB=../uvk1-app-bench/web`)
- `python3 tests/e2e_page.py` - the page with its made-up radio in a real browser (Playwright)
- `python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web` - the page and the real app together

The workflow runs them on every push. [docs/TESTING.md](docs/TESTING.md) has the checklist for a real radio.

## Repository

| | |
|---|---|
| `app/` | the radio app KScope-PC: C, a 4 KiB overlay, with its screens, rare commands and USB audio as code blobs in the assets |
| `web/` | the page: `index.html`, `kscope.css`, the scripts, its font in `fonts/`, and `manifest.webmanifest`, `sw.js`, `icons/` for installing and for use with no internet |
| `index.html`, `sw.js` | the front door of GitHub Pages: on to `web/`, also with no internet |
| `docs/` | the manual in English and Bulgarian, `PROTOCOL.md`, `TESTING.md`, `RELEASE.md`, the pictures |
| `HANDOFF.md`, `docs/handoff/` | how it is built and why, for whoever continues the work |
| `tests/`, `tools/` | the tests; the one-file page, the pictures of the radio's screens, checks for the code |
| `CHANGELOG.md` | every version |

**Versions.** The page and the radio app each have their own version, of three numbers. The first number is shared: a page 1.x works with every radio app 1.x, and both go to 2.0.0 together only if what they say to each other changes. A new page alone does not mean reinstalling the radio app; the page carries the app it was tested with. 1.0.0 is the first public version (before it: page 0.8.0 and app 0.2.1, never published).

## License

Apache License 2.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE). The app API and the packing tools in `app/sdk/` are the F4HWN firmware's. The page's font is Selawik (Microsoft, SIL Open Font License 1.1, `web/fonts/OFL.txt`), carried by the page so that it looks the same on every system.
