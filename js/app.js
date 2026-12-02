// UYGULAMA GİRİŞ NOKTASI: yönlendirme, üst çubuk, hızlı giriş çubuğu,
// sesli giriş, kamera, uygulama açıkken hatırlatmalar ve servis çalışanı.
import { h, bildir, sayfaAcikMi, yerlestir } from './ui/dom.js';
import { yukle, abone, durum, fotoKaydet } from './veri.js';
import { anaEkran } from './ui/anaEkran.js';
import { bugunEkrani } from './ui/bugun.js';
import { takvimEkrani } from './ui/takvim.js';
import { gorevlerEkrani } from './ui/gorevler.js';
import { notlarEkrani } from './ui/notlar.js';
import { programEkrani } from './ui/program.js';
import { ayarlarEkrani } from './ui/ayarlar.js';
import { gunEkrani } from './ui/gun.js';
import { hizliIsle } from './ui/hizliGiris.js';
import { notFormu } from './ui/formlar.js';
import { dinle, sesDestekleniyor, sesHataMetni } from './girdi/ses.js';
import { dosyayiSikistir } from './foto.js';
import { gunOlaylari } from './analiz.js';
import { isoGun, dakika } from './tarih.js';

const ROTALAR = {
  '': anaEkran, bugun: bugunEkrani, takvim: takvimEkrani, gorevler: gorevlerEkrani,
  notlar: notlarEkrani, program: programEkrani, ayarlar: ayarlarEkrani, gun: gunEkrani,
};

const ust = document.getElementById('ust');
const icerik = document.getElementById('icerik');
const girdi = document.getElementById('hizli-girdi');
let aktifEkran = null;

function rota() {
  const ham = location.hash.replace(/^#\/?/, '');
  const [yol, sorgu] = ham.split('?');
  const [ad, arg] = yol.split('/');
  const param = Object.fromEntries(new URLSearchParams(sorgu || ''));
  return { ad: ROTALAR[ad] ? ad : '', arg, param };
}

function ciz({ kaydirmaKoru = false } = {}) {
  const { ad, arg, param } = rota();
  const y = window.scrollY;
  let ekran;
  try {
    ekran = ad === 'gun' ? gunEkrani(arg) : ROTALAR[ad](param);
  } catch (e) {
    console.error(e);
    ekran = { baslik: 'Hata', geri: true, icerik: h('div', { class: 'bos' }, 'Bu ekran açılırken bir hata oluştu. Ana ekrana dönüp tekrar dene.') };
  }
  aktifEkran = ekran;
  yerlestir(ust, 
    ekran.geri ? h('button', { type: 'button', class: 'ikon-dugme', 'aria-label': 'Geri', onclick: geriGit }, '←') : null,
    h('h1', {}, ekran.baslik, ekran.altBaslik ? h('span', { class: 'alt-baslik' }, ekran.altBaslik) : null),
    ad !== 'bugun' ? h('a', { class: 'ikon-dugme', href: '#/bugun', 'aria-label': 'Bugün', style: { textDecoration: 'none' } }, '☀️') : null,
    ad !== 'ayarlar' ? h('a', { class: 'ikon-dugme', href: '#/ayarlar', 'aria-label': 'Ayarlar', style: { textDecoration: 'none' } }, '⚙️') : null,
  );
  yerlestir(icerik, ekran.icerik);
  if (ekran.ekle) icerik.append(h('button', { type: 'button', class: 'ekle-dugme', 'aria-label': 'Ekle', onclick: ekran.ekle }, '+'));
  girdi.placeholder = ekran.varsayilanTur === 'not' ? 'Not yaz ve gönder…' : 'Hızlı ekle: “cuma 17 topluluk toplantısı”';
  document.title = ad ? `${ekran.baslik} · Yaşam Asistanı` : 'Yaşam Asistanı';
  if (kaydirmaKoru) window.scrollTo(0, y);
}

// Geri düğmesi: uygulama içinde önceki ekran varsa oraya, yoksa ana ekrana
function geriGit() {
  if (window.navigation && window.navigation.canGoBack) history.back();
  else location.hash = '#/';
}
window.addEventListener('hashchange', () => { ciz(); window.scrollTo(0, 0); });

window.addEventListener('yeniden-ciz', () => ciz({ kaydirmaKoru: true }));
window.addEventListener('scroll', () => ust.classList.toggle('golgeli', window.scrollY > 4), { passive: true });
window.addEventListener('kayit-hatasi', () => bildir('⚠ Kaydedilemedi: telefon depolaması dolu olabilir. Eski fotoğrafları silip yedek al.', { uyari: true, sure: 8000 }));

// ---------- Hızlı giriş ----------
document.getElementById('hizli-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const m = girdi.value.trim();
  if (!m) { girdi.focus(); return; }
  girdi.value = '';
  hizliIsle(m, { varsayilanTur: aktifEkran && aktifEkran.varsayilanTur });
});

// ---------- Sesli giriş ----------
const mikrofon = document.getElementById('mikrofon');
let durdur = null;
mikrofon.addEventListener('click', () => {
  if (durdur) { durdur(); return; }
  if (!sesDestekleniyor()) { bildir(sesHataMetni('desteklenmiyor'), { uyari: true }); return; }
  const eskiYer = girdi.placeholder;
  mikrofon.classList.add('dinliyor');
  girdi.placeholder = '🎤 Dinliyorum… konuş';
  durdur = dinle({
    araSonuc: (m) => { girdi.value = m; },
    sonuc: (m) => {
      girdi.value = '';
      bildir(`🎤 “${m}”`, { sure: 2500 });
      hizliIsle(m, { varsayilanTur: aktifEkran && aktifEkran.varsayilanTur });
    },
    hata: (kod) => { if (kod !== 'aborted') bildir(sesHataMetni(kod), { uyari: true, sure: 6000 }); },
    bitti: () => { mikrofon.classList.remove('dinliyor'); girdi.placeholder = eskiYer; durdur = null; },
  });
});

// ---------- Kamera ----------
const kameraGirdi = document.getElementById('kamera-girdi');
document.getElementById('kamera').addEventListener('click', () => kameraGirdi.click());
kameraGirdi.addEventListener('change', async () => {
  const f = kameraGirdi.files[0];
  kameraGirdi.value = '';
  if (!f) return;
  try {
    const veri = await dosyayiSikistir(f);
    const id = await fotoKaydet(veri);
    const metin = girdi.value.trim();
    girdi.value = '';
    notFormu(null, { metin, fotoIdler: [id] });
  } catch (e) {
    bildir('Fotoğraf kaydedilemedi: ' + e.message, { uyari: true });
  }
});

// ---------- Uygulama açıkken hatırlatma ----------
const uyarilanlar = new Set();
async function hatirlatmaKontrol() {
  const simdi = new Date();
  const bugun = isoGun(simdi);
  const dk = simdi.getHours() * 60 + simdi.getMinutes();
  for (const o of gunOlaylari(bugun, durum)) {
    if (!o.baslangic) continue;
    const kalan = dakika(o.baslangic) - dk;
    const anahtar = `${bugun}|${o.id}`;
    if (kalan >= 0 && kalan <= 15 && !uyarilanlar.has(anahtar)) {
      uyarilanlar.add(anahtar);
      const mesaj = `⏰ ${kalan === 0 ? 'Şimdi' : kalan + ' dk sonra'}: ${o.baslik} (${o.baslangic})`;
      bildir(mesaj, { sure: 10000 });
      if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
        try {
          const kayit = await navigator.serviceWorker.ready;
          kayit.showNotification('Yaşam Asistanı', { body: mesaj, icon: 'icons/icon-192.png', tag: anahtar });
        } catch { /* yok say */ }
      }
    }
  }
}

// ---------- Başlat ----------
yukle();
abone(() => ciz({ kaydirmaKoru: true }));
ciz();
hatirlatmaKontrol();
setInterval(hatirlatmaKontrol, 60 * 1000);
// Ana ekran ve Bugün ekranını arada bir tazele (gün değişimi, geçen saatler)
setInterval(() => {
  const odak = document.activeElement;
  if (sayfaAcikMi() || (odak && ['INPUT', 'TEXTAREA', 'SELECT'].includes(odak.tagName))) return;
  if (['', 'bugun'].includes(rota().ad)) ciz({ kaydirmaKoru: true });
}, 5 * 60 * 1000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW kaydedilemedi', e)));
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
