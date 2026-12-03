// Servis çalışanı: uygulamanın internet yokken de açılmasını sağlar.
// Strateji: önbellekten hemen göster, arka planda yeni sürümü indir
// (stale-while-revalidate). Böylece GitHub'a yüklenen güncellemeler
// uygulama bir-iki kez açıldıktan sonra kendiliğinden gelir.
const SURUM = 'v1';
const ONBELLEK = `yasam-asistani-${SURUM}`;
const DIS_ONBELLEK = 'yasam-asistani-dis'; // yazı tanıma (Tesseract) dosyaları

const DOSYALAR = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'js/app.js',
  'js/veri.js',
  'js/tarih.js',
  'js/sabitler.js',
  'js/analiz.js',
  'js/takvimLink.js',
  'js/foto.js',
  'js/girdi/girdi.js',
  'js/girdi/kuralTabanli.js',
  'js/girdi/metin.js',
  'js/girdi/ses.js',
  'js/ui/dom.js',
  'js/ui/bilesenler.js',
  'js/ui/formlar.js',
  'js/ui/hizliGiris.js',
  'js/ui/anaEkran.js',
  'js/ui/bugun.js',
  'js/ui/takvim.js',
  'js/ui/gorevler.js',
  'js/ui/notlar.js',
  'js/ui/program.js',
  'js/ui/ayarlar.js',
  'js/ui/gun.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a !== ONBELLEK && a !== DIS_ONBELLEK).map((a) => caches.delete(a))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const istek = e.request;
  if (istek.method !== 'GET') return;
  const url = new URL(istek.url);

  // Yazı tanıma kütüphanesi ve dil dosyaları: ilk indirmeden sonra önbellekten
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'tessdata.projectnaptha.com') {
    e.respondWith(
      caches.open(DIS_ONBELLEK).then(async (c) => {
        const k = await c.match(istek);
        if (k) return k;
        const y = await fetch(istek);
        if (y.ok || y.type === 'opaque') c.put(istek, y.clone());
        return y;
      }),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(ONBELLEK).then(async (c) => {
      const anahtar = istek.mode === 'navigate' ? './' : istek;
      const onbellekte = await c.match(anahtar, { ignoreSearch: true });
      const ag = fetch(istek).then((y) => {
        if (y.ok) c.put(anahtar, y.clone());
        return y;
      }).catch(() => null);
      if (onbellekte) { e.waitUntil(ag); return onbellekte; }
      const y = await ag;
      return y || new Response('Çevrimdışı', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }),
  );
});

// Bildirime dokunulunca uygulamayı öne getir
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./'))));
});
