# KScope - the manual

([Български](MANUAL.bg.md))

KScope 1.0.2 with its radio app KScope-PC 1.0.2, for the Quansheng UV-K1 / UV-K5 V3 with the F4HWN firmware. The radio measures and listens; a page in the browser shows an SDR-like spectrum and waterfall, scans the radio's memory channels very fast, and plays the radio's sound over the same USB cable.

**Contents:** 1. What it does · 2. Install and first start · 3. The radio app: KScope-PC · 4. Keys · 5. The page · 6. The sound on the computer · 7. Settings and what is saved · 8. How it works · 9. Levels and accuracy · 10. How to scan: situation by situation · 11. Limits · 12. Troubleshooting · 13. Testing without a radio · 14. Building · 15. Versions

## 1. What it does

KScope has **two parts, and each needs the other**. **KScope-PC** is a small app on the radio: it steps the receiver over a range or over a list of memory channels, reads the signal level at each point, stops on a signal and listens to it, and sends the levels - and, when asked, the sound - over the USB-C cable. **The page** runs in Chrome or Edge on the computer: it sends the commands, draws every sweep as a spectrum and a waterfall, keeps a list of what was heard, and plays and records the sound.

So the radio becomes a **scanner you see**: a range of any width with the names of your channels over their frequencies, or your memory channels as bars, swept many times a second; a threshold that follows the noise; a click to listen anywhere; the sound on the computer's speakers with no audio cable.

On its own KScope-PC only waits for the computer - that is what the "PC" in its name says. KScope never transmits, and the page sends nothing to the internet.

## 2. Install and first start

You need a UV-K1 or UV-K5 V3 with F4HWN v7 (app API level 4), an ordinary USB-C to USB-A cable that carries data, and Chrome or Edge (on Android: Chrome 148 or newer).

**Experimental for now:** F4HWN v8 on these radios, and the UV-K10 Pro with its own F4HWN v8. The same `KScope-PC.app` is installed with UV Studio. This manual is written for F4HWN v7.

**The cable**

- An ordinary **USB-C to USB-A** cable that carries data (as for a phone): USB-C into the radio, USB-A into the computer. A cable that only charges shows no port. On a computer with USB-C only, use a USB-C to USB-A adapter (OTG) in front of the cable
- To try, if you like: **USB-C to USB-C**. It has worked on computers; the radio does not charge over it, and the noise that the ordinary cable brings in on its 5 V line is not there. On a phone it may not work
- **Not** the Kenwood programming cable with two round pins for the side jack: KScope talks to the radio only over USB-C, so with it the page finds no radio

![An ordinary USB-C to USB-A data cable, or USB-C to USB-C to try, not the Kenwood two-pin programming cable](images/usb-cables.svg)

1. Open the page ([dobrishinov.github.io/uvk1-kscope](https://dobrishinov.github.io/uvk1-kscope/)) and get `KScope-PC.app` from it: the settings (⚙), **Download the radio app**. The page keeps it with itself, so this works with no internet too; each [release](https://github.com/dobrishinov/uvk1-kscope/releases/latest) has it as well. Install it with UV Studio. Then close UV Studio: only one program at a time can hold the radio's port.
2. On the radio open the Apps list (`F`, `7`) and start **KScope-PC**. It shows the page's address and waits.

   ![No computer yet](images/radio-waiting.png)

3. On the computer open [dobrishinov.github.io/uvk1-kscope](https://dobrishinov.github.io/uvk1-kscope/), press **Connect radio** and choose the radio's port.
4. The scan starts by itself (430 - 440 MHz the first time). Choose what to scan in the **Scan** card.

   ![The page: a range](images/kscope-range.png)

To look around first, press **Try without a radio**: a made-up radio with a few stations.

**Installing the page** is optional. In Chrome or Edge press the install button at the right end of the address bar (or the browser's menu: *Install KScope*; in Edge *Apps > Install this site as an app*). KScope then has its own window and icon. Installed or not, after one visit the page is kept in the browser and its address opens **with no internet**; a new version shows by itself the next time there is internet.

## 3. The radio app: KScope-PC

In the radio's Apps list it is **KScope-PC**; on its own screen the corner says `KSCOPE` and its version. Everything is chosen on the page. The radio's screen says what it is doing.

![The screens of KScope-PC](images/radio.png)

The top row is the same on every screen:

| Part | Example | Meaning |
|---|---|---|
| Top left | `KSCOPE` `1.0.2` | the app and its version |
| Top middle | `USB` | the page is connected. `PAUSED`: the scan stands. `LISTEN`: stopped on a signal. `STAY`: listening where the page said. Nothing: no computer |
| Top right | `65%` and the battery | the radio's battery, as the firmware shows it. It is read anew all the time (from app 1.0.2; before it stood at what it was when the app started). While the sound goes to the computer the screen stands, so there look at the page |
| Bottom row | `[M] PAUSE` `[EXIT] STOP` | what the keys do now |

### 3.1 No computer, and connected

![No computer yet](images/radio-waiting.png)

| Part | Example | Meaning |
|---|---|---|
| Text | `CONNECT USB-C TO A COMPUTER AND OPEN IN CHROME OR EDGE:` | what to do |
| Address | `DOBRISHINOV.GITHUB.IO/UVK1-KSCOPE` | the page |
| Bottom left | `WAITING` | nothing is measured until a computer is connected |
| Bottom right | `[EXIT] CLOSE` | leaves KScope-PC |

![Connected](images/radio-connected.png)

`CONNECTED: CHOOSE ON THE PAGE`: the page is there, and the radio waits to be told what to scan.

### 3.2 Scanning a range

![Scanning a range](images/radio-range.png)

| Part | Example | Meaning |
|---|---|---|
| Upper number | `430.000 MHZ` | the first frequency of the sweep |
| Lower number | `TO 440.000 MHZ` | the last one |
| Bottom left | `[M] PAUSE` | `MENU` pauses the sweep, as Pause on the page |
| Bottom right | `[EXIT] STOP` | stops the sweep and leaves KScope-PC |

The levels go to the page; the radio draws no spectrum itself.

![The sweep paused](images/radio-range-paused.png)

`PAUSED`, whether it was paused on the radio or on the page. `[M] RESUME` carries on from where it stopped.

### 3.3 Scanning memory channels

![Scanning memory channels](images/radio-channels.png)

| Part | Example | Meaning |
|---|---|---|
| First line | `40 CHANNELS` | how many memory channels are in this scan |
| Second line | `LIST 1 ROAD` | the group chosen on the page: a scan list with its name, or All |
| Bar | | how far the scan is through the channels |

### 3.4 Listening

![Stopped on a signal](images/radio-listen.png)

| Part | Example | Meaning |
|---|---|---|
| Top middle | `LISTEN` | a signal went over the threshold and the scan stopped on it. It goes on by itself after the signal ends (Carry on, on the page) |
| Number | `433.500` | the frequency being heard |
| Left under it | `KARDZHALI` | the channel's name, when the scan stopped on a memory channel |
| Right under it | `-72 DBM` and the bar | the level of the signal |
| Bottom row | `[M] CONTINUE` `[F] SKIP` `[EXIT] STOP` | continue scanning now; continue and leave this frequency out; stop and leave |

![Listening where the page said](images/radio-stay.png)

`STAY`: the frequency was chosen on the page (a click on the spectrum, on a channel, in Activity). The radio stays on it, signal or not.

### 3.5 Listening with the sound on the computer

![The sound on the computer](images/radio-listen-usb.png)

With **Audio Out: Computer** on the page the radio's speaker is quiet, and the screen is drawn once and then stands still: no level and no bar (they are on the page). The keys work as always.

### 3.6 A broadcast FM station

![An FM station beside the sweep](images/radio-fm.png)

| Part | Example | Meaning |
|---|---|---|
| Middle line | `FM 105.400 ON FM CHIP` | a station clicked on the page plays on the radio's own FM receiver chip, while the sweep goes on |
| Bottom left | `[M] FM OFF` | `MENU` turns the station off, and it stays off: the page puts no station on the FM receiver by itself until you click one or press Start. After that the row says `PAUSE` again |

![The FM station, the sweep paused](images/radio-fm-paused.png)

`PAUSED` here comes from the page: in its Audio view the sweep stands for a cleaner sound (section 6).

## 4. Keys

On the radio:

| Key | Waiting, connected | Scanning | Listening | An FM station plays |
|---|---|---|---|---|
| `MENU` | - | pause / resume | continue scanning | the station off |
| `F` | - | - | skip: continue, and leave this frequency out | - |
| `EXIT` | leave KScope-PC | stop and leave | stop and leave | the station off, and leave |

The other keys and the PTT do nothing while KScope-PC runs.

On the page:

| Key | What it does |
|---|---|
| `Space` | Start / Pause / Resume |
| `←` `→` | move the view a quarter; in Frequency: tune a step |
| `↑` `↓` | the threshold 1 dB; with `Shift` 5 dB |
| `Esc` | close the help or the menu |

The mouse is in section 5.7.

## 5. The page

- **The top bar:** the page's version beside its name, the connection, Connect / Disconnect, the demo radio; at the right **the radio's battery** (below), Audio Out (with Computer also the data rate, REC and the volume), the guide (the book; on a phone under 385 px it is only in the settings) and the settings (⚙).
- **The radio's battery**, `73 % · 7.95 V`, once a second (radio app 1.0.2; with an older one it is not there). Amber from 20 %, red from 5 % with a notice that stays till you close it: **while an app runs, the firmware gives no warning of its own**, and a computer's USB port may charge less than the radio uses. The per cent is the radio's own, as on its screen, by the battery type in its menu (`BatTyp`): if the volts are right and the per cent is not, look there.
- `Radio App 1.0.1 · 1.0.2 available`: the radio's app works, and the page carries a newer one (⚙, Download the radio app). A click on `1.0.2 available` opens the latest release.
- **Left:** the Spectrum card - the spectrum over the waterfall - and Activity under it.
- **Right:** the top card (what the radio does now), then Scan, Receiver and Threshold.
- On a narrow screen everything is one column. Drag a line between two panes to size them; click a card's title to fold it.
- A **?** beside a control explains it. The **?** over the picture lists the mouse and the keys.
- **The guide** (the book in the top bar, or the last row of the settings): the page and the radio explained simply, in 18 subjects - getting started, scanning a range and channels, the threshold, listening, the sound on the computer, the keys, tips, the settings, help, and the words you will meet. Search finds a word in all of them. It opens at the subject read last; Esc, its X or a click outside closes it. It is in English (the page's font has no Cyrillic); this manual is the full text, also in Bulgarian.

### 5.1 The top card

| Part | Example | Meaning |
|---|---|---|
| Big number | `433.500 MHz` `KARDZHALI` | what the radio listens to, with the channel's name; or the range being scanned |
| Word at the right | `RUNNING`, `WARM-UP`, `STOPPED`, `LISTENING`, `FM`, `PAUSED`, `NOT RUNNING` | what goes on: scanning; measuring the noise after a Start; stopped on a signal; listening where you said; an FM station plays |
| Level bar | a mark at `noise`, a scale `+10 +20 ...` | the level while it listens, and how far it stands over the noise |
| Line under it | `AM · Auto` `-91 dBm · +32 dB · back to the sweep when it ends` | the mode it listens in: `AM · Auto` or `FM · Auto` is what Mode Auto took, `AM`, `FM` or `USB` alone is chosen by hand; the level, the level over the noise, what happens next; the sub-tone (CTCSS / DCS) when there is one |
| **Squelch** | Auto, Open, Off | Auto: sound only on a signal over the threshold. Open: always, noise too. Off: silent. For the radio's speaker with Audio Out: Radio, for the computer's sound with Computer |
| **Continue** | | while it listens: go on scanning now |
| **Skip** | | go on, and leave this frequency out. Skipped frequencies are listed under the buttons (× takes one back) and are kept |
| **Start / Pause / Resume** | | starts the scan chosen in the Scan card; pauses and resumes it |

### 5.2 Scan: Range

| Item | Example | Meaning |
|---|---|---|
| **Range** | From `430.000` To `440.000` | the two ends, or Center ± width. Type any frequency |
| **Bands** | `70 cm`, `2 m`, `Air`, `PMR`, `FM bc` | common ranges in one click |
| **Points** | `512` | how many points, 16 - 1024; the step follows from the width |
| **Step** | `25k` | or the step itself, 2.5 kHz - 1 MHz. **8.33k** is the airband's channel spacing, 25/3 kHz exact (Air sets it; Points never picks it; it needs radio app 1.0.1) |
| **Speed** | Fast, Normal, Precise | how long the radio waits on a point before it reads: none, 1 ms, 5 ms. Faster sweeps read lower (section 9) |

On the spectrum: the line of the last sweep, a peak hold, the dashed threshold line, and the names of your memory channels over their frequencies.

### 5.3 Scan: Channels

![The page: channels](images/kscope-channels.png)

The radio's memory channels and scan lists, read from the radio. A bar and a waterfall column for each selected channel.

| Item | Example | Meaning |
|---|---|---|
| **Groups** | All, VHF, UHF, `List 1 · ROAD`, Marked | which channels the list shows; **Only these** ticks just that group |
| Tick | | the channel is in the scan |
| Star | | marks the channel in the picture; the marked ones are the group Marked |
| **▶** | | listen on that channel |
| **Speed** | Fast | as for a range |
| Marks over the bars | | each channel's own threshold (with "A threshold per channel") |

The radio sweeps every channel you tick - all 1024 of its memory if you like: first those on its VHF input (under 280 MHz) by number, then those on its UHF input by number, reading each one's frequency from its memory as it goes. So the receiver changes band only twice a sweep, and each level is read settled. In the picture they stand by frequency or by memory number (⚙ Channels by). The numbers under the waterfall say how fast it goes, as measured.

### 5.4 Scan: Frequency

Listens on one frequency you type; − and + tune a step; the spectrum around it is drawn. The last frequencies used are one click away.

### 5.5 Threshold, and what happens on a signal

| Item | Example | Meaning |
|---|---|---|
| **Auto / Manual** | Auto | Auto: the threshold follows the noise. Manual: where you set it - typed, the dashed line dragged, `↑` `↓`. Every Start goes back to Auto |
| **Margin** | `+15` | Auto: how far over the noise the threshold sits |
| **A threshold per channel** | on | channels: each channel's threshold comes from its own noise. Off: one line for all |
| **Ignore channels noisy from the start** | on | channels: what is loud from the first sweeps is that channel's noise and does not stop the scan. A station that is already on the air when the scan starts is taken for noise too, for as long as it stays on |
| **On a signal** | Listen, Note it, Ignore | Listen: stop, play it, carry on after it ends. Note it: only a row in Activity |
| **Carry on** | `2 s` | how long after the signal ends the radio goes back to the scan; at the end of the slider: never (it waits for Continue) |
| **Warm-up** | `2 sweeps` | a range: sweeps that only measure after a Start, before the radio may stop |

After a Start the top card says `WARM-UP` and counts down: the noise is measured first, so that nothing stops the scan by mistake.

### 5.6 Receiver

| Item | Choices | Meaning |
|---|---|---|
| **Mode** | Auto, FM, AM, USB | Auto is AM in the airband (108 - 137 MHz), FM elsewhere: where you listen and, from radio app 1.0.1, where the sweep stops by itself |
| **Filter** | Auto, VFO, 25k, 12.5k, 6.25k | the receiver's channel filter. Auto: wide for a range with steps of 15 kHz and more, the VFO's otherwise |
| **Gain** | Auto, Max, High, Mid, Low | Auto is the radio's AGC; a fixed step down helps with strong signals near by |

### 5.7 The mouse

| Where | Do | Result |
|---|---|---|
| Spectrum, a bar | point at it | the frequency, the channel's name and number (`Ch 10`: as `CH-0010` on the radio), the level, where it stops |
| Spectrum | click | listen there |
| Spectrum | drag across | zoom into it |
| Spectrum | wheel | zoom in and out around the pointer |
| Spectrum | right click | center the range there |
| Spectrum | drag the dashed line | the threshold (Manual) |
| ↶ ↷ | click | undo / redo a zoom |
| A bar, the waterfall | click | listen there |
| The dBm scale at the left | wheel, drag | stretch it, move it |
| The dBm scale | double click | automatic again |
| Contrast, under the waterfall | drag | how many dB the colours cover; double click: as it was |

Under the waterfall at the right: the sweep's numbers as measured - points, seconds a sweep, sweeps a second.

### 5.8 Broadcast FM

Choose **FM bc** in Bands and click a station. **Listen on** chooses the receiver: **FM**, the radio's FM receiver chip (wide FM; the sweep goes on beside it), or **Main**, the main receiver (narrow, as it measures; the sweep stops there). **FM stations** are the ones saved in the radio: ▶ plays one, **+ Add playing** adds the one that plays, **Save to radio** writes the list.

### 5.9 Activity, Skipped, Saved

- **Activity:** what the radio listened to or noted - when, the frequency, the strongest level, how long. What plays now is the top row. A click on a frequency goes there. Its rows are not kept when the page closes; ⚙ exports them as CSV.
- **Skipped:** the scan goes past them. Kept until you clear them; × takes one back, a click listens there.
- **Saved** (at the end of the Scan card): set-ups with a name - what is scanned and how (Speed, Receiver, Threshold, On a signal). A click brings one back. Up to 12.

## 6. The sound on the computer

The radio does not send its sound over USB by itself. KScope-PC does, over the same cable as everything else: no audio cable is needed.

![The Audio view: an FM station's sound, its spectrum and waterfall](images/kscope-audio.png)

| Audio Out | The radio's speaker | The computer |
|---|---|---|
| **Radio** | plays | silent |
| **Computer** | silent | plays what the radio hears - while it listens, and while an FM station plays |
| **Mute** | silent | silent |

Audio Out is not kept between visits: a browser may play sound only after a click.

With **Computer**, in the top bar:

| Part | Example | Meaning |
|---|---|---|
| Plug | `66.1 kB/s` | the data rate; amber with a count when something was lost; `no sound now` between stops |
| **REC** | `REC 0:12` | records what comes from the radio as a WAV file, as it came: the volume, the voice filter and the squelch do not change a recording |
| Speaker | a slider | the volume |

The **Spectrum card** then has **RF | Audio**. Audio shows the sound's own spectrum, from 0 to half the rate, and a waterfall of the last 18 seconds. The waterfall keeps time: while no sound comes its rows are empty, so a silence is a dark band.

In ⚙, under **USB audio**:

| Item | Choices | Meaning |
|---|---|---|
| **Path** | STD, RAW | STD (standard): the sound as the radio's speaker gets it. RAW: straight from the receiver, before the radio's audio filter - brighter, noisier, and what a decoder wants. RAW is for the main receiver in FM; an FM station is always STD |
| **Rate** | 9.6k, 19.2k, 38.4k | samples a second: 9.6k is enough for speech, 38.4k carries the whole sound, music too. 16, 33 or 66 kB/s over USB |
| **Voice filter** | on / off | the computer plays only 200 - 3400 Hz, where speech is. It stands aside for an FM station |
| **Pause sweep for FM in Audio** | on / off | while the card shows Audio and an FM station plays, the sweep stands: the sweeping is heard as a faint noise under the station |

Under them are the numbers of the stream: the rate as measured, what was lost, the radio's and the computer's buffers.

## 7. Settings and what is saved

The ⚙ at the right end of the top bar:

| Item | Meaning |
|---|---|
| **Start on connect** | when the radio connects, the scan starts by itself: what was scanned last, or the default range the first time |
| **Top card always visible** | the top card stays in view and only the cards under it scroll |
| **Auto waterfall colours** | the colours follow the noise floor of each sweep |
| **Smooth animation** | a fading signal glides down instead of jumping, and the sound's line fades out when the sound stops. Off is lighter on a slow computer or a phone |
| **Channels by** | where the channels stand in the picture and the list: by frequency or by memory number |
| **Trace** | how the spectrum line and the bars are drawn. Live: each sweep as it is. Average: the noise a steady line, weak lasting signals stand out. F4HWN: as the radio's own spectrum. The waterfall, the threshold and the stops always use the real readings |
| **USB audio** | section 6 |
| **Export the activity (CSV)** | the Activity list as a file |
| **Export the settings**, **Import settings** | everything that is kept, as a file, and back from one |
| **Reset the pane sizes** | the panes as they were |
| **Download the radio app** | `KScope-PC.app`, the radio app that goes with this page (its version at the right); kept with the page, so it downloads with no internet too |
| **The KScope guide** | the guide, as the book in the top bar (section 5) |
| The bottom line | the page's version and, with a radio, the app's; **Releases** opens the latest release on GitHub; **GitHub** |

**Kept** in this browser, on this computer, and nowhere else: every choice above and in the cards, the range, the selected and the marked channels, the skipped frequencies, a Manual threshold, the saved set-ups, the pane sizes and the folded cards. **Not kept:** Activity's rows, the zoom, Audio Out, RF / Audio. Nothing is saved on the radio, except the FM stations when you press Save to radio.

The defaults, for a new visitor:

| Where | Item | Default |
|---|---|---|
| ⚙ | Start on connect, Top card always visible, Auto waterfall colours, Smooth animation | on |
| ⚙ | Channels by · Trace | Frequency · Live |
| ⚙ USB audio | Path · Rate | RAW · 38.4k |
| ⚙ USB audio | Voice filter, Pause sweep for FM in Audio | on |
| Top bar | Audio Out · the volume | Radio · the middle |
| Top card | Squelch | Auto |
| Scan | what | Range, 430.000 - 440.000 MHz |
| Scan, Range | Points · Speed | 512 (a 25 kHz step: 401 points) · Fast |
| Scan, Channels | group · Speed | All · Fast |
| Receiver | Mode, Filter, Gain | Auto |
| Broadcast FM | Listen on | FM |
| Threshold | Auto / Manual · Margin | Auto · +15 dB |
| Threshold | A threshold per channel, Ignore channels noisy from the start | on |
| Threshold | On a signal · Carry on · Warm-up | Listen · 2 s · 2 sweeps |

## 8. How it works

**A sweep.** For each point the app tunes the receiver, waits (the Speed), lets the receiver settle, reads the level and sends it. A range is a first frequency, a step and a count; a channel list is the memory channels themselves, read on their receive frequencies. The receiver's two inputs (under and over 280 MHz) are switched as needed, so a range or a list can be in any band, whatever the VFO is on.

**The picture.** The page draws each sweep as it comes: the line, the bars, a new row of the waterfall. The radio sends levels, not samples of the band: every point is the level in the receiver's channel filter at that frequency.

**The threshold.** With Auto the page takes the noise of each sweep - the level a quarter of the points are under - and puts the threshold Margin over it. For channels each channel has its own noise and its own threshold; the page sends them to the radio.

**A stop and its end.** The radio itself stops when a point is over its threshold, and listens. A sweep reads lower than listening does (section 9), so at a Start the page measures that difference in a second of silence and tells the radio; while it listens the radio compares the level with the threshold plus that difference, and goes back to the scan when the level has been under it for the time of Carry on.

**The sound.** While it listens, or while an FM station plays, the app samples the radio's audio line 9600, 19200 or 38400 times a second and sends the samples between its other frames. The page plays them, a moment (0.15 s) behind, and keeps count: nothing is lost unnoticed. Nothing starts or stops at once: the sound fades in and out in a fiftieth of a second - when it starts and ends, when the squelch opens, when the radio goes from its FM receiver to the main receiver or the other way, and when you choose Radio or Mute. The memory the app uses for this is the one the screen is drawn from, which is why the radio's screen stands still meanwhile.

**The FM receiver.** Broadcast FM is played by the radio's second receiver chip, the one of its FM radio, so it plays in wide FM while the main receiver goes on sweeping.

**No internet, no account.** The page talks only to the radio, through the browser's Web Serial. Its files are kept by the browser (a service worker): the network first, so a new version shows at once, and what was kept when there is no network - or when the network has not answered in 3 seconds (a Wi-Fi with no internet behind it, a weak signal). **A tab in the background** keeps the radio going: the page answers each frame the radio sends, and its regular "I am here" comes from a worker, which the browser does not slow down.

Measured on a UV-K1 (yours may differ a little):

| Scan | Speed | A sweep takes |
|---|---|---|
| 123 memory channels | Fast | 0.5 s |
| 123 memory channels | Normal | 0.6 s |
| A range of 131 points, 100 kHz steps | Fast | 0.5 s |
| A range of 261 points | Precise | 3.2 s |

## 9. Levels and accuracy

1. **The radio's dBm are not calibrated.** They are the receiver chip's own reading with the firmware's correction. Use them to compare, not as a measurement.
2. **A sweep reads lower than listening**, because the level is still rising when it is read, soon after tuning. Measured on a UV-K1:

   | Speed | Waits on a point | Reads lower than listening by about |
   |---|---|---|
   | Fast | - | 25 dB |
   | Normal | 1 ms | 17 dB |
   | Precise | 5 ms | 5 - 6 dB |

   So the numbers on the spectrum depend on Speed, and weak stations are easier to catch at Precise.
3. **The level over the noise does not depend on any of that.** While it listens the top card shows how many dB the signal stands over the noise the radio reads there: that is the number to trust.

Tip: if a band is full of false signals from a strong transmitter near by, a fixed Gain step (High, Mid, Low) cleans it up more than any threshold.

## 10. How to scan: situation by situation

**1. A first look, with no radio.** Try without a radio: a made-up radio with a few stations, some steady, some that come and go. Everything works as with a radio.

**2. Watching a band.** Scan: Range, a band from Bands, On a signal: **Note it**. Nothing stops; Activity fills with what went over the threshold. Zoom with the mouse into what interests you.

**3. Scanning your memory channels.** Scan: Channels, a group, Start. The defaults are made for this: Fast, each channel its own threshold, Listen, Carry on 2 s.

**4. A channel that is always noisy.** With "Ignore channels noisy from the start" (the default) it does not stop the scan: its threshold sits over its own noise. A channel that turns noisy later: press **Skip** once while it listens there.

**5. A station that is already on the air when you press Start.** With the same setting it is taken for that channel's noise, and the scan does not stop on it while it stays on. When it goes quiet the channel's threshold comes down again - at once to 25 dB over the channel's noise at most, then slowly - so its next transmission stops the scan if it is strong. To stop on it from the first moment: untick "Ignore channels noisy from the start", or press Start again when the channel is quiet.

**6. Weak signals.** Speed **Precise**, Margin **+6** or **+10**, and if needed a Manual threshold (drag the dashed line). A narrower Filter lowers the noise.

**7. Strong signals near by.** Gain **High**, **Mid** or **Low**; raise Margin.

**8. The airband.** Bands: **Air** (it sets the step 8.33k: each point is one airband channel). Mode Auto listens in AM there, also when the sweep stops on a station by itself (radio app 1.0.1).

**9. Listening at the computer.** Audio Out: **Computer**, Squelch Auto. **REC** for a recording; RF | **Audio** to see the sound.

**10. Broadcast FM beside a scan.** Bands: **FM bc**, click a station, Listen on **FM**. With Computer and the Audio view the sweep stands meanwhile, for a clean sound.

**11. No internet where you are going.** Open the page once at home (or install it). There its address opens with no internet. Or carry the one file `kscope-page-vX.html`.

**12. A phone.** Android, Chrome 148 or newer, the USB-C to USB-A cable through a USB-C to USB-A adapter (OTG) on the phone (a USB-C to USB-C cable may not work on a phone). Everything is in one column; Smooth animation off makes it lighter.

| Situation | What to expect | What to do |
|---|---|---|
| Watching a band | nothing stops, Activity fills | Range, Note it |
| Memory channels | stops on what comes up, carries on 2 s after | Channels, the defaults |
| A noisy channel | it is ignored | nothing; Skip for one that turns noisy later |
| A station on the air at Start | ignored while it stays on | untick "Ignore channels noisy from the start", or Start again |
| Weak signals | missed at Fast | Precise, Margin +6 |
| Strong signals near by | false signals across the band | a fixed Gain step |
| The sound on the computer | the radio silent, the computer plays | Audio Out: Computer |
| No internet | the page opens from what the browser kept | open it once before, or install it |

## 11. Limits

- **It looks like an SDR; it is not one.** The radio sends signal levels point by point, not I/Q samples: the spectrum is not a wide band seen at once, and one frequency is heard at a time.
- The receiver tunes 18 - 630 MHz and 840 - 1300 MHz.
- The radio's dBm are not calibrated, and a sweep reads lower than listening (section 9).
- KScope never transmits; the PTT does nothing while KScope-PC runs.
- While KScope-PC runs it owns the radio's USB port: UV Studio cannot use it meanwhile.
- RAW is for the main receiver in FM only.
- With the sound on the computer the radio's screen stands still.
- The channels of a saved set-up are memory numbers: on another radio they are other channels.
- A strong transmitter close to the cable can make the radio drop off the USB.
- What you may receive, and what you may do with what you hear, depends on your country's law.

## 12. Troubleshooting

| You see | Likely | Do |
|---|---|---|
| No port to choose, or it will not open | another program holds the port; a cable without data lines; the two-pin programming cable (K1) instead of USB-C; a USB-C to USB-C cable on a phone; a browser without Web Serial | close UV Studio; a USB-C to USB-A data cable in the radio's USB-C port; Chrome or Edge |
| `Radio App ...: update it` in the top bar | the app on the radio is older than the page needs | put the page's `KScope-PC.app` on the radio (⚙ > Download the radio app) |
| `Radio App ... · ... available` in the top bar | it works, but the page carries a newer radio app | put it on the radio when you can (⚙ > Download the radio app) |
| No battery in the top bar | a radio app before 1.0.2 | the same |
| `Radio App ...: newer than this page` in the top bar | the app on the radio is for a newer page (another first number) | open the page again with internet for the newest one, or put this page's app on the radio |
| Connected, but nothing moves | the scan is paused, or the app was closed | Start on the page; `MENU` on the radio if it says `PAUSED`; start KScope-PC again |
| The scan stops on noise all the time | the threshold is too close to the noise | Margin up; keep the two channel ticks on; Skip that frequency |
| It never stops on a weak station | the sweep reads it under the threshold | Margin down, Speed Precise, or a Manual threshold |
| It does not stop on a station that was on at Start | "Ignore channels noisy from the start" took it for the channel's noise (the mark over its bar is the channel's threshold) | untick it, or Start again when the channel is quiet |
| The sound crackles, or `lost` grows | the computer or the cable does not keep up | Rate 19.2k; close heavy tabs; another USB port or cable |
| A faint noise under an FM station | the sweep is heard | the Audio view with "Pause sweep for FM in Audio", or Pause |
| Two apps in the radio's list, KScope and KScope-PC | the old one was installed under the old name | delete it |
| The page does not look new after an update | the browser still shows what it kept | reload once with internet |

## 13. Testing without a radio

**Try without a radio** on the page is a made-up radio that answers as the app does: enough to learn the page.

The real app can be run in the [UV-K1 app bench](https://github.com/dobrishinov/uvk1-app-bench), an emulator of the radio. With the bench next to this repository:

- `bash app/build.sh` - builds `app/KScope-PC.app`
- `WEB=../uvk1-app-bench/web node tests/test_kscope.js` - the app, driven over its serial port as the page drives it
- `WEB=../uvk1-app-bench/web node tests/test_audio.js` - the app's sound over USB
- `python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web` - the page and the real app together, in a browser
- `python3 tests/e2e_page.py` - the page with its made-up radio, in a browser

[TESTING.md](TESTING.md) has the checklist for a real radio.

## 14. Building

The app: `bash app/build.sh` needs `arm-none-eabi-gcc` (13.2) and Python 3, and writes `app/KScope-PC.app`; the build is the same byte for byte every time. The page has no build step: `web/` is the page. `python3 tools/bundle.py web kscope-page-vX.html` makes it one file. The pictures of the radio's screens in this manual are made by `tools/doc/` from the real app in the bench. [PROTOCOL.md](PROTOCOL.md) describes what the two parts say to each other.

## 15. Versions

The page and the radio app each have a version of three numbers; the first is shared. A page 1.x works with every KScope-PC 1.x from 1.0.0 on, and says so for an older one (update it) or one for a newer page (another first number). A new page alone does not mean reinstalling the radio app; the page carries the app it was tested with (Settings, Download the radio app). 1.0.0 is the first public version; before it the page was 0.8.0 and the app 0.2.1 (and earlier two numbers: page 0.74 is 0.7.4, app 0.19 is 0.1.9). The history is in [CHANGELOG.md](../CHANGELOG.md).
