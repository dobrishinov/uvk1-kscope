// KScope page: its service worker. It keeps the page's files in the browser, so that an installed KScope (or the page's address)
// opens with no internet too. The network first - a new version shows as soon as there is internet - and what was kept when there is none,
// or when the network has not answered in 3 s (a Wi-Fi with no internet behind it, a weak signal: the page would wait for the browser to
// give up). After such a wait the next 20 s take what was kept at once; the network's answer, if it comes, is still kept for the next time.
// VERSION is the page's (PAGE in core.js); FILES is every file the page loads (tests/page/test_install.py holds both to that).
const VERSION = '1.0.2';
const CACHE = 'kscope-' + VERSION;
const FILES = [
  './',
  'index.html',
  'kscope.css',
  'protocol.js',
  'demo.js',
  'usbaudio.js',
  'battery.js',
  'guide.js',
  'guide-text.js',
  'core.js',
  'link.js',
  'frames.js',
  'scan.js',
  'draw.js',
  'mouse.js',
  'controls.js',
  'audio.js',
  'panes.js',
  'store.js',
  'start.js',
  'fonts/selawk.woff2',
  'fonts/selawksb.woff2',
  'manifest.webmanifest',
  'KScope-PC.app',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  // the files of an older page go (only this page's, 'kscope-' and a version: other pages of the same site, and the front door, keep theirs)
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => /^kscope-\d/.test(k) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
const WAIT = 3000;
let slowUntil = 0; /* the network was slow a moment ago: what was kept, at once */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const kept = () => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined));
  e.respondWith(
    (async () => {
      const net = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
      net.catch(() => {}); /* answered from what was kept: a network that fails later is no error */
      try {
        const first = await Promise.race([net, new Promise((r) => setTimeout(r, Date.now() < slowUntil ? 0 : WAIT, 'slow'))]);
        if (first !== 'slow') return first;
        slowUntil = Date.now() + 20000;
        return (await kept()) || (await net); /* nothing kept: the network after all */
      } catch (err) {
        return (await kept()) || Response.error();
      }
    })()
  );
});
