/* KScope - a scanner the computer drives (F4HWN overlay app, UV-K1 / UV-K5 V3).
 *
 * The radio measures, the computer draws: KScope steps the receiver over a range or a list of
 * frequencies, reads the signal level at each, and sends the levels over the USB-C serial port to the
 * KScope page (Web Serial). It stops on a signal over the threshold and plays it on the radio's
 * speaker, or only reports it. The page sends the commands; the radio's keys pause, resume and skip.
 * Protocol: docs/PROTOCOL.md. Tuning and measuring as Spectrum3D does (the firmware repository's app):
 * REG_38/39 then REG_30 off and on, the glitch indicator polled, the first RSSI read discarded.
 * The input path (VHF / UHF LNA) is switched for each frequency, as the firmware's own scanner does.
 */
#include "kscope.h"

static const app_api_t *A;
static st_t *G;
#define g (*G)

/* ---- small helpers ---- */
static uint32_t rd32(const uint8_t *p) { return (uint32_t)p[0] | (uint32_t)p[1] << 8 | (uint32_t)p[2] << 16 | (uint32_t)p[3] << 24; }
static uint8_t *wr32(uint8_t *p, uint32_t v) { p[0] = (uint8_t)v; p[1] = (uint8_t)(v >> 8); p[2] = (uint8_t)(v >> 16); p[3] = (uint8_t)(v >> 24); return p + 4; }

/* ---- the serial link ---- */
static void send(uint8_t type, const uint8_t *p, uint8_t n)
{
    if (!g.lastrx) return;                           /* answers go out as soon as a frame came (the screen follows at the next look) */
    uint8_t f[4 + 80 + 1]; f[0] = 0xAB; f[1] = 0xCD; f[2] = type; f[3] = n;
    uint8_t s = (uint8_t)(type + n);
    for (uint8_t i = 0; i < n; i++) { f[4 + i] = p[i]; s = (uint8_t)(s + p[i]); }
    f[4 + n] = s;
    A->serial_write(PORT, f, (uint16_t)(5u + n));
}
static void send_state(void)
{
    uint8_t p[17]; p[0] = g.mode; p[1] = g.paused; wr32(p + 2, g.listen_f); p[6] = g.level; p[7] = g.stay; p[8] = 102;  /* the version: 1.0.2 (its three digits; 1.0.0 was 100, 0.2.1 21) */
    p[15] = (uint8_t)g.fmf; p[16] = (uint8_t)(g.fmf >> 8);   /* the FM chip's station (0.1 MHz), 0: off */
    for (uint8_t i = 0; i < 3; i++) { const uint16_t r = g.mode == M_LISTEN ? A->bk_read((uint8_t)(0x68u + i)) : 0x8000u; p[9 + 2 * i] = (uint8_t)r; p[10 + 2 * i] = (uint8_t)(r >> 8); }   /* CTCSS / DCS: the page decodes them */
    send(R_STATE, p, 17);
}
static void flush_points(uint8_t flags)
{
    if (!g.nchunk && !flags) return;
    g.pkt[0] = (uint8_t)(g.kind | flags | (g.mode == M_RANGE && g.count > 128u ? P_STRIDE4 : 0u)); g.pkt[1] = (uint8_t)g.chunk_first; g.pkt[2] = (uint8_t)(g.chunk_first >> 8); g.pkt[3] = (uint8_t)g.nchunk;
    send(R_POINTS, g.pkt, (uint8_t)(4u + g.nchunk));
    g.nchunk = 0;
}

/* ---- the receiver ---- */
static void tune(uint32_t f)
{
    void (*const w)(uint8_t, uint16_t) = A->bk_write;
    const uint16_t lna = f < F_VHF ? 0x04u : 0x08u;   /* GPIO4 VHF LNA / GPIO3 UHF LNA */
    if (lna != g.path) { g.path = lna; w(REG_GPIO, (uint16_t)((A->bk_read(REG_GPIO) & ~0x0Cu) | lna)); }
    w(REG_FREQ_LO, (uint16_t)f); w(REG_FREQ_HI, (uint16_t)(f >> 16)); w(REG_CTRL, 0); w(REG_CTRL, g.scan_ctrl);
}
/* 0.19: USB audio. While the audio blob streams (g.pump), every wait is its: it sends the frames for that long. */
static void wait(uint32_t ms) { if (g.pump) g.pump(ms); else A->delay_ms(ms); }
static void halt(void) { if (g.pump) g.pump(AUDIO_STOP); }   /* the stream ends (the blob clears g.pump); it starts again by itself in the main loop */
static uint8_t measure(void)                         /* dBm + 160 */
{
    wait(g.dwell);                                  /* ms more a point: 0 fast, 1 normal, 5 precise (the page sends it) */
    for (uint8_t guard = 50u; guard && (A->bk_read(REG_GLITCH) & 0xFFu) >= 200u; guard--) ;
    A->bk_read(REG_RSSI);
    const int16_t dbm = A->rssi_dbm();
    return (uint8_t)(dbm < -160 ? 0 : dbm > 95 ? 255 : dbm + 160);
}
static bool in_region(uint32_t f) { return f >= F_LO && f <= F_HI && (f < GAP_LO || f >= GAP_HI); }
static void aud(bool open)                           /* the audio opened and closed by the amplifier: no click (tested on a radio, 0.8) */
{
    halt();                                          /* the receiver moves, or the speaker changes: the stream stops first */
    A->audio_path(open); g.afon = open;
}
static void listen_off(void);
static void fm_play(uint16_t f)                      /* the FM chip plays f (0.1 MHz) beside the sweep; 0 = off */
{
    const app_api_t *const a = A;
    halt();
    if (g.mode == M_LISTEN) listen_off();             /* the main receiver goes back to sweeping */
    if (!f) { if (g.fmf) { a->fm_exit(); g.path = 0; } }   /* fm_exit puts its input path back: ours is set at the next tune */
    else {
        for (uint8_t b = 0; b < 4u; b++) if (f >= a->fm_lo(b) && f <= a->fm_hi(b)) { g.fmb = b; break; }
        uint32_t ms = 60u;
        if (g.fmf) { a->fm_mute(true); a->fm_set_freq(f, g.fmb); }   /* retune muted: no click */
        else {
            ms = 200u;                               /* from off the chip needs longer; and the main receiver's sound that waits in the page (0.15 s) ends before this one */
            a->fm_enter(f, g.fmb);                   /* the firmware opens the speaker with it */
            if ((g.acfg & (AUDIO_TOLD | AUDIO_SPK)) == AUDIO_TOLD) a->audio_path(false);   /* 0.20: Audio Out is Computer or Mute: closed again at once, not when the stream starts */
            a->fm_mute(true);                        /* 1.0.2: it hisses while it tunes: the start is muted, too */
        }
        a->delay_ms(ms); a->fm_mute(false);
    }
    g.fmf = f; g.dirty = 1; send_state();
}
static void listen_on(uint32_t f, bool am)
{
    const app_api_t *const a = A;
    aud(false);                                      /* the audio closed while the receiver moves: no click */
    const bool was = g.mode == M_LISTEN;
    if (!was) { flush_points(0); g.back = g.mode; g.mode = M_LISTEN; }
    g.listen_f = f; g.quiet = a->ticks_ms(); g.lthr = (uint8_t)(g.thr + 160 + g.loff);   /* 0.18: the sweep reads low (the level still rising); listening is judged against the threshold as listening reads it */
    tune(f);
    a->set_agc(true); a->bk_write(REG_CTRL, g.scan_ctrl | CTRL_AF_DAC);
    g.am = g.rxm == 2u || (g.rxm == 0u && am);
    a->set_af(g.rxm == 3u ? 5u : g.am ? APP_AF_AM : APP_AF_FM);   /* FM, AM or USB (BASEBAND2); the amplifier opens and closes the audio */
    a->bk_write(0x51u, 0x0300u);                     /* the tone detector: CTCSS / DCS read while listening (as the firmware's scan does) */
    if (g.rxg) a->set_agc(false);                    /* a fixed gain from the page: no AGC */
    a->delay_ms(80);                                 /* settled before the audio opens */
    aud(g.sq != 2u);                                 /* the squelch decides from here (Off: stays closed) */
    g.dirty = 1; send_state();
}
static void advance(void)
{
    const uint8_t st = g.mode == M_RANGE && g.count > 128u ? 4u : 1u;
    g.idx = (uint16_t)(g.idx + st);
    if (g.idx >= g.count) {                          /* the end of a pass */
        if (++g.phase >= st) { g.phase = 0; flush_points(P_END); } else flush_points(0);
        g.idx = g.phase; if (g.idx >= g.count) g.idx = 0;
        g.cur = 0; g.band = 0;                       /* a channel scan starts again at the first ticked channel */
    }
}
static void listen_off(void)
{
    aud(false); A->delay_ms(20); A->set_af(APP_AF_MUTE); A->set_agc(false); A->bk_write(0x51u, g.r51);   /* the amplifier off first: no click */
    g.mode = g.back == M_LISTEN ? M_IDLE : g.back; g.stay = 0; g.listen_f = 0;
    if (g.mode == M_RANGE || g.mode == M_LIST) advance();
    g.listen_mem = 0xFFFFu;
    A->bk_write(REG_CTRL, g.scan_ctrl);
    g.dirty = 1; send_state();
}
/* ---- a channel scan: every ticked memory channel (all 1024 if ticked). No table: each channel's frequency is read from the
   radio's memory when its turn comes. Two passes a sweep: the channels on the VHF input (under 280 MHz) by number, then those
   on the UHF input by number - in channel order alone a memory that pairs VHF and UHF channels jumped bands at every step, and
   the receiver read the level before it had settled: noise 15 - 25 dB high and jumpy, short false stops (the owner's radio).
   A channel's place in the sweep is its index in POINTS and THR. ---- */
static uint16_t ticked(uint16_t m) { while (m < APP_MR_COUNT && !((g.sel[m >> 3] >> (m & 7u)) & 1u)) m++; return m; }   /* the next ticked channel from m */
static uint32_t chf(uint16_t m) { app_mr_channel_t c; return m < APP_MR_COUNT && A->mr(APP_MR_READ, m, &c) >= 0 ? c.rx_frequency : 0u; }
static uint16_t next_ch(uint16_t *cur, uint8_t *band, uint32_t *f)   /* the next channel of the sweep from *cur in pass *band; APP_MR_COUNT: none (f 0) */
{
    for (;;) {
        const uint16_t m = ticked(*cur);
        if (m >= APP_MR_COUNT) { if (*band) { *f = 0; return m; } *band = 1; *cur = 0; continue; }
        *cur = (uint16_t)(m + 1u); *f = chf(m);
        if ((uint8_t)(*f >= F_VHF) == *band) return m;   /* a channel that cannot be read (0) is in the first pass */
    }
}
static void skip_it(void)                            /* leave the station out for the rest of the session */
{
    if (g.back == M_LIST) { uint16_t cur = 0; uint8_t band = 0; uint32_t f; for (uint16_t i = 0; i < g.count; i++) { next_ch(&cur, &band, &f); if (f == g.listen_f) g.cthr[i] = 255u; } }   /* every channel on it: the same frequency in two lists, or a listen the page asked for */
    else if (g.nskip < SKIP_MAX) g.skip[g.nskip++] = g.listen_f;
    uint8_t p[4]; wr32(p, g.listen_f); send(R_SKIPPED, p, 4);   /* the page lists it (also a skip made with F) */
    listen_off();
}
static bool skipped(uint32_t f) { for (uint8_t i = 0; i < g.nskip; i++) if (g.skip[i] == f) return true; return false; }

/* one step of a sweep: measure the next point, report it, maybe stop on it */
__attribute__((noinline)) static void step(void)
{
    uint32_t f;
    if (g.mode == M_RANGE) f = g.first + (g.step == STEP_833 ? (uint32_t)A->uidivmod((uint32_t)g.idx * 2500u + 1u, 3u) : (uint32_t)g.idx * g.step);   /* 1.0.1: 833 is 25/3 kHz exact (the airband's 8.33 kHz channels), each point rounded to 10 Hz: no drift */
    else g.lastmem = next_ch(&g.cur, &g.band, &f);   /* a channel that cannot be read keeps its place, level 0 */
    uint8_t v = 0;
    if (in_region(f)) { tune(f); v = measure(); }
    if (!g.nchunk) g.chunk_first = g.idx;
    g.pkt[4 + g.nchunk++] = v;
    const uint8_t th = g.mode == M_LIST && g.cthr[g.idx] ? g.cthr[g.idx] : (uint8_t)(g.thr + 160);   /* a channel's own threshold, or the common one */
    const bool over = v && v >= th && !skipped(f);
    if (g.nchunk == CHUNK) flush_points(0);
    if (over && g.act == 0u && !g.paused && !g.fmf) { listen_on(f, f >= AIR_LO && f <= AIR_HI);   /* 1.0.1: Mode Auto is AM in the airband on the radio's own stops too (it was FM) */ g.lthr = (uint8_t)(th + g.loff); g.listen_mem = g.back == M_LIST ? g.lastmem : 0xFFFFu; return; }
    advance();
}

/* ---- commands from the computer ---- */
static void run(uint8_t k);
static void start(uint8_t mode, uint16_t count)
{
    if (g.mode == M_LISTEN) listen_off();
    g.mode = count ? mode : M_IDLE; g.kind = mode == M_RANGE ? 0 : 1; g.count = count; g.idx = 0; g.nchunk = 0; g.phase = 0; g.cur = 0; g.band = 0;   /* a new channel scan from its first channel (not where the last one was) */
    g.paused = 0;
    g.dirty = 1; send_state();
}
__attribute__((noinline)) static void command(uint8_t type, const uint8_t *p, uint8_t n)
{
    switch (type) {
    case C_HELLO: send_state(); break;
    case C_RANGE: {
        if (n < 9) break;
        uint32_t f = rd32(p); uint16_t st = (uint16_t)(p[4] | p[5] << 8), cnt = (uint16_t)(p[6] | p[7] << 8);
        if (!st) break;
        g.first = f; g.step = st; g.dwell = p[8] > 9u ? 9u : p[8];
        start(M_RANGE, cnt);
        break; }
    case C_LIST_ADD: case C_THR: {                   /* the bitmap (128 bytes: u8 first) or the channels' thresholds (1024: u16 first), then bytes */
        const uint8_t s = type == C_THR ? 2u : 1u;
        uint8_t *const t = s == 2u ? g.cthr : g.sel; const uint16_t max = s == 2u ? APP_MR_COUNT : SEL_BYTES, o = (uint16_t)(p[0] | (s == 2u && n > 1u ? p[1] << 8 : 0));
        for (uint8_t i = s; i < n && o + i - s < max; i++) t[o + i - s] = p[i];
        break; }
    case C_LIST_START: if (n >= 4) {                 /* wait, how many are ticked, flags (bit 0: read once), the group's name */
        uint16_t c = (uint16_t)(p[1] | p[2] << 8), got = 0;
        for (uint16_t i = 0; i < SEL_BYTES; i++) for (uint8_t b = g.sel[i]; b; b &= (uint8_t)(b - 1u)) got++;
        if (c > got) c = got;                        /* 0.2.1: no more than are ticked (a lost frame of the ticks: not the last list's leftovers) */
        for (uint8_t k = 0; k < 12u; k++) g.gname[k] = (char)(4u + k < n ? p[4 + k] : 0);
        g.dwell = p[0] > 9u ? 9u : p[0]; if (g.fmf) fm_play(0); start(M_LIST, c); } break;   /* the FM chip off: beside it the sweep stops on nothing */
    case C_RULE: if (n >= 3) { g.thr = (int8_t)p[0]; g.act = p[1] > 2u ? 2u : p[1]; g.hold = p[2] ? p[2] : 1u; if (n > 3u) g.loff = p[3];
        if (g.stay) g.lthr = (uint8_t)(g.thr + 160 + g.loff); } break;   /* 0.18: a 4th byte. 0.2.1: staying where the page said, the squelch's Auto follows a new threshold */
    case C_FM: if (n >= 2) fm_play((uint16_t)(p[0] | p[1] << 8)); break;
    case C_LISTEN: if (n >= 5 && in_region(rd32(p))) { if (g.fmf) fm_play(0); listen_on(rd32(p), p[4] != 0); g.stay = 1; g.listen_mem = 0xFFFFu; } break;   /* listening already: it only moves */
    case C_RESUME: g.paused = 0; g.dirty = 1; if (g.mode == M_LISTEN) listen_off(); else send_state(); break;   /* 0.2.1: the screen too (while the sound streams it stood on PAUSED) */
    case C_SKIP: if (g.mode == M_LISTEN) skip_it(); break;
    case C_PAUSE: if (g.mode == M_LISTEN) listen_off(); g.paused = 1; g.dirty = 1; send_state(); break;   /* listening: it stops listening too */
    case C_SQ: if (n) g.sq = p[0]; break;
    case C_STOP: fm_play(0); g.mode = M_IDLE; g.dirty = 1; send_state(); break;   /* everything stops: idle (fm_play(0) ends a listening and the FM chip) */
    case C_CHANNELS: case C_RX: case C_FMCH: case C_UNSKIP: case C_AUDIO: run(B_CMD); break;   /* 0.19: the rare ones are a blob in the assets (cmd_blob.c): it reads the frame in g.rx */
    }
}
__attribute__((noinline)) static void poll_serial(void)
{
    const uint8_t host = g.lastrx && A->ticks_ms() - g.lastrx < 5000u ? 1u : 0u;   /* a frame in the last 5 s (the page sends ALIVE every 2 s): a pulled cable shows "waiting" */
    if (host != g.host) { g.host = host; g.rxn = 0; g.dirty = 1; if (!host && g.mode == M_LISTEN) listen_off(); if (!host) { if (g.fmf) fm_play(0); g.mode = M_IDLE; } }
    uint8_t b[64]; uint16_t n;
    while ((n = A->serial_read(PORT, b, sizeof b))) {
        for (uint16_t i = 0; i < n; i++) {
            const uint8_t c = b[i];
            if (g.rxn < 2u) { g.rxn = c == (g.rxn ? 0xCDu : 0xABu) ? (uint8_t)(g.rxn + 1u) : (uint8_t)(c == 0xABu); continue; }
            g.rx[g.rxn++] = c;                           /* rx[2] type, rx[3] len, payload, sum */
            if (g.rxn == 4u && c > 72u) { g.rxn = 0; continue; }
            if (g.rxn > 4u && g.rxn == (uint8_t)(5u + g.rx[3])) {
                uint8_t sum = 0; for (uint8_t k = 2; k < g.rxn - 1u; k++) sum = (uint8_t)(sum + g.rx[k]);
                if (sum == c) { g.lastrx = A->ticks_ms(); command(g.rx[2], g.rx + 4, g.rx[3]); }
                g.rxn = 0;
            }
        }
    }
}

/* ---- code blobs in the assets, copied into the arena and run there (as KChat's) ----
 * 0 - 3 the screens, each behind the helper library; 4 the rare commands; 5 the USB audio, which stays in the arena
 * and is called again (g.pump) until it is stopped: so every blob stops the stream first. */
__attribute__((noinline)) static void run(uint8_t k)
{
    static const uint16_t off[6] = { BLOB_IDLE, BLOB_RANGE, BLOB_LIST, BLOB_LISTEN, BLOB_CMD, BLOB_AUDIO },
                          len[6] = { BLOB_IDLE_LEN, BLOB_RANGE_LEN, BLOB_LIST_LEN, BLOB_LISTEN_LEN, BLOB_CMD_LEN, BLOB_AUDIO_LEN };
    halt();
    uint8_t *b = (uint8_t *)g.arena;
    const uint16_t n = len[k], lib = k < B_CMD ? BLOB_LIB_LEN : 0u;
    if (lib) A->asset_read(BLOB_LIB, b, lib);            /* the helpers, then the screen behind them */
    A->asset_read(off[k], b + lib, n);
    const uint16_t *r = (const uint16_t *)(b + lib + n - 2u);   /* its absolute addresses, from the end: */
    for (uint16_t i = *r; i; i--) *(uint32_t *)(b + *--r) += (uint32_t)b;   /* moved to where it runs */
    ((blob_t)((uintptr_t)(b + lib) | 1u))(A, G);
}
/* ---- the battery (1.0.2) ----
 * While an app runs the firmware does not read the battery: the level on the screen stood, and nothing warned. So once a second the
 * app reads it and tells the page (0x8A). With no stream: the firmware's own reading (it shows the mean of four).
 * NEVER battery_sample() while the stream runs: it waits for the end-of-conversion flag with no way out, and the DMA takes that flag.
 * There the ADC's inserted ("injected") conversion reads the battery's channel between two samples of the sound: the stream goes on,
 * and the result has a register of its own. It is a bare number, so the volts are the firmware's last ones times raw / the first raw.
 * It must not meet a sample of the sound: now and then the sampler stood then (tried on a radio, 23 December 2026). */
#define ADC1_REG  ((volatile uint32_t *)0x40012400u)   /* [2] CR2, [15] JSQR, [16] JDR1 */
#define TIM3_CNT  (*(volatile uint32_t *)0x40000424u)
__attribute__((noinline)) static void battery(void)
{
    static uint16_t last;
    volatile uint32_t *const adc = ADC1_REG;
    if (g.pump && g.aidx == last) halt();            /* no sample for a second: the sampler stands. Stopped here, started anew by the main loop */
    last = g.aidx;
    if (!g.pump) A->battery_sample();
    uint32_t v = *A->sys_battery_voltage;
    if (g.pump) {
        const uint32_t raw = adc[16];                /* the reading asked for a second ago */
        adc[15] = 8u << 15;                          /* one conversion, the battery's channel */
        for (uint32_t n = 1000u; n; n--) {           /* TIM3 starts a sample at 0; it takes 216 cycles, the next comes at 1250 (38.4k) or later */
            __asm volatile("cpsid i");
            if (TIM3_CNT - 300u < 400u) { adc[2] |= 0x20F000u; n = 1u; }   /* JSWSTART, JEXTTRIG, JEXTSEL software */
            __asm volatile("cpsie i");
        }
        if (!g.bat0) g.bat0 = 1u;                    /* what the register held before is another stream's */
        else if (raw) { if (g.bat0 == 1u) g.bat0 = (uint16_t)raw; v = (uint32_t)A->uidivmod(v * raw, g.bat0); }
    }
    const uint32_t p = *(const uint8_t *)A->sys_battery_type | v << 8 | (uint32_t)A->sys_battery_percent(v) << 24;   /* the per cent by the firmware's own curve: each radio and battery has its own */
    if (g.host) send(R_BATTERY, (const uint8_t *)&p, 4);
}
/* ---- the radio's own screen ---- */
__attribute__((noinline)) static void draw(void)
{
    halt();                                          /* 0.2.1: the sampler stops before the screen is cleared - its ring is the frame buffer, and a
                                                        sample written during the clear stayed on the screen as a few dots */
    A->display_clear();
    run(!g.host || g.mode == M_IDLE ? S_IDLE : g.mode == M_RANGE ? S_RANGE : g.mode == M_LIST ? S_LIST : S_LISTEN);
    A->blit_page(8);
    g.dirty = 0; g.drawn = A->ticks_ms();
}

__attribute__((section(".text.entry"), used))
void app_main(const app_api_t *api)
{
    st_t st;
    A = api; G = &st;
    for (uint32_t i = 0; i < sizeof st; i++) ((uint8_t *)&st)[i] = 0;
    g.thr = -100; g.hold = 30; g.dwell = 1; g.listen_mem = 0xFFFFu;
    g.gpio0 = api->bk_read(REG_GPIO); g.r43 = api->bk_read(0x43u); g.r13 = api->bk_read(0x13u); g.r51 = api->bk_read(0x51u);                 /* the input path as the firmware left it: put back at the end */
    api->audio_path(false); api->set_af(APP_AF_MUTE); api->set_agc(false);
    g.scan_ctrl = api->bk_read(REG_CTRL) & ~CTRL_AF_DAC;
    api->backlight_on();
    g.dirty = 1;
    uint32_t last_key = 0; uint8_t prev = api->get_key();
    for (;;) {
        poll_serial();
        const uint32_t now = api->ticks_ms();
        if (g.mode == M_LISTEN) {
            const uint8_t v = measure(); g.level = v;
            const uint8_t open = (uint8_t)(g.sq == 1u || (g.sq == 0u && v >= g.lthr));
            if (open != g.afon) aud(open);              /* the squelch: auto (on a signal), open, or off */
            if (v >= g.lthr) g.quiet = now;
            else if (!g.stay && g.hold != 255u && g.back != M_IDLE && now - g.quiet >= (uint32_t)g.hold * 100u) listen_off();   /* hold: 0.1 s units, 255 never */
            static uint32_t sent; if (now - sent >= 200u) { sent = now; send_state(); }
            wait(20);
        } else if ((g.mode == M_RANGE || g.mode == M_LIST) && !g.paused) {
            for (uint8_t i = 0; i < 16u && (g.mode == M_RANGE || g.mode == M_LIST); i++) step();
        } else wait(10);
        api->backlight_update();                      /* the radio's own backlight time: the screen goes dark by itself */
        if (now - last_key >= 30u) {
            last_key = now;
            const uint8_t k = api->get_key();
            if (k != prev) {
                prev = k;
                if (k != APP_KEY_INVALID) api->backlight_on();
                if (k == APP_KEY_WAKE) g.dirty = 1;      /* no saver since 0.2.1 (build.sh): kept for a firmware that sends it anyway */
                if (k == APP_KEY_EXIT) { if (g.fmf) fm_play(0); break; }
                if (k == APP_KEY_MENU && g.fmf) fm_play(0);
                else if (k == APP_KEY_MENU) {
                    if (g.mode == M_LISTEN) listen_off();
                    else if (g.mode != M_IDLE) { g.paused = (uint8_t)!g.paused; g.dirty = 1; send_state(); }
                }
                if (k == APP_KEY_F && g.mode == M_LISTEN) skip_it();
            }
        }
        if (g.dirty || (!g.pump && now - g.drawn >= 500u)) draw();   /* while the audio streams the screen stands: only a change draws */
        { static uint32_t t; if (now - t >= 1000u) { t = now; battery(); } }
        if (!g.pump && (g.acfg & AUDIO_ON) && (g.mode == M_LISTEN || g.fmf)) { g.bat0 = 0; for (uint8_t i = 4; i; i--) A->battery_sample(); run(B_AUDIO); }   /* something to hear, and the page wants it: the stream starts (again) */
    }
    if (g.mode == M_LISTEN) listen_off();
    api->audio_path(false);
    api->bk_write(REG_CTRL, g.scan_ctrl);
    api->bk_write(REG_GPIO, g.gpio0); api->bk_write(0x43u, g.r43); api->bk_write(0x13u, g.r13); api->bk_write(0x51u, g.r51);
    api->set_agc(true);
}
