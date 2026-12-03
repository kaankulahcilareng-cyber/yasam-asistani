// SESLİ GİRİŞ
// Chrome'un yerleşik konuşma tanıma özelliğini (Web Speech API) kullanır.
// Yazıya çevrilen metin, yazılı girişle aynı çözümleyiciden (girdi.js) geçer.
// Not: Chrome bu özellik için sesi Google'ın tanıma servisine gönderebilir;
// uygulamanın kendisi herhangi bir sunucu kullanmaz.

export function sesDestekleniyor() {
  return !!(globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);
}

/**
 * Dinlemeyi başlatır. Dönen fonksiyon dinlemeyi durdurur.
 * @param {{araSonuc?:(m:string)=>void, sonuc:(m:string)=>void, hata?:(kod:string)=>void, bitti?:()=>void}} geriCagrilar
 */
export function dinle({ araSonuc, sonuc, hata, bitti }) {
  const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!SR) { hata && hata('desteklenmiyor'); return () => {}; }
  const r = new SR();
  r.lang = 'tr-TR';
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  let son = '';
  r.onresult = (e) => {
    let ara = '', kesin = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const m = e.results[i][0].transcript;
      if (e.results[i].isFinal) kesin += m; else ara += m;
    }
    if (ara && araSonuc) araSonuc(ara);
    if (kesin) son = kesin.trim();
  };
  r.onerror = (e) => { hata && hata(e.error || 'hata'); };
  r.onend = () => {
    if (son) sonuc(son);
    bitti && bitti();
  };
  try { r.start(); } catch (e) { hata && hata('baslatilamadi'); }
  return () => { try { r.stop(); } catch { /* yok say */ } };
}

export function sesHataMetni(kod) {
  return {
    'not-allowed': 'Mikrofon izni verilmedi. Chrome ayarlarından bu site için mikrofon iznini aç.',
    'service-not-allowed': 'Mikrofon izni verilmedi.',
    'no-speech': 'Ses algılanmadı, tekrar dene.',
    'audio-capture': 'Mikrofon bulunamadı.',
    network: 'Ses tanıma için internet bağlantısı gerekiyor.',
    desteklenmiyor: 'Bu tarayıcı sesli girişi desteklemiyor. Android’de Chrome kullan.',
  }[kod] || 'Sesli giriş çalışmadı, tekrar dene.';
}
