# Publishing KScope

What is in the repository is ready to be public: the page (`web/`), the radio app's source (`app/`), the
tests, the documents in English and Bulgarian. This is the order for the first public version (page 1.0.0,
radio app KScope-PC 1.0.0), and for every one after it.

## The versions

- The page and the radio app each have a version of three numbers: `PAGE` in `web/core.js`, `APP_VER` in `app/build.sh`.
- **The first number is shared and means "they work together".** A page 1.x works with every radio app 1.x from
  `APP_MIN` (`web/link.js`) on. When what they say to each other changes so that an old one cannot follow, both go to
  2.0.0 together; a page 1.x then says "newer than this page" for a radio app 2.x, and "update it" for one older than
  `APP_MIN`.
- The second and third are each its own: a page change alone raises the page (1.1.0, 1.0.1); the radio app stays, and
  nobody has to reinstall it.
- **The page carries the radio app it was tested with**: `web/KScope-PC.app` (Settings, Download the radio app; kept by
  the service worker, so it downloads with no internet; inside the one-file page as data). `APP` in `web/core.js` is
  its version. The workflow fails if the copy is not `bash app/build.sh`'s, byte for byte, or `APP` is not `APP_VER`.
- A new radio app therefore means a new page too (its files changed); a new page does not mean a new radio app. The
  radio app is built only when its code changes.
- The release's tag is the page's version (`v1.1.0`); its title names both: `KScope 1.1.0 (radio app KScope-PC 1.0.0)`.
- The radio app's version is also one byte in the STATE frame (`p[8]` in `app/kscope_app.c`): its three digits, 100 is
  1.0.0, 21 was 0.2.1. So each of the second and third numbers of the radio app goes from 0 to 9, and the first to 2 (the byte ends at 255: 2.5.5).

## Before

1. `docs/TESTING.md`, "The release checklist": every step passes on a radio, with the app that will be
   attached to the release.
2. The tests pass (`docs/handoff/05-TESTS.md`): the app in the bench, the two browser tests, the names
   and the formatting. The workflow runs them all on every push.
3. The versions say the same everywhere:
   - the page: `PAGE` in `web/core.js`, "KScope Page N" in `web/index.html`, `VERSION` in `web/sw.js`
     (a test holds the last two to the first), the top entry of `CHANGELOG.md`, the manuals' first line;
   - the app: `APP_VER` in `app/build.sh` (three numbers, the text UV Studio and the radio show) and the
     byte in the STATE frame (`p[8]` in `app/kscope_app.c`: 100 is 1.0.0, the page writes it with three
     numbers); `APP_MIN` in `web/link.js` is the oldest app the page works with (every one
     of them sends its sound);
   - the copy the page carries: `web/KScope-PC.app` (`cp app/KScope-PC.app web/`) and `APP` in `web/core.js`.

## The repository

1. Create `github.com/dobrishinov/uvk1-kscope` (public, no README from GitHub) and push this folder to `main`.
2. About (the gear beside it), description:
   `SDR-like spectrum and waterfall, a very fast channel scanner and USB audio for the Quansheng UV-K1 / UV-K5 V3 on F4HWN - in the browser`
   Website: `https://dobrishinov.github.io/uvk1-kscope/`. Topics: `quansheng`, `uv-k1`, `uv-k5`, `f4hwn`,
   `scanner`, `spectrum`, `waterfall`, `web-serial`, `amateur-radio`.
3. The workflow (`.github/workflows/build.yml`) needs `dobrishinov/uvk1-app-bench` to be public too: it
   checks the bench out to run the app in it.
4. Wait for the workflow: green, and `KScope-PC.app` among its artifacts. (About 10 minutes. If only "The page
   with the app in the bench" fails: Re-run failed jobs - its timing on a shared machine.)
5. Settings, General, Social preview: upload `docs/images/social-preview.png` (1280 x 640), the picture a
   link to the repository shows. A link to the page shows the same picture: both `index.html` files name it
   (`og:image`), by its address on Pages.

## The page (GitHub Pages)

Settings, Pages: Deploy from a branch, `main`, `/ (root)`. The root `index.html` sends the visitor to
`web/`; `.nojekyll` is there so that nothing is rebuilt. The address is
`https://dobrishinov.github.io/uvk1-kscope/`, the one the radio's screen and README.md name. Web Serial
and installing need https: Pages gives it.

Open it once and look at:

- **Try without a radio** scans; with the radio, **Connect radio** works.
- **Installing:** the install button at the right end of the address bar (Chrome, Edge); KScope opens in
  its own window with its icon.
- **No internet:** switch the network off, open the address again (and the installed KScope): the page
  opens and the demo radio scans. Two service workers do it: `web/sw.js` keeps the page's files (the
  network first, so a new version shows as soon as there is internet), the root `sw.js` keeps the front
  door. This was tested with a local server (`tests/page/test_install.py`), not yet on Pages itself.

## The release

1. A tag for the page's version (`v1.0.0`) on the commit that was tried on the radio.
2. A Release from the tag, with **`KScope-1.0.0.zip`** (the version's own number) attached: it holds `KScope-PC.app`, under exactly that
   name, and the page as one file (the page's link "Releases" and the documents send people to the latest release for the app). The app is
   the workflow's artifact of that commit, `web/KScope-PC.app`, or the one built by `bash app/build.sh` - all three the same byte for byte.
   0.2.0 was tried on a radio by the owner on 7 December 2026; 1.0.0 (0.2.1's six fixes, and all 1024 channels) was tried on 13 December 2026
   (channels, FM, the Audio view, a range); the rest of rows A32 - A45 of `docs/TESTING.md` as the owner goes.
3. Its title: `KScope 1.0.0 (radio app KScope-PC 1.0.0)`. Its text: what KScope is in two lines (README's
   first paragraph), what is needed (UV-K1 or UV-K5 V3, F4HWN v7 with app API level 4, Chrome or Edge),
   the steps of README's "Use it", and the list of what is new from CHANGELOG.md. The page as one file
   (`kscope-page-v1.0.0.html`, `python3 tools/bundle.py web kscope-page-v1.0.0.html`; the radio app is inside it) is in the zip.

## After

- A new page alone (no app change): raise `PAGE` and `VERSION` (`web/sw.js`), push; Pages serves it in a
  minute. An open or installed page takes it at its next load with internet. The page asks for the app
  it needs and says so for an older one.
- A new app: `bash app/build.sh`, `cp app/KScope-PC.app web/`, `APP` in `web/core.js` to its version, and a new page
  version with it (the page's files changed); a new Release with `KScope-PC.app`. Raise `APP_MIN` only if the page
  cannot work with the app before it; a change the old one cannot follow is 2.0.0 for both (above).
- A changed screen of the radio app: `node tools/doc/capture.js` and `python3 tools/doc/make_pics.py`
  draw the documents' pictures again.
