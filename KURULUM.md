# Kurulum Rehberi (telefondan, adım adım)

Bu rehber yazılım bilgisi gerektirmez. Bütün adımlar Android telefonda Chrome ile yapılabilir.
Uygulamanın kodu bu GitHub deposunda durur; **verilerin ise yalnızca telefonunda** durur (depoya hiçbir kişisel veri gitmez).

> Kısaltmalar: **dal (branch)** = kodun ayrı bir kopyası. **main** = ana dal. **GitHub Pages** = GitHub'ın bu depoyu ücretsiz bir web sitesi olarak yayınlaması.

---

## 1. Çalışma dalını ana dala (main) birleştirme

Uygulama `claude/wonderful-rubin-sl2cwq` adlı dalda geliştirildi. Yayınlamak için önce bu dalı `main` dalına birleştir.

1. Telefonda **Chrome**'u aç ve `github.com` adresine git, hesabına giriş yap.
2. Depoyu aç: `github.com/<kullanıcı-adın>/yasam-asistani`
3. Sayfanın üstünde sarı bir şerit görürsen (**"claude/wonderful-rubin-sl2cwq had recent pushes"**) yanındaki **Compare & pull request** düğmesine dokun ve 6. adıma geç.
4. Şerit yoksa: depo menüsünden **Pull requests** sekmesine gir → **New pull request**.
   - Menü görünmüyorsa Chrome'da sağ üstteki **⋮ → Masaüstü sitesi**'ni işaretle.
5. **base:** `main`, **compare:** `claude/wonderful-rubin-sl2cwq` seç.
6. **Create pull request**'e dokun (başlık hazır gelir), sonra tekrar **Create pull request**.
7. Açılan sayfada aşağı in, **Merge pull request** → **Confirm merge**'e dokun.
8. "Pull request successfully merged" yazısını gördüysen birleştirme tamam. (İstersen **Delete branch** diyebilirsin; gerekli değil.)

## 2. GitHub Pages ile yayınlama (tek seferlik)

1. Depo sayfasında **Settings** (Ayarlar) sekmesine gir. (Görünmüyorsa: ⋮ → Masaüstü sitesi.)
2. Sol menüden **Pages**'e dokun.
3. **Build and deployment → Source:** `Deploy from a branch` seç.
4. **Branch:** `main`, klasör: `/ (root)` seç → **Save**.
5. 1–3 dakika bekle ve sayfayı yenile. Üstte **"Your site is live at …"** yazısı çıkar. Adres şuna benzer:
   `https://<kullanıcı-adın>.github.io/yasam-asistani/`
6. Bu adresi bir yere not et (ya da kendine mesaj at).

> Not: Depo herkese açık (public) olduğu için Pages ücretsizdir. Depoyu gizliye (private) çevirirsen ücretsiz hesapta Pages kapanır. Depoda kişisel bilgi yoktur; verilerin telefonda durur.

## 3. Android telefona uygulama olarak kurma

1. Chrome'da 2. adımdaki adresi aç.
2. Sağ üstte **⋮** menüsüne dokun.
3. **Uygulamayı yükle** (ya da **Ana ekrana ekle**) seçeneğine dokun → **Yükle**.
4. Ana ekranda **Asistan** simgesi çıkar. Artık uygulamayı oradan aç; tarayıcı çubuğu olmadan tam ekran açılır.
5. Bir kez internet varken açtıktan sonra uygulama **internetsiz de çalışır**.

## 4. Mikrofon ve kamera izinleri

### Mikrofon (sesli giriş)
1. Uygulamada alttaki **🎤** düğmesine dokun.
2. "Mikrofonunuzu kullanmak istiyor" sorusunda **İzin ver** (ya da "Uygulamayı kullanırken") seç.
3. Yanlışlıkla reddettiysen:
   - Ana ekrandaki **Asistan** simgesine **basılı tut → Uygulama bilgileri (ⓘ) → İzinler → Mikrofon → İzin ver**, ya da
   - Chrome → **⋮ → Ayarlar → Site ayarları → Mikrofon** → listede sitenin adresini bul → **İzin ver**.
4. Sesli giriş için internet gerekir (Chrome'un ses tanıma servisi kullanılır).

### Kamera (fotoğraf)
1. **📷** düğmesine dokun. Telefon kamerayı açar (ya da "Kamera / Dosyalar" seçimi sorar).
2. İlk seferde Chrome'un kamera izni istenirse **İzin ver**.
3. Reddettiysen: telefon **Ayarlar → Uygulamalar → Chrome → İzinler → Kamera → İzin ver**.

### Bildirim (isteğe bağlı)
Uygulamada **⚙️ Ayarlar → Hatırlatmalar → 🔔 Bildirim iznini ver**. Bu yalnızca uygulama açıkken çalışır; kalıcı hatırlatmalar için 📅 Google Takvim düğmelerini kullan.

## 5. Yedek alma ve geri yükleme

Veriler yalnızca telefonda durduğu için **haftada bir yedek al**. Uygulama 7 gün yedek almazsan Bugün ekranında hatırlatır.

### Yedek alma
1. **⚙️ Ayarlar → Yedekleme → 💾 Yedek al / paylaş**.
2. Paylaşım menüsünden **Drive** (Google Drive'a kaydet) seç → **Kaydet**. (Kendine e-posta da atabilirsin.)
3. Alternatif: **⬇ İndir** düğmesi dosyayı telefonun **İndirilenler** klasörüne kaydeder.
4. Dosya adı şöyle olur: `yasam-asistani-yedek-2026-12-02.json`. İçinde bütün görevler, planlar, programlar, notlar ve fotoğraflar vardır.

### Geri yükleme (yeni telefon ya da veriler silindiyse)
1. Yedek dosyasını telefona indir (ör. Drive'dan **İndir**).
2. Uygulamada **⚙️ Ayarlar → 📂 Geri yükle**'ye dokun ve dosyayı seç.
3. Onay sorusuna **Tamam** de. Dikkat: telefondaki mevcut veriler yedektekilerle **değiştirilir**.

> Uyarı: Chrome'da "site verilerini temizle" yaparsan ya da uygulamayı kaldırırsan veriler silinir. Önce yedek al.

## 6. Kodda değişiklik yaptığında uygulamayı güncelleme

1. Değişikliği GitHub'da yap (dosyayı aç → ✏️ kalem → düzenle → **Commit changes**) ya da Claude'a yaptır ve bir dalda geldiyse 1. bölümdeki gibi `main`'e birleştir.
2. GitHub Pages değişikliği **kendiliğinden** 1–3 dakikada yayınlar (depo sayfasında **Actions** sekmesinde yeşil tik görünür).
3. Telefonda uygulamayı **aç, kapat, tekrar aç**. Uygulama ilk açılışta yeni sürümü arka planda indirir, ikinci açılışta yeni sürüm görünür.
4. Hemen görünmezse: uygulamayı tamamen kapat (son uygulamalar listesinden kaydır) ve tekrar aç.
5. Verilerin güncellemelerden etkilenmez; ama büyük değişikliklerden önce yedek almak iyi bir alışkanlıktır.

> Önemli: Depo adını ya da GitHub kullanıcı adını değiştirirsen uygulamanın adresi değişir ve telefon onu yeni bir uygulama gibi görür (eski veriler yeni adreste görünmez). Böyle bir değişiklikten önce yedek al, sonra yeni adreste geri yükle.

## 7. Testleri çalıştırma (isteğe bağlı, bilgisayar gerekir)

Bilgisayarda Node.js kuruluysa depo klasöründe:

```bash
npm test
```

Kalıp tanıma (54 örnek cümle) ve analiz (risk, çakışma, aciliyet…) testleri çalışır.
