# Kararlar

Bu dosyada geliştirme sırasında verilen önemli kararlar, gerekçeleri, fikirde
gerçekçi bulunmayan noktalar ve eksik kalan özellikler yer alır.

## 1. Genel mimari

| Karar | Gerekçe |
|---|---|
| Düz HTML + CSS + JavaScript (ES modülleri), derleme adımı yok | İstenen "en basit teknoloji". GitHub Pages dosyaları olduğu gibi yayınlar; kodu değiştirmek için hiçbir araç kurmak gerekmez. |
| Hash tabanlı yönlendirme (`#/gorevler` gibi) | GitHub Pages'te sunucu ayarı olmadan alt sayfalar çalışır, yenilemede 404 olmaz. |
| Metin verileri `localStorage`'da, fotoğraflar `IndexedDB`'de | `localStorage` yaklaşık 5 MB ile sınırlı; fotoğraflar buraya konsaydı birkaç düzine fotoğrafta dolardı. IndexedDB çok daha büyük alan sağlar. |
| `navigator.storage.persist()` çağrılıyor | Chrome'un yer darlığında site verisini kendiliğinden silmesini önlemeye çalışır (tarayıcı kabul ederse). |
| `package.json` yalnızca testler için var | Uygulama onu kullanmaz; `npm test` ile kalıp tanıma ve analiz testleri çalışır. |
| Uygulamada kişisel bilgi yok, boş başlıyor | İstendiği gibi. Testlerde kullanılan ders/proje adları genel örneklerdir. |
| Uygulama adı "Yaşam Asistanı" | Kişisel isim kodda/arayüzde geçmesin diye genel bir ad seçildi. |

## 2. Yapay zekâ için ayrılmış modül

- Yazı ve ses girdisi **yalnızca** `js/girdi/girdi.js` içindeki `girdiyiIsle(metin, baglam)` fonksiyonundan geçer.
- Bugün bu fonksiyon `js/girdi/kuralTabanli.js` modülünü çağırır.
- İleride bir yapay zekâ servisi eklemek için aynı çıktı biçimini (dosyanın başında belgelendi) üreten yeni bir modül yazıp `girdi.js` içindeki tek satırı değiştirmek yeterli. Fonksiyon `async` olduğu için uzak bir servis çağrısı da yapılabilir.
- Ses tanıma (`js/girdi/ses.js`) yalnızca metin üretir; metin aynı çözümleyiciden geçer.

## 3. Kalıp tanıma kuralları ve varsayımlar

| Durum | Karar |
|---|---|
| Bugünün adı söylenirse ("cuma 17", bugün cuma iken) | Saat henüz geçmediyse **bugün**, geçtiyse ya da saat yoksa **gelecek hafta**. |
| "haftaya cuma" | Bir sonraki takvim haftasının cuması (bugün çarşamba ise 9 gün sonrası). "Bu cuma" bu haftanın cuması. |
| Saat 1–7 arası, "sabah/akşam" belirtilmeden ("cuma 5") | Öğleden sonra kabul edilir (17:00). Öğrenci planlarında sabah 5 çok nadir. "Sabah 7" yazılırsa 07:00 olur. |
| "akşam", "sabah" gibi sayısız dilimler ("yarın akşam sinema") | Varsayılan saatler: sabah 09, öğle 12, öğleden sonra 15, akşam 19, gece 22. |
| "12.12" hem tarih hem saat olabilir | Başka bir gün ifadesi yoksa **tarih**; "cuma 10.10" gibi gün zaten belliyse ya da önünde "saat" varsa **saat**. "14.30" (30. ay olmadığı için) saattir. |
| Geçmişte kalan tarih ("5 ocak") | 7 günden eskiyse gelecek yıl kabul edilir. |
| "bitir" ile "bitirdim" | Yalnızca geçmiş zaman (bitirdim, yaptım, bitti…) ilerleme sayılır; "ödevi bitir cuma" bir görevdir. |
| "10 sayfa 3 sayfası kaldı" | "kaldı" kalan iş olarak yorumlanır → %70. |
| İlerleme cümlesi hangi göreve ait? | Başlık kelimeleri ve ders eşleşmesine göre en benzer açık görev seçilir. İki görev yakın puanlıysa tahmin yürütülmez, görev düğmeleri gösterilir. Hiç eşleşme yoksa ilerlemesiyle birlikte yeni görev açılır. |
| Sınav/vize/quiz | Takvimde "Ders" kategorisinde plan olarak kaydedilir (ayrı bir sınav kategorisi istenmediği için). |
| Hiçbir ipucu olmayan cümle ("Mohr çemberi formülü") | Tahmin yürütülmez: "Görev / Plan / Not" düğmeleri gösterilir. Notlar ekranındayken ya da cümle `not:` ile başlıyorsa doğrudan not olur. |
| Yazım hatası toleransı | Damerau-Levenshtein uzaklığı. 5 harf ve altı kelimelerde hata toleransı yok (ör. "ekim" ile "ekip" karışmasın), 6–7 harfte 1, 8+ harfte 2 hata. İlk harfin doğru yazılması gerekir. Türkçe ekler ("cumaya", "diferansiyelin") ayrılarak karşılaştırılır. |
| Düzeltilen kelimeler | Kayıtta doğru hâliyle saklanır ("diferansyel odevi" → "Diferansiyel ödevi") ve bildirimde gösterilir. Türkçe karaktersiz yazılan bilinen kelimelere ünlü uyumuna göre Türkçe karakter geri getirilir ("toplantisi" → "toplantısı"). |

## 4. Risk, aciliyet, yoğunluk formülleri

- **Risk:** `günde gereken ilerleme = (100 − ilerleme) / max(1, teslime kalan gün)`.
  - ≥ %30/gün → yüksek risk (kırmızı), ≥ %15/gün → orta risk, altı → düşük.
  - Teslim tarihi geçmiş ve bitmemiş → gecikti.
  - Eşikler `js/sabitler.js` içinde `RISK` sabitinde; kolayca değiştirilebilir.
- **İlerleme çubuğu uyarı rengi:** risk yüksekse ya da ilerleme, geçen sürenin yüzdesinden 10 puandan fazla gerideyse (ör. sürenin %80'i geçti ama iş %20'de) çubuk kırmızıya döner. Geçen süre, görevin eklendiği günden teslim gününe kadar hesaplanır.
- **Aciliyet sırası:** gecikmişler en üstte; sonra `kalan iş / kalan gün` büyük olanlar; tarihsiz görevler en altta.
- **Yoğunluk haritası:** o günkü ders/spor/plan süreleri + teslim günü olan her görev için 1 saat + her açık görevin kalan işinin (≈ %100 iş = 4 saat kabulüyle) teslime kadar günlere eşit yayılmış payı. Bu bir **tahmindir**; gerçek çalışma süresini ölçmez.
- **İhmal hatırlatması:** 5 gündür güncellenmeyen görev, 7 gündür hiçbir görevi güncellenmeyen kategori. **Yedek hatırlatması:** 7 gün.
- Bitiş saati girilmemiş planlar çakışma hesabında 1 saat sürer kabul edilir.

## 5. Aşama sırasında yapılan değişiklik

İstenen sıra (1 → 5) korundu; yalnızca şu ayrıntı değişti: Aşama 3'teki analiz fonksiyonları (risk, çakışma, aciliyet) Aşama 1'in ekranlarından önce saf fonksiyonlar olarak yazıldı. Çünkü Bugün ekranı ve ana ekran kutuları bu hesaplara dayanıyor; önce ekranları yazıp sonra hesapları eklemek aynı ekranları iki kez yazmak demekti. Kalıp tanıma da ilk yazılan modül oldu, çünkü uygulamanın en riskli ve en çok test gerektiren parçası buydu.

## 6. Fikirde gerçekçi olmayan / sınırlı kalan noktalar ve uygulanan çözümler

1. **Uygulama kapalıyken bildirim.** Sunucusuz bir PWA, kapalıyken güvenilir şekilde zamanlı bildirim gönderemez (Android'de deneysel "Notification Triggers" API'si kaldırıldı). Çözüm, istendiği gibi her plan, teslim ve haftalık programın yanında **📅 Google Takvim'e ekle** düğmesi. Haftalık programlar Google Takvim'e **her hafta tekrar eden** etkinlik olarak gider. Uygulama açıkken 15 dakika kala uyarı gösterilir.
2. **Sesli giriş tamamen çevrimdışı değildir.** Chrome'un ses tanıması Android'de çoğunlukla Google'ın tanıma servisini kullanır; internet yoksa çalışmayabilir. Uygulamanın kendisi sunucu kullanmaz; geri kalan her şey çevrimdışı çalışır.
3. **Yazı tanıma (Tesseract.js) ilk kullanımda internet ister.** Kütüphane ve Türkçe dil dosyası (~5 MB) depoya konmadı; ilk "Yazıya çevir" dokunuşunda jsDelivr'den indirilir, sonra telefonda önbelleğe alınır ve çevrimdışı çalışır. Depoya konsaydı her güncellemede ~10 MB indirme gerekecekti. El yazısında hata oranı yüksektir (bilinen sınırlama).
4. **Veriler yalnızca telefonda.** Telefon kaybolursa ya da Chrome verileri silinirse yedek olmadan veriler gider. Bu yüzden yedek hatırlatması ve "Yedek al / paylaş" düğmesi (doğrudan Google Drive'a kaydedilebilir) eklendi.
5. **"Zamanı optimize etme".** Yapay zekâ olmadan gerçek bir çizelgeleme yapılmadı; bunun yerine aciliyet sıralaması, risk uyarıları, yoğunluk haritası ve ihmal hatırlatmaları ile "neye öncelik vermeliyim" sorusu yanıtlanıyor. Otomatik çalışma saati önerme bilinçli olarak eklenmedi (kural tabanlı önerinin isabetsiz olma riski yüksek).
6. **Kural tabanlı tanıma her cümleyi anlamaz.** Kapsam dışı ifadelerde tahmin yürütmek yerine tek dokunuşluk seçenekler gösteriliyor; "✎ Ayrıntılı" düğmesiyle tam forma geçilebiliyor.
7. **Yazılarda mavi kullanılmadı.** Kategori paletinde de mavi ton yok. Kategori renkleri: Ders mor, Spor yeşil, Çalışma camgöbeği-yeşil, Ödev turuncu, Ders projesi kırmızı, Topluluk koyu pembe, Kişisel proje kahverengi, Sosyal sarı, Diğer gri.

## 7. Eksik kalan / test edilemeyen kısımlar

| Konu | Durum |
|---|---|
| Gerçek Tesseract.js ile yazı tanıma | Geliştirme ortamının ağı jsDelivr'e erişime izin vermediği için gerçek kütüphaneyle denenemedi. Entegrasyon kodu (yükleme, ilerleme mesajı, metni nota ekleme) sahte bir Tesseract ile otomatik olarak test edildi. Telefonda ilk denemede internet açık olmalı. |
| Gerçek mikrofonla sesli giriş | Test ortamında mikrofon yok. Kod Chrome'un standart `webkitSpeechRecognition` API'sini `tr-TR` diliyle kullanıyor; tanınan metin yazılı girişle aynı yoldan geçtiği için kalıp tanıma testleri bu yolu da kapsıyor. |
| Android'de "ana ekrana ekle" | Telefon olmadığı için denenemedi; manifest, simgeler (192/512 px, maskable) ve servis çalışanı Chrome'un kurulabilirlik koşullarına göre hazırlandı ve çevrimdışı açılış masaüstü Chromium'da test edildi. |
| GitHub'a gönderme (push) | Geliştirme sırasında GitHub, bu oturumun depoya yazmasına izin vermedi (HTTP 403 — Claude GitHub uygulamasının depoya erişimi yok). Commit'ler yerelde hazır; ayrıntı ILERLEME.md'de. |

## 8. Testler

- `tests/kalip.test.js`: 54 örnek cümle (Türkçe karaktersiz, yazım hatalı, büyük harfli, farklı tarih/saat biçimleri, ilerleme ifadeleri, eksik bilgili cümleler) + yazım düzeltme testi.
- `tests/analiz.test.js`: risk formülü (örnekteki "%30, 2 gün → günde %35"), aciliyet sırası, haftalık tekrar, çakışma, riskli görevin son günü uyarısı, ihmal ve yedek hatırlatmaları, yoğunluk, Google Takvim bağlantıları, o saatteki ders.
- Tarayıcı testleri (Playwright, 390×844 ve 360×740, açık ve karanlık tema): bütün ekranlar, hızlı giriş, hızlı onay, fotoğraf sıkıştırma (124 KB → 23 KB), yedek indirme + silme + geri yükleme, çevrimdışı açılış, yatay taşma kontrolü. Konsol hatası çıkmadı.
