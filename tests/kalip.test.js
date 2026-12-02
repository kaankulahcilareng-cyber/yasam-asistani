// Kalıp tanıma testleri. Çalıştırma: npm test  (ya da: node --test tests/)
// Sabit "şimdi": 2 Aralık 2026 Çarşamba, 10:00
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cozumle } from '../js/girdi/kuralTabanli.js';

const baglam = {
  simdi: new Date(2026, 11, 2, 10, 0),
  dersler: [
    { id: 'd1', ad: 'Diferansiyel Denklemler' },
    { id: 'd2', ad: 'Statik' },
    { id: 'd3', ad: 'Akışkanlar Mekaniği' },
    { id: 'd4', ad: 'Malzeme Bilimi' },
  ],
  projeler: [{ id: 'p1', ad: 'Robot kol', kategori: 'kisiselProje' }],
  gorevler: [
    { id: 'g1', baslik: 'Diferansiyel ödevi', kategori: 'odev', dersId: 'd1', tamamlandi: false },
    { id: 'g2', baslik: 'Statik projesi', kategori: 'dersProjesi', dersId: 'd2', tamamlandi: false },
  ],
};

// [girdi, beklenen alanlar]
const ORNEKLER = [
  // --- İstenen örnekler ---
  ['Perşembe akşam 6 arkadaşlarla dışarı', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-03', saat: '18:00', baslik: 'Arkadaşlarla dışarı', eksikler: [] }],
  ['Diferansiyel ödevi teslim 12 aralık', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-12', dersId: 'd1', baslik: 'Diferansiyel ödevi', eksikler: [] }],
  ['Diferansiyel ödevi 10 sayfa 3 yaptım', { tur: 'ilerleme', ilerleme: 30, hedefGorevId: 'g1' }],
  ['Topluluk toplantısı cuma 17', { tur: 'etkinlik', kategori: 'topluluk', tarih: '2026-12-04', saat: '17:00', baslik: 'Topluluk toplantısı' }],
  // --- Türkçe karaktersiz yazım ---
  ['persembe aksam 6 arkadaslarla disari', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-03', saat: '18:00', baslik: 'Arkadaşlarla dışarı' }],
  ['diferansiyel odevi teslim 12 aralik', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-12', dersId: 'd1', baslik: 'Diferansiyel ödevi' }],
  ['carsamba 15 kulup toplantisi', { tur: 'etkinlik', kategori: 'topluluk', tarih: '2026-12-02', saat: '15:00', baslik: 'Kulüp toplantısı' }],
  ['obur gun 16:00 tenis', { tur: 'etkinlik', kategori: 'spor', tarih: '2026-12-04', saat: '16:00' }],
  ['yarina kadar odev', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-03', baslik: 'Ödev' }],
  ['cuma aksam kahve', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-04', saat: '19:00' }],
  // --- Yazım hataları ---
  ['prşembe akşam 6 sinema', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-03', saat: '18:00', baslik: 'Sinema' }],
  ['diferansyel odevi teslim 12 aralik', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-12', dersId: 'd1', baslik: 'Diferansiyel ödevi' }],
  ['toplnti cuma 17', { tur: 'etkinlik', tarih: '2026-12-04', saat: '17:00', baslik: 'Toplantı', eksikler: ['kategori'] }],
  ['statk projesi persmbe', { tur: 'gorev', kategori: 'dersProjesi', tarih: '2026-12-03', dersId: 'd2' }],
  ['diferansyel ödevi 12 aralk', { tur: 'gorev', tarih: '2026-12-12', dersId: 'd1' }],
  ['pazrtesi 9 malzme quiz', { tur: 'etkinlik', kategori: 'ders', tarih: '2026-12-07', saat: '09:00', dersId: 'd4' }],
  ['arkdaslarla cumartesi aksam 8', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-05', saat: '20:00' }],
  // --- Büyük/küçük harf ---
  ['DİFERANSİYEL ÖDEVİ TESLİM 12.12', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-12', dersId: 'd1' }],
  ['SALI 13:00 LAB', { tur: 'etkinlik', kategori: 'ders', tarih: '2026-12-08', saat: '13:00' }],
  // --- Tarih biçimleri ---
  ['statik projesi haftaya cuma', { tur: 'gorev', kategori: 'dersProjesi', tarih: '2026-12-11', dersId: 'd2' }],
  ['haftaya pazartesi topluluk sunumu hazırla', { tur: 'gorev', kategori: 'topluluk', tarih: '2026-12-07' }],
  ['gelecek hafta salı spor salonu 19', { tur: 'etkinlik', kategori: 'spor', tarih: '2026-12-08', saat: '19:00' }],
  ['3 gün sonra ödev teslim', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-05', baslik: 'Ödev' }],
  ['12/1 diferansiyel vize', { tur: 'etkinlik', kategori: 'ders', tarih: '2027-01-12', dersId: 'd1', eksikler: ['saat'] }],
  ['deadline statik proje 25.12', { tur: 'gorev', kategori: 'dersProjesi', tarih: '2026-12-25', dersId: 'd2' }],
  ['12.12.2026 bitirme projesi teslim', { tur: 'gorev', tarih: '2026-12-12', eksikler: ['kategori'] }],
  ['pazartesiye kadar statik ödevi', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-07', dersId: 'd2' }],
  ['malzeme quiz 15.12 sabah 10', { tur: 'etkinlik', kategori: 'ders', tarih: '2026-12-15', saat: '10:00', dersId: 'd4' }],
  ['12 aralık saat 14 vize statik', { tur: 'etkinlik', kategori: 'ders', tarih: '2026-12-12', saat: '14:00', dersId: 'd2' }],
  ['hafta sonu robot kol montajı', { tur: 'gorev', kategori: 'kisiselProje', tarih: '2026-12-05', projeId: 'p1' }],
  // --- Saat biçimleri ---
  ['yarın sabah 9 spor', { tur: 'etkinlik', kategori: 'spor', tarih: '2026-12-03', saat: '09:00' }],
  ['bugün 18:30 basketbol', { tur: 'etkinlik', kategori: 'spor', tarih: '2026-12-02', saat: '18:30' }],
  ['cuma 17de kahve', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-04', saat: '17:00' }],
  ['pazar 20:00 aile yemeği', { tur: 'etkinlik', kategori: 'sosyal', tarih: '2026-12-06', saat: '20:00' }],
  ['cumartesi 10-12 futbol', { tur: 'etkinlik', kategori: 'spor', tarih: '2026-12-05', saat: '10:00', bitis: '12:00' }],
  ['çarşamba 9 koşu', { tur: 'etkinlik', kategori: 'spor', tarih: '2026-12-09', saat: '09:00' }],
  ['cuma 5 çalışma grubu', { tur: 'etkinlik', kategori: 'calisma', tarih: '2026-12-04', saat: '17:00' }],
  ['toplantı 14.30', { tur: 'etkinlik', saat: '14:30', tarih: null, eksikler: ['kategori', 'tarih'] }],
  ['akşam 8 arkadaşlarla yemek', { tur: 'etkinlik', kategori: 'sosyal', saat: '20:00', eksikler: ['tarih'] }],
  ['yarın öğlen 1 statik tekrar', { tur: 'etkinlik', kategori: 'calisma', tarih: '2026-12-03', saat: '13:00', dersId: 'd2' }],
  // --- İlerleme ---
  ['diferansiyel ödevi yüzde 40', { tur: 'ilerleme', ilerleme: 40, hedefGorevId: 'g1' }],
  ['statik projesi %60', { tur: 'ilerleme', ilerleme: 60, hedefGorevId: 'g2' }],
  ['diferansiyel ödevinin yarısını bitirdim', { tur: 'ilerleme', ilerleme: 50, hedefGorevId: 'g1' }],
  ['statik projesini bitirdim', { tur: 'ilerleme', ilerleme: 100, hedefGorevId: 'g2' }],
  ['diferansiyel ödevi 10 sayfa 3 sayfası kaldı', { tur: 'ilerleme', ilerleme: 70, hedefGorevId: 'g1' }],
  ['Diferansiyel 3/10 yaptım', { tur: 'ilerleme', ilerleme: 30, hedefGorevId: 'g1' }],
  ['diferansiyel odevi 10 sayfa, 3 yaptim', { tur: 'ilerleme', ilerleme: 30, hedefGorevId: 'g1' }],
  ['Akışkanlar ödevi 20 sorudan 5ini çözdüm', { tur: 'gorev', kategori: 'odev', ilerleme: 25, dersId: 'd3', eksikler: ['tarih'] }],
  ['diferansiyel ödevi tamamladım', { tur: 'ilerleme', ilerleme: 100, hedefGorevId: 'g1' }],
  // --- Eksik bilgi: hızlı onay gerekir ---
  ['rapor hazırla', { tur: 'gorev', eksikler: ['kategori', 'tarih'] }],
  ['Mohr çemberi formülü', { tur: null, eksikler: ['tur'] }],
  ['bitirme projesi cuma', { tur: 'gorev', tarih: '2026-12-04', eksikler: ['kategori'] }],
  // --- Not ---
  ['not: statik dersinde moment konusu önemli', { tur: 'not', dersId: 'd2' }],
  // --- Görev fiili "bitir" ilerleme sayılmamalı ---
  ['statik ödevini bitir cuma', { tur: 'gorev', kategori: 'odev', tarih: '2026-12-04', ilerleme: null }],
];

for (const [girdi, beklenen] of ORNEKLER) {
  test(girdi, () => {
    const s = cozumle(girdi, baglam);
    for (const [alan, deger] of Object.entries(beklenen)) {
      assert.deepEqual(s[alan], deger, `"${girdi}" -> ${alan}: ${JSON.stringify(s[alan])} (beklenen ${JSON.stringify(deger)})\n${JSON.stringify(s)}`);
    }
  });
}

test('yazım düzeltmeleri kaydedilir', () => {
  const s = cozumle('prşembe 17 diferansyel ödevi teslim', baglam);
  assert.ok(s.duzeltmeler.some((d) => d.dogru === 'Perşembe'));
  assert.ok(s.duzeltmeler.some((d) => d.dogru === 'Diferansiyel'));
});

test('en az 30 örnek cümle var', () => {
  assert.ok(ORNEKLER.length >= 30);
});
