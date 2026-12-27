#!/usr/bin/env python3
# KScope's texts as assets (read with asset_read): kscope_assets.bin + kscope_assets.h (T_* offsets)
import os, sys
T = [('T_KSCOPE', 'KSCOPE'), ('T_VER', os.environ['APP_VER']), ('T_USB', 'USB'), ('T_PAUSED', 'PAUSED'), ('T_LISTEN', 'LISTEN'), ('T_STAY', 'STAY'),
     ('T_M', 'M'), ('T_STAR', 'F'), ('T_EXIT', 'EXIT'), ('T_STOP', 'STOP'), 
     ('T_PAUSE', 'PAUSE'), ('T_RESUME', 'RESUME'), ('T_CONT', 'CONTINUE'), ('T_FMB', ' ON FM CHIP'), ('T_SKIP', 'SKIP'), ('T_FMOFF', 'FM OFF'),
     
     ('T_MHZ', 'MHZ'), ('T_TO', 'TO'), ('T_LIST', 'LIST: '), ('T_CH', ' CHANNELS'), ('T_DBM', ' DBM'),
     ('T_CONN', 'CONNECTED: CHOOSE ON THE PAGE'), ('T_W1', 'CONNECT USB-C TO A COMPUTER'), ('T_W2', 'AND OPEN IN CHROME OR EDGE:'),
     ('T_W3', 'DOBRISHINOV.GITHUB.IO'), ('T_W4', '/UVK1-KSCOPE'), ('T_WAIT', 'WAITING'), ('T_CLOSE', 'CLOSE')]
blob, h = b'', ['/* made by gen_assets.py */']
for name, s in T:
    h.append(f'#define {name} {len(blob)}u'); blob += s.encode() + b'\0'
blob += b'\0' * 40                                       # reads of 40 bytes never run past the end
here = os.path.dirname(os.path.abspath(__file__))
# the screens' code blobs (build.sh makes them; the first pass, for the texts' offsets, has none yet)
parts = [('BLOB_LIB', 'blob_lib.bin'), ('BLOB_IDLE', 'scr_idle.bin'), ('BLOB_RANGE', 'scr_range.bin'), ('BLOB_LIST', 'scr_list.bin'), ('BLOB_LISTEN', 'scr_listen.bin'),
         ('BLOB_CMD', 'cmd_blob.bin'), ('BLOB_AUDIO', 'audio_blob.bin')]   # the last two stand alone: no library before them
lens = {}
for name, f in parts:
    fp = os.path.join(here, f); data = open(fp, 'rb').read() if os.path.exists(fp) else b'\0\0'
    while len(blob) % 4: blob += b'\0'
    h.append(f'#define {name} {len(blob)}u'); h.append(f'#define {name}_LEN {len(data)}u'); blob += data; lens[name] = len(data)
h.append(f'#define BLOB_MAX {max(lens["BLOB_LIB"] + max(lens[n] for n, _ in parts[1:5]), lens["BLOB_CMD"], lens["BLOB_AUDIO"])}u')
open(sys.argv[1], 'wb').write(blob); open(sys.argv[2], 'w').write('\n'.join(h) + '\n')
