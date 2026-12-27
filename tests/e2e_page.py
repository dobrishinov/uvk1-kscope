#!/usr/bin/env python3
"""The page with its demo radio in a real browser (Playwright + Chromium).

    python3 tests/e2e_page.py                          every check
    python3 tests/e2e_page.py --only waterfall,trace   the blocks of those themes
    python3 tests/e2e_page.py --block picture_card_pale   one block
    python3 tests/e2e_page.py --whole-pixels       with the words as wide as on GitHub: run it so before a push
    python3 tests/e2e_page.py --list                   the themes, and the blocks of each

The checks are in tests/page/test_<theme>.py; what they share is in tests/page/common.py.
"""

import asyncio
import importlib
import os
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page'))
from common import A, BLOCKS, ONLY, THEMES, Browser, check, fails  # noqa: E402

for theme in THEMES:
    importlib.import_module('test_' + theme)

if A.list:
    for theme, what in THEMES.items():
        print(f'{theme:10} {what}')
        for themes, fn in BLOCKS:
            if theme in themes:
                print(f'{"":10}   {fn.__name__}' + (f'  (also: {", ".join(t for t in themes if t != theme)})' if len(themes) > 1 else ''))
    sys.exit(0)


async def main():
    async with async_playwright() as p:
        b = Browser(await p.chromium.launch(**({'executable_path': A.chrome} if A.chrome else {}), args=['--no-sandbox', *(['--font-render-hinting=full'] if A.whole_pixels else [])]))
        for themes, fn in BLOCKS:
            if (ONLY and not ONLY & set(themes)) or (A.block and A.block != fn.__name__):
                continue
            try:
                await fn(b)
            except Exception as e:  # a block that cannot go on is one failure; the others still run
                check(f'{fn.__name__}: ran to its end', False, f'{type(e).__name__}: {str(e)[:300]}')
            for cx in b.contexts:
                await cx.close()
        await b.close()


if A.block and A.block not in [fn.__name__ for _, fn in BLOCKS]:
    sys.exit('no such block: ' + A.block + ' (see --list)')
asyncio.run(main())
print(f'{len(fails)} FAILED' if fails else 'PASS')
sys.exit(1 if fails else 0)
