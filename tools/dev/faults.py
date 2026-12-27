#!/usr/bin/env python3
"""A fault put into a copy of the page for each theme of tests/e2e_page.py: the theme's tests must fail.

A test that cannot fail checks nothing. Run this after the tests were changed:
    python3 tools/dev/faults.py            every theme (some minutes)
    python3 tools/dev/faults.py trace fm   those themes
Each line says whether the fault was caught, and by how many checks.
"""

import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
W = os.path.join(ROOT, 'web')
T = os.path.join(ROOT, 'tests', 'e2e_page.py')
TMP = tempfile.mkdtemp(prefix='kscope-faults-')
# the theme, the file, the text to find (None: add at the end), what to put there, the fault in words; a sixth: only that block is run
F = [
    ('basics', 'frames.js', "f.kind === 'channel'", "f.kind === 'no such frame'", "the radio's channels are not taken"),
    (
        'listen',
        'frames.js',
        "const skipped = (c) => (S.skips || []).some(",
        "const skipped = (c) => false && (S.skips || []).some(",
        'a skipped station is not skipped',
    ),
    ('layout', 'kscope.css', None, "\n#scanCard { min-width: 520px; }\n", 'the Scan card never narrower than 520 px'),
    ('phone', 'draw.js', "const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;", "const TOUCH = false;", 'a phone is taken for a computer'),
    ('waterfall', 'draw.js', "function addRow(listening) {", "function addRow(listening) {\n  return;", 'no row is added to the waterfall'),
    ('trace', 'draw.js', "const traceMode = () => {", "const traceMode = () => {\n  return 'live';", 'every trace draws as Live'),
    ('receiver', 'frames.js', "const loud = $('loudCh').checked,", "const loud = false,", 'Ignore noisy channels does nothing'),
    ('threshold', 'frames.js', "function sendThr(force) {", "function sendThr(force) {\n  return;", "the channels' thresholds are never sent"),
    ('fm', 'frames.js', "&& !S.state.fm && !fmRange() ? calibrate()", "? calibrate()", 'the silent measuring also beside the FM receiver'),
    ('channels', 'core.js', "const byNum = () =>", "const byNum = () => false &&", 'Channels by: Number does nothing'),
    ('settings', 'store.js', "function applySetup(x) {", "function applySetup(x) {\n  return;", 'a saved set-up does nothing when clicked'),
    ('noradio', 'draw.js', "document.body.classList.toggle('noradio', !on);", "document.body.classList.toggle('noradio', false);", 'the cards are never pale'),
    ('audio', 'audio.js', "if (audioOk()) write(P.cmd.audio(", "if (false) write(P.cmd.audio(", 'the radio is never asked for its sound'),
    (
        'install',
        'start.js',
        "navigator.serviceWorker.register('sw.js')",
        "navigator.serviceWorker.register('no-such-worker.js')",
        'the service worker is never registered',
        'installs_and_opens_with_no_internet',
    ),
    ('install', 'index.html', 'id="autoStart" checked>', 'id="autoStart">', 'Start on connect is off at first load', 'first_load_as_it_is'),
    (
        'install',
        'draw.js',
        "      g.fillText(c.name, x + 8.5 * dpr, y);",
        "      g.fillText('\\u25be ' + c.name, x + 8.5 * dpr, y);",
        "a sign the font does not have, written on the spectrum",
        'first_load_as_it_is',
    ),
    (
        'install',
        'kscope.css',
        "  src: url(fonts/selawksb.woff2) format('woff2');",
        "  src: url(fonts/no-such-file.woff2) format('woff2');",
        'the semibold file of the font is not found',
        'first_load_as_it_is',
    ),
    (
        'audio',
        'audio.js',
        "open = sq === 1 || (sq === 0 && now - (S.gateT || 0) < SQ_HANG);",
        "open = true;",
        "the squelch of the computer's sound never closes",
        'audio_out_to_the_computer',
    ),
    ('audio', 'audio.js', "  avFeed(f.samples);\n", "", 'the Audio view gets no sound', 'rf_or_audio_in_the_spectrum_card'),
    (
        'audio',
        'audio.js',
        "  if (can && !S.av.timer) S.av.timer = setInterval(avTick, 50);",
        "  if (can && S.av.on && !S.av.timer) S.av.timer = setInterval(avTick, 50);",
        "the sound's waterfall stands while RF is shown",
        'rf_or_audio_in_the_spectrum_card',
    ),
    (
        'audio',
        'link.js',
        "  if (STARTS.includes(bytes[2]) && S.state.mode === 'idle'",
        "  if (false && STARTS.includes(bytes[2]) && S.state.mode === 'idle'",
        "an idle radio (a new app) is not told where the sound goes before it is started",
        'the_radio_goes_and_comes_back',
    ),
    ('audio', 'audio.js', "  let open = S.snd !== 'pc';", "  let open = true;", "the computer's squelch opens between stops", 'audio_out_to_the_computer'),
    (
        'audio',
        'audio.js',
        "    write(P.cmd.pause());\n    $('sweepInfo').textContent = 'sweep paused · Audio view';",
        "    $('sweepInfo').textContent = 'sweep paused · Audio view';",
        'the sweep is not paused for the FM radio in the Audio view',
        'fm_receiver_to_the_computer_and_what_is_kept',
    ),
    (
        'listen',
        'kscope.css',
        None,
        "\n.side:not(.unpin) .nowcard { box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15) !important; }\n",
        'no line round the pinned top card',
        'skipped_frequency_and_a_channels_play',
    ),
    (
        'threshold',
        'frames.js',
        "      if (S.scan !== scan || S.cthr !== cthr) return;\n",
        "",
        "the thresholds of a scan that is over go on being sent",
        'thresholds_of_a_scan_that_is_over_are_not_sent',
    ),
    (
        'audio',
        'audio.js',
        "    if (row || v.rows.some((r) => r)) {",
        "    if (row) {",
        "the sound's waterfall stands while no sound comes",
        'rf_or_audio_in_the_spectrum_card',
    ),
    (
        'audio',
        'audio.js',
        "  v.lineA = S.frozen ? 1 : !live ? 0 : fade ? 1 - Math.max(0, Math.min(1, (quiet - AV_QUIET) / (700 - AV_QUIET))) : 1;",
        "  v.lineA = S.frozen || live ? 1 : 0;",
        "the sound's line does not fade when the sound stops",
        'rf_or_audio_in_the_spectrum_card',
    ),
    (
        'audio',
        'kscope.css',
        None,
        "\n.audstats dd { white-space: nowrap; }\n.menu { grid-template-columns: auto; }\n",
        'a long line widens the menu',
        'rf_or_audio_in_the_spectrum_card',
    ),
    (
        'threshold',
        'mouse.js',
        "if (ev.clientX - r.left >= L && !S.learning && Math.abs(",
        "if (!S.learning && Math.abs(",
        'the threshold line is taken on the dBm scale too',
        'the_scale_is_the_scales_alone',
    ),
    (
        'threshold',
        'scan.js',
        "const THR_MIN = -128,",
        "const THR_MIN = -140,",
        'the threshold goes under what the radio can be told',
        'the_lowest_threshold_is_the_radios',
    ),
    (
        'audio',
        'audio.js',
        "S.player.push(f.samples, f.start);",
        "S.player.push(f.samples);",
        "the radio's mark is not passed on: the FM chip and the main receiver are joined, the filter changes early",
        'smooth_starts_stops_and_the_fm_chip_to_the_main_receiver',
    ),
    ('install', 'sw.js', "const WAIT = 3000;", "const WAIT = 60000;", 'the page waits for a network that does not answer'),
    (
        'audio',
        'audio.js',
        "  S.rec = Object.assign(new UA.Recorder(S.aud.rate), { name: f });",
        "  S.rec = Object.assign(new UA.Recorder(S.aud.rate, 36), { name: f });",
        'a recording kept in small pieces (as an array a frame)',
        'audio_out_to_the_computer',
    ),
    (
        'audio',
        'usbaudio.js',
        "      g.linearRampToValueAtTime(0, t + FADE);\n",
        "",
        'Radio or Mute stops the sound at once',
        'smooth_starts_stops_and_the_fm_chip_to_the_main_receiver',
    ),
    (
        'channels',
        'scan.js',
        ".sort((a, b) => (a.freq >= 28000000) - (b.freq >= 28000000) || a.index - b.index); /*",
        ".sort((a, b) => a.index - b.index); /*",
        'the page takes the sweep for channel order alone (the radio sweeps the VHF input\'s channels, then the UHF input\'s)',
    ),
    (
        'guide',
        'panes.js',
        "  if (document.querySelector('.kg-back')) return;",
        "  if (false) return;",
        "the page's keys act under the open guide",
        'guide_opens_reads_finds_and_closes',
    ),
    ('guide', 'controls.js', "$('guideRow').onclick = guideOpen;", "", "the gear's last row does not open the guide", 'guide_opens_reads_finds_and_closes'),
    ('install', 'sw.js', "  'KScope-PC.app',\n", "", 'the radio app is not kept for a page with no internet', 'installs_and_opens_with_no_internet'),
    (
        'install',
        'core.js',
        "const APP = '1.0.2';",
        "const APP = '1.0.3';",
        "the page says another radio app than the one it carries",
        'the_radio_app_it_carries',
    ),
    ('guide', 'controls.js', "  pics: globalThis.KScopeGuidePics,\n", "", "the guide's cables are not drawn", 'guide_on_a_phone'),
    ('guide', 'kscope.css', None, "\n.kg-dlg nav { flex-wrap: wrap; }\n", 'on a phone the chips wrap into many rows', 'guide_on_a_phone'),
    ('channels', 'scan.js', ".filter((v) => v !== ST833)", "", 'Points may pick 8.33k', 'step_833_the_airband'),
    ('channels', 'core.js', "Math.floor((2500 * k + 1) / 3)", "k * 833", '8.33k as 8.330 kHz, which drifts off the airband\'s channels', 'step_833_the_airband'),
    ('channels', 'controls.js', "else if (c.dataset.r === '118,137' && !no833()) setStep(ST833);", "", 'Air does not set 8.33k', 'step_833_the_airband'),
    ('channels', 'scan.js', " || (x === b833 && no833());", ";", '8.33k not greyed with a radio app older than 1.0.1', 'step_833_the_airband'),
    ('battery', 'battery.js', "bat.told = true;", "", 'a notice at every reading under 5 %', 'battery_colours_notice_and_the_radio_gone'),
    ('battery', 'kscope.css', "min-width: 9.9em;", "min-width: 0;", 'the bar moves when the per cent gets shorter', 'battery_in_the_bar'),
    ('battery', 'link.js', "    onBattery(null);\n    S.scan = null;", "    S.scan = null;", 'the battery stays in the bar with no radio', 'battery_colours_notice_and_the_radio_gone'),
    ('battery', 'link.js', "!verAtLeast(S.info.version, APP);", "false;", 'nothing said of an older radio app', 'versions_mode_tag_and_channel_number'),
    ('battery', 'kscope.css', "  top: -1px;", "  top: 0;", '"not connected" low in its bubble', 'not_connected_and_step_on_a_small_screen'),
    ('battery', 'kscope.css', "  .row:has(> .stepbox) {\n    display: block;", "  .row:has(> .stepbox) {\n    display: flex;", 'Step beside its name on a small screen', 'not_connected_and_step_on_a_small_screen'),
    ('battery', 'protocol.js', "percent: p.length > 3 ? p[3] : null", "percent: 50", 'the per cent is not the one the radio says', 'battery_colours_notice_and_the_radio_gone'),
    ('audio', 'kscope.css', "  .aout.pc .aout-g:first-child::before {\n    display: none;", "  .aout.pc .aout-g:first-child::before {\n    opacity: 1;", 'a line before REC with the chips on the next row', 'audio_out_fits_the_top_bar'),
    ('noradio', 'draw.js', "$('peRadios').classList.toggle('hidden', on || wait);", "", 'the radios named also when one is there', 'the_radios_on_connect_your_radio'),
    ('phone', 'kscope.css', "  .top.discon .logo {\n    margin-right: 0;", "  .top.discon .logo {\n    margin-right: 16px;", 'no room to spare in a phone\'s top bar', 'one_row_with_no_radio_at_every_phone'),
    ('battery', 'link.js', "if (S.demo === demo) parser.push(b);", "parser.push(b);", 'what the demo says after Stop demo is taken for a radio', 'battery_colours_notice_and_the_radio_gone'),
    ('battery', 'kscope.css', "    order: 7;\n    flex: 0 0 100%;", "    order: 7;\n    flex: none;", 'the battery on a row alone on a tablet', 'versions_mode_tag_and_channel_number'),
    ('battery', 'kscope.css', "  margin-left: -7px; /* over", "  margin-left: 7px; /* over", 'the version stands away from the name', 'versions_mode_tag_and_channel_number'),
    ('battery', 'link.js', ", bufferSize: 65536", "", 'the port with the browser\'s 255 bytes', 'a_radio_comes_with_an_older_app'),
    ('battery', 'frames.js', "(!S.demo && S.info.version !== f.version)", "false", 'another app started on the radio is taken for the one before', 'a_radio_comes_with_an_older_app'),
    ('battery', 'mouse.js', "(i) => i + 1)", "(i) => i)", "the channel's number from 0", 'versions_mode_tag_and_channel_number'),
    ('layout', 'panes.js', "const RW_MIN = 370;", "const RW_MIN = 340;", 'the side rail may be 340 px again (too narrow for six steps)', 'step_833_the_airband'),
    ('layout', 'scan.js', "for (const z of ['', '12px', '11px', '10px'])", "for (const z of [''])", "the Step grid's words never smaller at a narrow rail", 'narrowest_controls_with_a_wide_font'),
]
bad = 0
for n, (theme, f, old, new, what, *only) in enumerate(F):
    if sys.argv[1:] and theme not in sys.argv[1:]:
        continue
    d = os.path.join(TMP, f'{n}-{theme}')
    shutil.copytree(W, d)
    s = open(f'{d}/{f}').read()
    if old is None:
        s += new
    else:
        assert s.count(old) == 1, (theme, old, s.count(old))
        s = s.replace(old, new)
    open(f'{d}/{f}', 'w').write(s)
    r = subprocess.run([sys.executable, T, *(['--block', only[0]] if only else ['--only', theme]), '--web', d], capture_output=True, text=True, timeout=900)
    fails = [l[5:] for l in r.stdout.split('\n') if l.startswith('FAIL ')]
    oks = sum(1 for l in r.stdout.split('\n') if l.startswith('ok '))
    caught = r.returncode == 1 and fails
    bad += not caught
    print(
        f"{'caught' if caught else 'MISSED'}  {theme:10} {what}: {len(fails)} of {len(fails) + oks} checks fail; first: {fails[0][:90] if fails else '-'}",
        flush=True,
    )
shutil.rmtree(TMP, ignore_errors=True)
print('every fault was caught' if not bad else f'{bad} MISSED')
sys.exit(1 if bad else 0)
