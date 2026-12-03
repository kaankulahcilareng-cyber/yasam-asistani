// VERİ KATMANI
// Bütün veriler telefonda saklanır: metin verileri localStorage'da,
// fotoğraflar IndexedDB'de (localStorage'ın ~5 MB sınırını doldurmamak için).
import { isoGun } from './tarih.js';

const ANAHTAR = 'yasamAsistani.v1';
const SURUM = 1;

function bos() {
  return {
    surum: SURUM,
    dersler: [],     // { id, ad }
    projeler: [],    // { id, ad, kategori }
    gorevler: [],    // { id, baslik, kategori, teslim, saat, ilerleme, toplamBirim, yapilanBirim, birim, dersId, projeId, tamamlandi, tamamlanma, olusturma, guncelleme, aciklama, fotoIdler }
    etkinlikler: [], // { id, baslik, kategori, tarih, baslangic, bitis, dersId, projeId, aciklama, olusturma, guncelleme }
    programlar: [],  // { id, tur, baslik, gunler: [0-6], baslangic, bitis, dersId, yer, olusturma }
    notlar: [],      // { id, metin, gun, dersId, projeId, gorevId, fotoIdler, olusturma, guncelleme }
    ayarlar: { sonYedek: null, ilkKullanim: new Date().toISOString(), uyarilanlar: {} },
  };
}

const bellek = {}; // localStorage yoksa (testler) kullanılır
const depo = {
  al(k) { try { return globalThis.localStorage ? localStorage.getItem(k) : bellek[k] ?? null; } catch { return bellek[k] ?? null; } },
  yaz(k, v) { try { if (globalThis.localStorage) localStorage.setItem(k, v); else bellek[k] = v; } catch (e) { bellek[k] = v; throw e; } },
};

export let durum = bos();
const dinleyiciler = new Set();
let geriAlKaydi = null;

export function yukle() {
  const ham = depo.al(ANAHTAR);
  if (ham) {
    try { durum = tamamla(JSON.parse(ham)); } catch { durum = bos(); }
  }
  return durum;
}

// Eski sürüm ya da eksik alanlı verileri tamamlar
function tamamla(v) {
  const b = bos();
  for (const k of Object.keys(b)) if (v[k] === undefined) v[k] = b[k];
  v.ayarlar = { ...b.ayarlar, ...v.ayarlar };
  v.surum = SURUM;
  return v;
}

export function kaydet() {
  try {
    depo.yaz(ANAHTAR, JSON.stringify(durum));
  } catch (e) {
    console.error('Kaydedilemedi', e);
    globalThis.dispatchEvent?.(new CustomEvent('kayit-hatasi'));
  }
  for (const f of dinleyiciler) { try { f(durum); } catch (e) { console.error(e); } }
}

export function abone(f) { dinleyiciler.add(f); return () => dinleyiciler.delete(f); }

export function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function anlikGoruntu() { geriAlKaydi = JSON.stringify(durum); }
export function geriAlinabilirMi() { return !!geriAlKaydi; }
export function geriAl() {
  if (!geriAlKaydi) return false;
  durum = tamamla(JSON.parse(geriAlKaydi));
  geriAlKaydi = null;
  kaydet();
  return true;
}

export function ekle(koleksiyon, nesne) {
  anlikGoruntu();
  const simdi = new Date().toISOString();
  const kayit = { id: yeniId(), olusturma: simdi, guncelleme: simdi, ...nesne };
  durum[koleksiyon].push(kayit);
  kaydet();
  return kayit;
}

export function guncelle(koleksiyon, id, degisiklik, { gecmis = true } = {}) {
  const k = durum[koleksiyon].find((x) => x.id === id);
  if (!k) return null;
  if (gecmis) anlikGoruntu();
  Object.assign(k, degisiklik, { guncelleme: new Date().toISOString() });
  kaydet();
  return k;
}

export function sil(koleksiyon, id) {
  anlikGoruntu();
  const k = durum[koleksiyon].find((x) => x.id === id);
  durum[koleksiyon] = durum[koleksiyon].filter((x) => x.id !== id);
  // Bağlı fotoğrafları da sil
  if (k && k.fotoIdler) for (const f of k.fotoIdler) fotoSil(f).catch(() => {});
  // Silinen derse/projeye yapılan bağlantıları temizle
  if (koleksiyon === 'dersler' || koleksiyon === 'projeler') {
    const alan = koleksiyon === 'dersler' ? 'dersId' : 'projeId';
    for (const kol of ['gorevler', 'etkinlikler', 'notlar', 'programlar']) {
      for (const x of durum[kol]) if (x[alan] === id) x[alan] = null;
    }
  }
  kaydet();
}

export function bul(koleksiyon, id) {
  return id ? durum[koleksiyon].find((x) => x.id === id) || null : null;
}

export function dersBulVeyaOlustur(ad) {
  ad = (ad || '').trim();
  if (!ad) return null;
  const k = ad.toLocaleLowerCase('tr-TR');
  let d = durum.dersler.find((x) => x.ad.toLocaleLowerCase('tr-TR') === k);
  if (!d) { d = { id: yeniId(), ad }; durum.dersler.push(d); kaydet(); }
  return d;
}

export function projeBulVeyaOlustur(ad, kategori = 'kisiselProje') {
  ad = (ad || '').trim();
  if (!ad) return null;
  const k = ad.toLocaleLowerCase('tr-TR');
  let p = durum.projeler.find((x) => x.ad.toLocaleLowerCase('tr-TR') === k);
  if (!p) { p = { id: yeniId(), ad, kategori }; durum.projeler.push(p); kaydet(); }
  return p;
}

export function ayarYaz(anahtar, deger) {
  durum.ayarlar[anahtar] = deger;
  kaydet();
}

// ---------------- Fotoğraflar (IndexedDB) ----------------
let dbSozu = null;
function db() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('IndexedDB yok'));
  if (!dbSozu) {
    dbSozu = new Promise((coz, red) => {
      const r = indexedDB.open('yasamAsistani', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotolar', { keyPath: 'id' });
      r.onsuccess = () => coz(r.result);
      r.onerror = () => red(r.error);
    });
  }
  return dbSozu;
}

function islem(mod, f) {
  return db().then((d) => new Promise((coz, red) => {
    const tx = d.transaction('fotolar', mod);
    const st = tx.objectStore('fotolar');
    const r = f(st);
    tx.oncomplete = () => coz(r && r.result);
    tx.onerror = () => red(tx.error);
  }));
}

export function fotoKaydet(veriUrl) {
  const id = yeniId();
  return islem('readwrite', (st) => st.put({ id, veri: veriUrl, olusturma: new Date().toISOString() })).then(() => id);
}
export function fotoGetir(id) {
  return islem('readonly', (st) => st.get(id)).then((x) => (x ? x.veri : null));
}
export function fotoSil(id) { return islem('readwrite', (st) => st.delete(id)); }
function tumFotolar() { return islem('readonly', (st) => st.getAll()).then((x) => x || []); }
function fotolariTemizleVeYaz(liste) {
  return islem('readwrite', (st) => { st.clear(); for (const f of liste) st.put(f); });
}

export function tumFotolariSil() { return fotolariTemizleVeYaz([]); }

// ---------------- Yedekleme ----------------
export async function yedekOlustur() {
  let fotolar = [];
  try { fotolar = await tumFotolar(); } catch { fotolar = []; }
  return JSON.stringify({ uygulama: 'yasam-asistani', surum: SURUM, tarih: new Date().toISOString(), veri: durum, fotolar });
}

export function yedekAlindi() {
  durum.ayarlar.sonYedek = new Date().toISOString();
  kaydet();
}

export function yedekDosyaAdi() {
  return `yasam-asistani-yedek-${isoGun(new Date())}.json`;
}

// Yedek dosyasını doğrular ve geri yükler. Hatalıysa istisna fırlatır.
export async function yedekYukle(metin) {
  let y;
  try { y = JSON.parse(metin); } catch { throw new Error('Dosya okunamadı (geçerli bir yedek değil).'); }
  if (!y || y.uygulama !== 'yasam-asistani' || !y.veri) throw new Error('Bu dosya bu uygulamanın yedeği değil.');
  for (const k of ['gorevler', 'etkinlikler', 'programlar', 'notlar']) {
    if (!Array.isArray(y.veri[k])) throw new Error('Yedek dosyası eksik ya da bozuk.');
  }
  anlikGoruntu();
  durum = tamamla(y.veri);
  durum.ayarlar.sonYedek = durum.ayarlar.sonYedek || new Date().toISOString();
  kaydet();
  if (Array.isArray(y.fotolar)) {
    try { await fotolariTemizleVeYaz(y.fotolar); } catch (e) { console.warn('Fotoğraflar yüklenemedi', e); }
  }
  return { gorev: durum.gorevler.length, not: durum.notlar.length, etkinlik: durum.etkinlikler.length, program: durum.programlar.length };
}

// Testler için
export function _sifirla(v) { durum = v ? tamamla(v) : bos(); geriAlKaydi = null; }
