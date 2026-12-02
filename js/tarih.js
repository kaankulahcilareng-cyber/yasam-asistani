// Tarih yardımcıları. Tarihler uygulama içinde 'YYYY-AA-GG' metni olarak,
// saatler 'SS:DD' metni olarak tutulur. Haftanın günleri Pazartesi=0 ... Pazar=6.

export const GUN_ADLARI = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
  'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export const iki = (n) => String(n).padStart(2, '0');

export function isoGun(d) {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

export function gunuAyristir(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function gunEkle(d, n) {
  if (typeof d === 'string') return isoGun(gunEkle(gunuAyristir(d), n));
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

// b - a (gün). Yaz saati farklarından etkilenmemek için UTC kullanılır.
export function gunFarki(a, b) {
  const A = typeof a === 'string' ? gunuAyristir(a) : a;
  const B = typeof b === 'string' ? gunuAyristir(b) : b;
  const ua = Date.UTC(A.getFullYear(), A.getMonth(), A.getDate());
  const ub = Date.UTC(B.getFullYear(), B.getMonth(), B.getDate());
  return Math.round((ub - ua) / 86400000);
}

export function haftaGunu(d) {
  const D = typeof d === 'string' ? gunuAyristir(d) : d;
  return (D.getDay() + 6) % 7;
}

export function haftaBasi(d) {
  const D = typeof d === 'string' ? gunuAyristir(d) : d;
  return gunEkle(D, -haftaGunu(D));
}

export function ayinGunSayisi(yil, ay0) {
  return new Date(yil, ay0 + 1, 0).getDate();
}

export function dakika(saat) {
  if (!saat) return null;
  const [h, m] = saat.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function saatMetni(dk) {
  dk = Math.max(0, Math.min(24 * 60 - 1, Math.round(dk)));
  return `${iki(Math.floor(dk / 60))}:${iki(dk % 60)}`;
}

export function simdiSaat(simdi = new Date()) {
  return `${iki(simdi.getHours())}:${iki(simdi.getMinutes())}`;
}

export function tarihMetni(iso, { gunAdi = true, yil = false } = {}) {
  if (!iso) return '';
  const d = gunuAyristir(iso);
  let s = `${d.getDate()} ${AY_ADLARI[d.getMonth()]}`;
  if (yil) s += ` ${d.getFullYear()}`;
  if (gunAdi) s += ` ${GUN_ADLARI[haftaGunu(d)]}`;
  return s;
}

export function goreceliGun(iso, bugun = isoGun(new Date())) {
  const f = gunFarki(bugun, iso);
  if (f === 0) return 'Bugün';
  if (f === 1) return 'Yarın';
  if (f === -1) return 'Dün';
  if (f > 1 && f < 7) return GUN_ADLARI[haftaGunu(iso)];
  if (f >= 7) return `${f} gün sonra`;
  return `${-f} gün önce`;
}

export function kalanMetni(gun) {
  if (gun === null || gun === undefined) return '';
  if (gun < 0) return `${-gun} gün gecikti`;
  if (gun === 0) return 'bugün';
  if (gun === 1) return 'yarın';
  return `${gun} gün`;
}

// Kayıt zaman damgaları (ISO, UTC) yerel güne/saate çevrilir.
// Gece yarısına yakın kayıtların yanlış güne düşmemesi için gereklidir.
export function yerelGun(zaman) {
  if (!zaman) return null;
  if (zaman.length === 10) return zaman;
  return isoGun(new Date(zaman));
}

export function yerelSaat(zaman) {
  if (!zaman || zaman.length === 10) return '';
  const d = new Date(zaman);
  return `${iki(d.getHours())}:${iki(d.getMinutes())}`;
}
