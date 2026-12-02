// AYARLAR: yedekleme, dersler ve projeler, bildirimler, depolama.
import { h, bildir, onayIste } from './dom.js';
import {
  durum, yedekOlustur, yedekAlindi, yedekDosyaAdi, yedekYukle, sil, ekle as veriEkle, dersBulVeyaOlustur,
  projeBulVeyaOlustur, _sifirla, kaydet,
} from '../veri.js';
import { tarihMetni, isoGun, gunFarki, yerelGun } from '../tarih.js';
import { KATEGORILER, katRenk } from '../sabitler.js';
import { bolumBasligi } from './bilesenler.js';

export const UYGULAMA_SURUMU = '1.0.0';

async function yedekDosyasi() {
  const metin = await yedekOlustur();
  return new File([metin], yedekDosyaAdi(), { type: 'application/json' });
}

async function yedekIndir() {
  const dosya = await yedekDosyasi();
  const url = URL.createObjectURL(dosya);
  const a = h('a', { href: url, download: dosya.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  yedekAlindi();
  bildir(`💾 Yedek indirildi: ${dosya.name} (İndirilenler klasörü)`, { sure: 6000 });
}

async function yedekPaylas() {
  const dosya = await yedekDosyasi();
  if (!navigator.canShare || !navigator.canShare({ files: [dosya] })) { yedekIndir(); return; }
  try {
    await navigator.share({ files: [dosya], title: 'Yaşam Asistanı yedeği' });
    yedekAlindi();
    bildir('💾 Yedek paylaşıldı');
  } catch (e) {
    if (e.name !== 'AbortError') bildir('Paylaşılamadı, indirme deneniyor…'), yedekIndir();
  }
}

function geriYukle() {
  const g = h('input', { type: 'file', accept: '.json,application/json' });
  g.addEventListener('change', async () => {
    const f = g.files[0];
    if (!f) return;
    if (!onayIste('Yedek yüklenirse telefondaki mevcut veriler yedektekilerle DEĞİŞTİRİLİR. Devam edilsin mi?')) return;
    try {
      const s = await yedekYukle(await f.text());
      bildir(`✓ Yedek yüklendi: ${s.gorev} görev, ${s.etkinlik} plan, ${s.program} program, ${s.not} not.`, { sure: 6000 });
    } catch (e) {
      bildir(e.message, { uyari: true, sure: 6000 });
    }
  });
  g.click();
}

export function ayarlarEkrani() {
  const el = h('div');
  const son = durum.ayarlar.sonYedek;
  const gun = son ? gunFarki(yerelGun(son), isoGun(new Date())) : null;

  el.append(bolumBasligi('Yedekleme'));
  el.append(h('div', { class: 'kart' },
    h('div', { style: { fontSize: '14px', marginBottom: '10px' } },
      son ? `Son yedek: ${tarihMetni(yerelGun(son), { yil: true })} (${gun === 0 ? 'bugün' : gun + ' gün önce'})` : '⚠ Henüz yedek alınmadı.',
      h('div', { class: 'bos', style: { textAlign: 'left', padding: '4px 0 0' } }, 'Veriler yalnızca bu telefonda durur. Telefon değişirse ya da tarayıcı verisi silinirse yedek olmadan kaybolur. Yedek dosyasını Google Drive’a kaydetmen önerilir.')),
    h('div', { class: 'dugme-satiri' },
      h('button', { type: 'button', class: 'dugme ana', onclick: yedekPaylas }, '💾 Yedek al / paylaş'),
      h('button', { type: 'button', class: 'dugme', onclick: yedekIndir }, '⬇ İndir'),
      h('button', { type: 'button', class: 'dugme', onclick: geriYukle }, '📂 Geri yükle'))));

  // Dersler
  el.append(bolumBasligi('Dersler'));
  const dersGirdi = h('input', { type: 'text', placeholder: 'Ders adı ekle', style: { flex: 1, minWidth: 0, padding: '10px', borderRadius: '10px', border: '1px solid var(--cizgi)', background: 'var(--kart-2)' } });
  el.append(h('div', { class: 'kart' },
    durum.dersler.length ? durum.dersler.map((d) => h('div', { class: 'ayar-satiri' },
      h('span', { class: 'nokta', style: { background: katRenk('ders') } }),
      h('span', { class: 'ad' }, d.ad),
      h('button', { type: 'button', class: 'ikon-dugme', 'aria-label': 'Sil', onclick: () => { if (onayIste(`"${d.ad}" dersi silinsin mi? (Bağlı görev ve notlar silinmez.)`)) sil('dersler', d.id); } }, '🗑️')))
      : h('div', { class: 'bos' }, 'Ders programına eklediğin dersler burada otomatik görünür.'),
    h('form', { style: { display: 'flex', gap: '8px', marginTop: '8px' }, onsubmit: (e) => { e.preventDefault(); if (dersGirdi.value.trim()) { dersBulVeyaOlustur(dersGirdi.value); kaydet(); } } },
      dersGirdi, h('button', { type: 'submit', class: 'dugme' }, 'Ekle'))));

  // Projeler
  el.append(bolumBasligi('Projeler'));
  const projeGirdi = h('input', { type: 'text', placeholder: 'Proje adı ekle', style: { flex: 1, minWidth: 0, padding: '10px', borderRadius: '10px', border: '1px solid var(--cizgi)', background: 'var(--kart-2)' } });
  const projeKat = h('select', { style: { padding: '10px', borderRadius: '10px', border: '1px solid var(--cizgi)', background: 'var(--kart-2)' } },
    ['kisiselProje', 'dersProjesi', 'topluluk'].map((k) => h('option', { value: k }, KATEGORILER[k].ad)));
  el.append(h('div', { class: 'kart' },
    durum.projeler.length ? durum.projeler.map((p) => h('div', { class: 'ayar-satiri' },
      h('span', { class: 'nokta', style: { background: katRenk(p.kategori) } }),
      h('span', { class: 'ad' }, p.ad, h('small', {}, KATEGORILER[p.kategori] ? KATEGORILER[p.kategori].ad : '')),
      h('button', { type: 'button', class: 'ikon-dugme', 'aria-label': 'Sil', onclick: () => { if (onayIste(`"${p.ad}" projesi silinsin mi? (Bağlı görev ve notlar silinmez.)`)) sil('projeler', p.id); } }, '🗑️')))
      : h('div', { class: 'bos' }, 'Projelerini (ör. kişisel projeler) ekle; hızlı girişte adını yazınca tanınır.'),
    h('form', { style: { display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }, onsubmit: (e) => { e.preventDefault(); if (projeGirdi.value.trim()) { projeBulVeyaOlustur(projeGirdi.value, projeKat.value); kaydet(); } } },
      projeGirdi, projeKat, h('button', { type: 'submit', class: 'dugme' }, 'Ekle'))));

  // Hatırlatmalar
  el.append(bolumBasligi('Hatırlatmalar'));
  const izin = 'Notification' in window ? Notification.permission : 'yok';
  el.append(h('div', { class: 'kart', style: { fontSize: '14px' } },
    h('p', { style: { margin: '0 0 8px' } }, 'Uygulama sunucusuz olduğu için kapalıyken bildirim gönderemez. Kalıcı hatırlatmalar için planların ve teslimlerin yanındaki 📅 düğmesiyle Google Takvim’e ekle; hatırlatmayı Google Takvim gönderir.'),
    h('p', { style: { margin: '0 0 8px' } }, 'Uygulama açıkken: başlamasına 15 dakika kalan planlar için uyarı gösterilir.'),
    izin === 'default' ? h('button', { type: 'button', class: 'dugme', onclick: async () => { await Notification.requestPermission(); window.dispatchEvent(new Event('yeniden-ciz')); } }, '🔔 Bildirim iznini ver') : null,
    izin === 'granted' ? h('div', {}, '🔔 Bildirim izni verildi.') : null,
    izin === 'denied' ? h('div', {}, '🔕 Bildirim izni kapalı (Chrome site ayarlarından açılabilir).') : null));

  // Depolama
  el.append(bolumBasligi('Depolama'));
  const depo = h('div', { class: 'kart', style: { fontSize: '14px' } }, 'Hesaplanıyor…');
  el.append(depo);
  (async () => {
    try {
      const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
      const kalici = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false;
      depo.textContent = `${durum.gorevler.length} görev · ${durum.etkinlikler.length} plan · ${durum.programlar.length} program · ${durum.notlar.length} not` +
        (e ? ` · Kullanılan alan: ${(e.usage / 1048576).toFixed(1)} MB` : '') + (kalici ? ' · Kalıcı depolama açık ✓' : '');
    } catch { depo.textContent = ''; }
  })();

  el.append(bolumBasligi('Tehlikeli bölge'));
  el.append(h('div', { class: 'kart' },
    h('button', {
      type: 'button', class: 'dugme tehlike tam',
      onclick: () => {
        if (!onayIste('TÜM veriler silinsin mi? Bu işlem geri alınamaz. Önce yedek almanı öneririm.')) return;
        if (!onayIste('Emin misin? Tüm görev, plan, program ve notlar silinecek.')) return;
        _sifirla(); kaydet();
        try { indexedDB.deleteDatabase('yasamAsistani'); } catch { /* yok say */ }
        bildir('Tüm veriler silindi.');
      },
    }, '🗑️ Tüm verileri sil')));
  el.append(h('div', { class: 'bos' }, `Yaşam Asistanı ${UYGULAMA_SURUMU} · Yapay zekâsız, sunucusuz, çevrimdışı çalışır.`));
  return { baslik: 'Ayarlar', geri: true, icerik: el };
}

export { veriEkle };
