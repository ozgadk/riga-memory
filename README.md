# Rīga: a place, a moment

Katılımcı bir yerel bellek galerisi (tez prototipi). Misafir QR ile açar, Rīga'da anlamlı bir yerin fotoğrafını,
haritadaki konumunu, kısa hikâyesini ve fotoğraf tarifini (alt metin) ekler. Yönetici onaylar, galeri harita ve ızgara
olarak gezilir. Gezdikten sonra anonim 4 soruluk geri bildirim formu (1–5) toplanır.

## Dosyalar
- `index.html`, `js/app.js`, `css/style.css`: misafir sayfası (Galeri / Anı ekle / Geri bildirim)
- `admin.html`, `js/admin.js`: onay paneli, geri bildirim ortalamaları ve CSV indirme
- `firestore.rules`: güvenlik kuralları
- `js/i18n.js`: EN / LV / RU / TR metinleri (LV ve RU'yu anadili konuşan biri kontrol etmeli)
- `js/photo.js`: fotoğrafı küçültür, EXIF/GPS siler, cihazda uygunluk kontrolü yapar
- `js/firebase-config.js`: buraya KENDİ Firebase ayarlarını yapıştıracaksın

## Kurulum (bir kerelik)
1. **Yeni** bir Firebase projesi aç (ücretsiz Spark). Afterglow'un projesini KULLANMA: buradaki kurallar onunkilerin üzerine yazar.
2. Authentication → Sign-in method: **Anonymous** ve **Google** aç.
3. Firestore Database oluştur (production mode). Rules sekmesine `firestore.rules` içeriğini yapıştırıp Publish et.
4. Project settings → Web app ekle, çıkan ayarları `js/firebase-config.js` içine yapıştır.
5. Authentication → Settings → Authorized domains: sitenin alan adını ekle (ör. `kullanici.github.io`).
6. Dosyaları yeni bir GitHub reposuna yükle, Settings → Pages → `main` / root.
7. `admin.html`'i aç, Google ile giriş yap, ekranda görünen UID'yi kopyala. Firestore → Data → `admins` koleksiyonu →
   belge kimliği olarak o UID (alan olarak herhangi bir şey, ör. `name`).
8. QR kodu `https://.../index.html` adresine yönlendir.

## Denenmesi gerekenler (benim tarafımda Firebase'e bağlanıp test edemedim)
- Fotoğraf ekle → admin panelinde göründüğünü, Approve sonrası galeride çıktığını doğrula.
- Aynı telefondan 30 saniye içinde ikinci anı göndermeyi dene: reddedilmeli.
- Geri bildirimi iki kez göndermeyi dene: ikincisinde "zaten gönderdin" demeli.
- Telefonda harita, yazı büyütme ve yüksek kontrast düğmelerini dene.

## Tez için notlar
- Toplanan veriler: katkı sayısı, 4 Likert maddesi (gezinme, anlaşılırlık, görsel çekicilik, kişisel hikâyelerle bağ),
  kişi başına görüntülenen anı sayısı, serbest yorum. Kişisel veri toplanmaz (anonim giriş, EXIF/GPS silinir).
- Katılımcı onamı formda yazılı (onay kutusu). Etik bölümüne (2.9) ekle.
- Yönerge: fotoğraflarda yüz olmasın, yer odaklı olsun.
