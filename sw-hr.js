// ════════════════════════════════════════════════════════════════════
// PRAJAPATI HR PWA — SERVICE WORKER
//
// Whitelist-only caching — admin ya field files ko haath nahi lagata.
//
// FIX (14 Dec 2026): pehle ye cache-first tha aur CACHE_NAME hamesha
// 'hr-v1.0.0' rehta tha. Matlab jis phone ne ek baar HR app khol liya,
// wo hamesha wahi purani hr.html dikhata tha — chahe kitni baar bhi
// deploy karo. activate bhi kuch delete nahi karta tha kyunki naam
// kabhi badalta hi nahi tha. Ab network-first hai: online hone par
// hamesha nayi file, aur offline hone par cache wali.
// ════════════════════════════════════════════════════════════════════

const VERSION = 'hr-v1.1.0-20261214';
const CACHE_NAME = VERSION;

const HR_FILES = [
  '/hr.html',
  '/lib/wati-client.js',
  '/lib/access-guard.js'
];

function isHrFile(pathname) {
  return HR_FILES.indexOf(pathname) !== -1;
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // addAll ek bhi file fail hone par poora install fail kar deta hai,
      // isliye har file alag se — ek missing file app ko na roke.
      return Promise.all(HR_FILES.map(function (f) {
        return cache.add(new Request(f, { cache: 'reload' })).catch(function () {});
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) {
          // purana 'hr-v1.0.0' aur koi bhi pichhla hr cache saaf karo
          return (k === 'hr-v1.0.0' || k.indexOf('hr-v') === 0) && k !== CACHE_NAME;
        }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var url;
  try { url = new URL(e.request.url); } catch (err) { return; }

  // sirf HR ki apni files
  if (!isHrFile(url.pathname)) return;
  if (e.request.method !== 'GET') return;

  // NETWORK-FIRST — deploy hote hi nayi file milegi.
  // Net na ho to cache wali chalegi, app offline bhi khulta rahega.
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(function (response) {
        if (response && response.status === 200) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(e.request, copy);
          }).catch(function () {});
        }
        return response;
      })
      .catch(function () {
        return caches.match(e.request).then(function (cached) {
          return cached || caches.match('/hr.html');
        });
      })
  );
});

// Page se "turant update karo" ka message
self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
