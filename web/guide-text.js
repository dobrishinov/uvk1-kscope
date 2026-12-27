// KScope page: the guide's text - what KScope does and how to use it, in plain words, by subject (shown by guide.js, opened by the book
// in the top bar or the last row of the settings). Each subject: { id, title, icon, blocks }, a block ['p', text] a paragraph, ['h',
// text] a small heading, ['steps', [text...]] numbered steps, ['note', text] a box, ['dl', [[word, meaning]...]] words and what they mean,
// ['pics', [[picture, words, more words]...]] pictures (KScopeGuidePics) with their words beside them.
// Text only, and only signs the page's font has (no arrows, no gear, no emoji): the keys and buttons are named in words.
// When the page changes, its guide changes in the same change (docs/MANUAL.md says the same at more length).
(function (root) {
  'use strict';
  // the pictures of its ['pics', ...] block (300 x 40): the cables. PLUGS: what they are drawn with, in the first
  const PLUGS =
    '<defs><linearGradient id="kc-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7f8"/><stop offset=".45" stop-color="#c3ced2"/><stop offset=".55" stop-color="#9aabb1"/><stop offset="1" stop-color="#dfe6e8"/></linearGradient><linearGradient id="kc-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55707a"/><stop offset=".5" stop-color="#3a5058"/><stop offset="1" stop-color="#26363b"/></linearGradient><g id="kc-usbc"><rect x="0" y="-6.5" width="25" height="13" rx="6.5" fill="url(#kc-metal)" stroke="#7d8f95" stroke-width=".8"/><path d="M5 -3.2H21" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/><rect x="22" y="-9" width="5" height="18" rx="1.5" fill="#25353a"/><rect x="26" y="-12.5" width="40" height="25" rx="7" fill="url(#kc-body)"/><rect x="30" y="-10.5" width="32" height="4" rx="2" fill="#fff" fill-opacity=".10"/><path d="M51 -8V8M55 -8V8M59 -8V8" stroke="#22313a" stroke-width="1.6" stroke-linecap="round"/><path d="M66 -9.5L82 -5.5V5.5L66 9.5Z" fill="url(#kc-body)"/></g><g id="kc-usba"><rect x="0" y="-10" width="36" height="20" rx="1.5" fill="url(#kc-metal)" stroke="#7d8f95" stroke-width=".8"/><rect x="7" y="-6.5" width="7" height="4.5" rx=".8" fill="#1a272b"/><rect x="7" y="2" width="7" height="4.5" rx=".8" fill="#1a272b"/><path d="M29 -10V10" stroke="#8a9ca2" stroke-width="1"/><rect x="35" y="-12" width="5" height="24" rx="1.5" fill="#25353a"/><rect x="39" y="-14.5" width="42" height="29" rx="7" fill="url(#kc-body)"/><rect x="43" y="-12.5" width="34" height="4" rx="2" fill="#fff" fill-opacity=".10"/><path d="M66 -9V9M70 -9V9M74 -9V9" stroke="#22313a" stroke-width="1.6" stroke-linecap="round"/><path d="M81 -10L97 -5.5V5.5L81 10Z" fill="url(#kc-body)"/></g><g id="kc-k1"><path d="M4 -14.5H36V-5.5H4Q-1 -5.5 0 -10Q-1 -14.5 4 -14.5Z" fill="url(#kc-metal)" stroke="#7d8f95" stroke-width=".8"/><rect x="9" y="-14.5" width="2.5" height="9" fill="#1a272b"/><rect x="19" y="-14.5" width="2.5" height="9" fill="#1a272b"/><path d="M11 5H36V12H11Q7 12 7.5 8.5Q7 5 11 5Z" fill="url(#kc-metal)" stroke="#7d8f95" stroke-width=".8"/><rect x="15" y="5" width="2.2" height="7" fill="#1a272b"/><rect x="23" y="5" width="2.2" height="7" fill="#1a272b"/><rect x="35" y="-20" width="46" height="40" rx="9" fill="url(#kc-body)"/><rect x="39" y="-18" width="38" height="5" rx="2.5" fill="#fff" fill-opacity=".10"/><path d="M81 -10L98 -5.5V5.5L81 10Z" fill="url(#kc-body)"/></g></defs>';
  root.KScopeGuidePics = {
    usual:
      PLUGS +
      '<path d="M57 20H206" stroke="#5a737b" stroke-width="6" stroke-linecap="round"/><use href="#kc-usbc" transform="translate(6 20) scale(0.62 0.62)"/><use href="#kc-usba" transform="translate(266 20) scale(-0.62 0.62)"/><circle cx="286" cy="20" r="10" fill="#4ade6b"/><path d="M280.5 20l4 4 7.5 -8" fill="none" stroke="#0e1f12" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    both: '<path d="M57 20H215" stroke="#5a737b" stroke-width="6" stroke-linecap="round"/><use href="#kc-usbc" transform="translate(6 20) scale(0.62 0.62)"/><use href="#kc-usbc" transform="translate(266 20) scale(-0.62 0.62)"/><circle cx="286" cy="20" r="10" fill="#f0a030"/><path d="M280.5 20l4 4 7.5 -8" fill="none" stroke="#2a1a04" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    kenwood:
      '<g opacity=".6"><path d="M67 20H206" stroke="#5a737b" stroke-width="6" stroke-linecap="round"/><use href="#kc-k1" transform="translate(6 20) scale(0.62 0.62)"/><use href="#kc-usba" transform="translate(266 20) scale(-0.62 0.62)"/></g><circle cx="286" cy="20" r="10" fill="#ff7a66"/><path d="M281.5 15.5l9 9M290.5 15.5l-9 9" fill="none" stroke="#2a0d08" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  root.KScopeGuide = [
    {
      id: 'start',
      title: 'Getting started',
      icon: 'play',
      blocks: [
        [
          'p',
          'KScope turns the radio into a scanner you can see. A small app on the radio, KScope-PC, steps the receiver over a range or over your memory channels and reads the signal level at each point; this page draws every sweep as a spectrum and a waterfall, stops on what comes up, and can play the sound on the computer - all over the one USB-C cable.'
        ],
        ['h', 'To begin'],
        [
          'steps',
          [
            "Get KScope-PC.app from this page: the settings, Download the radio app (it is kept with the page, so this works with no internet too). Put it on the radio with UV Studio, then close UV Studio: only one program can hold the radio's port.",
            "On the radio press F, then 7 (the Apps list) and start KScope-PC. It shows this page's address and waits.",
            "Plug a USB-C to USB-A data cable into the radio's USB-C port and the computer (not the two-pin programming cable), press Connect radio (top left) and choose the radio's port.",
            'The scan starts by itself (430 - 440 MHz the first time). Choose what to scan in the Scan card on the right.'
          ]
        ],
        [
          'note',
          'No radio at hand? Try without a radio: a made-up radio with a few stations, some steady, some that come and go. Everything works as with a radio.'
        ],
        ['h', 'What you need'],
        [
          'p',
          'A Quansheng UV-K1 or UV-K5 V3 with the F4HWN firmware v7 (v8, and the UV-K10 Pro with its v8, are experimental for now), a USB cable that carries data (below; a phone needs a USB-C to USB-A adapter, OTG), and Chrome or Edge on a computer (on Android: Chrome 148 or newer). KScope never transmits, and the page sends nothing to the internet.'
        ],
        [
          'pics',
          [
            ['usual', 'The cable: an ordinary USB-C to USB-A', 'that carries data, as for a phone.'],
            [
              'both',
              'To try: USB-C to USB-C.',
              'Works on computers, with no noise from the 5 V line. It does not charge the radio and may not work on a phone.'
            ],
            ['kenwood', 'Not this: the Kenwood programming cable', 'with two round pins.']
          ]
        ]
      ]
    },
    {
      id: 'page',
      title: 'The page at a glance',
      icon: 'apps',
      blocks: [
        [
          'dl',
          [
            [
              'The top bar',
              "the version, the connection, Connect radio, Try without a radio; at the right the radio's battery (red from 5 %: charge it, the radio does not warn while an app runs), Audio Out (Radio, Computer, Mute), the book (this guide; on a small phone it is the last row of the settings) and the settings"
            ],
            ['Spectrum card', 'the spectrum over the waterfall, on the left; RF or Audio at its top'],
            ['Activity', 'under the spectrum: what was heard or noted'],
            ['The top card', 'on the right: what the radio does now, the Squelch, Continue, Skip, and Start / Pause'],
            ['Scan', 'what is scanned: a Range, your Channels, or one Frequency'],
            ['Receiver', 'the mode, the filter and the gain the radio listens with'],
            ['Threshold', 'how strong a signal must be, and what happens on one']
          ]
        ],
        [
          'p',
          "A ? beside a control explains it; the ? over the picture lists the mouse and the keys. Drag the line between two panes to size them, and click a card's title to fold it. On a narrow screen everything is one column."
        ]
      ]
    },
    {
      id: 'radio',
      title: 'The radio app: KScope-PC',
      icon: 'radio',
      blocks: [
        [
          'p',
          "In the radio's Apps list it is KScope-PC; on its own screen the corner says KSCOPE and its version. Everything is chosen on this page; the radio's screen says what it is doing. On its own it only waits for the computer."
        ],
        ['h', 'The word at the top'],
        [
          'dl',
          [
            ['USB', 'the page is connected'],
            ['PAUSED', 'the scan stands (paused on the radio or on the page)'],
            ['LISTEN', 'a signal went over the threshold and the scan stopped on it'],
            ['STAY', 'listening where the page said, signal or not'],
            ['Nothing', "no computer: it shows the page's address and WAITING"]
          ]
        ],
        ['h', 'Its keys'],
        [
          'dl',
          [
            [
              'MENU',
              'pause / resume the scan; while it listens: continue; while an FM station plays: the station off (it stays off until you click one on the page or press Start)'
            ],
            ['F', 'while it listens: skip - continue, and leave this frequency out'],
            ['EXIT', 'stop and leave KScope-PC']
          ]
        ],
        ['p', "The row at the bottom of the radio's screen always says what MENU and F do now. The other keys and the PTT do nothing while KScope-PC runs."],
        ['note', "With the sound on the computer the radio's screen is drawn once and then stands still: the level is on the page."]
      ]
    },
    {
      id: 'range',
      title: 'Scanning a range',
      icon: 'range',
      blocks: [
        ['p', 'Scan: Range sweeps from one frequency to another, as many times a second as it can.'],
        [
          'dl',
          [
            ['From - To', 'the two ends; or Center ± width. Type any frequency'],
            ['Bands', 'common ranges in one click: CB, 2 m, Air, Marine, 70 cm, PMR, FM bc and others'],
            ['Points', 'how many points a sweep has, 16 - 1k: the step follows from the width'],
            ['Step', "or the step itself, 2.5k - 1M. 8.33k is the airband's channel spacing (Air sets it; radio app 1.0.1)"],
            ['Speed', 'Fast, Normal, Precise: how long the radio waits on a point before it reads (none, 1 ms, 5 ms)']
          ]
        ],
        [
          'p',
          'On the spectrum: the line of the last sweep, a peak hold, the dashed threshold, and the names of your memory channels over their frequencies. Under the waterfall at the right: the points, the seconds a sweep takes and the sweeps a second, as measured.'
        ],
        [
          'note',
          'Faster sweeps read lower: at Fast a station looks about 25 dB weaker than when the radio listens to it. Weak stations are easier to catch at Precise.'
        ],
        ['h', 'Saved set-ups'],
        [
          'p',
          'At the end of the Scan card, + Save this set-up keeps what is scanned and how (Speed, Receiver, Threshold, On a signal) under a name. A click brings it back. Up to 12.'
        ]
      ]
    },
    {
      id: 'channels',
      title: 'Scanning your channels',
      icon: 'bars',
      blocks: [
        [
          'p',
          "Scan: Channels reads the radio's memory channels and scan lists and sweeps the ones you tick, very fast: a bar and a waterfall column for each."
        ],
        [
          'dl',
          [
            ['Groups', "All, VHF, UHF, the radio's scan lists by name, and Marked"],
            ['A tick', 'the channel is in the scan; Select all, None, Only these'],
            ['A star', 'marks the channel in the picture; the marked ones are the group Marked'],
            ['The play button', 'listen on that channel'],
            ['Marks over the bars', "each channel's own threshold (A threshold per channel)"]
          ]
        ],
        [
          'p',
          "The radio sweeps every channel you tick - all 1024 if you like: first those on its VHF input (under 280 MHz) by number, then those on its UHF input, reading each one's frequency from its memory as it goes. In the picture they stand by frequency or by memory number (the settings: Channels by). Any number of channels, in any band."
        ],
        ['h', 'Noisy channels'],
        [
          'p',
          'With Ignore channels noisy from the start (on by default) a channel that is loud from the first sweeps does not stop the scan: its threshold sits over its own noise. A station already on the air when you press Start is taken for noise too, as long as it stays on.'
        ]
      ]
    },
    {
      id: 'freq',
      title: 'One frequency',
      icon: 'me',
      blocks: [
        ['p', 'Scan: Frequency listens on one frequency you type, and draws the spectrum around it. The radio stays there until Pause.'],
        [
          'steps',
          [
            'Scan: Frequency.',
            'Type the frequency in MHz and press Enter (or Listen at the top).',
            'The - and + buttons, or the Left and Right arrow keys, tune it a step.'
          ]
        ],
        ['p', 'The last frequencies used are under Recent, one click away. A change of Mode or Gain while it listens there takes effect at once.']
      ]
    },
    {
      id: 'picture',
      title: 'The spectrum and the waterfall',
      icon: 'wave',
      blocks: [
        ['p', 'Each sweep is a line on the spectrum and a new row of the waterfall, newest on top. The colours of a row: how strong each point was.'],
        ['h', 'The mouse'],
        [
          'dl',
          [
            ['Click', 'listen there (on the spectrum, a bar, the waterfall)'],
            ['Drag across', 'zoom into it'],
            ['Wheel', 'zoom in and out around the pointer'],
            ['Right click', 'center the range there'],
            ['Drag the dashed line', 'set the threshold (Manual)'],
            ['Undo / Redo', 'the two arrows over the picture: a zoom back and forth'],
            ['The dBm scale', 'on the left: drag to move it, wheel to stretch it, double click for automatic again'],
            ['Contrast', 'under the waterfall: how many dB the colours cover; double click: as it was']
          ]
        ],
        ['h', 'Trace'],
        [
          'p',
          "The settings, Trace: Live draws each sweep as it is; Average makes the noise a steady line, so weak lasting signals stand out; F4HWN draws it as the radio's own spectrum. The waterfall, the threshold and the stops always use the real readings."
        ],
        ['note', 'It looks like an SDR; it is not one. The radio sends a level point by point, not the band at once, and it hears one frequency at a time.']
      ]
    },
    {
      id: 'threshold',
      title: 'Threshold and stops',
      icon: 'thr',
      blocks: [
        ['p', 'The threshold is the dashed line: a signal over it counts. What happens then is set in the Threshold card.'],
        [
          'dl',
          [
            [
              'Auto / Manual',
              'Auto follows the noise; Manual stays where you put it (typed, the line dragged, the Up and Down arrow keys). Every Start goes back to Auto'
            ],
            ['Margin', 'Auto: how far over the noise the threshold sits, +6 to +20 dB'],
            ['A threshold per channel', "channels: each channel's threshold from its own noise"],
            ['Ignore channels noisy from the start', 'channels: what is loud from the first sweeps does not stop the scan'],
            ['On a signal', 'Listen: stop, play it, carry on after it ends. Note it: only a row in Activity. Ignore: nothing'],
            ['Carry on', 'how long after the signal ends the scan goes on; at the end of the slider: never (it waits for Continue)'],
            ['Warm-up', 'a range: sweeps that only measure after a Start, before the first stop']
          ]
        ],
        ['p', 'After a Start the top card says WARM-UP and counts down: the noise is measured first, so that nothing stops the scan by mistake.'],
        ['note', 'The lowest threshold is -128 dBm: the radio cannot be told less.']
      ]
    },
    {
      id: 'listen',
      title: 'Listening',
      icon: 'head',
      blocks: [
        [
          'p',
          "When the scan stops on a signal, or you click somewhere, the radio listens. The top card shows the frequency, the channel's name, the level, how far it stands over the noise, and the sub-tone (CTCSS / DCS) when there is one."
        ],
        [
          'dl',
          [
            ['Squelch', 'Auto: sound only on a signal over the threshold. Open: always, noise too. Off: silent'],
            ['Continue', 'go on scanning now'],
            ['Skip', 'go on, and leave this frequency out (listed under the buttons as Skipped; its X takes one back, Clear takes all)'],
            ['LISTENING', "the top card's word when the radio stays where you said"]
          ]
        ],
        ['h', 'Receiver'],
        [
          'dl',
          [
            ['Mode', 'Auto, FM, AM, USB. Auto is AM in the airband, FM elsewhere, also where the sweep stops by itself; the top card says which'],
            ['Filter', 'Auto, VFO, 25k, 12.5k, 6.25k. Narrower hears weaker stations and splits close channels'],
            ['Gain', "Auto is the radio's AGC; a fixed step (High, Mid, Low) helps with strong signals near by"]
          ]
        ],
        ['note', 'A band full of false signals from a strong transmitter near by is cleaned up more by a fixed Gain step than by any threshold.']
      ]
    },
    {
      id: 'fm',
      title: 'Broadcast FM',
      icon: 'fm',
      blocks: [
        ['p', "Broadcast FM can play on the radio's own FM receiver chip, in wide FM, while the main receiver goes on sweeping."],
        [
          'steps',
          ['Bands: FM bc.', 'Click a station on the spectrum.', 'It plays. Prev and Next: the next station over the threshold, either side. Stop: off.']
        ],
        [
          'dl',
          [
            ['Listen on: FM', 'the FM receiver chip: wide FM, the sweep goes on beside it'],
            ['Listen on: Main', 'the main receiver: narrow, and the sweep stops there'],
            ['FM stations', 'the ones saved in the radio: play one, + Add playing, Save to radio writes the list']
          ]
        ],
        [
          'p',
          'On the radio, while a station plays, the row says FM OFF: MENU turns the station off, and the page does not put one on again by itself until you click one or press Start.'
        ]
      ]
    },
    {
      id: 'sound',
      title: 'The sound on the computer',
      icon: 'vol',
      blocks: [
        ['p', "KScope-PC can send the radio's sound over the USB cable: no audio cable is needed. Choose where it goes with Audio Out in the top bar."],
        [
          'dl',
          [
            ['Radio', "the radio's speaker plays, the computer is silent"],
            ['Computer', 'the radio is silent, the computer plays what it hears - while it listens, and while an FM station plays'],
            ['Mute', 'both silent']
          ]
        ],
        [
          'p',
          'Audio Out is not kept between visits: a browser may play sound only after a click. With Computer the top bar shows the data rate (amber with a count when something was lost), REC and the volume.'
        ],
        ['h', 'In the settings, USB audio'],
        [
          'dl',
          [
            [
              'Path',
              "STD: as the radio's speaker gets it. RAW: straight from the receiver - brighter, noisier, what a decoder wants (the main receiver in FM)"
            ],
            ['Rate', '9.6k is enough for speech, 38.4k carries music too'],
            ['Voice filter', 'only 200 - 3400 Hz, where speech is (not for an FM station)'],
            ['Pause sweep for FM in Audio', 'the sweep stands while the Audio view shows an FM station: a cleaner sound']
          ]
        ],
        ['note', 'Nothing starts or stops at once: the sound fades in and out in a fiftieth of a second.']
      ]
    },
    {
      id: 'audio',
      title: 'The Audio view and recording',
      icon: 'mic',
      blocks: [
        [
          'p',
          "With Audio Out: Computer the Spectrum card has RF and Audio at its top. Audio shows the sound's own spectrum and a waterfall of the last 18 seconds; a silence is a dark band."
        ],
        ['h', 'Recording'],
        [
          'steps',
          [
            'Audio Out: Computer, and listen to something.',
            'REC in the top bar: the time runs beside it.',
            'REC again: a WAV file is saved, named by the frequency and the time.'
          ]
        ],
        [
          'p',
          'A recording is the sound as it came from the radio: the volume, the voice filter and the squelch do not change it. It ends and is saved by itself after an hour.'
        ]
      ]
    },
    {
      id: 'activity',
      title: 'Activity',
      icon: 'note',
      blocks: [
        [
          'p',
          'Activity, under the spectrum, lists what the radio listened to or noted: when, the frequency, the name, the strongest level, how long, and how. What plays now is the top row.'
        ],
        [
          'dl',
          [
            ['All, Listened, FM, Noted', 'which rows are shown'],
            ['A frequency', 'a click goes there'],
            ['The bin', 'clears the list'],
            ['The download button', 'the list as a CSV file (also in the settings)']
          ]
        ],
        ['p', 'Its rows are not kept when the page closes: export them first.']
      ]
    },
    {
      id: 'keys',
      title: 'Keys',
      icon: 'keys',
      blocks: [
        ['h', 'On the computer'],
        [
          'dl',
          [
            ['Space', 'Start / Pause / Resume'],
            ['Left / Right arrow', 'move the view a quarter; in Frequency: tune a step'],
            ['Up / Down arrow', 'the threshold 1 dB; with Shift 5 dB'],
            ['Esc', 'close this guide, the help or the menu']
          ]
        ],
        ['h', 'On the radio'],
        [
          'dl',
          [
            ['MENU', 'pause / resume; continue; the FM station off'],
            ['F', 'skip what it listens to'],
            ['EXIT', 'stop and leave KScope-PC']
          ]
        ]
      ]
    },
    {
      id: 'tips',
      title: 'How to scan',
      icon: 'star',
      blocks: [
        [
          'dl',
          [
            ['Watching a band', 'Range, a band, On a signal: Note it. Nothing stops; Activity fills. Zoom into what interests you'],
            ['Your memory channels', 'Channels, a group, Start: the defaults are made for this'],
            ['A noisy channel', 'it is ignored; Skip one that turns noisy later'],
            ['A station on the air at Start', 'untick Ignore channels noisy from the start, or press Start again when it is quiet'],
            ['Weak signals', 'Speed Precise, Margin +6 or +10, a narrower Filter'],
            ['Strong signals near by', 'a fixed Gain step, Margin up'],
            ['The airband', 'Bands: Air - the step 8.33k, one airband channel a point; Mode Auto listens in AM there'],
            ['Listening at the computer', 'Audio Out: Computer, Squelch Auto; REC to record'],
            ['No internet where you go', 'open the page once at home, or install it']
          ]
        ]
      ]
    },
    {
      id: 'settings',
      title: 'Settings and what is kept',
      icon: 'gear',
      blocks: [
        ['p', 'The gear button at the right of the top bar.'],
        [
          'dl',
          [
            ['Start on connect', 'the scan starts by itself when the radio connects'],
            ['Top card always visible', 'only the cards under it scroll'],
            ['Auto waterfall colours', 'the colours follow the noise of each sweep'],
            ['Smooth animation', 'gliding lines; off is lighter on a slow computer or a phone'],
            ['Export / Import settings', 'everything that is kept, as a file, and back'],
            ['Reset the pane sizes', 'the panes as they were'],
            [
              'Download the radio app',
              'KScope-PC.app for the radio, the version that goes with this page; kept with the page, so it downloads with no internet too'
            ]
          ]
        ],
        [
          'p',
          "Kept in this browser, on this computer, and nowhere else: every choice, the range, the selected and marked channels, the skipped frequencies, a Manual threshold, the saved set-ups, the pane sizes. Not kept: Activity's rows, the zoom, Audio Out. Nothing is saved on the radio except the FM stations, when you press Save to radio."
        ],
        ['h', 'Installing, and no internet'],
        [
          'p',
          'In Chrome or Edge the install button at the right end of the address bar gives KScope its own window and icon. Installed or not, after one visit the page opens with no internet; a new version shows by itself the next time there is internet.'
        ]
      ]
    },
    {
      id: 'help',
      title: 'When something is wrong',
      icon: 'help',
      blocks: [
        [
          'dl',
          [
            [
              'No port, or it will not open',
              "close UV Studio; a USB-C to USB-A cable with data lines, in the radio's USB-C port (not the two-pin programming cable; USB-C to USB-C may not work on a phone); Chrome or Edge"
            ],
            [
              'Radio App ...: update it',
              'the app on the radio is older than the page needs: put the one from the settings (Download the radio app) on the radio'
            ],
            [
              'Radio App ...: newer than this page',
              "the app on the radio is for a newer page: open the page again with internet, or put this page's app on the radio"
            ],
            ['Radio App ... available', 'it works, but the page carries a newer radio app: the settings, Download the radio app'],
            ['Connected, but nothing moves', 'press Start; MENU on the radio if it says PAUSED; start KScope-PC again'],
            ['It stops on noise all the time', 'Margin up; keep the two channel ticks on; Skip that frequency'],
            ['It never stops on a weak station', 'Margin down, Speed Precise, or a Manual threshold'],
            ['The sound crackles, or lost grows', 'Rate 19.2k; close heavy tabs; another USB port or cable'],
            ['A faint noise under an FM station', 'the Audio view with Pause sweep for FM in Audio, or Pause'],
            ['The page does not look new', 'reload it once with internet']
          ]
        ],
        [
          'note',
          "The radio's dBm are not calibrated: use them to compare. The number to trust is how many dB a signal stands over the noise, in the top card while it listens."
        ]
      ]
    },
    {
      id: 'words',
      title: 'Words you will meet',
      icon: 'text',
      blocks: [
        [
          'dl',
          [
            ['Sweep', 'one pass over the range or the channels'],
            ['Point', 'one frequency of a sweep, read once'],
            ['Step', 'how far apart the points are'],
            ['dBm', 'the signal level as the radio reads it; -120 is the noise, -60 a strong station'],
            ['Noise', 'the level a quarter of the points are under: what is there when nobody talks'],
            ['Threshold', 'the level a signal must reach to count (the dashed line)'],
            ['Margin', 'how far over the noise the Auto threshold sits'],
            ['Warm-up', 'the first sweeps after a Start, which only measure the noise'],
            ['Squelch', 'what decides when the sound is let through'],
            ['CTCSS / DCS', 'a sub-tone or code a station sends under its voice'],
            ['RAW / STD', 'the sound straight from the receiver, or as the speaker gets it'],
            ['FM chip', "the radio's second receiver, the one of its FM radio"],
            ['KScope-PC', 'the app on the radio; KScope is the whole, this page and the app']
          ]
        ]
      ]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : this);
