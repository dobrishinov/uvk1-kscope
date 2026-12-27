# Testing KScope

## The release checklist (on a radio)

Page 1.0.2 with app KScope-PC 1.0.2 (the one the page carries: ⚙, Download the radio app; a 1.0.0 or 1.0.1 is told "1.0.2 available" and works, one before 1.0.0 gets "update it"). The steps were written with the defaults before 0.8.0: where a step names a setting, set it as the step says. About half an hour. Every step passes before a version is published; a step that
does not, written down with what was seen (the speed, the band, the level).

| # | Do | You should see |
|---|---|---|
| 1 | ⚙, **Download the radio app**; install that `KScope-PC.app` with UV Studio (delete an older `KScope` from the radio's list); close UV Studio; on the radio `F`, `7`, KScope-PC, no cable | the radio's "waiting" screen |
| 2 | Plug the USB-C to USB-A data cable into the radio's USB-C port and the computer, open the page in Chrome or Edge, **Connect radio**, choose the port | "Radio App 1.0.2" in the top bar; the radio's screen says connected; with Start on connect on (the default since 0.8.0) the scan starts by itself; Channels lists the radio's channels and its scan lists |
| 3 | Range 430 - 440 MHz, 25k, On a signal: Listen, **Start** at Speed **Fast**; then the same at **Normal** and at **Precise** | the warm-up's words, then the threshold line; it stops on a station and the speaker plays it; a few seconds after the station ends it sweeps on. With a strong station and with a weak one, at each speed |
| 4 | Click an empty place in the spectrum | the green line there; in the now card the level bar's mark stands where the level is (about +0 dB over the noise) |
| 5 | While it listens to a station: **Continue**; at the next stop **Skip**; at another stop `F` on the radio | Continue: back to the sweep. Skip and `F`: on, and never a stop there again; the frequency under Skipped (× takes it back) |
| 6 | Channels: a scan list's group, Select all, **Start** | a bar a channel with its name; after the warm-up a small mark on each bar (its own threshold); it stops only on a channel over its mark; the radio shows the channel's name |
| 7 | Two channels with one frequency (if you have them): click one bar, then the other | it listens to the one clicked: its name in the now card and on the radio |
| 8 | A star on two channels; the group **Marked**; ⚙ Channels by: **Number** | the two in coral in the picture and the list; Marked shows only them; the bars stand by memory number |
| 9 | Frequency: type 145.500, **Listen**; − and +; a Recent one | the radio on it and staying; the spectrum around it; a step down and up; the recent one in one click |
| 10 | Band **FM bc** (the step goes to 100k), Start, click a station; then Start again | the station plays on the FM receiver, and goes on playing through the Start |
| 11 | While a range scans: Receiver Mode, then Filter, then Gain | a new warm-up after each; it still stops and carries on |
| 12 | VFO on 70 cm, scan the 2 m band (and the other way round); then `EXIT` on the radio | stations in both; the page's panel says KScope is not running; the radio receives as before |
| 13 | `MENU` on the radio while it scans, and again | Paused on the radio and on the page (the now card's line stands still); then it scans on |
| 14 | Pull the cable while it scans; plug it in again | the page says the radio is gone; the radio shows "waiting" after about 5 s; plugged in, the page takes the port again and the scan goes on |
| 15 | **Save this set-up**, change the range and the speed, click the saved one; reload the page | what was saved is back in one click; after the reload the same range, step, speed and marked channels |
| 16 | ⚙ **Export settings**; in another browser profile ⚙ **Import settings** | the page asks first, then loads again with the same settings, marks and set-ups |
| 17 | Leave Channels scanning for an hour with Activity open | still sweeping; Activity's rows have sensible times and levels; no message of an error |
| 18 | A phone (Android, Chrome 148 or newer), optional: connect, start a range, tap the spectrum | one column, nothing off the side; a tap listens there |

### The sound on the computer (written for app 0.19 and 0.20; the same with 1.0.0)

Tried by the owner with page 0.68 on 6 December 2026: A1 - A8 as written, but the radio's screen (he saw the usual screens, not the
USB AUDIO line, and prefers it so) and the buffer (up to 184 of 446 at 38.4 kHz). With page 0.69 the place of things changed: **Audio Out**
is in the top bar, the settings and the numbers are in ⚙ under USB audio. New to try: A9 - A11 (page 0.69), A12 - A15 (page 0.70, app 0.20), A16 - A17 (page 0.71), A18 - A20 (page 0.72), A21 (page 0.73).

| # | Do | You should hear and see |
|---|---|---|
| A1 | Steps 1 - 6 above with app 0.19 and Audio Out: Radio | everything as with 0.18. The waiting and the connected screens look as before |
| A2 | Listen to a station (a click), then Audio Out: **Computer** | the station on the computer's speakers within a second, the radio's speaker silent; the radio's screen stands still (the owner's radio shows its usual screen); the chip beside Audio Out: about 33 kB/s, green (nothing lost) |
| A3 | Rate 9.6k, then 38.4k; Path RAW, then STD | the sound goes on after a short break each time; 16.5 and 66 kB/s; RAW brighter and noisier (or the same); nothing lost at 9.6k and 19.2k |
| A4 | Continue (back to the sweep), let it stop on a station again | silence while it sweeps (the chip: "no sound now"), the station when it stops; the radio's screen right for each |
| A5 | Band FM bc, Start, click a station (the FM receiver), Audio Out: Computer; Speed Fast, Normal, Precise | the station on the computer while the sweep goes on; the chip stays green or its "lost" stays small; Radio buffer in ⚙ (USB audio) stays well under 446 |
| A6 | Audio Out: Mute while the FM receiver plays; then Radio | silence everywhere; then the radio's speaker again |
| A7 | Leave it streaming until the radio's backlight goes off; press a key | the sound goes on (any noise at that moment?); the screen comes back right |
| A8 | Half an hour of Audio Out: Computer on a busy channel | still playing, in step (no growing delay), "lost" small; the radio answers Continue and Skip; EXIT ends KScope and the radio is as before (its battery shown right) |
| A9 | With Audio Out on Computer: pull the cable, plug it in; then Disconnect and Connect | the sound comes back on the computer by itself within a few seconds each time (the radio's speaker silent); the kB/s chip runs again |
| A10 | ⚙ USB audio: Voice filter off and on while a station talks | on: less hiss, the voice as clear; the FM radio sounds the same either way |
| A11 | The recording button beside the volume, half a minute, again | a WAV file is saved; it plays in any player and sounds as it did |
| A12 | Audio Out: Computer, Squelch Auto, a channel with pauses (stays until you press) | the station plays; in the pauses the computer is silent (no hiss) and a word's start is whole; Open: the hiss is back; Off: nothing; the FM radio plays whatever the Squelch says |
| A13 | Spectrum card: **Audio** (beside the title) while a station talks, then while the FM radio plays | the sound's spectrum (speech under 3 - 4 kHz, music wider) and its waterfall; the scale on the left dragged and stretched; RF brings the band back; with Audio Out on Radio the choice is pale |
| A14 | The pointer on the dBm scale where the threshold line meets it; drag | a hint (drag, wheel, double click); the scale moves, the threshold does not; inside the picture the line is dragged as before |
| A15 | **App 0.20.** Audio Out: Computer, band FM bc, Start; click a station; Stop; again. Then the same with Mute, and with Radio | Computer and Mute: nothing from the radio's speaker when the FM radio starts (0.19: a short burst); Radio: it plays on the radio. The radio's screens as usual; while it listens with the sound on the computer the level line is not drawn |
| A16 | Audio Out: Computer while a scan runs. On the radio: EXIT, then KScope again (F, 7) | the scan comes back by itself and nothing is heard from the radio's speaker (0.70: some seconds of it); the sound is on the computer again at the next station |
| A17 | With Computer: stay on RF for ten seconds of a station, then Audio. With Audio Out: Radio: the pointer on Audio | the sound's waterfall is already there, ten seconds deep; on Radio, Audio is pale and its tip says "disabled" and why |
| A18 | Audio Out: Computer, a scan running, **Pause**. On the radio: EXIT, then KScope again. On the page: Start | nothing from the radio's speaker (0.71: some seconds of it); the sound is on the computer at the next station |
| A19 | Computer, Squelch Auto: click a frequency with no signal (silence), then Continue | still silence (0.71: the noise for a part of a second) |
| A20 | Band FM bc, a station on the FM radio, Computer; the Spectrum card: Audio, then RF. Then the same with ⚙ Pause sweep for FM in Audio unticked | Audio: the sweep stands (the top card and the chip say so, the radio's screen says PAUSED) and the FM radio sounds cleaner; RF: the sweep runs again by itself. Unticked: the sweep goes on under Audio |
| A21 | Look at the top bar on your own computer (its font may not be Inter), with Audio Out: Computer, and while recording | the words stand on the middle of their bubbles; the plug, REC, the speaker and the headphones read at a glance; recording: the red dot, REC and the time on one line |
| A22 | App 0.2.0 and newer: the radio's Apps list; then the band FM bc, a station on the FM radio (with the sweep running, and paused) | the app is **KScope-PC** in the list (its screen still says KSCOPE); while the station plays the key row says `[M] FM OFF`; M turns the station off and the row is PAUSE (or RESUME) again. Tried by the owner on 7 December 2026: works |
| A23 | Page 1.0.0 as a new visitor (a new browser profile, or the site's data cleared): Connect radio | the scan starts by itself (Start on connect), 430 - 440 MHz at Speed Fast; Margin +15, Carry on 2 s; in Channels: Speed Fast, both ticks under Threshold on; Audio Out: Computer plays at 38.4k RAW (⚙ USB audio says so) |
| A24 | The page on GitHub Pages in Chrome or Edge: the install button at the right end of the address bar | KScope installs: its own window, its icon (the amber trace on dark) on the desktop or in the Start menu; Connect radio works there as in the tab |
| A25 | The network off (or the cable out): open the address the radio's screen shows, and the installed KScope | both open; Try without a radio scans; with the radio connected everything works as with internet |
| A26 | ⚙, the bottom line; the top bar with the radio connected | "KScope Page 1.0.0 · Radio App 1.0.0" at the left, **Releases** (opens the latest release) and **GitHub** at the right; with Audio Out on Radio or Mute no line before the headphones, with Computer the lines part the kB/s, REC, the volume and Audio Out |
| A27 | Audio Out: Computer, the Spectrum card on Audio, a scan that stops now and then (or click a station, then Continue) | while it listens the waterfall fills from the top; between stops ("no sound now") it goes on with dark rows: what was heard slides down, a silence is a dark band, after 18 s without sound it is empty |
| A28 | Channels with more than 64 channels selected, A threshold per channel on, Start; within a second click a band (or Range, or Frequency). The browser's console open (F12) | the range scans; no error in the console (0.8.0 as first handed over: "Cannot read properties of null (reading '64')") |
| A29 | Audio Out: Computer, a scan running with nothing to hear ("no sound now" in the top bar); open ⚙ | the menu is whole and in its place; under USB audio "Data: none: the radio sends while it listens or its FM radio plays" on two lines (0.8.0 as first handed over: the menu's right half out of the window) |
| A30 | The Spectrum card on Audio, Smooth animation on; a stop ends (or Continue) | the line fades while it glides down, then the words "no sound now ..." come up; with Smooth animation off the line goes at once, as before |
| A31 | The page on your computer, and on another system if you have one (a phone, a Mac, Linux). In the browser's tools: Elements, Computed, Rendered Fonts | the same letters everywhere: "Selawik" as the rendered font (the page carries it); nothing cut, nothing out of its box; the words on the middle of their buttons and bubbles; no emoji and no sign that looks out of place (the help's arrow keys, the triangles before the channels' names are drawn). The one-file page from the disk the same |
| A32 | App 1.0.0. Audio Out: Computer, ⚙ USB audio Rate 38.4k, Bands FM bc and click a station (the FM radio plays to the computer). Click the page (not a field) and press Space 20 - 30 times, looking at the radio's screen | Pause / Resume each time; **no dots** anywhere on the radio's screen (0.2.0 left a few at random places: the owner saw them on 10 December) |
| A33 | The same, then the Spectrum card: Audio (the sweep pauses by itself), then RF (it resumes) | the radio's top row says PAUSED, then USB again (0.2.0 stayed on PAUSED) |
| A34 | The radio's own menu: a screen saver set (and a short backlight time); start KScope-PC, connect, leave it scanning | the backlight goes off after its time and stays off until a key; no saver picture in KScope-PC (0.2.0 kept the backlight on for ever with the saver set) |
| A35 | Channels: a group, Start; then Stop, another group with fewer channels, Start | the radio's screen says the new group's number of channels; the bars move only for the channels shown |
| A36 | Frequency: type an airband station you can hear (118 - 137 MHz), Listen; then the Receiver card: Mode FM, then AM, then Auto | the sound changes at once to FM (wrong for the airband) and back to AM; the radio stays on the frequency (before, nothing changed until the next tune) |
| A37 | Audio Out: Radio, Squelch Auto; Frequency: a weak station, Listen, so that its level is under the threshold (silent); drag the threshold line under the level | the radio's speaker opens; drag it over again: it closes |
| A38 | Audio Out: Computer, Rate 38.4k, headphones. Bands FM bc, click a station (the FM radio), then in the FM card Main receiver, then FM again; Space a few times; a typed frequency, ± a few times; Radio, then Computer; the volume slider moved quickly | no click or pop anywhere: each change dips softly (a fiftieth of a second) and comes back; the voice filter changes with the sound, not before it |
| A39 | Audio Out: Radio. Frequency: a station, Listen (it stays). Another tab in front, or the window minimised, for 7 minutes; then back | the radio listened all the time (its screen says STAY, not WAITING); the page shows it listening |
| A40 | Audio Out: Computer, Rate 38.4k: record 10 minutes, then stop. Chrome's task manager (Shift+Esc) meanwhile | the tab's memory grows by about 50 MB, not 200; the WAV plays, 10 minutes long |
| A41 | Audio Out: Radio. Bands FM bc, On a signal: Listen, Start: a station plays on the FM receiver. On the radio press M (the row says FM OFF) | the station stops and no other comes on by itself while the sweep goes on; a click on a station plays it again |
| A42 | The book in the top bar: the guide opens. Read a few subjects; search "squelch"; click a subject found; Esc. Open it again from the settings' last row; on a phone too | every subject readable, the search lists several subjects, it opens again at the subject read last; on the phone the subjects are a row of chips |
| A43 | With internet, open the page (or the installed KScope) once; then the network off: ⚙, **Download the radio app**; install that file with UV Studio and connect | the row says KScope-PC 1.0.0; the file downloads with no internet; the top bar says "Radio App 1.0.0"; with an older app on the radio it says "update it to 1.0.0" and Start is grey |
| A44 | Channels: **Select all** (with more than 256 channels in the radio, if you have them), Speed Fast, Start; after a minute look at the numbers under the waterfall | the top card says every channel ("N channels"); the sweep goes on with no message; a sweep takes about 4 ms a channel at Fast (about 1 s for 250); stops and Skip work on channels past the 256th |
| A45 | Channels with VHF and UHF channels mixed in the memory (as a repeater's V and U pair), **All**, Speed Fast, Start; let the warm-up end and wait a few minutes | the empty channels' bars near the noise of a range scan, not 15 - 25 dB higher; no stops of 0.4 - 2 s on nothing, and none again after Continue (the first build of 1.0.0 did this) |
| A46 | Bands: **Air**; look at Step; **Start**, Mode Auto; a tower or an aircraft you can hear (or a signal generator on 118.00833 / 136.99167 MHz) | Step 8.33k chosen by Air, "2281 points across 19 MHz"; the peak on the channel's own point (hover: 118.00833 or 136.99167, not 118.008 / 136.989) |
| A47 | The same range, Mode **Auto**, On a signal: **Listen**; let the sweep stop by itself on a station | the radio listens in AM (speech clear, not the FM noise); 145 MHz with the same Mode Auto stops in FM |
| A48 | Frequency: Step **8.33k**, type 118.004, the + and - buttons | 118.00833 up, 117.99167 down, then 118.01667, 118.025; with KScope-PC 1.0.0 on the radio 8.33k is greyed in Range's Step ("Needs Radio App 1.0.1") |
| A49 | Audio Out: Computer, Rate 38.4k, an FM station for 20 minutes or more, nothing touched | the battery in the top bar changes slowly (`73 % · 7.95 V`), the sound does not stop once, and "lost" in the top bar stays away or small (while it plays, move and zoom the plot, open another tab). Tried by the owner with the test build of this code on 23 December 2026: two hours, 7102 readings, no stop |
| A50 | EXIT, then the battery in the radio's own menu or main screen | the volts and the per cent the page showed last (within 2 %), also on a UV-K10 Pro |
| A51 | The sound on the radio's speaker (Audio Out: Radio), a scan for some minutes | the battery at the top right of the radio's screen follows, too |
| A52 | An older KScope-PC (1.0.1) with this page | "Radio App 1.0.1 · 1.0.2 available", one note, everything works, no battery in the bar. Unplug and plug the radio, open the app again: the note again, with no reload. EXIT and start 1.0.2: "Radio App 1.0.2 · connected" by itself |
| A53 | Mode Auto: listen on an airband channel and on a 2 m one; then Mode AM, FM, USB | `AM · Auto`, `FM · Auto`; then `AM`, `FM`, `USB` before the level in the top card |
| A54 | Channels: the pointer over a bar | the channel's number after its name (`Ch 10`), the same as `CH-0010` on the radio and as in your programming software |
| A55 | The radio's screen: waiting, connected, scanning, MENU (paused), listening | `KSCOPE 1.0.2` at the top left; the word beside it and the battery stand apart |
| A56 | Audio Out: Computer, an FM station on Main, then FM, then Main, ten times; the same with Audio Out: Radio | each change is a short silence, then the station: no hiss or click before it |

With F4HWN v8 and on a UV-K10 Pro (experimental): rows 1 - 3, A49 - A51 and A56, and what was seen written down with the radio and the firmware.

Without a radio first: the tests below, and the page's **Try without a radio**.

## By version: what was tried when

The rows below were written version by version, and stay as the record of what each change was tried with.

## On a radio

### 1. The speed of the channels

0.6 reads the channels once and sweeps them sorted by frequency. With the same channels as before, **Speed: Fast**, **Then: Ignore** (so it never stops), note the number at the top right after 20-30 s ("N channels · ... · **y sweeps/s**") and compare it with 0.5's 2.1-2.2 sweeps/s (123 channels). Normal adds 1 ms a channel.

### 2. The rest, in a few minutes

| What | How | What you should see |
|---|---|---|
| Screens | Start KScope with no cable; connect; start a range; M; start channels; let it stop | waiting / connected / the two ends of the range / PAUSED / "N CHANNELS", the group, the bar moving / the frequency, the channel's name, the level |
| Backlight | leave the radio alone, let it stop on a signal | the screen goes dark after the radio's own backlight time, also when it stops; any key lights it |
| Any band | VFO on 70 cm, scan 2 m (and the other way round) | stations in both; when KScope ends, the radio receives as before |
| Interlaced sweep | 430 - 440 MHz with 512 or 1024 points | the whole range shows at once, then fills in |
| Zoom | drag across a station on the spectrum; ⟲ back; the wheel; right click | the range narrows to what you marked, back returns, the wheel zooms, right click centers |
| Center ± width | Set by: Centre, a centre, ± 3.2 | a dashed line in the middle on the centre frequency |
| Auto threshold | Start; then drag the line; then Start again | first "measuring the noise", then the line 10 dB over the noise; dragging makes it Manual; Start goes back to Auto |
| Squelch | click a frequency with a repeater, wait between transmissions | the speaker only on its transmissions; Squelch: open keeps it open |
| No click | click from one frequency to another while it listens; let it stop and carry on | no click from the speaker when it moves |
| Channels' own thresholds | Channels, Auto, Listen, Start; watch the bars | after 3 sweeps a small amber mark on each bar (its own threshold); it stops only on a channel over its mark, not at once on a noisy one |
| Skip | listen to something, press Skip this (or F on the radio) | it carries on and never stops there again; the page lists it under "Skipped" (× to undo, clear) |
| Pulled cable | while it scans, pull the USB cable | after about 5 s the radio shows "waiting"; plug in, Connect radio again |
| Carry on | the slider at 0.2 s, then 10 s | it goes back to the sweep that soon after a station ends |
| 0.14: FM then channels (the app) | install KScope-0.14.app; play an FM station; start Channels | the FM chip goes off and the radio stops on channels (the app does it now, not only the page) |
| 0.22: Range | the two boxes; switch to Center ± width; type 5 in the width, 446.00625 in the center; a band button | the range first, large; 5.000 after leaving the box, 446.00625 kept; the band fills the boxes |
| 0.22: Skipped | Skip two or three stations | the Skipped card right under the now card, chips as Recent: a click listens there, × stops skipping it, Clear |
| 0.22: the window | open the page on your laptop and on the big screen; resize the window | no page scroll: picture and Activity fill the left; the now card stays on top of the controls while they scroll |
| 0.22: the now card | start a range, let it stop on a station, Continue; play an FM station | Start / Pause at the bottom, always in the same place; the frequency, name, tone, level, Squelch, Continue / Skip; the FM station the same way with Prev / Stop / Next; Scan under it does not jump |
| 0.22: narrowest | drag the controls to their narrowest | nothing runs out of a card (Gain, Points, the Receiver switch) |
| 0.65 - 0.67: the code and the tests tidied | everything as with 0.64: connect, a range, channels, a stop and its end, the FM receiver, the saved set-ups | nothing looks or acts differently from 0.64 (version 2); if something does, go back to version 2 and say what |
| 0.60: Marked, contrast, set-ups, the file | star three channels, the group Marked, Only these; move Contrast while a range runs; save a range and a channel set-up, click each while idle and while scanning; ⚙ Export the settings, change things, Import the file; choose FM bc, reload | the group with only the starred; weak signals brighter to the right; each set-up back in one click (while scanning it starts); after Import the page as it was at Export; FM bc still at 100k after the reload |
| 0.59: by number, F4HWN's trace | a channel scan; ⚙ Channels by Number, then Frequency; click a bar and a waterfall column in each; ⚙ Trace F4HWN in a range with a station over the threshold | the bars, columns and list by memory number, the sweep not started again, each click on the channel under the pointer; the trace light and see-through, orange over the threshold |
| 0.58: over the noise, the third list | a channel scan, let it stop on a station, then click an empty channel, then another; two memory channels on one frequency: click each; a star on two channels; a channel's play button; the FM bc band with Points 128; ⚙ Trace F4HWN with channels | the now card: the mark on the bar where an empty channel reads, "+N dB" small on an empty channel and large on a station; the bar of the channel left goes back down; each of the two channels listened to by its own name; the marks pink; the play button keeps the channels' picture; step 100k; the bars as in Live |
| 0.57: the second UI list | broadcast FM with Listen on Main; Channels: search "145", Select / Unselect, a flag on two channels, Start; rest the pointer on a bar and on a waterfall column; a list of 100+ channels; export the CSV; Ctrl + on a computer | Listen on stays on top; the buttons on one row, the count whole; a blue pointer and name on the flagged channels; the bar and the column outlined and the card's numbers moving; names every few channels; the page zooms |
| 0.56: the UI list | broadcast FM, Listen on Main; Trace F4HWN, drag the dBm scale, then Live; look at the buttons' words; Channels: a group, None, Select all | Squelch shown with Main; the scale set again for Live; the words on the buttons' middle; "N of M here · K ticked in all" |
| App 0.18 + page 0.55 | put KScope-0.18.app on the radio; a channel scan at Fast, Normal, Precise: talk strongly, then weakly (far or low power), stop each time; click a quiet channel with Squelch Auto | it stops and stays while you talk; it goes on after Carry on when you stop, every time; the clicked quiet channel is silent (Open to hear the noise) |
| 0.54: FM, countdown | a range in the FM band with the FM receiver playing: Start, a new speed; a channel scan: watch the now card; read the line under the Threshold slider with a VHF and a UHF list | the FM station plays on with no gap; "no stops yet ... N s left"; "While listening the radio reads N dB more than this sweep" - tell the numbers |
| 0.53: warm-up | Start, or a new speed; watch the now card; talk only after it says RUNNING | WARM-UP with "no stop yet" first; then it stops on you at every speed |
| 0.52: speeds | a channel scan; Fast, then Precise, then Normal, waiting each time for the warm-up and the silent measuring (the picture says so); talk on a channel after each | it stops and stays while you talk, at every speed; goes on after Carry on when you stop |
| 0.51: weak stations | a channel scan (Precise); after the warm-up nothing heard (the silent measuring); talk weakly (far, low power) on a channel, then stop | it stops; after you stop it goes on after Carry on, weak or strong |
| 0.50: the end of a stop | a channel scan; talk on a PMR channel from another radio near by, then stop | it stops at once; after you stop it goes on after Carry on (it stayed, reading -93 dBm); Trace shows Live |
| 0.49: channels | a channel scan, Filter Auto (the VFO's), Threshold Auto, Ignore channels noisy from the start; talk on a PMR channel from another radio, then stop; a very strong signal near by | no stops on noisy channels, also on the first pass; it stops on the right PMR channel at once (not the ones beside); it leaves after Carry on; the bar never over the scale |
| 0.48 + app 0.17: Filter | Receiver Filter Auto; a range with Step 100k, then a channel scan; compare the noise with Filter VFO | the line under Filter says what Auto chose; the humps of the radio's spectrum at a big step; channels on 25k |
| 0.48: noisy channels | a channel scan with the channels that stopped on nothing; Threshold Auto; tick Ignore channels noisy from the start; then talk on one of them from another radio | the noisy channels no longer stop (their marks over their noise); a station still stops, also on a noisy channel if it is louder than its noise + 4 dB |
| 0.47: F4HWN | ⚙ Trace F4HWN, Speed Fast, 128 points, step 100k, the radio's own range; side by side with the radio; read the s a sweep in the top bar | the same humps as the radio; the dotted peak line falling about 1.5 s after a burst; tell the s a sweep |
| 0.45: Radio | ⚙ Trace Radio, Speed Fast, 128 points, the range of the radio's own spectrum; side by side with the radio | the humps where the radio has them; the noise filling the lower part; the dotted peak line falling after a while; the threshold draggable |
| 0.44: Trace | 435 - 448 MHz, 128 points, as on the radio's own spectrum; ⚙ Trace Live, Average, Hold | Average: the noise a steadier line, the humps the radio shows visible; Hold: close to the radio's picture; the waterfall and the stops as before |
| 0.43: under the peak | a range with few points (16 / 32 / 64), a station near an end; click its line on the waterfall | its line right under its peak on the spectrum; the click listens on that station |
| 0.42: waterfall | a wide range with 512 / 1024 points on a phone or a narrow window, with a weak narrow station; leave it running a few minutes | the station a line on the waterfall in every row (not now and then); the background's colour steady row to row; a burst shows at once on the trace and falls slowly |
| 0.40: phone | a phone under 380 px: a range running; Activity closed and open; Channels; ⚙ | RUNNING beside the numbers; Smooth animation ticked (0.41); Activity closed is a title, its arrow on the right (0.41), open shows many rows; no space under the last channel |
| 0.39: smooth | listen in a channel scan and in a range; on a phone try to zoom the page with two fingers; ⚙ Smooth animation off / on | nothing green on the waterfall (0.40); the numbers whole dBm, the bubble steady; its bar moves with the ring; the page does not zoom; on: the trace, bars and ring glide; off: they jump; the setting kept |
| 0.38: phone | on a phone: the top bar, tap the waterfall and the spectrum, long-press the spectrum, Activity, Channels | noise whole; a tap listens; nothing zooms or recentres; no blue flash; Activity's filter whole; the channel list's last row whole |
| 0.37: small screen | a window under 900 px, or a phone | the spectrum first, then the now card, Scan, Receiver, Threshold, Activity |
| 0.36: Activity narrow | make the window narrow (or a phone); listen, play FM | each row on one line; the tags whole: Now · FM, Main, FM; the red light round |
| 0.34: ▶ and Frequency | Warm-up 3; a channel's ▶; then Frequency, a frequency, Enter | the spectrum around it, 3 whole sweeps with the green line only, then it listens there |
| 0.34: FM STATIONS | play broadcast FM on the FM receiver; switch to Main | the saved stations under Prev / Stop / Next; gone with Main |
| 0.33: compact | ⚙ Compact now card on: Ready, a range, Pause, a stop with a name and a tone, the FM receiver, Frequency, channels; then off | the status right of the frequency on one line, the name on the MHz line, the tone at the end of the text line, Not running on the right when idle; off: as before; kept after a reload |
| 0.32: phone | the page on a phone: before connecting, in the demo, ⚙ | Connect / Demo and ⚙ on the first row, ⚙ on the right; the settings under the bar, inside the screen |
| 0.31: ⚙ and ? | open ⚙; rest on each ? | the panel hangs from the bar (square top, the bar's colour); every ? on the middle of its word, the tip over everything |
| 0.30: Frequency | Frequency, type 145.500, Enter; − / +; Pause, Resume; then Range → Center ± width, type a center and width, Start | the spectrum around it, the radio on it (stays); − / + move only the listening; Range's Center ± width sweeps what is typed; From - To shows the same range |
| 0.30: type | look along the cards; rest on the ?s | one caption style (RANGE, BANDS, SWEEP, ON A SIGNAL…), labels on one line (Margin, Listen on), tips over everything |
| 0.30: Activity, CSV | listen on the main receiver and on the FM receiver; Export | "Listened on Main receiver" / "… FM receiver", "Noted"; the CSV's how says the same |
| 0.29: words, settings | Activity while listening; ⚙; the right column's scrollbar | "Listening now · Main / FM receiver" with a red light; no "FM chip"; short settings with ?; the scrollbar off the cards |
| 0.27: look | Skipped: Clear as a chip; FM band with the FM chip: Skipped gone at once; ⚙ unpin the now card, reload; Scan tabs; BANDS; the ▲ ▼ by the dBm scale; "FM chip now" | as described in the CHANGELOG; the column setting kept after a reload |
| 0.26: radio on later | Connect, switch the radio off, on again (KScope not started), then start KScope; Start channel scan | "Start KScope on the radio" until KScope runs, Start greyed; then Ready and the channel scan starts (no reload) |
| 0.26: KScope left | scanning, leave KScope on the radio (EXIT), wait 6 s, start it again | the page says "Start KScope on the radio"; back, the scan carries on |
| 0.26: Disconnect / Connect | Disconnect, then Connect the same radio again | it opens (no "Could not open the port") |
| 0.26: FM chip | Skipped has some; play the FM chip | Skipped hidden while it plays |
| 0.25: channels skip | a channel scan with a station that is in two channels (two lists); Skip once; then a channel scan with Manual threshold, Skip, then ↑ / ↓ | it never stops there again (one Skip is enough); also after moving the threshold |
| 0.25: Activity dot | listen; play the FM chip (Note it too) | the dot in "Listening now" / "FM chip now" beats |
| 0.25: Disconnect | scan, then Disconnect | the "Connect your radio" panel stays (no spectrum coming back) |
| 0.24: Skipped | skip two stations; reload the page; stop the radio's KScope and start it again, scan the same range | the chips under Continue / Skip, still there after the reload; with the radio started again it does not stay on them (a moment, then on) and they are not in Activity; Clear empties them (also after a reload) |
| 0.24: kept | Threshold Manual, a value; When over it: Note it; Activity: Listened; reload | all as they were; Start keeps the Manual threshold once |
| 0.24: Activity | listen to a station for a while, then another | the top row "Listening now", its length counting; the next station on top, the first a row under it with its length (s, min, h) |
| 0.23: heights | look along the controls: the Receiver switch, From - To / Center ± width, Points, Step, Speed, the bands, Listen / Note it / Ignore, the Threshold box, Warm-up | all the same height (32); ± Width 10 shows 10.000 whole; the FM chip's bubble says "… MHz · FM chip" and the level |
| 0.22: FM then channels | play an FM station (FM bc), then Channels → Start | the FM chip goes off at once and the radio stops on channels again (0.21: the FM kept playing, no stops) |
| 0.22: FM restart | play an FM station, ■ Stop it; start channels; pull and plug the cable | no FM station comes back by itself |
| 0.22: splitters | drag the line between spectrum and waterfall, the one under the picture, the one before the controls; reload; ⚙ → Reset the pane sizes | the sizes change, are kept after a reload, Reset puts them back |
| 0.22: Receiver switch | scan 70 cm, then FM bc, then listen on a 2 m station, then a channel scan; in FM bc: Main, FM chip, Stop | "Receiver: Main / FM chip" only in the FM band (and while the FM chip plays), never in a channel scan; Main: the station on the main receiver, it stays; FM chip: back on the chip; Stop: the chip off, the sweep goes on |
| 0.22: Step | Range, click 12.5k, then a wide range (18 - 630) | "N points across ..." under the buttons; the steps that need more than 9000 points grey out |
| 0.22: Threshold | Manual, drag the line, zoom with the wheel; then Start; click +15 in Manual; fold the card | Manual stays after the zoom; Start: Auto; +15 goes back to Auto at 15 dB over the noise; folded, the first row stays |
| 0.22: Frequency | type 145.500, Enter; − / + (and ← →) with Step 12.5k; type another, Listen once; Pause, Resume; type 100.1; × on a recent one; reload | it retunes at once; one Listen goes to the new one; Pause: "Paused" and the frequency, Resume: there again; 100.1 in Recent too; × takes one out; kept after a reload |
| 0.22: scrolling the controls | scroll Scan / Receiver / Threshold | the now card stays; the scrollbar only beside the cards that move; they go under a round edge with a shadow |
| 0.22: FM then your frequency | play an FM station; Frequency, a non-FM frequency (typed or Recent), one press | it listens there at once, in the Signal view (0.21 / early 0.22: two presses) |
| 0.22: Start of another kind | start Channels, then click the Range tab | the big button says "Start range scan" (Pause is on the Channels tab) |
| 0.22: Channels | type in the search, ✕; Tick N / Only these | the list filters; ✕ clears; one row of buttons |
| 0.22: keys and help | ?; Esc; Space | the window with the mouse, keys and the radio's keys; Esc closes; Space pauses and resumes |
| 0.22: narrow | the window under 900 px wide, or the page on a phone | one column: now card, picture, Scan, Receiver, Threshold, Activity; nothing cut |
| 0.22: before a radio | open the page with no radio; move the mouse over the picture | a dark panel with Connect radio / Try without a radio; nothing under it reacts |
| 0.21: titles | look at the spectrum and Activity titles; the first card | range left, name middle, buttons right; Scanning on top, Listening / FM receiver under a line |
| 0.20: waterfall | rest the mouse on the waterfall, click | a line and a card; the click listens there |
| 0.20: keys | ← → and ↑ ↓ (Shift) with the page focused | the view moves a quarter; the threshold 1 dB (5 dB) |
| 0.20: Activity | click a frequency in the list | it goes there and listens |
| 0.20: FM source | in the FM band, "Use main receiver" / "Use FM receiver" in the listening card | the source changes |
| 0.18: start when connected | ⚙ → Start the latest scan when connected; Connect | the last scan starts by itself |
| 0.18: Center zoom | Center ± width, wheel in and out | the width halves and doubles, the center stays |
| 0.18: FM in Activity | play an FM station, then another, then Stop | rows "FM chip" with how long; the Receiver card shows Main receiver after Stop |
| 0.16: panes | drag the line between the picture and Activity, and the one before the controls; reload; double click | they resize, are kept after a reload, a double click resets |
| 0.16: FM band | scan 60 - 112 MHz | dashed lines at 64 and 108 MHz, "FM broadcast" on top; the two ends written inside the axis |
| 0.16: ◀ ▶ | play a station, raise the threshold over all the peaks | the station buttons grey out |
| 0.11: FM player | Range 88 - 108 (FM bc), click a station | the FM chip plays it while the spectrum and the waterfall keep moving; ◀ / ▶ change station; Stop; a band outside (70 cm) turns it off |
| 0.11: FM stations | Receiver card, the list | the radio's saved stations; ▶ plays one; × and + Add playing, then Save to radio, then they are in the radio's own FM list |
| 0.11: sensitivity | FM bc, note the noise and 2 - 3 stations' levels; then play a station and compare | about the same (a few dB at most) |
| 0.10: Receiver | Filter 12.5k / 6.25k, Gain Mid / Low near a strong station | narrower: weaker stations, less splash; lower gain: no drop when you transmit near by |
| 0.10: mode | listen to an airband station with Mode Auto, then FM | Auto plays AM; FM sounds wrong (as it should) |
| 0.10: tone | listen to a repeater with a sub-tone | "Tone: CTCSS 88.5 Hz" (or DCS) under the level |
| 0.12: warm-up | Warm-up 1 / 2 / 3 / 5 sweeps, Start on a band with a strong station | "warming up: whole sweep n of N"; it does not stop until then |
| 0.12: channels' line | Channels, Start | one dashed threshold line for all, always visible; ⚙ → each its own: thin marks instead |
| 0.11: clear ⌫ | press ⌫ over the picture | peaks, waterfall and scale start again; the sweep goes on |
| 0.11: Signal view | Frequency, Listen, drag the dashed line | it moves right under the pointer |
| 0.11: search | type "pmr" over the channels; "Only these" | the buttons say "Tick / Untick the N found"; Only these leaves just them ticked |
| 0.10: Frequency | Scan → Frequency, type one, Listen; then Stop | the Signal view; the button below is Stop, then Listen again |
| 0.10: folding | click a card's title; reload | it folds; after a reload it is still folded |
| 0.10: Manual on channels | channels, type a threshold | Manual at once; the dashed line where you set it; the radio uses it for every channel |
| 0.9: waterfall while listening | let it stop on a station a while | the waterfall moves on: the station's column bright with green edges, the rest dim |
| 0.9: Listen on | type a frequency, Enter | no sweep; "Signal": its level over the last minute, the squelch line, S-meter; Stop above, "Start scan" below |
| 0.9: Carry on never | the slider to the end, let it stop | it stays until Continue |
| 0.9: Auto margin | +6 / +20 dB | the threshold moves that far over the noise; channels stop only after their first 3 sweeps |
| 0.9: the scale | a strong station; drag the dBm axis; double click it | room above the peak; dragging moves it; double click: automatic |
| 0.9: search and memory | type part of a name or a frequency over the channels; reload the page | the list filters; after a reload the same ticks and settings |
| Clicks (0.8) | ⚙ → Audio on / off: try Mute AF, then Amplifier, then Volume; each time click from one frequency to another while it listens, and let a repeater open and close the squelch | note which one is quiet (and whether "Keep the speaker's amplifier on" changes it) |
| Skipped × / clear | skip something, then × it or clear | the scan goes on, the waterfall keeps its history |
| Pause while listening | let it stop on a station, Pause, then Resume | Pause: listening ends; Resume: it sweeps again (it may stop on the same station) |
| Listen on | type a frequency, Enter; then Stop | the range around it, its line in the middle, listening; Stop: the radio waits |
| Squelch | Auto / Open / Off while it listens | Auto: only on transmissions; Open: noise too; Off: silent |
| Clicks (0.7) | while it listens click another frequency; then ⚙ → Keep the speaker's amplifier on, let it stop and carry on | no click when it moves; with the option no click at all |
| F → page | let it stop, press F on the radio | the frequency appears under "Skipped" in the listening card |
| Listen on | type 145.500 in "Listen on", Enter | the radio goes there and stays |
| While it listens | let it stop on a station for a while | the spectrum fades, the waterfall goes on: the station's column bright with green edges, the rest dim |
| Freeze | press ❚❚ over the spectrum | the picture stops, the radio carries on (Activity fills); ▶ is live again |
| Undo / redo | zoom twice, ↶, ↶, ↷ | the ranges come back in order |
| Drag to zoom | press on the spectrum and drag | the start, the end and the width show while you drag |
| The station's bubble | let it stop | a green ring on the station and a bubble with the channel's name or MHz and the level |
| Groups | Channels: All / VHF / UHF / List 1 · name ...; the wheel or ◀ ▶ over them | one row that scrolls; the lists' names from the radio |
| Changes while it runs | change the range, Points, a tick | the sweep restarts by itself half a second later |
| Export | ⚙ → Export the activity (CSV) | a CSV file that opens in Excel |

If something is wrong, send a screenshot of the page and a photo of the radio's screen.

## Without a radio

```
bash app/build.sh
node tests/test_kscope.js                       # the app in the bench (WEB=.../uvk1-app-bench/web)
python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web   # the page and the real app in one browser
python3 tests/e2e_page.py                       # the page with the demo radio
```
