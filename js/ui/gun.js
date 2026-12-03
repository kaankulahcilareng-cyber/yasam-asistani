// GÜN AYRINTISI: yoğunluk haritasından ya da haftalık görünümden açılır.
import { h } from './dom.js';
import { durum } from '../veri.js';
import { gunOlaylari, gunTeslimleri, gunYogunlugu } from '../analiz.js';
import { tarihMetni, goreceliGun, isoGun, gunEkle } from '../tarih.js';
import { gorevSatiri, bolumBasligi, bosMesaj } from './bilesenler.js';
import { gorevFormu, etkinlikFormu } from './formlar.js';
import { akis } from './bugun.js';
import { notKarti } from './notlar.js';

export function gunEkrani(gun) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gun || '')) gun = isoGun(new Date());
  const bugun = isoGun(new Date());
  const el = h('div');
  el.append(h('div', { class: 'hafta-gezinme' },
    h('a', { class: 'ikon-dugme', href: `#/gun/${gunEkle(gun, -1)}`, 'aria-label': 'Önceki gün', style: { textDecoration: 'none' } }, '◀'),
    h('div', { class: 'etiket-orta' }, `${goreceliGun(gun, bugun)} · yaklaşık ${gunYogunlugu(gun, durum, bugun)} saat iş`),
    h('a', { class: 'ikon-dugme', href: `#/gun/${gunEkle(gun, 1)}`, 'aria-label': 'Sonraki gün', style: { textDecoration: 'none' } }, '▶')));

  const olaylar = gunOlaylari(gun, durum);
  el.append(bolumBasligi('Akış', h('button', { type: 'button', class: 'dugme', style: { padding: '6px 10px' }, onclick: () => etkinlikFormu(null, { tarih: gun }) }, '+ Plan')));
  el.append(olaylar.length ? akis(gun, olaylar, { simdiGoster: gun === bugun }) : bosMesaj('Bu gün boş.'));

  const teslim = gunTeslimleri(gun, durum);
  el.append(bolumBasligi('Bu gün teslim'));
  el.append(teslim.length ? h('div', { class: 'liste' }, teslim.map((g) => gorevSatiri(g, { duzenle: gorevFormu }))) : bosMesaj('Teslim yok.'));

  const notlar = durum.notlar.filter((n) => n.gun === gun);
  if (notlar.length) {
    el.append(bolumBasligi(`Notlar (${notlar.length})`));
    el.append(h('div', { class: 'liste' }, notlar.map(notKarti)));
  }
  return { baslik: tarihMetni(gun), geri: true, icerik: el, ekle: () => etkinlikFormu(null, { tarih: gun }) };
}
