// BUGÜN EKRANI: uyarılar, günün akışı, aciliyet sırasına göre görevler,
// yaklaşan teslimler.
import { h } from './dom.js';
import { durum } from '../veri.js';
import { gunOlaylari, cakisanlar, uyarilar, aciliyetSirala, gorevRisk, yaklasanTeslimler } from '../analiz.js';
import { isoGun, tarihMetni, goreceliGun, yerelGun } from '../tarih.js';
import { katRenk } from '../sabitler.js';
import { gorevSatiri, olaySatiri, bolumBasligi, bosMesaj, simdiCizgisiGerekli } from './bilesenler.js';
import { gorevFormu, etkinlikFormu, programFormu } from './formlar.js';

const UYARI_SIMGE = { gecikti: '⏰', risk: '⚠️', cakisma: '⛔', ihmal: '💤', yedek: '💾' };

export function olayTikla(o) {
  if (o.tip === 'program') programFormu(o.kaynak);
  else etkinlikFormu(o.kaynak);
}

export function akis(gun, olaylar, { simdiGoster = false } = {}) {
  const c = cakisanlar(olaylar);
  const liste = h('div', { class: 'liste' });
  let cizgiKondu = !simdiGoster;
  olaylar.forEach((o, i) => {
    if (!cizgiKondu && simdiCizgisiGerekli(olaylar[i - 1], o) && i > 0) { liste.append(h('div', { class: 'simdi-cizgisi' })); cizgiKondu = true; }
    liste.append(olaySatiri(o, { cakisma: c.has(o.id), gun, tikla: olayTikla }));
  });
  return liste;
}

export function bugunEkrani() {
  const simdi = new Date();
  const bugun = isoGun(simdi);
  const el = h('div');

  // Uyarılar
  const uy = uyarilar(durum, simdi);
  if (uy.length) {
    el.append(bolumBasligi('Uyarılar'));
    el.append(h('div', { class: 'liste' }, uy.slice(0, 8).map((u) => h('div', {
      class: `uyari-kart onem-${u.onem}`,
      onclick: () => {
        if (u.gorevId) { const g = durum.gorevler.find((x) => x.id === u.gorevId); if (g) gorevFormu(g); }
        else if (u.tur === 'yedek') location.hash = '#/ayarlar';
        else if (u.gun) location.hash = `#/gun/${u.gun}`;
        else if (u.kategori) location.hash = `#/gorevler?k=${u.kategori}`;
      },
    }, h('span', { class: 'simge' }, UYARI_SIMGE[u.tur] || '⚠️'), h('span', {}, u.mesaj)))));
  }

  // Günün akışı
  const olaylar = gunOlaylari(bugun, durum);
  el.append(bolumBasligi('Bugünün akışı', h('button', { class: 'dugme', style: { padding: '6px 10px' }, onclick: () => etkinlikFormu(null, { tarih: bugun }) }, '+ Plan')));
  el.append(olaylar.length ? akis(bugun, olaylar, { simdiGoster: true }) : bosMesaj('Bugün için ders, spor ya da plan yok.'));

  // Görevler (aciliyet sırası)
  const acik = aciliyetSirala(durum.gorevler.filter((g) => !g.tamamlandi), bugun);
  let oncelikli = acik.filter((g) => {
    const r = gorevRisk(g, bugun);
    return ['gecikti', 'yuksek', 'orta'].includes(r.seviye) || (r.gunKalan !== null && r.gunKalan <= 7);
  });
  if (!oncelikli.length) oncelikli = acik.slice(0, 3);
  el.append(bolumBasligi('Öncelikli görevler', h('a', { href: '#/gorevler', class: 'dugme', style: { padding: '6px 10px' } }, `Tümü (${acik.length})`)));
  el.append(oncelikli.length ? h('div', { class: 'liste' }, oncelikli.map((g) => gorevSatiri(g, { duzenle: gorevFormu }))) : bosMesaj('Açık görev yok 🎉'));

  // Bugün tamamlananlar
  const bitenler = durum.gorevler.filter((g) => g.tamamlandi && yerelGun(g.tamamlanma) === bugun);
  if (bitenler.length) {
    el.append(bolumBasligi(`Bugün tamamlananlar (${bitenler.length})`));
    el.append(h('div', { class: 'liste' }, bitenler.map((g) => gorevSatiri(g, { duzenle: gorevFormu }))));
  }

  // Yaklaşan teslimler
  const yaklasan = yaklasanTeslimler(durum, bugun, 14);
  if (yaklasan.length) {
    el.append(bolumBasligi('Yaklaşan teslimler (14 gün)'));
    el.append(h('div', { class: 'kart' }, yaklasan.map((g) => h('div', { class: 'ayar-satiri', onclick: () => gorevFormu(g), style: { cursor: 'pointer' } },
      h('span', { class: 'nokta', style: { background: katRenk(g.kategori) } }),
      h('span', { class: 'ad' }, g.baslik, h('small', {}, `${tarihMetni(g.teslim)} · %${g.ilerleme || 0}`)),
      h('b', { style: { fontSize: '13px' } }, goreceliGun(g.teslim, bugun))))));
  }
  return { baslik: 'Bugün', altBaslik: tarihMetni(bugun), geri: true, icerik: el };
}
