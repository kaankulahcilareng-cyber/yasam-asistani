// HIZLI GİRİŞ ve HIZLI ONAY
// Yazılan (ya da söylenen) cümle girdi.js ile çözümlenir. Her şey anlaşıldıysa
// doğrudan kaydedilir; eksik kısım varsa tahmin yürütülmez, yalnızca eksik
// alanlar için tek dokunuşluk seçenekler gösterilir.
import { h, sayfaAc, sayfaKapat, bildir, yerlestir } from './dom.js';
import { girdiyiIsle } from '../girdi/girdi.js';
import { durum, ekle, guncelle, bul, geriAl } from '../veri.js';
import { KATEGORILER, GOREV_KATEGORILERI, ETKINLIK_KATEGORILERI, katRenk } from '../sabitler.js';
import { isoGun, gunEkle, tarihMetni, GUN_KISA, haftaGunu } from '../tarih.js';
import { gorevRisk, suankiDers } from '../analiz.js';
import { gorevLinki, etkinlikLinki } from '../takvimLink.js';
import { gorevFormu, etkinlikFormu, notFormu, planUyarilari } from './formlar.js';
import { yaziRengi } from './bilesenler.js';

const TUR_ADI = { gorev: '📝 Görev', etkinlik: '📅 Plan', not: '🗒️ Not', ilerleme: '📈 İlerleme' };

export async function hizliIsle(metin, { varsayilanTur = null } = {}) {
  metin = (metin || '').trim();
  if (!metin) return;
  const baglam = { simdi: new Date(), dersler: durum.dersler, projeler: durum.projeler, gorevler: durum.gorevler };
  let r;
  try {
    r = await girdiyiIsle(metin, baglam);
  } catch (e) {
    console.error(e);
    bildir('Cümle işlenemedi, tekrar dene.', { uyari: true });
    return;
  }
  if (!r.tur && varsayilanTur) r.tur = varsayilanTur;
  normalle(r);
  if (!eksikler(r).length) kaydet(r);
  else onayEkrani(r);
}

// Seçilen türe uymayan kategoriyi temizler
function normalle(r) {
  if (r.tur === 'gorev' && r.kategori && !GOREV_KATEGORILERI.includes(r.kategori)) r.kategori = r.kategori === 'ders' ? 'odev' : null;
  if (r.tur === 'etkinlik' && r.kategori && !ETKINLIK_KATEGORILERI.includes(r.kategori)) {
    r.kategori = { odev: 'calisma', dersProjesi: 'calisma', kisiselProje: 'diger' }[r.kategori] || null;
  }
}

function ilerlemeDegeri(r) {
  if (r.ilerleme !== null && r.ilerleme !== undefined) return r.ilerleme;
  const g = bul('gorevler', r.hedefGorevId);
  const toplam = r.toplamBirim || (g && g.toplamBirim);
  if (toplam && r.yapilanBirim !== null && r.yapilanBirim !== undefined) return Math.min(100, Math.round((r.yapilanBirim / toplam) * 100));
  if (toplam && r.kalanBirim !== null && r.kalanBirim !== undefined) return Math.max(0, Math.round(((toplam - r.kalanBirim) / toplam) * 100));
  return null;
}

function eksikler(r) {
  const e = [];
  if (!r.tur) return ['tur'];
  if (r.tur === 'gorev') {
    if (!r.kategori) e.push('kategori');
    if (!r.tarih && !r.tarihsiz) e.push('tarih');
  } else if (r.tur === 'etkinlik') {
    if (!r.kategori) e.push('kategori');
    if (!r.tarih) e.push('tarih');
    if (!r.saat && !r.tumGun) e.push('saat');
  } else if (r.tur === 'ilerleme') {
    if (!r.hedefGorevId) e.push('gorevSecimi');
    else if (ilerlemeDegeri(r) === null) e.push('ilerlemeDegeri');
  }
  return e;
}

// ---------- Kaydetme ----------
function kaydet(r) {
  sayfaKapat();
  const duzeltme = r.duzeltmeler && r.duzeltmeler.length ? ` (${r.duzeltmeler.map((d) => `${d.yazilan}→${d.dogru}`).join(', ')})` : '';
  const geriAlEylemi = { ad: 'Geri al', f: () => { if (geriAl()) bildir('Geri alındı'); } };

  if (r.tur === 'gorev') {
    const ilerleme = r.ilerleme ?? 0;
    const g = ekle('gorevler', {
      baslik: r.baslik || KATEGORILER[r.kategori].ad, kategori: r.kategori, teslim: r.tarih || null, saat: r.saat || null,
      ilerleme, toplamBirim: r.toplamBirim || null, yapilanBirim: r.yapilanBirim ?? null, birim: r.birim || null,
      dersId: r.dersId || null, projeId: r.projeId || null, tamamlandi: ilerleme >= 100, aciklama: '', fotoIdler: [],
    });
    const eylem = g.teslim ? [{ ad: '📅 Takvime', href: gorevLinki(g) }] : [];
    bildir(`✓ ${KATEGORILER[g.kategori].ad}: ${g.baslik}${g.teslim ? ' · ' + tarihMetni(g.teslim, { gunAdi: false }) : ''}${duzeltme}`, { eylemler: [...eylem, geriAlEylemi], sure: 5000 });
    const risk = gorevRisk(g, isoGun(new Date()));
    if (['yuksek', 'gecikti'].includes(risk.seviye)) bildir(`⚠ ${risk.mesaj}`, { uyari: true, sure: 7000 });
  } else if (r.tur === 'etkinlik') {
    const plan = { baslik: r.baslik || KATEGORILER[r.kategori].ad, kategori: r.kategori, tarih: r.tarih, baslangic: r.saat || null, bitis: r.bitis || null, dersId: r.dersId || null, aciklama: '' };
    const uyarilar = planUyarilari(plan);
    const e = ekle('etkinlikler', plan);
    bildir(`✓ Plan: ${e.baslik} · ${tarihMetni(e.tarih, { gunAdi: false })}${e.baslangic ? ' ' + e.baslangic : ''}${duzeltme}`, { eylemler: [{ ad: '📅 Takvime', href: etkinlikLinki(e) }, geriAlEylemi], sure: 5000 });
    if (uyarilar.length) bildir(uyarilar.join('\n'), { uyari: true, sure: 8000 });
  } else if (r.tur === 'ilerleme') {
    const g = bul('gorevler', r.hedefGorevId);
    const v = ilerlemeDegeri(r);
    const deg = { ilerleme: v };
    if (r.toplamBirim) deg.toplamBirim = r.toplamBirim;
    if (r.birim) deg.birim = r.birim;
    const toplam = deg.toplamBirim || g.toplamBirim;
    if (toplam) deg.yapilanBirim = Math.round((v / 100) * toplam);
    if (v >= 100) { deg.tamamlandi = true; deg.tamamlanma = new Date().toISOString(); }
    guncelle('gorevler', g.id, deg);
    bildir(v >= 100 ? `🎉 ${g.baslik} tamamlandı!` : `📈 ${g.baslik}: %${v}`, { eylemler: [geriAlEylemi], sure: 5000 });
    const risk = gorevRisk(g, isoGun(new Date()));
    if (['yuksek', 'gecikti'].includes(risk.seviye)) bildir(`⚠ ${risk.mesaj}`, { uyari: true, sure: 7000 });
  } else if (r.tur === 'not') {
    let dersId = r.dersId;
    let onerildi = false;
    if (!dersId && !r.projeId) {
      const d = suankiDers(durum, new Date());
      if (d) { dersId = d.id; onerildi = true; }
    }
    const n = ekle('notlar', { metin: r.metin || r.ham, gun: isoGun(new Date()), dersId: dersId || null, projeId: r.projeId || null, gorevId: null, fotoIdler: [] });
    const ders = bul('dersler', dersId);
    const eylemler = [];
    if (onerildi) eylemler.push({ ad: 'Dersten çıkar', f: () => { guncelle('notlar', n.id, { dersId: null }, { gecmis: false }); bildir('Ders bağlantısı kaldırıldı'); } });
    eylemler.push(geriAlEylemi);
    bildir(`✓ Not kaydedildi${ders ? ' · 🎓 ' + ders.ad : ''}`, { eylemler, sure: 5000 });
  }
}

// ---------- Hızlı onay ekranı ----------
function secenekDugmesi(metin, f, stil) {
  return h('button', { type: 'button', class: 'secenek', style: stil, onclick: f }, metin);
}

function onayEkrani(r) {
  const kap = h('div');
  const baslik = h('input', { class: 'baslik-girdi', type: 'text', value: r.tur === 'not' ? r.metin : r.baslik, 'aria-label': 'Başlık' });
  baslik.addEventListener('input', () => { if (r.tur === 'not') r.metin = baslik.value; else r.baslik = baslik.value; });

  const sec = (f) => () => { f(); normalle(r); if (!eksikler(r).length) kaydet(r); else ciz(); };

  function ozet() {
    const e = [];
    if (r.tur) e.push(h('span', { class: 'etiket' }, TUR_ADI[r.tur]));
    if (r.kategori) {
      const renk = katRenk(r.kategori);
      e.push(h('span', { class: 'etiket kat', style: { background: renk, color: yaziRengi(renk) } }, `${KATEGORILER[r.kategori].simge} ${KATEGORILER[r.kategori].ad}`));
    }
    if (r.tarih) e.push(h('span', { class: 'etiket' }, `📆 ${tarihMetni(r.tarih)}`));
    if (r.saat) e.push(h('span', { class: 'etiket' }, `🕐 ${r.saat}${r.bitis ? '–' + r.bitis : ''}`));
    const ders = bul('dersler', r.dersId);
    if (ders) e.push(h('span', { class: 'etiket' }, `🎓 ${ders.ad}`));
    if (r.ilerleme !== null && r.ilerleme !== undefined) e.push(h('span', { class: 'etiket' }, `📈 %${r.ilerleme}`));
    return h('div', { class: 'onay-ozet' }, e);
  }

  function soru(alan) {
    const bugun = new Date();
    if (alan === 'tur') {
      return [h('div', { class: 'onay-soru' }, 'Bu ne?'), h('div', { class: 'secenekler' },
        secenekDugmesi('📝 Görev', sec(() => { r.tur = 'gorev'; })),
        secenekDugmesi('📅 Plan', sec(() => { r.tur = 'etkinlik'; })),
        secenekDugmesi('🗒️ Not', sec(() => { r.tur = 'not'; r.metin = r.metin || r.ham; })))];
    }
    if (alan === 'kategori') {
      const liste = r.tur === 'gorev' ? GOREV_KATEGORILERI : ETKINLIK_KATEGORILERI;
      return [h('div', { class: 'onay-soru' }, 'Kategori?'), h('div', { class: 'secenekler' },
        liste.map((k) => secenekDugmesi(`${KATEGORILER[k].simge} ${KATEGORILER[k].ad}`, sec(() => { r.kategori = k; }), { borderLeft: `5px solid ${katRenk(k)}` })))];
    }
    if (alan === 'tarih') {
      const secim = h('input', { type: 'date', class: 'gizli', onchange: (e) => { if (e.target.value) sec(() => { r.tarih = e.target.value; })(); } });
      const gunler = [];
      for (let i = 0; i < 7; i++) {
        const d = gunEkle(bugun, i);
        const ad = i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : GUN_KISA[haftaGunu(d)];
        gunler.push(secenekDugmesi(ad, sec(() => { r.tarih = isoGun(d); })));
      }
      return [h('div', { class: 'onay-soru' }, r.tur === 'gorev' ? 'Teslim ne zaman?' : 'Hangi gün?'), h('div', { class: 'secenekler' },
        gunler,
        secenekDugmesi('📆 Seç', () => (secim.showPicker ? secim.showPicker() : secim.click())),
        r.tur === 'gorev' ? secenekDugmesi('Tarihsiz', sec(() => { r.tarihsiz = true; })) : null,
        secim)];
    }
    if (alan === 'saat') {
      const secim = h('input', { type: 'time', class: 'gizli', onchange: (e) => { if (e.target.value) sec(() => { r.saat = e.target.value; })(); } });
      return [h('div', { class: 'onay-soru' }, 'Saat kaçta?'), h('div', { class: 'secenekler' },
        ['09:00', '12:00', '14:00', '17:00', '19:00', '21:00'].map((s) => secenekDugmesi(s, sec(() => { r.saat = s; }))),
        secenekDugmesi('🕐 Seç', () => (secim.showPicker ? secim.showPicker() : secim.click())),
        secenekDugmesi('Tüm gün', sec(() => { r.tumGun = true; })),
        secim)];
    }
    if (alan === 'gorevSecimi') {
      return [h('div', { class: 'onay-soru' }, 'Hangi görev?'), h('div', { class: 'secenekler' },
        r.adayGorevIdleri.map((id) => bul('gorevler', id)).filter(Boolean).map((g) => secenekDugmesi(g.baslik, sec(() => { r.hedefGorevId = g.id; }), { borderLeft: `5px solid ${katRenk(g.kategori)}` })),
        secenekDugmesi('➕ Yeni görev', sec(() => { r.tur = 'gorev'; })))];
    }
    if (alan === 'ilerlemeDegeri') {
      const g = bul('gorevler', r.hedefGorevId);
      const deger = h('b', {}, `%${g.ilerleme || 0}`);
      const s = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(g.ilerleme || 0), style: { width: '100%' }, oninput: () => { deger.textContent = `%${s.value}`; } });
      return [h('div', { class: 'onay-soru' }, `${g.baslik}: ilerleme `, deger), s,
        h('button', { type: 'button', class: 'dugme ana', style: { marginTop: '8px' }, onclick: sec(() => { r.ilerleme = Number(s.value); }) }, 'Tamam')];
    }
    return [];
  }

  function ayrintili() {
    sayfaKapat();
    const ortak = { dersId: r.dersId, projeId: r.projeId };
    if (r.tur === 'gorev' || r.tur === 'ilerleme' || !r.tur) {
      gorevFormu(null, { baslik: r.baslik, kategori: r.kategori || 'odev', teslim: r.tarih, saat: r.saat, ilerleme: r.ilerleme || 0, toplamBirim: r.toplamBirim, birim: r.birim, ...ortak });
    } else if (r.tur === 'etkinlik') {
      etkinlikFormu(null, { baslik: r.baslik, kategori: r.kategori || 'diger', tarih: r.tarih || isoGun(new Date()), baslangic: r.saat, bitis: r.bitis, ...ortak });
    } else {
      notFormu(null, { metin: r.metin || r.ham, ...ortak });
    }
  }

  function ciz() {
    const e = eksikler(r);
    yerlestir(kap, 
      h('h3', {}, 'Tek dokunuşla tamamla'),
      baslik,
      ozet(),
      r.duzeltmeler && r.duzeltmeler.length ? h('div', { class: 'duzeltme' }, '✎ ' + r.duzeltmeler.map((d) => `${d.yazilan} → ${d.dogru}`).join(', ')) : null,
      ...e.flatMap((a) => soru(a)),
      h('div', { class: 'dugme-satiri', style: { marginTop: '14px' } },
        h('button', { type: 'button', class: 'dugme', onclick: ayrintili }, '✎ Ayrıntılı'),
        h('button', { type: 'button', class: 'dugme', onclick: () => sayfaKapat() }, 'Vazgeç')),
    );
  }
  ciz();
  sayfaAc(kap);
}
