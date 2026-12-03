// Metin yardımcıları: Türkçe küçük harfe çevirme, Türkçe karakterleri
// sadeleştirme (katlama) ve yazım hatası toleransı için benzerlik ölçümü.

const KATLAMA = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };

export function kucult(s) {
  // 'I' -> 'ı', 'İ' -> 'i' dönüşümünü elle yapıyoruz; bazı tarayıcılarda
  // tr-TR yerel ayarı eksik olabilir.
  return String(s).replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
}

// "Perşembe" -> "persembe", "ÖDEV" -> "odev"
export function katla(s) {
  return kucult(s).replace(/[çğıöşüâîû]/g, (c) => KATLAMA[c]);
}

export function buyukBaslat(s) {
  if (!s) return s;
  const ilk = s[0] === 'i' ? 'İ' : s[0] === 'ı' ? 'I' : s[0].toUpperCase();
  return ilk + s.slice(1);
}

// Damerau-Levenshtein (bitişik harf yer değiştirmesi 1 hata sayılır)
export function mesafe(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = [];
  for (let i = 0; i <= m; i++) { d[i] = [i]; }
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

// Bir kelimenin uzunluğuna göre izin verilen hata sayısı.
// Kısa kelimelerde hata toleransı yanlış eşleşmeye yol açtığı için kapalıdır.
export function izinliHata(uzunluk) {
  if (uzunluk <= 5) return 0;
  if (uzunluk <= 7) return 1;
  return 2;
}

// Türkçe hal ve iyelik ekleri (katlanmış hâlde). Gün, ay ve ders adlarının
// sonundaki ekleri ayırmak için kullanılır: "cumaya" -> "cuma" + "ya".
export const EKLER = [
  'sindeki', 'sindaki', 'ndeki', 'ndaki', 'deki', 'daki', 'teki', 'taki',
  'sinden', 'sindan', 'sinde', 'sinda', 'sine', 'sina', 'sini', 'sinin',
  'ndan', 'nden', 'nda', 'nde', 'nin', 'nun', 'nin', 'yla', 'yle', 'ya', 'ye', 'yi', 'yu',
  'dan', 'den', 'tan', 'ten', 'da', 'de', 'ta', 'te', 'la', 'le',
  'in', 'un', 'si', 'su', 'na', 'ne', 'ni', 'nu', 'ki', 'a', 'e', 'i', 'u',
];

// Kelimenin olası gövdeleri: kendisi ve ekleri ayrılmış hâlleri
export function govdeler(k) {
  const sonuc = [{ govde: k, ek: '' }];
  for (const ek of EKLER) {
    if (k.length - ek.length >= 3 && k.endsWith(ek)) {
      sonuc.push({ govde: k.slice(0, -ek.length), ek });
    }
  }
  return sonuc;
}

// Katlanmış bir kelimeyi sözlükle karşılaştırır.
// sozluk: [{ anahtar: 'persembe', deger: ... }]
// Dönüş: { deger, anahtar, mesafe, ek } ya da null
export function sozlukteBul(k, sozluk, { bulanik = true } = {}) {
  let en = null;
  let enSkor = Infinity;
  for (const { govde, ek } of govdeler(k)) {
    for (const g of sozluk) {
      const a = g.anahtar;
      let d;
      if (govde === a) d = 0;
      else {
        if (!bulanik) continue;
        const izin = izinliHata(a.length);
        if (!izin || govde.length < 4 || govde[0] !== a[0]) continue;
        if (Math.abs(govde.length - a.length) > izin) continue;
        d = mesafe(govde, a);
        if (d > izin) continue;
      }
      const skor = d * 100 + ek.length * 2 - a.length * 0.01;
      if (skor < enSkor) { enSkor = skor; en = { deger: g.deger, anahtar: a, mesafe: d, ek }; }
    }
  }
  return en;
}

// Anahtar kelime (kök) eşleşmesi: kelime kökle başlıyorsa (ek almış olsa da)
// ya da kökün yazım hatalı bir hâliyse eşleşir. "odevini" ~ "odev",
// "toplnti" ~ "toplanti".
export function kokEslesir(k, kok) {
  if (k === kok) return 0;
  if (kok.length <= 3) return null; // kısa köklerde yalnızca tam eşleşme
  if (k.startsWith(kok) && k.length - kok.length <= 6) return 0;
  const izin = izinliHata(kok.length);
  if (!izin || k.length < 4 || k[0] !== kok[0]) return null;
  let en = Infinity;
  for (let L = kok.length - 1; L <= kok.length + 1; L++) {
    if (L > k.length) break;
    // Kelimenin tamamı kökten çok uzunsa ek olarak kabul edilecek kısım en fazla 6 harf
    if (k.length - L > 6) continue;
    en = Math.min(en, mesafe(k.slice(0, L), kok));
  }
  return en <= izin ? en : null;
}

// Ünlü uyumuna göre ekteki i/u harflerini düzeltir:
// "toplantı" + "si" -> "toplantısı"
export function ekiUyumla(kok, ek) {
  const unluler = kok.match(/[aeıioöuü]/g);
  if (!unluler || !ek) return ek;
  const son = unluler[unluler.length - 1];
  const dar = { a: 'ı', 'ı': 'ı', o: 'u', u: 'u', e: 'i', i: 'i', 'ö': 'ü', 'ü': 'ü' }[son];
  // Ekin ilk dar ünlüsüne kadar olan kısmı uyumlanır (basit yaklaşım)
  let sonuc = '';
  let oncekiDar = dar;
  for (const c of ek) {
    if (c === 'i' || c === 'u') { sonuc += oncekiDar; }
    else {
      sonuc += c;
      if ('aı'.includes(c)) oncekiDar = 'ı';
      else if ('ou'.includes(c)) oncekiDar = 'u';
      else if ('ei'.includes(c)) oncekiDar = 'i';
    }
  }
  return sonuc;
}

// Türkçe karakter içermiyor mu? (düzeltme yapılabilir mi)
export function asciiMi(s) {
  return !/[çğıöşüÇĞİÖŞÜ]/.test(s);
}
