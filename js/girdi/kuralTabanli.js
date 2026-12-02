// KURAL TABANLI GİRDİ ÇÖZÜMLEYİCİ
// ---------------------------------------------------------------
// Kısa Türkçe cümleleri yapay zekâ kullanmadan, kurallarla çözümler.
// Bu dosya yalnızca girdi.js üzerinden kullanılır; ileride bir yapay
// zekâ servisiyle değiştirilmek istenirse aynı çıktı biçimini üreten yeni
// bir modül yazmak yeterlidir (bkz. girdi.js).
//
// Çıktı biçimi:
// {
//   ham, tur: 'gorev'|'etkinlik'|'ilerleme'|'not'|null,
//   baslik, metin, kategori, tarih ('YYYY-AA-GG'), saat ('SS:DD'), bitis,
//   ilerleme (0-100), toplamBirim, yapilanBirim, birim,
//   dersId, projeId, hedefGorevId, adayGorevIdleri: [],
//   eksikler: ['tur'|'kategori'|'tarih'|'saat'|'gorevSecimi'],
//   duzeltmeler: [{ yazilan, dogru }], ayniGunBelirsiz
// }

import {
  katla, kucult, sozlukteBul, kokEslesir, ekiUyumla, asciiMi, buyukBaslat, mesafe, izinliHata,
} from './metin.js';
import { isoGun, gunEkle, haftaGunu, haftaBasi, ayinGunSayisi, gunFarki, iki } from '../tarih.js';

// ---------- Sözlükler ----------
const GUNLER = ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi', 'pazar']
  .map((anahtar, i) => ({ anahtar, deger: i }));
// Gün kısaltmaları yalnızca tam yazıldığında kabul edilir
const GUN_KISALTMA = [['pzt', 0], ['sal', 1], ['car', 2], ['crs', 2], ['per', 3], ['prs', 3], ['cum', 4], ['cmt', 5], ['paz', 6]]
  .map(([anahtar, deger]) => ({ anahtar, deger }));

const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik']
  .map((anahtar, i) => ({ anahtar, deger: i }));
const AY_KISALTMA = ['oca', 'sub', 'mar', 'nis', 'may', 'haz', 'tem', 'agu', 'eyl', 'eki', 'kas', 'ara']
  .map((anahtar, i) => ({ anahtar, deger: i }));

const GORELI = [
  { anahtar: 'bugun', deger: 0 }, { anahtar: 'yarin', deger: 1 },
  { anahtar: 'oburgun', deger: 2 }, { anahtar: 'obursugun', deger: 2 },
];

const GUN_DILIMLERI = [
  { kok: 'sabah', tur: 'sabah' }, { kok: 'ogleden', tur: 'ogleden' }, { kok: 'oglen', tur: 'ogle' },
  { kok: 'ogle', tur: 'ogle' }, { kok: 'ikindi', tur: 'ogleden' }, { kok: 'aksam', tur: 'aksam' },
  { kok: 'gece', tur: 'gece' },
];
const DILIM_VARSAYILAN = { sabah: 9, ogle: 12, ogleden: 15, aksam: 19, gece: 22 };

// Yalnızca geçmiş zaman: "bitir" (görev) ile "bitirdim" (ilerleme) ayrılır
const ILERLEME_FIILLERI = ['yapt', 'bitird', 'bitt', 'tamamlad', 'tamamland', 'cozd', 'okud', 'yazd', 'hallett',
  'ettim', 'cikard', 'ilerled', 'hazirlad', 'cizd', 'bitmis', 'yapmis'];
const KALDI_FIILI = ['kald'];
const TAM_BITTI = ['bitird', 'bitt', 'tamamlad', 'tamamland', 'hallett', 'bitmis'];

const BIRIMLER = ['sayfa', 'soru', 'bolum', 'unite', 'konu', 'problem', 'madde', 'slayt', 'slide', 'adim',
  'kisim', 'tane', 'egzersiz', 'alistirma', 'sekil', 'cizim', 'paragraf', 'video', 'test', 'parca', 'hafta'];
const BIRIM_DUZ = { bolum: 'bölüm', unite: 'ünite', adim: 'adım', kisim: 'kısım', alistirma: 'alıştırma', sekil: 'şekil', cizim: 'çizim', parca: 'parça' };

// Anahtar kelimeler: kok (katlanmış), duz (doğru yazım), özellikler
const ANAHTARLAR = [
  { kok: 'odev', duz: 'ödev', kat: 'odev' },
  { kok: 'homework', kat: 'odev' },
  { kok: 'proje', duz: 'proje', proje: true },
  { kok: 'teslim', duz: 'teslim', teslim: true, dolgu: true },
  { kok: 'deadline', teslim: true, dolgu: true },
  { kok: 'topluluk', duz: 'topluluk', kat: 'topluluk' },
  { kok: 'toplulug', duz: 'topluluğ', kat: 'topluluk' },
  { kok: 'kulup', duz: 'kulüp', kat: 'topluluk' },
  { kok: 'kulub', duz: 'kulüb', kat: 'topluluk' },
  { kok: 'toplanti', duz: 'toplantı', etkinlik: true },
  { kok: 'etkinlik', duz: 'etkinlik', etkinlik: true },
  { kok: 'arkadas', duz: 'arkadaş', kat: 'sosyal' },
  { kok: 'disari', duz: 'dışarı', kat: 'sosyal' },
  { kok: 'kahve', kat: 'sosyal' }, { kok: 'yemek', kat: 'sosyal' }, { kok: 'sinema', kat: 'sosyal' },
  { kok: 'film', kat: 'sosyal' }, { kok: 'parti', kat: 'sosyal' }, { kok: 'bulus', duz: 'buluş', kat: 'sosyal' },
  { kok: 'dogum', duz: 'doğum', kat: 'sosyal' }, { kok: 'konser', kat: 'sosyal' }, { kok: 'gezi', kat: 'sosyal' },
  { kok: 'aile', kat: 'sosyal' }, { kok: 'sosyal', kat: 'sosyal' }, { kok: 'tiyatro', kat: 'sosyal' },
  { kok: 'spor', kat: 'spor' }, { kok: 'antrenman', kat: 'spor' }, { kok: 'idman', kat: 'spor' },
  { kok: 'salon', kat: 'spor' }, { kok: 'gym', kat: 'spor' }, { kok: 'fitness', kat: 'spor' },
  { kok: 'kosu', duz: 'koşu', kat: 'spor' }, { kok: 'kosmak', duz: 'koşmak', kat: 'spor' },
  { kok: 'yuzme', duz: 'yüzme', kat: 'spor' }, { kok: 'futbol', kat: 'spor' }, { kok: 'basketbol', kat: 'spor' },
  { kok: 'voleybol', kat: 'spor' }, { kok: 'tenis', kat: 'spor' }, { kok: 'pilates', kat: 'spor' },
  { kok: 'yoga', kat: 'spor' }, { kok: 'mac', duz: 'maç', kat: 'spor' }, { kok: 'maci', duz: 'maçı', kat: 'spor' },
  { kok: 'yuruyus', duz: 'yürüyüş', kat: 'spor' },
  { kok: 'calis', duz: 'çalış', kat: 'calisma', calis: true },
  { kok: 'tekrar', kat: 'calisma', calis: true },
  { kok: 'sinav', duz: 'sınav', kat: 'ders', sinav: true },
  { kok: 'vize', kat: 'ders', sinav: true }, { kok: 'final', kat: 'ders', sinav: true },
  { kok: 'quiz', kat: 'ders', sinav: true }, { kok: 'butunleme', duz: 'bütünleme', kat: 'ders', sinav: true },
  { kok: 'lab', kat: 'ders', dersKelimesi: true }, { kok: 'laboratuvar', kat: 'ders', dersKelimesi: true },
  { kok: 'ders', kat: 'ders', dersKelimesi: true },
  { kok: 'kisisel', duz: 'kişisel', kisisel: true },
  { kok: 'donem', duz: 'dönem', donem: true },
  { kok: 'rapor', gorevFiil: true }, { kok: 'sunum', gorevFiil: true },
  { kok: 'hazirla', duz: 'hazırla', gorevFiil: true }, { kok: 'bitir', gorevFiil: true },
  { kok: 'gonder', duz: 'gönder', gorevFiil: true }, { kok: 'yap', gorevFiil: true },
  { kok: 'yapilacak', duz: 'yapılacak', gorevFiil: true }, { kok: 'oku', gorevFiil: true },
  { kok: 'ode', duz: 'öde', gorevFiil: true }, { kok: 'basvur', duz: 'başvur', gorevFiil: true },
  { kok: 'kayit', duz: 'kayıt', gorevFiil: true }, { kok: 'al', gorevFiil: true },
  { kok: 'kadar', dolgu: true, teslim: true }, { kok: 'icin', duz: 'için', dolgu: true },
  { kok: 'saat', dolgu: true },
];

// Not olarak işaretleme / tür belirtme önekleri
const ONEKLER = [
  { re: /^(not|nt)\s*[:\-.]?\s+/i, tur: 'not' },
  { re: /^(not)\s*:\s*/i, tur: 'not' },
  { re: /^(görev|gorev)\s*[:\-]\s*/i, tur: 'gorev' },
  { re: /^(plan|etkinlik)\s*[:\-]\s*/i, tur: 'etkinlik' },
];

const ZAMAN_EKLERI = ['de', 'da', 'te', 'ta', 'ye', 'ya', 'e', 'a', 'den', 'dan', 'ten', 'tan', 'gibi'];
const SAYI_EKLERI_TAMAM = ['', 'unu', 'ini', 'u', 'i', 'nu', 'ni', 'sini', 'sunu', 'ini', 'tane', 'tanesini'];

// ---------- Belirteçlere ayırma ----------
function belirtecle(metin) {
  const temiz = metin
    .replace(/[’'`´]/g, '')
    .replace(/[,;!?()"“”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!temiz) return [];
  return temiz.split(' ').map((ham) => {
    let h = ham;
    // Sondaki nokta (cümle sonu) sayısal kalıplarda da atılır: "12.12." -> "12.12"
    if (h.length > 1 && /[.:]$/.test(h)) h = h.slice(0, -1);
    return { ham: h, k: katla(h), kul: false, duz: null };
  }).filter((t) => t.ham.length);
}

function sayiCoz(t) {
  const m = t.k.match(/^(\d{1,4})([a-z]*)$/);
  if (!m) return null;
  return { n: Number(m[1]), ek: m[2] };
}

function kelimeVar(tokens, kokler, { kullanilmamis = true } = {}) {
  return tokens.findIndex((t) => (!kullanilmamis || !t.kul) && kokler.some((k) => t.k.startsWith(k)));
}

// ---------- 1. İlerleme ----------
function ilerlemeBul(tokens, sonuc) {
  const fiilIdx = kelimeVar(tokens, ILERLEME_FIILLERI);
  const kaldiIdx = kelimeVar(tokens, KALDI_FIILI);
  const fiilVar = fiilIdx >= 0 || kaldiIdx >= 0;
  const isaretle = () => {
    if (fiilIdx >= 0) tokens[fiilIdx].kul = true;
    if (kaldiIdx >= 0) tokens[kaldiIdx].kul = true;
  };

  // Yüzde: "%40", "40%", "yüzde 40", "%40a"
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    let m = t.k.match(/^%(\d{1,3})[a-z]*$/) || t.k.match(/^(\d{1,3})%[a-z]*$/);
    if (m) { t.kul = true; return yuzdeAta(Number(m[1])); }
    if ((t.k === '%' || kokEslesir(t.k, 'yuzde') !== null) && tokens[i + 1]) {
      const s = sayiCoz(tokens[i + 1]);
      if (s && s.n <= 100) { t.kul = true; tokens[i + 1].kul = true; return yuzdeAta(s.n); }
    }
  }
  function yuzdeAta(n) {
    isaretle();
    sonuc.ilerleme = Math.max(0, Math.min(100, kaldiIdx >= 0 && fiilIdx < 0 ? 100 - n : n));
    return true;
  }

  // Kesirler: "yarısını bitirdim", "çeyreği", "üçte biri"
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (/^yari(s|y|d)/.test(t.k) && t.k !== 'yarin') { t.kul = true; isaretle(); sonuc.ilerleme = 50; return true; }
    if (t.k.startsWith('ceyreg') || t.k === 'ceyrek') {
      t.kul = true; isaretle();
      // "dörtte üç" ile birlikte kullanılmadıysa çeyrek = %25
      sonuc.ilerleme = kaldiIdx >= 0 && fiilIdx < 0 ? 75 : 25; return true;
    }
    const kesirler = { ucte: { bir: 33, iki: 67 }, dortte: { bir: 25, uc: 75, iki: 50 } };
    if (kesirler[t.k] && tokens[i + 1]) {
      const pay = Object.keys(kesirler[t.k]).find((p) => tokens[i + 1].k.startsWith(p));
      if (pay) { t.kul = true; tokens[i + 1].kul = true; isaretle(); sonuc.ilerleme = kesirler[t.k][pay]; return true; }
    }
  }

  // "3/10 yaptım"
  if (fiilVar) {
    for (const t of tokens) {
      const m = t.k.match(/^(\d{1,4})\/(\d{1,4})[a-z]*$/);
      if (m && Number(m[2]) > 0) {
        const a = Number(m[1]), b = Number(m[2]);
        t.kul = true; isaretle();
        const yapilan = kaldiIdx >= 0 && fiilIdx < 0 ? b - a : a;
        sonuc.ilerleme = Math.round(Math.min(1, yapilan / b) * 100);
        sonuc.toplamBirim = b; sonuc.yapilanBirim = yapilan;
        return true;
      }
    }
  }

  // Birimli sayılar: "10 sayfa 3 yaptım", "10 sorudan 4ünü çözdüm"
  if (fiilVar) {
    const sayilar = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.kul) continue;
      const s = sayiCoz(t);
      if (!s) continue;
      const sonraki = tokens[i + 1];
      let birim = null, birimDan = false, birimSonrakide = false;
      if (sonraki && !sonraki.kul) {
        const b = BIRIMLER.find((b) => sonraki.k.startsWith(b) || kokEslesir(sonraki.k, b) !== null);
        if (b) { birim = b; birimDan = /(dan|den)$/.test(sonraki.k); birimSonrakide = true; }
      }
      // Birim sayının ekinde olabilir: "10sayfa"
      if (!birim && s.ek) {
        const b = BIRIMLER.find((b) => s.ek.startsWith(b));
        if (b) { birim = b; birimDan = /(dan|den)$/.test(s.ek); }
      }
      if (!birim && !SAYI_EKLERI_TAMAM.includes(s.ek)) continue;
      sayilar.push({ i, n: s.n, birim, birimDan, birimSonrakide });
    }
    const birimli = sayilar.filter((s) => s.birim);
    if (sayilar.length >= 2 && birimli.length >= 1) {
      let toplam = sayilar.find((s) => s.birimDan) || birimli[0];
      let yapilan = sayilar.find((s) => s !== toplam);
      let T = toplam.n, Y = yapilan.n;
      if (Y > T) [T, Y] = [Y, T];
      if (kaldiIdx >= 0 && fiilIdx < 0) Y = T - Y;
      for (const s of [toplam, yapilan]) {
        tokens[s.i].kul = true;
        if (s.birimSonrakide) tokens[s.i + 1].kul = true;
      }
      isaretle();
      if (T > 0) {
        sonuc.ilerleme = Math.round(Math.min(1, Y / T) * 100);
        sonuc.toplamBirim = T; sonuc.yapilanBirim = Y;
        sonuc.birim = BIRIM_DUZ[toplam.birim] || toplam.birim;
        return true;
      }
    }
    if (birimli.length === 1 && sayilar.length === 1) {
      const s = birimli[0];
      tokens[s.i].kul = true;
      if (s.birimSonrakide) tokens[s.i + 1].kul = true;
      isaretle();
      sonuc.yapilanBirim = s.n;
      sonuc.birim = BIRIM_DUZ[s.birim] || s.birim;
      if (kaldiIdx >= 0 && fiilIdx < 0) { sonuc.kalanBirim = s.n; sonuc.yapilanBirim = null; }
      return true;
    }
  }

  // Yalnızca "bitirdim", "bitti", "tamamladım"
  const bittiIdx = kelimeVar(tokens, TAM_BITTI);
  if (bittiIdx >= 0) {
    tokens[bittiIdx].kul = true;
    sonuc.ilerleme = 100;
    return true;
  }
  return false;
}

// ---------- 2. Tarih ----------
function tarihGecerli(yil, ay0, gun) {
  return ay0 >= 0 && ay0 < 12 && gun >= 1 && gun <= ayinGunSayisi(yil, ay0);
}

function yilTahmin(bugun, ay0, gun) {
  // Belirtilen tarih bir haftadan daha eskiyse gelecek yıl kastedilmiştir
  let yil = bugun.getFullYear();
  const aday = new Date(yil, ay0, gun);
  if (gunFarki(bugun, aday) < -7) yil += 1;
  return yil;
}

function tarihBul(tokens, sonuc, simdi, bag) {
  const bugun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  let sonrakiHafta = false, buHafta = false;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    const s = sayiCoz(t);

    // "haftaya", "gelecek hafta", "önümüzdeki hafta"
    if (t.k === 'haftaya' || kokEslesir(t.k, 'haftaya') !== null && t.k.length <= 8) {
      t.kul = true; sonrakiHafta = true; continue;
    }
    if ((t.k === 'gelecek' || t.k.startsWith('onumuzdeki')) && tokens[i + 1] && tokens[i + 1].k.startsWith('hafta')) {
      t.kul = true; tokens[i + 1].kul = true;
      sonrakiHafta = true; i++; continue;
    }
    if (t.k === 'bu' && tokens[i + 1] && sozlukteBul(tokens[i + 1].k, GUNLER)) { buHafta = true; t.kul = true; continue; }
    // "hafta sonu" / "haftasonu"
    if ((t.k === 'hafta' && tokens[i + 1] && tokens[i + 1].k.startsWith('sonu')) || t.k.startsWith('haftasonu')) {
      t.kul = true; if (t.k === 'hafta') tokens[i + 1].kul = true;
      sonuc._gun = { gun: 5 }; continue;
    }
    // "öbür gün", "ertesi gün"
    if ((t.k === 'obur' || t.k === 'ertesi') && tokens[i + 1] && tokens[i + 1].k.startsWith('gun')) {
      t.kul = true; tokens[i + 1].kul = true;
      sonuc.tarih = isoGun(gunEkle(bugun, 2)); continue;
    }
    // "ay sonu"
    if (t.k === 'ay' && tokens[i + 1] && tokens[i + 1].k.startsWith('sonu')) {
      t.kul = true; tokens[i + 1].kul = true;
      sonuc.tarih = isoGun(new Date(bugun.getFullYear(), bugun.getMonth() + 1, 0)); continue;
    }
    // "3 gün sonra", "2 hafta sonra"
    if (s && !s.ek && tokens[i + 1] && tokens[i + 2] && tokens[i + 2].k.startsWith('sonra')) {
      const b = tokens[i + 1].k;
      if (b.startsWith('gun') || b.startsWith('hafta')) {
        const n = b.startsWith('gun') ? s.n : s.n * 7;
        t.kul = tokens[i + 1].kul = tokens[i + 2].kul = true;
        sonuc.tarih = isoGun(gunEkle(bugun, n)); i += 2; continue;
      }
    }
    // "bugün", "yarın"
    const g = sozlukteBul(t.k, GORELI, { bulanik: false });
    if (g) { t.kul = true; sonuc.tarih = isoGun(gunEkle(bugun, g.deger)); continue; }

    // Haftanın günleri
    const hg = sozlukteBul(t.k, GUNLER) || sozlukteBul(t.k, GUN_KISALTMA, { bulanik: false });
    if (hg) {
      t.kul = true;
      if (hg.mesafe > 0) sonuc.duzeltmeler.push({ yazilan: t.ham, dogru: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'][hg.deger] });
      sonuc._gun = { gun: hg.deger };
      if (tokens[i + 1] && /^gun(u|leri)?$/.test(tokens[i + 1].k)) tokens[i + 1].kul = true;
      continue;
    }

    // Gün + ay: "12 aralık", "12 aralıkta", "12 ara 2026"
    if (s && s.n >= 1 && s.n <= 31 && tokens[i + 1]) {
      const ay = sozlukteBul(tokens[i + 1].k, AYLAR) || sozlukteBul(tokens[i + 1].k, AY_KISALTMA, { bulanik: false });
      if (ay) {
        let yil = null;
        const y = tokens[i + 2] && sayiCoz(tokens[i + 2]);
        if (y && y.n >= 2000 && y.n <= 2100) { yil = y.n; tokens[i + 2].kul = true; }
        if (yil === null) yil = yilTahmin(bugun, ay.deger, s.n);
        if (tarihGecerli(yil, ay.deger, s.n)) {
          t.kul = tokens[i + 1].kul = true;
          sonuc.tarih = `${yil}-${iki(ay.deger + 1)}-${iki(s.n)}`;
          if (ay.mesafe > 0) sonuc.duzeltmeler.push({ yazilan: tokens[i + 1].ham, dogru: AY_ADLARI_DUZ[ay.deger] });
          i += 1; continue;
        }
      }
    }
    // Ay + gün: "aralık 12"
    const ay2 = sozlukteBul(t.k, AYLAR);
    if (ay2 && tokens[i + 1]) {
      const s2 = sayiCoz(tokens[i + 1]);
      if (s2 && s2.n >= 1 && s2.n <= 31) {
        const yil = yilTahmin(bugun, ay2.deger, s2.n);
        if (tarihGecerli(yil, ay2.deger, s2.n)) {
          t.kul = tokens[i + 1].kul = true;
          sonuc.tarih = `${yil}-${iki(ay2.deger + 1)}-${iki(s2.n)}`;
          i += 1; continue;
        }
      }
    }
  }

  // Sayısal tarihler: "12.12", "12/12", "12.12.2026", "5-1"
  const tarihVarMi = () => sonuc.tarih || sonuc._gun;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    const m = t.k.match(/^(\d{1,2})([./-])(\d{1,2})(?:[./-](\d{2,4}))?([a-z]*)$/);
    if (!m) continue;
    const a = Number(m[1]), b = Number(m[3]), ayrac = m[2];
    const ucParca = m[4] !== undefined;
    const oncekiSaat = tokens[i - 1] && tokens[i - 1].k === 'saat';
    const saatOlabilir = ayrac !== '/' && !ucParca && m[3].length === 2 && a <= 23 && b <= 59;
    const tarihOlabilir = b >= 1 && b <= 12 && a >= 1 && a <= 31;
    if (saatOlabilir && (oncekiSaat || tarihVarMi() || !tarihOlabilir)) continue; // saat adımına bırak
    if (!tarihOlabilir) continue;
    let yil = ucParca ? Number(m[4]) : null;
    if (yil !== null && yil < 100) yil += 2000;
    if (yil === null) yil = yilTahmin(bugun, b - 1, a);
    if (!tarihGecerli(yil, b - 1, a)) continue;
    t.kul = true;
    sonuc.tarih = `${yil}-${iki(b)}-${iki(a)}`;
  }

  // Haftanın gününden tarih hesaplama
  if (sonuc._gun && !sonuc.tarih) {
    const w = sonuc._gun.gun;
    if (sonrakiHafta) {
      sonuc.tarih = isoGun(gunEkle(haftaBasi(bugun), 7 + w));
    } else {
      const fark = (w - haftaGunu(bugun) + 7) % 7;
      if (fark === 0 && !buHafta) {
        // Bugünün adı söylendi: saate göre karar verilecek (bkz. sonlandır)
        sonuc.ayniGunBelirsiz = true;
        sonuc.tarih = isoGun(bugun);
      } else {
        sonuc.tarih = isoGun(gunEkle(bugun, fark));
      }
    }
  } else if (sonrakiHafta && !sonuc.tarih) {
    sonuc.tarih = isoGun(gunEkle(bugun, 7));
  }
  delete sonuc._gun;
  // Kullanılmamış "bu" kelimesini geri bırak
  if (buHafta && !sonuc.tarih) {
    const bu = tokens.find((t) => t.k === 'bu');
    if (bu) bu.kul = false;
  }
}

const AY_ADLARI_DUZ = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// ---------- 3. Saat ----------
function saatAyarla(h, dilim) {
  if (dilim === 'aksam' || dilim === 'ogleden') { if (h < 12) h += 12; }
  else if (dilim === 'ogle') { if (h <= 6) h += 12; }
  else if (dilim === 'gece') { if (h >= 7 && h < 12) h += 12; else if (h === 12) h = 0; }
  else if (!dilim) { if (h >= 1 && h <= 7) h += 12; } // "cuma 5" -> 17:00 varsayımı
  return h;
}

function saatBul(tokens, sonuc, tarihVar) {
  let dilim = null, dilimIdx = -1;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    const d = GUN_DILIMLERI.find((g) => t.k === g.kok || (t.k.startsWith(g.kok) && t.k.length - g.kok.length <= 6));
    if (d) {
      dilim = d.tur; dilimIdx = i; t.kul = true;
      if (d.tur === 'ogleden' && tokens[i + 1] && tokens[i + 1].k.startsWith('sonra')) tokens[i + 1].kul = true;
      break;
    }
  }

  const saatYaz = (h, m, bitis) => {
    sonuc.saat = `${iki(h)}:${iki(m)}`;
    if (bitis) sonuc.bitis = bitis;
  };

  // Aralıklar: "18:00-20:00", "18-20" (saat/gün bağlamında)
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    const m = t.k.match(/^(\d{1,2})(?:[:.](\d{2}))?-(\d{1,2})(?:[:.](\d{2}))?([a-z]*)$/);
    if (!m) continue;
    const dakikali = m[2] !== undefined || m[4] !== undefined;
    const onceki = tokens[i - 1] && tokens[i - 1].k === 'saat';
    const sonraki = tokens[i + 1];
    if (sonraki && BIRIMLER.some((b) => sonraki.k.startsWith(b))) continue;
    let h1 = Number(m[1]), m1 = Number(m[2] || 0), h2 = Number(m[3]), m2 = Number(m[4] || 0);
    if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59) continue;
    if (!dakikali) { h1 = saatAyarla(h1, dilim); h2 = saatAyarla(h2, dilim); if (h2 < h1) h2 += 12; }
    if (h2 * 60 + m2 <= h1 * 60 + m1) continue;
    t.kul = true; if (onceki) tokens[i - 1].kul = true;
    saatYaz(h1 % 24, m1, `${iki(h2 % 24)}:${iki(m2)}`);
    return;
  }

  // "SS:DD" ya da "SS.DD" (tarih adımında tarih sayılmayanlar)
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    const m = t.k.match(/^(\d{1,2})[:.](\d{2})([a-z]*)$/);
    if (!m) continue;
    let h = Number(m[1]); const dk = Number(m[2]);
    if (h > 24 || dk > 59) continue;
    t.kul = true;
    if (tokens[i - 1] && tokens[i - 1].k === 'saat') tokens[i - 1].kul = true;
    if (dilim) h = saatAyarla(h, dilim);
    saatYaz(h % 24, dk);
    return;
  }

  // "saat 6", "akşam 6", "sabah 9", "17de", sondaki "17"
  const adaylar = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    const s = sayiCoz(t);
    if (!s || s.n > 24) continue;
    const onceki = tokens[i - 1];
    const sonraki = tokens[i + 1];
    // Ardından birim ya da ay geliyorsa saat değildir
    if (sonraki && (BIRIMLER.some((b) => sonraki.k.startsWith(b)) || sozlukteBul(sonraki.k, AYLAR) ||
      /^(gun|hafta|ay|yil|dakika|dk|saat|kisi|tl|lira)/.test(sonraki.k))) continue;
    let puan = 0;
    if (onceki && onceki.k === 'saat') puan = 5;
    else if (dilimIdx >= 0 && i === dilimIdx + 1) puan = 5;
    else if (s.ek && ZAMAN_EKLERI.includes(s.ek)) puan = 4;
    else if (!s.ek && (tarihVar || dilim)) puan = 2;
    else if (!s.ek && i === tokens.length - 1 && s.n >= 8) puan = 1;
    if (puan) adaylar.push({ i, s, puan });
  }
  adaylar.sort((a, b) => b.puan - a.puan);
  if (adaylar.length) {
    const { i, s } = adaylar[0];
    tokens[i].kul = true;
    if (tokens[i - 1] && tokens[i - 1].k === 'saat') tokens[i - 1].kul = true;
    const h = saatAyarla(s.n, dilim);
    saatYaz(h % 24, 0);
    return;
  }
  // Yalnızca gün dilimi: "yarın akşam sinema" -> 19:00
  if (dilim) saatYaz(DILIM_VARSAYILAN[dilim], 0);
}

// ---------- 4. Anahtar kelimeler, ders ve proje eşleştirme ----------
function anahtarlariBul(tokens, sonuc) {
  const b = {};
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kul) continue;
    let en = null, enD = Infinity;
    for (const a of ANAHTARLAR) {
      const d = kokEslesir(t.k, a.kok);
      if (d !== null && (d < enD || (d === enD && a.kok.length > en.kok.length))) { en = a; enD = d; }
    }
    if (!en) continue;
    t.anahtar = en;
    for (const ozellik of ['kat', 'proje', 'teslim', 'etkinlik', 'calis', 'sinav', 'dersKelimesi', 'kisisel', 'donem', 'gorevFiil']) {
      if (en[ozellik]) {
        if (ozellik === 'kat') {
          b.katlar = b.katlar || [];
          b.katlar.push(en.kat);
        } else b[ozellik] = true;
      }
    }
    if (en.dolgu) t.kul = true;
    // "son gün" teslim ifadesi
    // Yazım düzeltme / Türkçe karakter geri kazanımı
    if ((en.duz || enD > 0) && (enD > 0 || asciiMi(t.ham))) {
      const duz = en.duz || en.kok;
      const ek = enD > 0 ? kalanEk(t.k, en.kok) : t.k.slice(en.kok.length);
      const yeni = buyukHarfKoru(t.ham, duz + ekiUyumla(duz, ek));
      if (yeni !== t.ham) {
        t.duz = yeni;
        if (enD > 0) sonuc.duzeltmeler.push({ yazilan: t.ham, dogru: yeni });
      }
    }
  }
  // "son gün"
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i].k === 'son' && tokens[i + 1].k.startsWith('gun')) {
      tokens[i].kul = tokens[i + 1].kul = true; b.teslim = true;
    }
  }
  return b;
}

function kalanEk(k, kok) {
  // Yazım hatalı kelimede kökten sonra kalan eki tahmin et
  for (let L = kok.length + 1; L >= kok.length - 1; L--) {
    if (L <= k.length && mesafe(k.slice(0, L), kok) <= izinliHata(kok.length)) return k.slice(L);
  }
  return '';
}

function buyukHarfKoru(ham, yeni) {
  if (ham[0] && ham[0] !== kucult(ham[0])) return buyukBaslat(yeni);
  return yeni;
}

const GENEL_KELIMELER = new Set(['ve', 'ile', 'giris', 'temel', 'ders', 'dersi', 'genel', 'uygulama',
  'uygulamalari', 'muhendislik', 'muhendisligi', 'muhendisligine', 'proje', 'projesi', 'i', 'ii', 'iii', 'iv',
  'bilim', 'bilgi', 'teknik', 'ileri', 'analiz', 'kisisel', 'topluluk']);

function sozlukKur(ogeler) {
  // Her ögenin adındaki anlamlı kelimeler ve tam adı sözlüğe eklenir
  const s = [];
  for (const o of ogeler) {
    const tam = katla(o.ad).replace(/\s+/g, '');
    if (tam.length >= 3) s.push({ anahtar: tam, deger: o, kelime: o.ad });
    for (const kel of o.ad.split(/[\s\-_/]+/)) {
      const kk = katla(kel);
      if (kk.length >= 3 && !GENEL_KELIMELER.has(kk) && !/^\d+$/.test(kk)) s.push({ anahtar: kk, deger: o, kelime: kel });
    }
  }
  return s;
}

function ogeEslestir(tokens, ogeler, sonuc) {
  if (!ogeler || !ogeler.length) return null;
  const sozluk = sozlukKur(ogeler);
  let bulunan = null;
  for (const t of tokens) {
    if (t.kul || t.anahtar) continue;
    if (/^\d/.test(t.k)) continue;
    const e = sozlukteBul(t.k, sozluk);
    if (!e) continue;
    const kayit = sozluk.find((x) => x.anahtar === e.anahtar && x.deger === e.deger);
    bulunan = bulunan || e.deger;
    if (e.deger !== bulunan) continue;
    // Yazım düzeltme: sözlükteki doğru yazım + ek
    const dogru = kayit.kelime;
    if (e.mesafe > 0 || (asciiMi(t.ham) && !asciiMi(dogru))) {
      const ekli = dogru + ekiUyumla(kucult(dogru), e.ek);
      t.duz = buyukHarfKoru(t.ham, ekli);
      if (e.mesafe > 0) sonuc.duzeltmeler.push({ yazilan: t.ham, dogru: t.duz });
    }
    t.ogeEslesti = true;
  }
  return bulunan;
}

// ---------- 5. Mevcut görev bulma (ilerleme güncellemesi için) ----------
function kelimeBenzer(a, b) {
  if (a === b) return true;
  const kisa = a.length < b.length ? a : b, uzun = a.length < b.length ? b : a;
  if (kisa.length >= 4 && uzun.startsWith(kisa)) return true;
  if (kisa.length >= 4 && uzun.slice(0, kisa.length) === kisa) return true;
  const ortak = Math.min(a.length, b.length);
  if (ortak >= 5 && mesafe(a.slice(0, ortak), b.slice(0, ortak)) <= 1) return true;
  return false;
}

export function gorevBul(baslik, gorevler, { dersId = null, kategori = null } = {}) {
  const kel = katla(baslik).split(/\s+/).filter((k) => k.length >= 3);
  if (!kel.length && !dersId) return [];
  const sonuc = [];
  for (const g of gorevler) {
    if (g.tamamlandi) continue;
    const gk = katla(g.baslik).split(/\s+/).filter((k) => k.length >= 3);
    let eslesen = 0;
    for (const k of kel) if (gk.some((x) => kelimeBenzer(k, x))) eslesen++;
    let skor = kel.length ? eslesen / kel.length : 0;
    if (dersId && g.dersId === dersId) skor += 0.5;
    else if (dersId && g.dersId && g.dersId !== dersId) skor -= 0.6; // farklı dersin görevi
    if (kategori && g.kategori === kategori) skor += 0.15;
    if (skor >= 0.6) sonuc.push({ id: g.id, skor });
  }
  sonuc.sort((a, b) => b.skor - a.skor);
  return sonuc;
}

// ---------- Ana fonksiyon ----------
export function cozumle(hamMetin, baglam = {}) {
  const simdi = baglam.simdi || new Date();
  const sonuc = {
    ham: hamMetin, tur: null, baslik: '', metin: '', kategori: null, tarih: null, saat: null, bitis: null,
    ilerleme: null, toplamBirim: null, yapilanBirim: null, kalanBirim: null, birim: null,
    dersId: null, projeId: null, hedefGorevId: null, adayGorevIdleri: [],
    eksikler: [], duzeltmeler: [], ayniGunBelirsiz: false,
  };
  let metin = String(hamMetin || '').trim();
  if (!metin) { sonuc.eksikler.push('metin'); return sonuc; }

  let onekTur = null;
  for (const o of ONEKLER) {
    if (o.re.test(metin)) { onekTur = o.tur; metin = metin.replace(o.re, ''); break; }
  }
  sonuc.metin = metin;

  const tokens = belirtecle(metin);
  if (onekTur === 'not') {
    // Not: metin olduğu gibi saklanır, yalnızca ders/proje bağlantısı aranır
    sonuc.tur = 'not';
    const ders = ogeEslestir(tokens, baglam.dersler, { duzeltmeler: [] });
    if (ders) sonuc.dersId = ders.id;
    const proje = ogeEslestir(tokens, baglam.projeler, { duzeltmeler: [] });
    if (proje) sonuc.projeId = proje.id;
    sonuc.baslik = metin;
    return sonuc;
  }

  const ilerlemeVar = ilerlemeBul(tokens, sonuc);
  tarihBul(tokens, sonuc, simdi, baglam);
  saatBul(tokens, sonuc, !!sonuc.tarih);
  const b = anahtarlariBul(tokens, sonuc);
  const ders = ogeEslestir(tokens, baglam.dersler, sonuc);
  const proje = ogeEslestir(tokens, baglam.projeler, sonuc);
  if (ders) sonuc.dersId = ders.id;
  if (proje) sonuc.projeId = proje.id;

  // Aynı gün adı söylendiyse: saat geçmemişse bugün, geçmişse gelecek hafta
  if (sonuc.ayniGunBelirsiz) {
    const simdiDk = simdi.getHours() * 60 + simdi.getMinutes();
    const saatDk = sonuc.saat ? Number(sonuc.saat.slice(0, 2)) * 60 + Number(sonuc.saat.slice(3)) : null;
    if (saatDk === null || saatDk <= simdiDk) sonuc.tarih = gunEkle(sonuc.tarih, 7);
  }

  // Başlık: kullanılmamış kelimeler (düzeltilmiş hâlleriyle)
  let baslik = tokens.filter((t) => !t.kul).map((t) => t.duz || t.ham).join(' ').trim();
  baslik = baslik.replace(/^(ve|ile|de|da)\s+/i, '').replace(/\s+(ve|ile|de|da)$/i, '');
  sonuc.baslik = buyukBaslat(baslik);

  // ---------- Kategori ----------
  const katlar = b.katlar || [];
  let kategori = null;
  if (katlar.includes('odev')) kategori = 'odev';
  else if (b.proje) {
    if (b.kisisel || (proje && proje.kategori === 'kisiselProje')) kategori = 'kisiselProje';
    else if (katlar.includes('topluluk')) kategori = 'topluluk';
    else if (ders || b.donem || b.dersKelimesi || (proje && proje.kategori === 'dersProjesi')) kategori = 'dersProjesi';
    else if (proje && proje.kategori) kategori = proje.kategori;
    else kategori = null; // sorulacak
  } else if (katlar.includes('topluluk')) kategori = 'topluluk';
  else if (b.calis) kategori = 'calisma';
  else if (b.sinav) kategori = 'ders';
  else if (katlar.includes('spor')) kategori = 'spor';
  else if (katlar.includes('sosyal')) kategori = 'sosyal';
  else if (b.dersKelimesi) kategori = 'ders';
  else if (proje && proje.kategori) kategori = proje.kategori;
  sonuc.kategori = kategori;

  // ---------- Tür ----------
  let tur = onekTur;
  if (!tur) {
    if (ilerlemeVar) tur = 'ilerleme';
    else if (b.teslim || b.proje || ['odev', 'dersProjesi', 'kisiselProje'].includes(kategori)) tur = 'gorev';
    else if (b.gorevFiil && !sonuc.saat) tur = 'gorev';
    else if (sonuc.tarih || sonuc.saat) {
      if (b.etkinlik || b.sinav || ['sosyal', 'spor', 'calisma', 'ders'].includes(kategori)) tur = 'etkinlik';
      else if (kategori === 'topluluk') tur = sonuc.saat ? 'etkinlik' : 'gorev';
      else if (sonuc.saat) tur = 'etkinlik';
      else tur = null; // tarih var ama ne olduğu belli değil: sorulacak
    } else if (proje && !kategori) tur = 'gorev';
    else tur = null;
  }

  // İlerleme: mevcut bir göreve mi ait?
  if (tur === 'ilerleme') {
    const adaylar = gorevBul(sonuc.baslik, baglam.gorevler || [], { dersId: sonuc.dersId, kategori });
    if (adaylar.length === 1 || (adaylar.length > 1 && adaylar[0].skor - adaylar[1].skor >= 0.2)) {
      sonuc.hedefGorevId = adaylar[0].id;
    } else if (adaylar.length > 1) {
      sonuc.adayGorevIdleri = adaylar.slice(0, 4).map((a) => a.id);
      sonuc.eksikler.push('gorevSecimi');
    } else {
      // Eşleşen görev yok: ilerlemesiyle birlikte yeni görev oluşturulur
      tur = 'gorev';
    }
  }
  sonuc.tur = tur;

  // ---------- Eksikler ----------
  if (!tur) sonuc.eksikler.push('tur');
  if (tur === 'gorev') {
    if (!kategori || !['odev', 'dersProjesi', 'topluluk', 'kisiselProje', 'diger'].includes(kategori)) {
      if (['sosyal', 'spor', 'calisma', 'ders'].includes(kategori)) sonuc.kategori = kategori === 'ders' ? 'odev' : 'diger';
      if (!kategori) sonuc.eksikler.push('kategori');
    }
    if (!sonuc.tarih) sonuc.eksikler.push('tarih');
  }
  if (tur === 'etkinlik') {
    if (!kategori) sonuc.eksikler.push('kategori');
    if (kategori && !['sosyal', 'spor', 'topluluk', 'calisma', 'ders', 'diger'].includes(kategori)) sonuc.kategori = 'diger';
    if (!sonuc.tarih) sonuc.eksikler.push('tarih');
    if (!sonuc.saat) sonuc.eksikler.push('saat');
  }
  if (!sonuc.baslik) {
    sonuc.baslik = kategori ? ({ odev: 'Ödev', dersProjesi: 'Ders projesi', topluluk: 'Topluluk', kisiselProje: 'Kişisel proje', sosyal: 'Sosyal plan', spor: 'Spor', calisma: 'Çalışma', ders: 'Ders', diger: 'Plan' })[kategori] : '';
    if (ders && !sonuc.baslik.includes(ders.ad)) sonuc.baslik = `${ders.ad} ${kucult(sonuc.baslik)}`.trim();
  }
  return sonuc;
}
