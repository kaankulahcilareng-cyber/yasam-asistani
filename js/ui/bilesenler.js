// Ekranlarda tekrar kullanılan parçalar: görev satırı, olay satırı,
// kategori etiketi, ilerleme çubukları.
import { h } from './dom.js';
import { katRenk, katAd, katSimge } from '../sabitler.js';
import { gorevRisk } from '../analiz.js';
import { tarihMetni, kalanMetni, isoGun, dakika, simdiSaat } from '../tarih.js';
import { durum, guncelle, bul } from '../veri.js';
import { gorevLinki, etkinlikLinki, programLinki } from '../takvimLink.js';

export function bugunIso() { return isoGun(new Date()); }

// Sarı gibi açık renklerde koyu yazı
export function yaziRengi(renk) {
  const r = parseInt(renk.slice(1, 3), 16), g = parseInt(renk.slice(3, 5), 16), b = parseInt(renk.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165 ? '#1F1D1A' : '#FFFFFF';
}

export function katEtiketi(k) {
  const renk = katRenk(k);
  return h('span', { class: 'etiket kat', style: { background: renk, color: yaziRengi(renk) } }, `${katSimge(k)} ${katAd(k)}`);
}

export function gcalDugmesi(href, metin = '📅 Takvime') {
  return h('a', { class: 'gcal', href, target: '_blank', rel: 'noopener', title: "Google Takvim'e ekle", onclick: (e) => e.stopPropagation() }, metin);
}

export function ilerlemeCubuklari(g, r) {
  const renk = katRenk(g.kategori);
  const kap = h('div', { class: 'cubuklar', style: { '--kat': renk } });
  kap.append(
    h('div', { class: 'cubuk' + (r.geride ? ' geride' : ''), title: 'İlerleme' }, h('i', { style: { width: `${r.ilerleme}%` } })),
    h('span', { class: 'cubuk-etiket' }, `✔ %${r.ilerleme}`),
  );
  if (r.zamanOrani !== null && g.teslim) {
    kap.append(
      h('div', { class: 'cubuk zaman', title: 'Geçen süre' }, h('i', { style: { width: `${r.zamanOrani}%` } })),
      h('span', { class: 'cubuk-etiket' }, `⏳ %${r.zamanOrani}`),
    );
  }
  return kap;
}

// Görev satırı: tamamlama kutusu, başlık, kalan süre, çubuklar, kaydırma çubuğu
export function gorevSatiri(g, { duzenle, kaydirma = true } = {}) {
  const bugun = bugunIso();
  const r = gorevRisk(g, bugun);
  const renk = katRenk(g.kategori);
  const el = h('div', { class: 'gorev' + (g.tamamlandi ? ' bitti' : ''), style: { '--kat': renk } });

  const kutu = h('button', {
    type: 'button', class: 'onay-kutusu' + (g.tamamlandi ? ' secili' : ''), 'aria-label': 'Tamamlandı',
    onclick: () => {
      const t = !g.tamamlandi;
      guncelle('gorevler', g.id, { tamamlandi: t, tamamlanma: t ? new Date().toISOString() : null, ilerleme: t ? 100 : Math.min(g.ilerleme || 0, 90) });
    },
  }, g.tamamlandi ? '✓' : '');

  const kalan = g.teslim
    ? h('span', { class: `kalan ${r.seviye}` }, r.seviye === 'gecikti' ? `⚠ ${kalanMetni(r.gunKalan)}` : `${['yuksek'].includes(r.seviye) ? '⚠ ' : ''}${kalanMetni(r.gunKalan)}`)
    : h('span', { class: 'kalan' }, 'tarihsiz');

  el.append(h('div', { class: 'gorev-ust' }, kutu, h('div', { class: 'baslik', onclick: () => duzenle && duzenle(g) }, g.baslik), kalan));

  if (!g.tamamlandi) {
    el.append(ilerlemeCubuklari(g, r));
    if (kaydirma) {
      const etiket = el.querySelector('.cubuk-etiket');
      const s = h('input', {
        type: 'range', min: '0', max: '100', step: '5', value: String(r.ilerleme), 'aria-label': 'İlerleme',
        oninput: (e) => {
          etiket.textContent = `✔ %${e.target.value}`;
          el.querySelector('.cubuk > i').style.width = `${e.target.value}%`;
        },
        onchange: (e) => {
          const v = Number(e.target.value);
          const deg = { ilerleme: v };
          if (g.toplamBirim) deg.yapilanBirim = Math.round((v / 100) * g.toplamBirim);
          if (v >= 100) { deg.tamamlandi = true; deg.tamamlanma = new Date().toISOString(); }
          guncelle('gorevler', g.id, deg);
        },
      });
      el.append(s);
    }
  }

  const alt = h('div', { class: 'gorev-alt' }, katEtiketi(g.kategori));
  const ders = bul('dersler', g.dersId);
  if (ders) alt.append(h('span', { class: 'etiket' }, `🎓 ${ders.ad}`));
  const proje = bul('projeler', g.projeId);
  if (proje) alt.append(h('span', { class: 'etiket' }, `🛠️ ${proje.ad}`));
  if (g.teslim) alt.append(h('span', {}, `📌 ${tarihMetni(g.teslim)}${g.saat ? ' ' + g.saat : ''}`));
  if (g.toplamBirim) alt.append(h('span', {}, `${g.yapilanBirim || 0}/${g.toplamBirim} ${g.birim || ''}`));
  if (g.fotoIdler && g.fotoIdler.length) alt.append(h('span', {}, `📷 ${g.fotoIdler.length}`));
  if (g.teslim && !g.tamamlandi) alt.append(gcalDugmesi(gorevLinki(g)));
  el.append(alt);
  return el;
}

// Zaman akışındaki olay satırı (program ya da plan)
export function olaySatiri(o, { cakisma = false, gun = null, tikla } = {}) {
  const renk = katRenk(o.kategori);
  const bugun = bugunIso();
  const gecti = gun === bugun && o.bitis && o.bitis < simdiSaat();
  const ders = bul('dersler', o.dersId);
  const detay = [katAd(o.kategori), o.tip === 'program' ? 'her hafta' : null, o.yer, ders && ders.ad !== o.baslik ? ders.ad : null].filter(Boolean).join(' · ');
  const link = o.tip === 'program' ? programLinki(o.kaynak, gun || bugun) : etkinlikLinki(o.kaynak);
  return h('div', { class: 'olay' + (cakisma ? ' cakisma' : '') + (gecti ? ' gecti' : ''), onclick: () => tikla && tikla(o) },
    h('div', { class: 'saat' }, h('b', {}, o.baslangic || 'Tüm'), o.bitis || (o.baslangic ? '' : 'gün')),
    h('div', { class: 'serit', style: { background: renk } }),
    h('div', { class: 'govde' },
      h('div', { class: 'baslik' }, `${cakisma ? '⚠ ' : ''}${o.baslik}`),
      h('div', { class: 'detay' }, detay)),
    gcalDugmesi(link, '📅'),
  );
}

export function bolumBasligi(metin, ...sag) {
  return h('div', { class: 'bolum' }, h('h2', {}, metin), ...sag);
}

export function bosMesaj(metin) {
  return h('div', { class: 'bos' }, metin);
}

export function simdiCizgisiGerekli(onceki, sonraki) {
  const s = dakika(simdiSaat());
  const a = onceki ? dakika(onceki.baslangic || '00:00') : -1;
  const b = sonraki ? dakika(sonraki.baslangic || '23:59') : 24 * 60;
  return s >= a && s < b;
}

export { durum };
