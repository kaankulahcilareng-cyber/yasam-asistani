// ANA EKRAN: sade kutular. Bir kutuya dokununca ilgili bölüm açılır.
import { h } from './dom.js';
import { durum } from '../veri.js';
import { gunOlaylari, gunTeslimleri, uyarilar, gorevRisk, gunYogunlugu, yogunlukSeviyesi } from '../analiz.js';
import { isoGun, gunEkle, haftaBasi, GUN_KISA, tarihMetni, simdiSaat, GUN_ADLARI, haftaGunu } from '../tarih.js';
import { GOREV_KATEGORILERI, katRenk, katAd, PROGRAM_TURLERI } from '../sabitler.js';

function kutu(sinif, href, baslik, simge, rozet, ...icerik) {
  return h('button', { type: 'button', class: 'kutu ' + sinif, onclick: () => { location.hash = href; } },
    h('div', { class: 'kutu-baslik' }, h('span', { class: 'simge' }, simge), baslik, rozet),
    ...icerik);
}

export function anaEkran() {
  const simdi = new Date();
  const bugun = isoGun(simdi);
  const saat = simdiSaat(simdi);
  const olaylar = gunOlaylari(bugun, durum);
  const teslimler = gunTeslimleri(bugun, durum);
  const uy = uyarilar(durum, simdi);
  const onemli = uy.filter((u) => u.onem >= 2).length;

  // --- Bugün ---
  const siradaki = olaylar.filter((o) => !o.baslangic || (o.bitis || o.baslangic) >= saat).slice(0, 3);
  const bugunKutusu = kutu('genis', '#/bugun', 'Bugün', '☀️',
    uy.length ? h('span', { class: 'rozet ' + (onemli ? 'tehlike' : 'uyari') }, `⚠ ${uy.length}`) : null,
    siradaki.length
      ? h('div', { class: 'akis-mini' }, siradaki.map((o) => h('div', {},
        h('span', { class: 'saat' }, o.baslangic || 'gün'), h('span', { class: 'nokta', style: { background: katRenk(o.kategori) } }), o.baslik)))
      : h('div', { class: 'kucuk' }, olaylar.length ? 'Bugünkü planlar bitti 👏' : 'Bugün için plan yok.'),
    h('div', { class: 'kucuk' }, [
      `${olaylar.length} etkinlik`,
      teslimler.length ? `${teslimler.length} teslim` : null,
      uy.length ? `${uy.length} uyarı` : null,
    ].filter(Boolean).join(' · ')));

  // --- Takvim: bu haftanın yoğunluğu ---
  const bas = haftaBasi(simdi);
  const mini = h('div', { class: 'mini-hafta' });
  for (let i = 0; i < 7; i++) {
    const g = isoGun(gunEkle(bas, i));
    const sev = yogunlukSeviyesi(gunYogunlugu(g, durum, bugun));
    mini.append(h('div', { class: 'mini-gun' + (g === bugun ? ' bugun' : '') }, GUN_KISA[i][0], h('div', { class: 'kare', style: { background: `var(--isi-${sev})` } })));
  }
  const takvimKutusu = kutu('', '#/takvim', 'Takvim', '📅', null, h('div', { class: 'kucuk' }, tarihMetni(bugun)), mini);

  // --- Görevler ---
  const acik = durum.gorevler.filter((g) => !g.tamamlandi);
  const riskli = acik.filter((g) => ['yuksek', 'gecikti'].includes(gorevRisk(g, bugun).seviye)).length;
  const gorevKutusu = kutu('', '#/gorevler', 'Görevler', '✅',
    riskli ? h('span', { class: 'rozet tehlike' }, `⚠ ${riskli}`) : null,
    h('div', { class: 'buyuk' }, String(acik.length)),
    h('div', { class: 'sayac-satiri' }, GOREV_KATEGORILERI.map((k) => {
      const n = acik.filter((g) => g.kategori === k).length;
      return n ? h('span', { class: 'sayac', title: katAd(k) }, h('span', { class: 'nokta', style: { background: katRenk(k) } }), String(n)) : null;
    })),
    acik.length ? null : h('div', { class: 'kucuk' }, 'Açık görev yok'));

  // --- Notlar ---
  const son = [...durum.notlar].sort((a, b) => (b.olusturma || '').localeCompare(a.olusturma || ''))[0];
  const bugunNot = durum.notlar.filter((n) => n.gun === bugun).length;
  const notKutusu = kutu('', '#/notlar', 'Notlar', '🗒️', bugunNot ? h('span', { class: 'rozet' }, `bugün ${bugunNot}`) : null,
    h('div', { class: 'buyuk' }, String(durum.notlar.length)),
    h('div', { class: 'kucuk', style: { overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical' } }, son ? (son.metin || '📷 Fotoğraf') : 'Henüz not yok'));

  // --- Programlarım ---
  const w = haftaGunu(simdi);
  const bugunProg = durum.programlar.filter((p) => (p.gunler || []).includes(w));
  const programKutusu = kutu('', '#/program', 'Programlarım', '🗓️', null,
    h('div', { class: 'buyuk' }, String(bugunProg.length)),
    h('div', { class: 'kucuk' }, `${GUN_ADLARI[w]} programı`),
    h('div', { class: 'sayac-satiri' }, PROGRAM_TURLERI.map((t) => {
      const n = bugunProg.filter((p) => p.tur === t).length;
      return n ? h('span', { class: 'sayac' }, h('span', { class: 'nokta', style: { background: katRenk(t) } }), `${n} ${katAd(t).toLocaleLowerCase('tr-TR')}`) : null;
    })),
    durum.programlar.length ? null : h('div', { class: 'kucuk' }, 'Ders, spor ve çalışma programını bir kez gir'));

  const ilkKullanim = !durum.gorevler.length && !durum.notlar.length && !durum.programlar.length && !durum.etkinlikler.length;
  return {
    baslik: 'Yaşam Asistanı',
    altBaslik: tarihMetni(bugun, { gunAdi: true }),
    icerik: h('div', {},
      h('div', { class: 'kutular' }, bugunKutusu, takvimKutusu, gorevKutusu, notKutusu, programKutusu),
      ilkKullanim ? h('div', { class: 'kart', style: { marginTop: '14px', fontSize: '14px' } },
        h('b', {}, '👋 Başlarken'),
        h('ol', { style: { margin: '6px 0 0', paddingLeft: '20px' } },
          h('li', {}, 'Programlarım’a ders, spor ve çalışma programını bir kez gir.'),
          h('li', {}, 'Alttaki kutuya kısa cümleler yaz: “cuma 17 topluluk toplantısı”, “statik ödevi teslim 12 aralık”.'),
          h('li', {}, 'Ayarlar’dan ara sıra yedek al.'))) : null),
  };
}
