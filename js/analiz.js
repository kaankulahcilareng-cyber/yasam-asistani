// ANALİZ: risk, çakışma, aciliyet sıralaması, ihmal edilen alanlar ve
// günlük yoğunluk hesapları. Bu dosyadaki fonksiyonlar saf fonksiyonlardır
// (veriyi değiştirmez); bu sayede otomatik testlerle denetlenir.
import { gunFarki, haftaGunu, dakika, gunEkle, isoGun, tarihMetni, kalanMetni, yerelGun } from './tarih.js';
import { RISK, BAYAT_GOREV_GUN, BAYAT_KATEGORI_GUN, YEDEK_HATIRLATMA_GUN, VARSAYILAN_SURE_DK, GOREV_KATEGORILERI, katAd } from './sabitler.js';

// ---------------- Risk ----------------
// Formül: teslime kalan işi (100 - ilerleme) teslime kalan gün sayısına
// bölerek "günde gereken ilerleme" bulunur. Teslim bugün ya da yarınsa
// kalan gün 1 kabul edilir.
export function gorevRisk(g, bugun) {
  const ilerleme = Math.max(0, Math.min(100, Number(g.ilerleme) || 0));
  const r = { ilerleme, gunKalan: null, gerekliGunluk: null, beklenen: null, zamanOrani: null, seviye: 'yok', geride: false, mesaj: '' };
  if (g.tamamlandi || ilerleme >= 100) { r.seviye = 'tamam'; return r; }
  if (!g.teslim) return r;
  const gunKalan = gunFarki(bugun, g.teslim);
  r.gunKalan = gunKalan;
  const kalan = 100 - ilerleme;
  // Geçen zamanın toplam süreye oranı (ilerleme çubuğunun yanındaki zaman çubuğu)
  const bas = g.olusturma ? yerelGun(g.olusturma) : bugun;
  const toplam = Math.max(1, gunFarki(bas, g.teslim));
  const gecen = Math.max(0, gunFarki(bas, bugun));
  r.zamanOrani = Math.max(0, Math.min(100, Math.round((gecen / toplam) * 100)));
  r.beklenen = r.zamanOrani;
  if (gunKalan < 0) {
    r.seviye = 'gecikti';
    r.geride = true;
    r.mesaj = `${g.baslik}: teslim ${-gunKalan} gün önceydi, ilerleme %${ilerleme}.`;
    return r;
  }
  r.gerekliGunluk = Math.ceil(kalan / Math.max(1, gunKalan));
  if (r.gerekliGunluk >= RISK.YUKSEK) r.seviye = 'yuksek';
  else if (r.gerekliGunluk >= RISK.ORTA) r.seviye = 'orta';
  else r.seviye = 'dusuk';
  r.geride = r.seviye === 'yuksek' || ilerleme + 10 < r.zamanOrani;
  const ne = gunKalan === 0 ? 'teslimi bugün' : `teslimine ${gunKalan} gün kaldı`;
  r.mesaj = `${g.baslik}: ${ne}, ilerleme %${ilerleme}. Yetiştirmek için günde %${Math.min(100, r.gerekliGunluk)} ilerlemen gerekiyor.`;
  return r;
}

// ---------------- Aciliyet sıralaması ----------------
// Teslimi yakın ve ilerlemesi düşük olanlar üstte. Gecikmişler en üstte,
// tarihsiz görevler en altta.
export function aciliyetPuani(g, bugun) {
  if (g.tamamlandi || (g.ilerleme || 0) >= 100) return -1;
  const kalan = 100 - (g.ilerleme || 0);
  if (!g.teslim) return kalan / 1000;
  const gun = gunFarki(bugun, g.teslim);
  if (gun < 0) return 10000 + kalan - gun;
  return kalan / Math.max(0.5, gun);
}

export function aciliyetSirala(gorevler, bugun) {
  return [...gorevler].sort((a, b) => aciliyetPuani(b, bugun) - aciliyetPuani(a, bugun));
}

// ---------------- Takvim olayları ----------------
// Bir gündeki bütün zamanlı olaylar: haftalık programlar + planlar + saatli teslimler
export function gunOlaylari(gun, d) {
  const w = haftaGunu(gun);
  const liste = [];
  for (const p of d.programlar) {
    if (!p.gunler || !p.gunler.includes(w)) continue;
    liste.push({ tip: 'program', id: p.id, baslik: p.baslik, kategori: p.tur, baslangic: p.baslangic, bitis: p.bitis, yer: p.yer, dersId: p.dersId, kaynak: p });
  }
  for (const e of d.etkinlikler) {
    if (e.tarih !== gun) continue;
    liste.push({ tip: 'etkinlik', id: e.id, baslik: e.baslik, kategori: e.kategori, baslangic: e.baslangic, bitis: e.bitis, dersId: e.dersId, kaynak: e });
  }
  liste.sort((a, b) => (dakika(a.baslangic) ?? -1) - (dakika(b.baslangic) ?? -1));
  return liste;
}

export function gunTeslimleri(gun, d) {
  return d.gorevler.filter((g) => g.teslim === gun && !g.tamamlandi);
}

function aralik(o) {
  if (!o.baslangic) return null; // tüm gün olaylar çakışma sayılmaz
  const b = dakika(o.baslangic);
  let s = o.bitis ? dakika(o.bitis) : b + VARSAYILAN_SURE_DK;
  if (s <= b) s = b + VARSAYILAN_SURE_DK;
  return [b, s];
}

export function cakisiyorMu(a, b) {
  const x = aralik(a), y = aralik(b);
  if (!x || !y) return false;
  return x[0] < y[1] && y[0] < x[1];
}

// Bir günde çakışan olayların id kümesi
export function cakisanlar(olaylar) {
  const ids = new Set();
  for (let i = 0; i < olaylar.length; i++) {
    for (let j = i + 1; j < olaylar.length; j++) {
      if (cakisiyorMu(olaylar[i], olaylar[j])) { ids.add(olaylar[i].id); ids.add(olaylar[j].id); }
    }
  }
  return ids;
}

// Yeni eklenecek plan için çakışan olaylar
export function yeniPlanCakismalari(plan, d) {
  if (!plan.tarih || !plan.baslangic) return [];
  return gunOlaylari(plan.tarih, d).filter((o) => o.id !== plan.id && cakisiyorMu(o, plan));
}

// Yeni plan riskli bir görevin son günlerine denk geliyor mu?
export function riskliGorevGunUyarilari(tarih, d, bugun, sonGun = 2) {
  const uyarilar = [];
  for (const g of d.gorevler) {
    if (g.tamamlandi || !g.teslim) continue;
    const r = gorevRisk(g, bugun);
    if (!['orta', 'yuksek'].includes(r.seviye)) continue;
    const fark = gunFarki(tarih, g.teslim);
    if (fark >= 0 && fark <= sonGun) {
      const ne = fark === 0 ? 'teslim gününe' : `teslimine ${fark} gün kala`;
      uyarilar.push({ gorevId: g.id, mesaj: `Bu plan, riskli "${g.baslik}" görevinin ${ne} denk geliyor (ilerleme %${r.ilerleme}).` });
    }
  }
  return uyarilar;
}

// ---------------- İhmal edilen alanlar ----------------
export function bayatGorevler(d, simdi, gunSiniri = BAYAT_GOREV_GUN) {
  const bugun = isoGun(simdi);
  return d.gorevler.filter((g) => !g.tamamlandi && (g.ilerleme || 0) < 100 &&
    gunFarki(yerelGun(g.guncelleme || g.olusturma || bugun), bugun) >= gunSiniri);
}

export function bayatKategoriler(d, simdi, gunSiniri = BAYAT_KATEGORI_GUN) {
  const bugun = isoGun(simdi);
  const sonuc = [];
  for (const k of GOREV_KATEGORILERI) {
    const acik = d.gorevler.filter((g) => g.kategori === k && !g.tamamlandi);
    if (!acik.length) continue;
    const son = acik.map((g) => yerelGun(g.guncelleme || g.olusturma) || '').sort().pop();
    const fark = son ? gunFarki(son, bugun) : 0;
    if (fark >= gunSiniri) sonuc.push({ kategori: k, gun: fark, adet: acik.length });
  }
  return sonuc;
}

export function yedekGerekli(d, simdi, gunSiniri = YEDEK_HATIRLATMA_GUN) {
  const veriVar = d.gorevler.length + d.notlar.length + d.etkinlikler.length + d.programlar.length > 0;
  if (!veriVar) return null;
  const referans = d.ayarlar.sonYedek || d.ayarlar.ilkKullanim;
  if (!referans) return null;
  const gun = gunFarki(yerelGun(referans), isoGun(simdi));
  if (gun < gunSiniri) return null;
  return d.ayarlar.sonYedek ? `${gun} gündür yedek almadın.` : 'Henüz hiç yedek almadın.';
}

// ---------------- Yoğunluk ----------------
// Bir günün iş yükü (saat cinsinden yaklaşık):
//  + o günkü programlar ve planların süresi
//  + açık görevlerin "günde gereken ilerleme"sinin teslime kadar her güne
//    yayılmış payı (her %100 iş = yaklaşık 4 saat kabul edilir)
//  + o gün teslimi olan her görev için 1 saat
export const GOREV_SAAT_KARSILIGI = 4;

export function gunYogunlugu(gun, d, bugun) {
  let saat = 0;
  for (const o of gunOlaylari(gun, d)) {
    const a = aralik(o);
    saat += a ? (a[1] - a[0]) / 60 : 1;
  }
  for (const g of d.gorevler) {
    if (g.tamamlandi || !g.teslim) continue;
    if (g.teslim === gun) saat += 1;
    const ileri = gunFarki(bugun, gun);
    const kalanGun = gunFarki(bugun, g.teslim);
    if (ileri >= 0 && ileri <= kalanGun) {
      const kalanIs = (100 - (g.ilerleme || 0)) / 100;
      saat += (kalanIs * GOREV_SAAT_KARSILIGI) / Math.max(1, kalanGun + 1);
    }
  }
  return Math.round(saat * 10) / 10;
}

// 0-4 arası yoğunluk seviyesi (ısı haritası rengi)
export function yogunlukSeviyesi(saat) {
  if (saat <= 0) return 0;
  if (saat < 3) return 1;
  if (saat < 6) return 2;
  if (saat < 9) return 3;
  return 4;
}

// ---------------- Bugün ekranı uyarıları ----------------
export function uyarilar(d, simdi) {
  const bugun = isoGun(simdi);
  const liste = [];
  for (const g of d.gorevler) {
    if (g.tamamlandi) continue;
    const r = gorevRisk(g, bugun);
    if (r.seviye === 'gecikti') liste.push({ tur: 'gecikti', onem: 3, mesaj: r.mesaj, gorevId: g.id });
    else if (r.seviye === 'yuksek') liste.push({ tur: 'risk', onem: 2, mesaj: r.mesaj, gorevId: g.id });
    else if (r.seviye === 'orta' && r.gunKalan <= 7) liste.push({ tur: 'risk', onem: 1, mesaj: r.mesaj, gorevId: g.id });
  }
  // Önümüzdeki 7 gündeki çakışmalar
  for (let i = 0; i < 7; i++) {
    const gun = gunEkle(bugun, i);
    const ol = gunOlaylari(gun, d);
    const c = cakisanlar(ol);
    if (c.size) {
      const adlar = ol.filter((o) => c.has(o.id)).map((o) => o.baslik);
      liste.push({ tur: 'cakisma', onem: 2, mesaj: `${i === 0 ? 'Bugün' : tarihMetni(gun)}: çakışan planlar (${adlar.join(', ')}).`, gun });
    }
  }
  for (const g of bayatGorevler(d, simdi)) {
    const gun = gunFarki(yerelGun(g.guncelleme || g.olusturma), bugun);
    liste.push({ tur: 'ihmal', onem: 1, mesaj: `"${g.baslik}" ${gun} gündür güncellenmedi.`, gorevId: g.id });
  }
  for (const k of bayatKategoriler(d, simdi)) {
    liste.push({ tur: 'ihmal', onem: 1, mesaj: `${katAd(k.kategori)} alanında ${k.gun} gündür hareket yok (${k.adet} açık görev).`, kategori: k.kategori });
  }
  const y = yedekGerekli(d, simdi);
  if (y) liste.push({ tur: 'yedek', onem: 1, mesaj: `${y} Ayarlar'dan tek dokunuşla yedek alabilirsin.` });
  liste.sort((a, b) => b.onem - a.onem);
  return liste;
}

export function yaklasanTeslimler(d, bugun, gun = 7) {
  return d.gorevler
    .filter((g) => !g.tamamlandi && g.teslim && gunFarki(bugun, g.teslim) >= 0 && gunFarki(bugun, g.teslim) <= gun)
    .sort((a, b) => a.teslim.localeCompare(b.teslim));
}

export { kalanMetni };

// ---------------- Şu anki ders ----------------
// Ders programına göre şu an (±10 dk) hangi derste olunduğunu bulur.
// Notlar ve fotoğraflar bu derse otomatik bağlanmak üzere önerilir.
export function suankiDers(d, simdi, tolerans = 10) {
  const w = haftaGunu(simdi);
  const dk = simdi.getHours() * 60 + simdi.getMinutes();
  for (const p of d.programlar) {
    if (p.tur !== 'ders' || !p.gunler || !p.gunler.includes(w) || !p.baslangic) continue;
    const b = dakika(p.baslangic) - tolerans;
    const s = (p.bitis ? dakika(p.bitis) : dakika(p.baslangic) + VARSAYILAN_SURE_DK) + tolerans;
    if (dk >= b && dk <= s) {
      return d.dersler.find((x) => x.id === p.dersId) ||
        d.dersler.find((x) => x.ad.toLocaleLowerCase('tr-TR') === p.baslik.toLocaleLowerCase('tr-TR')) || null;
    }
  }
  return null;
}
