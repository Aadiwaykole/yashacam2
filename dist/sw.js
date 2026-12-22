/* YashaCAM service worker: always loads fresh pages from the network.
   Only if the visitor is offline does it show the last saved home page.
   The chat assistant's files are saved too, so its ready answers work offline. */
const CACHE = 'yashacam-offline-v2';
const CHAT = ['index', 'launcher-text', 'ui', 'flows', 'state', 'i18n', 'dom', 'cards', 'form', 'whatsapp', 'data', 'strings.mr', 'strings.hi'].map(f => '/chatbot/' + f + '.js');
const FILES = ['/', '/style.css', '/app.js', '/assets/logo-mark.webp', '/assets/fonts/manrope-latin.woff2', '/chatbot/chatbot.css', ...CHAT];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/')));
  } else if (FILES.includes(url.pathname)) {
    // network first; keep the saved copy up to date for offline use
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.pathname, copy))); }
      return r;
    }).catch(() => caches.match(url.pathname)));
  }
});
