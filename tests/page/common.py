"""What the page's tests share: the options, the page's address, check(), and the list of blocks.

A block is one async function that opens its own page (or pages) in the browser it is given, and calls check()
for each thing it looks at. @block names its themes; tests/e2e_page.py runs the blocks of the themes asked for.
"""

import argparse
import os
import sys
import tempfile

from waits import BASE, TRACK, linked, settled, warmed  # noqa: F401 (the test files take them from here)

THEMES = {
    'basics': 'connect the demo, a range and channels, two pictures of the demo, the first look at the layout',
    'listen': "skipped stations, the threshold and Activity kept, Frequency, a channel's play button",
    'layout': 'the controls at their narrowest, the words on their buttons, the hints, small screens, every width',
    'phone': 'a phone: the top bar, no page zoom, the channel list, Activity, a tap listens',
    'waterfall': "more points than pixels, a steady floor, its columns under the spectrum's points",
    'trace': 'Live, Average and F4HWN: the scale, the 128 columns, the peak line',
    'receiver': 'Filter Auto, Ignore noisy channels',
    'threshold': "the warm-up, each channel's own threshold, the measuring, a stop and its end, a radio that reads low in a sweep",
    'fm': 'the FM receiver through a Start, beside a scan',
    'channels': 'marks, groups, two channels on a frequency, the level over the noise, channels by number',
    'settings': 'the Marked group, contrast, set-ups with a name, the settings file',
    'noradio': 'no radio: the line at rest, the pale cards, the pale picture',
    'audio': "the radio's sound on this computer: Audio Out, its settings, what came and what was lost, a recording, the radio away and back",
    'guide': 'the guide: the book button and the menu row, the subject read last, every subject, the search, Esc and outside and X, the keys kept, a phone',
    'battery': "the radio's battery in the bar at every width, its colours and its one notice; an older radio app, the page's version, the mode's tag, the channel's number",
    'install': 'first load as a new visitor gets it (the defaults, Start on connect), the manifest, the service worker, the page with no internet',
}

ap = argparse.ArgumentParser(description='The page with its demo radio in a real browser (Playwright + Chromium).')
ap.add_argument('--whole-pixels', action='store_true', help='letters on whole pixels, as the browser of the GitHub workflow draws them (words up to 5 % wider)')
ap.add_argument('--chrome', help='the browser to use (Playwright\'s own Chromium by default)')
ap.add_argument('--shots', default=tempfile.gettempdir(), help='where the two pictures of the demo go (page-range.png, page-channels.png)')
ap.add_argument('--only', help='themes to run, with commas between them (all by default): ' + ', '.join(THEMES))
ap.add_argument('--list', action='store_true', help='the themes and what each checks')
ap.add_argument('--block', help='one block by its name (--list names them)')
ap.add_argument('--web', help='the folder of the page to test (web/ of this repository by default)')
A = ap.parse_args()

ONLY = set(A.only.split(',')) if A.only else None
if ONLY and ONLY - set(THEMES):
    sys.exit('no such theme: ' + ', '.join(sorted(ONLY - set(THEMES))) + ' (see --list)')

WEB = os.path.abspath(A.web or os.path.join(os.path.dirname(__file__), '..', '..', 'web'))
URL = 'file://' + os.path.join(WEB, 'index.html')

fails = []  # the names of the checks that failed
errs = []  # errors of the page that a block's own page handed on
BLOCKS = []  # (themes, function), in the order they run


def check(name, ok, info=''):
    """One line a check: ok or FAIL, its name, and what was measured."""
    print(('ok   ' if ok else 'FAIL ') + name + (f'  ({info})' if info else ''), flush=True)
    if not ok:
        fails.append(name)


def block(*themes):
    """Marks a test block with its themes."""
    assert themes and not set(themes) - set(THEMES), themes

    def mark(fn):
        BLOCKS.append((themes, fn))
        return fn

    return mark


class Browser:
    """The browser the blocks get: every context it opens counts the page's timers (TRACK) and starts from the tests' defaults (BASE)."""

    def __init__(self, browser):
        self._browser = browser

    async def new_context(self, first_load=False, **kw):
        cx = await self._browser.new_context(**kw)
        await cx.add_init_script(TRACK)
        if not first_load:  # first_load: the page as a new visitor gets it
            await cx.add_init_script(BASE)
        return cx

    def __getattr__(self, name):
        return getattr(self._browser, name)
