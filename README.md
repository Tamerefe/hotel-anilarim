# Hotel Anılarım

**Habbo'da geçirdiğin yılları paylaşılabilir bir anı kartına dönüştüren, bağımsız bir hayran projesi.**

[Siteyi aç](https://tamerefe.github.io/hotel-anilarim/) · [English](#english)

![Hotel Anılarım ana sayfası: solda Habbo adı formu, ortada oyuncunun avatarının durduğu otel lobisi](docs/ekran-goruntusu.jpg)

> Hotel Anılarım resmî bir Habbo sitesi değildir. Sulake ile bağlantısı yoktur ve ticari amaç taşımaz.

## Neden var?

Birçoğumuz Habbo'da yıllar geçirdik: odalar kurduk, arkadaşlar edindik, rozet topladık. Bu bilgiler profillerde duruyor ama dağınık hâlde.

Hotel Anılarım bunları tek bir yerde toplar. Habbo adını yazarsın, otele ne zaman geldiğini ve geride neler bıraktığını görürsün, istersen kartını indirip arkadaşlarınla paylaşırsın.

## Nasıl kullanılır?

1. Habbo adını yaz ve otelini seç.
2. **Anılarımı keşfet** düğmesine bas.
3. Alttaki menüden odalarına, rozetlerine ve anı kartlarına bak.
4. Beğendiğin kartı resim olarak indir.

Şifre istenmez, hesap açılmaz. Site senden hiçbir zaman Habbo şifreni istemez.

## Neler var?

| Bölüm | Ne gösterir? |
|---|---|
| **Odam** | Herkese açık odaların, yılları ve beğenileri |
| **Rozetler** | Bütün rozetlerin, adları ve açıklamalarıyla |
| **Arkadaşlar** | Arkadaşlarının avatarları ve mottoları. Birine basınca onun profili açılır |
| **Anı kartım** | İndirebileceğin dört kart |

Dört kart:

- **Giriş:** Oteldeki yılların, rozet, arkadaş ve grup sayıların. Otelde yanan her pencere bir yılı gösterir.
- **Otelde izin:** Otelde geçirdiğin süre, oda ziyareti sayın ve aldığın saygı.
- **Oyuncu tipin:** Oyun Ustası, Gezgin, Mimar, Hayvan Dostu veya Sosyal Kelebek.
- **Habbo kimliğin:** Otelin, kullanıcı adın, motton, arkadaş, grup ve rozet sayıların.

Ayrıca:

- Beş tema: Gün batımı, Dolliet Bankası, Klasik Otel Lobisi, Koleksiyon Odası ve Yılbaşı Odası. Her kart için Lido Havuzu, Café Olé, Club Massiva, Zen Bahçesi veya Oyun Odası çizimlerinden birini seçebilirsin. Oyuncu tipin kartı Oyun Odası ile açılır.
- Dokuz Habbo oteli: Türkiye, .com, Brezilya, Almanya, İspanya, Finlandiya, Fransa, İtalya ve Hollanda.
- Türkçe ve İngilizce arayüz, telefona uygun görünüm.

## Gizlilik

- Yalnızca Habbo'nun herkese açık API'sindeki bilgiler gösterilir. Profilin gizliyse odaların, rozetlerin ve arkadaşların görünmez.
- Kendi profilini görünür yapmak için Habbo sitesinde **Ayarlar → Gizlilik → Profil görünürlüğü** altında **Herkese** seçeneğini işaretle.
- Projenin sunucusu veya veritabanı yoktur. Bilgiler Habbo'dan doğrudan tarayıcına gelir.
- Çerez kullanılmaz. Yalnızca seçtiğin tema kendi tarayıcında saklanır.
- Paylaşılan bağlantıda oyuncu adı `#` işaretinden sonra yer alır, bu yüzden siteyi barındıran sunucuya gönderilmez.

## Geliştirenler için

React, TypeScript ve Vite ile yazıldı. Node.js 22 veya üstü gerekir.

```sh
npm install
npm run dev
```

| Komut | Ne yapar? |
|---|---|
| `npm run dev` | Siteyi bilgisayarında açar |
| `npm test` | Testleri çalıştırır |
| `npm run build` | Yayınlanacak `dist` klasörünü üretir |

`main` dalına gönderilen her değişiklik, testler geçerse GitHub Pages'te yayınlanır.

Hata bildirimleri ve öneriler için [Issues](https://github.com/Tamerefe/hotel-anilarim/issues) sayfasını kullanabilirsin.

<details>
<summary>Kartlardaki bilgiler nasıl hesaplanıyor?</summary>

**Oyuncu tipi:** Her tip için ilgili başarı kategorisine bakılır. En az beş seviyeli başarılardan en ileri üçünün ortalama ilerlemesi alınır, ortalaması en yüksek olan tip seçilir.

**Sayılardaki `+` işareti:** Habbo'nun sayaçları son seviyeye ulaşınca güvenilir şekilde artmaz. Böyle durumlarda ulaşılan seviyenin sayısı `4.000+` biçiminde gösterilir.

</details>

## English

**Hotel Anılarım ("My Hotel Memories") is an independent, non-commercial fan project that turns your years in Habbo into a shareable memory card.**

Enter a Habbo name and pick a hotel to see when the player checked in, their public rooms, badges and friends, and four cards to download as images. It works with nine Habbo hotels, and the interface is in Turkish and English.

There is no sign-in, and the site never asks for a password. It reads only Habbo's public API, straight from your browser. There is no project server and there are no cookies: only the chosen theme is kept, in your own browser.

To run it locally, use Node.js 22 or later, then `npm install` and `npm run dev`.

## Yasal bilgi / Disclaimer

Hotel Anılarım bağımsız ve ticari olmayan bir hayran projesidir. Sulake Oy veya iştirakleriyle bağlantılı değildir, onlar tarafından onaylanmamış ve desteklenmemiştir.

Hotel Anılarım is not affiliated with, endorsed, sponsored, or specifically approved by Sulake Oy or its Affiliates. Hotel Anılarım may use the trademarks and other intellectual property of Habbo, which is permitted under Habbo Fan Site Policy.

## Lisans / License

Kaynak kodu [MIT lisanslıdır](LICENSE). Bu lisans Habbo markalarını ve görsellerini, ayrıca bu depodaki resimleri (`src` ve `docs` klasörlerindeki `.webp`, `.png` ve `.jpg` dosyaları) kapsamaz.

*The source code is MIT licensed. The license does not cover Habbo's trademarks and artwork, or the pictures in this repository.*
