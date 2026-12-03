# Yaşam Asistanı

Dersler, ödevler, projeler, topluluk görevleri, spor ve sosyal planları **tek yerde** toplayan; kısa cümlelerle saniyeler içinde bilgi girilen kişisel bir PWA (telefona kurulabilen web uygulaması).

- **Yapay zekâsız, ücretsiz, sunucusuz:** bütün mantık telefonda, kurallarla çalışır.
- **Çevrimdışı:** internet olmadan açılır ve çalışır; veriler yalnızca telefonda saklanır.
- **Hızlı giriş:** “Perşembe akşam 6 arkadaşlarla dışarı”, “Diferansiyel ödevi teslim 12 aralık”, “Diferansiyel ödevi 10 sayfa 3 yaptım” gibi cümleleri anlar; Türkçe karaktersiz ve yazım hatalı yazımı tolere eder. Eksik bilgi için tek dokunuşluk seçenek gösterir.
- **Sesli giriş** (Chrome ses tanıma), **fotoğraf ekleme** (sıkıştırılarak) ve isteğe bağlı **yazı tanıma** (Tesseract.js).
- **Uyarılar:** çakışma, risk (“teslime 2 gün kaldı, %30’dasın, günde %35 gerekiyor”), ihmal edilen görev/alan, yedek hatırlatması.
- **Görseller:** haftalık takvim, ilerleme çubukları, aylık yoğunluk haritası; her kategorinin sabit rengi.
- **Google Takvim’e ekle** düğmeleri (API veya hesap bağlantısı gerektirmez).
- **Yedekleme:** tek dokunuşla yedek dosyası alma ve geri yükleme.

## Belgeler

| Dosya | İçerik |
|---|---|
| [KURULUM.md](KURULUM.md) | Yayınlama, telefona kurma, izinler, yedek, güncelleme (adım adım) |
| [KULLANIM.md](KULLANIM.md) | Ekranlar ve hızlı girişe yazılabilecek örnek cümleler |
| [KARARLAR.md](KARARLAR.md) | Tasarım kararları, varsayımlar, sınırlamalar |
| [ILERLEME.md](ILERLEME.md) | Geliştirme aşamalarının durumu |

## Klasör yapısı

```
index.html, manifest.webmanifest, sw.js   Uygulama kabuğu, PWA ayarları, çevrimdışı önbellek
css/style.css                              Görünüm (açık/karanlık tema)
js/app.js                                  Yönlendirme, hızlı giriş çubuğu, ses, kamera
js/girdi/girdi.js                          Girdi arayüzü (yapay zekâ ile değiştirilebilir tek nokta)
js/girdi/kuralTabanli.js, metin.js         Kural tabanlı kalıp tanıma, yazım hatası toleransı
js/girdi/ses.js                            Sesli giriş
js/veri.js                                 Telefonda saklama, yedekleme, fotoğraflar
js/analiz.js                               Risk, çakışma, aciliyet, yoğunluk, hatırlatmalar
js/takvimLink.js                           Google Takvim bağlantıları
js/foto.js                                 Fotoğraf sıkıştırma, yazı tanıma
js/ui/*.js                                 Ekranlar ve formlar
tests/*.test.js                            Otomatik testler (npm test)
```

Derleme adımı yoktur; dosyalar GitHub Pages’te olduğu gibi çalışır.
