const express = require("express");
const path = require("path");  
const { Origin, Horoscope } = require("circular-natal-horoscope-js");  
const {
  cityList,
  getDistrictsByCityCode
} = require("turkey-neighbourhoods");

const app = express(); 
const PORT = Number(process.env.PORT) || 3000;  
const locationCache = new Map();  

const PROVINCE_COORDINATES = {
  "01": [37.0000, 35.3213], "02": [37.7648, 38.2786], "03": [38.7569, 30.5387],
  "04": [39.7191, 43.0503], "05": [40.6499, 35.8353], "06": [39.9334, 32.8597],
  "07": [36.8969, 30.7133], "08": [41.1828, 41.8183], "09": [37.8560, 27.8416],
  "10": [39.6484, 27.8826], "11": [40.0567, 30.0665], "12": [38.8853, 40.4983],
  "13": [38.3938, 42.1232], "14": [40.5760, 31.5788], "15": [37.7203, 30.2908],
  "16": [40.1950, 29.0600], "17": [40.1553, 26.4142], "18": [40.6013, 33.6134],
  "19": [40.5506, 34.9556], "20": [37.7765, 29.0864], "21": [37.9144, 40.2306],
  "22": [41.6771, 26.5557], "23": [38.6810, 39.2264], "24": [39.7500, 39.5000],
  "25": [39.9043, 41.2679], "26": [39.7767, 30.5206], "27": [37.0662, 37.3833],
  "28": [40.9128, 38.3895], "29": [40.4603, 39.4814], "30": [37.5744, 43.7408],
  "31": [36.2024, 36.1600], "32": [37.7648, 30.5566], "33": [36.8121, 34.6415],
  "34": [41.0082, 28.9784], "35": [38.4237, 27.1428], "36": [40.6013, 43.0975],
  "37": [41.3887, 33.7827], "38": [38.7225, 35.4875], "39": [41.7351, 27.2252],
  "40": [39.1458, 34.1639], "41": [40.7654, 29.9408], "42": [37.8746, 32.4932],
  "43": [39.4192, 29.9857], "44": [38.3552, 38.3095], "45": [38.6191, 27.4289],
  "46": [37.5858, 36.9371], "47": [37.3212, 40.7245], "48": [37.2153, 28.3636],
  "49": [38.9462, 41.7539], "50": [38.6244, 34.7239], "51": [37.9698, 34.6766],
  "52": [40.9839, 37.8764], "53": [41.0201, 40.5234], "54": [40.7731, 30.3948],
  "55": [41.2867, 36.3300], "56": [37.9333, 41.9500], "57": [42.0268, 35.1517],
  "58": [39.7477, 37.0179], "59": [40.9780, 27.5110], "60": [40.3167, 36.5500],
  "61": [41.0015, 39.7178], "62": [39.1079, 39.5401], "63": [37.1674, 38.7955],
  "64": [38.6823, 29.4082], "65": [38.4942, 43.3800], "66": [39.8181, 34.8147],
  "67": [41.4564, 31.7987], "68": [38.3687, 34.0370], "69": [40.2552, 40.2249],
  "70": [37.1759, 33.2287], "71": [39.8468, 33.5153], "72": [37.8812, 41.1351],
  "73": [37.4187, 42.4918], "74": [41.6344, 32.3375], "75": [41.1105, 42.7022],
  "76": [39.9201, 44.0436], "77": [40.6500, 29.2667], "78": [41.2061, 32.6204],
  "79": [36.7184, 37.1212], "80": [37.0746, 36.2464], "81": [40.8438, 31.1565]
};

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const SIGN_DATA = {
  aries: {
    name: "Koç",
    symbol: "♈",
    element: "Ateş",
    quality: "Öncü",
    ruler: "Mars",
    keywords: ["cesaret", "başlangıç", "rekabet", "hareket"],
    summary: "Doğrudan, hızlı ve girişken bir enerji taşır. Beklemekten çok harekete geçerek öğrenir.",
    careers: ["Girişimcilik", "Satış", "Spor", "Acil durum yönetimi", "Proje liderliği"],
    colors: ["Kırmızı", "Mercan", "Bordo"],
    stones: ["Yakut", "Akik", "Kırmızı jasper"],
    compatible: ["Aslan", "Yay", "İkizler", "Kova"],
    challenging: ["Yengeç", "Oğlak"],
    opposite: "Terazi",
    strengths: ["Cesaret", "İnisiyatif", "Hızlı karar", "Motivasyon"],
    shadows: ["Sabırsızlık", "Fevrilik", "Çabuk sıkılma"]
  },
  taurus: {
    name: "Boğa",
    symbol: "♉",
    element: "Toprak",
    quality: "Sabit",
    ruler: "Venüs",
    keywords: ["güven", "istikrar", "konfor", "üretkenlik"],
    summary: "Kalıcı sonuçlar, güvenli bağlar ve somut başarı ister. Yavaş başlayıp güçlü biçimde devam eder.",
    careers: ["Finans", "Mimarlık", "Tasarım", "Gastronomi", "Gayrimenkul"],
    colors: ["Zümrüt yeşili", "Toprak tonları", "Pudra"],
    stones: ["Zümrüt", "Pembe kuvars", "Yeşim"],
    compatible: ["Başak", "Oğlak", "Yengeç", "Balık"],
    challenging: ["Aslan", "Kova"],
    opposite: "Akrep",
    strengths: ["Sabır", "Sadakat", "Dayanıklılık", "Pratiklik"],
    shadows: ["İnat", "Değişime direnç", "Aşırı sahiplenme"]
  },
  gemini: {
    name: "İkizler",
    symbol: "♊",
    element: "Hava",
    quality: "Değişken",
    ruler: "Merkür",
    keywords: ["iletişim", "merak", "öğrenme", "hareketlilik"],
    summary: "Bilgi toplamayı, bağlantı kurmayı ve farklı konular arasında hızlı geçiş yapmayı sever.",
    careers: ["Yazılım", "Medya", "Pazarlama", "Eğitim", "Çeviri"],
    colors: ["Sarı", "Açık mavi", "Gümüş"],
    stones: ["Sitrin", "Akik", "Akuamarin"],
    compatible: ["Terazi", "Kova", "Koç", "Aslan"],
    challenging: ["Başak", "Balık"],
    opposite: "Yay",
    strengths: ["Zekâ", "Uyum", "İfade gücü", "Çok yönlülük"],
    shadows: ["Dağınıklık", "Kararsızlık", "Yüzeysellik"]
  },
  cancer: {
    name: "Yengeç",
    symbol: "♋",
    element: "Su",
    quality: "Öncü",
    ruler: "Ay",
    keywords: ["duygu", "aidiyet", "koruma", "sezgi"],
    summary: "Güvenli bir alan kurmak, sevdiklerini korumak ve duygusal bağ geliştirmek ister.",
    careers: ["Psikoloji", "İnsan kaynakları", "Beslenme", "Eğitim", "Sosyal hizmet"],
    colors: ["İnci beyazı", "Gümüş", "Deniz mavisi"],
    stones: ["Ay taşı", "İnci", "Selenit"],
    compatible: ["Akrep", "Balık", "Boğa", "Başak"],
    challenging: ["Koç", "Terazi"],
    opposite: "Oğlak",
    strengths: ["Empati", "Sadakat", "Sezgi", "Koruyuculuk"],
    shadows: ["Alınganlık", "Geçmişe takılma", "İçe kapanma"]
  },
  leo: {
    name: "Aslan",
    symbol: "♌",
    element: "Ateş",
    quality: "Sabit",
    ruler: "Güneş",
    keywords: ["yaratıcılık", "özgüven", "liderlik", "görünürlük"],
    summary: "Kendini yaratıcı biçimde ifade etmek, iz bırakmak ve çevresine sıcaklık vermek ister.",
    careers: ["Yönetim", "Sahne sanatları", "Reklam", "Organizasyon", "Marka yönetimi"],
    colors: ["Altın", "Turuncu", "Mor"],
    stones: ["Kaplan gözü", "Sitrin", "Kehribar"],
    compatible: ["Koç", "Yay", "İkizler", "Terazi"],
    challenging: ["Boğa", "Akrep"],
    opposite: "Kova",
    strengths: ["Karizma", "Cömertlik", "Yaratıcılık", "Liderlik"],
    shadows: ["Gurur", "Dramatik tepki", "Onay ihtiyacı"]
  },
  virgo: {
    name: "Başak",
    symbol: "♍",
    element: "Toprak",
    quality: "Değişken",
    ruler: "Merkür",
    keywords: ["analiz", "düzen", "hizmet", "iyileştirme"],
    summary: "Sorunları ayrıntılı biçimde görür, sistemi iyileştirir ve işe yarayan çözümler üretir.",
    careers: ["Yazılım testi", "Veri analizi", "Sağlık", "Editörlük", "Kalite yönetimi"],
    colors: ["Zeytin yeşili", "Bej", "Lacivert"],
    stones: ["Amazonit", "Peridot", "Sodalit"],
    compatible: ["Boğa", "Oğlak", "Yengeç", "Akrep"],
    challenging: ["İkizler", "Yay"],
    opposite: "Balık",
    strengths: ["Analiz", "Disiplin", "Detaycılık", "Sorumluluk"],
    shadows: ["Mükemmeliyetçilik", "Aşırı eleştiri", "Kaygı"]
  },
  libra: {
    name: "Terazi",
    symbol: "♎",
    element: "Hava",
    quality: "Öncü",
    ruler: "Venüs",
    keywords: ["denge", "ilişki", "estetik", "adalet"],
    summary: "İlişkilerde karşılıklılık, ortamda uyum ve kararlarda adalet arar.",
    careers: ["Hukuk", "Tasarım", "Diplomasi", "Halkla ilişkiler", "Danışmanlık"],
    colors: ["Pastel pembe", "Açık mavi", "Lavanta"],
    stones: ["Lapis lazuli", "Pembe kuvars", "Opal"],
    compatible: ["İkizler", "Kova", "Aslan", "Yay"],
    challenging: ["Yengeç", "Oğlak"],
    opposite: "Koç",
    strengths: ["Diplomasi", "Zarafet", "Adalet", "Sosyallik"],
    shadows: ["Kararsızlık", "Çatışmadan kaçınma", "Başkalarını fazla düşünme"]
  },
  scorpio: {
    name: "Akrep",
    symbol: "♏",
    element: "Su",
    quality: "Sabit",
    ruler: "Plüton / Mars",
    keywords: ["derinlik", "dönüşüm", "tutku", "sezgi"],
    summary: "Yüzeyde kalmak istemez; insanları, krizleri ve görünmeyen nedenleri derinlemesine inceler.",
    careers: ["Siber güvenlik", "Psikoloji", "Araştırma", "Finansal denetim", "Cerrahi"],
    colors: ["Bordo", "Siyah", "Koyu mor"],
    stones: ["Obsidyen", "Granat", "Labradorit"],
    compatible: ["Yengeç", "Balık", "Başak", "Oğlak"],
    challenging: ["Aslan", "Kova"],
    opposite: "Boğa",
    strengths: ["İrade", "Sezgi", "Kriz yönetimi", "Sadakat"],
    shadows: ["Kuşku", "Kontrol ihtiyacı", "Takıntı"]
  },
  sagittarius: {
    name: "Yay",
    symbol: "♐",
    element: "Ateş",
    quality: "Değişken",
    ruler: "Jüpiter",
    keywords: ["özgürlük", "keşif", "inanç", "büyüme"],
    summary: "Yeni deneyimler, büyük fikirler ve ufkunu genişletecek yollar arar.",
    careers: ["Akademi", "Turizm", "Yayıncılık", "Uluslararası ilişkiler", "Koçluk"],
    colors: ["Mor", "Kobalt mavi", "Fuşya"],
    stones: ["Turkuaz", "Ametist", "Topaz"],
    compatible: ["Koç", "Aslan", "Terazi", "Kova"],
    challenging: ["Başak", "Balık"],
    opposite: "İkizler",
    strengths: ["İyimserlik", "Vizyon", "Cesaret", "Öğrenme isteği"],
    shadows: ["Aşırı risk", "Patavatsızlık", "Bağlanmakta zorlanma"]
  },
  capricorn: {
    name: "Oğlak",
    symbol: "♑",
    element: "Toprak",
    quality: "Öncü",
    ruler: "Satürn",
    keywords: ["disiplin", "hedef", "sorumluluk", "yapı"],
    summary: "Uzun vadeli hedeflere, somut başarıya ve güvenilir bir düzen kurmaya odaklanır.",
    careers: ["Yazılım mimarisi", "Yönetim", "Mühendislik", "Finans", "Kamu yönetimi"],
    colors: ["Antrasit", "Koyu yeşil", "Lacivert"],
    stones: ["Oniks", "Dumanlı kuvars", "Granat"],
    compatible: ["Boğa", "Başak", "Akrep", "Balık"],
    challenging: ["Koç", "Terazi"],
    opposite: "Yengeç",
    strengths: ["Disiplin", "Dayanıklılık", "Planlama", "Güvenilirlik"],
    shadows: ["Katılık", "Aşırı sorumluluk", "Duyguları saklama"]
  },
  aquarius: {
    name: "Kova",
    symbol: "♒",
    element: "Hava",
    quality: "Sabit",
    ruler: "Uranüs / Satürn",
    keywords: ["özgünlük", "gelecek", "bağımsızlık", "topluluk"],
    summary: "Yeni sistemler, farklı fikirler ve topluma katkı sağlayan yenilikler üretmek ister.",
    careers: ["Yazılım geliştirme", "Yapay zekâ", "Ar-Ge", "Sosyal girişim", "Bilim"],
    colors: ["Elektrik mavisi", "Mor", "Gümüş"],
    stones: ["Ametist", "Akuamarin", "Florit"],
    compatible: ["İkizler", "Terazi", "Koç", "Yay"],
    challenging: ["Boğa", "Akrep"],
    opposite: "Aslan",
    strengths: ["Yenilikçilik", "Objektiflik", "Bağımsızlık", "Vizyon"],
    shadows: ["Mesafe", "İnatçı fikirler", "Duygudan kopma"]
  },
  pisces: {
    name: "Balık",
    symbol: "♓",
    element: "Su",
    quality: "Değişken",
    ruler: "Neptün / Jüpiter",
    keywords: ["sezgi", "hayal", "empati", "yaratıcılık"],
    summary: "Duyguları ve atmosferi kolay algılar; hayal gücüyle anlam ve bağ kurar.",
    careers: ["Tasarım", "Müzik", "Psikoloji", "Sinema", "Sosyal hizmet"],
    colors: ["Deniz yeşili", "Lila", "İnci"],
    stones: ["Akuamarin", "Ametist", "Ay taşı"],
    compatible: ["Yengeç", "Akrep", "Boğa", "Oğlak"],
    challenging: ["İkizler", "Yay"],
    opposite: "Başak",
    strengths: ["Empati", "Hayal gücü", "Sezgi", "Şefkat"],
    shadows: ["Sınır koyamama", "Dağılma", "Gerçeklerden kaçma"]
  }
};

const BODY_NAMES = {
  sun: ["Güneş", "☉"],
  moon: ["Ay", "☽"],
  mercury: ["Merkür", "☿"],
  venus: ["Venüs", "♀"],
  mars: ["Mars", "♂"],
  jupiter: ["Jüpiter", "♃"],
  saturn: ["Satürn", "♄"],
  uranus: ["Uranüs", "♅"],
  neptune: ["Neptün", "♆"],
  pluto: ["Plüton", "♇"],
  chiron: ["Chiron", "⚷"],
  ascendant: ["Yükselen", "ASC"],
  midheaven: ["Tepe Noktası", "MC"]
};

const ASPECT_NAMES = {
  conjunction: "Kavuşum",
  opposition: "Karşıt",
  trine: "Üçgen",
  square: "Kare",
  sextile: "Sekstil",
  quincunx: "150° açı"
};

const ELEMENT_COMMENTS = {
  Ateş: "Cesaret, hareket ve kendini ortaya koyma ihtiyacın güçlü. Enerjini somut bir hedefe yönelttiğinde çok hızlı ilerlersin.",
  Toprak: "Planlama, güven ve kalıcı sonuçlar senin için belirleyici. Sabırlı çalışmayla güçlü yapılar kurarsın.",
  Hava: "Fikirler, iletişim ve zihinsel hareketlilik öne çıkıyor. İnsanlar ve bilgiler arasında bağlantı kurmak temel gücün.",
  Su: "Sezgi, empati ve duygusal derinlik belirgin. Ortamın enerjisini hızlı algılar ve güçlü bağlar kurarsın."
};

const DAILY_TEXTS = {
  general: [
    "Bugün küçük ama net bir karar, uzun süredir bekleyen bir konuyu hareketlendirebilir.",
    "Önceliklerini sadeleştirdiğinde günün akışı belirgin biçimde hızlanacak.",
    "Beklenmedik bir konuşma sana yeni bir bakış açısı kazandırabilir.",
    "Bugün sezgilerinle mantığını birlikte kullanman en iyi sonucu verecek.",
    "Kendine ayırdığın kısa bir mola, günün kalanında verimini artırabilir.",
    "Yeni bir fikir hemen sonuç vermese de önemli bir başlangıç oluşturabilir."
  ],
  love: [
    "Duygularını ima etmek yerine açık ve sakin biçimde anlatman yakınlığı artırabilir.",
    "Geçmiş bir konuyu büyütmeden kapatmak ilişkilerde ferahlık sağlayabilir.",
    "Bekârsan ortak bir ilgi alanı üzerinden dikkat çekici bir iletişim başlayabilir.",
    "Bugün ilgi görmek kadar karşındaki kişiyi gerçekten dinlemek de önemli.",
    "Küçük bir jest, uzun açıklamalardan daha etkili olabilir.",
    "Duygusal sınırlarını korurken sıcaklığını göstermeyi unutma."
  ],
  career: [
    "Önce zor görünen görevi tamamlamak günün geri kalanını rahatlatabilir.",
    "Bir fikrini kısa ve somut örneklerle anlatırsan daha fazla destek görebilirsin.",
    "Detay kontrolü yapman, sonradan çıkabilecek bir hatayı erkenden önleyebilir.",
    "Ekip çalışmasında görevleri netleştirmek gereksiz karışıklığı azaltacak.",
    "Bugün öğrenmeye ayırdığın zaman yakın gelecekte doğrudan avantaj sağlayabilir.",
    "Hız yerine tutarlılığa odaklanmak daha profesyonel bir sonuç getirecek."
  ],
  money: [
    "Ani bir harcama isteğini bir süre bekletmek bütçeni koruyabilir.",
    "Küçük giderleri gözden geçirmek beklediğinden daha fazla tasarruf sağlayabilir.",
    "Bugün finansal konularda sözlü değil yazılı ve net bilgiye güven.",
    "Uzun vadeli faydası olmayan bir masrafı ertelemek iyi olabilir.",
    "Gelir artıracak yeni bir beceri veya fikir üzerine düşünmek için uygun bir gün.",
    "Bütçende esnek ama ölçülü davranmak günün dengesini koruyacak."
  ]
};

const SIGN_ORDER = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"
];

const SIGN_EXPRESSION = {
  aries: "doğrudan, cesur ve hızlı",
  taurus: "sabırlı, somut ve güven odaklı",
  gemini: "meraklı, esnek ve iletişimci",
  cancer: "sezgisel, koruyucu ve duygusal",
  leo: "yaratıcı, görünür ve özgüvenli",
  virgo: "analitik, düzenli ve geliştirici",
  libra: "uyumlu, diplomatik ve estetik",
  scorpio: "derin, kararlı ve dönüştürücü",
  sagittarius: "özgür, iyimser ve keşif odaklı",
  capricorn: "planlı, disiplinli ve sonuç odaklı",
  aquarius: "özgün, bağımsız ve yenilikçi",
  pisces: "sezgisel, empatik ve hayal gücü yüksek"
};

const PLANET_ROLES = {
  sun: { short: "Kimlik ve yaşam enerjisi", object: "kimliğini, iradeni ve yaşam enerjini" },
  moon: { short: "Duygular ve güven ihtiyacı", object: "duygularını, güven ihtiyacını ve iç tepkilerini" },
  mercury: { short: "Zihin ve iletişim", object: "düşünme, öğrenme ve iletişim biçimini" },
  venus: { short: "İlişki ve estetik", object: "sevgi dilini, ilişkilerini ve estetik zevklerini" },
  mars: { short: "Motivasyon ve mücadele", object: "harekete geçme, mücadele etme ve arzu biçimini" },
  jupiter: { short: "Büyüme ve fırsatlar", object: "gelişme, fırsat görme ve inanç biçimini" },
  saturn: { short: "Sorumluluk ve sınırlar", object: "sorumluluk, disiplin ve sınır kurma biçimini" },
  uranus: { short: "Özgürlük ve yenilik", object: "özgürleşme, yenilik ve farklılaşma biçimini" },
  neptune: { short: "Hayal ve sezgi", object: "hayal gücünü, sezgilerini ve ideallerini" },
  pluto: { short: "Dönüşüm ve güç", object: "güç, kriz ve dönüşümle ilişki biçimini" },
  chiron: { short: "Hassasiyet ve iyileşme", object: "hassasiyetlerini ve iyileştirme potansiyelini" }
};

const HOUSE_MEANINGS = {
  1: "Benlik, dış görünüş, ilk izlenim ve hayata başlama biçimi",
  2: "Para, sahip olunan kaynaklar, özdeğer ve güven duygusu",
  3: "İletişim, öğrenme, yakın çevre, kardeşler ve günlük hareketlilik",
  4: "Aile, ev, kökler, geçmiş ve iç güvenlik",
  5: "Yaratıcılık, aşk, hobiler, keyif ve kendini ifade etme",
  6: "Günlük düzen, çalışma alışkanlıkları, sağlık ve sorumluluklar",
  7: "İlişkiler, ortaklıklar, evlilik ve karşındaki insan",
  8: "Paylaşılan kaynaklar, kriz, yakınlık, dönüşüm ve psikolojik derinlik",
  9: "Yüksek öğrenim, yolculuklar, inançlar, hukuk ve dünya görüşü",
  10: "Kariyer, hedefler, toplumdaki yer ve görünür başarı",
  11: "Arkadaşlıklar, ekipler, sosyal çevre, gelecek planları ve idealler",
  12: "Bilinçaltı, geri planda kalan süreçler, içe dönüş ve ruhsal dinlenme"
};

const ASPECT_INTERPRETATIONS = {
  conjunction: "İki gezegenin enerjisi birleşir; konu güçlü, yoğun ve görünür çalışır.",
  trine: "Enerjiler doğal biçimde akar; yetenek ve kolaylık verir fakat bilinçli kullanmak gerekir.",
  sextile: "Fırsat ve destek sunar; harekete geçildiğinde verimli sonuç üretir.",
  square: "Gerilim ve gelişim alanıdır; emek verildiğinde önemli güç kazandırır.",
  opposition: "İki uç arasında denge kurmayı öğretir; ilişkiler üzerinden farkındalık getirir.",
  quincunx: "Uyumlanma ve ayar gerektirir; farklı çalışan iki ihtiyeti bir arada yönetmeyi ister."
};

const NUMEROLOGY_MEANINGS = {
  1: { title: "Öncü", text: "Bağımsızlık, girişim, liderlik ve kendi yolunu açma teması." },
  2: { title: "Arabulucu", text: "Uyum, iş birliği, sezgi ve ilişkilerde denge kurma teması." },
  3: { title: "İfade", text: "Yaratıcılık, konuşma, yazma, mizah ve sosyal görünürlük teması." },
  4: { title: "Yapı Kurucu", text: "Disiplin, düzen, emek, güvenilirlik ve kalıcı sistemler kurma teması." },
  5: { title: "Kaşif", text: "Özgürlük, değişim, deneyim, hareket ve yenilik teması." },
  6: { title: "Koruyucu", text: "Sorumluluk, aile, hizmet, estetik ve bakım verme teması." },
  7: { title: "Araştırmacı", text: "Analiz, içgörü, uzmanlaşma, sezgi ve derin düşünme teması." },
  8: { title: "Yönetici", text: "Güç, organizasyon, maddi başarı, strateji ve otorite teması." },
  9: { title: "İdealist", text: "Empati, tamamlanma, toplumsal fayda, sanat ve evrensel bakış teması." },
  11: { title: "İlham Veren", text: "Güçlü sezgi, vizyon, ilham ve başkalarına yön gösterme potansiyeli." },
  22: { title: "Usta Kurucu", text: "Büyük bir fikri gerçek ve kalıcı bir sisteme dönüştürme potansiyeli." },
  33: { title: "Usta Öğretmen", text: "Şefkat, öğreticilik, hizmet ve iyileştirici etki oluşturma potansiyeli." }
};

const YILDIZNAME_THEMES = {
  1: { name: "Güneş Yıldızı", text: "Görünürlük, cesaret, kendini ortaya koyma ve yeni başlangıçlar." },
  2: { name: "Ay Yıldızı", text: "Sezgi, duygusal bağlar, koruyuculuk ve iç güvenlik." },
  3: { name: "Jüpiter Yıldızı", text: "Büyüme, öğrenme, yolculuklar, iyimserlik ve genişleme." },
  4: { name: "Satürn Yıldızı", text: "Sabır, disiplin, sorumluluk ve emekle gelen başarı." },
  5: { name: "Merkür Yıldızı", text: "Zihin, iletişim, ticaret, merak ve hızlı öğrenme." },
  6: { name: "Venüs Yıldızı", text: "İlişkiler, estetik, uyum, sanat ve değer duygusu." },
  7: { name: "Neptün Yıldızı", text: "Sezgi, hayal gücü, içe dönüş ve manevi anlam arayışı." },
  8: { name: "Mars Yıldızı", text: "Mücadele, irade, rekabet, cesaret ve güçlü hareket enerjisi." },
  9: { name: "Plüton Yıldızı", text: "Dönüşüm, krizlerden güçlenme, derinlik ve yeniden doğuş." }
};

const WEEKDAY_RULERS = [
  { day: "Pazar", planet: "Güneş", theme: "özgüven ve görünürlük" },
  { day: "Pazartesi", planet: "Ay", theme: "duygu ve sezgi" },
  { day: "Salı", planet: "Mars", theme: "cesaret ve mücadele" },
  { day: "Çarşamba", planet: "Merkür", theme: "iletişim ve öğrenme" },
  { day: "Perşembe", planet: "Jüpiter", theme: "büyüme ve fırsat" },
  { day: "Cuma", planet: "Venüs", theme: "ilişki ve estetik" },
  { day: "Cumartesi", planet: "Satürn", theme: "disiplin ve yapı" }
];

function normalizeCityCode(code) {
  return String(code || "").padStart(2, "0");
}

function findProvince(code) {
  const normalizedCode = normalizeCityCode(code);
  return cityList.find((city) => city.code === normalizedCode);
}

function parseTime(value) {
  const normalized = String(value || "").trim().replace(":", ".");
  const match = normalized.match(/^(\d{1,2})\.(\d{2})$/);

  if (!match) {
    throw new Error("Doğum saatini 24 saat biçiminde, saat ve dakika olarak gir.");
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("Geçerli bir doğum saati gir. Saat 00.00–23.59 arasında olmalıdır.");
  }

  return {
    hour,
    minute,
    display: `${String(hour).padStart(2, "0")}.${String(minute).padStart(2, "0")}`
  };
}

function parseDate(value) {
  const day = Number(value?.day);
  const month = Number(value?.month);
  const year = Number(value?.year);

  if (!day || !month || !year) {
    throw new Error("Doğum günü, ayı ve yılı seçilmelidir.");
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  const isValid = date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;

  if (!isValid || year < 1900 || year > new Date().getFullYear()) {
    throw new Error("Geçerli bir doğum tarihi seç.");
  }

  return {
    day,
    month,
    year,
    display: `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}.${year}`
  };
}

async function geocodeDistrict(district, province, provinceCode) {
  const cacheKey = `${district}|${province}`.toLocaleLowerCase("tr-TR");
  if (locationCache.has(cacheKey)) return locationCache.get(cacheKey);

  const query = encodeURIComponent(`${district}, ${province}, Türkiye`);

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr&q=${query}`,
      {
        headers: {
          "User-Agent": "AstroNaz/3.0 (educational astrology project)",
          "Accept-Language": "tr"
        },
        signal: AbortSignal.timeout(6500)
      }
    );

    if (response.ok) {
      const data = await response.json();
      if (data[0]) {
        const result = {
          latitude: Number(data[0].lat),
          longitude: Number(data[0].lon),
          source: "Seçilen ilçe koordinatı"
        };
        locationCache.set(cacheKey, result);
        return result;
      }
    }
  } catch (error) {
    console.warn("İlçe koordinatı çevrimiçi alınamadı:", error.message);
  }

  const fallback = PROVINCE_COORDINATES[normalizeCityCode(provinceCode)];
  if (fallback) {
    const result = {
      latitude: fallback[0],
      longitude: fallback[1],
      source: "İl merkezi koordinatı (çevrimdışı yedek)"
    };
    locationCache.set(cacheKey, result);
    return result;
  }

  throw new Error("Seçilen konum için koordinat bulunamadı.");
}

function degreeInSign(decimalDegrees) {
  const degree = ((decimalDegrees % 30) + 30) % 30;
  const whole = Math.floor(degree);
  const minutes = Math.floor((degree - whole) * 60);
  return `${whole}° ${String(minutes).padStart(2, "0")}'`;
}

function getPlanetInterpretation(key, signKey, house) {
  const [name] = BODY_NAMES[key] || ["Gezegen"];
  const role = PLANET_ROLES[key];
  const sign = SIGN_DATA[signKey];
  if (!role || !sign) return "Bu yerleşim haritanın ilgili yaşam alanında kendine özgü bir ifade biçimi oluşturur.";

  const houseText = house ? ` ${house}. evde bulunduğu için bu enerji özellikle ${HOUSE_MEANINGS[house].toLocaleLowerCase("tr-TR")} alanında görünür.` : "";
  return `${name} ${sign.name} burcunda: ${role.object} ${SIGN_EXPRESSION[signKey]} biçimde ifade etme eğilimi verir.${houseText}`;
}

function mapCelestialBody(body) {   // Gezegen, Ay, Güneş veya Yükselen gibi göksel bir cismin haritadaki yerleşimini haritalamak için
  const profile = SIGN_DATA[body.Sign.key];
  const [name, symbol] = BODY_NAMES[body.key] || [body.label, "✦"];
  const house = body.House?.id || null;

  return {
    key: body.key,
    name,
    symbol,
    signKey: body.Sign.key,
    sign: profile.name,
    signSymbol: profile.symbol,
    longitude: body.ChartPosition.Ecliptic.DecimalDegrees,
    degree: degreeInSign(body.ChartPosition.Ecliptic.DecimalDegrees),
    house,
    houseMeaning: house ? HOUSE_MEANINGS[house] : null,
    meaning: PLANET_ROLES[body.key]?.short || "Astrolojik gösterge",
    interpretation: getPlanetInterpretation(body.key, body.Sign.key, house),
    retrograde: Boolean(body.isRetrograde)
  };
}

function mapAngle(angle) { 
  const profile = SIGN_DATA[angle.Sign.key];    
  const [name, symbol] = BODY_NAMES[angle.key];
  const isAsc = angle.key === "ascendant";   // Yükselen mi yoksa Tepe Noktası mı olduğunu belirle
  return {
    key: angle.key,
    name,
    symbol,
    signKey: angle.Sign.key,
    sign: profile.name,
    signSymbol: profile.symbol,
    longitude: angle.ChartPosition.Ecliptic.DecimalDegrees,
    degree: degreeInSign(angle.ChartPosition.Ecliptic.DecimalDegrees),
    meaning: isAsc ? "İlk izlenim ve hayata yaklaşım" : "Kariyer ve toplumsal yön",
    interpretation: isAsc
      ? `Yükselen ${profile.name}: dışarıdan ${SIGN_EXPRESSION[angle.Sign.key]} bir tavırla algılanma ve hayata bu üslupla başlama eğilimi verir.`
      : `Tepe Noktası ${profile.name}: kariyer hedeflerinde ${SIGN_EXPRESSION[angle.Sign.key]} bir yön izleme eğilimi verir.`
  };
}

function createDominance(sun, moon, ascendant, planets) {
  const elementScores = { Ateş: 0, Toprak: 0, Hava: 0, Su: 0 };
  const signScores = {};

  const add = (signKey, weight) => {
    const profile = SIGN_DATA[signKey];
    elementScores[profile.element] += weight;
    signScores[signKey] = (signScores[signKey] || 0) + weight;
  };

  add(sun.signKey, 4);
  add(moon.signKey, 4);
  add(ascendant.signKey, 4);

  planets
    .filter((planet) => ["mercury", "venus", "mars", "jupiter", "saturn"].includes(planet.key))
    .forEach((planet) => add(planet.signKey, 1));

  const dominantElement = Object.entries(elementScores)
    .sort((a, b) => b[1] - a[1])[0][0];

  const dominantSignKey = Object.entries(signScores)
    .sort((a, b) => b[1] - a[1])[0][0];

  return {
    element: dominantElement,
    elementScores,
    sign: SIGN_DATA[dominantSignKey].name,
    signSymbol: SIGN_DATA[dominantSignKey].symbol,
    comment: ELEMENT_COMMENTS[dominantElement]
  };
}

function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function pickDaily(list, seed, offset) {
  return list[(seed + offset) % list.length];
}

function getIstanbulDateKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatTodayTR(dateKey) {
  const [year, month, day] = dateKey.split("-");
  return `${day}.${month}.${year}`;
}

function createDailyHoroscope(signKey) {
  const dateKey = getIstanbulDateKey();
  const seed = hashString(`${dateKey}-${signKey}`);
  const profile = SIGN_DATA[signKey];
  const luckyNumber = (seed % 9) + 1;
  const energy = 55 + (seed % 41);

  return {
    date: formatTodayTR(dateKey),
    title: `${profile.name} için Günlük Yorum`,
    general: pickDaily(DAILY_TEXTS.general, seed, 0),
    love: pickDaily(DAILY_TEXTS.love, seed, 2),
    career: pickDaily(DAILY_TEXTS.career, seed, 4),
    money: pickDaily(DAILY_TEXTS.money, seed, 6),
    luckyColor: profile.colors[seed % profile.colors.length],
    luckyNumber,
    energy
  };
}

function getConventionalSunSignKey(date) {
  const { day, month } = date;
  if ((month === 12 && day >= 22) || (month === 1 && day <= 20)) return "capricorn";
  if ((month === 1 && day >= 21) || (month === 2 && day <= 19)) return "aquarius";
  if ((month === 2 && day >= 20) || (month === 3 && day <= 20)) return "pisces";
  if ((month === 3 && day >= 21) || (month === 4 && day <= 20)) return "aries";
  if ((month === 4 && day >= 21) || (month === 5 && day <= 21)) return "taurus";
  if ((month === 5 && day >= 22) || (month === 6 && day <= 21)) return "gemini";
  if ((month === 6 && day >= 22) || (month === 7 && day <= 22)) return "cancer";
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return "leo";
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return "virgo";
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return "libra";
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return "scorpio";
  return "sagittarius";
}

function createDisplayedSun(chartSun, date) {
  const conventionalKey = getConventionalSunSignKey(date);
  const conventionalProfile = SIGN_DATA[conventionalKey];
  const chartProfile = SIGN_DATA[chartSun.signKey];
  const differs = conventionalKey !== chartSun.signKey;

  return {
    ...chartSun,
    signKey: conventionalKey,
    sign: conventionalProfile.name,
    signSymbol: conventionalProfile.symbol,
    profile: conventionalProfile,
    displayDegree: differs ? "Sınır günü" : chartSun.degree,
    chartSignKey: chartSun.signKey,
    chartSign: chartProfile.name,
    chartSignSymbol: chartProfile.symbol,
    chartDegree: chartSun.degree,
    differsFromChart: differs
  };
}

function createCuspNote(displaySun) {
  if (displaySun.differsFromChart) {
    return `20 Ocak gibi sınır günlerinde farklı sistemler farklı sonuç gösterebilir. Kişilik profilinde yaygın tarih aralığına göre ${displaySun.sign} gösterildi; doğum haritasındaki teknik Güneş konumu ${displaySun.chartSign} ${displaySun.chartDegree} olarak ayrıca korunuyor.`;
  }

  const degree = ((displaySun.longitude % 30) + 30) % 30;
  if (degree <= 1.25 || degree >= 28.75) {
    return "Güneşin burç sınırına çok yakın. Bu nedenle farklı kaynaklarda bir önceki veya sonraki burçla karşılaşabilirsin.";
  }
  return null;
}

function normalizeNameLetters(value) {
  return String(value || "")
    .toLocaleUpperCase("tr-TR")
    .replaceAll("Ç", "C")
    .replaceAll("Ğ", "G")
    .replaceAll("İ", "I")
    .replaceAll("Ö", "O")
    .replaceAll("Ş", "S")
    .replaceAll("Ü", "U")
    .replace(/[^A-Z]/g, "");
}

function letterValue(letter) {
  return ((letter.charCodeAt(0) - 65) % 9) + 1;
}

function reduceNumber(value, preserveMaster = true) {
  let number = Math.abs(Number(value) || 0);
  while (number > 9 && !(preserveMaster && [11, 22, 33].includes(number))) {
    number = String(number).split("").reduce((sum, digit) => sum + Number(digit), 0);
  }
  return number || 1;
}

function sumLetters(letters, filterFn = () => true) {
  return [...letters].filter(filterFn).reduce((sum, letter) => sum + letterValue(letter), 0);
}

function numerologyItem(number) {
  const reduced = reduceNumber(number);
  return {
    number: reduced,
    title: NUMEROLOGY_MEANINGS[reduced]?.title || "Sembolik Sayı",
    text: NUMEROLOGY_MEANINGS[reduced]?.text || "Kişisel gelişim ve farkındalık teması."
  };
}

function createNumerology(name, date) {
  const letters = normalizeNameLetters(name);
  const vowels = new Set(["A", "E", "I", "O", "U"]);
  const dateDigits = `${date.day}${date.month}${date.year}`.split("").map(Number);
  const lifePath = numerologyItem(dateDigits.reduce((sum, number) => sum + number, 0));
  const birthday = numerologyItem(date.day);
  const expression = numerologyItem(sumLetters(letters));
  const soulUrge = numerologyItem(sumLetters(letters, (letter) => vowels.has(letter)));
  const personality = numerologyItem(sumLetters(letters, (letter) => !vowels.has(letter)));
  const currentYear = new Date().getFullYear();
  const personalYear = numerologyItem(date.day + date.month + String(currentYear).split("").reduce((sum, digit) => sum + Number(digit), 0));

  return {
    lifePath,
    birthday,
    expression,
    soulUrge,
    personality,
    personalYear,
    year: currentYear
  };
}

function createYildizname(name, motherName, date, time, profileSignKey) {
  const nameTotal = sumLetters(normalizeNameLetters(name));
  const motherTotal = sumLetters(normalizeNameLetters(motherName));
  const rawValue = nameTotal + motherTotal + date.day + date.month + reduceNumber(date.year) + time.hour + time.minute;
  const starNumber = reduceNumber(rawValue, false);
  const starTheme = YILDIZNAME_THEMES[starNumber];
  const weekdayIndex = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
  const weekday = WEEKDAY_RULERS[weekdayIndex];
  const signProfile = SIGN_DATA[profileSignKey];

  return {
    starNumber,
    starName: starTheme.name,
    starText: starTheme.text,
    birthDay: weekday.day,
    dayPlanet: weekday.planet,
    dayTheme: weekday.theme,
    signRuler: signProfile.ruler,
    focus: `${weekday.planet} günü doğumu ile ${signProfile.name} burcunun ${signProfile.ruler} yöneticisi birlikte değerlendirildiğinde; ${starTheme.text.toLocaleLowerCase("tr-TR")}`,
    motherNameUsed: Boolean(String(motherName || "").trim())
  };
}

function createCareerExamples(career) {
  const lower = career.toLocaleLowerCase("tr-TR");
  if (lower.includes("yazılım mimar")) return ["Backend mimarı", "Çözüm mimarı", "Teknik lider"];
  if (lower.includes("yazılım test")) return ["QA mühendisi", "Test otomasyon uzmanı", "Kalite analisti"];
  if (lower.includes("yazılım") || lower.includes("yapay zekâ")) return ["Backend geliştirici", "Veri/AI geliştiricisi", "Ürün mühendisi"];
  if (lower.includes("veri")) return ["Veri analisti", "BI uzmanı", "Raporlama uzmanı"];
  if (lower.includes("finans")) return ["Finans analisti", "Bütçe uzmanı", "Yatırım danışmanı"];
  if (lower.includes("mühendis")) return ["Proje mühendisi", "Sistem mühendisi", "Üretim planlama"];
  if (lower.includes("yönetim") || lower.includes("lider")) return ["Proje yöneticisi", "Operasyon yöneticisi", "Takım lideri"];
  if (lower.includes("tasarım") || lower.includes("reklam") || lower.includes("marka")) return ["UI/UX tasarımcısı", "Art direktör", "Marka uzmanı"];
  if (lower.includes("psikoloji") || lower.includes("sosyal hizmet")) return ["Psikolojik danışman", "Sosyal hizmet uzmanı", "İnsan odaklı araştırmacı"];
  if (lower.includes("hukuk") || lower.includes("diplomasi") || lower.includes("uluslararası")) return ["Hukuk danışmanı", "Dış ilişkiler uzmanı", "Kamu politikası analisti"];
  if (lower.includes("eğitim") || lower.includes("akademi") || lower.includes("koçluk")) return ["Eğitmen", "Akademik araştırmacı", "Kariyer koçu"];
  if (lower.includes("medya") || lower.includes("yayın") || lower.includes("çeviri") || lower.includes("editör")) return ["İçerik editörü", "Kurumsal iletişim uzmanı", "Çevirmen"];
  if (lower.includes("satış") || lower.includes("pazarlama") || lower.includes("halkla ilişkiler")) return ["Satış uzmanı", "Dijital pazarlama uzmanı", "Müşteri başarı yöneticisi"];
  if (lower.includes("araştır") || lower.includes("ar-ge") || lower.includes("bilim")) return ["Ar-Ge uzmanı", "Araştırma analisti", "Laboratuvar/proje uzmanı"];
  if (lower.includes("sağlık") || lower.includes("cerrahi") || lower.includes("beslenme")) return ["Sağlık uzmanı", "Beslenme danışmanı", "Klinik araştırma koordinatörü"];
  if (lower.includes("mimarlık") || lower.includes("gayrimenkul")) return ["Mimar", "İç mimar", "Gayrimenkul değerleme uzmanı"];
  if (lower.includes("gastronomi")) return ["Şef", "Ürün geliştirme uzmanı", "Gastronomi işletmecisi"];
  if (lower.includes("turizm")) return ["Turizm yöneticisi", "Seyahat danışmanı", "Etkinlik koordinatörü"];
  if (lower.includes("spor") || lower.includes("acil")) return ["Antrenör", "Acil durum koordinatörü", "Saha operasyon sorumlusu"];
  if (lower.includes("siber")) return ["Siber güvenlik analisti", "SOC uzmanı", "Adli bilişim uzmanı"];
  if (lower.includes("sanat") || lower.includes("müzik") || lower.includes("sinema")) return ["Yaratıcı yapımcı", "Müzisyen", "Görsel hikâye anlatıcısı"];
  return [`${career} uzmanı`, `${career} danışmanı`, `${career} proje sorumlusu`];
}

function createCareerDetails(profile) {
  return profile.careers.map((career, index) => {
    const strength = profile.strengths[index % profile.strengths.length];
    const keyword = profile.keywords[index % profile.keywords.length];
    const supportingTheme = strength.toLocaleLowerCase("tr-TR") === keyword.toLocaleLowerCase("tr-TR")
      ? profile.keywords[(index + 1) % profile.keywords.length]
      : keyword;

    return {
      field: career,
      examples: createCareerExamples(career),
      reason: `${strength} ve ${supportingTheme} yönün bu alanda avantaj sağlayabilir.`
    };
  });
}

function buildChart({ date, time, latitude, longitude }) {
  const origin = new Origin({
    year: date.year,
    month: date.month - 1,
    date: date.day,
    hour: time.hour,
    minute: time.minute,
    latitude,
    longitude
  });

  const horoscope = new Horoscope({
    origin,
    houseSystem: "placidus",
    zodiac: "tropical",
    aspectPoints: ["bodies", "angles"],
    aspectWithPoints: ["bodies", "angles"],
    aspectTypes: ["major"],
    customOrbs: {},
    language: "en"
  });

  const planets = horoscope.CelestialBodies.all
    .filter((body) => BODY_NAMES[body.key])
    .map(mapCelestialBody);

  const sun = planets.find((planet) => planet.key === "sun");
  const moon = planets.find((planet) => planet.key === "moon");
  const ascendant = mapAngle(horoscope.Ascendant);
  const midheaven = mapAngle(horoscope.Midheaven);

  const houses = horoscope.Houses.map((house) => ({
    id: house.id,
    signKey: house.Sign.key,
    sign: SIGN_DATA[house.Sign.key].name,
    signSymbol: SIGN_DATA[house.Sign.key].symbol,
    longitude: house.ChartPosition.StartPosition.Ecliptic.DecimalDegrees,
    degree: degreeInSign(house.ChartPosition.StartPosition.Ecliptic.DecimalDegrees),
    meaning: HOUSE_MEANINGS[house.id]
  }));

  const aspects = horoscope.Aspects.all
    .filter((aspect) => BODY_NAMES[aspect.point1Key] && BODY_NAMES[aspect.point2Key])
    .sort((a, b) => a.orb - b.orb)
    .slice(0, 12)
    .map((aspect) => ({
      point1Key: aspect.point1Key,
      point1: BODY_NAMES[aspect.point1Key][0],
      point2Key: aspect.point2Key,
      point2: BODY_NAMES[aspect.point2Key][0],
      type: aspect.aspectKey,
      typeName: ASPECT_NAMES[aspect.aspectKey] || aspect.label,
      orb: Number(aspect.orb.toFixed(2)),
      meaning: ASPECT_INTERPRETATIONS[aspect.aspectKey] || "Bu iki gösterge arasında dikkate değer bir bağlantı oluşturur."
    }));

  return {
    sun,
    moon,
    ascendant,
    midheaven,
    planets,
    houses,
    aspects
  };
}

async function calculatePerson(payload, requireGender = false, locationMode = "district") {
  const name = String(payload?.name || "").trim();
  if (!name) throw new Error("Ad soyad alanı boş bırakılamaz.");

  if (requireGender && !["female", "male", "other"].includes(payload.gender)) {
    throw new Error("Cinsiyet seçimi geçersiz.");
  }

  const date = parseDate(payload.birthDate);
  const time = parseTime(payload.birthTime);
  const province = findProvince(payload.provinceCode);

  if (!province) throw new Error("Geçerli bir il seç.");

  let district = "";
  let coordinates;

  if (locationMode === "province") {
    const fallback = PROVINCE_COORDINATES[normalizeCityCode(province.code)];
    if (!fallback) throw new Error("Seçilen il için koordinat bulunamadı.");

    coordinates = {
      latitude: fallback[0],
      longitude: fallback[1],
      source: "province-center"
    };
  } else {
    const districtList = getDistrictsByCityCode(province.code);
    if (!districtList.includes(payload.district)) throw new Error("Geçerli bir ilçe seç.");

    district = payload.district;
    coordinates = await geocodeDistrict(district, province.name, province.code);
  }

  const chart = buildChart({
    date,
    time,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude
  });
  const displaySun = createDisplayedSun(chart.sun, date);

  return {
    name,
    gender: payload.gender,
    motherName: String(payload.motherName || "").trim(),
    date,
    time,
    province,
    district,
    coordinates,
    chart,
    displaySun
  };
}

function getPlanet(chart, key) {
  return chart.planets.find((planet) => planet.key === key);
}

function signCompatibilityScore(signKeyA, signKeyB) {
  const indexA = SIGN_ORDER.indexOf(signKeyA);
  const indexB = SIGN_ORDER.indexOf(signKeyB);
  const distance = Math.min(Math.abs(indexA - indexB), 12 - Math.abs(indexA - indexB));
  const elementA = SIGN_DATA[signKeyA].element;
  const elementB = SIGN_DATA[signKeyB].element;
  const harmoniousPairs = new Set(["Ateş-Hava", "Hava-Ateş", "Toprak-Su", "Su-Toprak"]);
  let score = 62;

  if (signKeyA === signKeyB) score = 84;
  else if (elementA === elementB) score = 88;
  else if (harmoniousPairs.has(`${elementA}-${elementB}`)) score = 82;
  else score = 56;

  if (distance === 2) score += 7;
  if (distance === 4) score += 8;
  if (distance === 3) score -= 9;
  if (distance === 6) score += 1;
  if (distance === 5) score -= 4;

  return Math.max(35, Math.min(96, score));
}

function average(...numbers) {
  return Math.round(numbers.reduce((sum, number) => sum + number, 0) / numbers.length);
}

function createCompatibility(personA, personB) {
  const a = {
    sun: personA.displaySun,
    moon: personA.chart.moon,
    rising: personA.chart.ascendant,
    mercury: getPlanet(personA.chart, "mercury"),
    venus: getPlanet(personA.chart, "venus"),
    mars: getPlanet(personA.chart, "mars"),
    saturn: getPlanet(personA.chart, "saturn")
  };
  const b = {
    sun: personB.displaySun,
    moon: personB.chart.moon,
    rising: personB.chart.ascendant,
    mercury: getPlanet(personB.chart, "mercury"),
    venus: getPlanet(personB.chart, "venus"),
    mars: getPlanet(personB.chart, "mars"),
    saturn: getPlanet(personB.chart, "saturn")
  };

  const emotional = average(
    signCompatibilityScore(a.moon.signKey, b.moon.signKey),
    signCompatibilityScore(a.sun.signKey, b.moon.signKey),
    signCompatibilityScore(b.sun.signKey, a.moon.signKey)
  );
  const communication = signCompatibilityScore(a.mercury.signKey, b.mercury.signKey);
  const attraction = average(
    signCompatibilityScore(a.venus.signKey, b.mars.signKey),
    signCompatibilityScore(b.venus.signKey, a.mars.signKey),
    signCompatibilityScore(a.venus.signKey, b.venus.signKey)
  );
  const longTerm = average(
    signCompatibilityScore(a.sun.signKey, b.sun.signKey),
    signCompatibilityScore(a.rising.signKey, b.rising.signKey),
    signCompatibilityScore(a.saturn.signKey, b.sun.signKey),
    signCompatibilityScore(b.saturn.signKey, a.sun.signKey)
  );
  const dailyFlow = average(
    signCompatibilityScore(a.rising.signKey, b.rising.signKey),
    signCompatibilityScore(a.mars.signKey, b.mars.signKey)
  );

  const score = Math.round(
    emotional * 0.28 + communication * 0.18 + attraction * 0.24 + longTerm * 0.22 + dailyFlow * 0.08
  );

  const breakdown = [
    { key: "emotional", title: "Duygusal Uyum", score: emotional, text: "Ay burçları ve Güneş–Ay bağlantıları üzerinden güven ve anlaşılma hissi." },
    { key: "communication", title: "İletişim", score: communication, text: "Merkür burçları üzerinden düşünme ve konuşma ritmi." },
    { key: "attraction", title: "Çekim ve Romantizm", score: attraction, text: "Venüs–Mars yerleşimleri üzerinden sevgi dili, arzu ve kimya." },
    { key: "longTerm", title: "Uzun Vadeli Potansiyel", score: longTerm, text: "Güneş, yükselen ve Satürn göstergeleri üzerinden dayanıklılık." },
    { key: "dailyFlow", title: "Günlük Akış", score: dailyFlow, text: "Birlikte hareket etme, tempo ve alışkanlıklara uyum." }
  ];

  const strengths = breakdown
    .filter((item) => item.score >= 74)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map((item) => `${item.title}: ${item.text}`);

  const challenges = breakdown
    .filter((item) => item.score < 66)
    .sort((x, y) => x.score - y.score)
    .slice(0, 3)
    .map((item) => `${item.title}: farklı ihtiyaçları açıkça konuşmak ve ortak ritim kurmak daha fazla emek isteyebilir.`);

  const level = score >= 84 ? "Çok güçlü uyum"
    : score >= 74 ? "Güçlü ve geliştirilebilir uyum"
      : score >= 64 ? "Dengeli fakat emek isteyen uyum"
        : "Farklılıkları yönetmeyi gerektiren uyum";

  return {
    score,
    level,
    summary: `${personA.name} ve ${personB.name} arasında en güçlü tema ${breakdown.sort((x, y) => y.score - x.score)[0].title.toLocaleLowerCase("tr-TR")} alanında görünüyor. Bu puan kesin bir ilişki sonucu değil; iki haritadaki temel göstergelerin sembolik karşılaştırmasıdır.`,
    breakdown,
    strengths: strengths.length ? strengths : ["Farklılıklar doğru yönetildiğinde birbirinizi yeni bakış açılarına açabilirsiniz."],
    challenges: challenges.length ? challenges : ["Belirgin bir düşük alan görünmüyor; yine de beklentileri açık konuşmak ilişkiyi güçlendirir."],
    placements: {
      personA: {
        name: personA.name,
        sun: a.sun,
        moon: a.moon,
        rising: a.rising,
        venus: a.venus,
        mars: a.mars
      },
      personB: {
        name: personB.name,
        sun: b.sun,
        moon: b.moon,
        rising: b.rising,
        venus: b.venus,
        mars: b.mars
      }
    }
  };
}

app.get("/api/locations/provinces", (req, res) => {
  res.json({
    provinces: [...cityList].sort((a, b) => a.name.localeCompare(b.name, "tr"))
  });
});

app.get("/api/locations/provinces/:code/districts", (req, res) => {
  const code = normalizeCityCode(req.params.code);
  const province = findProvince(code);

  if (!province) {
    return res.status(404).json({ error: "İl bulunamadı." });
  }

  const districts = getDistrictsByCityCode(code)
    .sort((a, b) => a.localeCompare(b, "tr"));

  return res.json({ province, districts });
});

app.post("/api/calculate", async (req, res) => {
  try {
    const person = await calculatePerson(req.body, true, "district");
    const { chart, displaySun } = person;
    const moonProfile = SIGN_DATA[chart.moon.signKey];
    const risingProfile = SIGN_DATA[chart.ascendant.signKey];
    const dominance = createDominance(displaySun, chart.moon, chart.ascendant, chart.planets);

    res.json({
      name: person.name,
      gender: person.gender,
      birth: {
        date: person.date.display,
        time: person.time.display,
        province: person.province.name,
        district: person.district,
        latitude: Number(person.coordinates.latitude.toFixed(5)),
        longitude: Number(person.coordinates.longitude.toFixed(5)),
        coordinateSource: person.coordinates.source
      },
      bigThree: {
        sun: displaySun,
        moon: { ...chart.moon, profile: moonProfile, displayDegree: chart.moon.degree },
        rising: { ...chart.ascendant, profile: risingProfile, displayDegree: chart.ascendant.degree }
      },
      midheaven: chart.midheaven,
      dominance,
      dailyHoroscope: createDailyHoroscope(displaySun.signKey),
      numerology: createNumerology(person.name, person.date),
      yildizname: createYildizname(person.name, person.motherName, person.date, person.time, displaySun.signKey),
      careerDetails: createCareerDetails(displaySun.profile),
      chart: {
        ascendantLongitude: chart.ascendant.longitude,
        planets: chart.planets,
        houses: chart.houses,
        aspects: chart.aspects
      },
      cuspNote: createCuspNote(displaySun),
      roleExplanations: [
        { symbol: "☉", title: "Güneş Burcu", text: "Temel kimliğini, iradeni, yaşam enerjini ve kendini gerçekleştirme biçimini anlatır.", question: "Ben kimim ve ne olmak istiyorum?" },
        { symbol: "☽", title: "Ay Burcu", text: "Duygusal ihtiyaçlarını, iç dünyanı, güven arayışını ve otomatik tepkilerini anlatır.", question: "Kendimi güvende hissetmek için neye ihtiyacım var?" },
        { symbol: "ASC", title: "Yükselen Burç", text: "İlk izlenimini, dışarıdan görünen tavrını ve hayata yaklaşım biçimini anlatır.", question: "Hayata nasıl başlıyor ve dışarıdan nasıl görünüyorum?" },
        { symbol: "☿", title: "Merkür", text: "Düşünme, öğrenme ve iletişim kurma biçimini gösterir.", question: "Bilgiyi nasıl işler ve nasıl anlatırım?" },
        { symbol: "♀", title: "Venüs", text: "Sevgi dilini, ilişkilerde beklentilerini, zevklerini ve estetik anlayışını gösterir.", question: "Nasıl sever ve neyi değerli bulurum?" },
        { symbol: "♂", title: "Mars", text: "Harekete geçme, mücadele etme, öfke ve motivasyon biçimini gösterir.", question: "Ne için savaşır ve nasıl harekete geçerim?" },
        { symbol: "MC", title: "Tepe Noktası", text: "Kariyer yönünü, toplum önündeki hedeflerini ve görünür başarı alanını anlatır.", question: "Toplumda hangi iz bırakmak istiyorum?" }
      ]
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: error.message || "Hesaplama sırasında bir hata oluştu." });
  }
});

app.post("/api/compatibility", async (req, res) => {
  try {
    const [personA, personB] = await Promise.all([
      calculatePerson(req.body?.personA || {}, false, "province"),
      calculatePerson(req.body?.personB || {}, false, "province")
    ]);

    res.json(createCompatibility(personA, personB));
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: error.message || "İlişki uyumu hesaplanamadı." });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Sayfa bulunamadı." });
});

app.listen(PORT, () => {
  console.log(`AstroNaz v3.2 hazır: http://localhost:${PORT}`);
});
