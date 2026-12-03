// Risk, çakışma, aciliyet ve yoğunluk hesaplarının testleri
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  gorevRisk, aciliyetSirala, gunOlaylari, cakisanlar, yeniPlanCakismalari, riskliGorevGunUyarilari,
  bayatGorevler, bayatKategoriler, yedekGerekli, gunYogunlugu, yogunlukSeviyesi, uyarilar,
} from '../js/analiz.js';
import { googleTakvimLinki, programLinki } from '../js/takvimLink.js';

const BUGUN = '2026-12-02'; // Çarşamba
const SIMDI = new Date(2026, 11, 2, 10, 0);

function veri(ek = {}) {
  return {
    dersler: [], projeler: [], gorevler: [], etkinlikler: [], programlar: [], notlar: [],
    ayarlar: { sonYedek: null, ilkKullanim: '2026-11-01T00:00:00.000Z' }, ...ek,
  };
}

test('örnekteki risk uyarısı: 2 gün kala %30 -> günde %35', () => {
  const r = gorevRisk({ baslik: 'Diferansiyel ödevi', teslim: '2026-12-04', ilerleme: 30, olusturma: '2026-11-25T00:00:00Z' }, BUGUN);
  assert.equal(r.gunKalan, 2);
  assert.equal(r.gerekliGunluk, 35);
  assert.equal(r.seviye, 'yuksek');
  assert.match(r.mesaj, /günde %35/);
});

test('düşük riskli görev', () => {
  const r = gorevRisk({ baslik: 'X', teslim: '2026-12-22', ilerleme: 20, olusturma: '2026-12-01T00:00:00Z' }, BUGUN);
  assert.equal(r.seviye, 'dusuk');
  assert.equal(r.geride, false);
});

test('gecikmiş ve tamamlanmış görev', () => {
  assert.equal(gorevRisk({ baslik: 'X', teslim: '2026-12-01', ilerleme: 50 }, BUGUN).seviye, 'gecikti');
  assert.equal(gorevRisk({ baslik: 'X', teslim: '2026-12-01', ilerleme: 100 }, BUGUN).seviye, 'tamam');
  assert.equal(gorevRisk({ baslik: 'X', ilerleme: 10 }, BUGUN).seviye, 'yok');
});

test('zamana göre geride kalan görev uyarı rengi alır', () => {
  // 10 günlük sürenin 8 günü geçmiş ama ilerleme %20
  const r = gorevRisk({ baslik: 'X', teslim: '2026-12-04', ilerleme: 20, olusturma: '2026-11-24T00:00:00Z' }, BUGUN);
  assert.equal(r.geride, true);
});

test('aciliyet sıralaması: gecikmiş > yakın ve düşük ilerleme > uzak > tarihsiz', () => {
  const g = [
    { id: 'tarihsiz', ilerleme: 0 },
    { id: 'uzak', teslim: '2026-12-30', ilerleme: 0 },
    { id: 'yakin', teslim: '2026-12-03', ilerleme: 10 },
    { id: 'yakinAmaIleri', teslim: '2026-12-03', ilerleme: 90 },
    { id: 'gecikmis', teslim: '2026-11-30', ilerleme: 50 },
    { id: 'bitmis', teslim: '2026-12-03', ilerleme: 100 },
  ];
  assert.deepEqual(aciliyetSirala(g, BUGUN).map((x) => x.id), ['gecikmis', 'yakin', 'yakinAmaIleri', 'uzak', 'tarihsiz', 'bitmis']);
});

test('haftalık program her hafta tekrar eder ve planlarla birleşir', () => {
  const d = veri({
    programlar: [{ id: 'p1', tur: 'ders', baslik: 'Statik', gunler: [2], baslangic: '09:00', bitis: '11:00' }],
    etkinlikler: [{ id: 'e1', baslik: 'Kahve', kategori: 'sosyal', tarih: '2026-12-02', baslangic: '10:30' }],
  });
  assert.deepEqual(gunOlaylari('2026-12-02', d).map((o) => o.id), ['p1', 'e1']);
  assert.deepEqual(gunOlaylari('2026-12-09', d).map((o) => o.id), ['p1']);
  assert.deepEqual(gunOlaylari('2026-12-03', d).map((o) => o.id), []);
  assert.deepEqual([...cakisanlar(gunOlaylari('2026-12-02', d))].sort(), ['e1', 'p1']);
});

test('yeni plan çakışma kontrolü', () => {
  const d = veri({ programlar: [{ id: 'p1', tur: 'spor', baslik: 'Spor', gunler: [4], baslangic: '17:00', bitis: '18:30' }] });
  assert.equal(yeniPlanCakismalari({ tarih: '2026-12-04', baslangic: '18:00' }, d).length, 1);
  assert.equal(yeniPlanCakismalari({ tarih: '2026-12-04', baslangic: '18:30' }, d).length, 0);
  assert.equal(yeniPlanCakismalari({ tarih: '2026-12-04', baslangic: null }, d).length, 0);
});

test('plan riskli görevin son günlerine denk gelirse uyarır', () => {
  const d = veri({ gorevler: [{ id: 'g1', baslik: 'Diferansiyel ödevi', teslim: '2026-12-04', ilerleme: 30 }] });
  assert.equal(riskliGorevGunUyarilari('2026-12-03', d, BUGUN).length, 1);
  assert.equal(riskliGorevGunUyarilari('2026-12-10', d, BUGUN).length, 0);
});

test('uzun süredir güncellenmeyen görev ve kategori', () => {
  const d = veri({ gorevler: [{ id: 'g1', baslik: 'Akıllı masa', kategori: 'kisiselProje', ilerleme: 10, guncelleme: '2026-11-20T00:00:00Z' }] });
  assert.equal(bayatGorevler(d, SIMDI).length, 1);
  assert.equal(bayatKategoriler(d, SIMDI)[0].kategori, 'kisiselProje');
});

test('yedek hatırlatması', () => {
  const d = veri({ notlar: [{ id: 'n1', metin: 'x' }] });
  assert.ok(yedekGerekli(d, SIMDI));
  d.ayarlar.sonYedek = '2026-12-01T00:00:00Z';
  assert.equal(yedekGerekli(d, SIMDI), null);
  assert.equal(yedekGerekli(veri(), SIMDI), null);
});

test('yoğunluk: dolu gün boş günden yoğun', () => {
  const d = veri({
    programlar: [{ id: 'p1', tur: 'ders', baslik: 'Statik', gunler: [3], baslangic: '09:00', bitis: '13:00' }],
    gorevler: [{ id: 'g1', baslik: 'Ödev', teslim: '2026-12-03', ilerleme: 0 }],
  });
  const per = gunYogunlugu('2026-12-03', d, BUGUN);
  const cmt = gunYogunlugu('2026-12-05', d, BUGUN);
  assert.ok(per > cmt);
  assert.ok(yogunlukSeviyesi(per) > yogunlukSeviyesi(cmt));
});

test('uyarı listesi risk ve yedek içerir', () => {
  const d = veri({ gorevler: [{ id: 'g1', baslik: 'Ödev', teslim: '2026-12-03', ilerleme: 0, guncelleme: '2026-12-02T09:00:00Z' }] });
  const u = uyarilar(d, SIMDI);
  assert.ok(u.some((x) => x.tur === 'risk'));
  assert.ok(u.some((x) => x.tur === 'yedek'));
});

test('Google Takvim bağlantısı', () => {
  const url = googleTakvimLinki({ baslik: 'Topluluk toplantısı', tarih: '2026-12-04', baslangic: '17:00' });
  assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  assert.match(url, /dates=20261204T170000%2F20261204T180000/);
  const tumGun = googleTakvimLinki({ baslik: 'Teslim', tarih: '2026-12-31' });
  assert.match(tumGun, /dates=20261231%2F20270101/);
  const p = programLinki({ baslik: 'Statik', gunler: [0, 2], baslangic: '09:00', bitis: '11:00' }, BUGUN);
  assert.match(p, /recur=RRULE%3AFREQ%3DWEEKLY%3BBYDAY%3DMO%2CWE/);
  assert.match(p, /dates=20261202T090000/);
});

import { suankiDers } from '../js/analiz.js';
test('o saatteki ders programdan bulunur', () => {
  const d = veri({
    dersler: [{ id: 'd1', ad: 'Statik' }],
    programlar: [{ id: 'p1', tur: 'ders', baslik: 'Statik', dersId: 'd1', gunler: [2], baslangic: '09:30', bitis: '11:20' }],
  });
  assert.equal(suankiDers(d, SIMDI).id, 'd1');                         // Çarşamba 10:00
  assert.equal(suankiDers(d, new Date(2026, 11, 2, 13, 0)), null);     // ders bitti
  assert.equal(suankiDers(d, new Date(2026, 11, 3, 10, 0)), null);     // Perşembe
});
