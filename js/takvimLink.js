// "Google Takvim'e ekle" bağlantısı. Google Takvim'in herkese açık etkinlik
// oluşturma adresini kullanır; API, hesap bağlantısı ya da kurulum gerekmez.
// Hatırlatmaları telefondaki Google Takvim uygulaması gönderir.
import { gunEkle, dakika, saatMetni, haftaBasi, haftaGunu, isoGun } from './tarih.js';
import { VARSAYILAN_SURE_DK } from './sabitler.js';

const GUN_KODLARI = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

function damga(gun, saat) {
  const g = gun.replace(/-/g, '');
  if (!saat) return g;
  return `${g}T${saat.replace(':', '')}00`;
}

function saatDilimi() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul'; } catch { return 'Europe/Istanbul'; }
}

// { baslik, tarih, baslangic, bitis, aciklama, tekrar: [gunIndeksleri] }
export function googleTakvimLinki({ baslik, tarih, baslangic, bitis, aciklama = '', tekrarGunleri = null }) {
  let dates;
  if (!baslangic) {
    dates = `${damga(tarih)}/${damga(gunEkle(tarih, 1))}`;
  } else {
    let bitisSaat = bitis;
    if (!bitisSaat || dakika(bitisSaat) <= dakika(baslangic)) bitisSaat = saatMetni(Math.min(dakika(baslangic) + VARSAYILAN_SURE_DK, 23 * 60 + 59));
    dates = `${damga(tarih, baslangic)}/${damga(tarih, bitisSaat)}`;
  }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: baslik || 'Plan', dates, ctz: saatDilimi() });
  if (aciklama) p.set('details', aciklama);
  if (tekrarGunleri && tekrarGunleri.length) {
    p.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${tekrarGunleri.map((g) => GUN_KODLARI[g]).join(',')}`);
  }
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function gorevLinki(g) {
  return googleTakvimLinki({ baslik: `Teslim: ${g.baslik}`, tarih: g.teslim, baslangic: g.saat || null, bitis: null, aciklama: 'Yaşam Asistanı teslim hatırlatması' });
}

export function etkinlikLinki(e) {
  return googleTakvimLinki({ baslik: e.baslik, tarih: e.tarih, baslangic: e.baslangic, bitis: e.bitis, aciklama: e.aciklama || '' });
}

// Haftalık program: ilk uygun günden başlayarak her hafta tekrar eder
export function programLinki(p, bugun = isoGun(new Date())) {
  const bas = haftaBasi(bugun);
  const gunler = [...(p.gunler || [])].sort((a, b) => a - b);
  const bugunW = haftaGunu(bugun);
  const ilk = gunler.find((g) => g >= bugunW) ?? gunler[0];
  const tarih = isoGun(gunEkle(bas, ilk >= bugunW ? ilk : ilk + 7));
  return googleTakvimLinki({ baslik: p.baslik, tarih, baslangic: p.baslangic, bitis: p.bitis, aciklama: p.yer ? `Yer: ${p.yer}` : '', tekrarGunleri: gunler });
}
