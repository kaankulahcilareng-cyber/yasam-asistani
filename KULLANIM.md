# Kullanım Kılavuzu

## Ana ekran

Açılışta beş kutu görünür. Bir kutuya dokununca o bölüm açılır.

| Kutu | Gösterdiği | Dokununca |
|---|---|---|
| ☀️ **Bugün** | Sıradaki 3 etkinlik, uyarı sayısı (⚠) | Günün akışı, öncelikli görevler, yaklaşan teslimler, uyarılar |
| 📅 **Takvim** | Bu haftanın günlerinin yoğunluk renkleri | Haftalık görünüm ve aylık yoğunluk haritası |
| ✅ **Görevler** | Açık görev sayısı, kategori renkleriyle dağılım, riskli görev sayısı | Kategorilere göre görev listesi, ilerleme çubukları |
| 🗒️ **Notlar** | Not sayısı, son not | Güne göre notlar, derse göre filtre, arama |
| 🗓️ **Programlarım** | Bugünkü ders/spor/çalışma sayısı | Haftalık programlar (ayrı ayrı ve birleşik) |

Sağ üstte ☀️ Bugün ekranına, ⚙️ Ayarlar'a gider. Alt köşedeki **+** düğmesi o bölüme ayrıntılı form ile ekleme yapar.

## Hızlı giriş çubuğu (her ekranda altta)

- **Yazı kutusu:** kısa bir cümle yaz, ➤'ye (ya da klavyedeki gönder tuşuna) bas.
- **🎤 Mikrofon:** dokun ve konuş. Söylediğin yazıya çevrilir ve aynı şekilde işlenir. Durdurmak için tekrar dokun.
- **📷 Kamera:** tahtanın, slaytın, ödev kâğıdının ya da duyurunun fotoğrafını çek. Fotoğraf yeni bir nota eklenir; o saatte derste isen not otomatik o derse bağlanır (istersen değiştirirsin). Kutuya önceden bir şey yazdıysan notun metni olur. Notu bir göreve de bağlayabilirsin.

Uygulama cümleyi tam anladıysa **hemen kaydeder** ve altta kısa bir bildirim gösterir:
`✓ Ödev: Diferansiyel ödevi · 12 Aralık  [📅 Takvime] [Geri al]`

Eksik bir şey varsa (ör. gün ya da kategori) yalnızca o eksik için **tek dokunuşluk düğmeler** çıkar. Son eksik seçilince kayıt kendiliğinden yapılır. Başlığı aynı ekranda düzeltebilir, "✎ Ayrıntılı" ile tam forma geçebilirsin.

## Örnek cümleler

### Plan / etkinlik
```
Perşembe akşam 6 arkadaşlarla dışarı
Topluluk toplantısı cuma 17
yarın sabah 9 spor
bugün 18:30 basketbol
cumartesi 10-12 futbol
pazar 20:00 aile yemeği
haftaya salı 14 kahve
gelecek hafta salı spor salonu 19
cuma 17de kahve
12 aralık saat 14 vize statik
malzeme quiz 15.12 sabah 10
yarın öğlen 1 statik tekrar
öbür gün 16:00 tenis
```

### Görev / teslim
```
Diferansiyel ödevi teslim 12 aralık
statik projesi haftaya cuma
pazartesiye kadar statik ödevi
deadline statik proje 25.12
3 gün sonra ödev teslim
haftaya pazartesi topluluk sunumu hazırla
kisisel proje lehim yap cumartesi
hafta sonu robot kol montajı        (proje adını Ayarlar > Projeler'e eklediysen tanınır)
```

### İlerleme güncelleme
```
Diferansiyel ödevi 10 sayfa 3 yaptım      → %30
diferansiyel ödevi yüzde 40               → %40
statik projesi %60                        → %60
diferansiyel ödevinin yarısını bitirdim   → %50
diferansiyel ödevi 10 sayfa 3 sayfası kaldı → %70
Diferansiyel 3/10 yaptım                  → %30
statik projesini bitirdim                 → %100 (tamamlandı)
```
Uygulama cümlenin hangi göreve ait olduğunu başlık ve ders adından bulur. İki görev benziyorsa hangisi olduğunu düğmeyle sorar. Eşleşen görev yoksa ilerlemesiyle birlikte yeni görev açar.

### Not
```
not: statik dersinde moment konusu önemli
not: mohr çemberi sınavda çıkabilir
```
Notlar ekranındayken `not:` yazmana gerek yok; ipucu içermeyen her cümle not olur.

### Hızlı yazarken sorun değil
```
persembe aksam 6 arkadaslarla disari     (Türkçe karakter yok)
prşembe akşam 6 sinema                   (yazım hatası)
diferansyel odevi teslim 12 aralik       (→ "Diferansiyel ödevi")
DİFERANSİYEL ÖDEVİ TESLİM 12.12          (büyük harf)
```

### Tanınan ifadeler
- **Günler:** bugün, yarın, öbür gün, pazartesi…pazar, bu cuma, haftaya cuma, gelecek hafta salı, hafta sonu, 3 gün sonra, 2 hafta sonra, ay sonu
- **Tarihler:** 12 aralık, aralık 12, 12.12, 12/12, 12.12.2026
- **Saatler:** 18, 18:00, 18.30, saat 18, 17de, akşam 6, sabah 9, öğlen 1, öğleden sonra 3, gece 11, 10-12 (aralık)
- **Görev sözcükleri:** ödev, proje, ders projesi, dönem projesi, teslim, deadline, son gün, …e kadar, hazırla, rapor, sunum, topluluk, kulüp
- **Kategoriler:** arkadaş/dışarı/kahve/sinema (sosyal), spor/antrenman/salon/koşu/futbol (spor), çalış/tekrar (çalışma), sınav/vize/quiz/lab (ders), topluluk/kulüp (topluluk), kişisel proje
- **Ders adları:** Programlarım'a girdiğin dersler (ya da Ayarlar > Dersler) otomatik tanınır.

## Bölümler

### Bugün
- **Uyarılar:** gecikmiş ve riskli görevler ("Statik ödevi: teslimine 2 gün kaldı, ilerleme %30. Yetiştirmek için günde %35 ilerlemen gerekiyor."), önümüzdeki 7 gündeki çakışmalar, uzun süredir güncellenmeyen görev ve alanlar, yedek hatırlatması. Uyarıya dokununca ilgili yer açılır.
- **Bugünün akışı:** dersler, spor ve planlar saat sırasıyla; kırmızı çizgi şu anı gösterir. ⚠ ve kırmızı çerçeve çakışma demektir.
- **Öncelikli görevler:** aciliyet sırasıyla. Kutucukla tamamla, kaydırma çubuğuyla ilerlemeyi güncelle.
- **Yaklaşan teslimler:** 14 gün.

### Görevler
Kategoriler: Ödev, Ders projesi, Topluluk, Kişisel proje, Diğer. Her görevde:
- **✔ çubuğu:** ilerleme. Kategori renginde; **kırmızıya dönerse** kalan süreye göre geridesin.
- **⏳ çubuğu:** eklendiği günden teslime kadar geçen sürenin yüzdesi.
- Sağ üstte kalan gün ("yarın", "3 gün", "2 gün gecikti").
- **📅 Takvime:** teslimi Google Takvim'e ekler.
- Başlığa dokun → düzenle (ders, proje, toplam iş miktarı ör. "10 sayfa", fotoğraflar, açıklama).

### Takvim
- **Hafta:** 7 sütunlu saat ızgarası. Renkler kategorileri gösterir. Üstteki 📌 şeridinde teslimler var. **Boş bir saate dokununca** o saate plan ekleme formu açılır. Çakışan bloklar ⚠ ve kırmızı çerçeveyle işaretlenir. Gün adına dokununca o günün ayrıntısı açılır.
- **Ay (yoğunluk):** her gün iş yüküne göre açıktan koyuya renklenir (ders + plan süreleri + görevlerin kalan işi). Altındaki noktalar teslimleri gösterir. Bir güne dokununca o günün ayrıntısı açılır.

### Notlar
Güne göre gruplanır. Üstten derse/projeye göre filtrele ya da ara. Nota dokun → düzenle, fotoğraf ekle, **🔤 Yazıya çevir** ile fotoğraftaki yazıyı nota ekle (ilk kullanımda internet gerekir; el yazısında hata olabilir).

### Programlarım
Ders, spor ve çalışma programını **bir kez** gir; her hafta tekrar eder. Bir kaydı birden çok güne verebilirsin (ör. Pzt + Çar). "Birleşik" sekmesi hepsini gün gün tek programda gösterir ve haftalık toplam saatleri verir. Her satırdaki 📅 düğmesi programı Google Takvim'e **her hafta tekrar eden** etkinlik olarak ekler. Ders programı, notların ve fotoğrafların otomatik derse bağlanmasında kullanılır.

### Ayarlar
Yedek al / geri yükle, dersler ve projeler listesi, bildirim izni, depolama bilgisi, tüm verileri silme.

## Hatırlatmalar nasıl çalışır?
Uygulama sunucusuz olduğu için **kapalıyken bildirim gönderemez**. Önemli plan ve teslimleri 📅 düğmesiyle Google Takvim'e ekle; hatırlatmayı telefonundaki Google Takvim gönderir. Uygulama açıkken başlamasına 15 dakika kalan planlar için uyarı gösterilir (Ayarlar'dan bildirim izni verirsen telefon bildirimi olarak da).

## İpuçları
- Haftada bir **Ayarlar → Yedek al / paylaş → Drive'a kaydet**. Uygulama 7 gün yedek almazsan hatırlatır.
- Bir şeyi yanlış eklediysen bildirimdeki **Geri al**'a dokun.
- Çok uzun cümle yazmana gerek yok: "cuma 17 kahve" yeterli.
