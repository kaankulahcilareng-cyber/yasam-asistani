// FOTOĞRAF: sıkıştırma ve (isteğe bağlı) yazı tanıma.
// Fotoğraflar en uzun kenarı 1280 piksel olacak şekilde küçültülür ve
// JPEG olarak sıkıştırılır (tipik olarak 100-250 KB).
// Yazı tanıma için ücretsiz Tesseract.js kullanılır. Kütüphane ve Türkçe dil
// dosyası (~5 MB) yalnızca ilk kullanımda internetten indirilir, sonra
// telefonda önbelleğe alınır ve çevrimdışı da çalışır.

export const FOTO_AYAR = { maksKenar: 1280, kalite: 0.6 };

export function dosyayiSikistir(dosya, { maksKenar = FOTO_AYAR.maksKenar, kalite = FOTO_AYAR.kalite } = {}) {
  return new Promise((coz, red) => {
    const url = URL.createObjectURL(dosya);
    const img = new Image();
    img.onload = () => {
      const oran = Math.min(1, maksKenar / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * oran), hgt = Math.round(img.naturalHeight * oran);
      const c = document.createElement('canvas');
      c.width = w; c.height = hgt;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, hgt);
      ctx.drawImage(img, 0, 0, w, hgt);
      URL.revokeObjectURL(url);
      coz(c.toDataURL('image/jpeg', kalite));
    };
    img.onerror = () => { URL.revokeObjectURL(url); red(new Error('Fotoğraf açılamadı')); };
    img.src = url;
  });
}

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let yukleniyor = null;

function betikYukle(src) {
  if (globalThis.Tesseract) return Promise.resolve();
  if (!yukleniyor) {
    yukleniyor = new Promise((coz, red) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => coz();
      s.onerror = () => { yukleniyor = null; red(new Error('Yazı tanıma aracı indirilemedi. İlk kullanım için internet gerekir.')); };
      document.head.append(s);
    });
  }
  return yukleniyor;
}

export async function yaziyaCevir(veriUrl, ilerleme = () => {}) {
  ilerleme('Yazı tanıma aracı hazırlanıyor…');
  await betikYukle(TESSERACT_URL);
  const worker = await globalThis.Tesseract.createWorker('tur', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') ilerleme(`Yazı okunuyor… %${Math.round(m.progress * 100)}`);
      else if (m.status && m.status.includes('loading')) ilerleme('Dil dosyası yükleniyor…');
    },
  });
  try {
    const { data } = await worker.recognize(veriUrl);
    return (data.text || '').replace(/\n{3,}/g, '\n\n').trim();
  } finally {
    await worker.terminate();
  }
}
