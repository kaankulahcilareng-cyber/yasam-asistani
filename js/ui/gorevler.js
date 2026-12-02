// GÖREVLER: kategorilere göre filtre, aciliyet sırası, ilerleme çubukları.
import { h } from './dom.js';
import { durum } from '../veri.js';
import { aciliyetSirala } from '../analiz.js';
import { isoGun } from '../tarih.js';
import { GOREV_KATEGORILERI, KATEGORILER, katRenk } from '../sabitler.js';
import { gorevSatiri, bolumBasligi, bosMesaj } from './bilesenler.js';
import { gorevFormu } from './formlar.js';

let filtre = 'hepsi';
let bitenlerAcik = false;

export function gorevlerEkrani(param = {}) {
  if (param.k && KATEGORILER[param.k]) filtre = param.k;
  const bugun = isoGun(new Date());
  const el = h('div');
  const acik = durum.gorevler.filter((g) => !g.tamamlandi);
  const cip = (k, ad, n, renk) => h('button', {
    type: 'button', class: 'cip' + (filtre === k ? ' secili' : ''),
    onclick: () => { filtre = k; window.dispatchEvent(new Event('yeniden-ciz')); },
  }, renk ? h('span', { class: 'nokta', style: { background: renk } }) : null, `${ad} ${n}`);
  el.append(h('div', { class: 'cipler' },
    cip('hepsi', 'Tümü', acik.length),
    GOREV_KATEGORILERI.map((k) => cip(k, KATEGORILER[k].ad, acik.filter((g) => g.kategori === k).length, katRenk(k)))));

  const uygun = (g) => filtre === 'hepsi' || g.kategori === filtre;
  const liste = aciliyetSirala(acik.filter(uygun), bugun);
  el.append(liste.length ? h('div', { class: 'liste' }, liste.map((g) => gorevSatiri(g, { duzenle: gorevFormu })))
    : bosMesaj('Bu kategoride açık görev yok. Alttaki kutuya yazarak ya da + düğmesiyle ekleyebilirsin.'));

  const biten = durum.gorevler.filter((g) => g.tamamlandi && uygun(g))
    .sort((a, b) => (b.tamamlanma || '').localeCompare(a.tamamlanma || ''));
  if (biten.length) {
    el.append(bolumBasligi(`Tamamlananlar (${biten.length})`, h('button', { type: 'button', class: 'dugme', style: { padding: '6px 10px' }, onclick: () => { bitenlerAcik = !bitenlerAcik; window.dispatchEvent(new Event('yeniden-ciz')); } }, bitenlerAcik ? 'Gizle' : 'Göster')));
    if (bitenlerAcik) el.append(h('div', { class: 'liste' }, biten.slice(0, 50).map((g) => gorevSatiri(g, { duzenle: gorevFormu, kaydirma: false }))));
  }
  return { baslik: 'Görevler', geri: true, icerik: el, ekle: () => gorevFormu(null, { kategori: filtre !== 'hepsi' ? filtre : 'odev' }) };
}
