# Otel Anıları

Habbo profilini paylaşılabilir anı kartlarına dönüştürür. İlk kartta yanan her pencere, otelde geçen bir yılı gösterir.

*Turns a public Habbo profile into shareable memory cards. On the first card, each lit window is a year in the hotel. The interface is in Turkish and English.*

## Özellikler

- Yazılan oyuncunun avatarının durduğu bir gün batımı lobisi
- **Odam:** açık odalar, açılış yılları ve beğenileri
- **Rozetler:** bütün rozetler, adları ve açıklamalarıyla
- **Anı kartım:** paylaşılabilir dört kart

Kartlar:

- **Giriş:** otelde geçen yıllar, rozet, arkadaş, grup ve oda sayıları
- **Otelde izin:** toplam süre, oda ziyareti ve alınan saygı
- **Oyuncu tipin:** başarılara göre beş tipten biri
- **Efsane odan:** en beğenilen açık oda

Diğer:

- 9 Habbo oteli, Türkçe ve İngilizce arayüz
- PNG olarak indirme, destekleyen cihazlarda doğrudan paylaşma
- Gizli profillerde yalnızca herkese açık bilgiler
- Şifre, hesap, sunucu veya çerez yok

## Çalıştırma / Running locally

Node.js 22 veya üstü gerekir.

```sh
npm install
npm run dev
```

`npm test` testleri, `npm run build` ise yayınlanacak `dist` klasörünü üretir.

## Nasıl çalışır?

Tarayıcı, bilgileri doğrudan Habbo'nun herkese açık API'sinden alır ve kartı bir canvas üzerine çizer. Avatar ve rozet görselleri Habbo'nun adreslerinden yüklenir, bu depoda bulunmaz. Paylaşılan bağlantıda oyuncu adı `#` işaretinden sonra yer alır, bu yüzden siteyi barındıran sunucuya gönderilmez.

### Oyuncu tipi nasıl seçilir?

Her tip için ilgili başarı kategorisine bakılır. En az beş seviyeli başarılardan en ileri üçünün ortalama ilerlemesi alınır, ortalaması en yüksek olan tip seçilir.

Sayaçlar son seviyeye ulaşınca güvenilir şekilde artmaz. Böyle durumlarda kart, ulaşılan seviyenin sayısını `4.000+` biçiminde gösterir.

## Yasal bilgi / Disclaimer

Bağımsız ve ticari olmayan bir hayran projesidir.

Otel Anıları is not affiliated with, endorsed, sponsored, or specifically approved by Sulake Oy or its Affiliates. Otel Anıları may use the trademarks and other intellectual property of Habbo, which is permitted under Habbo Fan Site Policy.

Kaynak kodu MIT lisanslıdır. Lisans, Habbo markalarını ve görsellerini, ayrıca arka plan resmini (`src/sunset.webp`) kapsamaz.
