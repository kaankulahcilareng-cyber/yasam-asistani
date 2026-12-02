// TAKVİM: haftalık görünüm (dolu/boş saatler, çakışmalar) ve aylık
// yoğunluk haritası.
import { h } from './dom.js';
import { durum } from '../veri.js';
import { gunOlaylari, cakisanlar, gunYogunlugu, yogunlukSeviyesi, gunTeslimleri } from '../analiz.js';
import {
  isoGun, gunEkle, haftaBasi, GUN_KISA, AY_ADLARI, dakika, ayinGunSayisi, haftaGunu, tarihMetni, iki,
} from '../tarih.js';
import { KATEGORILER, katRenk, VARSAYILAN_SURE_DK } from '../sabitler.js';
import { etkinlikFormu, gorevFormu } from './formlar.js';
import { olayTikla } from './bugun.js';
import { yaziRengi } from './bilesenler.js';

const SAAT_Y = 44;
let mod = 'hafta';
let haftaOfset = 0;
let ayOfset = 0;

export function takvimEkrani() {
  const el = h('div');
  const sekme = (ad, m) => h('button', { type: 'button', class: mod === m ? 'secili' : '', onclick: () => { mod = m; window.dispatchEvent(new Event('yeniden-ciz')); } }, ad);
  el.append(h('div', { class: 'sekmeler' }, sekme('Hafta', 'hafta'), sekme('Ay (yoğunluk)', 'ay')));
  el.append(mod === 'hafta' ? haftaGorunumu() : ayGorunumu());
  el.append(lejant());
  return { baslik: 'Takvim', geri: true, icerik: el, ekle: () => etkinlikFormu(null, {}) };
}

function gezinme(etiket, geri, ileri, bugunF) {
  return h('div', { class: 'hafta-gezinme' },
    h('button', { type: 'button', class: 'ikon-dugme', 'aria-label': 'Önceki', onclick: geri }, '◀'),
    h('div', { class: 'etiket-orta', onclick: bugunF }, etiket),
    h('button', { type: 'button', class: 'ikon-dugme', 'aria-label': 'Sonraki', onclick: ileri }, '▶'));
}

function yenile() { window.dispatchEvent(new Event('yeniden-ciz')); }

function lejant() {
  return h('div', { class: 'lejant' }, Object.entries(KATEGORILER).map(([, k]) => h('span', {}, h('span', { class: 'nokta', style: { background: k.renk } }), k.ad)));
}

// Çakışan blokları yan yana yerleştirmek için sütun ata
function yerlesim(olaylar) {
  const zamanli = olaylar.filter((o) => o.baslangic).map((o) => {
    const b = dakika(o.baslangic);
    let s = o.bitis ? dakika(o.bitis) : b + VARSAYILAN_SURE_DK;
    if (s <= b) s = b + VARSAYILAN_SURE_DK;
    return { o, b, s, sutun: 0, toplam: 1 };
  }).sort((x, y) => x.b - y.b);
  let grup = [], grupSon = -1;
  const kapat = () => { const n = Math.max(...grup.map((x) => x.sutun)) + 1; grup.forEach((x) => { x.toplam = n; }); grup = []; };
  for (const x of zamanli) {
    if (grup.length && x.b >= grupSon) { kapat(); grupSon = -1; }
    const dolu = new Set(grup.filter((y) => y.s > x.b).map((y) => y.sutun));
    let s = 0; while (dolu.has(s)) s++;
    x.sutun = s;
    grup.push(x);
    grupSon = Math.max(grupSon, x.s);
  }
  if (grup.length) kapat();
  return zamanli;
}

function haftaGorunumu() {
  const simdi = new Date();
  const bugun = isoGun(simdi);
  const bas = gunEkle(haftaBasi(simdi), haftaOfset * 7);
  const gunler = [...Array(7)].map((_, i) => isoGun(gunEkle(bas, i)));
  const olaylar = gunler.map((g) => gunOlaylari(g, durum));

  // Görünen saat aralığı
  let ilk = 7, son = 23;
  for (const l of olaylar) for (const o of l) {
    if (!o.baslangic) continue;
    ilk = Math.min(ilk, Math.floor(dakika(o.baslangic) / 60));
    son = Math.max(son, Math.ceil((o.bitis ? dakika(o.bitis) : dakika(o.baslangic) + 60) / 60));
  }
  son = Math.min(24, son);

  const son6 = gunEkle(bas, 6);
  const etiket = `${bas.getDate()} ${bas.getMonth() !== son6.getMonth() ? AY_ADLARI[bas.getMonth()].slice(0, 3) + ' ' : ''}– ${son6.getDate()} ${AY_ADLARI[son6.getMonth()]}`;
  const kap = h('div');
  kap.append(gezinme(etiket + (haftaOfset === 0 ? ' · bu hafta' : ''), () => { haftaOfset--; yenile(); }, () => { haftaOfset++; yenile(); }, () => { haftaOfset = 0; yenile(); }));

  const tablo = h('div', { class: 'hafta', style: { '--saat-y': `${SAAT_Y}px` } });
  tablo.append(h('div', { class: 'hafta-baslik' }, h('div'), gunler.map((g, i) => h('div', { class: g === bugun ? 'bugun' : '', onclick: () => { location.hash = `#/gun/${g}`; } }, GUN_KISA[i], h('b', {}, String(Number(g.slice(8))))))));

  // Tüm gün şeridi: teslimler ve saatsiz planlar
  tablo.append(h('div', { class: 'tum-gun' }, h('div', { style: { border: 'none', fontSize: '9px', color: 'var(--yazi-3)' } }, '📌'), gunler.map((g, i) => {
    const hucre = h('div');
    for (const t of gunTeslimleri(g, durum)) {
      const renk = katRenk(t.kategori);
      hucre.append(h('div', { class: 'teslim', style: { background: renk, color: yaziRengi(renk) }, title: `Teslim: ${t.baslik}`, onclick: () => gorevFormu(t) }, `📌${t.baslik}`));
    }
    for (const o of olaylar[i].filter((x) => !x.baslangic)) {
      const renk = katRenk(o.kategori);
      hucre.append(h('div', { class: 'teslim', style: { background: renk, color: yaziRengi(renk) }, onclick: () => olayTikla(o) }, o.baslik));
    }
    return hucre;
  })));

  const izgara = h('div', { class: 'izgara' });
  izgara.append(h('div', { class: 'saat-sutunu' }, [...Array(son - ilk)].map((_, i) => h('div', {}, i === 0 ? '' : `${iki(ilk + i)}`))));
  gunler.forEach((g, i) => {
    const cakisan = cakisanlar(olaylar[i]);
    const sutun = h('div', {
      class: 'gun-sutunu' + (g === bugun ? ' bugun' : ''),
      style: { height: `${(son - ilk) * SAAT_Y}px` },
      onclick: (e) => {
        if (e.target !== sutun) return;
        const saat = Math.min(23, ilk + Math.floor(e.offsetY / SAAT_Y));
        etkinlikFormu(null, { tarih: g, baslangic: `${iki(saat)}:00`, bitis: `${iki(Math.min(23, saat + 1))}:${saat + 1 > 23 ? '59' : '00'}` });
      },
    });
    for (const x of yerlesim(olaylar[i])) {
      const renk = katRenk(x.o.kategori);
      const ust = ((x.b - ilk * 60) / 60) * SAAT_Y;
      const boy = Math.max(16, ((x.s - x.b) / 60) * SAAT_Y - 2);
      const gen = 100 / x.toplam;
      sutun.append(h('div', {
        class: 'blok' + (cakisan.has(x.o.id) ? ' cakisma' : ''),
        style: { top: `${ust}px`, height: `${boy}px`, left: `calc(${x.sutun * gen}% + 1px)`, width: `calc(${gen}% - 2px)`, right: 'auto', background: renk, color: yaziRengi(renk) },
        title: `${x.o.baslangic} ${x.o.baslik}`,
        onclick: () => olayTikla(x.o),
      }, h('b', {}, x.o.baslangic), h('br'), x.o.baslik));
    }
    if (g === bugun) {
      const dk = simdi.getHours() * 60 + simdi.getMinutes();
      if (dk >= ilk * 60 && dk <= son * 60) sutun.append(h('div', { class: 'simdi-hat', style: { top: `${((dk - ilk * 60) / 60) * SAAT_Y}px` } }));
    }
    izgara.append(sutun);
  });
  tablo.append(izgara);
  kap.append(tablo);
  kap.append(h('div', { class: 'bos', style: { padding: '8px 0 0' } }, 'Boş bir saate dokunarak plan ekle. ⚠ işaretli bloklar çakışıyor.'));
  return kap;
}

function ayGorunumu() {
  const simdi = new Date();
  const bugun = isoGun(simdi);
  const ref = new Date(simdi.getFullYear(), simdi.getMonth() + ayOfset, 1);
  const yil = ref.getFullYear(), ay = ref.getMonth();
  const kap = h('div');
  kap.append(gezinme(`${AY_ADLARI[ay]} ${yil}`, () => { ayOfset--; yenile(); }, () => { ayOfset++; yenile(); }, () => { ayOfset = 0; yenile(); }));
  const izgara = h('div', { class: 'ay' }, GUN_KISA.map((g) => h('div', { class: 'gun-adi' }, g)));
  const bosluk = haftaGunu(ref);
  for (let i = 0; i < bosluk; i++) izgara.append(h('div', { class: 'hucre bos-hucre' }));
  const n = ayinGunSayisi(yil, ay);
  const teslimListesi = [];
  for (let d = 1; d <= n; d++) {
    const g = `${yil}-${iki(ay + 1)}-${iki(d)}`;
    const yuk = gunYogunlugu(g, durum, bugun);
    const sev = yogunlukSeviyesi(yuk);
    const teslim = gunTeslimleri(g, durum);
    teslimListesi.push(...teslim);
    izgara.append(h('button', {
      type: 'button', class: `hucre l${sev}` + (g === bugun ? ' bugun' : ''), title: `${tarihMetni(g)} · yaklaşık ${yuk} saat`,
      onclick: () => { location.hash = `#/gun/${g}`; },
    }, String(d), teslim.length ? h('span', { class: 'noktalar' }, teslim.slice(0, 3).map(() => h('i'))) : null));
  }
  kap.append(izgara);
  kap.append(h('div', { class: 'isi-lejant' }, 'Az', [0, 1, 2, 3, 4].map((i) => h('i', { style: { background: `var(--isi-${i})` } })), 'Çok'));
  kap.append(h('div', { class: 'bos', style: { padding: '6px 0' } }, 'Renk: ders, spor, planlar ve görevlerin kalan işine göre tahmini iş yükü. Noktalar teslimleri gösterir. Bir güne dokun.'));
  if (teslimListesi.length) {
    kap.append(h('div', { class: 'bolum' }, h('h2', {}, `${AY_ADLARI[ay]} teslimleri`)));
    kap.append(h('div', { class: 'kart' }, teslimListesi.map((t) => h('div', { class: 'ayar-satiri', style: { cursor: 'pointer' }, onclick: () => gorevFormu(t) },
      h('span', { class: 'nokta', style: { background: katRenk(t.kategori) } }),
      h('span', { class: 'ad' }, t.baslik, h('small', {}, `${tarihMetni(t.teslim)} · %${t.ilerleme || 0}`))))));
  }
  return kap;
}
