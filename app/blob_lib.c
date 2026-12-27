/* KScope: the helpers of the screen blobs. Linked first in every blob (the same bytes each time),
 * copied with the screen into the stack and run there; A and G are set by the screen's entry. */
#include "blob_lib.h"
const app_api_t *A;
st_t *G;
uint32_t udiv(uint32_t a, uint32_t b) { return (uint32_t)A->uidivmod(a, b); }
uint8_t len(const char *s) { uint8_t n = 0; while (s[n]) n++; return n; }
char *num(char *o, uint32_t v) { char t[10]; uint8_t n = 0; do { const uint32_t q = udiv(v, 10u); t[n++] = (char)('0' + v - q * 10u); v = q; } while (v); while (n) *o++ = t[--n]; *o = 0; return o; }
char *mhz(char *o, uint32_t f)                     /* 10 Hz units -> "433.500" */
{
    const uint32_t m = udiv(f, 100000u); o = num(o, m); *o++ = '.';
    const uint32_t k = udiv(f - m * 100000u, 100u) + 1000u;      /* 1xyz: three digits with their zeros */
    char t[8]; num(t, k); *o++ = t[1]; *o++ = t[2]; *o++ = t[3]; *o = 0; return o;
}
char *str(char *o, const char *s) { while (*s) *o++ = *s++; *o = 0; return o; }
static char *tget(uint16_t o, char *b) { A->asset_read(o, b, 40); b[39] = 0; return b; }
char *strT(char *o, uint16_t t) { char b[40]; return str(o, tget(t, b)); }
static uint8_t cap(const char *k, uint8_t x, uint8_t line, bool st) { const uint8_t e = (uint8_t)(x + len(k) * 4u); A->print_inverse(k, x, line, st, true, e); return (uint8_t)(e + 4u); }
uint8_t capT(uint16_t t, uint8_t x, uint8_t line) { char b[40]; return cap(tget(t, b), x, line, false); }
void ty(const char *s, uint8_t x, uint8_t y) { A->print_tiny(s, x, y, false, true); }
void tyT(uint16_t t, uint8_t x, uint8_t y) { char b[40]; ty(tget(t, b), x, y); }
void status(uint16_t midT)                         /* KSCOPE, the word in the middle, the battery */
{
    char b[40];
    A->status_clear(); const uint8_t x = cap(tget(T_KSCOPE, b), 3, 0, true);
    A->print_tiny(tget(T_VER, b), x, 1, true, true);   /* the version after the name, with no bubble (1.0.2, issue #9) */
    if (midT) {   /* 3 to the right of the middle: between the version and the battery */ tget(midT, b); cap(b, (uint8_t)(66u - len(b) * 2u), 0, true); }
    A->draw_battery(); A->blit_page(0);
}
void dots(uint8_t y) { for (uint8_t x = 0; x < 128; x += 2) A->draw_line(A->fb, x, y, x, y, true); }
void keys(uint16_t m, uint16_t star)               /* M ..., F ... (in the middle), EXIT STOP */
{
    dots(45); uint8_t x = capT(T_M, 3, 6); tyT(m, x, 49);
    if (star) { x = capT(T_STAR, 51, 6); tyT(star, x, 49); }
    x = capT(T_EXIT, 89, 6); tyT(T_STOP, x, 49);
}
void bar(uint8_t x, uint8_t y, uint8_t w, uint8_t lv)   /* a frame w wide, filled for the level */
{
    A->draw_rect(A->fb, x, y, (int16_t)(x + w + 3u), (int16_t)(y + 4u), true);
    uint8_t n = lv > 30u ? (uint8_t)udiv((uint32_t)(lv - 30u) * w, 90u) : 0u;
    if (n > w) n = w;
    if (n) A->draw_line(A->fb, (int16_t)(x + 2u), (int16_t)(y + 2u), (int16_t)(x + 1u + n), (int16_t)(y + 2u), true);
}
void name_of(uint16_t mem, char *o)                /* a memory channel's name (empty for none) */
{
    app_mr_channel_t c; o[0] = 0;
    if (mem != 0xFFFFu && A->mr(APP_MR_READ, mem, &c) >= 0) { for (uint8_t k = 0; k < 10; k++) o[k] = c.name[k]; o[10] = 0; }
}
