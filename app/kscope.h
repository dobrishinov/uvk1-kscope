/* KScope: what the app and its screen blobs share (the state, the modes, the texts' offsets) */
#ifndef KSCOPE_H
#define KSCOPE_H
#include "app_api.h"
#include "kscope_assets.h"
#define REG_FREQ_LO 0x38u
#define REG_FREQ_HI 0x39u
#define REG_CTRL    0x30u
#define REG_GLITCH  0x63u
#define REG_RSSI    0x67u
#define CTRL_AF_DAC (1u << 9)
#define PORT        APP_SERIAL_USB
#define SEL_BYTES   (APP_MR_COUNT / 8u)        /* the ticked memory channels: one bit each, all 1024 */
#define CHUNK       48u                         /* levels in one POINTS frame */
#define SKIP_MAX    32u                        /* skipped range frequencies (channels: a threshold of 255) */

/* frames: AB CD type len payload sum (sum = type + len + payload, 8 bits) */
enum { C_HELLO = 1, C_RANGE, C_LIST_CLEAR, C_LIST_ADD, C_LIST_START, C_CHANNELS, C_RULE, C_LISTEN, C_RESUME, C_SKIP, C_PAUSE, C_STAY, C_SQ, C_ALIVE, C_THR, C_AMP_UNUSED, C_UNSKIP, C_STOP, C_SQM_UNUSED, C_RX, C_FM, C_FMCH, C_AUDIO };   /* 20: the receiver's mode / filter / gain; 21: broadcast FM by the BK1080 */   /* 16, 19: 0.7-0.8 only */
enum { R_INFO = 0x81, R_POINTS, R_CHANNEL, R_STATE, R_HIT_UNUSED, R_END, R_LISTNAME, R_SKIPPED, R_FMCH, R_BATTERY };   /* 0x85 HIT: up to 0.3 (the page follows STATE now) */
#define P_STRIDE4 0x20u                         /* POINTS: every 4th point (an interlaced pass) */
#define P_END     0x40u                         /* POINTS: the last frame of a sweep */
enum { M_IDLE, M_RANGE, M_LIST, M_LISTEN };
enum { S_IDLE, S_RANGE, S_LIST, S_LISTEN, B_CMD, B_AUDIO };   /* the blobs: four screens (behind the helper library), the rare commands, the USB audio */
#define AUDIO_ON   0x40u
#define AUDIO_RAW  0x10u
#define AUDIO_SPK  0x20u                        /* the FM chip's sound on the radio's speaker too */
#define AUDIO_TOLD 0x80u                        /* the page said where the sound goes (never sent by it: the app sets it) */
#define AUDIO_STOP 0xFFFFFFFFu   /* the FM chip is a player beside them (g.fmf), not a mode (0.11) */

/* what the receiver can tune: 18 - 630 MHz and 840 - 1300 MHz; the input path (REG_33: VHF LNA below 280 MHz,
   UHF LNA above) is switched as the firmware's BK4819_PickRXFilterPathBasedOnFrequency switches it */
#define STEP_833 833u                          /* RANGE's step 833: 25/3 kHz exact, not 8.330 (1.0.1) */
#define AIR_LO 10800000u                        /* the airband, AM with Mode Auto (as the page's) */
#define AIR_HI 13700000u
#define F_VHF  28000000u                        /* under it the VHF input (LNA), from it the UHF input */
#define F_LO   1800000u
#define F_HI   130000000u
#define GAP_LO 63000000u
#define GAP_HI 84000000u
#define REG_GPIO 0x33u

/* Bytes first, then u16, u32, the arrays last (1.0.2): the fields used most stay in the reach of the short load and store instructions,
 * which is what made room for the battery. A field added in the middle of the arrays can cost a hundred bytes of code. */
typedef struct {
    uint8_t  mode, back, paused, stay, dwell, act, hold, nskip, host, kind, level, dirty, sq, afon, rn;
    int8_t   thr;
    uint8_t  rxm, rxf, rxg, fmb;                /* the page's receiver: mode (0 auto, 1 FM, 2 AM, 3 USB), filter, gain; the FM chip's band */
    uint8_t  phase, lthr, am, loff;             /* the interlaced pass; the station's threshold (dBm + 160); listening on AM; how much more listening reads than the sweep (dB, from the page) */
    uint8_t  band;                              /* a channel scan's pass, 0 the VHF input's channels, 1 the UHF input's */
    uint8_t  rxn;                               /* the bytes of rx in use */
    uint8_t  acfg;                              /* 0.19: the USB audio the page asked for: bits 0-1 rate (9.6 kHz << r), 4 RAW, 6 on (the audio frame's cfg) */
    uint16_t idx, count, step, scan_ctrl, nchunk, chunk_first, path, gpio0, cur;   /* cur: a channel scan's next memory channel to look at */
    uint16_t listen_mem, lastmem;               /* the memory channel listened to; measured last */
    uint16_t r43, r13, r51, fmf;                /* the filter, gain and tone registers as the firmware left them; the FM station (0.1 MHz) */
    uint16_t aidx;                              /* the next sample's number on the sample clock: it goes on over a restart */
    uint16_t bat0;                              /* 1.0.2: the first inserted battery reading of this stream (0: none asked for yet, 1: asked for) */
    uint32_t first, listen_f, quiet, drawn;
    uint32_t lastrx;                            /* the last frame from the page: none for 5 s = no computer */
    uint32_t (*pump)(uint32_t ms);              /* the audio blob while it streams: frames out for ms milliseconds; ms = AUDIO_STOP ends it. 0: no stream */
    uint8_t  pkt[4 + CHUNK];                    /* a POINTS frame: kind, first index, n, then the levels */
    uint8_t  rx[80];
    char     gname[13];                         /* the group's name, from the page */
    uint8_t  sel[SEL_BYTES];                    /* the memory channels to sweep */
    uint32_t skip[SKIP_MAX];
    uint8_t  cthr[APP_MR_COUNT];                /* each channel's own threshold from the page, by its place in the sweep (0: the common one, 255: skipped) */
    uint32_t arena[(BLOB_MAX + 3u) / 4u];       /* where a blob runs: a screen behind the helpers, the commands' blob, or the audio blob while it streams */
} st_t;
typedef void (*blob_t)(const app_api_t *api, st_t *state);
#endif
