// Uygulama genelindeki sabitler: kategoriler, renkler, simgeler.
// Her kategorinin rengi sabittir ve tüm ekranlarda aynı kullanılır.
// Not: Yazılarda mavi kullanılmaması istendiği için paletin hiçbir
// renginde mavi tonu yoktur.

export const KATEGORILER = {
  ders:         { ad: 'Ders',          renk: '#7E57C2', simge: '🎓' },
  spor:         { ad: 'Spor',          renk: '#43A047', simge: '🏃' },
  calisma:      { ad: 'Çalışma',       renk: '#00897B', simge: '📖' },
  odev:         { ad: 'Ödev',          renk: '#F57C00', simge: '📝' },
  dersProjesi:  { ad: 'Ders projesi',  renk: '#E53935', simge: '📐' },
  topluluk:     { ad: 'Topluluk',      renk: '#C2185B', simge: '👥' },
  kisiselProje: { ad: 'Kişisel proje', renk: '#795548', simge: '🛠️' },
  sosyal:       { ad: 'Sosyal',        renk: '#F9A825', simge: '🎉' },
  diger:        { ad: 'Diğer',         renk: '#757575', simge: '📌' },
};

// Görev kategorileri (Görevler bölümü)
export const GOREV_KATEGORILERI = ['odev', 'dersProjesi', 'topluluk', 'kisiselProje', 'diger'];
// Plan / etkinlik kategorileri (Takvim)
export const ETKINLIK_KATEGORILERI = ['sosyal', 'spor', 'topluluk', 'calisma', 'ders', 'diger'];
// Haftalık program türleri (Programlarım)
export const PROGRAM_TURLERI = ['ders', 'spor', 'calisma'];

export function katRenk(k) { return (KATEGORILER[k] || KATEGORILER.diger).renk; }
export function katAd(k) { return (KATEGORILER[k] || KATEGORILER.diger).ad; }
export function katSimge(k) { return (KATEGORILER[k] || KATEGORILER.diger).simge; }

// Risk eşikleri: teslime kadar günde gereken ilerleme yüzdesi
export const RISK = { YUKSEK: 30, ORTA: 15 };
// Bir görev bu kadar gün güncellenmezse hatırlatılır
export const BAYAT_GOREV_GUN = 5;
// Bir kategoride bu kadar gün hareket yoksa hatırlatılır
export const BAYAT_KATEGORI_GUN = 7;
// Bu kadar gün yedek alınmazsa hatırlatılır
export const YEDEK_HATIRLATMA_GUN = 7;
// Bitiş saati girilmemiş planların varsayılan süresi (dakika)
export const VARSAYILAN_SURE_DK = 60;
