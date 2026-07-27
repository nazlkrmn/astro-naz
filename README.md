# AstroNaz v3.2

AstroNaz; Node.js ve Express ile hazırlanmış, Türkiye il/ilçe seçimi destekleyen kişisel astroloji uygulamasıdır.

## Özellikler

- 24 saat biçiminde doğum saati
- İl ve ilçe koordinatına göre yükselen ve ev hesabı
- Güneş, Ay, yükselen ve gezegen yerleşimleri
- SVG doğum haritası, 12 ev ve ana açılar
- Her gezegenin burç ve ev yerleşimine açıklamalı yorum
- Günlük burç yorumu
- Numeroloji: yaşam yolu, ifade, ruh arzusu, kişilik ve kişisel yıl
- Yıldızname özeti
- İki kişinin doğum bilgileriyle ilişki uyumu
- Meslek alanları ve somut rol örnekleri
- Renkler ve doğal taşlar ayrı kategoriler
- 20 Ocak için Oğlak kişilik profili; teknik harita konumu ayrıca gösterilir

## Kurulum

```bash
npm install
npm start
```

Tarayıcıdan aç:

```text
http://localhost:3000
```

## Not

Astroloji, numeroloji ve yıldızname içerikleri eğlence ve kişisel farkındalık amaçlıdır. Bilimsel veya profesyonel danışmanlık yerine geçmez.


## v3.1 düzenlemeleri

- Üst menüde Astro Rehber bağlantısı görünür bir butona dönüştürüldü.
- Doğum formu ile bilgi kartları masaüstünde aynı hizadan başlayıp aynı hizadan bitecek şekilde eşitlendi.
- İlişki uyumu formundan ilçe alanları kaldırıldı. Yükselen karşılaştırmasında seçilen ilin merkez koordinatı kullanılır.
- Kişisel doğum haritasında hassas yükselen ve ev hesabı için ilçe seçimi korunur.


## v3.2 düzenlemeleri

- Doğum haritası sütunu masaüstünde üste hizalandı ve harita daha geniş gösterildi.
- Gezegen yerleşim kartları eski kompakt görünüme döndürüldü.
- Gezegenin burç ve ev açıklamaları kartın üzerine gelindiğinde açılan bilgi kutusuna taşındı.
- Klavye kullanımında karta odaklanarak, telefonda ise karta dokunarak açıklama görüntülenebilir.
- Uzun açıklamalar harita panelinin yüksekliğini gereksiz büyütmediği için üst ve alt boşluklar azaltıldı.
