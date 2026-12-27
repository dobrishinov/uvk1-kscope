"""KScope-PC's screens for the documents: a picture with notes for each (docs/images/radio-<name>.png) and the overview (docs/images/radio.png).

    python3 tools/doc/make_pics.py        (from tools/doc/screens.json, which capture.js writes; needs Pillow)

The notes are in the screen's own pixels (128 x 64): where the line ends, the words, and the side they stand on.
"""

import json
import os

from annotate import annotate, grid

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'screens.json')))
OUT = os.path.join(HERE, '..', '..', 'docs', 'images')
BAT = (110, 5, "The radio's battery, as the firmware shows it.", 'R')
P = {
    'waiting': (
        'KScope-PC - no computer yet',
        'waiting',
        [
            (6, 5, 'The app is open, its version after the name. Nothing is measured until a computer is connected.', 'L'),
            (5, 37, "The page's address: open it in Chrome or Edge on the computer, then press Connect there.", 'L'),
            BAT,
            (99, 57, 'EXIT leaves KScope-PC and returns to the radio.', 'R'),
        ],
    ),
    'connected': (
        'KScope-PC - connected, nothing chosen',
        'connected',
        [
            (60, 5, 'USB: the page is connected and talks to the app.', 'L'),
            (5, 14, 'The radio waits: what to scan is chosen on the page (Scan Range or Scan Channels).', 'L'),
            (99, 57, 'EXIT leaves KScope-PC and returns to the radio.', 'R'),
        ],
    ),
    'range': (
        'KScope-PC - scanning a range',
        'range',
        [
            (60, 5, 'USB: connected and sweeping.', 'L'),
            (13, 17, 'The first frequency of the sweep.', 'L'),
            (13, 39, 'The last frequency. The level of every point goes to the page; the radio draws no spectrum itself.', 'L'),
            (5, 57, 'MENU pauses the sweep here on the radio, the same as Pause on the page.', 'L'),
            BAT,
            (99, 57, 'EXIT stops the sweep and leaves KScope-PC.', 'R'),
        ],
    ),
    'range_paused': (
        'KScope-PC - the sweep paused',
        'range_paused',
        [
            (54, 5, 'PAUSED: the receiver stands still. Paused from the radio (MENU) or from the page - both show it.', 'L'),
            (5, 57, 'MENU again carries on from where it stopped.', 'L'),
            (99, 57, 'EXIT stops and leaves KScope-PC.', 'R'),
        ],
    ),
    'channels': (
        'KScope-PC - scanning memory channels',
        'channels',
        [
            (27, 22, "How many of the radio's memory channels are in this scan.", 'L'),
            (27, 36, 'The group chosen on the page: a scan list with its name, or All.', 'L'),
            (5, 57, 'MENU pauses and resumes.', 'L'),
            (122, 46, 'How far the scan is through the channels.', 'R'),
            (99, 57, 'EXIT stops the scan and leaves KScope-PC.', 'R'),
        ],
    ),
    'listen': (
        'KScope-PC - stopped on a signal, listening',
        'listen',
        [
            (
                47,
                5,
                'LISTEN: a signal went over the threshold and the scan stopped on it. It goes on by itself after the signal ends (Carry on, on the page).',
                'L',
            ),
            (4, 37, "The channel's name, when the scan stopped on a memory channel.", 'L'),
            (5, 57, 'MENU: continue scanning now.', 'L'),
            (87, 24, 'The frequency being heard.', 'R'),
            (122, 37, 'The level of the signal, in dBm and as a bar.', 'R'),
            (70, 57, 'F: skip - continue and leave this frequency out of the scan, until the page puts it back.', 'R'),
        ],
    ),
    'stay': (
        'KScope-PC - listening where the page said',
        'stay',
        [
            (
                50,
                5,
                'STAY: the frequency was chosen on the page (a click on the spectrum, a channel, the activity). The radio stays on it, signal or not.',
                'L',
            ),
            (5, 57, 'MENU: back to scanning.', 'L'),
            (122, 37, 'The level, as in LISTEN. A name shows only when the scan itself stopped on a memory channel.', 'R'),
            (99, 57, 'EXIT stops and leaves KScope-PC.', 'R'),
        ],
    ),
    'listen_usb': (
        'KScope-PC - listening, the sound on the computer',
        'listen_usb',
        [
            (54, 5, 'The same LISTEN (or STAY), with Audio Out on Computer on the page.', 'L'),
            (5, 57, "The radio's speaker is quiet; the keys work as always.", 'L'),
            (100, 40, 'No level and no bar: while the sound goes over USB the screen is drawn once and stands still. The level is on the page.', 'R'),
        ],
    ),
    'fm': (
        'KScope-PC - a broadcast FM station beside the sweep',
        'fm',
        [
            (13, 17, 'The range being swept: here the FM band.', 'L'),
            (5, 57, 'While the station plays, MENU turns it off: the row says FM OFF. After that it is PAUSE again.', 'L'),
            (103, 29, "A station clicked on the page plays on the radio's own FM receiver chip, while the sweep of the band goes on.", 'R'),
            (99, 57, 'EXIT turns the station off and leaves KScope-PC.', 'R'),
        ],
    ),
    'fm_paused': (
        'KScope-PC - the FM station, the sweep paused',
        'fm_paused',
        [
            (54, 5, 'PAUSED from the page: in its Audio view the sweep is paused by itself for a cleaner sound (a setting there).', 'L'),
            (5, 57, 'FM OFF here too: MENU turns the station off, the sweep stays paused.', 'L'),
            (103, 29, 'The station goes on playing.', 'R'),
        ],
    ),
}
for name, (title, key, notes) in P.items():
    annotate(S[key], notes, f'{OUT}/radio-{name.replace("_", "-")}.png', title)
names = [
    ('1. No computer yet', 'waiting'),
    ('2. Connected', 'connected'),
    ('3. Scanning a range', 'range'),
    ('4. Paused', 'range_paused'),
    ('5. Scanning channels', 'channels'),
    ('6. Stopped on a signal', 'listen'),
    ('7. Listening where the page said', 'stay'),
    ('8. The sound on the computer', 'listen_usb'),
    ('9. FM station beside the sweep', 'fm'),
]
grid([(n, S[k]) for n, k in names], f'{OUT}/radio.png', cols=3)
