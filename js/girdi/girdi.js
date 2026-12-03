// GİRDİ İŞLEME ARAYÜZÜ
// ---------------------------------------------------------------
// Uygulamanın geri kalanı yazı ve ses girdisini YALNIZCA bu dosyadaki
// `girdiyiIsle` fonksiyonu üzerinden işler.
//
// İleride yapay zekâ eklemek için:
//   1. Aynı çıktı biçimini (bkz. kuralTabanli.js başındaki açıklama)
//      döndüren yeni bir modül yazın (ör. yapayZeka.js).
//   2. Aşağıdaki `aktifCozumleyici` satırını o modülü kullanacak şekilde
//      değiştirin. Fonksiyon async olduğu için uzak bir servis de çağrılabilir.
//   3. İsterseniz servis hata verdiğinde kural tabanlı çözümleyiciye düşün.
// Uygulamanın başka hiçbir yerinin değişmesi gerekmez.

import { cozumle as kuralTabanliCozumle } from './kuralTabanli.js';

const aktifCozumleyici = kuralTabanliCozumle;

/**
 * @param {string} metin   Kullanıcının yazdığı ya da söylediği cümle
 * @param {object} baglam  { simdi: Date, dersler: [{id, ad}], projeler: [{id, ad, kategori}],
 *                           gorevler: [{id, baslik, kategori, dersId, tamamlandi}] }
 * @returns {Promise<object>} Çözümleme sonucu
 */
export async function girdiyiIsle(metin, baglam) {
  return aktifCozumleyici(metin, baglam);
}
