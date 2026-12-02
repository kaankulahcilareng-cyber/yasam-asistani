// NOTLAR: güne göre gruplanmış liste, derse/projeye göre filtre, arama.
import { h, yerlestir } from './dom.js';
import { durum, bul, fotoGetir } from '../veri.js';
import { tarihMetni, goreceliGun, isoGun, yerelSaat } from '../tarih.js';
import { katla } from '../girdi/metin.js';
import { bolumBasligi, bosMesaj } from './bilesenler.js';
import { notFormu, buyukGoster } from './formlar.js';

let filtre = 'hepsi';
let arama = '';

export function notKarti(n) {
  const ders = bul('dersler', n.dersId);
  const proje = bul('projeler', n.projeId);
  const gorev = bul('gorevler', n.gorevId);
  const kart = h('div', { class: 'not-kart', onclick: () => notFormu(n) });
  if (n.metin) kart.append(h('div', { class: 'metin' }, n.metin));
  if (n.fotoIdler && n.fotoIdler.length) {
    const r = h('div', { class: 'kucuk-resimler' });
    for (const id of n.fotoIdler.slice(0, 4)) {
      const img = h('img', { alt: 'Fotoğraf', loading: 'lazy', onclick: (e) => { e.stopPropagation(); if (img.src) buyukGoster(img.src); } });
      fotoGetir(id).then((v) => { if (v) img.src = v; });
      r.append(img);
    }
    kart.append(r);
  }
  kart.append(h('div', { class: 'alt' },
    h('span', {}, yerelSaat(n.olusturma)),
    ders ? h('span', { class: 'etiket' }, `🎓 ${ders.ad}`) : null,
    proje ? h('span', { class: 'etiket' }, `🛠️ ${proje.ad}`) : null,
    gorev ? h('span', { class: 'etiket' }, `✅ ${gorev.baslik}`) : null));
  return kart;
}

export function notlarEkrani() {
  const el = h('div');
  const bugun = isoGun(new Date());
  const kullanilanDersler = durum.dersler.filter((d) => durum.notlar.some((n) => n.dersId === d.id));
  const kullanilanProjeler = durum.projeler.filter((p) => durum.notlar.some((n) => n.projeId === p.id));
  const cip = (k, ad) => h('button', { type: 'button', class: 'cip' + (filtre === k ? ' secili' : ''), onclick: () => { filtre = k; window.dispatchEvent(new Event('yeniden-ciz')); } }, ad);
  const ara = h('input', {
    type: 'search', placeholder: '🔎 Notlarda ara', value: arama,
    style: { width: '100%', height: '42px', borderRadius: '12px', border: '1px solid var(--cizgi)', padding: '0 12px', background: 'var(--kart)', fontSize: '16px' },
    oninput: (e) => { arama = e.target.value; listeyiCiz(); },
  });
  el.append(ara);
  el.append(h('div', { class: 'cipler' }, cip('hepsi', 'Tümü'), cip('bugun', 'Bugün'),
    kullanilanDersler.map((d) => cip('d:' + d.id, `🎓 ${d.ad}`)),
    kullanilanProjeler.map((p) => cip('p:' + p.id, `🛠️ ${p.ad}`)),
    cip('bagsiz', 'Bağlantısız')));
  const listeKap = h('div');
  el.append(listeKap);

  function listeyiCiz() {
    const q = katla(arama.trim());
    let notlar = durum.notlar.filter((n) => {
      if (filtre === 'bugun' && n.gun !== bugun) return false;
      if (filtre.startsWith('d:') && n.dersId !== filtre.slice(2)) return false;
      if (filtre.startsWith('p:') && n.projeId !== filtre.slice(2)) return false;
      if (filtre === 'bagsiz' && (n.dersId || n.projeId || n.gorevId)) return false;
      if (q && !katla(n.metin || '').includes(q)) return false;
      return true;
    }).sort((a, b) => (b.gun + b.olusturma).localeCompare(a.gun + a.olusturma));
    if (!notlar.length) { yerlestir(listeKap, bosMesaj(durum.notlar.length ? 'Eşleşen not yok.' : 'Henüz not yok. Alttaki kutuya “not: …” yazarak ya da 📷 ile fotoğraf çekerek ekleyebilirsin.')); return; }
    const gruplar = new Map();
    for (const n of notlar.slice(0, 200)) { if (!gruplar.has(n.gun)) gruplar.set(n.gun, []); gruplar.get(n.gun).push(n); }
    yerlestir(listeKap, ...[...gruplar].flatMap(([gun, l]) => [
      bolumBasligi(`${goreceliGun(gun, bugun)} · ${tarihMetni(gun, { gunAdi: false })}`),
      h('div', { class: 'liste' }, l.map(notKarti)),
    ]));
  }
  listeyiCiz();
  return { baslik: 'Notlar', geri: true, icerik: el, ekle: () => notFormu(null, filtre.startsWith('d:') ? { dersId: filtre.slice(2) } : {}), varsayilanTur: 'not' };
}
