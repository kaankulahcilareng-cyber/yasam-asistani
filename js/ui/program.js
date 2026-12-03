// PROGRAMLARIM: ders, spor ve çalışma programları ayrı ayrı ve birleşik.
// Programlar bir kez girilir ve her hafta tekrar eder.
import { h } from './dom.js';
import { durum, bul } from '../veri.js';
import { GUN_ADLARI, GUN_KISA, dakika, isoGun } from '../tarih.js';
import { PROGRAM_TURLERI, KATEGORILER, katRenk } from '../sabitler.js';
import { cakisanlar } from '../analiz.js';
import { bosMesaj, gcalDugmesi } from './bilesenler.js';
import { programFormu } from './formlar.js';
import { programLinki } from '../takvimLink.js';

let sekme = 'birlesik';

function programSatiri(p, gunIndeksi, cakisma) {
  const renk = katRenk(p.tur);
  return h('div', { class: 'olay' + (cakisma ? ' cakisma' : ''), onclick: () => programFormu(p) },
    h('div', { class: 'saat' }, h('b', {}, p.baslangic), p.bitis || ''),
    h('div', { class: 'serit', style: { background: renk } }),
    h('div', { class: 'govde' },
      h('div', { class: 'baslik' }, `${cakisma ? '⚠ ' : ''}${p.baslik}`),
      h('div', { class: 'detay' }, [KATEGORILER[p.tur].ad, p.yer, gunIndeksi === null ? (p.gunler || []).map((g) => GUN_KISA[g]).join(', ') : null].filter(Boolean).join(' · '))),
    gcalDugmesi(programLinki(p, isoGun(new Date())), '📅'));
}

export function programEkrani() {
  const el = h('div');
  const sek = (ad, k) => h('button', { type: 'button', class: sekme === k ? 'secili' : '', onclick: () => { sekme = k; window.dispatchEvent(new Event('yeniden-ciz')); } }, ad);
  el.append(h('div', { class: 'sekmeler' }, sek('Birleşik', 'birlesik'), PROGRAM_TURLERI.map((t) => sek(KATEGORILER[t].ad, t))));

  const liste = sekme === 'birlesik' ? durum.programlar : durum.programlar.filter((p) => p.tur === sekme);
  if (!liste.length) {
    el.append(bosMesaj(sekme === 'birlesik'
      ? 'Henüz program yok. + düğmesiyle ders, spor ve çalışma saatlerini bir kez gir; her hafta tekrar eder.'
      : `${KATEGORILER[sekme].ad} programı boş. + ile ekle.`));
  } else if (sekme === 'birlesik') {
    // Haftanın her günü için birleşik liste
    for (let g = 0; g < 7; g++) {
      const gun = liste.filter((p) => (p.gunler || []).includes(g)).sort((a, b) => dakika(a.baslangic) - dakika(b.baslangic));
      if (!gun.length) continue;
      const c = cakisanlar(gun.map((p) => ({ ...p, baslangic: p.baslangic, bitis: p.bitis })));
      el.append(h('div', { class: 'program-gun' }, h('h4', {}, GUN_ADLARI[g]), h('div', { class: 'liste' }, gun.map((p) => programSatiri(p, g, c.has(p.id))))));
    }
    // Haftalık toplam süreler
    const sure = {};
    for (const p of liste) {
      const dk = p.bitis ? dakika(p.bitis) - dakika(p.baslangic) : 60;
      sure[p.tur] = (sure[p.tur] || 0) + Math.max(0, dk) * (p.gunler || []).length;
    }
    el.append(h('div', { class: 'kart', style: { display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '14px' } },
      h('b', {}, 'Haftalık:'),
      PROGRAM_TURLERI.filter((t) => sure[t]).map((t) => h('span', { class: 'sayac' }, h('span', { class: 'nokta', style: { background: katRenk(t) } }), `${KATEGORILER[t].ad} ${Math.round((sure[t] / 60) * 10) / 10} sa`))));
  } else {
    el.append(h('div', { class: 'liste' }, [...liste].sort((a, b) => (a.gunler[0] ?? 9) - (b.gunler[0] ?? 9) || dakika(a.baslangic) - dakika(b.baslangic)).map((p) => programSatiri(p, null, false))));
  }
  if (durum.programlar.some((p) => p.tur === 'ders')) {
    el.append(h('div', { class: 'bos' }, 'Ders saatlerinde aldığın notlar ve çektiğin fotoğraflar otomatik olarak o derse bağlanır.'));
  }
  return { baslik: 'Programlarım', geri: true, icerik: el, ekle: () => programFormu(null, { tur: sekme === 'birlesik' ? 'ders' : sekme }) };
}
export { bul };
