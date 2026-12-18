# Çalışma günlüğü

Bu dosya, projeyi devralan kişinin veya yapay zeka asistanının yapılan işleri ve kalan adımları anlaması içindir. Çalışmaya başlamadan önce `AGENTS.md` dosyasını okuyun.

## 2026-11-13 — Projenin alınması ve çalışma kurallarının kaydı

- `https://github.com/Barand1500/qr-menu.git` deposu doğrudan mevcut `qr-menu` klasörüne klonlandı.
- Başlangıç dalı: `main`. Klonlama sırasında son commit: `b8bfd10` (`yeni tema fix 7`).
- README, paket tanımları, frontend yönlendirmeleri, backend uygulama giriş yapısı, API yardımcısı, Prisma şemasının başlangıcı ve fikir defteri incelendi. Bu, ilk yapısal incelemedir; tüm kodların veya akışların doğrulandığı anlamına gelmez.
- Temel yapı: `frontend/` React + TypeScript + Vite + Tailwind; `backend/` Express + Prisma + MySQL; `electron/` masaüstü sarmalayıcısı.
- Kullanıcının sadelik, tıklama sayısını azaltma, kod temizliği, çalışan işlevleri koruma, mobil öncelik, klasör düzeni ve kontrollü teslim kuralları `AGENTS.md` dosyasına kaydedildi.
- Uygulama kodu değiştirilmedi. Bağımlılıklar henüz kurulmadı; uygulama çalıştırılmadı; derleme ve çalışma zamanı kontrolleri yapılmadı.
- Bu belge değişikliğinde dosyaların içeriği ve Git farkları kontrol edildi. Commit, push ve deploy yapılmadı; bunları kullanıcı gerçekleştirecek.
- Sonraki geliştirme işi henüz belirlenmedi.

## 2026-11-13 — Sayfa incelemeleri ve gruplarda hızlı görsel yükleme

- Kullanıcının çalışma sırası: önce sayfaları tek tek ele alacağız; mobil tasarım çalışması en son yapılacak.
- Özet sayfası için mevcut düzeni koruma yönünde görüş paylaşıldı; kod değiştirilmedi. Öneri olarak ürün durum başlıklarının sadeleştirilmesi ve bugün ifadesiyle son 30 günlük verinin uyuşmazlığı belirtildi; bunlar henüz uygulanmadı.
- Gruplar listesinde görsele veya görseli olmayan grubun yer tutucusuna çift tıklayınca doğrudan sistem dosya seçicisi açılır. Seçilen görsel mevcut yükleme API'siyle hemen kaydedilir; ayrıca kaydet düğmesine basılmaz.
- Satırın diğer bilgi alanlarına çift tıklama grup düzenleme penceresini açar. Ürün sayısı ve işlem butonlarının kendi davranışları korunur. Sıralama ve ana grup seçme modlarında görsel yükleme açılmaz.
- Yüklenme göstergesi, başarı/hata bildirimi ve 5 MB/görsel türü kontrolü eklendi. İptal edildiğinde istek atılmaz; yükleme başarısızsa önceki görsel kalır.
- Görsel yükleme ortak API yardımcısına taşındı; oturum tokenı ve HTTP hata kontrolü de kullanılır. Aynı yardımcı mevcut grup düzenleme akışında da kullanılır ve kaydetme hatası kullanıcıya gösterilir.
- Değişen uygulama dosyası: `frontend/src/pages/admin/GroupsPage.tsx`. Backend veya veritabanı değiştirilmedi.
- Doğrulama: frontend bağımlılıkları `npm ci` ile kuruldu; `npm run build --prefix frontend` başarılı. Vite büyük paket boyutu uyarısı verdi.
- Gerçek bileşenlerin JSDOM üzerinde, taklit API yanıtlarıyla çalıştırıldığı geçici kontroller başarılı: görsele çift tıklamanın düzenleme penceresinden ayrılması, normal satır düzenleme, görseli olmayan alt grup, klavye erişimi, otomatik yükleme, sessionStorage tokenı, yükleme göstergesi, başarı, sunucu hatasında eski görseli koruma, geçersiz/büyük dosya, iptal, sıralama modu ve ana grup seçimi. Test araçları `frontend/node_modules/.qr-check/` altında, Git dışında tutulur.
- Sınırlama: gerçek backend/MySQL ile uçtan uca ve canlı tarayıcıda görsel kontrol yapılmadı. Mobil düzenleme yapılmadı.
- Commit, push ve deploy yapılmadı; kullanıcı gerçekleştirecek.

## 2026-11-13 — Ürünlerde hızlı ek görsel ve galeri önizlemesi

- Ürün listesindeki görsele çift tıklama doğrudan dosya seçiciyi açar; seçilen görseller otomatik olarak mevcut listenin sonuna eklenir. Mevcut kapak ve görsel sırası korunur. Görseli olmayan üründe ilk yüklenen fotoğraf kapak olur.
- Birden fazla fotoğrafı olan ürünlerde küçük bir fotoğraf sayısı rozeti gösterilir. Görselin üzerine gelince fotoğraflar yan yana kartlar halinde açılır; ilk kart Kapak olarak belirtilir. Çok sayıda fotoğraf yatay kaydırılabilir.
- Galeri tablonun taşma alanından bağımsız gösterilir; ekran kenarlarına göre konumlanır. Fareyle galerinin üzerine geçildiğinde açık kalır, ayrılınca kapanır. Klavyeden odakla önizleme ve Enter/boşluk ile dosya seçimi desteklenir.
- Ürünün diğer bilgi alanlarına çift tıklama düzenleme penceresini açmaya devam eder. Görsel yüklenirken düzenleme açılması engellenir; böylece eski görsel listesiyle düzenleme yapılmaz.
- Hızlı yüklemede tek seferde 12 dosya ve dosya başına 5 MB sınırı, yükleme göstergesi, başarı/hata bildirimi eklendi. Hata veya iptalde mevcut fotoğraflar korunur.
- Görsel hücresi ayrı `frontend/src/components/admin/ProductImageCell.tsx` bileşenine alındı. `ProductsPage.tsx` mevcut ekleme API'sini ortak API yardımcısıyla kullanır; sessionStorage tokenı da desteklenir. Backend ve veritabanı değiştirilmedi.
- Doğrulama: frontend TypeScript ve üretim derlemesi başarılı; Vite mevcut büyük paket boyutu uyarısını verdi. Gerçek sayfa bileşenini taklit API ile çalıştıran JSDOM kontrolleri başarılı: çift tıklama ayrımı, düzenleme, tek/çok görsel önizlemesi, tablo dışında galeri, ekran kenarı konumlama, galeriye geçiş/kapanma, çoklu ekleme ve kapak/sıra korunması, yükleme göstergesi, oturum tokenı, sunucu hatası, geçersiz/büyük/fazla dosya, iptal ve ilk fotoğraf yükleme.
- Geçici kontrol dosyası `frontend/node_modules/.qr-check/products-test.mjs` altında Git dışında tutulur. Gerçek backend/MySQL ve canlı tarayıcıda görsel kontrol yapılmadı. Mobil tasarım çalışması hâlâ en sona bırakılmıştır.
- Commit, push ve deploy yapılmadı; kullanıcı gerçekleştirecek.

## 2026-11-13 — Vitrin hikaye açıklamasının genişliği

- Mobil Hikayeler sekmesindeki açıklamaya verilen `max-w-2xl` (42 rem) sınırı, geniş ekranda boş alan olmasına rağmen son sözcüğü alt satıra düşürüyordu.
- `frontend/src/pages/admin/ShowcasePage.tsx` içinde yalnızca bu açıklamanın genişliği düzeltildi: metin Yeni Hikaye butonundan kalan alanı kullanır. Dar alanda doğal satır kaydırma korunur.
- Sayfanın diğer alanlarına ve işlevlerine dokunulmadı. Canlı tarayıcıda görsel kontrol yapılmadı.
- Doğrulama: frontend TypeScript ve üretim derlemesi başarılı; Git fark kontrolü temiz. Vite mevcut büyük paket boyutu uyarısını verdi. Commit, push ve deploy yapılmadı.

## 2026-11-13 — Toplu çeviri sayfasının yeniden tasarlanması

- Kullanıcının isteği: mevcut çeviri işlevlerini koruyarak daha sade, minimal ve özgün bir masaüstü tasarımı oluşturmak.
- Yeni düzen: solda hedef diller, sağda ince kategori sekmeleri ve doğrudan seçilebilen metin listesi. Önceki ayrı seçim penceresi ve dört büyük istatistik kartı kaldırıldı; seçim ve çeviri tek çalışma alanında toplandı.
- Tek ana çeviri düğmesi seçime göre tümünü veya seçilenleri çevirir. Kategori bazında toplu seçim, tümünü seçme ve seçimi temizleme desteklenir. Seçili alan sayısı tüm kategorileri kapsar.
- Başarılı sonuçların otomatik kaydı korundu. Kısmi veya hatalı sonuçlarda kaynak metin ve düzenlenebilir çeviri yan yana gösterilir; yalnızca dolu ve hatasız alanlar kaydedilir. Sonuç paneline otomatik kaydırma ve klavye odağı eklendi.
- Kayıt isteği başarısız olursa hazırlanmış çeviriler korunur ve tekrar kaydedilebilir. Hızlı dil değişikliklerinde eski API yanıtlarının yeni dili ezmesi önlendi; hatalı eksik-alan isteği için yeniden deneme görünümü eklendi.
- Tarayıcı alert pencereleri yerine sayfa içi bildirimler, yüzdesi ölçülmeyen ilerleme animasyonu yerine açık işlem durumu kullanıldı. İşlem sürerken çalışma alanı etkileşime kapatılır; eşzamanlı tekrar istekleri engellenir.
- Dil Paketi kilidi, kodla etkinleştirme ve ayarlardan dil yönetimi bağlantıları korundu. Kilitli ve boş durumlar da yeni görünüme uyarlandı.
- Sayfa stilleri `frontend/src/pages/admin/bulk-translate.css` içine alındı; yalnızca eski toplu çeviri sayfasının artık kullanılmayan stilleri `frontend/src/index.css` içinden temizlendi. Backend/API ve veritabanı şeması değiştirilmedi.
- Doğrulama: TypeScript ve üretim derlemesi başarılı; Vite mevcut büyük paket boyutu uyarısını verdi. Yerel Chrome/Playwright ile gerçek sayfa bileşeni, taklit API ve basitleştirilmiş yönetim çerçevesi içinde sınandı; açık/koyu tema ve sonuç ekran görüntüleri görsel olarak incelendi.
- Tarayıcı kontrolleri başarılı: kategori/alan seçimi, kısmi seçim işareti, tümünü ve seçilenleri çevirme, otomatik kaydetme, kısmi sonuçları düzenleyip kaydetme, başarısız kayıtta çeviriyi koruma ve yeniden deneme, çeviri servisi hatası, eksik-alan isteğini tekrar deneme, dil değiştirme yarışı, aktif hedef dil olmaması, kilitli paket ve aktivasyon penceresi. Tarayıcı çalışma zamanı hatası görülmedi.
- Geçici fixture, test ve görseller `frontend/node_modules/.qr-check/bulk-*` altında Git dışında tutulur. Gerçek çeviri servisine veya veritabanına istek gönderilmedi; canlı sunucuda uçtan uca doğrulama yapılmadı. Mobil için temel taşma koruması var; ayrıntılı mobil tasarım incelemesi kullanıcının istediği gibi sona bırakılmıştır.
- Commit, push ve deploy yapılmadı; kullanıcı gerçekleştirecek.

## 2026-11-13 — Eski tema bağlantılarını gizleme ve yeni tasarım önerileri

- Kullanıcı yeni tek karşılama ve tek menü tasarımıyla ilerlemek istiyor. Yeni tasarımlar için tema seçimi veya tema ayarı ekranı eklenmeyecek. Bu aşamada yalnızca öneriler hazırlanması istendi; yeni müşteri ekranları henüz uygulanmadı veya seçilmedi.
- `AdminLayout.tsx` içinde Başlangıç Ayarları altındaki Karşılama Ekranı ve Menü Ekranı bağlantıları gizlendi; Oyun Ekranı korunuyor. Masaüstü ve mobil gezinme aynı listeyi kullanır.
- Ortak `SHOW_LEGACY_THEME_SETTINGS = false` sabiti `frontend/src/lib/adminThemeSettings.ts` dosyasına eklendi. Eski tema sayfalarının kodları, rotaları, kayıtlı ayarlar ve mevcut müşteri menüsü korunuyor; yalnızca gezinme görünürlüğü değişti.
- Yönetim turu gizli sayfalara yönlendirmeyecek şekilde aynı sabite bağlandı; Başlangıç Ayarları açıklaması Oyun Ekranı'na uyarlandı.
- Yerleşik image_gen aracıyla altı farklı görsel yön hazırlandı: Sofra, Avlu, Sahne, Atlas, Gece ve İz. Her yönde ayrı karşılama ve menü önerisi var; her görsel masaüstü ve telefon yerleşimlerini birlikte gösteriyor. Toplam 12 PNG üretildi ve görsel olarak incelendi.
- Teslim klasörü: `docs/design-proposals/2026-11-13/`. `index.html` yerel inceleme galerisi, `README.md` karşılaştırma ve uygulama ilkeleri, `prompts.json` kullanılan üretim istemleridir. Bunlar uygulama ekranları veya yayınlanmış bir site değildir; uygulama paketine eklenmez.
- Görsellerdeki ZEEN adı, ürünler, masa numarası ve fiyatlar örnektir. Seçilecek tasarım gerçek metin, gerçek işletme verisi ve mevcut işlevlerle uygulanacak; görsel taslaklar tek başına tüm cihazlarda çalışmanın doğrulaması değildir. Cihaz ve erişilebilirlik kontrolleri öneri README'sinde belirtilmiştir.
- Doğrulama: frontend TypeScript ve üretim derlemesi başarılı; Vite mevcut büyük paket boyutu uyarısını verdi. İzole gezinme kontrolünde yalnızca Oyun Ekranı'nın kaldığı, diğer gezinme gruplarının ve eski sayfa/rotaların korunduğu, turun gizli sayfaları atladığı doğrulandı.
- Yerel Chrome kontrolünde 12 yüksek çözünürlüklü PNG, 12 ayrı kayıtlı istem, altı eşleşmiş galeri bölümü ve görsellerin tam boy bağlantıları doğrulandı. Galeri 1440 px ve 390 px genişliklerde yatay taşma olmadan açıldı. Geçici testler `frontend/node_modules/.qr-check/` altında Git dışında tutulur. Canlı sunucu/deploy kontrolü yapılmadı.
- Sonraki adım: kullanıcının görsel yön seçimi; ardından tek karşılama ve menünün uygulanması. Commit, push ve deploy yapılmadı; kullanıcı gerçekleştirecek.

## 2026-11-13 — Sofra'nın uygulanması ve doğrudan görsel düzenleme

- Kullanıcı Sofra tasarımını seçti ve uygulamayı istedi. Önceki yalnızca öneri aşaması bitti. Tema Ayarları adlı, önizlemedeki yazıya/fotoğrafa tıklanarak düzenlenen ve son Kaydet işlemiyle yayınlanan bir ekran ayrıca istendi. Bu iş için mobil tasarım açıkça önceliklendirildi.
- Başlangıç Ayarları altında Oyun Ekranı korundu; yanına Tema Ayarları eklendi. Yardım turu güncellendi. Eski karşılama/menü ayar URL'leri yeni editöre yönlenir; eski eklenti tema kartları gizlidir. Eski kaynak kodları ve kayıtlar silinmedi.
- Karşılama ve müşteri menüsü tek Sofra görünümüne bağlandı: krem/bordo, serif tipografi, özgün kahvaltı fotoğrafı, editoryal masaüstü düzeni ve telefon için ayrı kategori/ürün yerleşimi. Ürün detayı mevcut seçenek/galeri/sepet bileşenleri korunarak Sofra'ya uyarlandı.
- Karşılama tek düğmeyle menüye açılır; beslenme tercihi isteğe bağlıdır. Hikâyeler ve vitrin duyuruları telefonda kompakt tutulur. Arama, kategori/alt grup, tükenmiş ürün, para birimi, ürün seçenekleri, sepet, masaya iletme/garson isteği, profil, sosyal/hakkında, oyunlar, mevcut asistan ve QR/konum/bakım/masa kodu kapıları korunur.
- Yeni editör gerçek Sofra bileşenlerini kullanır. Telefon/masaüstü iframe önizlemesi, dil bazlı metinler, doğrudan işletme adı düzenleme, isteğe bağlı saatler, ayrı karşılama/menü fotoğrafları, değişikliği geri alma ve kaydedilmemiş değişiklik uyarısı vardır. Yazarken imleç korunur ve Kaydet hemen etkinleşir.
- Taslaklar müşteriye yansımaz. Dosyalar son kayıtta yüklenir; config kaydı başarılı olmadan yayındaki fotoğraf/metin değişmez. Kayıt hatasında taslak korunur. Başka oturumun değişikliğinin üzerine yazılmasını önleyen karşılaştırmalı kayıt vardır.
- Kalıcı veri mevcut Setting tablosunda işletmeye özel `sofra_theme_v1` olarak saklanır. Yönetim API'si yalnızca gerçek oturumdaki yöneticilere açıktır. Görseller 5 MB PNG/JPG/WebP ile sınırlı ve dosya imzası doğrulanır. Yeni tablo/migration gerekmez.
- Ortak saf şema `backend/src/lib/sofra-config.ts` dosyasındadır; frontend `lib/sofra.ts` üzerinden kullanır. Şemada sunucu bağımlılığı veya gizli veri yoktur. Eski karşılama alt metinleri, yeni editörde açıkça değiştirilene kadar başlangıç verisi olarak korunur.
- Ürün, kategori, arama ve önerilen ürün isteklerinde hata/tekrar deneme ve eski yanıtları yok sayma korumaları eklendi. Dokunma hedefleri ve açık zemin üzerindeki profil/servis kontrastı kontrol edildi.
- Yerleşik image_gen ile bu iş için yeni fotoğraf üretildi; piksel içeriği değiştirilmeden 1536×1024 WebP'ye kodlandı (433660 bayt). Dosya: `frontend/public/sofra/breakfast.webp`. İstem ve uygulama notları `docs/sofra/` altında, gerçek bileşenlerden alınmış örnek verili önizlemelerle saklanır.
- Kalıcı API testi `backend/tests/theme-settings.test.mjs`; komut `npm run test:sofra --prefix backend`. Gerçek Express/JWT middleware'i ve bellek içi Prisma taklidiyle yetki, işletme izolasyonu, kalıcı config okuma/yazma, eşzamanlı kayıt, geçersiz veri ve aşamalı görsel yayını kontrolleri başarılı.
- Son frontend ve backend TypeScript/üretim derlemeleri başarılı. Gerçek bileşenlerin yerel Chrome testleri başarılı: editörde karakter karakter yazma ve doğrudan kaydetme, yenilemede kayıt, hatada taslak, fotoğraf yayını, tercih penceresi/Escape, QR masa/grup/kampanya, kategori/alt grup, arama, stok, sepet, seçenek fiyatı, siparişin doğru masaya/fiyatla iletilmesi, oyunlar ve hata sonrası tekrar deneme. Tarayıcı çalışma zamanı hatası görülmedi.
- Karşılama/menü 320, 375, 390, 430, 768, 1440 px genişliklerde; uzun Türkçe, Arapça/RTL ve eksik görselle sınandı. Yerel geçici tarayıcı harness'i `frontend/node_modules/.qr-check/sofra-*` altında Git dışında tutulur. Vite'ın mevcut büyük paket boyutu uyarısı sürer. Fiziksel telefonlar ve canlı MySQL/sunucu üzerinde uçtan uca doğrulama yapılmadı.
- Frontend ve backend birlikte deploy edilmelidir. Commit, push ve deploy yapılmadı; kullanıcı gerçekleştirecek.
- Son görsel kontrolde yükleme/bağlantı hatası ekranları da Sofra'nın nötr görünümüne uyarlandı; müşteriye gösterilen geliştirme komutları kaldırıldı. Son frontend derlemesi ve tüm tarayıcı kontrolleri bu düzeltmelerden sonra tekrar başarılı oldu.

## 2026-11-13 — Sofra geri bildirimleri, alt paneller ve mobil düzeltmeler

- Kullanıcının görseller üzerinden istediği düzeltmeler uygulandı. Tema Ayarları'ndaki “Yazıya tıkla, düzenle…” açıklaması ve kullanılmayan stilleri kaldırıldı.
- Öneri ve şikâyet kutuları ortak `SofraFeedbackSheet.tsx` bileşenine taşındı. Maskot, konuşma balonu, parçacık ve cam görünümü yerine krem/bordo, düz alanlar ve sade yıldız puanı kullanılıyor. Zorunlu alanlar, isteğe bağlı iletişim bilgileri ve mevcut API uçları korundu; gönderim hatasında girilen metin korunuyor ve tekrar gönderilebiliyor.
- Ne yesem? aynı görsel dile ve ortak `SofraSheet.tsx` alt paneline taşındı. Maskot kaldırıldı; üç soruluk öneri akışı ve ürün bağlantıları korundu. Başarısız öneri isteği boş sonuçtan ayrılıyor; kapatılmış oturumun eski yanıtı yeni oturumu ezmiyor.
- Sepet masaüstünde de ekranın altından açılır ve kapanır. Diğer paneli sağdaki koyu çekmece yerine Sofra renklerinde alt paneldir. Oyun, giriş/profil ve beslenme pencereleri de aşağıdan açılır. Escape, odak geri dönüşü, sepet/ortak panel/Diğer içinde klavye odağı ve hareket azaltma tercihi desteklenir. İç içe masa kodu penceresinin klavye yönetimi korunur.
- Garson çağır düğmesinin kenarlık, dolgu ve gölgesi sadeleştirildi; doğrudan garson isteği işlevi korunur. Masaüstü kategori sütunu genişletildi; sıra numarası daralmaz, uzun adlar kelime aralarından bölünür. Mobilde restoran adı tam satır kullanır; dil, masa ve profil araçları ikinci satıra yerleşir.
- Mobil hikâyeler tam genişliğe çıkarıldı; aynı alandaki web bannerları telefonda gizlendi. Masaüstündeki bannerlar korunur.
- Dil bayrakları dış CDN yerine projedeki 34 yerel SVG'den yüklenir. `frontend/public/flags/LICENSE.txt` flag-icons MIT lisansını içerir. Menü başlığındaki eksik bayrak eklendi; bilinmeyen/yüklenemeyen görsel için küre simgesi vardır.
- Yuvarlak SOFRA rozeti ve varsayılan Şefin Yıldızı başlığı önizlemeden doğrudan düzenlenebilir. Ortak şemaya dil bazında `sealText` ve `picksLabel` eklendi; eski kayıtlara varsayılanlar uygulanır. Yeni tablo/migration yoktur; frontend ve backend birlikte deploy edilmelidir.
- Doğrulama: son frontend/backend derlemeleri, `npm run test:sofra --prefix backend` ve fark/boşluk kontrolü başarılı. Kalıcı API testine rozet/başlık kaydı doğrulaması eklendi. Vite'ın mevcut büyük paket uyarısı sürer.
- Gerçek bileşenlerle yerel Chrome/Playwright kontrolü başarılı: 320–1440 px, uzun Türkçe ve Arapça/RTL, yerel bayrakların yüklenmesi, hikâye genişliği/banner gizleme, kategori kırılması, rozet/başlık düzenleme-kaydetme-yenileme, öneri/şikâyet doğrulama-gönderme-hata-tekrar deneme, asistan hata/sonuç akışı, PC'de Diğer/sepet/oyun/giriş panelinin alt kenara oturması ve Escape. Önceki sepet/seçenek fiyatı/masa-grup-kampanya/arama/hata sonrası tekrar deneme kontrolleri de başarılı; tarayıcı çalışma zamanı hatası görülmedi.
- Ekran görüntüleri ve mimari notlar `docs/sofra/` içinde güncellendi. Geçici test harness'i `frontend/node_modules/.qr-check/sofra-*` altında Git dışındadır. Zen tarayıcısı, fiziksel telefon ve canlı sunucu/MySQL üzerinde doğrudan test yapılmadı. Commit, push ve deploy yapılmadı; kullanıcı gerçekleştirecek.

## 2026-11-13 — Sofra hizalama, arama odağı ve Hakkımızda düzeltmeleri

- Kullanıcının yeni ekran görüntülerindeki sorunlar giderildi. Karşılama ve menüde 1800 px azami genişlik kaldırıldı; geniş ekranda dış kenarlarda farklı renkli boşluk kalmaz. İçerik için mevcut iç kenar payları korunur.
- Masaüstündeki Ne yesem? düğmesinin merkezi alt araç çubuğunun üst çizgisine hizalandı. Araç çubuğunun yüksekliği ve düğme konumu ortak CSS değişkenine bağlandı; güvenli alan payı hesaba katılır. Mobil asistan konumu korunur.
- Arama input'unda genel `:focus-visible` kuralının oluşturduğu iç dikdörtgen çerçeve engellendi. Klavye odağı kapsayıcının tek yuvarlak bordo kenarlığından anlaşılır.
- Mobil aktif kategori alt çizgisini kısaltan masaüstü kuralı yalnızca 768 px ve üstüne sınırlandı; telefonda çizgi kategori başlığının tamamını kaplar.
- Garson yolda oyun önerisi Sofra renklerine uyarlandı: okunaklı bordo başlık, krem zemin, sade kartlar. Eski parlayan/yanıp sönen animasyonlar bu alan için kapatıldı; oyun bağlantıları ve çağrı akışı korundu.
- Hakkımızda sayfasının büyük bordo Menüyе dön düğmesi, solda ok bulunan 44 px dokunma hedefli sade metin düğmesine dönüştü. Kapakla arasına boşluk eklendi; mobil/masaüstü görünüm ve menüye dönüş doğrulandı.
- Doğrulama: frontend TypeScript/üretim derlemesi ve `git diff --check` başarılı; mevcut büyük paket uyarısı sürüyor. Yerel Chrome'da 1920/2560 px tam genişlik, düğmenin çizgiyle merkez hizası, 320/390/1440 px arama odağı, mobil alt çizgi, gerçek garson çağrısından açılan oyun önerisi, kapaklı/kartlı Hakkımızda ve dönüş akışı sınandı. Önceki Sofra editör/sepet/masa/arama/hata/alt panel kontrolleri de başarılı; çalışma zamanı hatası görülmedi.
- `docs/sofra/` notları ve dört yeni örnek ekran görüntüsü eklendi. Geçici kontrol `frontend/node_modules/.qr-check/sofra-refinements.mjs` içinde, önceki kapsamlı harness ile birlikte Git dışında durur. Backend/API değişmedi. Fiziksel telefon, Zen ve canlı sunucu üzerinde doğrudan kontrol yapılmadı. Commit/push/deploy kullanıcıya bırakıldı.

## 2026-11-13 — Müşteriler tasarımı ve Eklentiler bağlantısını gizleme

- Yönetim/Müşteriler daha ferah liste/kart düzenine taşındı. Müşteri listesi ve puan ödülleri ayrı sekmelere alındı; müşteri seçimi ve düzenleme taslakları sekmeler arasında korunur. Üstte doğrudan QR okut ve Kod ile aç işlemleri vardır. İstatistikler, işlem başlıkları ve giriş alanları büyütüldü; dar ekranda kart ve formlar sayfa akışında görünür.
- Kod/QR penceresi yönetim temasına uygun sade mavi/açık-koyu görünüme taşındı. Eski yeşil stiller `menu-customer.css` dosyasından kaldırılarak bileşenin yanındaki `customer-unlock.css` içine düzenlendi. Portal ile pencere ve arka plan tam ekrana taşınır; sayfa animasyonları pencereyi içerik alanına hapsetmez.
- Kod girişi, yapıştırma ve QR doğrulama korunur. Escape, odak sınırı/geri dönüşü ve kaydırma kilidi eklendi. İşlem sürerken tekrar gönderim/sekme değiştirme engellenir; kapatılmış pencerenin eski yanıtı yeni müşteri açmaz. QR/kamera desteği yoksa kod girişine geçilir. Müşteri erişim kodu ve süre kuralları değiştirilmedi.
- Kullanıcının ek isteğiyle yan menünün altındaki Eklentiler bağlantısı gizlendi. Sayfa/rota/kodlar korunur; `SHOW_EXTENSIONS_ENTRY = false` bağlantı ve yardım turu görünürlüğünü birlikte yönetir. Yardım/Bakım/Asistan düğmeleri otomatik eşit genişlikli üç sütunda gösterilir; masaüstü ve mobil aynı yan menüyü kullanır.
- Doğrulama: frontend TypeScript/üretim derlemesi ve fark/boşluk kontrolü başarılı. Vite'ın mevcut büyük paket uyarısı sürer. Yerel Chrome'da gerçek bileşen/taklit API ile arama, borçlu filtresi, kod hatası/tekrar deneme/müşteri açma, puan kaydı ve hareketler, ödül sekmesi/düzenleyicisi, pencerenin tam ekranı kaplaması/Escape, 320/390/768/1440 px açık-koyu görünüm ve mobil müşteri kartı sınandı. Gerçek AdminLayout üzerinde Eklentiler bağlantısının olmadığı ve üç alt düğmenin eşit genişlikte olduğu doğrulandı. Gezinme kontrolü gizli Eklentiler tur adımını da doğrular; çalışma zamanı hatası görülmedi.
- Notlar ve örnek görüntüler `docs/admin-customers/` altında. Geçici harness `frontend/node_modules/.qr-check/customers-*` içinde Git dışındadır. Gerçek kamera ile QR tarama, fiziksel telefon ve canlı veritabanında işlem yapılmadı. Backend/API değişmedi; yalnızca frontend deploy yeterlidir. Commit/push/deploy yapılmadı; kullanıcı gerçekleştirecek.

## 2026-11-13 — Adımlı panel girişi ve SMTP hızlı giriş

- Kullanıcının referansıyla mevcut mor/turuncu arka plan ve dalgalar korunarak sol karşılama yazısı/sağ erişim alanı oluşturuldu. İlk ekranda doğrudan form yerine E-posta ile devam et vardır. Sonraki adım yalnızca e-postayı sorar; Hızlı giriş kod alanını, Şifreli giriş şifre alanını animasyonla açar. Mobilde form açılınca üst yazı küçülür. Mevcut iletişim bilgileri korunur; gerçek entegrasyonu olmayan sosyal giriş düğmeleri eklenmedi.
- Kullanıcı SMTP kullanımını açıkça onayladı. Nodemailer ve tipleri backend bağımlılıklarına eklendi. `LOGIN_SMTP_HOST/PORT/USER/PASSWORD` ve `LOGIN_MAIL_FROM` örnekleri backend `.env.example` ile deploy paketi şablonunda bulunur. Gerçek `.env` ve sunucu ayarları değiştirilmedi; gerçek e-posta gönderilmedi.
- Yeni panel API'leri `/api/auth/login/code/request` ve `/api/auth/login/code/verify`. Altı haneli rastgele kod, beş dakika süre, beş hatalı deneme, 60 saniye yeniden gönderim aralığı ve hesap başına beş/saat sınırı uygulanır. Ek IP sınırı süreç başınadır. Mevcut/pasif hesap varlığını açıkça bildirmeyen istek yanıtı kullanılır; doğrulamada aktiflik tekrar kontrol edilir.
- Kodlar mevcut Setting tablosundaki kullanıcı/işletmeye özel `admin_login_code_` kayıtlarında HMAC özetiyle saklanır; düz kod depolanmaz/loglanmaz. Atomik karşılaştırmalı güncelleme kodu bir kez tüketir; durum süreçler arasında ve yeniden başlatmalarda korunur. Bu kayıtlar yönetim Ayarlar API yanıtından filtrelenir. SMTP hatası geçerli kod bırakmaz. Migration gerekmez.
- Mevcut şifreli giriş korunur. İki yöntem aynı AuthContext kullanıcı/rol/işletme yapısını ve yönlendirmeyi kullanır. Beni hatırla seçimine göre kalıcı/geçici saklama yapılır; önceki diğer tür oturum temizlenir. Kod ekranından şifreye geçilebilir; SMTP yapılandırılmamışsa şifreli giriş kullanılabilir. Müşteri QR/kod sistemi değiştirilmedi.
- Doğrulama: frontend/backend üretim derlemeleri, yeni `npm run test:login --prefix backend`, mevcut Sofra API testleri ve fark/boşluk kontrolü başarılı. Kalıcı giriş testleri gerçek Express/JWT/bcrypt ile bellek içi Prisma/e-posta taklidi kullanır; kod süresi/tekrar kullanım/eşzamanlılık/sınır/hata senaryolarını kapsar. SMTP taşıma testi TLS/STARTTLS ayarlarını, alıcı ve metni, bağlantının başarı/hata halinde kapanmasını doğrular.
- Yerel Chrome'da 320/375/390/430/768/1440/1920 px, ilk formun gizli olması, e-posta adımı, SMTP hatasından şifreye geçiş, kod/şifre hatası ve tekrar deneme, kod tekrar gönderimi, iki giriş yöntemi, kalıcı/geçici oturum, iletişim/Escape ve hareket azaltma kontrolleri başarılı; çalışma zamanı hatası görülmedi. Fiziksel telefon/Zen/gerçek SMTP teslimatı ve canlı veritabanı kontrolü yapılmadı. Mevcut Vite büyük paket uyarısı sürer.
- Mimari/kurulum notları ve görüntüler `docs/login/` içinde. Frontend ve backend birlikte deploy edilmeli, backend bağımlılıkları yüklenmeli ve sunucuda SMTP alanları doldurulmalıdır. SMTP teslimatı ayardan sonra ayrıca doğrulanmalıdır. Commit/push/deploy kullanıcıya bırakıldı.

## 2026-11-13 — Kullanıcının SMTP bilgilerini yerel ayara ekleme

- Kullanıcının verdiği SMTP bilgileri yalnızca Git dışında tutulan `backend/.env` dosyasına yazıldı. Host `smtp.guzelteknoloji.com`, port 587/STARTTLS; kullanıcı/gönderici kullanıcının belirttiği destek hesabıdır. Parola günlük, örnek ayar veya kaynak dosyaya eklenmedi. Uzak sunucunun `.env` dosyası değiştirilmedi; bu yerel ayar Git ile taşınmaz.
- Gerçek bağlantıda TLS sertifika doğrulaması başarısız: `self-signed certificate`. Sistem CA deposuyla deneme de aynı sonuç verdi. Yalnızca sertifika teşhisi için kimlik bilgisi gönderilmeden sunulan sertifika okundu: subject/issuer CN `WMSvc-SHA2-VESERVER`, hata `DEPTH_ZERO_SELF_SIGNED_CERT`. Bu teşhis uygulamanın TLS ayarını değiştirmedi.
- SMTP kimlik doğrulaması ve e-posta teslimatı henüz doğrulanamadı; e-posta gönderilmedi. Kalıcı sertifika doğrulaması açık kaldı. Sonraki adım SMTP hizmetinde host adına ait geçerli/güvenilir sertifikanın kurulması, sunucu `.env` ayarının eklenmesi ve ardından kimlik doğrulama/teslimat testidir. Commit/push/deploy yapılmadı.

## 2026-11-13 — Masaya Otur: gerçek 3D PC sofra deneyimi

- Kullanıcı Masaya Otur fikrini seçti ve önce PC sürümünü istedi; mobil için ayrı bir tasarım sonraya bırakıldı. 1024 px ve üstünde müşteri karşılama, menü ve ürün detayı yeni 3D sofra görünümüne geçti. Dar ekranlarda önceki Sofra/ürün galerisi korunur. Yönetim login ekranı ve SMTP ayarları bu işte değiştirilmedi.
- Three.js ile gerçek masa, seramik tabak, keten, çatal-bıçak, cam, değirmen ve dal geometrileri; prosedürel dokular, ortam yansımaları, ışık/gölge ve kamera geçişi uygulandı. Yemeklerin kendisi henüz 3D gıda modeli değildir: mevcut işletme fotoğrafları tabak yüzeyinde kullanılır. Ürüne özel GLB veya model servisi entegrasyonu eklenmedi; bu ayrım kullanıcıya çalışma sırasında açıklandı.
- Menüde en fazla üç fiziksel tabak, doğrudan kategori gezintisi ve bütün ürünlere ulaşan metin listesi vardır. Üzerine gelme/klavye odağı ve oklar sofradaki ürünü değiştirir. Tabağa tıklama gerçek ürün detayını açar. Ürün detayında sürükleme/düğmeyle döndürme ve içerik notu vardır; seçenekler/fiyat/sepet/galeri/alerjen/ilgili ürün mantığı korunur. Sepete ekleme yeni PC görünümünde servis fişi animasyonu oluşturur; diğer görünümlerde önceki animasyon sürer.
- Ortak düzenlenebilir bileşenler `SofraElements.tsx` içine çıkarıldı. `SofraCanvas.tsx` önceki dış arayüzü korur ve uygun görünümü seçer. Editörde iframe'in kendi genişliği kullanılır. Karşılama fotoğrafı 3D tabaktan/düğmeden düzenlenebilir. Masaüstü tabakları ürün görsellerini kullanır; eski `menuImage` mobil görünümde korunur, editörde açıklanır.
- Yeni kaynaklar `frontend/src/components/public/table/` içindedir. Three.js modülü masaüstünde dinamik yüklenir. Hareket azaltma, görünmez sekmede durma, sonlu çizim döngüsü, doku/piksel oranı sınırı ve GPU/olay temizliği eklendi. WebGL yoksa, bağlam kaybolursa veya doku yüklenemezse 2D fotoğraf yedeği kullanılabilir; sipariş araçları WebGL'e bağlı değildir.
- Doğrulama: frontend TypeScript/üretim derlemesi ve fark/boşluk kontrolü başarılı. Chrome'da gerçek WebGL/taklit API ile kategori/alt grup, arama/hata-tekrar deneme, tükenmiş ürün, seçenek fiyatı/sepet/fiş, sürükleme/düğmeyle çevirme, içerik notu, 1024/1280/1440/1920 px, uzun ad/RTL taşması, GPU kaybı/WebGL kapalı yedek ve iframe editör kaydı kontrol edildi. 320/390/768/1023 px eski görünüm ve mobil galeri kontrolü başarılı; çalışma zamanı hatası görülmedi. Eski genel Sofra görsel testlerinin PC yerleşim beklentileri yeni konsepte göre değişmiştir; bu işin harness'i `frontend/node_modules/.qr-check/table-browser.mjs` altındadır.
- Mimari, model/fotoğraf ayrımı, kaynak kullanımı ve örnekler `docs/masaya-otur/` içinde; `docs/sofra/README.md` güncellendi. Fiziksel cihaz/farklı GPU performansı ve canlı sunucu test edilmedi. Vite büyük paket uyarısı sürer; yeni render paketi yaklaşık 141 KB gzip olup ayrı yüklenir. Backend/API/migration değişmedi; yalnızca frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-13 — PC sofra sunumunu sadeleştirme

- Kullanıcı ilk 3D masa denemesini beğenmedi: dekorlar yemekleri gizliyor, fotoğraflar küçük/eğik kalıyor ve sahne hareketi rahatsız ediyordu. Karşılama/menü/ürün detayının PC görünümü büyük, sabit ve kırpılmayan özgün fotoğrafları öne çıkaracak şekilde düzenlendi. Menüde açıklama/fiyat/detay bağlantısı ve görselli ürün listesi eklendi; hover ve klavye odağı artık ürünü değiştirmez. Seçim küçük fotoğraf veya oklarla yapılır.
- 3D isteğe bağlı Fotoğraf / 3D sunum seçimine alındı. Açılmadan WebGL/render modülü kullanılmaz. Renderer tek seramik tabağa indirildi; masa, keten, cam, değirmen, dal ve çatal-bıçak geometrileri kaldırıldı. Fare takibi, otomatik açı/kamera hareketi, sürükleme ve geçiş döngüsü kaldırıldı; yalnızca boyut/görsel/açık çevirme isteğinde çizilir. Ürün detayında çevirme düğmesi kalır. WebGL/doku hatasında yedek ve fotoğrafa dönüş korunur. Yemek hâlâ fotoğraftır, gerçek 3D gıda modeli değildir.
- Kullanıcı Higgsfield kullanmayı önerdi; bu oturumda üretim aracı bulunamadı. Yeni model veya ücretli üretim yapılmadı. Abonelik gerekmediği açıklandı. Mevcut gerçek ürün görselleri kullanılır.
- Kategori/alt grup/arama/hata-tekrar deneme, tükenmiş ürün, gerçek galeri, seçenek/fiyat/sepet/fiş/içerik, editör yazı/marka/rozet/fotoğraf/kaydetme mantığı korunur. 1024 px altındaki önceki mobil görünüm korundu; ayrı mobil tasarım yapılmadı. Backend/SMTP değişmedi.
- Doğrulama: TypeScript ve üretim derlemesi başarılı; yerel Chrome gerçek WebGL/taklit API ile fotoğrafın varsayılan olması/kırpılmaması, hover/odakla değişmemesi, isteğe bağlı 3D, farede sabit kamera, çevirme/fotoğrafa dönüş; kategori/arama/tekrar deneme/tükenmiş ürün; seçenek fiyatı/sepet/fiş; WebGL kapalı/GPU kaybı yedeği; iframe editör kaydı; 1024/1280/1440/1920 px ve 320/390/768/1023 px dar görünüm; uzun adlar/RTL kontrol edildi. Çalışma zamanı hatası görülmedi. Fiziksel cihaz/Zen/canlı sunucu test edilmedi. Vite büyük paket uyarısı sürer; isteğe bağlı 3D modülü yaklaşık 133 KB gzip.
- Güncel açıklamalar ve taklit verili ekran görüntüleri docs/masaya-otur/ içinde. Test harness'i frontend/node_modules/.qr-check/table-focus-browser.mjs altındadır ve Git dışıdır. Commit/push/deploy yapılmadı.

## 2026-11-13 — Mobil kitap menü kararı; web için fikir aşaması

- Kullanıcı mevcut genel tasarımı kabul etmedi. Mobil için Açılan Menü fikrini seçti: gerçek restoran menü defteri, açılan kapak, ileri/geri sayfalar, içindekiler, üst/yan kategori ayraçları ve ürün detayından aynı defter sayfasına dönüş.
- Seçim ve uygulama ilkeleri `docs/design-proposals/menu-direction.md` içine kaydedildi. Mobil henüz uygulanmadı. Web için kaydırmaya bağlı beş farklı fikir sunuluyor; henüz seçim veya uygulama onayı yok. Önceki Masaya Otur kodu final tasarım olarak değerlendirilmemeli.
- Bu tur yalnızca belgeler değişti. Belge içeriği ve `git diff --check` kontrol edildi; uygulama kodu değişmediğinden derleme/tarayıcı testi çalıştırılmadı. Commit/push/deploy yapılmadı.

## 2026-11-13 — Atelier ilk uygulama, tamamlanmamış çalışma

- Yeni atelier bileşenleri karşılama/menüye bağlandı. Gerçek fotoğraftan canvas ile kenar ve ton eskizi üretiliyor; destekleyen tarayıcılarda kaydırmaya bağlı maske gerçek fotoğrafı açıyor. Mobil kapak, içindekiler, kategori ayraçları ve ürün başına sayfalama eklendi. Eski masa sahnesi müşteri yollarından çıkarıldı; ürün detayı mevcut galeriye döndü.
- Üretim derlemesi geçti (mevcut büyük paket uyarısı sürüyor). Yerel Chrome/taklit API ile karşılama, menü, mobil içindekiler/ileri sayfa, ürün seçeneği ve sepete ekleme temel kontrolü geçti. Geçici harness: frontend/node_modules/.qr-check/atelier-browser.mjs.
- Bu iş TAMAMLANMADI: açılış şimdilik tek karşılama fotoğrafının dört parçasını kullanıyor; çoklu gerçek ürün kompozisyonu, daha kaliteli eskiz/organik açılma, görünür alan dışındaki eskiz üretimini erteleme, aynı sayfaya/kaydırma konumuna güvenilir ürün dönüşü, alt grup başlıkları, içerik ölçümüne göre mobil sayfalama, gerçekçi kapak/sayfa animasyonu, ürün detayının yeni görsel dili, eski dosya/bağımlılık temizliği ve kapsamlı tarayıcı/erişilebilirlik/editör/uzun içerik kontrolleri bekliyor. Mevcut dar ekran yaklaşımı ürün başına sayfa kullanır; uzun içerik kaydırılabilir.
- Kaynak araştırması: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations/Timelines ve https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion . Görsel kalite onaylanmış değildir. Deploy için final teslim sayılmamalıdır. Commit/push/deploy yapılmadı.

## 2026-11-13 — Atelier devamı ve doğrulama

- Son seçimden devam edildi: web Şefin Eskizinden Tabağa, mobil kitap menü. Fotoğraftan üretilen eskiz işlemi görünür alana yaklaşan masaüstü görselleriyle ve 640 px ile sınırlandı. Mobil/azaltılmış harekette fotoğraf kullanılır. Açılışa popüler gerçek ürün fotoğrafları eklendi; ağdan yetişmezse karşılama fotoğrafı yedektir. Kendiliğinden sürekli sahne hareketi yoktur.
- Mobil içindekiler/kategori ayraçları, ürün başına sayfa, çevirme/kapak geçişi, uzun içerikte uzayan sayfa; alt grup başlıkları, menü adresi/arama/sayfanın detay dönüşünde korunması uygulandı. Seçenekli ürün bağlantıları da dönüş konumunu kaydeder. Ürün detayı kâğıt/serif görsel diliyle düzenlendi. Yeni fotoğraflar aynı eskiz yolundan geçer; ayrı elle hazırlanmış görsel şart değildir.
- Eski table klasörü, kullanılmayan servis fişi olayı ve three/@types/three bağımlılıkları kaldırıldı; standart sepet animasyonu kullanılır. Yönetim/login/SMTP değiştirilmedi. Yeni dosyalar atelier klasöründe; açıklamalar ve örnek görüntüler docs/atelier altında.
- Kontroller: üretim derlemesi/TypeScript başarılı, mevcut Vite büyük paket uyarısı sürer. Yerel Chrome/taklit API ile karşılama/menü, mobil içindekiler/ileri sayfa, seçenek fiyatı/sepete ekleme, aynı defter sayfasına dönüş, arama/boş sonuç, grup hata/tekrar deneme/alt grup, iframe editör kaydı; 320/390/768/1024/1440/1920 px; uzun ad/açıklama, ileri/geri kaydırmada maske değişimi, azaltılmış harekette eskiz devre dışı kontrol edildi. Çalışma zamanı hatası görülmedi. Geçici harness frontend/node_modules/.qr-check/atelier-browser.mjs içinde Git dışıdır.
- Sınırlar: mobil uzun açıklamalar sonraki metin sayfasına bölünmez; ürün sayfası uzar. Eskiz algoritmik kenar/ton çizimidir, sanatçı illüstrasyonu değildir. Fiziksel telefon/Zen/canlı sunucu testi yapılmadı. Önceki tamamlanmamış kayıt yerine güncel davranış ve sınırlar docs/atelier/README.md içinde esas alınmalı. Commit/push/deploy yapılmadı.

## 2026-11-13 — Web geri bildirim düzeltmeleri

- Kullanıcının masaüstü/karşılama geri bildirimleri uygulandı. Arama inputunun iç border/outline çakışması kaldırıldı, tek dış odak çizgisi var. Web içindekiler düğmesi/paneli gizlendi; mobil defterde kalır.
- Ürünlere sticky sahne eklendi: ilk ürün dâhil başlangıç eskiz, doğal kaydırma ilerledikçe gerçek fotoğraf açılır; geçiş tamamlanınca sahne serbest kalır ve sıradaki ürüne geçilir. Pasif scroll/resize dinleyicisi, sonlu RAF güncellemesi ve temizliği var. Eski CSS timeline animasyonu kaldırıldı. Azaltılmış harekette sahne sabitlenmez. Bütün ürünlerde fotoğraf sol, bilgi sağ; sıra numarası/başlık/fiyat/işlem aralıkları düzenlendi.
- Ortak AtelierLanguage: masaüstünde bayraklı özel dil listesi, seçili durum, klavye/Escape ve odak dışına çıkınca kapanma; mobilde native select. Menü ve karşılama aynı bileşeni kullanır.
- Karşılama animasyonu her ekran açılışında yaklaşık 2,7 saniye oynar; oturumda bir kez sınırlaması kaldırıldı. Desktop ekran yüksekliğine göre ana alan/fotoğraf/başlık/footer ölçüleri ayarlandı; footer düğmelerinin bitişmesi düzeltildi. Garson iletildi düğmesine yeterli genişlik ve okunaklı renk, alerji/tercih dialogunun Tamam düğmesine açık zemin/kontrast verildi. Bu stil düzeltmeleri masaüstüne sınırlı.
- Chrome/taklit API kontrolü: 1024x768, 1440x900, 1920x1080 karşılamada dikey taşma yok; yeniden açılış animasyonu, dil değiştirme/listenin kapanması, tercih modalı Tamam, arama border/boşluk/sonuç, web içindekiler görünmemesi, kaydırmada sahne konumunun sabitliği/maske ilerlemesi/serbest kalma, garson durumunun sığması ve mobil defter ileri sayfa regresyonu geçti. Çalışma zamanı hatası görülmedi. Üretim derlemesi geçti; mevcut büyük paket uyarısı sürüyor. Fiziksel telefon/Zen/canlı sunucu kontrol edilmedi.
- Güncel örnekler docs/atelier içinde; test harness'i frontend/node_modules/.qr-check/atelier-webfix.mjs altında Git dışıdır. Commit/push/deploy yapılmadı.

## 2026-11-13 — Vitrin önceliği ve kompakt seçenekli ürün

- Kullanıcının son geri bildirimleri uygulandı: karşılama SOFRA/rozet satırı kaldırıldı; Şikayet Kutusu / Öneri Kutusu yan yana ayrıldı. Canlı karşılamada showcase/vitrin görseli öncelikli, boşsa tema welcomeImage yedek. Açılış görselleri de işletmenin vitrininden alınır; editör taslak fotoğrafı korunur.
- Web ürünlerinde dönüşümlü fotoğraf/bilgi yönü geri geldi. Alt menüde Diğer/Oyunlar/Garson/ Sepet yazı/ikon/işlem alanları büyütüldü.
- Sofra ürün detayına compactOptions opt-in eklendi. Masaüstünde seçenek grubu düğmeleri, tek görünür bölüm, seçim özeti, geniş alanda iki sütun ekstralar, sınırlandırılmış grup kaydırması, yan yana içindekiler/alerjenler ve açık işlem alanı var. Mevcut seçim/fiyat/limit/sepet fonksiyonları kullanılır; bölümler arasında seçimler kaybolmaz. Mobilde tüm gruplar açık kalır; diğer temalarda kompakt mod kapalıdır.
- Üretim derlemesi/TypeScript ve diff kontrolü başarılı. Chrome/taklit API: gerçek vitrin URL'sinin yedek welcomeImage'a üstün gelmesi ve boş vitrin yedeği; rozet/bağlantı, dönüşümlü ürün yönü/alt düğmeler; grup geçişi/seçim korunması, Double + iki ekstra fiyatı, üçüncü eklemede adet sınırı, sepette seçenek etiketleri; 1024/1280/1920 px ürün taşması ve 390 px mobil tüm gruplar kontrolleri geçti. Çalışma zamanı hatası görülmedi. Vite büyük paket uyarısı sürer. Canlı sunucu/Zen/fiziksel cihaz testi yapılmadı.
- Güncel not/görüntüler docs/atelier içinde, test harness'i frontend/node_modules/.qr-check/atelier-refine.mjs altında Git dışıdır. Commit/push/deploy yapılmadı.

## 2026-11-13 — Mobil kitap menüyü yeniden düzenleme

- Kullanıcının mobil geri bildirimi uygulandı. Mobil menü ayrı MobileBookMenu bileşenine taşındı; responsive seçim iframe genişliğini dikkate alır. Masaüstü AtelierMenu korunur.
- Fotoğraflı içindekiler ilk ekran, üst kategori şeridi/alt çizgi kaldırıldı. Kategoriye dokununca gerçek ürün/alt grup verisiyle defter açılır. Sayfa okları, yatay dokunma hareketi, sayfa dönüş animasyonu ve detaydan aynı sayfaya dönüş var. Uzun içerik defterin içinde kayar; ana belge ekran boyutunda tutulur.
- Header logo/uzun isim, yalnızca bayrak gösteren dil seçimi ve profil altında masa bilgisi düzenlendi. Hikâyeler üste alındı; mobilde vitrin banner'ları gizli. Alerji uyarısı korunur.
- Alt araçlarda solda üst üste garson/sepet, ortada dairesel kategori seçici, sağda Diğer var. Oyunlar ve Ne yesem işlevi Diğer içinde korunur; yüzer yardımcı düğme defter üstünü kapatmaz. Yeni BookNavigationProvider menü ile alt çubuk arasında kategori paneli durumunu paylaşır. Aramalı/fotoğraflı panel, boş sonuç, odak/Escape/arka plan kapatma ve azaltılmış hareket desteği eklendi.
- Üretim derlemesi/TypeScript ve fark kontrolleri başarılı. Chrome/taklit API ile 320x568, 375x667, 390x844, 430x932, 768x1024 ve 667x375 yatay; uzun ad/açıklama/çok kategori; ilk içindekiler/hikâye/banner/alt çubuk; panel arama/boş sonuç, sayfa, ürün detayı/seçenek/sepet, ikinci sayfaya dönüş, Diğer yardımcı işlev ve masaüstü regresyonu kontrol edildi. Dış belge taşması/çalışma zamanı hatası görülmedi. Vite büyük paket uyarısı sürer. Fiziksel cihaz/iOS-Android klavyesi/Zen/canlı sunucu testi yapılmadı.
- Notlar ve ekran görüntüleri docs/atelier/mobile-book içinde. Harness frontend/node_modules/.qr-check/mobile-book-browser.mjs altında Git dışı. Commit/push/deploy yapılmadı.

## 2026-11-13 — Web açılış fotoğraflarını sabitleme ve galeri altı ürün bilgisi

- Kullanıcının web geri bildirimi uygulandı. Açılışta önce yedek görselin dört kez görünmesi ve ardından gelen verinin hareket sırasında paneli değiştirmesi giderildi. Vitrin/popüler ürün havuzu URL bazında tekilleştirilir; sayfa başında rastgele seçim ve ön yükleme yapılır. Liste tek seferde yayınlanır, animasyonda dondurulur. Zaman aşımından sonra gelen veri seçimi değiştirmez. Birden fazla fotoğrafta yenilemenin aynı sıralamayı tekrarlaması önlenir; az fotoğraf varsa panel sayısı azaltılır. Ana görselde vitrin, editörde taslak önceliği sürer.
- Sofra masaüstü ürününün kategori/ad/fiyat/kalori/süre/açıklaması, galeri ve küçük görsellerin altında tek bilgi bloğuna taşındı. Sağ sütun seçeneklerle üstten başlar; yazı/işlem alanları büyütüldü. Responsive yerleşim aynı bilgi JSX'ini tek yerde gösterir, mobil sırası korunur. Galeri/tıklama/seçenek/sepet mantığı korunur.
- Bunlar da olabilir Sofra'da kaldırıldı; bu tema için ilgili ürün isteği atlanır. Diğer temalara uygulanmadı. Son mobil kitap koduna dokunulmadı.
- Doğrulama: üretim derlemesi/TypeScript/diff başarılı. Chrome/taklit API: benzersiz dört panel ve animasyonda sabitliği; yenilemede farklı seçim; geciken API sonucunun paneli değiştirmemesi/az görselde tekrar olmaması; 1024/1440/1920 px bilgi bloğunun küçük görsellerden sonra gelmesi/seçeneklerin üst hizası/taşma; ikinci galeri görseli, Double fiyatı/sepete ekleme ve 390 px mobil bilgi sırası kontrol edildi. Çalışma zamanı hatası görülmedi. Mevcut Vite paket boyutu uyarısı sürer. Fiziksel cihaz/Zen/canlı sunucu testi yapılmadı.
- Açıklama ve görüntü docs/atelier içinde; geçici harness frontend/node_modules/.qr-check/welcome-product-layout.mjs altında Git dışıdır. Commit/push/deploy yapılmadı.

## 2026-11-14 — Sahne: karşılama ve menünün baştan tasarlanması (web + mobil ayrı)

- Kullanıcı mevcut karşılama/menü tasarımlarını (Atelier eskiz + mobil kitap) beğenmedi; silinip şaşırtıcı, animasyonlu, web ve mobil için ayrı tasarım istedi. İlham için 21st.dev, React Bits, Aceternity UI ve Magic UI bileşen listelerine bakıldı (Motion Primitives 403 verdi); kod kopyalanmadı, fikirler (yelpaze kartlar, spotlight/tilt kart, dock büyütme, marquee, kelime kelime başlık, tam ekran menü) özgün yazıldı.
- `components/public/atelier/` ve `sofra/SofraBottomBar.tsx` silindi; kullanılmayan klasik Sofra karşılama/menü JSX'i ve stilleri temizlendi. Yeni kaynaklar `components/public/sahne/`: `SahneWelcome`, `SahneMenuDesktop`, `SahneMenuMobile`, `SahneDock`, `menuShared`, `shared`, `sahne.css`, `sahne-menu.css`. `sofra/SofraCanvas.tsx` giriş noktası olarak kaldı; prop tipleri `sofra/types.ts` içinde.
- Koyu zemin + turuncu/amber palet. Ürün detayı, sepet, Diğer paneli, öneri/şikâyet, tercih penceresi ve yükleme/hata ekranları aynı palete taşındı (yerleşim aynı). Atelier CSS'indeki ürün detayı kuralları `sofra/sofra-product.css` dosyasına alındı. `index.html`'e iki Google yazı tipi eklendi. Yeni bağımlılık yok.
- Davranış değişiklikleri: yüzen Ne yesem? düğmesi yerine masaüstünde dock öğesi (mobilde Diğer içinde); karşılamadan menüye geçiş süresi Sofra için 820 ms (renk geçişi); doğrudan sepete eklemede ürün görseli sepete uçar; ürün sayfası her zaman en üstten açılır (tüm temalar); dönüş anahtarları `menu-return`/`menu-restore` oldu. Menü görünümüne `stories` ve `showcase` propları eklendi.
- Doğrulama: TypeScript ve üretim derlemesi başarılı (mevcut büyük paket uyarısı sürer); `npm run test:sofra --prefix backend` başarılı. Yerel Chrome/taklit API ile: masaüstü 1024/1280/1440/1920 ve mobil 320/375/390/430/768 px'te karşılamanın tek ekrana sığması ve yatay taşma olmaması; açılış, dil listesi, giriş geçişi; kategori/alt grup, arama, doğrudan sepete ekleme ve sayaç, ürün detayı ve aynı kaydırma konumuna dönüş, sepet, Diğer, Ne yesem?, garson çağırma; mobil sürgüyle giriş, kategori seçici, çipler; fotoğrafsız veri, çok uzun ad/başlık, Arapça/RTL, grup hatası/tekrar deneme, hareket azaltma; tema editöründe telefon/masaüstü önizleme, başlık düzenleme ve kaydetme. Çalışma zamanı hatası görülmedi.
- Sınırlar: fiziksel telefon, iOS Safari, Zen ve canlı sunucu/veritabanı ile test yapılmadı. Örnek veri tek bir fotoğrafın kesitlerini kullanır. RTL'de bazı süs geçişleri (kategori seçicinin açılış yönü) soldan başlar. Müşteri oturumu açıkken görünen profil bandı görsel olarak kontrol edilmedi. `docs/atelier/` eski tasarımın tarihsel notudur.
- Notlar/görüntüler `docs/sahne/`; test betiği `frontend/node_modules/.qr-check/sahne-browser.mjs` (Git dışı). Yalnızca frontend deploy yeterli. Commit/push/deploy yapılmadı; kullanıcı yapacak.

## 2026-11-14 — Menü aramasında küçük yazım hataları

- Kullanıcı piza/buger gibi yazımlarla pizza/burger ürünlerinin bulunmasını ve Sahne diline uygun bir öneri istedi. Ürün ve kategori adları üzerinden Türkçe karakter/büyük-küçük harf normalleştirmesi, normal eşleşme önceliği ve yalnızca normal sonuç yokken sınırlı Damerau-Levenshtein/prefix eşleşmesi eklendi. Kısa/alakasız sorgular zorla ürünlere bağlanmaz.
- Arama rotasının mevcut restoran/aktif ürün/kampanya/zaman menüsü/stok/fiyat akışı korundu. Rastgele ilk 100 ürün sınırı kaldırıldı; tüm katalog eşleştirilir ve en fazla 20 sonuç döner. Yanıt dizi olarak kalır, yaklaşık sonuçlara searchSuggestion eklenir.
- Web/mobil ortak SearchCorrection, Bunu mu demek istediniz? düğmesi ve küçük kalpli açıklama satırıyla mevcut koyu/amber stili kullanır. Öneriye tıklamak aramayı değiştirir; özgün sorgu otomatik değiştirilmez. Yükleme/hata/normal sonuç/sonuçsuz ilgisiz sorguda öneri gizlenir. İstemci beslenme filtreleri korunur.
- Kontrol: backend/frontend derlemeleri, backend/tests/menu-search.test.mjs ve Chrome/taklit API'de gerçek arama modülüyle 1440/390 px piza-buger sonuçları/öneriye tıklama/normal ve ilgisiz sorgu/taşma geçti. Çalışma zamanı hatası görülmedi. Mevcut Vite paket boyutu uyarısı sürer. Canlı veritabanı/sunucu ve fiziksel telefon kontrol edilmedi.
- Görüntüler/notlar docs/sahne içinde. Test harness'i frontend/node_modules/.qr-check/sahne-search.mjs altında Git dışıdır. Frontend ve backend birlikte deploy edilmeli; migration yok. Commit/push/deploy yapılmadı.

## 2026-11-14 — Sahne Diğer panelinin yenilenmesi

- Kullanıcının web/mobilde sıkışık bulduğu Diğer paneli yeniden düzenlendi. Webde ortalanmış, sol gezinme ve sağ içerik düzeni; mobilde köşeden dairesel açılan tam ekran tasarım eklendi. Sahne'nin koyu/amber dili korundu. Oyun simgeleri, geniş gezinme düğmeleri, dil ve tercih yüzeyleri yenilendi; içerik kendi alanında kayar.
- PublicSideMenu davranışları korundu: anasayfa/hakkımızda, Ne yesem?, oyunlar ve garson sonrası oyun önerisi, dil seçimi, alerji/beslenme tercihleri, sosyal bağlantılar, Escape/odak tuzağı/odağı geri verme. Yeni stiller sofra-public-shell altında kapsamlandı; diğer temaların düzeni korunur. Hareket azaltmada animasyon kapalı. Bağımlılık/API değişikliği yok.
- Doğrulama: frontend üretim derlemesi başarılı (mevcut Vite büyük paket uyarısı sürüyor); git diff --check geçti. Chrome/taklit API ile 320×568, 390×844, 768×1024, 1440×900, 1920×1080 ekran sınırları, dil açma/seçme, alerjen seçme/temizleme, Escape/odak dönüşü, oyun başlatma, Hakkımızda geçişi; uzun isim ve hareket azaltma kontrol edildi. Çalışma zamanı hatası görülmedi.
- Sınırlar: fiziksel cihaz, iOS Safari, Zen ve canlı sunucu/veritabanı denenmedi. Görüntüler/notlar docs/sahne içinde; yerel kontrol betiği frontend/node_modules/.qr-check/sahne-more.mjs Git dışında. Yalnızca frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-14 — Diğer paneli: reddedilen yerleşimin yerine yeni deneyim

- Kullanıcı önceki değişikliği aynı düzenin kozmetik uyarlaması olarak reddetti. 21st Expanding Cards ve React Bits Staggered Menu kaynakları incelendi. Kart listesi yerine tabak illüstrasyonlu Ne yesem? daveti, büyük numaralı gezinme bağlantıları, eğimli oyun nesnelerinden oluşan raf ve kompakt alt araç şeridi tasarlandı. Yeni bağımlılık ve harici görsel yok; CSS/Lucide ile özgün çizim kullanıldı.
- Yeni SahneMore bileşeni PublicSideMenu üzerinden yalnızca Sofra/Sahne'de açılır; klasik temaların işlevleri ayrıldı. Eski Sahne yan menü stilleri yenilendi ve artık kullanılmayan Sofra yan menü kuralları temizlendi. Dil ve tercihler aynı panelde ayrı görünümlere geçer; ana görünümü uzatan akordeon kaldırıldı. Alt şerit/üst kapatma sabit, düşük yükseklikte merkez alan kaydırılabilir. Ne yesem? kapalıysa menüye dönüş daveti gösterilir; devre dışı oyunlar görünmez.
- Mevcut ana/hakkımızda, asistan, etkin oyunlar/garson sonrası oyun mesajı, dil, alerji/diyet, sosyal bağlantı akışları korundu. Tercihler mevcut sistemde anında uygulanır; veganın vejetaryeni işaretlemesi korunur. Escape alt görünümden geri, ana görünümden kapatır; odak tetikleyiciye döner. Hareket azaltma desteği sürer.
- Kontrol: frontend üretim derlemesi başarılı (mevcut Vite büyük paket uyarısı sürüyor); git diff --check geçti. Chrome/taklit API'de 320×568, 390×844, 768×1024, 1440×900, 1920×1080 sınır/taşma; dil ve tercih görünümü, alerjen seçme/temizleme, vegan/vejetaryen, asistan, oyun başlatma, dil değiştirme, Hakkımızda, Escape/Tab/odak dönüşü, uzun işletme adı, Arapça yerleşim, hareket azaltma ve özellikler kapalıyken menüye dönüş testleri geçti. Son kompakt düzenin 390/1440 ekranları tekrar kontrol edildi. Çalışma zamanı hatası görülmedi.
- Sınırlar: fiziksel cihaz, iOS Safari, Zen ve canlı API/veritabanı denenmedi. Güncel görüntü/notlar docs/sahne içinde. Kontrol betikleri frontend/node_modules/.qr-check/sahne-interlude.mjs ve sahne-interlude-final.mjs altında Git dışı. Yalnızca frontend deploy gerekir. Commit/push/deploy yapılmadı.

## 2026-11-14 — Yalnızca yönetimde Tema Ayarları paneli

- Kullanıcı, Tema Ayarları bölümünün çalışır ve kullanılabilir olmasını, müşteri menüsü/karşılamanın kesinlikle değiştirilmemesini istedi. Değişiklikler SofraThemePage, sofra-editor.css ve yalnızca bu sayfanın kullandığı SofraPreviewFrame ile sınırlı tutuldu. Müşteri kaynakları ve backend değiştirilmedi.
- Önizleme genişlik/yüksekliğe göre sığdırıldı; telefon/masaüstü ölçüsü ve ölçek gösterildi. Sayfaya/dile uygun, açık isimli metin alanları yan düzenleme bölümüne eklendi. Küçük ekranda alt alta gelir. Önizlemede doğrudan düzenleme ile form alanları iki yönlü çalışır; menü kategorisi/arama örnek veride yerel gezinir. İframe stilleri hazır olunca gösterilir ve sonradan gelen stiller eşlenir.
- Kaydetme sırasında editör modu korunup sahne inert bırakıldı; kayıt nedeniyle müşteri açılış animasyonu başlatılması önlendi. Mevcut yayınlama, görsel yükleme/doğrulama, revision, hata ve geri alma akışı korundu.
- Doğrulama: frontend üretim derlemesi başarılı (mevcut Vite büyük paket uyarısı sürer); diff kontrolü geçti. Chrome/taklit API'de 1440/390 px sığma/taşma, cihaz geçişi, önizleme/form iki yönlü metin düzenleme, dil ayrımı, kategori seçimi, kaydetme/yeniden yükleme/geri alma ve geç eklenen CSS eşleme geçti. Geçersiz fotoğraf, Kaydet öncesi fotoğraf yüklenmemesi, 409 hata yanıtında taslağın korunması ve yeniden kayıt/görsel URL'sinin kalıcılığı kontrol edildi; çalışma zamanı hatası görülmedi.
- Sınırlar: canlı API/veritabanı, fiziksel cihaz, Zen ve iOS Safari denenmedi. docs/theme-editor içinde görüntüler/notlar var. Betikler frontend/node_modules/.qr-check/theme-editor.mjs ve theme-editor-save.mjs altında Git dışında. Yalnızca frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-14 — Web/mobil oyunlar ve hikâyeler

- Oyun lobisi Sahne'ye uygun koyu, ayrı renk/simgeli girişlerle yenilendi; aktif oyun yüzeyleri/kontrastı da düzenlendi. Küçük yükseklikte kompakt düzen, geri düğmesi, odak tuzağı ve kaydırma kilidi eklendi. Sahne'de X paneli kapatır; geri/Escape oyundan lobiye döner. Oyunların kuralları, konfigürasyonları ve API'leri değiştirilmedi.
- Sahne hikâyeleri masaüstünde merkezde, telefonda tam ekran; tam fotoğraf ve aynı fotoğraftan bulanık arka plan, okunabilir başlık, duraklatma, ileri/geri ve ürün bağlantısıyla yenilendi. Yükleme sonrası süre, uzun basma, yatay sürükleme, klavye, gizli sekmede duraklama ve hata görünümü düzenlendi. Uzun basmayı bırakmak ürüne gitmez.
- İzlenenler gri halka/daha soluk fotoğrafla ayrılır. İşletme kimliğine göre localStorage'da saklanır; fotoğraf URL'si veya bağlı ürün değişince yeniden izlenmemiş olur. Yalnızca başarıyla yüklenen fotoğraf işaretlenir. Hatalı/engelli depolamada bellekten çalışır. Kayıt tarayıcıya özeldir; cihazlar/hesaplar arasında senkronizasyon yoktur.
- Değişiklik müşteri oyun/hikâye bileşenleri, Sahne'ye özel yeni CSS, küçük storyHistory yardımcısı ve PublicMenuPage prop bağlantılarıyla sınırlı. Karşılama ve yönetim/tema editörü/backend değiştirilmedi; yeni bağımlılık yok.
- Doğrulama: frontend üretim derlemesi ve diff kontrolü geçti (mevcut Vite büyük paket uyarısı sürer). Chrome/taklit API'de 320/390/768/1440 px sınır/taşma, dört oyunun açılması/örnek işlemleri, geri/Escape/odak-kaydırma kilidi; hikâye sığması, duraklama/geçiş/ürün bağlantısı/yenilemede izlenme; uzun basma/sürükleme, gizli sekme, otomatik geçiş, işletme ayrımı/yeni fotoğraf, bozuk fotoğraf, engelli depolama ve hareket azaltma kontrol edildi. Çalışma zamanı hatası görülmedi.
- Sınırlar: canlı sunucu, gerçek çok oyunculu XOX, fiziksel cihaz, Zen ve iOS Safari denenmedi. Görseller/notlar docs/sahne-entertainment içinde; test betikleri frontend/node_modules/.qr-check/entertainment.mjs ve entertainment-edge.mjs Git dışında. Frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-14 — Servis çağrısından sonra animasyonlu onay

- Kullanıcı garson çağrısından sonra web/mobilde animasyonlu, geçici onay ve ardından isteğe bağlı oyun girişi istedi. Başarılı çağrıda otomatik Diğer panelini açan dinleyici ve artık kullanılmayan gamesPromo state'i kaldırıldı. Menü sayfaları ve ürün detayına ortak ServiceCallNotice eklendi; sayfa odağını/kaydırmasını kilitlemez.
- Çağrı simgesi/halkaları onay işaretine geçer; masa ve iletim bilgisi görünür. Normalde 6,5 saniye sonra çıkar; hover/klavye odağında bekler, elle kapatılabilir. Menüde etkin oyunlar varsa 1,7 saniye sonra Oyunlara göz at düğmesi gelir; yalnızca kullanıcı seçerse oyun lobisi açılır. Ürün detayında oyun lobisi eklenmedi.
- Generic menu-service-call-confirmed olayı tür/çağrı kimliği/masa/dil/duplicate taşır; gelecekte farklı servislerce kullanılabilir. Vale için yalnızca simge/metin sunumu hazırlandı; vale isteği veya çağrı yönetimi özelliği eklenmedi. Mevcut waiter yardımcı olayı uyumluluk için korundu. Çağrı API'si, yönetim BroadcastChannel bildirimi, masa kilidi ve sepet mantığı değişmedi. API hatasında başarı onayı yok; duplicate için ayrı metin var.
- Doğrulama: frontend üretim derlemesi ve diff kontrolü geçti (mevcut Vite büyük paket uyarısı sürer). Chrome/taklit API'de 320/390/768/1440 px sığma, başarı sonrası onay, otomatik oyun/Diğer açılmaması, düğmeyle oyun açma ve ek servis isteği gönderilmemesi; doğrudan menü, sepet/sipariş ve ürün detayı çağrıları kontrol edildi. Hata/duplicate/İngilizce, oyunlar kapalı, otomatik kapanma/hover/elle kapatma, gelecekteki vale olayının sunumu ve hareket azaltma geçti; çalışma zamanı hatası görülmedi.
- Sınırlar: canlı API/garson uygulaması, fiziksel telefon, Zen ve iOS Safari denenmedi. Animasyon temasının sepet bağlantısı derlendi/kodu incelendi, o temanın tam sipariş akışı yeniden tarayıcıda denenmedi. Notlar/görseller docs/service-call-feedback içinde; test betikleri frontend/node_modules/.qr-check/service-notice.mjs ve service-notice-edge.mjs Git dışında. Frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-16 — Müşteri girişinin yeni tasarım ve doğrulanmış e-posta akışı

- Kullanıcı eski müşteri giriş/kayıt ekranının kaldırılmasını, Google (şimdilik kapalı) ve E-posta seçenekleriyle sade bir akış istedi. Yeni CustomerSignIn masaüstünde davetiye/form kompozisyonu, mobilde tam ekran kullanır; alttan açılmaz. Ekran/adım animasyonları ve hareket azaltma desteği var. Mobil Sahne başlığındaki hesap düğmesi erişilebilir yapıldı.
- E-posta kayıtlıysa şifre istenir. Yeni e-postaya 6 haneli kod gönderilir; doğrulamadan sonra şifre ve mevcut KVKK onayıyla hesap açılır. İlk ad Misafir'dir, profilden düzenlenebilir. Şifremi unuttum kodla yeniler; ardından yeni şifreyle giriş istenir. Eski profil/QR/puan/tercih arayüzü MenuCustomerProfileModal'a ayrıldı. Eski telefon API'leri korunur; yeni UI telefon sekmesi içermez, doğrulamasız e-posta /register yolu kapatıldı.
- CustomerEmailChallenge MySQL modeli ve MenuCustomer.authVersion alanı eklendi. Kodlar/yetkiler HMAC ile saklanır, 5 dk kod/10 dk şifre belirleme yetkisi, tek kullanım, 5 yanlış deneme, 60 sn yeniden gönderim ve saatlik e-posta kotası uygulanır. Veritabanında sürümlü güncelleme/işlemle eşzamanlı tüketim korunur. Şifre yenilenince eski müşteri JWT'leri geçersizleşir; sürüm 0 eski oturumlar yükseltme sırasında çalışmaya devam eder.
- Müşteri SMTP'si için CUSTOMER_SMTP_* ve CUSTOMER_MAIL_FROM alanları .env.example içine boş olarak eklendi. Admin LOGIN_SMTP_* değiştirilmedi; gerçek .env/gizli bilgiler değiştirilmedi. SMTP yokken kod gönderilmiş gibi ilerlemez, kayıtlı kullanıcı şifresiyle girebilir. Google alanları yalnızca ilerideki entegrasyon için ayrıldı; bu sürümde OAuth hesabı seçimi/token doğrulaması etkin değildir.
- Doğrulama: backend/frontend üretim derlemeleri; npm run test:customer --prefix backend ve mevcut npm run test:login --prefix backend geçti. Gerçek Express rotaları + taklit DB/SMTP'de kayıt/giriş/sıfırlama, KVKK, eski telefon hesabı/oturum uyumu, yanlış/süresi dolmuş/tekrar kullanılan kod, eşzamanlı kullanım, yeniden gönderim, kota, SMTP hatası ve JWT sürümü kontrol edildi. Mail taşıyıcısında STARTTLS/TLS, içerik/alıcısı ve hata/başarıda kapatma sınandı; gerçek e-posta gönderilmedi.
- Chrome/gerçek React + taklit API ile 320/390/768/1440 px sınırlar, masa numaralı başlık/giriş düğmesi, Google kapalı, kayıtlı/yeni hesap, yanlış şifre/kod, sıfırlama/yeniden giriş, SMTP hatası, KVKK, kalıcı/oturumluk saklama, Tab/Escape/odak dönüşü, kod yapıştırma/yeniden gönderme, hareket azaltma ve mevcut profil/QR/tercih adımları geçti. Çalışma zamanı hatası görülmedi. Mevcut Vite büyük paket uyarısı ve Prisma package.json yapılandırma uyarısı sürer.
- Kalan yapılandırma/sınırlar: canlı MySQL SQL'i uygulanmadı; SMTP teslimi, Google OAuth, fiziksel telefon klavyesi, iOS Safari ve Zen denenmedi. Sunucuda önce backend/prisma/migrations_manual/customer_email_auth.sql uygulanmalı, Prisma istemcisi üretilmeli; backend + frontend birlikte deploy edilmeli. SMTP değerleri sunucuda eklenince gerçek teslim/kayıt/sıfırlama denenmeli. Kurulum ve görüntüler docs/customer-auth içinde; tarayıcı betikleri frontend/node_modules/.qr-check/customer-entry*.mjs Git dışında. Commit/push/deploy yapılmadı.

## 2026-11-16 — Karşılama geri bildirimleri ve müşteri girişinin Sahne diline uyarlanması

- Karşılama (web+mobil): dil artık tarayıcı diline göre seçilir (`lib/menuLang.ts`: önce kayıtlı seçim, sonra tarayıcı dil listesi, sonra tr; menü sayfası da karşılama atlanırsa aynısını yapar). SOFRA rozeti kaldırıldı, çalışma saati kaldı. Müzik yazısı yerine web'de oynatma çubuklu küçük oynatıcı, mobilde üst köşede ekolayzır simgesi düğmesi. Mobilde alt aksiyonlar tek açılır butonda (kapalıyken eylemlerin adları sırayla döner, açılınca üç eylem yukarı doğru sıçrayarak açılır; dışına dokunma/Escape kapatır); web'de çip olarak kalır. Menüde mobil başlıkta işletme adı yok, yalnızca gradyan çerçeveli logo (logo yoksa ad). Ürün seçenekleri kutusunda mobil iç boşluklar artırıldı. Bu tur için tarayıcı testleri (masaüstü, mobil, uç durumlar, editör) başarıyla geçti; yalnızca yeni `lang` testi, editör testinden sızan metin yüzünden bir kez düştü, test içinde sıfırlama eklendi ve yeniden koşulamadı (aşağıya bakın).
- Müşteri girişi (CustomerSignIn): ChatGPT'nin yaptığı ilk görünüm (bilet kartı, yeşilimsi davetiye) Sahne diline uymadığı için kullanıcı reddetti; görünüm baştan çizildi, akış/API/güvenlik aynen korundu. Koyu zemin, turuncu→amber gradyan, Bricolage başlık + italik Instrument Serif vurgu, oyunlar penceresindeki rozetli başlık düzeni, hap düğme/alanlar, altı kutulu kod girişi. Masaüstünde sol tarafta işletmenin kendi fotoğraflarından yelpaze (yoksa kayan hayalet yazı), telefonda başlık üstünde küçük fotoğraf destesi. Başlıklar/metinler sadeleştirildi. `PublicMenuPage` üç yerde `photos`/`logoUrl` verir. Bilet kartı, QR ve "Menu club" süsü kaldırıldı.
- Doğrulama (17 Kasım'da tamamlandı; yazıldığı gün araç kesintisi yüzünden yapılamamıştı): üretim derlemesi geçti; `sahne-browser.mjs ... signin` senaryosu geçti: 1440×900 ve 390×844'te seçenekler/e-posta/hata/kod/şifre belirleme/kayıtlı hesap şifre adımı, Google'ın devre dışı olması, yatay taşma olmaması, panelin ekran içinde kalması, Escape; İngilizce + fotoğrafsız (kayan yazı) 1280×720 ve 320×568. Çalışma zamanı hatası görülmedi. Görüntüler docs/customer-auth/s-*.png. Gerçek SMTP/telefon klavyesi denenmedi.
- Commit/push/deploy yapılmadı.

## 2026-11-16 — Garson / nargileci / plakalı vale servis menüsü

- Tek Servis düğmesi, büyük simgeli dikey seçimler ve perspektif/ölçek + sıralı giriş animasyonları eklendi. Vale aynı pencerede plaka formu açar. Kısa ekranlarda iç kaydırma, mobil büyük dokunma alanları, odak/Escape, hareket azaltma desteği var. Menü/karşılama/giriş tasarımlarına bu iş kapsamında dokunulmadı; giriş dosyalarında başka asistanın paralel çalışması korundu.
- Mevcut table-request API'si waiter/hookah/valet kabul eder; nargile/vale sipariş taşıyamaz. Plaka sunucuda doğrulanıp normalleştirilerek çağrı notuna eklenir. Mevcut personel kuyruğunda tür adları/simgeleri ve plaka notu görünür. Animasyonlu başarı bildirimi servis türüne göre çalışır. Masa kodu kapısı açılınca servis paneli gizlenir, iptalde geri döner. Sepet/sipariş akışı korundu.
- 45 saniyelik tekrar kontrolüne masa grubu dahil edildi. Aynı vale çağrısında farklı plaka sessizce yok sayılmak yerine 409 döner. Yeni servisler raporda garson adedi sayılmaz; genel toplamda yer alır. Genel masa hizmeti anahtarı hâlâ hepsini birlikte kontrol eder; servis bazında admin aç/kapat ve ayrı personel yönlendirmesi sonraya bırakıldı. Ek bağımlılık/veritabanı şeması değişikliği yok; backend + frontend deploy gerekir.
- Doğrulama: backend/frontend üretim derlemeleri; backend/tests/service-request.test.mjs doğrulama testleri geçti. Chrome/gerçek React + taklit API'de 320/390/768/1440 px, üç türün yükü/bildirimi, zorunlu plaka, hata/tekrar deneme, Escape/odak, ürün detayı ve sepet siparişi; ek olarak masa kodu iptal/doğrulama sonrası vale, yinelenen çağrı, 320x480, hareket azaltma ve İngilizce geçti. İlk turda bulunan Chrome pattern regex uyumsuzluğu düzeltildi, tekrar kontrol geçti. Mevcut Vite büyük paket uyarısı sürer.
- Sınırlar: canlı API/veritabanı/personel bildirimi ve fiziksel telefon/Zen/iOS Safari denenmedi. Notlar ve ekran görüntüleri docs/service-menu içinde. Tarayıcı betikleri services.mjs/services-edge.mjs node_modules/.qr-check altında Git dışında. Bu oturum commit/push/deploy yapmadı; çalışma sırasında paralel süreç fcdfd50 commit'ine servis sunum dosyalarının bir bölümünü de dahil etti. Kalan backend/servis değişiklikleri çalışma ağacındadır; bu günlük ve docs tamamlanan servis işini açıklar.
## 2026-11-16 — Oyun/servis pencereleri müşteri girişinin tasarım diline uyarlandı

- Kullanıcı renkli kutulu oyun/servis görünümünü reddetti; güncel CustomerSignIn ve CSS'i incelenip giriş değiştirilmeden aynı sıcak koyu zemin, Bricolage/italik Instrument Serif, ince çizgiler ve sınırlı turuncu kullanıldı. Oyun lobisi solda odağa/fareye göre değişen özgün SVG çizimi, sağda tek tıkla başlayan numaralı liste olarak kuruldu. Servis solda masa/çizim, sağda sade seçim listesi ve vale için plaka formuna dönüştü. Mobilde çizim gizlenir ve tek sütun kullanılır; kısa ekranda servis üst alanı sadeleşir.
- Yeni SahneGamesLobby ve ortak SahneActivityArt bileşenleri eklendi; eski renkli oyun lobisinin kullanılmayan 198 satır stili kaldırıldı. Diğer temaların lobisi, oyun kuralları/API'leri, servis/masa kodu/sepet/bildirim ve plaka işlevleri korundu. Giriş/karşılama/yönetim/backend değiştirilmedi; ek bağımlılık yok. Bu değişiklik frontend deploy gerektirir.
- Doğrulama: frontend üretim derlemesi geçti (mevcut büyük paket uyarısı sürer; sandbox esbuild EPERM'i süreç izniyle yeniden çalıştırılarak aşıldı). Chrome/gerçek React + taklit API'de 320/390/768/1440 px oyun/servis, dört oyunun açılması ve örnek eylemleri, geri/Escape, odak/kaydırma kilidi, klavye ile çizim önizlemeleri, nötr renkler, İngilizce/hareket azaltma, üç çağrı/plaka/hata/tekrar deneme, ürün detayı/sepet; masa kodu iptal/doğrulama sonrası vale, yinelenen yanıt ve 320x480 geçti. Eski İngilizce başlık beklentisi yeni metne uyarlanıp test yeniden geçti. Çalışma zamanı hatası görülmedi.
- Sınırlar: canlı API/personel/çok oyunculu sunucu, fiziksel telefon, Zen/iOS Safari denenmedi. Hikâyeler değiştirilmedi ve bu tur yeniden test edilmedi. Güncel görüntüler/ayrıntılar docs/activity-dialogs içinde, yerel testler node_modules/.qr-check/lobby-redesign*.mjs ve services*.mjs altında Git dışında. Commit/push/deploy yapılmadı.
## 2026-11-16 — Mobilde tekrar eden yatay kategori şeridi kaldırıldı

- Kullanıcının isteğiyle mobil menüde aramanın altındaki Şefin Yıldızı/kategori şeridi kaldırıldı; alttaki Kategoriler düğmesi ve seçicisi korundu. Şeride özel ref/otomatik kaydırma effect'i ve başka kullanımı kalmayan sh-chips stilleri temizlendi. Masaüstü kategori rayı değiştirilmedi.
- Doğrulama: frontend üretim derlemesi geçti (mevcut büyük paket uyarısı sürer). Yerel Chrome/gerçek React + taklit API'de 320/390 px şeridin kaldırılması, alt Kategoriler düğmesinden Burgerler seçimi, yatay taşma olmaması ve 1440 px masaüstü rayının varlığı kontrol edildi. Canlı sunucu/fiziksel telefon denenmedi. Yerel betik node_modules/.qr-check/mobile-strip.mjs altında Git dışında. Frontend deploy yeterli; commit/push/deploy yapılmadı.
## 2026-11-16 — Sahne Hakkımızda uzun hikâye sayfası

- Kullanıcı eski Hakkımızda görünümünü yenilemek, logo/fotoğraf ve kaydırma animasyonlarıyla uzun bir sayfa istedi; admin Sayfa özelleştirmeye dokunulmamasını belirtti. Yeni SahneAboutPage ve sahne-about.css eklendi. Büyük tipografik açılış, kaydırmayla genişleyen gerçek fotoğraf, kelime kelime belirginleşen metin, hareketli işletme adı şeridi, kademeli fotoğraf yerleşimi/paralaks, mevcut vurgular ve logolu menüye davet kapanışı kuruldu. Mobil tek sütun, hareket azaltma/sabit içerik ve bozuk/eksik görsel karşılıkları var; ek bağımlılık/yapay fotoğraf yok.
- Mevcut başlık/gövde/vurgular ve işletmenin vitrin/kategori/ürün fotoğrafları kullanılır; eski şablon seçimi Sahne sayfasını belirlemez. Admin alanı, diğer temaların AboutPageView'ı, giriş/karşılama/backend değiştirilmedi. Paragraf/satır sonları korunur; metin HTML olarak çalışmaz, erişilebilir tam metin saklanır. Yeni scroll dinleyicileri/observer'lar temizlenir ve scroll React state güncellemez.
- Kontrolde kategori içinden Hakkımızda açılırken eski onTab kodunun ana menüye yönlendirdiği bulundu; yalnızca Sahne Hakkımızda için bu yönlendirme kaldırıldı. Menüye dönüş seçili kategori/scroll konumunu korur. Kaydırma akışı kilitlenmez.
- Doğrulama: frontend üretim derlemesi/diff geçti (mevcut büyük paket uyarısı sürer; ilk sandbox esbuild EPERM'i süreç izniyle yeniden derlenerek aşıldı). Chrome/gerçek React + taklit API'de 320/390/768/1440 px açılış/kapak/hikâye/galeri/vurgu/kapanış/menüye dönüş ve yatay taşma; ek olarak uzun/boş içerik, eksik logo/fotoğraf, bozuk görsel, güvenli metin/satır sonu, hareket azaltma, İngilizce ve kategori/konum koruması geçti. Testteki numaralı Hakkımızda düğmesi seçicisi düzeltildi. Çalışma zamanı hatası görülmedi.
- Sınırlar: canlı API/işletme verileri, fiziksel telefon, Zen/iOS Safari denenmedi. Görüntü ve ayrıntılar docs/about-story içinde; betikler node_modules/.qr-check/about-page.mjs ve about-edge.mjs altında Git dışında. Bu iş için frontend deploy yeterli. Commit/push/deploy yapılmadı.
## 2026-11-16 — Hakkımızda emoji temizliği / kaydırma etkileri

- Kullanıcı vurgu satırlarındaki emojileri istemedi ve mevcut beğendiği kaydırma animasyonlarının daha belirgin olmasını istedi. SahneAboutPage'de eski kayıtlı vurgu metinlerinden emoji süsleri görünüm için temizlenir; metin/sıra ve mevcut çizgi-ok dili korunur, kaynak kayıt değiştirilmez. Boş kalan vurgu gösterilmez.
- Genişleyen kapakta ölçek/açıklama hareketi, galeride kaydırmayla açılan maske ve daha belirgin paralaks (mobilde sınırlı), vurgularda ilerleyen çizgi/metin, kapanışta başlık/logo hareketi eklendi. Efektler scroll ilerlemesine bağlıdır, geri kaydırınca geri döner; hareket azaltmada sabit görünüm korunur. Scroll kilidi, yeni bağımlılık veya admin/backend değişikliği yok.
- Doğrulama: frontend üretim derlemesi/diff geçti; mevcut büyük paket uyarısı sürer. Chrome/gerçek React + taklit API'de 1440/390 px düz ve birleşik emoji temizliği/metnin korunması, maske ilerleme/geri alma, vurgu çizgisi, dinamik hareket azaltma, taşma ve menüye dönüş geçti; çalışma zamanı hatası yok. Canlı API/gerçek fiziksel cihaz/Zen/iOS denenmedi. Güncel vurgu görüntüleri/notlar docs/about-story altında; betik node_modules/.qr-check/about-motion.mjs Git dışında. Frontend deploy yeterli; commit/push/deploy yapılmadı.
## 2026-11-16 — Müşteri girişinde başlıklar tek satır

- Kullanıcının isteğiyle Sofraya katıl, E-postan neydi ve Tekrar hoş geldin başlıklarının iki parçası yan yana yerleştirildi. İtalik vurgu, başlık animasyonu ve erişilebilir başlık metni korundu. Yalnızca bu üç adım etkilenir; kod/şifre belirleme ekranları ve giriş işlevleri değiştirilmedi. Yazı boyutu mobil/tablet/masaüstünde satıra sığacak şekilde ayarlandı.
- Doğrulama: frontend üretim derlemesi/diff geçti (mevcut Vite büyük paket uyarısı sürer). Chrome/gerçek React + taklit API'de 320/390/768/1440 px üç başlığın aynı satırda olması, kelimelerin kesilmemesi ve e-posta hesabını bulup şifre adımına geçiş kontrol edildi. Tarayıcı kontrolü derleme tamamlandıktan sonra çalıştırılıp geçti; fiziksel telefon/canlı giriş denenmedi. Yerel betik node_modules/.qr-check/auth-titles.mjs Git dışında. Frontend deploy yeterli; commit/push/deploy yapılmadı.
## 2026-11-16 — Hakkımızda son çizgi / menü düğmesi / sosyal notlar

- Kullanıcı son vurgu satırının alt çizgisinin de turuncu ilerlemesini, Menüyü keşfet hover'ı ve sosyal simgelerde eğlenceli açılan not pencereleri istedi. Son satıra scroll ilerlemeli alt çizgi; menü düğmesine metin/çapraz ok ve ışık geçişi eklendi. Hareket azaltma desteklenir, erişilebilir isim tekrarlanmaz.
- Yeni SahneSocialLinks/sahne-social.css yalnızca Hakkımızda altına bağlandı; Instagram/X/YouTube/WhatsApp ve diğer platformlarda özgün Türkçe/İngilizce notlar açılır. Özel linklerde genel metin var. Portaldaki pencere viewport'a sığar, scroll/resize izler, hover üzerinde kalır, Escape ile kapanır, odağı almaz. Native dış bağlantılar/tek tıklama korunur; diğer sayfaların sosyal bileşeni değişmedi. Artık kullanılmayan eski about sosyal stil kuralı kaldırıldı. Admin/backend/yeni bağımlılık yok.
- Doğrulama: frontend üretim derlemesi/diff geçti (mevcut büyük paket uyarısı sürer). Chrome/gerçek React + taklit API'de 1440/390/320 px son çizgi, CTA ok/metin ve menüye dönüş, dört sosyal notun hover/focus/Escape/pencere üzerinde kalma, aria ilişkisi, viewport sınırları ve hareket azaltma geçti. Testte Escape sonrası zaten odaklı linke yeniden focus verilmesi beklentisi düzeltildi, yeniden geçti. Çalışma zamanı hatası yok. Gerçek sosyal sayfalar/canlı API/fiziksel telefon/Zen/iOS denenmedi.
- Görüntüler ve notlar docs/about-story içinde; yerel betik node_modules/.qr-check/about-hovers.mjs Git dışında. Frontend deploy yeterli; commit/push/deploy yapılmadı.
## 2026-11-16 — Girişte Beni hatırla / Şifremi unuttum aynı satır

- Kullanıcının isteğiyle müşteri girişinde Beni hatırla solda ve Şifremi unuttum sağda aynı hizaya alındı; ayrı satırın kapladığı yükseklik kaldırıldı, Giriş yap düğmesi yukarı çıktı. Checkbox state'i, şifre yenileme ve kayıt/onay akışları korundu. Çok dar alanlarda taşmaması için satır gerektiğinde sarılabilir.
- Doğrulama: frontend üretim derlemesi/diff geçti (mevcut Vite büyük paket uyarısı sürer). Chrome/gerçek React + taklit API'de 1440x900, 1024x700, 390x844, 320x568 iki alanın aynı satırda hizalanması; web'de Giriş yap düğmesinin görünür alana tam sığması; şifre yenileme kod adımı ve hatırlama kapalı şifre girişi kontrol edildi. Canlı API/fiziksel cihaz denenmedi. Yerel betik node_modules/.qr-check/password-actions.mjs Git dışında. Frontend deploy yeterli; commit/push/deploy yapılmadı.
## 2026-11-16 — Hafıza yüzleri büyütüldü / Blitz sipariş fişi görünümü

- Kullanıcı oyun içi görünümleri beğenmedi; Hafıza web emoji/kendi görsellerinin büyümesini (mobil boyutları koruyarak), Blitz'in mavi görünümünün değişmesini istedi. Sahne Hafıza kartları sıcak koyu/amber palete ve çizgisel çatal-kaşık arkasına alındı. Web ön yüz fontu 60–96 px; mobil boyut/ızgara korunur, yüklenen fotoğraf kart yüzünü doldurur. Eşleştirme/hamle/süre/yeniden başlatma değişmedi.
- SahneBlitzView ve scoped sahne-blitz.css eklendi: tipografik açılış, sıcak kâğıt sipariş fişi, turuncu süre çizgisi, çizgili/işaretlenebilir seçenekler ve sonuç/yeniden oynama. Beş saniye/hedef sayısı/puanlama korunur; eski temaların sunumu ayrı kalır. Yeni görünümde mavi timer/seçenek/fiş kuralları temizlendi; uzun isim ve hareket azaltma desteği var.
- İncelemede ortak Blitz mantığında hedeflerin karıştırma sonrası seçenek kesilmesiyle kaybolabildiği bulundu. Tüm hedefleri tutup yalnızca kalan sekiz seçenek bütçesi kadar yanıltıcı ekleyen düzenle düzeltildi; görünüm dışındaki bu değişiklik oyunu tamamlanabilir tutar. Menü/örnek ürün havuzu değişmedi, admin/backend/yeni bağımlılık yok.
- Doğrulama: frontend üretim derlemesi/diff geçti (mevcut büyük paket uyarısı sürer). Chrome/gerçek React + taklit API'de 1440/1024/390/320 px 16 Hafıza kartı, web/mobil font boyutu, eşleşme/yeniden başlatma; iki farklı yüklenmiş görselle eş/fotoğraf doluluğu; Blitz açılış/ezber/seçim/tam doğru sonuç geçti. Ek olarak 12 turda dört hedefin her seferinde seçilebilirliği, tam doğru/yanlış seçim puanı, boş seçim, tekrar oynama, hareket azaltma, 320 px uzun isim ve İngilizce fiş kontrol edildi. İlk test puan biçimindeki boşlukları dikkate alacak şekilde düzeltilip tekrar geçti. Çalışma zamanı hatası yok.
- Sınırlar: canlı API/yükleme, fiziksel telefon, Zen/iOS Safari denenmedi. XOX/dedektif değiştirilmedi ve bu tur test edilmedi. Güncel görüntüler/notlar docs/games-play altında, betikler node_modules/.qr-check/games-play*.mjs Git dışında. Frontend deploy yeterli; commit/push/deploy yapılmadı.
## 2026-11-16 — Mobil Tema Ayarları gerçek görünümle eşleştirildi

- Mobil modda fotoğraf değiştirme, dekoratif yazı, görünen işletme adı ve menü/karşılama fotoğrafı kontrolleri kaldırıldı; masaüstü kontrolleri ve kayıtlı değerleri korundu. Önizleme aynı mobil bileşenin işletme fotoğraf kolajını, italik başlığını, hikâyelerini, kategori görsellerini ve alt araçlarını kullanır. Metinler önizlemeden/sağ panelden düzenlenip Kaydet ile yayınlanır.
- Çalışma saatleri mobil karşılama ve menüde "Her tabakta biraz mutluluk" alt yazısının altına bağlandı. Boş değer gizlenir. Admin API'sinden kendi işletmesinin slug/grup görselleri alınır; yeni okuma hook'u o işletmenin public medya/ürün verilerini getirir. Önizlemede müşteri servis/sepet/hesap/geri bildirim gönderilmez. Iframe kategori seçicisinin odak ve kaydırma kilidi kendi document'ına düzeltildi. Giriş/SMTP/oyunlar değiştirilmedi; yeni bağımlılık/migration yok.
- Doğrulama: frontend/backend üretim derlemeleri ve backend test:sofra geçti (mevcut Vite büyük paket uyarısı sürer). Chrome/gerçek React + taklit API'de 1440/390 px admin görünümü, mobil alanların kaldırılması, başlık/kolaj/hikâyeler, satır içi/sağ panel düzenleme, saatlerin konumu/Kaydet/yenile/geri al, kategori ürünleri ve masaüstü kontrolleri kontrol edildi. Masaüstü dosya doğrulama, hazırlanan yükleme, 409 hatasında taslak koruma/tekrar kaydetme geçti. 320×568 ve 390×844 müşteri mobil görünümünde saatler ve yatay taşma kontrol edildi.
- Sınırlar: canlı API/veritabanı, fiziksel telefon ve Safari/Zen denenmedi. Notlar/görüntüler docs/theme-editor-mobile altında. Frontend/backend birlikte deploy edilmeli; migration gerekmez. Commit/push/deploy yapılmadı.

## 2026-11-16 — Web Tema Ayarları gerçek karşılama ve menüye uyarlandı

- Web önizlemesi mobildeki işletmeye ait veri hook'unu kullanır. Karşılamada gerçek fotoğraf yelpazesi, italik/normal başlık, kategori şeridi ve alt işlemler; menüde vitrin/noktaları, kategori görselleri, hikâyeler, ürün/alt grup/arama/dil ve alt araçlar gösterilir. Başlığın tıklayarak düzenleme akışı webde de biçimlendirilmiş görünüme döner.
- Etkisiz dekoratif yazı alanı kaldırıldı. Vitrin varken yanıltıcı fotoğraf düzenleme kaldırıldı; vitrin yoksa yedek karşılama/menü fotoğrafı Kaydet ile değiştirilebilir. İşletme adı webde çalıştığı için korundu. Web saat alanı yalnızca kullanıldığı Karşılama sekmesinde; mobil alt yazı altı saatler korunur. Ana menü metnini düzenlemek önizlemeyi ana menüye döndürür. Önizlemede otomatik animasyonlar durur; müşteri animasyonları korunur.
- Önizleme kategori değişiminde adminin dış sayfasını kaydırmaz; müşteri ürün dönüş konumu/geçiş kayıtlarına dokunmaz. Hesap/servis/sepet/geri bildirim ve hikâye işlemleri gerçek müşteri isteği oluşturmaz. Backend/SMTP/giriş/oyunlar ve bağımlılıklar değişmedi.
- Kontrol: frontend üretim derlemesi geçti (mevcut Vite paket boyutu uyarısı sürer). Chrome/gerçek React + taklit API ile 1440/1024 px web önizleme, başlık/saatler/metin düzenleme, Kaydet/yenile, dil, vitrin noktaları, kategori/veri/arama, uzun başlık/geri al, API hatası/toparlanma, vitrin boşken yedek fotoğraf yükleme geçti. Mobil tekrar kontrolü: 1440/390 px admin mobil önizlemesi, metin/saat kaydet/yenile/geri al/kategoriler ve 320×568/390×844 müşteri saatleri/taşma geçti. Çalışma zamanı hatası görülmedi.
- Sınırlar: canlı API/veritabanı, fiziksel cihaz ve Zen/Safari denenmedi. Notlar/görüntüler docs/theme-editor-web altında; yerel tarayıcı betikleri node_modules/.qr-check altında Git dışında. Bu tur frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-16 — Gruplar sayfası sade liste ve mobil alt pencere düzeni

- Kullanıcı önerilen doğrudan düzenleme, işlem sütununu kaldırma, sağ tık/üç nokta, doğrudan alt grup ve modsuz sıralamayı onayladı; mobilde yatay kaydırmasız ve alttan açılan arayüz istedi. GroupsPage tablosu sade hiyerarşik listeye dönüştü. Görsel/ad birleşti; Tip/Sıra/İşlem sütunları, sıralama modu ve ayrı ana grup seçme modu kaldırıldı. Ad yerinde Enter/onay ile kaydedilir; Escape iptal eder. Görsel tek tıklamayla yüklenir, durum ve ürün sayısı doğrudan işlem yapar. Ayrıntılardaki çeviri/otomatik çeviri korunur.
- Alt gruplar açılır kapanır; alt grup ekleme seçili ana gruptan yapılır. Sağ tık ve üç nokta masaüstünde konuma bağlı menü, telefonda alt pencere açar. Masaüstünde fare/klavye tutamaçları ve hedef çizgisi, mobilde kaydırmayı bozmayan yukarı/aşağı taşı seçenekleri var. Filtreli eksik listede sıralama engellenir; yeniden sıralama tüm kardeşleri kapsar, ana/alt ilişkisini değiştirmez. Sayfalama aile bazında; 200 üzeri gruplar da yüklenir.
- Yeni admin/groups bileşenleri: GroupListRow, GroupsDialog, ortak tip ve scoped CSS. Yalnızca bu sayfada kullanılan GroupModal/GroupProductsModal yeni responsive pencerelere uyarlandı. Native dialog, Tab döngüsü, Escape/odak dönüşü, güvenli alt boşluk, kısa ekranda iç kaydırma ve hareket azaltma desteklendi. API hata/yeniden deneme, sıra/durum geri alma, silme koruması ve oluşturma sonrası görsel hatasında tekrar Kaydet'in grubu çoğaltmaması ele alındı. Responsive yönü AGENTS.md'ye kaydedildi.
- Kontrol: frontend üretim derlemesi ve diff kontrolü geçti (mevcut büyük paket uyarısı sürer). Chrome/gerçek AdminLayout + React StrictMode + taklit API'de 1440/768/390/320 px görünüm/taşma, ad/çeviriler, durum/hata dönüşü, ana/alt grup oluşturma, ürünler, arama/filtre, fotoğraf, silme ve sağ tık geçti. Ek olarak fare/klavye sıralama, hata sonrası konum, başarısız ad/taslak iptali, geçersiz görsel, ürün tekrar dene/odak, silme hatası, 320×480 form/görsel hatasında tek kayıt, 205 ana grup + alt için yükleme/aile sayfalama, boş liste/ilk yükleme hatası, koyu mobil ve hareket azaltma kontrol edildi. İlk mobil filtre erişilebilir ad ve Tab odağı sorunları düzeltilip tekrar test geçti. Çalışma zamanı hatası yok.
- Sınırlar: canlı API/veritabanı, fiziksel cihaz/telefon klavyesi, ekran okuyucu ve Zen/iOS Safari denenmedi. Notlar ve altı görüntü docs/admin-groups altında; yerel betikler node_modules/.qr-check/groups*.mjs altında Git dışında. Müşteri menüsü/karşılama/giriş/SMTP/backend ve diğer panel sayfaları değiştirilmedi. Yeni bağımlılık/migration yok; frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-16 — Gruplarda toast, hızlı filtre ve açık modal kapatma

- Kullanıcı sayfayı iten bildirim yerine animasyonlu/kendiliğinden kapanan toast, basit filtre için modal yerine düğme altında panel ve modalların dış tıklamada kapanmamasını istedi. Bildirim bandı/stilleri kaldırıldı; ortak AdminToast portal bileşeni eklendi. Başarı 4 sn, hata 7 sn; hover/odakta bekler ve ayrılınca süre yeniden başlar. X ile kapanır; sayfa yerleşiminde alan ayırmaz. Silme/form hataları toast'tan bağımsız korunur.
- GroupFilters bileşeni eklendi: düğme altındaki küçük panelden anında seçim, temizleme, X/Escape/dış tıklamayla panel kapatma; kısa/dar ekranda iç kaydırma, sayfayı kilitlememe. Listeyi göster adımı ve filtre modalı kaldırıldı. GroupDialog dış tıklama kapatması kaldırıldı; formlardaki ikinci Vazgeç düğmeleri kaldırıldı. X/Escape, başarılı işlemin akışı ve istek sürerken kapatma engeli korunur. Genel toast/filtre/modal kuralları AGENTS.md'ye kaydedildi; diğer sayfalara toplu müdahale yapılmadı.
- Kontrol: frontend üretim derlemesi/diff geçti (mevcut Vite büyük paket uyarısı sürer). Yerel Chrome/gerçek AdminLayout + taklit API ile 1440/390/320 px toast sırasında liste koordinatının sabitliği, otomatik kapanma, X sonrası yeni toast süresi, dört modal türünde dış tıklamaya rağmen açık kalma, X/Escape, doğrudan filtre seçimi/panel sınırları geçti. 1440/768/390/320 px grup oluşturma/düzenleme, alt grup, çeviriler, ürün, arama/filtre, görsel, görünürlük/hata dönüşü, taşıma ve silme akışları yeniden geçti. Testte görünürlüğü önceden değişmiş grup için yanlış filtre beklentisi düzeltilip tekrar kontrol edildi; uygulama hatası değildi. Çalışma zamanı hatası yok.
- Sınırlar: canlı sunucu/veritabanı, fiziksel cihaz ve Zen/Safari denenmedi. Görüntüler ve güncel notlar docs/admin-groups altında; betikler groups-toast.mjs/groups-toast-regression.mjs Git dışında. Backend/müşteri menüsü/karşılama/giriş/SMTP değişmedi. Frontend deploy yeterli; commit/push/deploy yapılmadı.

## 2026-11-16 — Grup adında klavye ipucu, filtrelerde yalnızca vurgu rengi

- Kullanıcının isteğiyle yerinde ad düzenlemenin onay/iptal düğmeleri kaldırıldı. Enter kaydeder, Escape iptal eder; input içinde küçük klavye ipucu ve kaydederken metin gösterilir. İpucu aria-describedby ile bağlandı, mobil klavyeye enterKeyHint=done eklendi. Filtre kutularındaki tikler kaldırıldı; seçili tema vurgu rengi ve aria-pressed korunur. Kullanılmayan ikon/stiller temizlendi; genel filtre tercihi AGENTS.md'ye kaydedildi.
- Kontrol: frontend üretim derlemesi/diff geçti (mevcut Vite paket boyutu uyarısı sürer). Chrome/gerçek admin + taklit API'de 1440/390/320 px Enter ile kaydetme/çevirilerin korunması, Escape ile API isteği göndermeden vazgeçme, alan içi ipucu/taşma, düğmelerin kalkması ve tiksiz seçimin listeye yansıması geçti. Çalışma zamanı hatası yok. Görüntüler/notlar docs/admin-groups altında; groups-minimal.mjs yerel/Git dışında.
- Sınırlar: canlı API, fiziksel telefon/telefon klavyesi ve Zen/Safari denenmedi. Önceki toast/filtre/modal değişiklikleri de hâlâ çalışma ağacındadır; kullanıcı henüz commit etmemiştir. Yeni bağımlılık/backend değişikliği yok. Frontend deploy yeterli; commit/push/deploy yapılmadı.

## 2026-11-16 — Ad düzenleme ipucu sağ uca taşındı

- Kullanıcı alt satırdaki ipucunun alanı kalınlaştırdığını belirtti. Alt padding/satır kaldırıldı; ipucu aynı alanın sağ ucunda dikey ortalandı. Web yaklaşık 42 px, mobil 46 px yüksekliğinde. İpucu için ayrılan alan yazıyla çakışmaz. Mobilde kısa Enter ipucu gösterilir; ad alanı düzenlerken son sütuna genişler. Enter/Escape ve erişilebilir açıklama korunur.
- Kontrol: frontend üretim derlemesi/diff geçti (mevcut Vite büyük paket uyarısı sürer). Chrome/gerçek admin + taklit API'de 1440/390/320 px tek satır yüksekliği, ipucunun sağda ve aynı hizada olması, metinle çakışmaması, Enter kaydı ve Escape iptali doğrulandı. Görüntü/not docs/admin-groups içinde güncellendi; groups-inline-hint.mjs Git dışında. Canlı sunucu/fiziksel telefon denenmedi. Frontend deploy yeterli; commit/push/deploy yapılmadı.

## 2026-11-16 — Ürün yönetimi: web çalışma alanı ve mobil alt pencereler

- Kullanıcı Ürünler sayfasını web/mobil için sade, özgün ve kolay hale getirmeyi istedi. Beş düzen yaklaşımı karşılaştırılıp fotoğraflı kompakt liste, kategori rayı, yerinde düzenleme ve gerektiğinde açılan ayrıntılar birleştirildi; beş ayrı prototip yapıldığı iddia edilmez. Webde solda gruplar/alt gruplar, telefonda aramalı kategori alt penceresi; yatay tablo/işlem sütunu kaldırıldı. Ad/fiyat doğrudan Enter ile kaydedilir, Escape vazgeçer; ipucu inputun sağ ucunda. Stok ve görünürlük doğrudan erişilir; üç nokta/sağ tık ayrıntı/görseller/silme açar. Fotoğrafa masaüstünde çift tık, mobilde dokunma ek görsel yükler; masaüstü hover galerisi korunur.
- Ürün formu webde sağ panel, mobilde alt pencere; sabit Kaydet, genel/alerjen-yaşam tarzı/çeviri/görseller ve içerik havuzu korunur. İsteğe bağlı boş diyet/alerjen seçimi için gereksiz ek onay kaldırıldı. Toplu fiyat, geri alma, varyantlar, içerik havuzu ve saatlik menü Araçlar içine alındı. Eski toplu fiyat sonrası satır satır animasyon/sayfa atlatma kaldırıldı; mevcut filtre/sayfa yenilenir. Toast sayfayı kaydırmaz. Düzenlenen modallar arka plana tıkla kapanmaz; X/Escape ve başarılı işlem kapanışı, istek kilidi/Tab döngüsü/odak dönüşü/hareket azaltma vardır.
- ProductsPage veri/işlem akışı sadeleştirildi; satır, tip/form dönüştürücü ve scoped CSS admin/products altına ayrıldı. AdminOverlay yalnızca bu ürün pencerelerinde kullanılır. Bekleyen görsellerin blob temizliği düzeltildi; ikinci dosya ilk önizlemeyi bozmuyor. Ürün kaydolup görsel yüklenemezse tekrar Kaydet aynı üründe devam eder. BulkPriceModal istek/üst bileşen render'ında sihirbazın başa dönmesi düzeltildi. Hata sonrası odak gövdeye dönerse Escape'in çalışmaması bulunup düzeltildi.
- Backend GET /products araması sayfalama öncesine alındı; toplam eşleşme sayısı da doğru. Önceden yalnızca mevcut sayfa aranıyordu. İşletme/grup/durum kapsamı ve isim eşleştirme yöntemi korunur. Gerçek Express route/auth ve taklit Prisma ile test backend/tests/products-search.test.mjs içine eklendi.
- Kontrol: frontend/backend üretim derlemeleri ve arama testi geçti (mevcut Vite büyük paket uyarısı sürer). Gerçek Chrome + AdminLayout/React StrictMode + taklit API'de 1440/768/390/320 px liste, uzun ad/taşma, ad/fiyat/virgüllü değer/Escape, görünürlük, grup/filtre, ürün oluştur/düzenle/sil ve ürün/varyant stokları geçti. 1440/320 px toplu fiyat önizleme hatası/seçenek fiyatı/uygulama/geri alma, çoklu fotoğraf, yükleme hatası sonrası tek ürün, form taslağı/hata/kapatma ve 320×480 kısa ekran kontrol edildi. URL ile 24. ürünü düzenleme, çeviri/diyet/alerjen koruma, içerik havuzu Escape, kapak sıralama/silme/ek görsel, hover galeri, gecikmiş arama, hareket azaltma, koyu mobil, kategori arama/odak dönüşü, Tab döngüsü ve artırılmış yazı boyutunda taşma geçti. Çalışma zamanı hatası yok. Değişen dosyalar/son farklar kontrol edildi.
- Sınırlar: canlı API/veritabanı, fiziksel cihaz/telefon klavyesi, ekran okuyucu ve Zen/iOS Safari denenmedi. Notlar ve sekiz görüntü docs/admin-products altında; yerel browser betikleri node_modules/.qr-check/products*.mjs Git dışında. Müşteri menüsü/karşılama/giriş/SMTP/Gruplar ve diğer panel sayfaları değiştirilmedi. Yeni bağımlılık/migration yok. Bu tur frontend ve backend birlikte deploy edilmeli. Commit/push/deploy yapılmadı.

## 2026-11-16 — Ürün formu sadeleştirme, ad önerileri ve sürüklenebilir galeri

- Kullanıcı oluşturma/düzenleme formunu kalabalık buldu; fiyat ve para biriminin birleşmesini, alerjenlerin ana ekrana taşınmasını, otomatik ürün bilgisi araştırmasını ve fotoğrafların ok yerine sürüklenmesini istedi. ProductModal üç bölüme indirildi: Ürün/Çeviriler/Görseller. Ad önde, birleşik fiyat/para birimi, ana açıklama ve küçük süre/kalori alanları; alerjen/tercihler ve özellikler aynı ekranda açılır küçük bölümlere alındı. Seçili etiket özeti kapalıyken görünür. Çeviriler/içerik havuzu ve mevcut ürün alanları korunur; mobil tek sütun, sabit Kaydet, X/Escape ve arka plana tıkla kapanmama devam eder.
- ProductNameField: iki karakterden sonra oturuma ait ürün arama API'si ve küçük Türkçe ad sözlüğünden öneriler. Kendi kayıtlı ürününü seçince yalnızca boş süre/kalori alanları alınır; sıfır ve elle girilmiş değerler değişmez. Alerjen/tercih aktarımı ayrı açık seçimle mevcut etiketlere eklenir. Genel ad sözlüğü beslenme değeri/alerjen üretmez. Klavye ok/Enter ve Escape, iptal edilen/gecikmiş istek, API hatasında yerel öneri desteği var.
- Edamam Nutrition Analysis/Recipe ve USDA FoodData Central birincil dokümanları araştırıldı; tarif/miktar/porsiyon olmadan ada göre kesin restoran kalorisi/alerjeni belirlenemeyeceği değerlendirildi. Harici servis veya ücretli plan bağlanmadı, env/anahtar eklenmedi, ürün verisi dışarı gönderilmedi. Harici tarif analizi için tarif/miktar/porsiyon ve sağlayıcı seçimi sonraki iştir; araştırma bağlantıları docs/admin-products/editor/README.md içinde. Bu tur otomatik doldurma kendi menü kayıtlarıyla sınırlıdır.
- ProductGallery mevcut dnd-kit paketlerini kullanır; yeni bağımlılık yok. Ok düğmeleri kaldırıldı, yalnızca silme kaldı. Eski ve yeni fotoğraflar aynı ızgarada fare/basılı tutma/klavyeyle sıralanır; yeni fotoğraf kapak yapılabilir. Yeni yüklemeler ve sıralama Kaydet ile yayınlanır. Mevcut fotoğraf silme önceki gibi anında kaydolur, bekleyen dosyayı silmek taslağı etkiler. Yükleme sonrası sıralama hatasında tekrar Kaydet dosyaları tekrar yüklemez. Taşıma sırasında Escape yalnızca taşımayı iptal etsin diye AdminOverlay'a dar kapsamlı olay sahipliği eklendi. Kullanılmayan ok/sıralama kodu kaldırıldı; süre/kalori için negatif/ondalık/Int sınırı kontrolü eklendi.
- Kontrol: frontend üretim derlemesi/diff geçti (mevcut Vite büyük paket uyarısı sürer). Gerçek Chrome/React StrictMode/AdminLayout ve taklit API ile 1440/390/320 px birleşik fiyat/para birimi/virgüllü fiyat, öneri/seçim ve kayıtlı süre/kalori, elle değerin korunması, açık alerjen aktarımı/diyet kaydı, İngilizce açıklama ve klavyeli fotoğraf sırası geçti. 1440 px fare ve 390 px Chrome dokunma olaylarıyla sıralama, yeni fotoğrafı kapak yapma, sıralama hatası sonrası dosya çoğaltmadan tekrar Kaydet ve API kapalıyken ad sözlüğü kontrol edildi. Escape taşıma iptali formu kapatmıyor. 320×480 kısa ekran, koyu mobil/hareket azaltma, boş/sıfır/negatif kalori, mevcut/bekleyen görsel silme ve URL'den grupta oluşturma geçti. Ana liste/inline düzenleme/durum/grup/filtre/form/stok/arama/ürün silme akışları 1440/768/390/320 px yeniden geçti. Çalışma zamanı hatası yok.
- Sınırlar: canlı API/veritabanı, fiziksel telefon/ekran klavyesi, ekran okuyucu, Zen/iOS Safari ve canlı harici sağlayıcı denenmedi. Yeni notlar/beş görüntü docs/admin-products/editor altında; yerel test betikleri node_modules/.qr-check/editor-*.mjs Git dışında. Backend/müşteri menüsü/karşılama/giriş/SMTP/diğer panel sayfaları değişmedi. Bu tur frontend deploy yeterli; commit/push/deploy yapılmadı.

## 2026-11-17 — Ürün görsel kutusunda yönetim ve sıralı fiyat animasyonu

- Kullanıcı Ürünler sayfasında çoklu görsel hover kutusunda sıralama/silme/tıklayıp değiştirme, toplu fiyat sonrası tek tek görsel geçiş ve SOFRANIN İÇİNDEKİLER yazısının kaldırılmasını istedi. Çoklu görsel kutusu etkileşimli nonmodal pencereye dönüştü; mevcut ProductGallery tekrar kullanılır. Sürükleme/klavye ile sıra, silme ve tıklayınca dosya seçici var; anında kaydeder. Etkileşim sırasında kutu sabit kalır, X/Escape kapatır, taşıma Escape ile iptal edilir. İşlem sonrası kutunun ürüne bağlı konumunda kayma bulundu ve busy değişiminde yeniden ölçülerek düzeltildi. Mobil dokunarak ek görsel ve ayrıntı galerisi korunur.
- Yeni POST /products/:id/images/replace mevcut görseli aynı indekste tek DB güncellemesiyle değiştirir; kapak/sayı korunur. Auth/işletme ve kaynak/dosya kontrolü var; geçersiz istek veya DB hatasında geçici yükleme temizlenir. Eski dosya paylaşılıyor olabileceği için diskten silinmez. Frontend hatada galeriye yeni veri uygulamaz, toast gösterir. Yeni bağımlılık/migration yok.
- AnimatedPrice sunucuda tamamlanan toplu fiyatları mevcut sayfada 220 ms aralık/550 ms sayı ve vurgu geçişiyle gösterir. Sunucu güncellemesi animasyon beklemez; sayfa/scroll/filtre değişmez. Elle düzenleme/filtre/sayfa/geri alma geçişleri temizler, azaltılmış harekette son fiyat doğrudan gösterilir; erişilebilir metin gerçek son fiyattır. Gereksiz üst yazı kaldırıldı, arama başlığı korunur. Mobil toplu fiyat testinde fieldset gövdesinin alt düğmeye taşması bulundu; scroll div dış kapsayıcıya alınarak çözüldü.
- Kontrol: frontend/backend üretim derlemeleri, son fark ve genişletilen backend ürün testi geçti (mevcut Vite paket boyutu uyarısı sürer). Gerçek Express/Multer + taklit Prisma ile görsel/kapak değiştirme, sıra/sayı, hatalı kaynak/dosya/eksik dosya, auth/işletme ayrımı, DB hatası/temizlik ve eski arama testleri geçti. Gerçek Chrome/React/AdminLayout + taklit API ile masaüstü hover içine geçiş/değiştir/sırala/sil, hata halinde eski görsel, istemsiz dosya seçici açılmaması, X sonrası odak ve konum kontrolü geçti. Toplu fiyatların önceden kayıtlı olduğu, görsel geçişin sırayla tamamlandığı ve scroll konumunun korunduğu doğrulandı. 390/320 px mobil toplu fiyat/taşma/hareket azaltma geçti; ana ürün akışları 1440/768/390/320 ve form/galeri/öneri akışları 1440/390/320 px tekrar geçti. Çalışma zamanı hatası yok.
- Sınırlar: canlı API/veritabanı, fiziksel cihaz, ekran okuyucu ve Zen/iOS Safari denenmedi. Notlar/dört görüntü docs/admin-products/interactions altında; yerel ürün hover/regresyon betikleri node_modules/.qr-check altında Git dışında. Diğer panel sayfaları/müşteri menüsü/karşılama/giriş/SMTP değişmedi. Bu tur frontend ve backend birlikte deploy edilmeli. Commit/push/deploy yapılmadı.

## 2026-11-17 — Ortalanmış ürün modalı ve 61 tariflik başlangıç kataloğu

- Kullanıcı büyük ürün yan panelini beğenmedi; ortalanmış modal, ad yazınca açıklama/alerjen/tercih/özellik doldurma ve gerekirse kendi veri merkezimizi istedi. Harici API'nin bağlı olmadığı açıklandı. Masaüstü formu 620 px genişlik/en fazla 740 px yükseklikte ortalanmış içerik modalına dönüştü; kısa sekmelerde içerik kadar küçülür. Mobil alt pencere/sabit Kaydet, içerik havuzu, çeviriler, görsel galerisi ve X/Escape/dış tık kuralları korunur.
- dishCatalog.ts 61 bilinen yemek/içeceğin ad/alternatif ad, özgün kısa açıklama, içerik, alerjen/tercih ve özellik taslağını içerir. Bunlar doğrulanmış işletme tarifleri değil, düzenlenebilir örnek reçetelerdir; formda kaynak ve içerik gösterilir. Katalog fiyat/fotoğraf/kalori/süre tahmini içermez, glutensiz/diyabetik garantisi üretmez. Kendi menü kayıtları önceliklidir ve kayıtlı bilgilerle boş alanları doldurur. Harici servis/anahtar/DB/migration eklenmedi; bu başlangıç kataloğu dosyadan yönetilir, merkezi yönetim ekranı/API henüz yoktur.
- Yeni üründe tam ad veya alternatif ad yazma/öneri seçme otomatik doldurur. Kısmi ad sadece önerir; genel Tavuk adında tarif varsayılmaz. dishDraft.ts elle girilen alanları/çevirileri ve sıfırı korur. Ad değişince yalnızca değiştirilmemiş otomatik alanlar geri alınır; diyet bayrakları/etiketleri birlikte korunur. Mevcut ürünü açmak otomatik tarifi değiştirmez; açık seçimle boş alanlar doldurulur. İkinci ad listesi temizlendi. Etiket kataloğundan silinmiş öneriler sessizce kaybolmaz; formda gösterilir, kullanıcı düzeltene/kaldırana kadar Kaydet engellenir.
- Kontrol: frontend üretim derlemesi, 61 tariflik veri/taslak testi (frontend/tests/dish-catalog.test.mjs) ve diff geçti (mevcut Vite paket boyutu uyarısı sürer). Gerçek Chrome/React StrictMode/AdminLayout + taklit API'de 1440/768/390/320 px ortalama/boyut/taşma, tam adla doldurma, tavuk pilav→menemen etiket değişimi, bilinmeyen adla otomatik metni temizleme, manuel açıklamayı koruma, kaydet/yeniden aç, kayıtlı ürün önerisi ve içerik havuzu/Escape geçti. İlk bilinmeyen adın yazılmasında props taslağını aynı nesneyle güncelleyen hata bulundu ve nesne kopyasıyla düzeltildi. Koyu mobil/hareket azaltma, kısmi öneri seçimi ve silinmiş etiket için görünür kayıt koruması da geçti. Ana ürün akışları 1440/768/390/320 px tekrar geçti; çalışma zamanı hatası yok.
- Sınırlar: canlı API/veritabanı, fiziksel cihaz/ekran klavyesi, ekran okuyucu ve Zen/iOS Safari denenmedi. Notlar/dört görüntü docs/admin-products/catalog-modal altında; yerel tarayıcı betikleri node_modules/.qr-check/catalog-*.mjs Git dışında. Müşteri menüsü/karşılama/giriş/SMTP/diğer panel sayfaları/backend değişmedi. Gerçek tarif/porsiyon analizi ve merkezi katalog yönetim ekranı sonraki işlerdir. Bu tur frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-17 — Ürün önerilerine gerçek ücretsiz tarif API bağlantısı

- Kullanıcı yerel katalog yerine ücretsiz yemek API bağlantısını istedi. Tiny Plates ücretsiz ticari planı seçildi (yayımlanan kota 50/gün, 300/hafta; kart gerekmez). Kullanıcı anahtarı kendisinin verdiği açık talimatla yerel backend/.env dosyasına eklendi; dosyanın Git dışında olduğu doğrulandı. Anahtar örnek env, frontend, test veya belgelere yazılmadı. Sunucuda ayrıca tanımlanıp backend yeniden başlatılmalıdır.
- Kimlik doğrulaması/işletme kapsamı arkasında ürün tarif arama/ayrıntı uçları; sunucuda sabit API adresi ve Bearer anahtarı, süre sınırı, sınırlı önbellek/aynı isteği birleştirme ve kota beklemesi eklendi. Tiny Plates önceliklidir. Anahtar bulunmayan geliştirme ortamı için TheMealDB ücretsiz test bağlantısı hazırlandı; test anahtarı ticari üretimde reddedilir. Üretimde bu alternatif için supporter anahtarı gerekir.
- Ad alanında en az üç karakter ve 900 ms bekleme sonrası çevrimiçi öneriler, kaynak etiketi ve seçince ayrıntı doldurma var. Kendi menüsü/61 tariflik yerel katalog korunur. Çevrimiçi kaynak çalışmaz/kota dolarsa form çalışır. Tarif alınırken Kaydet bekler; yeni ad eski isteği iptal eder. Elle düzenlenmiş alanlar korunur. Menüde aynı adlı kayıt varsa kendi ürün önerisi önceliklidir.
- Açıklama/içerik/özellik, kaynağın bildirdiği alerjen/vegan/vejetaryen, yalnızca porsiyon başına kcal ve gerçek hazırlık süresi alınır. Eksik alan tahmin edilmez; glutensiz/diyabetik garantisi çıkarılmaz. Standart panel kataloğunda karşılığı olmayan alerjenler sessizce silinmez. Kaynak yayıncı bağlantısı ve alerjen açıklaması gösterilir. Fiyat/fotoğraf/yapılış metni alınmaz. Yaygın Türkçe arama ve ad/içerik karşılıkları vardır; bu tam çeviri değildir, bilinmeyen adlar özgün dilinde kalabilir.
- Kontrol: frontend/backend üretim derlemeleri, mealdb/tinyplates/products-search ve dish-catalog testleri geçti (mevcut Vite paket boyutu uyarısı sürer). Gerçek Tiny Plates anahtarıyla tav araması dört tarif getirdi; Portakallı tavuk ayrıntısı 20 içerik, alerjenler, 597 kcal/porsiyon ve 40 dk hazırlık döndürdü. Bunlar kaynak tarifin değerleridir, işletmenin reçetesi için ölçülmüş değerler değildir. Gerçek TheMealDB arama/ayrıntısı da doğrulandı.
- Chrome/gerçek React AdminLayout ile gerçek Tiny Plates arama/ayrıntı yanıtları 1440/390/320 px formda kontrol edildi: öneri/seçim, kaynak, alan doldurma, kaydetme isteği verisi ve taşma geçti. Kayıt API/veritabanı bu tarayıcı testinde taklittir; canlı veritabanına ürün eklenmedi. Taklit yanıtlarla üç boyutta kota/eksik anahtar, bekleyen ayrıntıda Kaydet kilidi, eski ayrıntıyı iptal ve yerel katalogla devam geçti. Çalışma zamanı hatası yok.
- Sınırlar: fiziksel telefon, ekran klavyesi/ekran okuyucu, Zen/Safari, canlı veritabanında kayıt ve sunucu deploy kontrolü yapılmadı. Notlar/altı görüntü docs/admin-products/recipe-api altında; yerel tarayıcı betikleri node_modules/.qr-check altında Git dışında. Müşteri menüsü/karşılama/giriş/SMTP/diğer panel sayfaları değişmedi. Yeni bağımlılık/migration yok. Frontend ve backend birlikte deploy edilmeli. Commit/push/deploy yapılmadı.
- Son regresyon: ana ürün işlemleri 1440/768/390/320 px tekrar geçti. Express tarif uçlarında Tiny Plates önceliği/ayrıntısı/kota yanıtı ve sağlayıcı kota beklemesi testleri geçti. Son Git farkları kontrol edildi; anahtar Git kapsamı dışında kaldı.

## 2026-11-17 — Ürün modalında başlık ve alan sadeleştirmesi

- Grup/fiyat alanları eşit yükseklik/genişlik, kenarlık ve etiket satırlarıyla hizalandı. Hazırlanma/kalori sayı okları forma özel gizlendi; sayısal alan davranışı ve doğrulama korundu.
- Önerilen ürün başlığın yanına yıldızlı, erişilebilir seçime taşındı; alt önerilen/menüde aktif satırı ve kullanılmayan stilleri kaldırıldı. Mevcut gizli/aktif ürün durumu ve yeni ürün varsayılanı korunur; görünürlük listeden yönetilir. Kaydet sırasında başlık seçimi de kilitlenir.
- Ad alanındaki ücretsiz geliştirme/API arama durum yazıları kaldırıldı. Alanın alt boşluğu sıfırlandı, öneriler 4 px aşağıda açılır; liste kısa telefonda Kaydet alanının üstünde kendi içinde kayar. API doldurma/kaynak ve hata bilgileri korundu.
- Kontrol: frontend üretim derlemesi ve son fark kontrolü geçti; mevcut Vite paket boyutu uyarısı sürer. Chrome/gerçek React AdminLayout + taklit API ile 1440/768/390/320 px (320×480 dahil) eşit alan ölçüleri, başlık konumu/önerilen seçimi ve kayıt verisi, sayı oklarının gizlenmesi, teknik arama yazısının olmaması, 4 px aralık, kısa ekranda öneri listesinin Kaydet'e taşmaması ve sayısal alan kaydı doğrulandı. Gizli ürünü düzenleyip kaydetmenin ürünü aktifleştirmediği kontrol edildi. Çalışma zamanı hatası yok.
- Sınırlar: fiziksel cihaz, Zen/Firefox/Safari, ekran okuyucu ve canlı API/veritabanında kayıt denenmedi. Notlar/görseller docs/admin-products/modal-polish altında; yerel test betikleri node_modules/.qr-check Git dışında. Yalnızca ürün formu/arama/stilleri değişti; backend, müşteri menüsü, karşılama, giriş/SMTP ve diğer sayfalar değişmedi. Bu tur frontend deploy yeterli. Commit/push/deploy yapılmadı.
## 2026-11-17 — Açıklamalı ve animasyonlu öne çıkar seçimi

- Kullanıcı Önerilen düğmesini belirsiz buldu; daha iyi tasarım, animasyon ve seçilince açıklayıcı toast istedi. Başlıktaki seçim Öne çıkar / Menünün üstünde göster metinleri, seçili durumda Öne çıkarılacak ve küçük durum anahtarıyla yenilendi. Yıldız kısa dönüş/ölçek hareketi yapar; azaltılmış harekette animasyon/geçişler kapanır. Klavye/dokunma, aria-checked ve gönderim sırasında kilit korunur.
- Seçimde mevcut AdminToast üzerinden Bu lezzet başrolde! Kaydettiğinde menünün üstündeki önerilen ürünler arasında görünecek mesajı; kaldırınca kategorisinde kalacağı ve Kaydet gerektiği bildirilir. Seçim yalnızca taslağı değiştirir; anında API kaydı veya yayın yoktur. Toast 4 sn sonra kapanır, hover/odakta bekler ve X ile kapanır; form akışını itmez. İlk mobil kontrolde başlığı örtmesi görüldü ve ürün modalına özel sınıfla Kaydet üstüne taşındı; diğer sayfaların toast konumu değişmedi.
- Kontrol: frontend üretim derlemesi geçti; mevcut Vite paket boyutu uyarısı sürer. Gerçek Chrome/React StrictMode/AdminLayout ve taklit API ile 1440/768/390/320 px (320×480 dahil) seçim/kaldırma/klavye, yıldız animasyonu, toast otomatik/X kapanması, yalnızca taslak güncelleme, Kaydet isteğinde önerilen işareti ve formda kayma olmaması geçti. Mobil bildirimin seçimi veya Kaydet'i örtmediği kontrol edildi. Koyu kısa telefon ve hareket azaltma geçti; çalışma zamanı hatası yok.
- Sınırlar: fiziksel cihaz, ekran okuyucu, Zen/Safari ve canlı veritabanı kaydı denenmedi. Notlar/görseller docs/admin-products/featured-control altında; test betikleri node_modules/.qr-check Git dışında. Backend/müşteri menüsü/karşılama/giriş/SMTP/diğer panel sayfaları değişmedi; ortak toast'a sadece isteğe bağlı sınıf desteği eklendi. Yeni bağımlılık/migration yok. Bu tur frontend deploy yeterli. Commit/push/deploy yapılmadı.
## 2026-11-17 — Vitrin Görselleri sayfası ve mobil görsel yönetimi

- Kullanıcı admin Vitrin Görselleri sayfasının web/mobil için daha yaratıcı, sade ve gereksiz alanlardan arınmış tasarımını istedi. Küçük görselli tablo, İşlem sütunu, tekrarlanan ikonlar/açıklamalar ve sürekli sıralama okları kaldırıldı. Afişler geniş görsel, hikâyeler dikey fotoğraf kartlarıyla gösterilir. Afişler/Hikâyeler sekmeleri, türe göre tek ekleme düğmesi; karta/adına tek tıklamayla düzenleme, doğrudan görünürlük ve üç nokta/sağ tık menüsü var. Uzun adlar kesilmez. Fotoğraf/ürün bağlantısı eksik kayıtlar yayımlanmış gibi sayılmaz; Tamamla doğrudan düzenlemeyi açar.
- Mobilde afişler tek sütun, hikâyeler iki sütun; yatay kaydırma yok. İşlemler alttan açılır. Masaüstünde tutamak/fare/ok tuşlarıyla sıralama, tüm ekranlarda menüden Öne taşı/Geri taşı vardır. Afiş ve hikâye sıraları ayrı kalır. Yeni banner sıralama da mevcut bulk uçla çalışır; hata halinde arayüz önceki sıraya döner.
- Yalnızca bu sayfada kullanıldığı doğrulanan ShowcaseModal/StoryModal, admin/showcase altında ortak editör/kart/tipler/scoped CSS ile değiştirildi. Tek editörde fotoğraf/ürün, hikâyede 3/5/8 ve 2–30 sn özel süre, afişte isteğe bağlı bağlantı, başlık/alt başlık/dil/otomatik çeviri korunur. Yazılar/çeviriler kapalı bölümde tutulur. Webde ortalanmış, mobilde alttan açılan/içi kayan pencere ve sabit Kaydet var. Dış tık kapatmaz; X/Escape kapatır, işlem sırasında engellenir. Silme başarısızsa pencere açık kalır; başarılı silme sonrası odak ekleme düğmesine döner.
- Sayfa ve form hataları ele alındı; toast yerleşimi itmez. Fotoğraf yükleme ortak api yardımcısına geçti: HTTP hataları artık başarı sayılmaz, API adresi ve session/local token korunur. Oluşturulan kimlik yüklemeden önce tutulur; başarısız fotoğraf sonrası tekrar Kaydet yeni kayıt oluşturmaz. 8 MB/tür, fotoğraf/ürün/süre doğrulaması; bozuk fotoğraf yedeği, boş liste/ilk yükleme tekrar deneme ve 200 üzeri ürün sayfalaması eklendi. API öneki olan kurulumlarda çift adres eklenmesi ve blob önizlemesine yanlış önek gelmesi düzeltilip doğrulandı.
- Kontrol: frontend üretim derlemesi geçti; mevcut Vite paket boyutu uyarısı sürer. Chrome/gerçek React StrictMode/AdminLayout + taklit API ile 1440/768/390/320 px (320×480 dahil) afiş/hikâye/uzun ad/taşma, düzenleme, Türkçe başlık ve mevcut İngilizce çeviri, durum, sıralama, süre, ekle/sil ve fotoğraf hatası sonrası tek kayıtla tekrar dene geçti. Ek kontroller: fare sürükleme/klavye sıralama; yükleme/sıra/durum/kaydet/sil hataları ve taslağın korunması; busy X/Escape; dosya/ürün/süre; 201. ürün; kısa koyu mobil/büyük kök yazı boyutu/hareket azaltma; işlem menüsü dış tık/Escape; ilk afiş ve bağlantıyı boş bırakma; eksik kaydı tamamlama ve silme sonrası odak geçti. API önekiyle kayıtlı fotoğraf/blob önizlemesi/session token yükleme geçti. Çalışma zamanı hatası yok.
- Temizlik: index.css içinden sadece artık referansı bulunmayan admin hikâye listesi/eski grid/modal stilleri kaldırıldı; müşteri story-viewer/public-showcase stilleri korundu. Backend, müşteri menüsü/karşılama, tema editörü, ürünler, giriş/SMTP ve diğer panel sayfaları değişmedi. Bağımlılık/migration yok.
- Sınırlar: API/veritabanı/dosya kalıcılığı testlerde taklittir; canlı veritabanında değişiklik yapılmadı. Fiziksel telefon/ekran klavyesi, ekran okuyucu, Zen/Firefox/Safari denenmedi. Görüntü ve notlar docs/admin-showcase altında; test betikleri node_modules/.qr-check/showcase* altında Git dışında. Test fotoğrafları aynı yerel görsele yönlendirilir, uygulama gerçek kayıt URL'lerini kullanır. Bu tur frontend deploy yeterli. Commit/push/deploy yapılmadı.
## 2026-11-17 — Vitrin pencerelerinde ürün bağlantısı seçici

- Kullanıcı, afiş/hikâye modalındaki "Menüde göster" kutusunun gereksiz olduğunu (görünürlük karttaki Yayında anahtarıyla yönetiliyor) ve "Bağlantılı ürün" açılır listesinin çok ürünlüde kötü olduğunu bildirdi; aynı davranış hikâye ve ekleme modallarında da istendi. Barkod sayfasına sonra geçilecek.
- Onay kutusu kaldırıldı (kullanılmayan `.sc-visible` CSS'i de silindi). Yeni kayıt yayında başlar, düzenlemede mevcut durum korunur. Açılır liste yerine form içinde ürün kutucuğu ve yeni `ProductPicker` (aranabilir, gruplara bölünmüş, fotoğraflı/fiyatlı, tek dokunuşla seçim; grup süzgeci küçük panel; klavye ↑/↓/Enter; Türkçe harf toleranslı arama). Afişte bağlantı X ile kaldırılır, hikâyede ürün zorunlu ve eksikse vurgulanır. Dış tık kapatmaz, Escape önce panel/seçici, sonra pencere; kaydederken kilit.
- `ProductOption` tipi grup adı/görsel/fiyat/pasiflik alanlarıyla genişledi (API zaten döndürüyor); sayfa veri çekimi değişmedi. Ek olarak ShowcasePage'de silme sonrası odak yarışı düzeltildi (odak artık düğme etkinleşince verilir).
- Doğrulama: TypeScript ve üretim derlemesi; yeni `showcase-picker.mjs` (1440/390/320×480, 260 ürün) ve eski vitrin paketi (1440/768/390/320, silme sonrası odak 3 tekrar) geçti. Çalışma zamanı hatası yok. Fiziksel telefon/ekran klavyesi/ekran okuyucu denenmedi. Not: `sahne-browser.mjs` tam paketinin mobil menü adımı, kullanıcının kaldırdığı kategori şeridini ve eski yan menüyü arıyor; bu tur değiştirilmedi (yalnızca `signin` senaryosu güncel).
- Notlar/görüntüler docs/admin-showcase. Backend/API değişmedi; yalnızca frontend deploy yeterli. Commit/push/deploy yapılmadı.

## 2026-11-17 — Yarım kalan Barkod Yazdır ekranının devralınması

- Kullanıcı Claude'un yarım kalan Barkod Yazdır çalışmasının kontrol edilmesini, tasarımın bozulmamasını ve eksiklerin tamamlanmasını istedi. Devralınan BarcodePage + admin/barcode bileşen düzeni korundu. QR Menü/Masalar/Kampanyalar, renk/çerçeve/logo/şablon, canlı kart, mobil araçlar, kopyalama, PNG/SVG ve kağıt/toplu yazdırma akışları incelendi.
- Özel VIP 3/Özel-3 masa adlarının otomatik ada dönmesi düzeltildi. Grup/önek güncellemesi sadece otomatik adları yeniler. Grup formu üst bileşen bildirimi/logo güncellemesinde taslağı sıfırlamaz. Sunucu grup GET'i başarısızsa varsayılan/yerel liste sunucuya otomatik PUT edilmez; yerel kopya kullanıldığı bildirilir. Yükleme/iptal durumu ele alındı.
- Eski genel baskı visibility:hidden kuralıyla çakışan yeni çıktı görünür yapıldı; diğer sayfaları gizleme yalnızca aktif barkod baskısında uygulanır ve sınıflar işlem sonunda kaldırılır. Font/logolar için sınırlı bekleme ve zamanlayıcı temizliği eklendi. QR'lara dört modül kenar payı, URL parametre kodlaması; logo HTTP hata kontrolü ve güncel ayarlarda silinen logoyu kaldırma düzeltmesi yapıldı. Azaltılmış harekette fare eğilmesi durur. Geciken kampanya adı yanıtının yeni seçimi/taslağı ezmesi engellendi.
- Tablet/telefonda masa seçimlerini örten sabit önizleme ve negatif yatay boşluk düzeltildi. 320 px alt araç başlıkları ayrıldı. Claude'un görsel tasarım dili korunur; backend/API, diğer sayfalar ve bağımlılıklar değişmedi. Yeni kalıcı test frontend/tests/barcode-layout.test.mjs: A4/A5/80 mm/58 mm tüm kart sayıları, baskı alanına sığma, özel adların korunması ve okuma sırasında veriyi değiştirmeme geçti.
- Doğrulama: frontend/backend derlemeleri geçti; son frontend derlemesi de geçti (mevcut Vite paket boyutu uyarısı sürer). Gerçek Chrome/React AdminLayout + taklit API ile 1440/1024/768/390/320 px paketli akışlar, paketsiz görünüm, masa/grup/kampanya işlemleri, ad hatasından geri alma, dış tık/onay, kopyalama/PNG/SVG, yazdırma kapsamları, çağrı bağlantısı, sunucu hataları, boş liste, 60 masa/koyu uzun adlar kontrol edildi. Logolu renkli SVG/PNG ve A4/A5/80 mm/58 mm 203 DPI baskı görünümündeki QR'lar gerçek jsQR çözücüsüyle doğru menü/masa URL'si olarak okundu. Baskı alanı görünürlüğü, sayfa/kart sayıları, mm ölçüleri ve sonrasında kök sınıf temizliği geçti. GET hatasında sıfır sunucu PUT'u ve grup taslağının logo güncellemesinde korunması ayrıca geçti. Son ek dar araç/genişlik ve gecikmeli kampanya yanıtı otomasyonunun tamamlanma çıktısı oturum kesildiği için alınamadı; bunlar ek doğrulanmış sonuç olarak sunulmadı.
- Sınırlar: gerçek veritabanı/işletme verisi değiştirilmedi. window.print/afterprint testte taklittir; gerçek Chrome print CSS'i render edilmiştir. Fiziksel yazıcı, native yazıcı penceresi, Zen/Safari, fiziksel telefon klavyesi/ekran okuyucu denenmedi. Notlar/görseller docs/admin-barcode-review; test betikleri node_modules/.qr-check/barcode* altında Git dışında. Örnek QR'lar localhost test adreslerine gider. Sadece frontend deploy yeterli. Commit/push/deploy yapılmadı.
## 2026-11-17 — Toplu Çeviri: masaüstü ve mobil çalışma alanı

- Barkod ekranındaki sade panel diliyle Toplu Çeviri yeniden düzenlendi. Hedef diller üstte, içerik türleri masaüstünde solda; telefonda dil ve içerik seçimleri iki sütunda. Yatay sekme kaydırması kaldırıldı; uzun metinler satıra yayılır. Seçilen alanlar hafif mavi vurgulanır, ana çeviri işlemi liste sonunda yer alır.
- Tekrarlanan mobil dil özeti ve kullanılmayan bildirim stilleri kaldırıldı. Sayfayı aşağı iten bildirim yerine mevcut animasyonlu, kendiliğinden kapanan AdminToast kullanıldı. Sonuç inceleme alanı tek sütuna uyarlanır; hareket azaltma tercihi korunur.
- Hedef dil, alan seçimi, kategori klavye geçişleri, paket yetkisi, çeviri API istekleri, başarılı sonuçların otomatik kaydı ve kısmi hata düzenleme/kayıt mantığı değiştirilmedi. Yeni bağımlılık veya backend değişikliği yok.
- Kontrol: frontend TypeScript/Vite üretim derlemesi geçti; mevcut paket boyutu uyarısı sürüyor. Gerçek Chrome + AdminLayout + taklit API ile 1440/768/390/320 px yatay taşma, uzun ürün adı, çeviri ve otomatik kaydetme, tamamlandı durumu geçti; pageerror yok. Son mobil CSS sadeleştirmesi de tarayıcıda tekrar doğrulandı. Görüntüler docs/admin-bulk-translate altında.
- Sınırlar: canlı çeviri servisi/veritabanı kullanılmadı; fiziksel telefon, Safari/Zen, kısmi hata ve paket aktivasyonu bu tur uçtan uca denenmedi. Commit/push/deploy kullanıcıya bırakıldı.

## 2026-11-17 — Panel başlık standardı ve Hesap servisi

- Ortak PageHeading eklendi; mevcut PageHeader da bu bileşeni kullanır. Başlık 24 px/600, alt metin 13 px; isteğe bağlı tek açıklama veya kayıt sayısı. Gruplar, Ürünler, Vitrin ve Barkod aynı yazı stilini kullanır. Gruplar/Ürünler üst etiketleri ve nokta süsü, Toplu Çeviri ikinci büyük başlığı ve dil özeti kaldırıldı. Ürünler altına kayıt sayısı kondu. Mobilde açıklamayı gizleyen eski ürün kuralı temizlendi. Standardın devamı AGENTS.md'ye kaydedildi.
- Müşteri servis listesinde Garson sonrasına Hesap eklendi; type=bill ve mevcut masa/kod/tekrar çağrı korumalarıyla gönderilir. Başarılı bildirim Hesap istendi der ve hesap ikonu gösterir. Servis sayısı dinamik. Nargile için duman yerine özel çizgi nargile SVG'si hem seçimde hem bildirimde kullanılır.
- Admin bildirim listeleri bill türünü zaten tanır; ancak servis doğrulayıcısı reddediyordu. Backend kabul listesine bill eklendi; hesap talebine sipariş eklenmesi hâlâ reddedilir. Şema değişmedi. Backend deploy da gereklidir.
- Kontrol: frontend/backend üretim derlemeleri geçti (mevcut Vite paket boyutu uyarısı). Backend service-request testi hesap kabulü, sipariş reddi ve eski servis/plaka kontrolleriyle geçti. Chrome'da ortak başlık bileşeni gerçek sayfa CSS sınıfları altında 1440/390/320 px aynı 24 px ölçüde, alt metin görünür; servis sırası, bill POST gövdesi/masa numarası, başarı bildirimi ve yatay taşma kontrolü geçti. Toplu Çeviri gerçek AdminLayout ile 1440/768/390/320 px ve otomatik kayıt akışı tekrar geçti.
- Sınırlar: tarayıcı API yanıtları taklittir; canlı işletmeye çağrı gönderilmedi. Fiziksel telefon ve Safari/Zen denenmedi. Diğer admin sayfalarının tüm işlevleri yeniden test edilmedi. Görseller docs/header-service-review ve güncel docs/admin-bulk-translate altında. Commit/push/deploy yapılmadı.

## 2026-11-17 — Oyun Ekranı yönetiminin yenilenmesi

- Ortak başlık standardı korundu. Dört tekrarlı ayar kutusu yerine masaüstünde oyun seçkisi ve seçilen oyuna ait sahne düzeni yapıldı. Hafıza kartları, XOX çizgisi, soru kartı ve sipariş fişi CSS/ikon kompozisyonlarıdır; geçiş/hover hareketleri kısa, hareket azaltma tercihinde kapalıdır. Mobilde tek sütun; oyun adına veya Dene'ye dokununca deneme alttan açılır.
- Ana anahtar ve oyun anahtarları mevcut PUT API'sine anında kaydeder. Ana anahtar kapanınca bireysel seçimler korunur. Hatalı GET'te varsayılanları yazmaya izin verilmez; tekrar deneme sunulur. Tek işlem kilidi ve toast kullanıldı.
- Hafıza, Dedektif ve Blitz denemelerinde mevcut gerçek oyun bileşenleri kullanılır. Kaydedilen görsel çiftleri/zorluk ve özel sorular denemeye aktarılır. XOX denemesi aynı cihazda iki tarafı oynatan yerel bir önizlemedir; müşteri masa odalarına katılmaz. Blitz denemesinde örnek ürünler kullanıldığı belirtilir. Müşteri oyun kodu/tema/işleyişi değiştirilmedi.
- İki ayar penceresi AdminOverlay'a taşındı: arka plan kapatmaz; X/Escape, odak yönetimi ve mobil alt pencere desteklenir. Kaydetme/yükleme sürerken kapanmaz. Kayıt başarısızsa taslak açık kalır. Gereksiz Vazgeç düğmeleri kaldırıldı. Hafıza havuzundaki iç içe button hatası ayrıldı, görsel/çift kaldırma düğmelerine erişilebilir ad eklendi. Görsel işlem bildirimleri toast oldu; soru alanı doğrulaması kalıcı kaldı.
- Kontrol: son frontend üretim derlemesi geçti; mevcut Vite paket boyutu uyarısı sürüyor. Gerçek Chrome + AdminLayout + taklit API ile 1440/1024/768/390/320 px, 320x480 kısa ekran, ana/tekil aç-kapat ve seçim koruma, görsel yükleme/eşleme/kayıt, soru doğrulama ve kayıt, hatalı kayıtta taslağın korunması, işlem sürerken Escape engeli, dış tıkla kapanmama, dört oyun denemesi, yenilemede kayıt, GET hatasında sıfır PUT/tekrar deneme geçti. Koyu tema görsel incelendi; azaltılmış harekette sahne animasyonunun none olduğu doğrulandı. Yatay belge taşması ve JavaScript/React console hatası yok. Son fark kontrolü temiz.
- Sınırlar: gerçek veritabanı/yükleme servisi kullanılmadı. Fiziksel telefon, ekran klavyesi, ekran okuyucu, Safari/Zen ve gerçek XOX çoklu cihaz eşleşmesi bu tur denenmedi. Backend/bağımlılık değişikliği yok, frontend deploy yeterli. Görseller/notlar docs/admin-games-review; yerel tarayıcı betiği node_modules/.qr-check/games.mjs (Git dışında). Commit/push/deploy yapılmadı.

## 2026-11-17 — Raporlar / İstatistikler sayfasının yenilenmesi

- Ortak başlık standardı korundu. Beş tekrarlı tablo+pasta grafik bloğu yerine ürün/grup sıralamaları ve Diller/Cihazlar/Sistemler sekmeli dağılım alanı yapıldı. Uzun adlar kesilmeden satıra yayılır, telefonda tek sütun kullanılır. Gereksiz filtre aç/uygula düğmeleri kaldırıldı; ay/yıl değişimi doğrudan uygulanır, yıllık seçim ve yenileme korunur.
- Sıralama çubukları kademeli dolar; sayılar görünür alana girince 750 ms boyunca yükselir. Bölümler kaydırırken belirir, SVG dağılım halkası çizilir; dokunma/klavye ile seçilen dil/cihazın payı merkezde gösterilir. Hover vurguları yerleşimi oynatmaz. Hareket azaltma tercihinde tüm animasyonlar kapalıdır. Yeni bağımlılık eklenmedi; eski StatsBlock ve sayfaya özel Recharts kullanımı kaldırıldı. Recharts Dashboard'da kullanıldığı için paket kaldırılmadı.
- API'nin döndürdüğü ilk 10 ürün/grup toplamı, kapsamı açıkça yazılarak gösterilir; tekil ziyaretçi, satış veya gerçek olmayan büyüme oranı üretilmez. Dil/cihaz/OS kapsamları korunur. Demo modu örnek olarak belirtilir.
- Tarih aralıkları metin olarak üretilir; eski yerel Date → UTC dönüşümünün Türkiye'de ay başlangıcını bir gün geri kaydırması düzeltildi. Eski istekler AbortController ile iptal edilir; yeni dönem etiketi altında eski rapor gösterilmez. Kaynaklardan biri başarısızsa diğerleri görünür; başarısız bölümde tekrar deneme vardır. Boş/negatif/sonlu olmayan sayılar güvenli ele alınır.
- Kontrol: son frontend üretim derlemesi geçti (mevcut paket boyutu uyarısı sürüyor). frontend/tests/stats-model.test.mjs üç saat dilimi, artık yıl, ay/yıl sınırları, bozuk sayılar ve sıralama kontrolünden geçti. Gerçek Chrome/AdminLayout + taklit API ile 1440/1024/768/390/320 px, uzun isimler, dönem/yıl GET parametreleri, geç dönen eski yanıt, dağılım sekmeleri/klavye ve yüzde seçimi, kısmi sunucu hatası/tekrar deneme, boş ve bozuk veri, koyu tema, azaltılmış hareket ve demo modunda sıfır rapor API isteği doğrulandı. Yatay belge taşması ve JavaScript/React console hatası yok. Son fark kontrolü temiz.
- Sınırlar: canlı veritabanı/istatistik servisi kullanılmadı; fiziksel telefon/ekran okuyucu/Safari/Zen test edilmedi. Backend/API ve diğer rapor sayfaları değiştirilmedi; yalnızca frontend deploy yeterli. Görseller/notlar docs/admin-stats-review; yerel Chrome betiği node_modules/.qr-check/stats.mjs altında Git dışında. Commit/push/deploy yapılmadı.

## 2026-11-17 — İstatistik sıralama panellerinin eşitlenmesi

- Ürün/grup panelleri masaüstünde eşit genişlik ve 620 px yüksekliğe getirildi; telefonda tek sütunda her biri 560 px. Başlık/alt açıklama sabit; uzun sıralama listesi kendi içinde dikey kayar. Liste klavyeyle odaklanabilir, adlar kesilmez.
- Kontrol: frontend üretim derlemesi geçti (mevcut paket boyutu uyarısı). Chrome'da 1440/1024/768/390/320 px panel genişlik/yükseklik eşitliği, listenin iç kaydırması ve odaklanması, yatay taşma olmaması doğrulandı; JavaScript/React hatası yok. Görseller docs/admin-stats-review/equal-panels-*.png. API/veri ve diğer alanlar değiştirilmedi. Fiziksel cihaz denenmedi; commit/push/deploy yapılmadı.

## 2026-11-18 — Öneri Kutusu ve istatistik alan temizliğinin tamamlanması

- İstatistiklerde Menü görüntülenmeleri / Satış veya sipariş adedi içermez yazıları ve eski boşluk alanı kaldırıldı. Demo modu bilgisi yalnızca başlık yanındaki küçük rozette korunur.
- Öneri Kutusu masaüstünde liste + okuma alanı, mobilde tek sütun liste ve alttan açılan ayrıntı olarak yenilendi. Not giriş/okuma animasyonları, zarf biçimli boş durum, panel renkleri, hareket azaltma ve uzun metinler desteklenir. Aynı notta tekrar eden aksiyonlar seçilen notun okuma alanına taşındı.
- Arama, okunmamış filtresi, puan/iletişim bilgileri, okundu işaretleme ve mevcut WhatsApp/e-posta uygulamasında yanıt akışı korunur. Sayfalama mevcut API üzerinden 20 kayıtla uygulanır; son sayfadaki son not silinince geçerli sayfaya dönülür. Stale GET yanıtları iptal edilir. Okundu/silme hataları toast ile gösterilir, veri başarılı yanıttan önce kaldırılmaz. Silme için yerinde onay vardır; mobil pencere arka planla kapanmaz, işlem sürerken X/Escape engellenir. Başarılı silmeden sonra aramaya odak döner.
- Önceki turda uygulama ve derleme bitmişti; son test iki zarf görseline eşleşen seçicide durmuş, tekrar çalıştırma kota nedeniyle başlatılamamıştı. Test seçicisi görünür gelen kutusuna daraltıldı; bugün tüm tarayıcı paketi ve frontend üretim derlemesi başarıyla tamamlandı (mevcut Vite paket boyutu uyarısı sürer).
- Chrome/AdminLayout + taklit API ile 1440/1024/768/390/320 px; arama/geciken yanıt, filtre, okundu/silme başarı ve hataları, sayfalama/son kayıt, kısa mobil okuma ve yanıt penceresi, dış tık/Escape/işlem kilidi, yükleme hatası/tekrar deneme, boş/koyu tema ve azaltılmış hareket kontrolü geçti. İstatistiklerde kaldırılan iki yazının yokluğu da doğrulandı. JavaScript/React hatası veya yatay belge taşması yok. E-posta URL'si window.open taklidiyle kontrol edildi; gerçek mesaj gönderilmedi.
- Sınırlar: fiziksel telefon, ekran klavyesi, ekran okuyucu ve Safari/Zen denenmedi; canlı veri değiştirilmedi. Backend/diğer rapor sayfaları değiştirilmedi; frontend deploy yeterli. Görseller ve kontrol notları docs/admin-suggestions-review altında. SUNUCU-KOMUTLAR.txt dosyasındaki kullanıcı değişikliği bu işe dahil edilmedi. Commit/push/deploy yapılmadı.

## 2026-11-18 — Şikayet Kutusu ve ortak geri bildirim gelen kutusu

- Şikayet Kutusu, panel başlık standardıyla masaüstünde liste + ayrıntı, mobilde tek sütun liste ve alttan açılan okuma alanına geçirildi. Arama, okunmamış filtresi, isim/iletişim bilgileri, okundu işaretleme, silme ve WhatsApp/e-posta uygulamasında yanıt hazırlama korunur. Tekrar eden kart aksiyonları okuma alanına taşındı. Şikayetlerde puan alanı yok; mesaj ikonu ve şikayete uygun metinler kullanılır. Okundu, çözüldü gibi sunulmaz.
- Öneri Kutusu'nda doğrulanmış gelen kutusu kodu, okuma bileşeni ve CSS components/admin/feedback altında ortaklaştırıldı; iki sayfa ayrı kind ile çağırır. Metin/endpoint ve kayıt tipi feedback-model.ts içinde tutulur. Eski suggestions/SuggestionReader.tsx ve suggestions.css dosyalarının başka kullanımı olmadığı aramayla doğrulanıp ortak klasöre taşındı. Öneri sayfasının görünümü ve puanları korunur; backend/API/şema değişmedi.
- İki akışta 20'li sayfalama, son sayfadaki son kaydı silince sayfa düzeltmesi, geç GET yanıtını iptal etme, yerinde silme onayı ve toast kullanılır. Mobil X/Escape, dış tıkla kapanmama, kayıt sürerken kapanmayı engelleme ve silme sonrası aramaya odak korunur. Hareket azaltma ve koyu tema desteklenir.
- Kontrol: frontend üretim derlemesi geçti (mevcut paket boyutu uyarısı). Gerçek Chrome/AdminLayout + taklit API ile hem şikayet hem öneri paketleri geçti: 1440/1024/768/390/320 px ve 320x480 kısa ekranda okuma/yanıt; arama/geç yanıt, okunmamış filtresi, okundu/silme başarı ve hataları, sayfalama/son kayıt, dış tık/Escape/işlem kilidi, yükleme hatası/tekrar deneme, boş/koyu tema ve azaltılmış hareket. Şikayette sıfır puan alanı ve e-posta konusunun Şikayet yanıtı olması ayrıca doğrulandı. JavaScript/React hatası ve yatay taşma yok. Son fark kontrolü temiz.
- Sınırlar: canlı veri değiştirilmedi; window.open testte taklittir, gerçek mesaj gönderilmedi. Fiziksel telefon/ekran klavyesi/ekran okuyucu/Safari/Zen denenmedi. Görseller/notlar docs/admin-complaints-review; yerel betikler node_modules/.qr-check/complaints.mjs ve suggestions.mjs. Yalnızca frontend deploy yeterli. SUNUCU-KOMUTLAR.txt kullanıcı değişikliği korunur, bu işe dahil edilmez. Commit/push/deploy yapılmadı.

## 2026-11-18 — Yönetim / Müşteriler

- Müşteriler sayfası panel başlık standardıyla sadeleştirildi: masaüstünde eş yükseklikte liste + müşteri kartı, 1023 px altında tek liste ve alttan açılan kart. Arama/borçlu filtresi ve sayfalama korunur; uzun isim/iletişim yatay kaydırma gerektirmez. Kartta Puan, Özel indirim, Borç ekle, Ödeme al seçeneklerinden yalnızca seçilen form açılır; hareketler ayrı sekmededir. Kısa giriş/hover animasyonları, ortak toast ve hareket azaltma desteği kullanılır.
- QR/6 haneli kod doğrulaması ve mevcut müşteri kartı erişim akışı korunur. Değiştirilen pencereler dış tıkla kapanmaz; X/Escape ve işlem kilidi uygulanır. Ödül oluşturma ayrı pencereye, ödül silme native confirm yerine ortak onay penceresine taşındı. Ürün/grup seçicisinde Escape önce seçiciyi kapatır. Puan, indirim, borç/ödeme, hareket/geri alma, şifreli müşteri silme ve dört ödül türü korunur.
- Virgüllü para girişinin 12,50 yerine 1250 gönderilmesi düzeltildi. Finansal işlemlerde eşzamanlı tekrar gönderim engellenir; başarısız kayıt formu korur. Liste ve kart yükleme hataları tekrar denenebilir. Eski arama yanıtları yok sayılır, son kayıtta sayfa düzeltilir; ödüller yüklenemediğinde mevcut kuralların üzerine boş liste yazılması engellenir. Kullanılmayan eski müşteri stilleri ve boş görsel animasyon seçicileri kapsam içinde temizlendi; müşteri menüsü CSS importunun bu sayfada kullanılmadığı doğrulandı.
- Kontrol: gerçek Chrome/AdminLayout + taklit API ile 1440/1024/768/390/320 px, 320x480 kısa ekran, büyük temel yazı, uzun içerik; kod kapısı/hatalı kod, puan/indirim/borç/ödeme/geri alma, hareket sayfalaması, arama/geciken yanıt/filtre, şifreli silme/hata/son sayfa, tüm ödül türleri/düzenleme/pasifleştirme/silme, hata/tekrar deneme, dış tık/Escape/kayıt kilidi, boş/koyu tema/azaltılmış hareket paketleri geçti. JavaScript/React hatası ve yatay belge taşması yok. Frontend üretim derlemesi geçti; mevcut büyük Vite paketi uyarısı devam eder.
- Sınırlar: canlı kayıt değiştirilmedi; kamera ile gerçek QR, fiziksel telefon/ekran klavyesi/ekran okuyucu/Safari/Zen denenmedi. Görseller ve kontrol notları docs/admin-customers-review; yerel betikler node_modules/.qr-check/customers-v2.mjs ve customers-edge.mjs. Backend/API/şema, menü, karşılama ve giriş değişmedi; frontend deploy yeterli. SUNUCU-KOMUTLAR.txt kullanıcı değişikliği korunur. Commit/push/deploy yapılmadı.
## 2026-11-18 — Yeni ödül ve müşteri kodu pencerelerinin ikinci tasarımı

- Beğenilmeyen Yeni kural ekranı Yeni ödül olarak yenilendi: büyük tür kutuları kısa seçim çubuğuna dönüştü; çay/kahve ikramı, grup/tutar indirimi ve ürün puanı şablonları eklendi. Şablon yalnızca formu doldurur; kullanıcı değiştirebilir, Ekle demeden kaydetmez. Başlık ve puanı gösteren canlı önizleme vardır; ürün/grup seçimleri mevcut işletme verisinden yapılır. Şablon verileri JSX dışındaki sabitte tutulur. Mevcut dört ödül türü, düzenleme/aktiflik/silme korunur; kullanılmayan eski tür kutusu stilleri temizlendi.
- Kod penceresinde masaüstünde yöntem solda/giriş sağda, mobilde üstte yöntem seçimi ve altta kod alanı kullanılır. 6 hane, yapıştırma, QR/kamera altyapısı ve mevcut erişim doğrulaması korunur. Kısa ekran kendi içinde kayar; dış tık kapatmaz, X/Escape ve işlem kilidi sürer. Eski admin-customers-review içindeki ödül/kod görsellerinin yerine yeni görseller admin-account-dialogs-review altındadır.
- Kontrol: frontend üretim derlemesi ve Chrome/AdminLayout + taklit API müşteri regresyon paketi geçti. Kod kapısı/hatalı kod, puan/indirim/borç/ödeme/geri alma, arama/filtre/sayfalama/şifreli silme, dört ödül türü/düzenleme/pasiflik/silme/hata tekrar deneme korundu. Ek şablon/önizleme, gerçek grup seçimi, kod yapıştırma, dış tık/Escape/kayıt kilidi, 1440/768/390/320 px ve 320x480 kısa ekran, koyu tema/azaltılmış hareket kontrolleri geçti; JavaScript/React hatası ve yatay taşma yok.

## 2026-11-18 — Yönetim / Kullanıcılar

- Kullanıcılar listesi sayfanın ana alanına alındı. Eskiden listeyi aşağı iten panel yolu ve sekme adı, tek Panel ayarları penceresinde toplandı; mevcut ayarlar kaldırılmadı. Masaüstünde satır düzeni, telefonda yatay kaydırmasız iletişim kartları kullanılır. Satırdan düzenleme, ayrı erişim anahtarından aç/kapat vardır; tekrar eden erişim açıklamaları kaldırıldı. Yeni/düzenle ve ayarlar pencereleri mobilde alttan açılır, kendi içinde kayar; dış tıkla kapanmaz ve işlem sürerken X/Escape engellenir.
- Ad/e-posta/şifre/telefon/rol/aktiflik ve düzenlemede boş şifreyi koruma sürer. Şifre göster/gizle eklendi. Başarı/hatalar toast, form hataları form içinde gösterilir. Başarısız kayıt taslağı korur; erişim anahtarı backend başarılı olmadan değiştirilmez; tekrar istek engellenir. API'nin varsayılan 10 kayıt sınırında kaybolan kullanıcılar mevcut API sayfalamasıyla 20'li sayfalarda erişilebilir hale getirildi. Arama geciktirilir; eski istekler iptal edilir. Liste/ayar yükleme hataları yeniden denenebilir.
- Panel yolu doğrulaması ve eski yolun kapanmasına dair onay korunur; adres öner/kopyala ve sekme adı varsayılan/kaydet işlevleri sürer. Önizleme ortak normalizeAdminPath yardımcısıyla kaydedilecek adresi gösterir. Başarıda yeni users adresine yönlenir. Ayarlar okunamazsa varsayılanlarla üzerine yazmak yerine tekrar deneme gösterilir.
- Kontrol: frontend TypeScript/Vite üretim derlemesi geçti (mevcut büyük paket uyarısı). Gerçek Chrome/AdminLayout + taklit API ile 1440/1024/768/390/320 px, 320x480 kısa form, uzun isim/e-posta; oluşturma/düzenleme/rol/şifrenin boş bırakılması/göster-gizle/kayıt hatası/kapanma kilidi; erişim anahtarı başarı/hata, arama/geciken yanıt/sayfalama; sekme adı, ayrılmış panel yolu/onay/başarısız kayıt/başarılı yönlendirme; liste/ayar hatası ve tekrar deneme, boş/koyu tema ve azaltılmış hareket geçti. JavaScript/React hatası ve yatay taşma yok. Görseller/notlar docs/admin-users-review; yerel betikler frontend/node_modules/.qr-check/users-v1.mjs, customers-dialogs-v3.mjs, account-dialogs-focused.mjs (Git'e dahil değil).
- İki işin sınırları: tüm hesap/iletişim/borç/ödül verileri taklittir; canlı veri değiştirilmedi. Gerçek kamera/QR, fiziksel telefon/ekran klavyesi/ekran okuyucu/Safari/Zen veya gerçek personel oturumu denenmedi. Backend yetkileri/API/şema, menü/karşılama/giriş/SMTP değişmedi; yeni bağımlılık yok. Frontend deploy yeterli. SUNUCU-KOMUTLAR.txt kullanıcı değişikliği kapsam dışıdır. Commit/push/deploy yapılmadı.
## 2026-11-18 — Ayarlar ve ödül seçicisi

- Ürün/grup ödül seçicisinin iç arama alanındaki ikinci çerçeve, büyük mavi odak halkası ve gereksiz alan yüksekliği kaldırıldı. Arama, sonuç seçimi ve Escape'in önce seçiciyi kapatma davranışı korunur. Chrome computed style ile iç aramada border=0/outline=none, ürün/grup seçimi ve 320 px kontrolü geçti.
- Ayarlar beş çalışma alanına ayrıldı: İşletme, Menü deneyimi, Dil ve para, Sosyal bağlantılar, Bağlantılar. Masaüstünde yan gezinme; 1023 px altında alttan açılan bölüm seçimi vardır. Bölüm değişimi taslağı korur, düzenlenen bölümler işaretlenir. Yalnızca değişiklik olduğunda sabit Kaydet alanı görünür. Tek Kaydet, yalnızca düzenlenen bölümlerin endpoint'lerine yazar; kayıt sürerken alanlar/tekrar gönderim engellenir, hata halinde taslak kalır. Backend kayıtları atomik olmadığı için ara hatada bazı ayarların kaydedilmiş olabileceği açıkça belirtilir.
- İsim/logo/Hakkımızda metni, diller/para birimleri ve Türkçe/TRY koruması, karşılama metinleri/çeviri, servis/masa kodu/süresi, asistan, müzik, konum, sosyal/özel linkler ve ikon yükleme, entegrasyon/anahtar, lisans/destek/kod kopyalama korunur. Servis/masa/konum kontrolleri taslak + Kaydet akışında birleşti; asistan ve katalog ekleme/silme hemen uygulanır ve UI'da belirtilir. Haritaya isteğe bağlı draftOnly eklendi; bu sayfada ikinci kayıt düğmesi yoktur. Çeviri aynı API'yi kullanır; çeviri sürerken kayıt kapalıdır, hatalar toast olur. Dil/para ekleme ve silme yeni ortak modallarla dış tıkla kapanmaz; X/Escape ve işlem kilidi vardır.
- Kullanıcının istediği Hakkımızda sayfa özelleştirme girişi kaldırıldı. AboutPageEditorModal tek kullanımının kaldırıldığı aramayla doğrulanıp silindi; about-page.css içindeki kullanılmayan editör/expand stilleri temizlendi. Müşteriye görünen public kurallar HEAD ile karşılaştırıldı, aynı. Mevcut Hakkımızda kapak/başlık/şablon metadata'sı metin kaydında korunur.
- Kontrol: frontend TypeScript/Vite üretim derlemesi geçti (mevcut büyük paket uyarısı). Gerçek Chrome/AdminLayout + taklit API ile beş bölümün tamamında 1440/1024/768/390/320 px, 320x480 katalog, büyük temel yazı ve mobil harita; taslak/geçiş, yalnızca değişen endpoint'lere kayıt, ilk/kısmi kayıt hatası/tekrar deneme/kilit, logo/önizleme/metadata, dil/para CRUD ve hataları, çeviri/servis/TTL/asistan/harita araması, sosyal/ikon/yükleme, entegrasyon/lisans, boş arama, yükleme hatası/tekrar deneme, focus=languages bağlantısı, dış tık/Escape, koyu tema ve hareket azaltma kontrolleri geçti. JavaScript/React hatası veya yatay belge taşması yok. Görseller ve kontrol notları docs/admin-settings-review; yerel betikler frontend/node_modules/.qr-check/settings-v1.mjs, settings-edge.mjs, reward-combo-review.mjs (Git'e dahil değil).
- Sınırlar: API, harita karoları/bölge araması ve tüm veriler taklittir; gerçek konum izni/harita sağlayıcısı/çeviri servisi veya fiziksel telefon/ekran klavyesi/ekran okuyucu/Safari/Zen denenmedi. Canlı ayar/veri değiştirilmedi; destek mesajı gönderilmedi. Backend/API/şema, müşteri menüsü/karşılama/giriş/SMTP değişmedi. Yeni bağımlılık yok; frontend deploy yeterli. SUNUCU-KOMUTLAR.txt kullanıcı değişikliği korunur, bu işe dahil değildir. Commit/push/deploy yapılmadı.
## 2026-11-18 — Asistan görünümü

- Asistanın siyah açılmasının nedeni eski admin-ai.css içindeki sabit koyu renklerdi; Codex'in yarım kalan TSX güncellemesiyle uyumsuzdu. CSS baştan yazıldı: panelin --admin-* temasını (açık/koyu) kullanır; boş durumda tek dokunuşluk "Güncel özeti getir", üç kayıt şablonu kartı ve sayfa kısayolları; sohbet balonları, hata/ilerleme durumları, örnekler paneli. Mobilde alttan açılan tam genişlik sheet, küçük pencere düğmesi yalnızca masaüstünde; 16px yazı alanı, güvenli alt boşluk, hareket azaltma desteği. Dönen yükleme simgeleri animate-spin ile verildi.
- Kontrol: TypeScript ve Vite üretim derlemesi geçti. Tarayıcıda/telefonda görsel kontrol YAPILMADI; gerçek asistan API'siyle akış denenmedi. Backend değişmedi.

## 2026-11-18 — Bakım modu

- Admin kenar çubuğundaki bakım düğmesi alert yerine ortak AdminToast gösterir (açıldı/kapandı, hata kırmızı); işlem sürerken simge nabız atar. Kenar çubuğu alt düğmelerinin eksik stilleri index.css'e eklendi.
- Müşteri bakım ekranı baştan tasarlandı (MaintenanceGate + maintenance.css): koyu 'gece mutfağı' teması, neon 'birazdan' vurgulu başlık, sarkan ampuller, yüzen 'Menü açıldı mı?' düğmesi; geniş ekranda solda anlatım, sağda oyun. Bakım sürerken 30 sn'de bir sessiz kontrol yapılır, menü açılınca kendiliğinden gelir.
- Garson Koşusu yeniden yapıldı (MaintenanceRunnerGame): sabit 352x220 sahne CSS ile ölçeklenir (her ekranda aynı oynanış), gece mutfağı sahnesi, engel üstünde bahşiş toplama (+10 skor), erken basılan zıplamayı tamponlama, toz/sarsıntı efektleri, HTML skor/bahşiş/rekor şeridi, yeni rekor ekranı. Sıralama podyum + liste oldu, kullanıcının adı vurgulanır. Skor API'si/doğrulaması aynı (en çok 50000).
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek Chrome + taklit API ile 390/320/1440 px görsel kontrol, yatay taşma yok, oyun başlat/bahşiş toplama/ölüm ekranı çalıştı. Fiziksel telefon, gerçek API ile skor kaydı ve gerçek bakım modu geçişi denenmedi. Görsel/betikler frontend/node_modules/.qr-check (Git'e dahil değil).

## 2026-11-18 — Bakım ekranı: sıralama kutusu ve ad girişi

- Yayındaki sürümde yeni sayfa/stil vardı ama oyun dosyası (MaintenanceRunnerGame.tsx) eski kalmıştı; yeni oyun dosyası commit'e girmediği için eski "Menü yokken oyunumuz vardı / 96 rekor 543" başlığı yeni stille karışık görünüyordu. Yeni dosya çalışma klasöründe hazır; commit edilmeli.
- Sıralama ayrı alana alındı: mobilde oyunun altındaki "Günün sıralaması / Lider: …" şeridine ya da oyun bitti ekranındaki "Sıralama" düğmesine basınca alttan açılan kutu (X, Escape, arka plana dokunma ile kapanır, arka plan kaymaz); geniş ekranda sol sütunda podyumlu kart. Ad girişi tek hap: kişi simgesi, "Adını yaz", içinde onay düğmesi; Tekrar oyna / Sıralama düğmeleri altında. Üstteki skor şeridi: skor, bahşiş, en yüksek skor (eski "96 rekor 543" yazısı kalktı).
- Masaüstünde başlık iki satıra indi, "Menü açıldı mı?" düğmesi sağ alta alındı; mobilde sıralama kutusu düğmenin üstünde açılır.
- Kontrol: TypeScript ve Vite derlemesi geçti; Chrome + taklit API ile 390/320/1440 px görsel kontrol, kutu açma/Escape, oyun bitti ekranı, yatay taşma yok. Fiziksel telefon ve gerçek API ile skor kaydı denenmedi.

## 2026-11-18 — Mobil gezinme (çark menü)

- 1024 px altında hamburger + sol çekmece yerine yeni MobileNav (components/admin/MobileNav.tsx, mobile-nav.css) geldi: alt ortada yüzen, geçerli sayfayı gösteren hap düğme; basınca X'e dönüşür, çevresine 5 kategori balonu (Özet, Menü, Görünüm, Raporlar, Yönetim) yay biçiminde yaylanarak açılır. Seçilen kategorinin sayfaları üstte renkli kutucuk olarak çıkar (bulunulan sayfa vurgulu), sayfa/bölüm araması (arama açıkken yay çekilir, Enter ilk sonucu açar), "Hızlı işlemler" (Menüyü gör, Asistan, Bakım modu durumuyla, Eklentiler, Tanıtım). Özet tek sayfa olduğu için doğrudan bağlantıdır. Kapatma: X, düğme, Escape, arka plana dokunma, tutamaçtan aşağı sürükleme; sayfa değişince kendiliğinden kapanır. Aşağı kaydırınca düğme saklanır, yukarı kaydırınca döner. Hareket azaltma desteklenir. Masaüstü kenar çubuğu değişmedi.
- Eski çekmece kodu bilerek duruyor: tanıtım turu mobilde onNeedMobileNav ile çekmeceyi açıp oradaki data-tour hedeflerini gösteriyor. Hamburger kaldırıldığı için çekmeceye yalnızca tur ulaşır. Tur yeni menüye taşınırsa çekmece silinebilir.
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek Chrome + gerçek AdminLayout + taklit API ile 390/320 px açık ve 390 px koyu tema: açma, kategori değiştirme, arama, kutucukla gezinme ve kapanma, kaydırınca saklanma, yatay taşma yok, masaüstünde gizli, JavaScript hatası yok. Fiziksel telefon, iOS Safari ekran klavyesi ve sayfaların alt kısmındaki sabit çubuklarla çakışma gerçek sayfalarda denenmedi; tanıtım turunun mobil akışı da denenmedi.

## 2026-11-18 — Ürün detay sayfası (Sofra ve Sipariş temaları)

- SiparisProductPage baştan tasarlandı (ortak bileşen: Sofra ve Sipariş temaları). Görsel kenardan kenara tam kaplar (letterbox boşluğu yok, object-fit: cover); başlık, grup etiketi, kcal/süre görselin üstünde; içerik kartı kaydırdıkça görselin üstüne çıkar. Üst çubuk görselin üstünde yüzen buzlu cam: geri düğmesi ve sepet + servis zili tek kapsülde (sepet sayısı köşede küçük hap); görselin altına inince temaya uyan dolgun çubuğa döner. Masaüstünde solda sabit tam yükseklikte görsel, sağda kayan içerik.
- Seçenekler (SiparisProductOptions) yeniden yazıldı: sekmeler kalktı, tüm gruplar numaralı başlıkla alt alta; seçili kutu vurgulu, çoklu seçimde +/- sayaç. "Seçime göre" toplam satırı ve ikinci başlık metni kaldırıldı (fiyat altta). Alt sabit çubuk: canlı fiyat + tek "Sepete ekle" (eklenince kısa "Eklendi" geri bildirimi). Önceki "Ekle ve sepete git" düğmesi kaldırıldı; sepet üst kapsüldeki ikondan açılır. Sepete uçan görsel animasyonu aynı.
- Renkler temadan gelir (Sofra --sh-*, Sipariş --menu-*). Yeni stil: components/public/siparis/siparis-product.css. Eski .siparis-detail* ve .siparis-opts* kuralları (siparis-menu.css, public-menu-color-modes.css, sofra*.css; ~1500 satır) hiçbir bileşen kullanmadığı doğrulanarak silindi; kullanılmayan renderHero/compactOptions özellikleri kaldırıldı.
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek Chrome + örnek ürünle 390/320/1440 px: Sofra (koyu) ve Sipariş (açık) teması, görselsiz ürün, çoklu görsel, seçenek seçince fiyat, sepete ekleme geri bildirimi; yatay taşma ve JavaScript hatası yok. Gerçek ürün verisiyle tam sayfa (PublicProductPage), diğer temaların (sade, standart vb.) ürün sayfaları, fiziksel telefon/Safari denenmedi; bu temalar bu bileşeni kullanmaz. Backend değişmedi.

## 2026-11-18 — Menüdeki servisler (aç/kapat + sıralama)

- Ayarlar > Menü deneyimi'ndeki tek "Garson çağır" anahtarı yerine "Menüdeki servisler" kartı: Garson, Hesap, Nargileci, Vale. Her biri ayrı açılıp kapanır, sıra yukarı/aşağı okla değişir (sürükleme gerekmez), üstte "Menüde böyle görünür" önizlemesi vardır; ekran okuyucu için değişiklik duyurusu eklendi. Kaydet akışı aynı (taslak + tek Kaydet). "Masa erişim kodu" ve "Menü Asistanı" ayrı "Masa ve asistan" kartına taşındı.
- Backend: yeni ayar anahtarı menu_service_items ([{kind, enabled}] sıralı). PUT /api/admin/settings/menu-features artık serviceItems alır (dört servis, birer kez, boolean; aksi 400) ve eski menu_table_service_enabled'ı tutarlı yazar (hiçbiri açık değilse false). Kayıt yokken eski anahtar tüm servisler için geçerli olduğundan daha önce kapatılmış işletme kapalı kalır. Menü yüklemesindeki tableService artık "en az bir servis açık" demektir. Yeni herkese açık GET /api/menu/:slug/services açık servisleri sırayla döner; POST table-request kapalı bir servisi 403 ile reddeder.
- Menü: TableServiceButtons açık servisleri bu sırayla listeler, hiçbiri açık değilse buton hiç görünmez; liste 60 sn önbelleğe alınır (menüdeki birden çok buton tek istek paylaşır; ayar değişince müşteri tarafında en geç 1 dk + sayfa yenilemesi sonrası görünür).
- Kontrol: backend ve frontend TypeScript, Vite derlemesi geçti; backend testleri tests/service-items.test.mjs (yeni, npm run test:services) ve service-request.test.mjs geçti. Chrome ile düzenleyici (açık/koyu tema, 390/320 px): sıra değiştirme, açma/kapama, önizleme, yatay taşma yok. Gerçek ayar sayfası + canlı API ile uçtan uca kayıt, menüdeki gerçek servis penceresinin yeni listeyi göstermesi ve fiziksel telefon denenmedi; veritabanı şeması değişmedi (mevcut Setting tablosu). Backend deploy gerekir (frontend ile birlikte).

## 2026-11-18 — Açık/Gizli anahtarı (Ürünler, Gruplar, Vitrin Görselleri)

- Üç sayfadaki "● Açık" nokta + yazı göstergesi, tıklanabildiği belli olan ortak VisibilityToggle bileşenine çevrildi (components/admin/VisibilityToggle.tsx + visibility-toggle.css): çerçeveli hap içinde kaydıraç ve durum metni; açıkken yeşil, kapalıyken gri; üzerine gelince çerçeve vurgulanır, basınca küçülür; odak halkası, dokunma ipucu (title), hareket azaltma desteği. Ürün satırı ve grup satırında "Açık/Gizli", vitrin kartında "Yayında/Gizli". Erişilebilir ad ve role=switch korundu.
- Eski .ap-visible, .ag-visibility (gruplardaki mobil mini kaydıraç dahil) ve .sc-status içindeki nokta stilleri silindi; grup satırının mobil ızgarasında son sütun auto yapıldı (yazı kart dışına taşmasın).
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek ProductRow, GroupListRow, ShowcaseCard bileşenleriyle Chrome'da 1200/390/320 px açık ve koyu tema: tıklayınca durum değişti, yatay taşma ve hata yok. Gerçek sayfa verisi, filtreli/seçili liste durumları ve fiziksel telefon denenmedi; geçiş mantığı (onToggle) değişmedi.

## 2026-11-18 — Gruplara toplu ürün atama

- Gruplar sayfasında bir grubun işlem menüsüne "Ürün ata" ve "Ürünleri gör" penceresine "Mevcut ürünleri ata" girişi eklendi. Açılan pencere (components/admin/groups/GroupAssignDialog.tsx): ürün/grup arama, "Hangi gruptan" süzgeci (grup başına ürün sayısıyla), "Görünenlerin hepsini seç / Seçimi kaldır", onay halkalı ürün kartları (görsel, ad, bulunduğu grup, fiyat, gizli etiketi), zaten bu gruptaki ürünler soluk ve seçilemez, alt sabit çubukta "N seçildi · Temizle" ve "N ürünü ekle". Pencere "bir ürün tek grupta bulunur: seçilenler eski grubundan buraya taşınır" der. Mobilde alttan açılan tam boy pencere, masaüstünde 760 px diyalog; işlem sürerken kapatma ve tekrar gönderim engellenir; hata pencerede kalır, seçim korunur. Sonuç toast'ı ("N ürün X grubuna eklendi") ve grup listesi (ürün sayıları) yenilenir.
- Backend (routes/products.ts): GET /api/admin/products/picker (tüm ürünlerin hafif listesi, grup bilgisiyle) ve POST /api/admin/products/move-to-group ({groupId, productIds}; en çok 1000; grup ve ürünler restoranınıza ait olmalı; zaten hedef gruptakiler atlanır; ürünler seçim sırasıyla hedef grubun sonuna eklenir, eski ve yeni grupların sıraları yeniden düzenlenir, tek işlemde). Tek ürün taşıma (PUT /:id) davranışıyla aynı kurallar. Şema değişmedi.
- Kontrol: backend ve frontend TypeScript, Vite derlemesi geçti. Chrome + taklit API ile pencere 1280/390/320 px, açık/koyu tema: süzgeç, arama, toplu seçim, istek gövdesi (groupId + seçim sırasıyla productIds), başarı akışı, yatay taşma yok. Backend uçları gerçek veritabanıyla ve gerçek Gruplar sayfasıyla uçtan uca denenmedi (yeni otomatik test yazılmadı; uçlar veritabanı gerektirir). Backend deploy gerekir.

## 2026-11-18 — Özet sayfası: mobil düzen

- 768 px altında Özet artık ayrı, telefona özel bir düzen gösterir (components/admin/dashboard/DashboardMobile.tsx + dashboard-mobile.css, hooks/useMediaQuery.ts); DashboardPage veriyi yüklemeye ve masaüstü/tablet düzenine (sürükle-bırak dahil) aynen devam eder. Önceden telefonda altı istatistik kartı alt alta (sayfa ~2650 px), liste kartları taşıyor, grafik ve takvim büyüktü; şimdi ~1430 px.
- Mobil düzen: üstte gradyanlı "bugünün durumu" kartı (selamlama + tarih, restoran adı, tema seçici, sayıyla artan bugünkü görüntüleme, tekil ziyaretçi, son 6 ay mini çubukları, "Menüyü gör"); 4 kısayol (Ürün ekle, Gruplar, İstatistik, Ayarlar); "Menü sağlığı" halkası (hazır ürün yüzdesi, açık/kapalı grup, eksik ürün varsa Ürünler'e götüren uyarı); "En çok bakılanlar" Gruplar/Ürünler sekmeli, ilerleme çubuklu ilk 5; "Son 6 ay" çiftli çubuklar; Takvim ve notlar kapalı başlayan açılır bölüm (açılınca DashboardCalendar yüklenir). Hareket azaltma desteklenir; 320 px'te üst satır sarar.
- Telefonda kutuları sürükleyip düzenleme (Düzenleme modu) yoktur; masaüstü/tablette durur. Mobil düzende grafik/liste sayfalama okları yerine sekme ve "Tümü" bağlantısı (İstatistik sayfasına) vardır.
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek DashboardPage'i taklit API ile Chrome'da 390/320 (mobil), 820 (tablet) ve 1280 (masaüstü) px'te denedim: yatay taşma ve JavaScript hatası yok, tablet/masaüstü eskisiyle aynı. Koyu tema, gerçek API verisi (boş/çok uzun adlar dahil), sahte veri modu ve fiziksel telefon denenmedi.

## 2026-11-18 — Ürünler: bölüm filtresi

- Ürünler sayfasının solundaki "Menünün bölümleri" listesi ve telefondaki "Hangi bölüm?" alt penceresi kaldırıldı. Yerine araç çubuğunda tek bir bölüm düğmesi geldi (klasör simgesi + seçili bölüm adı + ürün sayısı + ok; bölüm seçiliyken vurgu rengiyle dolu). Düğmeye basınca "Menüde görünürlük" filtresiyle aynı küçük panel altta açılır: "Hangi bölüm?" başlığı, seçenekler kutular halinde (seçili kutu vurgu renginde, ek tik yok; alt gruplarda üst grup adı küçük yazılı), 8'den fazla grup varsa "Grup ara". Seçince filtre doğrudan uygulanır ve panel kapanır; panel modal değildir: dış tıklama veya Escape ile kapanır, iki panel birlikte açık kalmaz, ekrana sığacak yüksekliğe uyar. Masaüstünde panel düğmenin altında sağa hizalı, telefonda tam genişlik. Liste artık tam genişlikte (sol sütun yok).
- Açılır panel davranışı iki filtre için ortak useFilterPanel kancasında toplandı; eski satır içi etki ve kullanılmayan .ap-categories / .ap-category-sheet stilleri silindi.
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek ProductsPage + taklit API ile Chrome'da 1280/390 px açık ve koyu tema: yan liste yok, panel açılır, seçim doğru groupId ile istek atar ve paneli kapatır, dış tıklama/Escape kapatır, grup araması çalışır, yatay taşma ve hata yok. Gerçek veriyle çok sayıda grup, "?groupId=" ile gelen bağlantılar ve fiziksel telefon denenmedi.

## 2026-11-18 — Logo arka planını silme (widget)

- Yeni yeniden kullanılabilir widget: components/admin/ImageBackgroundRemover.tsx (+ background-remover.css, lib/removeBackground.ts). Ayarlar > İşletme'de logo seçilince (PNG/JPEG/WebP) önce "Logo şeffaf olsun mu?" penceresi açılır: önizleme şeffaflığı gösteren damalı zeminde; "Arka planı sil" ile arka plan kenarlardan içeri doğru, parlayan bir silgi kuşağıyla eriyerek silinir (hareket azaltmada anında); sonra "Silme hassasiyeti" kaydırıcısı (düşük/orta/yüksek) ve "Harf ve boşlukların içini de sil" anahtarı canlı çalışır, zemin seçici (şeffaf/açık/koyu) logonun farklı zeminlerde nasıl duracağını gösterir. "Logo şeffaf kullan" şeffaf PNG üretip mevcut yükleme akışına verir (Değişiklikleri kaydet ile yüklenir); "Olduğu gibi kullan" özgün dosyayı kullanır; X/Escape vazgeçer (logo değişmez). SVG/GIF için pencere açılmaz. Zaten şeffaf görselde bunu söyler.
- Yöntem tamamen tarayıcıda (görsel dışarı gönderilmez, yeni bağımlılık yok): kenar pikselinden arka plan rengi bulunur, o renge yakın piksellere kenarlardan BFS ile ulaşılır; kenara bağlı olmayan iç bölgeler (ör. şapkanın içi) varsayılan korunur; sınır pikselleri yumuşatılır; en uzun kenar 1400 px'e küçültülür, çıktı 4,5 MB'ı aşarsa küçültülür (sunucu sınırı 5 MB). Düz renkli/açık zeminli logolarda iyi sonuç verir; fotoğraf veya gradyanlı zeminlerde hassasiyet ayarı gerekir, kusursuz olmayabilir. Backend değişmedi (dosya olduğu gibi saklanır, PNG alfası korunur).
- Ürün/grup görselleri için aynı bileşen kullanılabilir (subject, onApply/onKeep/onCancel); şimdilik yalnızca logoya bağlandı.
- Kontrol: TypeScript ve Vite derlemesi geçti. Chrome ile (kodla çizilmiş logo): silme animasyonu, hassasiyet, iç boşluk anahtarı, zemin seçici, dışa aktarılan PNG'de köşe şeffaf/çizim opak, 1280 ve 390 px açık/koyu tema, yatay taşma ve hata yok. Gerçek Ayarlar sayfasında dosya seçimi → pencere → önizleme → kaydet akışı, gerçek logolar (JPEG gürültüsü, gölgeli, gradyanlı) ve fiziksel telefon denenmedi.

## 2026-11-19 — Arka plan silme: Matrix animasyonu, ürün/grup görselleri ve işletme ayarı

- Silme animasyonu Matrix yağmuruna çevrildi (lib/removeBackground.ts): sahne koyu terminal zeminine döner, yeşil katakana/rakam sütunları rastgele hız ve gecikmelerle yağar, geçtikleri yerdeki arka plan yeşile boyanıp çözülür; kodlar yalnızca silinen arka planın üstünde görünür; yeşil çerçeve, tarama çizgileri, `>_ Arka plan çözülüyor…` etiketi; bitince seçili zemine yumuşakça dönülür (hareket azaltmada atlanır). Algoritma BFS ile kenara bağlı arka planı bulur, harf içleri isteğe bağlı silinir.
- Karar mekanizması (components/admin/ImageBackgroundProvider.tsx, AdminLayout içinde): işletme geneli ayar `image_background_mode` = ask | auto | never; kayıt yoksa ilk görselde pencere "Bundan sonra ürün ve grup görsellerinde: Her seferinde sor / Düzse otomatik sil / Hiç sorma" seçimini de sorar ve kaydeder (vazgeçilirse kaydedilmez). Seçimden sonra: ask → her yüklemede sorar (pencere Ayarlar'dan değiştirme ipucu gösterir); auto → yalnızca kenarları tek renk olan (≥%94 düzgünlük, silinen oran %6–97) görselleri sorulmadan siler, fotoğraf/gradyanlıya ve SVG/GIF'e dokunmaz ve "N görselin düz arka planı silindi" bildirimi verir; never → dokunmaz. Birden çok görselde tek pencere/tek karar tüm görsellere uygulanır (önizleme ilk görsel, ilerleme "n/N"). Logo her zaman sorar (forceAsk) ve ayarı etkilemez.
- Bağlanan yükleme noktaları: Ürünler (satırdan hızlı yükleme, düzenleyicide görsel ekleme, görsel değiştirme), Gruplar (satırdan yükleme, düzenleme penceresi), Ayarlar > logo (önceki özel pencere kaldırıldı, ortak sağlayıcıyı kullanır). Ayarlar > İşletme'de yeni "Görseller" kartı: üç seçenek kutusu, seçim hemen kaydedilir.
- Backend: GET/PUT /api/admin/settings/image-background ({mode}; geçersiz değer 400; kayıt yoksa null), lib/image-background.ts, tests/image-background.test.mjs (npm run test:image-bg). Mevcut Setting tablosu; şema değişmedi. Backend deploy gerekir (frontend tek başına kaydı yapamaz).
- Kontrol: backend/frontend TypeScript, Vite derlemesi ve backend testi geçti. Chrome ile sağlayıcı senaryoları: ilk seçimde pencere ve "auto" kaydı (PUT), auto modda düz arka planı silip fotoğraf/SVG'ye dokunmama, never, kayıtlı ask'ta 3 görsel tek pencere/tek karar, logoda forceAsk ve vazgeçince null; Ayarlar kutuları 390 px açık/koyu. Gerçek Ürünler/Gruplar/Ayarlar sayfalarında dosya seçiminden yüklemeye uçtan uca akış, gerçek ürün fotoğrafları ve fiziksel telefon denenmedi. Otomatik modda "Geri al" yoktur (yalnızca düz arka planlılara uygulanır); istenmezse Ayarlar'dan kapatılır.

## 2026-11-19 — Fiyat geçmişi (toplu zam/indirim kayıtları)

- Eskiden yalnızca son toplu fiyat değişikliği tek bir ayarda tutuluyordu ve geri alınca siliniyordu. Artık her toplu işlem kalıcı geçmişe yazılır. Yeni tablolar (prisma): PriceChange (fiyat_degisiklikleri: kullanıcı adı, tür bulk/restore, kısa özet, ürün sayısı, ilk 3 ürünün eski→yeni fiyatı, zaman) ve PriceChangeItem (fiyat_degisiklik_urunleri: her ürünün eski/yeni fiyatı ve gerekirse eski seçenek fiyatları). MySQL Text sınırı yüzünden ayar satırı yerine tablo kullanıldı. Deploy'da `npm run setup` (prisma db push) yeni tabloları kendisi ekler.
- Backend (routes/products.ts, lib/price-history.ts): bulk-price/apply geçmişe kayıt yazar (özet: "%10 zam · Burgerler grubu", kim yaptı, hangi ürünler); GET /api/admin/products/price-changes (en yeni üstte, en çok 100); POST /price-changes/:id/restore (o işlemde değişen ürünleri işlemden önceki fiyat ve seçeneklerine döndürür; geri alma da geçmişe "Geri alındı: …" kaydı olur, o da geri alınabilir; fiyatı zaten o hâlde olan ürünler atlanır, silinmiş ürünler geçilir); DELETE /price-changes/:id (kaydı siler, fiyatlar değişmez). Eski tekli kayıt (bulk_price_snapshot) ilk listelemede geçmişe "Bilinmiyor" kullanıcısıyla aktarılır ve silinir. Eski /bulk-price/status ve /bulk-price/restore uçları kaldırıldı.
- Ürünler > Araçlar: kayıt yoksa öğe yok; tek kayıt varsa eski "Son fiyat değişikliğini geri al" (onay penceresiyle); birden çok kayıt varsa "Fiyat geçmişi · N değişiklik · son: …" kartı açılır. Fiyat geçmişi penceresi (PriceHistoryDialog): kartlar en yeni üstte, "Son" rozeti, ne yapıldığı, ürün sayısı, kim, "Bugün/Dün/tarih saat", ilk 3 ürünün eski→yeni fiyatı, "Geri al" ve çöp kutusu (Sil); ikisi de kart içinde onay ister (eski bir kayda dönülürse sonradan yapılan değişikliklerin o ürünlerde geçersiz olacağı yazar). Ürün listesi her zaman güncel fiyatı gösterir (değişmedi). Telefonda alttan açılan pencere.
- Kontrol: backend ve frontend TypeScript, Vite derlemesi, prisma şema doğrulaması (sahte DATABASE_URL ile) ve backend birim testi (tests/price-history.test.mjs, npm run test:price-history) geçti. Chrome + taklit API ile: kayıt yokken öğe yok, tek kayıtta hızlı geri alma (doğru id), çok kayıtta sıra/kullanıcı/zaman/onay metni, silme ve eski kayda geri alma, 390 px görünüm. Backend uçları gerçek MySQL ile (apply → liste → restore → sil → eski kayıt içe aktarma) denenmedi; taklit API gerçek veritabanı davranışını doğrulamaz. Backend ve frontend birlikte deploy edilmeli.

## 2026-11-19 — Ürünler: bölüm seçici yeniden tasarlandı (kırılım)

- Bölüm filtresi paneli düz kutulardan kırılımlı ağaca çevrildi (components/admin/products/GroupTreePicker.tsx): üstte "Tüm ürünler" satırı (toplam ürün sayısıyla), altında üst gruplar; her satırda grup görseli ya da renkli harf rozeti, ad ve ürün sayısı. Alt grubu olan üst grubun yanında alt grup sayısını gösteren ok düğmesi vardır; alt gruplar yumuşakça açılır, girintili çizgi ve dirsekle üst gruba bağlanır. Seçili satır vurgu renginde (tik yok); seçili alt grubun üst grubu işaretli ve açık gelir. Arama (8'den fazla grup varsa) eşleşen dalları kendiliğinden açar, yalnızca eşleşen alt grupları gösterir. Tetik düğmesi alt grupta "Üst grup › Alt grup" yazar. Panel dış tıklama/Escape ile kapanır (değişmedi), seçince filtre uygulanıp kapanır; filtreleme davranışı (groupId) aynı.
- Admin Group tipi imageUrl ve productCount alanlarıyla genişletildi (API zaten gönderiyordu). Eski .ap-pills / .ap-group-search stilleri ve categorySearch durumu silindi.
- Kontrol: TypeScript ve Vite derlemesi geçti. Gerçek ProductsPage + taklit API ile Chrome'da 1280 ve 390 px: açma/kapama, alt grup seçimi (doğru groupId isteği, tetikte "Kahvaltılar › Menemen çeşitleri"), yeniden açınca üst grubun açık/işaretli gelmesi, arama, "Tüm ürünler" ile temizleme, yatay taşma ve hata yok. Gerçek grup görselleri, çok sayıda (50+) grup ve fiziksel telefon denenmedi. Parent satırındaki ürün sayısı yalnızca doğrudan o gruba bağlı ürünleri sayar (filtre de aynı şekilde yalnızca o grubu getirir).

## 2026-11-19 — Müşteri girişi sonrası deneyim baştan yapıldı
- Amaç: giriş sonrası banner, profil düğmesi, profil penceresi ve avantajlar ekranını sadeleştirip yenilemek; koyu temadaki okunmaz başlık/etiket/girdi sorunlarını gidermek.
- Değişiklikler: yeni `CustomerFilterBar` (tek satır: selam + filtre anahtarı), `MenuCustomerProfileModal` sıfırdan (telefonda alttan sayfa + Kodum/Tercihler/Bilgilerim/Avantajlar sekmeleri; geniş ekranda solda kimlik kartı + QR bileti, sağda içerik; 4 adımlı sihirbaz ve Özet adımı kalktı, değişiklik olunca kaydet çubuğu çıkar), pencere açık/koyu temayı arka plandan kendisi algılar. Header profil düğmesi baş harfli avatar oldu. Eski `menu-customer.css` ve sofra/sahne/siparis içindeki eski banner/mc-auth kuralları silindi. Yeni: `customer-account.css`, `lib/customerAvatar.ts`.
- Doğrulama: tsc + vite build temiz; Chrome fixture ile 1280/390/320 px açık-koyu ekran görüntüleri, yatay taşma yok, Escape ile kapanma, kaydet çubuğu çıkışı. Gerçek telefon ve gerçek API ile uçtan uca deneme yapılmadı; farklı temalarda (sofra, sahne vb.) canlı sayfada bakılmadı.

## 2026-11-19 — Admin tanıtım turu driver.js ile yenilendi
- Amaç: eski elle yazılmış turu, akıcı animasyonlu ve etkileşimli bir tura çevirmek.
- Değişiklikler: `driver.js` eklendi; `AdminTour.tsx` yeniden yazıldı (aynı props), `admin-tour.css` baştan (ilerleme çubuğu, açılış animasyonu, açık/koyu tema). Yeni `task` alanı: Gruplar, Ürünler, Ayarlar ve tema düğmesi adımlarında vurgulanan öğeye dokununca tur kendiliğinden ilerler; diğer adımlarda İleri/Geri sayfaya götürür. Esc/X ile çıkış.
- Doğrulama: tsc + vite build temiz; Chrome fixture ile (gerçek AdminLayout olmadan) 1280/390 px: adım ilerleme, görev adımında tıklayınca ilerleme, geri, Esc ile kapanma. Gerçek admin paneli, mobil çekmece menüsü ve gerçek telefon denenmedi.

## 2026-11-19 — Tanıtım turu yaptırarak öğreten hâle getirildi
- Amaç: turu uygulamalı yapmak; sekmelerle zaten görünen başlangıç/rapor/yönetim sayfalarının pasif anlatımını kaldırmak.
- Değişiklikler: tur 12 adım: karşılama → grup ekle → ürün ekle → ürünü gruba ata → çalışan ekle → menüyü gör → bitiş. Düğme adımlarında driver.js vurgusu, modal pencerelerde (üstte kaldıkları için) pencerenin içine yerleşen mor yönlendirme kartı; `fetch` izlenerek başarılı kayıtla adım kendiliğinden ilerler. Tur bitince veya çıkılınca tur sırasında oluşan ürün/çalışan/grup silinir (silinemezse toast uyarır). Backend: yeni `DELETE /api/admin/users/:id` (kendini silemez, bağlı kayıt varsa 409).
- Doğrulama: frontend tsc/build, backend tsc temiz; Chrome fixture (gerçek <dialog> ile) 1280/390 px: sayfaya gitme, modalda kart, kayıtla ilerleme, çıkışta DELETE ve bildirim. Gerçek panelde ürün/çalışan formları, mobil çekmece ve gerçek DB ile silme denenmedi.

## 2026-11-19 — Admin giriş ekranı baştan yapıldı
- Amaç: premium, animasyonlu giriş; e-posta önce, sonra hızlı (kodlu) veya şifreli giriş.
- Değişiklikler: `LoginWelcome.tsx` + `login-welcome.css` sıfırdan. Canlı aurora arka plan (yavaş akan renk lekeleri, imleçle parlayan nokta ızgarası), saate göre selamlama, cam kart. Akış: e-posta (doğrudan input) → yöntem seçimi (Hızlı giriş önerilen / Şifreyle giriş) → 6 kutulu kod (yapıştırma, otomatik gönderme, yeniden gönderme sayacı) veya şifre. Hata sallanması, adım geçiş animasyonları, hareket azaltma desteği. Son e-posta hatırlanır. Eski `.login-scene` kuralları index.css'den silindi. Backend: kod e-postasının HTML şablonu yenilendi (login-mail.ts). SMTP zaten LOGIN_SMTP_* ortam değişkenleriyle çalışıyor; kod değişmedi.
- Doğrulama: frontend+backend tsc, vite build temiz; Chrome fixture (1280/390/320, sahte API): e-posta→yöntem→kod, yanlış kodda hata, doğru kodda /admin; yatay taşma yok. Gerçek SMTP ile mail gönderimi ve gerçek telefon denenmedi.

## 2026-11-19 — İletişim penceresi yenilendi, giriş maili teşhisi
- İletişim penceresi (`ContactModal.tsx`): ofis sekmeleri (Merkez/Mağaza/Yazılım/AR-GE), tek dokunuşla Ara/WhatsApp/E-posta, haritada aç; telefonda alttan sayfa, masaüstünde ortada. Eski modal LoginPage'den kaldırıldı.
- Sunucuda "Kod gönderilemedi": nedeni kodla doğrulanamadı (SMTP sunucusuna erişilmedi). Teşhis için `backend/scripts/smtp-check.mjs` (`npm run smtp:check [alıcı]`), admin-login-code artık gerçek SMTP hata kodunu loglar, sertifika adı uyuşmazlığı için isteğe bağlı `LOGIN_SMTP_TLS_INSECURE=1`. Mail testi, yeni HTML şablonuna göre güncellendi.
- Doğrulama: backend login testleri geçti, frontend tsc/build temiz, Chrome 1280/390/320 px. Gerçek SMTP denenmedi.

## 2026-11-19 — Yapay zeka yazı çubuğu düzeltildi
- Sorun: "Örnekler" düğmesinin yazısı gönder düğmesinin altına taşıyordu. Düğme artık yalnızca simge (aria-label/title ile "Örnekler"); stil `admin-ai.css` içindeki mevcut simge-düğmesi kuralına uyuyor.
- Doğrulama: tsc + vite build temiz; yazı çubuğu işaretlemesi dist CSS ile 480/360 px ekran görüntüsüyle kontrol edildi. Gerçek panelde açılan sohbet penceresi ayrıca denenmedi.

## 2026-11-20 — Ayarlar > Resim kırpma
- Amaç: işletme, ürün/grup/vitrin görsellerinin menüde ve panelde nasıl gösterileceğini (kırp / sığdır, odak noktası, boşluk dolgusu, kenar boşluğu) seçebilsin; menü tasarımı bozulmasın.
- Yaklaşım: görsel dosyalarına dokunulmaz (kalıcı kırpma yok); ayar gösterim sırasında uygulanır. Böylece "mevcut resimleri de etkile" seçeneği geri alınabilir. Backend: `lib/image-fit.ts`, `GET/PUT /api/admin/settings/image-fit`, `GET /api/menu/:slug/image-fit` (Setting tablosu, şema değişikliği yok). Frontend: `lib/imageFit.ts` (ayrıştırma + resimlere uygulayan gözlemci; yüklenme zamanı dosya adındaki zaman damgasından okunur), `hooks/useImageFit.ts`, `ImageFitSettings.tsx` (canlı önizleme: kare/vitrin/detay), Ayarlar'da yeni "Resim kırpma" bölümü. Menüde (PublicMenuPage, PublicProductPage) yalnızca menü verisindeki ürün/grup/vitrin resimleri etkilenir; logo ve oyun görselleri etkilenmez. Panelde ürünler, gruplar ve vitrin sayfalarındaki küçük resimler.
- Varsayılan KAPALI: ayar açılıp kaydedilmeden hiçbir şey değişmez. Kapsam: "mevcut dahil hepsi" veya "yalnızca bundan sonra yüklenenler" (tarih ilk seçimde işaretlenir).
- Doğrulama: backend tsc + yeni test geçti; frontend tsc/build temiz; Chrome fixture ile ayar sayfası (1280/390, açık/koyu), kaydetme isteği ve gözlemci (eski resim dokunulmaz, yeni resim sığdırılır+bulanıklaşır, logo etkilenmez, kapatınca eski hâl). Gerçek menü temalarında (sofra/sahne/siparis vb.) ve gerçek veriyle uçtan uca bakılmadı; temaların kendi resim animasyonları ayarla çakışabilir.

## 2026-11-20 — Ürün bazlı fiyat geçmişi: grafik, yan panel, tam ekran sayfa
- Amaç: fiyat geçmişi modalında ürün bazlı grafik; modalda aç/kapa yan panel; ayrıntılı tam ekran sayfa.
- Backend: `lib/price-series.ts` (seri/özet/sıralama), `GET /api/admin/products/price-history/products` (arama, sıralama, sayfalama) ve `GET /api/admin/products/:id/price-history`. Bir ürünün fiyatı elle düzenlenince artık `kind: manual` geçmiş kaydı düşer (toplu işlem listesinde görünmez, yalnızca ürün grafiğinde). Şema değişikliği yok. Testler: `test:price-series`, mevcut `test:price-history` geçti.
- Frontend: `PriceChart` (recharts, basamaklı alan grafiği, artış turuncu / düşüş yeşil nokta, tooltip), `PriceHistoryExplorer` (ürün listesi + ayrıntı; 30 ürünlük sayfalama, arama, 5 sıralama), `PriceHistoryPage` (`/price-history`, telefonda liste→ayrıntı). Modal: geniş ekranda sağdan açılan grafik paneli (tercih hatırlanır, "Grafiği kapat"), telefonda "Değişiklikler/Ürün grafiği" sekmeleri, "Tam ekran" düğmesi; Ürünler > Araçlar menüsüne "Ürün fiyat grafikleri".
- Doğrulama: frontend/backend tsc, vite build temiz; Chrome fixture (sahte API, 45 ürün) ile modal paneli aç/kapa, tam ekrana geçiş, sayfalama, arama, aralık seçimi, telefon liste/ayrıntı, koyu tema. Gerçek veritabanı ve gerçek fiyat geçmişiyle denenmedi; çok büyük kayıt sayılarında (on binlerce) liste uç noktası tüm kalemleri bellekte toplar.

## 2026-11-20 — Görünürlük adları: Göster / Gizle
- Ürünler, Gruplar ve Vitrin görselleri sayfalarındaki görünürlük anahtarı ve filtreleri "Açık/Gizli/Yayında" yerine "Göster/Gizle" oldu (`VisibilityToggle` varsayılanları, ürün ve grup filtre seçenekleri, grup sayfası özet metni, vitrin kartındaki "Yayında" kaldırıldı).
- Doğrulama: frontend tsc temiz. Ekran görüntüsüyle ayrıca bakılmadı.

## 2026-11-20 — Ayarlar > Entegrasyonlar (e-posta SMTP + SMS)
- Amaç: işletme, e-posta ve SMS bağlantısını panelden girsin, kaydetmeden de deneyebilsin.
- Backend: `lib/integrations.ts` (ayar ayrıştırma, AES-256-GCM ile şifreli gizli alanlar, iç ağ adreslerine bağlanmayı engelleyen kontrol, telefon biçimi), `lib/integration-send.ts` (SMTP denemesi + Türkçe hata açıklamaları; SMS: Netgsm, Twilio, özel HTTPS adres), uç noktalar `GET/PUT /api/admin/settings/integrations[/smtp|/sms]` ve `POST …/smtp/test`, `POST …/sms/test` (işletme başına 5 dakikada 8 deneme sınırı). Şifreler istemciye hiç dönmez; boş bırakılan gizli alan eskisini korur. Şema değişikliği yok (Setting tablosu).
- Giriş kodu e-postası artık önce işletmenin kendi SMTP ayarını (açık ve eksiksizse) dener, olmazsa sistem ortam ayarına döner. Müşteri doğrulama kodları ortak hesap olduğu için hâlâ sistem ayarını kullanır. SMS için henüz bir gönderim akışı yok; ayar ve deneme hazır.
- Frontend: `IntegrationsSettings.tsx` + css, Ayarlar'da yeni "Entegrasyonlar" sekmesi: bağlantı hattı animasyonu, hazır SMTP ayarları (Gmail/Outlook/Yandex), şifreleme seçimi, sağlayıcı seçimi, adım adım deneme göstergesi ve son denemeler.
- Doğrulama: backend tsc, yeni `test:integrations` ve mevcut giriş testleri geçti; frontend tsc/build temiz; Chrome fixture (sahte API) 1440/390, açık/koyu: açma, hazır ayar, deneme (hata+başarı), kaydet, SMS. Gerçek SMTP sunucusu ve gerçek SMS sağlayıcısıyla denenmedi (Netgsm/Twilio istekleri belgelere göre yazıldı, canlı hesapla doğrulanmadı).

## 2026-11-20 — Müşteri profilinde bilgi güncelleme (Bilgilerim)
- Amaç: menüde giriş yapmış müşteri, adını/telefonunu/e-postasını az alan kullanarak güncellesin; telefon ve e-posta doğrulama koduyla değişsin.
- Backend: `lib/customer-contact.ts`, `POST /api/customer/auth/contact/request` ve `/contact/verify`. Kod, menünün işletmesinin Entegrasyonlar ayarına göre gider: telefon değişimi → SMS (yeni numaraya), e-posta değişimi → e-posta (yeni adrese). O kanal kapalıysa diğer açık kanal (telefon için hesaptaki e-postaya, e-posta için hesaptaki telefona SMS). İkisi de yoksa "Maalesef şu an bu işlem yapılamıyor…" (503). E-posta için işletmenin SMTP'si, yoksa sistemin müşteri posta hesabı sayılır. Kod 6 hane, 5 dk, tek kullanımlık, 60 sn bekleme, saatte 5 kod, 5 yanlış deneme; yeni değere özel (başka numara/adres için geçmez); başka hesapta kayıtlı değer 409. Şema değişikliği yok (Setting).
- Frontend: `CustomerContactRow.tsx` (ContactRow + NameRow), Bilgilerim sekmesi: isim satır içinde doğrudan kaydedilir (kod yok); telefon/e-posta "Değiştir" → yeni değer → "Kod gönder" → 6 kutulu kod (otomatik doğrulama) hepsi satırın içinde. Profil alt çubuğu artık isimle ilgilenmez.
- Doğrulama: backend tsc + yeni `test:customer-contact` (kanal seçimi, kod akışı, sınırlar, çakışma, kanal yok) geçti; frontend tsc/build temiz; Chrome fixture 1280/390 (sahte API). Gerçek SMS/SMTP ile ve gerçek veritabanıyla denenmedi.

## 2026-11-20 — Sepet ve sipariş sonrası fiş yazıcısı animasyonu
- Amaç: sepeti baştan, yaratıcı ve temadan bağımsız tasarlamak; müşteri "Siparişi onayla" deyince bir fiş yazıcısı anı göstermek (mobil + web).
- Sepet (`SiparisCartSheet.tsx` + `cart-slip.css`): kâğıt fiş görünümü (telefonda alttan koparılmış kenarlı sayfa, geniş ekranda sağdan açılan fiş), kademeli satır girişi, kâğıt rengi tüm temalarda aynı. Buton "Garson çağır" yerine "Siparişi onayla"; mantık aynı (masa kodu açma, table-request, bildirimler, sepeti temizleme). Sepet boşken onay devre dışı.
- Fiş yazıcısı (`ReceiptPrinter.tsx` + `receipt-printer.css`): koyu plastik makine, ekranda durum (Siparişin alınıyor → Fişin yazdırılıyor → Sipariş iletildi), kâğıt yuvadan satır satır çıkar, kâğıtta işletme adı/logosu, ürünler, toplam, sipariş no, masa, tarih ve gerçek Code 39 barkod; telefonda kısa titreşim; hareket azaltmada doğrudan görünür. Hata olursa "Sipariş gönderilemedi" + Tekrar dene, sepet korunur. İşletme adı için `lib/menuBrand.ts` (menü yüklenince kaydedilir).
- Temizlik: eski sepet için 10 tema dosyasındaki 78 `.siparis-cart-sheet*` kuralı silindi (postcss ile, yalnızca o kurallar).
- Doğrulama: tsc + vite build temiz; Chrome fixture (sahte API) 1280/390: sepet, onay, hata+tekrar deneme, yazdırma, tamamlanma, fiş no, "Menü" ile kapanma, sepetin boşalması, yatay taşma yok. Gerçek menü temalarında (sofra, sahne, siparis…) canlı sayfada ve gerçek telefonda denenmedi; sepet artık temalara özel görünmüyor.

## 2026-11-20 — Genel düzeltmeler: Entegrasyonlar, Fiyat geçmişi, Resim kırpma, sepet bildirimi
- Entegrasyonlar: kartların üstündeki renkli şerit kaldırıldı; örnek metni (placeholder) olan alanlarda etiket baştan küçük durur, yazılar iç içe girmez (Kendi sunucum, Özel adres/HTTPS).
- Fiyat geçmişi sayfası baştan: geniş ekranda pano (menü fiyat endeksi grafiği, son 14 gün çubukları, en çok artan/düşenler, mini grafikli ürün listesi, son hareketler; ayrıntı sağdan açılır), telefonda tek sütun (özet kart, Ürünler/Hareketler sekmeleri, ayrıntı alttan açılan tam sayfa). Grafikte "Zaman / Sırayla" ekseni (aynı güne sıkışan değişiklikler tek çizgiye dönmesin). Backend: `GET /api/admin/products/price-history/overview`, ürün listesine `spark`; `buildMenuIndex`, `buildActivity` (+ testler). Modal yan paneli korundu; eski sayfa düzeni kodu ve CSS'i silindi. Mobil taşma hatası (düzen 612 px'e genişliyordu) giderildi.
- Resim kırpma ayarı baştan: geniş ekranda solda yapışkan canlı önizleme + sağda sıkı denetimler; telefonda önizleme üstte yapışık, denetimler tek sütun; kaydet çubuğu içeriğin altında yapışık. Önizleme çerçeveleri sabit boyda (taşma hatası giderildi).
- Sepet/sipariş: sipariş onayında ayrı "Çağrın alındı" kartı artık fiş yazıcısının üstüne binmiyor (`notifyWaiterCalled` `silent`); aynı sipariş zaten iletilmişse yazıcı ekranı "Siparişin zaten iletilmişti" der.
- Doğrulama: backend tsc + price-series testi; frontend tsc/build; Chrome fixture (sahte API) 1440/390, açık/koyu: fiyat geçmişi (pano, ayrıntı, kapatma), resim kırpma, entegrasyonlar. Gerçek veriyle ve gerçek telefonla denenmedi.

## 2026-11-21 — Karşılama/menü düzeltmeleri (iPhone)
- Dil seçimi iPhone'da çalışmıyordu: `SahneLanguage` listesi `onBlur` ile kapanıyordu; Safari/iOS dokunulan düğmeye odak vermediği için liste, dokunuş tamamlanmadan kapanıp seçimi engelliyordu. Artık dışarı dokunuşta (`pointerdown`) kapanır.
- Karşılama ekranı: açıkken sayfa kilitlenir (html/body kaydırması kapalı, arka plan karşılama rengine boyanır), yükseklik `100dvh`; kaydırınca çıkan beyaz boşluk kalktı. Yönetim önizlemesinde uygulanmaz.
- "Kapat" düğmesi (alt tepsi açıkken): krem yerine koyu cam + turuncu çerçeve/yazı.
- Sosyal simgeler (`.public-social`): ortalı, çoksa yana kayar; "Diğer" panelinin alt şeridinde araçlar, simgeler ve imza ortalı alt alta.
- Doğrulama: tsc/build temiz; Chrome (telefon boyutu) ile dil seçimi, dışarı dokunuşla kapanma, simge ortalama/kayma, karşılama kilidi ve renk. Gerçek iPhone/Safari'de denenmedi (sorunun nedeni kodla bulundu, cihazda doğrulanmalı).

## 2026-11-21 — Karşılama müziği
- iPhone/Safari yalnızca tıklama/touchend/tuş gibi tamamlanmış hareketi ses izni sayar; eski kod yalnızca `pointerdown` dinliyordu, bu yüzden müzik ilk dokunuşta başlamıyordu. Artık `click`, `touchend`, `pointerup`, `keydown` ile, müzik başlayana kadar her harekette yeniden denenir.
- Müzik başlayınca ses sessizden hedef seviyeye (0.28) yumuşakça yükselir.
- Tarayıcı izin vermediyse müzik düğmesi nabız atar ve altında "Müziği başlat" ipucu çıkar (`music.blocked`).
- Doğrulama: tsc/build temiz; Chrome (telefon + masaüstü) ile ipucu ve nabız. Gerçek ses çalma ve iPhone/Safari'de denenmedi (tarayıcı izin politikasına bağlı).

## 2026-11-21 — Ürün detayında işletme adı kalktı; Sofra'ya Sepet ve Varyant anahtarları
- Ürün detay (SiparisProductPage) üst çubuğundaki işletme adı (mobilde "CHEF") kaldırıldı; eylem düğmeleri sağa yaslı.
- Sofra tema ayarına (`SofraConfig`) iki alan: `cartEnabled`, `variantsEnabled` (varsayılan AÇIK; eski kayıtlar değişmez). Yönetim > Tema Ayarları > sağ panelde "Sepet" ve "Varyantlar" Göster/Gizle anahtarları (kaydetmeden yayınlanmaz).
- Sepet kapalıyken: sepet sağlayıcısı kapanır; menüde "Sepete ekle/seç" düğmeleri, alttaki Sepet düğmesi ve ürün sayfasındaki sepet çubuğu/düğmesi görünmez (fiyat gösterilir). Varyant kapalıyken: ürün detayında seçenekler gizli, listeden ana fiyatla doğrudan eklenir (`hasOptions:false`).
- Diğer temalar kendi "sepet/varyant" ayarlarını zaten tema modallarında taşıyor; onlara dokunulmadı.
- Doğrulama: backend tsc, yeni `test:sofra-config` ve theme-settings testi; frontend tsc/build; Chrome fixture: Tema Ayarları anahtarları (1440/390, açık/koyu) ve dock sepet düğmesi açık/kapalı (mobil+web). Sofra menü listesi ve ürün sayfasının uçtan uca (gerçek menüyle) davranışı denenmedi.

## 2026-11-21 — Mobil logo çerçevesi ve sepet teması
- Amaç: mobil menüde logonun turuncu çerçevesini kaldırmak; sepeti beyaz yerine temaya uygun koyu renge almak.
- Değişiklik: `.sh-mlogo` (sahne-menu.css) çerçeve/gölge kaldırıldı; `cart-slip.css` koyu Sofra paletine (kahverengi yüzey, turuncu-amber rozet ve onay düğmesi) çevrildi, animasyonlar korundu.
- Doğrulama: tsc, vite build, rc-check (mobil/masaüstü) geçti; mobil ekran görüntüsü incelendi. Gerçek cihazda ve logo ekran görüntüsünde bakılmadı.

## 2026-11-21 — Üst çubuk: masa görünümü pasif, garson uygulaması kaldırıldı
- AdminLayout üst çubuğunda masa görünümü düğmesi pasif "Yakında" yapıldı; garson uygulaması bağlantısı kaldırıldı. /garson ve masa sayfası rotalarına dokunulmadı.
- Doğrulama: tsc geçti; ekran kontrolü yapılmadı.

## 2026-11-21 — Masa etiketi biçimi
- `formatTableServiceLabel`: grup varsa "Bahce 5", yoksa "Masa 5" (eskiden "Masa 5 · Bahce"). Admin önizleme masası "Admin masası" olarak kaldı.
- Doğrulama: tsc geçti; ekranda denenmedi.

## 2026-11-21 — Müşteri masa kodu ekranı yenilendi
- Mavi eski tasarım yerine Sofra koyu-sıcak tema; telefonda alttan açılan sayfa, geniş ekranda ortada kart; 6 kutucuklu kod girişi (8 haneye kadar uzar); hata sallanması.
- Arka plana tıklayınca kapanma kaldırıldı; X veya Escape ile kapanır, doğrulama sürerken kapanmaz.
- Doğrulama: tsc, vite build, Chrome fixture (390 ve 1280): taşma yok, dış tık kapatmıyor, Escape kapatıyor. Gerçek sunucuyla kod doğrulama ve gerçek telefon denenmedi.

## 2026-11-23 — Bildirimlerden masa görünümü bağlantıları kaldırıldı
- AdminNotificationBell: "Masa görünümüne git" düğmesi silindi; bildirim/kod satırına dokunmak artık masa görünümüne gitmiyor (okundu yapıp paneli kapatıyor). Kullanılmayan `.admin-notify__goto` CSS silindi.
- Doğrulama: tsc geçti; ekranda denenmedi. Masa görünümü açılınca bağlantılar geri eklenecek.

## 2026-11-23 — İletişim kartı (restoran kimlik kartı)
- Amaç: yenigörev dosyasındaki istek: menüde restoranın bilgilerini gösteren, çevrilebilir, indirilebilir ve paylaşılabilir kart; yönetim panelinden doldurulur; imza çizimi.
- Arka uç: `lib/contact-card.ts` (saf şema + doğrulama), `GET/PUT /api/admin/settings/contact-card`, herkese açık menü yanıtına `contactCard` (yalnızca açık ve içeriği olan kart). Test: `npm run test:contact-card`.
- Ön yüz: `components/contact-card/` (kart, imza animasyonu, mühür, PNG üretimi, imza kutusu), yönetim sayfası `İletişim Kartı` (Görünüm menüsü), Sofra menüsünde "İletişim" bağlantısı (menü ekranından 03).
- Doğrulama: tsc, vite build, backend testi, Chrome fixture (390/320/1280): kart 4 renkte, çevirme, PNG indirme, yönetim sayfası, imza çizme/geri alma, mobil önizleme sayfası, Escape. Gerçek cihaz, gerçek paylaşım penceresi ve gerçek sunucu denenmedi.
- Not: three.js (PaperCrumple) kurulamadığı için kullanılmadı. Yalnızca Sofra menüsünde var; eski temalar görünmez. Backend deploy gerekir.

## 2026-11-23 — İletişim kartı düzeltmeleri ve harita
- Menü (Daha fazla) geniş ekranda alt şerit tek satıra alındı, kısa ekranda liste satırları sıkıştırıldı.
- Paylaş düğmesi üzerine gelince koyulaşıp yazısı kayboluyordu; kaldırıldı (hafif parlama). Yatay kart 640px yerine 880px.
- Harita: kart şemasına lat/lng; yönetimde Leaflet konum seçici (adres ara, haritaya dokun, iğne sürükle, konum izni noktasını kullan, kaldır) + isteğe bağlı bağlantı; müşteri sayfasında karanlık harita + Yol tarifi. Yol tarifi önceliği: bağlantı > iğne > adres.
- Doğrulama: tsc, vite build, backend testi, Chrome fixture (menü 1440x772, kart 390/320/1280, yönetim 1400/390). Gerçek harita karoları ve gerçek adres araması (Nominatim) denenmedi; karolar sahte yanıtla test edildi.

## 2026-11-23 — İletişim kartı: adres, süs satırlar, paylaşım balonları
- Kart adres alanı: yazılan adresin altında, haritadan seçilen ayrıntılı yer adı (`placeLabel`, yalnızca aramadan seçilince saklanır) görünür; harita altındaki adres yazısı kaldırıldı.
- Kimlik kartı süsü olan "<<CHEF<<<" satırları kart ve indirilen resimden kaldırıldı.
- Paylaş: bağlantıyı panoya kopyalar (güvenli olmayan bağlantıda gizli alan yedeği) ve düğmeden WhatsApp / Instagram / Telegram / SMS (+ tarayıcı destekliyorsa "Diğer", kart resmiyle) balonları fırlatır. Bağlantı `/menu/home?sayfa=iletisim` doğrudan iletişim kartını açar.
- Doğrulama: tsc, vite build, backend testi, Chrome fixture (390/320/1280): pano içeriği, bağlantılar, kapanma, taşma. Gerçek telefonda paylaşım uygulamaları denenmedi. Instagram bağlantı paylaşımı için web adresi sunmuyor: bağlantı kopyalı olarak mesajlar açılır, kullanıcı yapıştırır.

## 2026-11-23 — Harita kartın içine alındı
- Alttaki ayrı harita bölümü kaldırıldı; küçük harita (5x3 karo + iğne, dokunmatik olmayan) kartın içinde, adres/saat satırlarının altında. Dokununca yol tarifi açılır; kart çevirme 3B ile sorunsuz. Dikey kart harita varsa biraz uzar. İndirilen resimde de harita çizilir (karolar yüklenemezse atlanır).
- Doğrulama: tsc, vite build, Chrome fixture (390/320/1280, koyu ve fildişi), indirilen resim. Gerçek harita karoları denenmedi (sahte karo). Safari ctx.filter desteklemediği için indirilen resimdeki harita orada açık renk kalabilir.

## 2026-11-23 — Çalışma saatleri haritadan sonra, kart fotoğrafı
- Harita varsa çalışma saatleri (ve altındaki ayrıntılı adres) haritanın altında; kartta ve indirilen resimde.
- Kart fotoğrafı: yönetimde yükleme (POST /api/admin/settings/contact-card/photo, yalnızca resim, 5 MB), kartta geniş ekranda sol alanda büyük, telefonda yönetici adının yanında küçük (52x64). Şema `photoUrl` yalnızca /uploads/ yolunu kabul eder (test).
- Doğrulama: tsc, vite build, backend testi, Chrome fixture (390/320/1280). Gerçek yükleme (multer/disk) ve gerçek harita karoları denenmedi. Yüklenen dosyalar Kaydet basılmadan terk edilirse klasörde kalır (mevcut logo/kapak yüklemeleriyle aynı davranış). Backend deploy gerekir.

## 2026-11-23 — Yorumlar entegrasyonu (Google + elle)
- Arka uç: `lib/reviews-config.ts` (şema), `lib/google-places.ts` (Places API New: arama, yorum okuma, 6 saatlik bellek önbelleği, hata durumunda 5 dk bekleme), `lib/reviews-public.ts` (Google + elle yorumları karıştırır). Uç noktalar: admin `GET/PUT /api/admin/settings/reviews`, `/reviews/search`, `/reviews/test`; herkese açık `GET /api/menu/:slug/reviews`. Anahtar yalnızca sunucuda `GOOGLE_PLACES_API_KEY` (.env). Yorumlar veritabanına yazılmaz. Test: `npm run test:reviews`.
- Yönetim: Entegrasyonlar sekmesinde "Google yorumları" (işletme ara/seç, Bağlantıyı dene, Göster/Gizle) ve "Müşteri yorumları (elle)" (en fazla 12).
- Müşteri: geniş ekran karşılamada arkada 3B eğik yorum duvarı + puan rozeti; telefon karşılamada puan rozeti + dönen tek yorum (mevcut tasarım korundu); "Daha fazla" ekranında "Yorumlar" sayfası (puan, Google'da yorum yaz, Haritada gör, tüm yorumlar). Sahte yorum eklenmedi; elle girilenler "Misafirlerimizden" etiketiyle gösterilir.
- Doğrulama: tsc (ön/arka), vite build, backend testleri, Chrome fixture (karşılama 390/1440, Daha fazla, yönetim 390/1100). Gerçek Google anahtarı ve gerçek Google yanıtı denenmedi (sahte yanıtla). Backend deploy + .env anahtarı gerekir.

## 2026-11-23 — Entegrasyonlar sayfası yeniden tasarlandı
- Dağınık, farklı boyutlu kartlar yerine bağlantı merkezi: üstte "x/4 açık" halkalı özet, altında eşit boyutlu 4 kart (E-posta, SMS, Google yorumları, Müşteri yorumları). Açık kartların kenarında dönen ışık, hover/basma animasyonu; durum rozeti (Açık/Eksik/Kapalı) ve "Kaydedilmemiş değişiklik var" uyarısı.
- Karta dokununca ayarlar telefonda alttan açılan sayfada, geniş ekranda sağdan çekmecede açılır; yalnızca X veya Escape kapatır (dışarı tıklama kapatmaz), kaydederken kapanmaz. Mevcut formlar/test/kaydet akışı aynen korundu; yorum durumu `useReviewsState` ile tek yerde tutulur.
- Doğrulama: tsc, vite build, Chrome fixture (1280/390): kart boyları eşit, taşma yok, dış tık kapatmıyor, Escape kapatıyor. Gerçek SMTP/SMS testleri ve gerçek cihaz denenmedi.

## 2026-11-23 — Entegrasyonlar: geniş ekranda alt alanda açılma
- Geniş ekranda (>=900px) karta dokununca ayarlar sağdan çekmece yerine kartların hemen altında yatay bir alanda açılır (iki sütun, seçili karta bakan ok, seçili kart vurgulu); başka karta dokununca alan değişir. X veya Escape kapatır. Telefonda alttan açılan sayfa aynen kaldı.
- Doğrulama: tsc, vite build, Chrome fixture (1280: dört panel de kartların altında, taşma yok, dış tık kapatmıyor, Escape kapatıyor; 390: alttan sayfa). Gerçek formlarla uzun içerikte iki sütun akışı denenmedi.

## 2026-11-23 — Elle yorumlar paneli düzeni
- Geniş ekranda satır başına 2 yorum; liste kendi içinde kayar (en çok ~480px), sayfa uzamaz. Telefonda tek sütun, iç kaydırmalı.
- "Yorum ekle" düğmesi başlıkta açma/kapama anahtarının yanına taşındı (telefonda yalnızca + simgesi); yeni yorum eklenince liste alta kayar ve ad alanına odaklanır. İki uyarı metni tek satırda birleşti, sayaç (8/12) eklendi; liste boşken yönlendirme yazısı.
- `Channel` bileşenine başlık için `extra` alanı eklendi.
- Doğrulama: tsc, vite build, Chrome fixture (1340/390): 2 sütun, iç kaydırma, ekleme + odak, taşma yok.

## 2026-11-23 — Müşteri: konum, kategori ve ürün paylaşımı
- Kullanıcı WhatsApp ve diğer uygulamalara bağlantı göndermeyi istedi. Güncel Sahne tasarımına uygun küçük paylaşım kontrolü kategori başlığına, ürün detay çubuğuna ve iletişim kartının konum alanına eklendi; karşılama/admin tasarımı değiştirilmedi.
- Ortak bileşen: WhatsApp, Telegram, kopyala, destekleniyorsa sistem paylaşımı. Kısa animasyonlu popover ekran kenarlarına yerleşir; X/Escape/dış tıkla kapanır. Kopyalama başarısı doğrulanır; izin hatasında eski yöntem, sonra elle kopyalama sunulur. Sistem paylaşımı iptalinde hata yok.
- Ürün/kategori bağlantılarında masa/oturum/kampanya sorguları paylaşılmaz; mevcut public rotalar kullanılır. Konum, işletmenin mevcut harita bağlantısıdır; cihaz konumu alınmaz. Editör önizlemesinde paylaşım gizlidir. Önceki iletişim kartı paylaşım/indirme davranışı korundu. Yeni bağımlılık veya backend değişikliği yok.
- Doğrulama: frontend TypeScript + Vite build geçti (mevcut bundle boyutu uyarısı sürüyor). Chrome fixture 320/390/768/1280/1440 px: taşma, uzun ad, çok görselli detay, kopyalama hata/başarı, paylaşım başarı/iptal/hata, X/Escape/dış tık/odak, hareket azaltma, eksik konum ve editörde gizleme geçti; JavaScript hatası yok. İletişim kartının çevirme/paylaşım/PNG indirme fixture'ı da geçti.
- Fiziksel cihaz, gerçek uygulamalara gönderim ve canlı sunucuda derin bağlantı akışı denenmedi; paylaşım API'leri fixture'da taklit edildi. Görüntüler ve kapsam: docs/customer-sharing-review/README.md. Commit/push yapılmadı.

## 2026-11-23 — Karşılama yorum duvarı: akıcı döngü ve karışık sıra
- Sabit sütunlara bölünen yorumlar yerine her sütun tüm gerçek yorum havuzundan karışık bir sıra kullanır. Sayfa açılışında yeni sıralama üretilir; aynı verilerle normal React güncellemeleri sırasında düzen sabit kalır. Yeni/sahte yorum eklenmedi; tek yorum varsa tekrar kaçınılmazdır.
- Eski sütun yüksekliği sahnenin yüksekliğine bağlıydı; taşan kartların gerçek uzunluğu animasyon mesafesine yansımıyordu. İki eşit içerik grubu ve sondaki eşit boşlukla yüzde 50 kaydırma artık tam bir döngüye karşılık gelir. Sütunların başlangıç evreleri farklılaştırıldı.
- Yalnızca dekoratif duvarda kartların canlı arka plan bulanıklığı kaldırıldı, metin iki satırla sınırlandı ve dört hareketli sütun için compositor katmanı ipucu eklendi. Tam yorumlar mevcut yorumlar sayfasında korunur; mobil yorum tasarımı değiştirilmedi. Yeni bağımlılık yok.
- Doğrulama: frontend TypeScript/Vite build geçti (mevcut büyük bundle uyarısı sürüyor). Gerçek Chrome fixture: 1024/1440/1920 masaüstü ve 390 px mobil; döngü sınırında konum sürekliliği, eşit içerik yüksekliği, ileri/ters hareket, tüm yorumların sütunlarda bulunması, yeniden renderda sabit sıra/yenilemede farklı sıra, 0–6 yorum, hareket azaltma, yatay taşma ve JavaScript hataları kontrol edildi. Fiziksel cihaz/Zen tarayıcısı ve canlı sunucuda performans profili denenmedi. Commit/push yapılmadı.

## 2026-11-23 — Yorum görünürlüğü ve Ne yesem önerileri
- Yorum anahtarları yalnızca taslağı değiştiriyordu; ayrıca public yanıt ve frontend tamamlanan istekleri 5 dakika saklıyordu. Google/elle yorum aç-kapat işlemi artık bağımsız PATCH ile anında kaydolur; kayıt sırasında tekrar işlem engellenir, hatada eski görünürlük korunur. Metin taslağı kaybolmaz; yorum metinlerini yayınlamak için Kaydet akışı devam eder. Google işletme seçimi kaydedilmeden Google açılamaz.
- Public yorum yanıtı no-store; frontend yalnızca eşzamanlı istekleri birleştirir. Kayıtta aynı pencereye olay, diğer aynı-origin sekmelere storage bildirimi gönderilir. Açık menü değişikliği alır; odak/sekme dönüşünde ve görünür sayfalarda 30 saniyede bir yeniden okunur (başka cihazlarda anlık websocket yayını yok). Google verisinin sunucu önbelleği korunur; kapalı kanaldaki yorumlar silinmez.
- Ne yesem önce ürün adı, kategori/üst kategori ve açıklamadan tutarlı tat grubunu seçer, ardından yalnızca uygun ürünleri açlık ve bütçeye göre sıralar. Tuzluya tatlı ekleyerek beş sonuç tamamlama kaldırıldı. Belirsiz yemekler dışarıda kalır; harici AI kullanılmaz, keyfi adlarda doğru kategori/açıklama gerekir. Kelime sınırları Balık/bal, pastırma/pasta gibi yanlış eşleşmeleri önler; Türkçe ana ad ve dil farkı gözetilir.
- Bütçe sabit TL eşikleri yerine uygun ürünlerin aynı para birimindeki göreli fiyatlarıyla değerlendirilir. Kayıtlı kalorisi olmayan yemek sıfır kalorili sayılmaz. Tükenmiş ürünler, kapalı grup/üst gruplar, saat diliminde gizlenenler ve kampanya dışındakiler elenir; etkin saat/kampanya fiyatı kullanılır. Geçersiz tercih/kampanya istekleri hata döner. Yeni bağımlılık veya şema değişikliği yok.
- Doğrulama: backend ve frontend build geçti (önceki frontend büyük paket uyarısı sürüyor). node backend/tests/reviews.test.mjs, node backend/tests/menu-recommendations.test.mjs ve node backend/tests/menu-assistant-reviews.test.mjs geçti. İkinci test tüm tat/açlık/bütçe kombinasyonlarını; üçüncü test gerçek Express handlerlarını taklit DB ile aç/kapat, kaydı koruma, yetki/doğrulama, stok, üst grup, saat gizleme/fiyat ve geçersiz kampanya açısından kontrol eder.
- Chrome fixture: açık müşteri sekmesinde gizle/göster, yorum metni taslağını koruma, kayıt hatasında eski durum, istek sırasında anahtar kilidi ve 1440/390 px Ne yesem soru-sonuç akışı geçti; taşma/JS hatası yok. Canlı DB, gerçek Google anahtarı, fiziksel cihaz denenmedi. Frontend ve backend birlikte deploy edilmeli; commit/push yapılmadı.

## 2026-11-23 — Yöneticiye yaz / özel yönetici gelen kutusu
- Tema Ayarları'na varsayılan kapalı Yöneticiye yaz seçeneği ve isteğe bağlı yönetici e-posta/telefon alanları eklendi. Kaydet ile yayınlanır; iletişim bilgileri doldurulursa müşteriye gösterilir. Kapalı özellikte public tema verisinden de çıkarılır, yönetim taslağında korunur.
- Mevcut Sahne/Sofra karşılama aksiyonlarında ve menü Diğer bölümünde özel not formu: öneri/şikâyet seçimi, 5–2000 karakter not, açılır isteğe bağlı ad/telefon veya e-posta. Mobilde not önce, yönetici iletişim bilgileri sonra; masaüstünde iki sütun. Gönderim ve başarı animasyonu, hata halinde taslak korunması, işlem sürerken kapanmama ve hareket azaltma desteği var.
- ManagerMessage adlı ayrı Prisma modeli (yonetici_mesajlari) ve ayrı API eklendi. Yalnızca admin rolü listeleyebilir, okundu işaretleyebilir ve silebilir; işletme kapsamı her işlemde uygulanır. Personel menüsünde bağlantı yok, doğrudan sayfada ve API'de de engel var. Eski öneri/şikâyet listeleri ve sayaçlarına mesaj kopyalanmaz. Gönderim sınırı süreç belleğinde işletme/IP başına 5/10 dakika.
- Raporlar → Yönetici Mesajları, mevcut responsive FeedbackInbox/Reader tasarımını kullanır; arama, okunmamış filtresi, sayfalama, mobil ayrıntı penceresi, okundu ve silme çalışır. Form türü ve yöneticiye özel olduğu okuyucuda belirtilir. Yeni bağımlılık eklenmedi.
- Doğrulama: Prisma istemcisi üretildi; backend/frontend build geçti (önceki büyük paket uyarısı sürüyor). manager-messages.test.mjs gerçek auth/Express + taklit DB ile özellik kapalı/açık, doğrulama, staff/anonim erişim reddi, sahte/iptal edilmiş rol, işletme ayrımı, okundu/silme ve gönderim limitini doğruladı. Mevcut tema-settings ve sofra-config testleri geçti. Chrome fixture 320/390/768/1024/1440 px: form, gönderim, hata/taslak, Escape koruması, gelen kutusu, staff sayfa engeli, kapalı bağlantı ve tema ayarı kaydetme geçti; yatay taşma/JS hatası yok.
- Canlı MySQL'e db push yapılmadı; fiziksel cihaz ve canlı sunucu akışı denenmedi. Deploy'da backend db:push + db:generate ve iki tarafın derlemesi gerekir. Ekran görüntüleri ve kullanım/deploy notları docs/manager-messages-review/README.md içinde. Commit/push yapılmadı.
- Canlı durum eşitlemesi: tema Kaydet sonrası aynı pencere olayı ve aynı-origin sekmelere storage bildirimi gönderilir. Müşteri tarafındaki useManagerContact hook'u yalnızca yayınlanan durum/iletişim bilgisini no-store endpoint'inden alır; açık menüde düğme yenilemeden gizlenir/geri gelir. Diğer cihazlar görünürken 30 saniyede bir veya odak dönüşünde güncellenir. Form açıksa özellik kapatıldığında menüye döner. Chrome fixture'da ikinci açık menü sekmesiyle kapat/aç ve yeni e-postanın görünmesi doğrulandı. Public metadata endpoint'i mesaj içeriklerini içermez; backend testinde kapalı durumun kişisel iletişim bilgisini vermediği ayrıca doğrulandı.

## 2026-11-23 — Diğer penceresini sığdırma / mesaj yazma animasyonu
- Yöneticiye yaz satırındaki zarfın otomatik kenar boşluğu kaldırıldı; tüm gezinti satırları ortak işaret/metin/ok sütunlarına hizalandı. Masaüstünde gezinti, oyunlar ve sol özellik alanı pencerenin yüksekliğine göre kompaktlaşır; içerik saklanarak değil ölçüler küçültülerek sığdırıldı.
- Yönetici görünümü ve kısa masaüstü formu küçültüldü. İsteğe bağlı ad/geri dönüş alanları masaüstünde küçük bir panelle açılır ve pencereyi uzatmaz; mobilde dikey akış ve güvenli iç kaydırma korunur. Geçiş animasyonu kısaltıldı; yazı güncellenirken başlık/alt şerit çizimini sabitleyen yerel katman düzeni uygulandı.
- useMessageIntro hook'u eklendi: yalnızca masaüstünde kısa örnek metin ve imleçle yazma/bekleme/geri silme, her açılışta bir kez. Örnek textarea değerine girmez, sayaca/yollanan mesaja eklenmez ve gönderme düğmesini açmaz. Tıklama, tuş, yapıştırma/IME girişinde durur; kullanıcı mesajı değiştirilmez. Başka kontrole yönelene odak zorlanmaz; mobilde otomatik klavye ve hareket azaltmada yazma animasyonu yoktur. Zamanlayıcılar ayrılırken temizlenir.
- Doğrulama: frontend TypeScript/Vite build geçti (önceki büyük bundle uyarısı sürüyor). Chrome fixture 1366×744, 1267×712, 1024×640, 1440×900, 1280×600, 390×844, 320×640: masaüstü ana görünüm/form/geri dönüş panelinde kaydırma ölçümleri, satır hizası, otomatik odak, örneğin silinmesi, müdahalede iptal, gerçek taslak/payload korunması, başka kontrolden odak almama, mobil odak ve hareket azaltma geçti; JS/yatay taşma hatası yok. Fiziksel telefon/Zen denenmedi. Görüntüler: docs/more-fit-review/README.md. Backend değişmedi; commit/push yapılmadı.

## 2026-11-23 — Toplu çeviri: kapsam, dil silme/ekleme ve yeni tasarım
- Kök neden: dil silinince çeviriler JSON alanlarında kalıyordu; aynı dil (ör. Rusça) yeniden eklenince "her şey hazır" görünüyordu. Artık dil silinince (tüm restoranlar) gruplar, ürünler, vitrin/hikâyeler, karşılama mesajı, Sofra tema metinleri ve çeviri sözlüğü temizlenir; yeni dil eklenirken eski artıklar temizlenir (alerjen metni korunur). `lib/language-cleanup.ts`.
- Alerjen otomatik metni artık sabit en/ru/ar yerine yalnızca ekli dillere yazılır (silinen dil geri gelmesin).
- Kapsam genişledi: gruplar, ürünler, ürün seçenekleri (grup + seçenek adları), vitrin, hikâyeler, karşılama ve menü metinleri (Sofra), hakkımızda (başlık/metin/öne çıkanlar), iletişim kartı (slogan/görev/saatler/adres), elle müşteri yorumları, kampanya adları. Yeni alanlar için `lib/i18n-dict.ts` çeviri sözlüğü (kaynak metin özetiyle: kaynak değişirse çeviri "bayat" sayılır, menüde Türkçe görünür, toplu çeviride "Kaynak değişti" çıkar); herkese açık menü çeviriyi dile göre bindirir (`lib/translatable.ts`).
- Toplu çeviri sayfası: dil kartlarında yüzde halkası, genel ilerleme çubuğu, 10 kategori sekmesi (eksik sayısı/tik), liste araması, 15'lik parçalarla çeviri + ilerleme çubuğu, "Kaynak değişti" rozeti, "Çevirileri sıfırla" (onaylı), dil listesi doğrudan veritabanından ve odağa dönünce yenilenir. Ayarlar'da dil silme uyarısı çevirilerin de silineceğini söyler.
- Doğrulama: tsc (ön/arka), vite build, backend testleri (test:translations: sözlük, bayat çeviri, sahte veritabanıyla dil temizliği ve metin toplama), Chrome fixture (1300/390). Gerçek veritabanı, gerçek çeviri servisi (OpenAI/MyMemory) ve herkese açık menünün çevrilmiş görünümü canlıda denenmedi. Backend deploy gerekir; mevcut bozuk Rusça için sayfadaki "Çevirileri sıfırla" bir kez çalıştırılmalı.

## 2026-11-24 — Garson paneli
- Yönetim üst çubuğuna "Garson" düğmesi; `/<yonetim>/garson-paneli` tam ekran, telefon öncelikli, sade pano. Şema değişikliği yok (db push gerekmez).
- Çağrılar: bekleyen masa kartları (en uzun bekleyen üstte, 2 dk sarı / 5 dk kırmızı titreşen), ne istediği (garson, hesap, nargile, vale, sipariş + ürünler + not), büyük "Ben gidiyorum" -> "Hallettim" düğmeleri. Başka garson gidiyorsa "Ayşe gidiyor" gösterilir; "Yine de ben gideyim" ile devralınır (işaret 20 dk sonra kendiliğinden düşer). Hallettim çağrıyı kapatır ve masaya uğranmış sayar.
- Masalar: tüm masalar renk kodlu (boş/dolu/çağrılı/rezerve), QR okutan ve kod girilen masa, hesap tutarı, masanın garsonu, "Son uğrayan: kim, ne zaman", 15 dk uğranmayan dolu masaya sarı, 30 dk'ya kırmızı nokta; "Masaya uğradım" düğmesi. Süzgeç: Hepsi/Dolu/Uğranmalı/Boş.
- Akış: QR okutmalar, çağrılar, gidiyorum/uğradı/hallettim kayıtları zaman çizgisinde.
- Yeni çağrıda üst bildirim + ses (aç/kapa) + titreşim, sekme başlığında sayı; 4 sn'de bir canlı yenileme, internet gidince uyarı.
- Arka uç: `lib/garson-board.ts` (saf mantık), `routes/garson.ts` (GET /board, POST /visit /claim /unclaim /resolve). Kayıtlar ayar tablosunda (`garson_board_v1`), eşzamanlı yazımda karşılaştır-ve-yaz ile kayıpsız. Test: `npm run test:garson`.
- Doğrulama: tsc (ön/arka), vite build, backend testi, Chrome fixture (390/1280): kartlar, bildirim, gidiyorum -> hallettim, masa sayfası, uğradım, Escape (dış tık kapatmaz), akış. Gerçek veritabanı, gerçek çağrılar, ses/titreşim ve gerçek telefon denenmedi. Backend deploy gerekir.

## 2026-11-24 — Garson paneli: açılır bölümler, web/mobil yerleşim

- Amaç: "Salon" gibi grup adları okunmuyordu; web ve mobil için ayrı yerleşim, açılır-kapanır bölümler, canlı çağrıda yanıp sönme isteniyordu.
- Değişiklik: `GarsonBoardPage.tsx`, `garson-board.css`. Her masa grubu açılır-kapanır kart oldu (büyük ad; "2 çağrı", "1 uğranmalı", "5/6 dolu" özeti; durum cihazda `garson_board_collapsed` ile hatırlanır). Kapalı bölümde yeni çağrı gelirse bölüm kendiliğinden açılır, ilgili masa ~12 sn yanıp söner. Web (≥1024px): geniş sayfa, büyük masa kutuları, kutuda hesap/QR bilgisi. Mobil düzen kompakt kaldı.
- Doğrulama: tsc, vite build, Chrome fixture (390 ve 1280): kapatma, kapalıyken çağrıda otomatik açılma, yanıp sönme, yatay taşma yok, sayfa hatası yok.
- Doğrulanmadı: gerçek telefon/tablet, gerçek veri; 320 px ve tablet genişliği ayrıca bakılmadı.

## 2026-11-24 — Garson paneli: tasarım baştan (telefon ve web ayrı)

- Amaç: panelin görünümü sıfırdan, telefon ve geniş ekran için birbirinden farklı yapılsın.
- Değişiklik: `GarsonBoardPage.tsx` ve `garson-board.css` yeniden yazıldı (veri/çağrı mantığı ve API aynı). Telefon: üstte radar durum kartı ("3 masa bekliyor" / "Her şey yolunda"), altta yüzen sekme çubuğu (Çağrılar/Masalar/Akış), yuvarlak masalar, alttan açılan ayrıntı sayfası. Web (≥1024px): sekmesiz üç bölmeli komuta merkezi — solda durum + süzgeç, ortada açılır-kapanır salon planı, sağda çağrılar + akış; masa seçince ayrıntı sağ panelde açılır (Escape/X ile kapanır). Açılır bölümler ve çağrıda otomatik açılma/yanıp sönme korundu.
- Doğrulama: tsc, vite build, Chrome fixture 320/390 (telefon) ve 1024/1280 (web): çağrı al/hallettim, uğradım, bölüm kapatma ve otomatik açılma, Escape, yatay taşma yok, sayfa hatası yok.
- Doğrulanmadı: gerçek cihaz, tablet (768) genişliği, gerçek veri.

## 2026-11-24 — Paylaşım simgesi / mobil kategori başlığı
- Git geçmişi ve son garson paneli günlüğü incelendi. Bu iş yalnızca müşteri paylaşım kontrolleriyle sınırlı tutuldu.
- Ürün detayının birleşik üst çubuğunda paylaşımın kendine ait yuvarlak kenarlığı/zemini kaldırıldı; sepet ve servisle aynı şeffaf yüzey, boyut ve hover davranışı kullanılır. Klavye odak göstergesi korundu.
- Mobil kategori/arama başlığına özel sınıf eklendi. Üst bilgi 10 px yapıldı; paylaşım, başlıkla aynı grid satırında dikey ortalanır. Uzun kategori adlarında da hizalama korunur. Ana menünün üst yazısı ve masaüstü kategori yerleşimi değiştirilmedi.
- Doğrulama: frontend TypeScript/Vite build geçti (mevcut büyük paket uyarısı sürüyor). Chrome fixture 320/390/768 px kategori, uzun kategori ve çok görselli ürün detayı; 1440 px ürün detayı: başlık/paylaşım merkezleri, üst yazı ölçüsü, ürün düğmesinin kenarlıksız/şeffaf zemini, paylaşımı açma-Escape ile kapatma ve yatay taşma kontrol edildi. JS hatası yok; ekran görüntüleri incelendi. Fiziksel telefon/Zen denenmedi. Commit/push yapılmadı.

## 2026-11-24 — Müşteri tarafında eksik İngilizce metinler ve iletişim kartı

- Profilin Tercihler / Bilgilerim / Avantajlar sekmelerinde, QR kartında, görünürlük ve telefon/e-posta değiştirme akışlarında doğrudan Türkçe yazılan arayüz metinleri mevcut `customerProfileUi` sözlüğüne bağlandı. İngilizce seçildiğinde otomatik görünür; bu sabit arayüz metinleri için toplu çeviri çalıştırmak gerekmez. Kişisel isimler ve kullanıcının girdiği tercihler değiştirilmez.
- Hikâye şeridi `name` alanını gösterirken toplu çeviri yalnızca `title1/title2` alanlarını tarıyordu. Hikâye adları ortak sözlüğe `story:<id>:name` anahtarıyla eklendi; mevcut Toplu Çeviri → Hikâyeler tarama/önizleme/kaydetme akışı bu adları da kapsar. Müşteri menüsü aynı çeviriyi seçili dilde okur. Kaynak ad değişince eski çeviri geçersizleşir; silinen hikâyeler ve başka işletmeler taramaya girmez. Daha önce çevrilmeyen adlar için toplu çeviri yeniden çalıştırılmalı.
- Kullanılan Sahne hikâye bileşenine menü dili aktarıldı; izlenme etiketi ve görüntüleyicideki kontroller için Türkçe/İngilizce sözlük eklendi. İzlenme kaydı dil değişince sıfırlanmaz.
- İletişim kartındaki ayrı Konumu paylaş / Share location düğmesi, kullanılmayan import ve bu düğmeye ait stiller kaldırıldı. Yol tarifi, ana kart paylaşımı ve görsel kaydetme korundu.
- Doğrulama: frontend TypeScript/Vite ve backend TypeScript derlemeleri geçti. `npm run test:translations --prefix backend` geçti; hikâye adının taranması, işletme/silinmiş/boş kayıt kapsamı, kaynak değişikliği, boşluk normalizasyonu, eksik çeviri ve dil silme senaryoları eklendi. Chrome fixture 320/390/768/1440 px: İngilizce profil sekmeleri, tercih ekleme/kaydetme, görünürlük, sahte API ile e-posta kod doğrulama, Türkçeye geçiş, hikâye açma/duraklatma/izlenme ve kart kontrolleri geçti; yatay taşma veya JS hatası yok. Ayrı kart kontrolünde ana paylaşım bağlantıları/panoya kopyalama, PNG indirme, mini harita ve açık renk tema da kontrol edildi. Ekran görüntüleri `frontend/node_modules/.qr-check/localization-shots/` içinde; masaüstü ve mobil örnekleri incelendi.
- Sınırlar: gerçek telefon/Zen, gerçek veritabanı, canlı çeviri sağlayıcısı ve gerçek e-posta gönderimi denenmedi. Mevcut büyük frontend paket uyarısı sürüyor. Frontend ve backend birlikte deploy edilmeli; şema değişikliği/migration yok. Commit/push yapılmadı. Kullanıcının mevcut `SUNUCU-KOMUTLAR.txt` değişikliği bu işe dahil edilmedi.

## 2026-11-24 — Görsel ayarlarını tek bölümde toplama

- Ayarlar → İşletme içindeki Görseller alanı, mevcut resim kırpma/yerleşim kontrollerinin altına taşındı. Alt alanın başlığı Görsel arka planı oldu; bölümün masaüstü ve mobil adı Görsel ayarları, açıklaması Kırpma, yerleşim ve arka plan olarak güncellendi.
- Mevcut arka plan modu ve anında kaydetme akışı aynen kullanılır. İşletme kimliği, logo ve Hakkımızda alanları İşletme bölümünde kaldı. API/backend değişikliği yok.
- Doğrulama: frontend TypeScript/Vite derlemesi geçti (mevcut büyük paket uyarısı sürüyor). Gerçek Chrome, sahte API ile 320/390/768/1440 px: alanın İşletme'den kalkması, kırpma kontrollerinin altında olması, mobil bölüm seçimi, anında kaydetme isteği ve bölümler arasında gidip gelince seçimin korunması kontrol edildi. Yatay taşma/JS hatası yok; mobil ve masaüstü ekran görüntüleri incelendi. Fiziksel cihaz ve canlı kayıt denenmedi. Commit/push yapılmadı.

## 2026-11-24 — Garson merkezinde masa kodu teslimi ve müşteri onayı

- Mevcut müşteri kapısı incelendi: kod müşteri hesabına değil `TableFloorSession` masa oturumuna bağlıdır; QR akışı mevcut geçerli kodu oluşturur ve müşteri `table-session-unlock` ile doğrular. Bu müşteri akışı değiştirilmedi.
- Garson merkezinde Masaya uğradım, kod kapısı açık ve oturum henüz doğrulanmamışsa kod teslimini ilk uğrayan garsona bağlar. Teslim sahipliği mevcut `garson_board_v1` ayarında `handoffs[sessionId]` ile tutulur; masa kodu tekrar kullanılsa bile yeni oturum eski teslim sahibini devralmaz. Kayıt güncellemesi mevcut karşılaştırmalı yazma/yeniden deneme mekanizmasını kullanır. Teslim kayıtları diğer olaylardan ayrı tutulur; 24 saat / en çok 400 kayıt sınırı uygulanır.
- Pano yanıtında PIN yalnızca teslim sahibi garsona ve kod beklenirken döner. Diğer garsonlar kimin kodu ilettiğini görür. Geçerli PIN sabit kalır; süresi dolmuş/eksik kod, doğrulama ile yarışta onayı sıfırlamayan koşullu güncellemeyle yenilenir. Kapı kapalıysa veya masa boşsa kod teslimi başlatılmaz. Ziyaret hatası için kontrollü yanıt eklendi.
- Web sağ paneli ve mobil masa ayrıntısında tekrar ziyaret düğmesinin yerine büyük kod ve Lütfen bu kodu müşteriye iletin açıklaması gelir. Doğrulamada kod kalkar, Müşteri onaylandı durumu ve tekrar ziyaret düğmesi görünür. Pano masa rozeti ve Akış listesi de onayı gösterir; hesap tutarı gösterimi korunur. Mevcut 4 saniyelik pano yenilemesi doğrulamayı algılar; teslim sahibi garsona tek seferlik, 6 saniyede kapanan bildirim verir (ses açıksa mevcut ses/titreşim akışı). İlk yüklemede geçmiş doğrulamalar tekrar bildirilmez; eski ağ yanıtları daha yeni pano durumunu ezmez.
- Mobil masa penceresi açıkken bildirimlerin arka planda/inert kalması da düzeltildi: toast ve banner açık modalın içine taşınır. X/Escape ve odak davranışı korunur. Hareket azaltma tercihine uyuldu.
- Doğrulama: frontend TypeScript/Vite ve backend TypeScript derlemeleri geçti (mevcut büyük paket uyarısı sürüyor). `npm run test:garson --prefix backend` geçti: mevcut çağrı/ziyaret testleri; teslim sahipliği, PIN gizliliği, yeni oturum, eski olay sınırından bağımsız saklama; gerçek garson/pano ve müşteri doğrulama route'larına bellek içi DB ile HTTP testleri (iki garsonun eşzamanlı ziyareti, geçerli kodun sabitliği, yanlış/başka masa kodu, onay sonrası gizleme, süresi dolan kod, yenilemeyle eşzamanlı doğrulama, işletme izolasyonu, kapalı ayar, boş masa, DB hatası).
- Gerçek Chrome fixture: 320×568, 390×844, 768×900, 1024×768, 1440×900 ekranlarda kod teslimi, yenileme sonrası korunma, canlı onay bildirimi, tekrar ziyaret, yeni oturum, kod yenileme, kapı kapatılınca alanın kalkması, Escape ve yatay taşma kontrol edildi. Bildirimin kendiliğinden kapanması/tekrarlanmaması ve başka garsonun PIN görememesi kontrol edildi; JS hatası yok. 1440 px ek senaryoda hesap tutarı ve onay rozeti birlikte doğrulandı. Mobil/kısa ekran ve web ekran görüntüleri incelendi; çıktılar `frontend/node_modules/.qr-check/garson-code-shots/` içindedir.
- Sınırlar: fiziksel telefon/tablet, canlı veritabanı, gerçek ses/titreşim ve üretimde çok kullanıcılı bağlantı denenmedi. Frontend ve backend birlikte deploy edilmeli; Prisma şeması/migration değişmedi. Commit/push yapılmadı; kullanıcının mevcut `SUNUCU-KOMUTLAR.txt` değişikliğine dokunulmadı.

## 2026-11-24 — Masayı kapat, kod penceresi katmanı, müşterinin ekranı

- Amaç: (1) garson panelinde "Masayı kapat", (2) müşteride kod girme penceresi sepetin arkasında kalıyordu, (3) garson müşterinin hangi ekranda olduğunu (menü, Pizza bölümü, sepet, oyun, kod girişi) görsün.
- Değişiklik: Backend `POST /api/admin/garson/close` (açık hesap varsa kapatmaz; oturum değiştiyse reddeder), `table-presence.ts` + `POST /api/menu/:slug/table-presence` (yalnızca kaba ekran türü ve kategori/ürün/oyun adı; sepet içeriği, arama metni, konum yok; 75 sn sonra düşer), pano `session.activity`, gate yanıtına `sessionId`. Frontend: kod penceresi `document.body`'ye portal + z-index 12000 (sepet 300'ün üstünde), kod alanındaki `/D/g` → `/\D/g`, `tablePresence.ts` (ekran bildirimi: değişince + 30 sn), sepet/oyun/kategori/ürün sayfalarına bildirim, garson panosunda masa altında canlı satır + ayrıntıda "Şu an", "Masayı kapat" (iki dokunuş onayı).
- Doğrulama: tsc (front/back), vite build, `npm run test:garson` (yeni table-presence testi dahil), Chrome fixture (web): canlı satır, kapatma isteği. 
- Doğrulanmadı: kod penceresinin gerçek sepetin üstünde görünmesi tarayıcıda denenmedi; gerçek DB/gerçek müşteri; telefonda garson ekranı bu turda yeniden bakılmadı.

## 2026-11-24 — Masayı kapat: açık hesapta zorla kapatma

- Amaç: Hesabı açık masa kapatılamıyordu; garson bilerek kapatabilsin.
- Değişiklik: `/close` isteği `force: true` ile açık hesap kontrolünü atlar; panelde ikinci dokunuşta "Hesap … ödenmemiş olabilir. Yine de kapat" uyarısı gösterilir. Oturum değişmişse (başka işlem) hâlâ reddeder.
- Doğrulama: tsc (front/back). Tarayıcıda/gerçek veride denenmedi.

## 2026-11-24 — Garson paneli: akış kısaltıldı

- Amaç: Akış 60 satıra kadar uzayıp sayfayı şişiriyordu.
- Değişiklik: Akış son 8 hareketi gösterir; "Tümünü göster" ile açılır, webde tam liste 380 px'lik kendi içinde kayan alanda. Webde akış kart içine alındı, satırlar sıkılaştırıldı.
- Doğrulama: tsc, vite build, Chrome fixture (390/1280) taşma ve hata yok. Ekran görüntüsüne ayrıca bakılmadı; gerçek cihazda denenmedi.

## 2026-11-24 — Garson servis renkleri, uğrama hatırlatması, sipariş geçmişi; müşteri tarafı düzeltmeleri

- Amaç: (1) servis türleri (garson, hesap, nargile, vale, sipariş) farklı renk ve menüdeki simgelerle görünsün; (2) dolu masaya belirli dakikada bir uğranması hatırlatılsın, süre Ayarlar → Masa ve asistan'dan yönetilsin; (3) masanın sipariş geçmişi görülsün; (4) sipariş fişi animasyonu yazıcı altta, fiş aşağıdan yukarı çıkacak şekilde ters çevrilsin; (5) menüde telefonda alt kısım beyaz görünmesin; (6) kategori paylaş düğmesi sağ üste alınsın; (7) "Yöneticiye yaz" liste satırında zarf yerine numara olsun.
- Değişiklik: Backend: ayar `garson_visit_reminder_minutes` (yok=15, 0=kapalı, 5–180), `PUT /settings/menu-features` `garsonVisitMinutes`, pano `visitMinutes` ve `session.orders`; uğranmalı eşiği ayara bağlı (çok bekledi = 2×). Frontend: garson panelinde tür renkleri/simgeleri, "Masaya uğra" bildirimi (ses+titreşim, yeni seviyeye geçişte), ayrıntıda açılır "Sipariş geçmişi"; ayarlarda açma/kapama + 5–60 dk kaydırıcı; `receipt-printer.css` ters çevrildi; `pageBackdrop.ts` (html/body arka planı tema rengine eşitlenir, tema-rengi meta etiketi); `menu-share.css` mobil kategori başlığında paylaş düğmesi sağ üst; `SahneMore.tsx` 03 Yöneticiye yaz / 04 İletişim.
- Doğrulama: tsc (front/back), vite build, `npm run test:garson` (yeni hatırlatma testleri), Chrome fixture: garson (390/1280) ve fiş yazıcısı (390/1280, ekran görüntüsüyle yazıcı altta/fiş yukarı doğrulandı).
- Doğrulanmadı: menüde alt beyazlığın gerçek telefonda (adres çubuğu/overscroll) giderildiği; kategori paylaş düğmesinin yeni konumu ve Yöneticiye yaz numaralarının ekranda görünümü (Sahne teması tarayıcıda açılmadı); ayarlar sayfasındaki yeni kaydırıcı tarayıcıda denenmedi; hatırlatma bildirimi gerçek süreyle beklenmedi.

## 2026-11-24 — Kategori paylaş düğmesi (masaüstü) kutunun sağ üst köşesine

- Sorun: Masaüstü kategori başlığında paylaş düğmesi metin sütununun içinde kalıyordu. Düzeltme: `menu-share.css` düğmeyi başlık kartının (`.sh-ghead`) sağ üst köşesine sabitler (telefondaki başlıkta önceki turda sağ üste alınmıştı).
- Doğrulama: vite build. Sahne teması tarayıcıda açılıp ekran görüntüsüyle bakılmadı.

## 2026-11-24 — Müşteri tarafında "Bahçe 2" masa etiketi

- Sorun: Karşılama ve menü başlığındaki çip yalnızca "Masa 2" yazıyordu; grup bilgisi gösterilmiyordu.
- Değişiklik: `table-session-gate` yanıtı `groupName` döndürür (backend); `tableContext.ts` içinde `useTableLabel` ("Bahçe 2", grup yoksa "Masa 2"; ad sunucudan gelince kendiliğinden güncellenir) ve `rememberTableGroupName`; karşılama (Sahne/board/klasik) ve menü başlığı bunu kullanır; `formatTableServiceLabel` de grup adını kullanır.
- Doğrulama: tsc (front/back), vite build. Tarayıcıda gerçek QR bağlantısıyla denenmedi.

## 2026-11-24 — Garson: kapanan masada eski "son uğrayan" görünmesin

- Sorun: Masa kapatıldıktan sonra boş masada "Son uğrayan: sen · 1 sa 32 dk" ve masa altında "Sen · 54 dk" yazısı kalıyordu.
- Değişiklik: `buildBoard` yalnızca açık oturumu olan masada ve kaydı oturumun açılışından sonraysa son uğramayı gösterir (kapalı masada ve yeni oturumda eski kayıt görünmez). Kayıtlar silinmez, akışta durur.
- Doğrulama: `npm run test:garson` (yeni kapalı/yeniden açılan masa testi), backend tsc. Tarayıcıda denenmedi.

## 2026-11-25 — Garson paneli: servis renkleri, uğranmalı görünümü, varyant gösterimi, tatlı dokunuşlar

- Amaç: (1) çağrı olan masanın halkası ve üstteki bildirim servis rengine göre olsun (nargile mor vb.); (2) uğrama süresi dolan masada soluk saat simgesi ve altında "Uğranmalı" yazsın; (3) seçenekli (varyantlı) ürünlerin seçeneği garsona görünsün; (4) panele genel güzelleştirme.
- Değişiklik: Frontend `GarsonBoardPage.tsx`/`garson-board.css`: bir masada birden çok servis varsa halka türlere bölünmüş renkli (conic), parlama/yanıp sönme en yeni çağrının rengiyle; yeni çağrı bildirimi servis renkli ve simgeli; "uğranmalı" masada saat rozeti (soluk, çok bekleyende kırmızı) ve alt yazı "Uğranmalı"; seçenekler küçük etiket olarak (çağrı, sipariş geçmişi); bölge başlığında doluluk çubuğu, dolu masalarda ışıltı, hover/tıklama hareketleri, ayrıntıda simge kutuları, "Kaydedildi" animasyonu. Backend: müşteri siparişinde "Ürün (Büyük, Peynirli)" seçenek özeti artık sunucuda silinmiyor (`public-menu.ts` ürün adının sonundaki parantezi koruyor); `garson-board.ts` `splitVariant` ile ad/seçenek ayrılıyor.
- Not: Seçenek özeti, müşteri sepetinden gelen ad sonundaki parantezden alınır. Bu düzeltmeden ÖNCE verilmiş siparişlerde seçenek kayıtlı değildir (sunucu silmişti), yalnızca yenilerinde görünür.
- Doğrulama: tsc (front/back), vite build, `npm run test:garson` (yeni seçenek ayırma testleri), Chrome fixture (390/1280): bölünmüş halka, saat rozeti, renkli bildirim, taşma yok.
- Doğrulanmadı: gerçek müşteri siparişiyle seçenekli ürünün uçtan uca akışı, telefon ve tablette gerçek cihaz, ses/titreşim.

## 2026-11-25 — Garson paneli v3: uğrama yayı, tek dokunuş, kaydırma, "Sıradaki", alerji bilgisi, sadeleştirme

- Amaç: Panelin daha yaratıcı ve sade olması; gereksiz tekrarların kaldırılması.
- Değişiklik: Masa yuvarlağının çevresinde uğrama süresini gösteren kısalan yay; uğranmalı masada tek dokunuşla "uğradım" (soluk saat düğmesi, üzerine gelince ✓); çağrı kartında sağa kaydırarak "Ben gidiyorum"/"Hallettim" (düğmeler de duruyor); çağrı listesi sıralaması (yoldaki > kimsenin almadığı > başkasının aldığı) ve ilk karta "Sıradaki/Yoldasın" şeridi, büyük düğme; masa altında tek satır (çağrı / Uğranmalı / canlı ekran / son uğrayan); alerji rozeti ve ayrıntıda "Alerji / diyet" satırı; servise göre ayrı titreşim; açıkken ekranı uyanık tutma (Wake Lock); kaldırılanlar: web'de "Salon planı" başlığı ve "Hepsini kapat", sol menüdeki Dolu/Uğranmalı kutuları, telefonda üstteki iki kısayol çipi, "Basınca kim, ne zaman…" açıklaması. Çağrı kartında numara yuvarlağı artık servis rengi (masa yuvarlağıyla aynı). Backend: müşterinin işaretlediği alerji/diyet kimlikleri (yalnızca bilinen katalog kimlikleri, 75 sn sonra silinen kısa ömürlü ekran bilgisiyle) panoya `session.prefs` olarak gelir; `table-presence.ts` temizler.
- Doğrulama: tsc (front/back), vite build, `npm run test:garson` (yeni prefs testi), Chrome fixture 390/1280: kaydırarak üstlenme (claim istekleri), yay/rozetler/ayrıntı ekran görüntüsüyle, taşma ve sayfa hatası yok.
- Doğrulanmadı: gerçek telefonda kaydırma hissi ve Wake Lock; gerçek müşteri alerji verisi uçtan uca; ses/titreşim. Gizlilik notu: müşteri alerji/diyet tercihini menüde işaretlemişse bu artık garson panosuna (kısa ömürlü) gider; müşteriye bu paylaşım ayrıca bildirilmiyor.

## 2026-11-25 — Garson: seçili masa görünümü, titreşim ayarı

- Sorun: Seçili masanın dış çizgisi (outline) uğrama yayıyla üst üste biniyordu.
- Değişiklik: Seçili masa artık halka yerine yumuşak ışıklı bir kutu içinde (üstte küçük tutamaç şeridi, halka hafif büyür); `garson-board.css`. Servise göre titreşim ayarı Ayarlar → Menü deneyimi'ne ("Garson titreşimi" bölümü) taşındı: her servis için Kapalı/Kısa/Çift/Üçlü/Uzun seçilir, seçince cihaz örnek titreşir. Backend: `garson_vibration` ayarı (yalnızca kimlikler, geçersizler varsayılana düşer), `PUT /settings/menu-features` `garsonVibration`, pano `vibration`. Frontend: `lib/garsonVibration.ts`, `GarsonVibrationEditor.tsx`.
- Doğrulama: tsc (front/back), vite build, `npm run test:garson` (yeni titreşim ayar testleri), Chrome fixture hem açık hem KOYU temada (koyu için `colorScheme: 'dark'`). Not: önceki ekran görüntüleri tarayıcının varsayılan açık temasıyla alınmıştı; panel sistem temasını (prefers-color-scheme) izler, bu yüzden koyu cihazlarda koyu görünür.
- Doğrulanmadı: ayarlar sayfasındaki yeni bölümün tarayıcıda görünümü, gerçek telefonda titreşim desenleri.

## 2026-11-25 — Garson titreşimi ayar ekranı yeniden tasarlandı

- Sorun: Ayarlar'daki "Garson titreşimi" bölümü sade bir düğme listesiydi, "Dene" yoktu.
- Değişiklik: `GarsonVibrationEditor.tsx` + `admin-settings.css`: her servis kendi rengiyle (garson panelindeki renkler) bir kart; desenler çizimle gösterilir (dolu çubuk = titreme, boşluk = ara; Kapalı = üstü çizili simge); her kartın sağında "Dene" — telefonda cihazı titretir, masaüstünde çubuklar desen süresince sırayla yanar; telefonda Dene tam genişlik düğme, desen kutuları 5 eşit sütun.
- Doğrulama: tsc, vite build, Chrome fixture 1000 (açık/koyu) ve 390: taşma ve hata yok, ekran görüntüleriyle bakıldı. Seçim artık titretmez, yalnızca "Dene" titretir.
- Doğrulanmadı: gerçek telefonda titreşim ve ayarlar sayfasının tamamı içinde görünümü (bileşen ayrı sayfada denendi), kaydetme akışı.

## 2026-11-25 — "Çağrın alındı" bildirimi ve XOX oyununda grup adlı masa etiketi

- Sorun: Müşterinin servis çağrısı bildiriminde sağ üstte "Masa 1" yazıyordu (grup adı yoktu).
- Değişiklik: `ServiceCallNotice.tsx` grup varsa `formatTableServiceLabel` ile "Bahçe 1" yazar, yoksa "Masa 1"; `XoxGame.tsx` aynı etiketi kullanır. Önceki turdaki `tableContext.ts` grup adı altyapısı kullanıldı.
- Doğrulama: tsc, vite build. Tarayıcıda gerçek QR ile denenmedi. Fiş yazıcısındaki "Masa" satırı grup varsa "Masa: Bahçe 5" gösterir (değiştirilmedi).

## 2026-11-25 — Sipariş fişi: büyük "Menüye dön", fişi tutup koparma, buruşturup top yapma

- Amaç: Sipariş sonrası ekranda küçük "Menü" düğmesi yetersizdi; fiş yazıcıdan çıkınca gerçekçi koparılabilsin, buruşup top olsun, savrulabilsin.
- Değişiklik: `ReceiptPrinter.tsx` + `receipt-printer.css`. Üstte büyük, turuncu "Menüye dön — Seni bekleyen daha bir sürü lezzet var" kartı (tamamlanınca iner, parıltı + ok animasyonu; telefonda ve webde). Fiş tutulup çekilince önce yazıcıya bağlı gibi gerilir, yeterince çekilince POS kâğıdı gibi zigzag kenardan kopar (yazıcıda kopuk uç, kâğıt parçacıkları, kısa titreşim); tutulan noktaya göre sallanıp döner. Bırakınca buruşur (kırışık çizgileri + daireye sıkışma), kâğıt topuna dönüşür; top yerçekimiyle zıplar, tutulup savrulabilir, ekran kenarlarından sekip durur. Alttaki "Tut ve çek: kopar" tutamağına dokunmak/klavyeyle basmak fişi kendiliğinden koparıp atar. Hareket azaltma açıksa fiş sadece kalkar (top yok). Fiş ekrana sığmazsa en çok %62'ye küçültülür (aşırı uzunsa içinde kaydırılır, kopar tutamaktan yapılır). Eski küçük "Menü" düğmesi kaldırıldı. İngilizce metinler eklendi.
- Doğrulama: tsc, vite build, Chrome fixture 390 ve 1280 (koyu tema): sürükleyip koparma, bırakınca buruşma, topun düşüp sekmesi, topu savurma, tutamağa dokunarak otomatik koparma, hareket azaltma; ekran görüntüleriyle bakıldı; taşma ve sayfa hatası yok.
- Doğrulanmadı: gerçek telefonda parmakla tutma hissi (fixture fare ile yapıldı), çok uzun fişte (sığdırma sonrası da kaydırma gereken) davranış, Safari'de `zoom`/`scale` özellikleri, sipariş akışının uçtan uca (sunucuya gerçek sipariş) denemesi.

## 2026-11-25 — Ürün detayı: İçindekiler / Alerjenler etiket tasarımı

- Amaç: İçindekiler düz yazı olarak okunması zordu; web ve mobilde daha güzel, taranabilir olsun.
- Değişiklik: `lib/ingredientChips.ts` (serbest metni etiketlere böler: temel malzemeler / "isteğe göre eklenebilir" ayrılır; liste gibi değilse null → eski düz yazı kartı), `IngredientCard.tsx` (başlık + sayaç, tanıdık malzemelere küçük simge, ekstralar kesik çizgili "+" etiket, alerjenler amber etiket, 12'den çoksa "+N tane daha"/"Daha az göster", etiketler sırayla belirir), `siparis-product.css` (webde tam genişlik), `SiparisProductPage.tsx` kullanır. Yalnızca Sipariş temasının ürün sayfası; diğer temalar (Standart, Alive, Luxury vb.) değişmedi.
- Doğrulama: tsc, vite build, parser testi (kullanıcının örnek metni dahil), Chrome fixture 390/1100 koyu tema: ekran görüntüsüyle bakıldı, taşma yok.
- Doğrulanmadı: gerçek ürün sayfasında (görsel/sepet çubuğuyla birlikte) görünüm; farklı yazılmış içerik metinlerinde ayrıştırma (heuristik; hatalı bölünürse düz yazıya düşer ama bazı cümleler yanlış etiketlenebilir); İngilizce/diğer dillerde ayrıştırma sınırlı.

## 2026-11-25 — Sahne menüsü (web): kategori ön izlemesine parçalı açılış animasyonu

- Amaç: Kategori üstüne gelince çıkan resim tek kart olarak beliriyordu; GSAP'li clipPath örneğinden esinlenilen parçalı açılış istendi.
- Değişiklik: `SahnePeek.tsx` (yeni) + `SahneMenuDesktop.tsx` + `sahne-menu.css`. Resim, SVG maske parçalarının (kareler, yatay hap çubuklar, mozaik, daireler, dikey çubuklar; kategori sırasına göre döner) ortadan büyümesiyle parça parça belirir, bir kez nefes alır; imleç ayrılınca parçalar kenarlardan kapanır. Hızlı geçişte önceki animasyon kesilir. Resim önce yüklenir, sonra maske açılır. Hareket azaltmada animasyonsuz gösterim. GSAP projede zaten vardı (yeni paket yok). Kart 190 → 230 px.
- Doğrulama: tsc, vite build, Chrome fixture (sahte resimle): beş maske, ara kare ve son hâl ekran görüntüsüyle, ayrılınca gizlenme, hızlı geçiş sonrası takılma yok, konsol hatası yok.
- Doğrulanmadı: gerçek Sahne menüsünde gerçek kategori fotoğraflarıyla ve gerçek fare hareketiyle; Safari/Firefox'ta `clip-path` + SVG dönüşümü.

## 2026-11-25 — Ürün sayfası: "Tabak görünümü" (yeni premium tasarım, ayarla açılır)

- Amaç: Ürün detayı diğer ekranlara göre sıradan kalmıştı; yeni, etkileyici bir tasarım istendi. Mevcut tasarım korunur, yeni tasarım Ayarlar'dan açılır/kapanır.
- Ayar: Ayarlar → Menü deneyimi → "Ürün sayfası" → "Tabak görünümü" (varsayılan KAPALI). Backend: `product_plate_view` ayarı, `PUT /settings/menu-features` `productPlateView`, ürün detay yanıtı `menuFeatures.plateView`. Açık değilse ya da ürünün resmi yoksa klasik sayfa gösterilir (`SiparisProductPage` artık seçici; eski sayfa `ClassicProductPage`). Yalnızca Sipariş ve Sofra temalarının ürün sayfasını etkiler.
- Yeni tasarım (`components/public/plate/`): solda yapışkan koyu stüdyo sahnesi (fotoğrafın baskın rengiyle ışık, akan aurora, film greni), seramik tabak içinde ürün fotoğrafı; fareyle üç boyutlu eğilme + parlama, fare/parmakla çevirme (atalet), kaydırdıkça dönme, giriş koreografisi, imleç etiketi; çevresinde yavaşça dönen malzeme adları (içindekilerden), etiketin üstüne gelince parlar; seçenek/boyut seçince tabak büyür/küçülür, seçilen ekstra malzemeler tabağa uçup konar, fiyat sayaç gibi akar; müşterinin alerji/diyet tercihiyle çakışma varsa kırmızı halka + kırmızı malzemeler + "Dikkat" kartı, çakışma yoksa yeşil halka ("yazılı içerik bilgisine göre"; güvenlik iddiası yok); sıcak yemeklerde hafif buhar; sepete ekleyince tabak sepete uçar; "Yanında ne gider": küçük tabaklar masaüstünde ana tabağa sürüklenince sepete eklenir ("+" her yerde); çok görselli üründe küçük resim şeridi; sağ sütunda editoryal tipografi, kelime kelime açılan başlık, bölümlerin kaydırınca yükselmesi, manyetik "Sepete ekle". Mobilde eğim yok; sahne yapışkan, içerik üstüne kayar; tabak yatay kaydırarak döner. Hareket azaltma tercihinde animasyonlar kapalı.
- Doğrulama: tsc (front/back), vite build, Chrome fixture 1440 ve 390 (koyu tema, sahte tabak fotoğrafıyla): tabak çevirme, sürükle-bırakla sepete ekleme (rozet 0→1), boyut seçimi fiyatı 350→440'a akıtır ve malzeme uçurur, malzeme etiketi yörüngede parlar, alerji çakışması kırmızı halka/malzeme, taşma ve konsol hatası yok; ekran görüntülerine bakıldı.
- Doğrulanmadı: gerçek ürün fotoğraflarıyla görünüm (yandan çekilmiş/dikdörtgen kompozisyonlarda yuvarlak kesim kötü durabilir; bu yüzden ayar kapalı geliyor), gerçek telefonda parmakla çevirme/akıcılık ve performans, Safari/Firefox, hareket azaltma modunda ekran görüntüsü, siparişi uçtan uca sunucuya gönderme, farklı temalarda (Sofra gündüz modu) renk uyumu.

## 2026-11-25 — "Ürün sepete eklendi" bildirimi her ekranda aşağıda

- Sorun: Geniş ekranda (≥768px) bildirim sayfanın üstünde çıkıyordu.
- Değişiklik: `siparis-menu.css` içindeki masaüstü üst konum kuralı ve kullanılmayan `siparis-toast-in-top` animasyonu kaldırıldı; bildirim telefonda ve webde aşağıda (alt çubuğun hemen üstünde) çıkar.
- Doğrulama: tsc, vite build. Tarayıcıda gerçek ekranla bakılmadı.

## 2026-11-25 — Tabak görünümü (telefon): dokununca tabak öne gelir

- İstek: Telefonda tabağa dokununca büyüyüp öne gelsin; başka yere dokununca ya da kaydırınca küçülsün.
- Değişiklik: `Plate.tsx` + `plate-product.css`. Dokununca (sürüklemeden) tabak yaylanarak ekran genişliğine yakın büyür (~1,5×, ekrana göre hesaplanır), yörünge yazısı silinir, gölge/ışık artar, dalga çıkar; tabağın dışına dokununca, tabağa tekrar dokununca ya da ~24 px kaydırınca yumuşakça küçülür. Çevirme (yatay sürükleme) büyükken de çalışır. Hareket azaltmada animasyonsuz (1,25×).
- Doğrulama: tsc, vite build, Chrome fixture 390 (dokunmatik): büyüdü (1,56×), dışarı dokununca ve kaydırınca eski boyuta döndü, ekran görüntüsüne bakıldı, hata yok.
- Doğrulanmadı: gerçek telefonda parmakla his/akıcılık, çok küçük/çok uzun ekranlarda hesaplanan ölçek.

## 2026-11-25 — Düzeltme: müşteri bildirimi geri alındı, yönetici panelinde Ürünler bildirimi aşağıya

- Yanlış anlaşılma: "Ürün sepete eklendi" (müşteri menüsü) bildiriminin konumunu değiştirmiştim; istenen bu değildi. `siparis-menu.css` değişikliği geri alındı (masaüstünde bildirim yine üstte).
- Asıl istek: Yönetici panelinde ürün eklendikten/kaydedildikten sonra çıkan bildirim ("Ürün kaydedildi.") üstte değil altta çıksın. `AdminToast` için `admin-toast--bottom` varyantı (alt orta, kısa yukarı kayma animasyonu; telefonda alt çubuğun üstünde) eklendi, yalnızca `ProductsPage` kullanır; diğer admin sayfaları eskisi gibi sağ üstte. Ürün penceresi açıkken telefondaki mevcut `pe-modal-toast` konumu korunur.
- Doğrulama: tsc, vite build, Chrome fixture 1280/390: bildirim alt ortada (merkez sapması 0).

## 2026-11-25 — Kategori sayfası: "Sushi bandı" (kaiten) görünümü

- Amaç: Kategoriye girince ürünler dönen bir sushi bandı üzerindeki tabaklar olarak görünsün; Ayarlar'dan açılıp kapansın (mevcut kart listesi korunur).
- Ayar: Ayarlar → Menü deneyimi → "Ürün ve kategori görünümü" → "Sushi bandı (kategori sayfası)" (varsayılan KAPALI). Backend: `category_belt_view` ayarı, `PUT /settings/menu-features` `categoryBeltView`; `SofraConfig.beltView` (ortak şema) `loadSofraConfig` içinde bu ayardan doldurulur (tema kaydı ezmez). Yalnızca Sahne (Sofra) menüsünün kategori sayfası; ana sayfa, arama sonucu ve 4'ten az / 24'ten çok ürünlü kategoriler eski kart listesiyle kalır. Alt gruplar (subgroups) yine kart.
- Tasarım (`sahne/KaitenBelt.tsx`, `kaiten.css`): Masaüstünde perspektifli oval bant (canvas ile çizilir: gölge, kalınlık, bantla akan çıtalar, orta ada), tabaklar bant üzerinde sürekli döner; üstüne gelince bant durur, tabak ışıldayıp yükselir, adada adı/fiyatı çıkar; sürükle-savur (atalet); önceki/durdur/sonraki düğmeleri; tabak halkaları fiyat dilimine göre renkli, altında renk açıklaması. Tabağa tıklayınca ayrıntı penceresi tabağın yerinden büyüyerek açılır (büyük tabak, açıklama, kcal, fiyat, "Sepete ekle"/"Seçenekler", "Ayrıntı"). Telefonda yatay kayan bant (kenarlarda solma): kaydırınca atalet + en yakın tabağa oturur, boştayken yavaşça akar; ortadaki tabağın adı/fiyatı/"ekle" altta; dokununca ayrıntı penceresi (alttan sayfa). Hareket azaltmada bant durağan, düğmelerle adım adım. Görünmezken animasyon durur.
- Doğrulama: tsc (front/back), vite build, sofra-config/theme-settings/manager-messages backend testleri, Chrome fixture 1280 ve 390 (koyu tema, sahte tabak resimleriyle): bant akıyor, üstüne gelince duruyor, sürükleyince kayıyor, tabak tıklayınca pencere açılıyor/Escape ile kapanıyor, adada metin çıkıyor, telefonda sürükleyip tabağa oturuyor; ekran görüntülerine bakıldı; taşma/konsol hatası yok.
- Doğrulanmadı: gerçek Sahne menüsünde gerçek ürün fotoğraflarıyla (yuvarlak kesim her fotoğrafa yakışmaz), gerçek telefonda parmakla akıcılık/performans, Safari/Firefox, çok uzun ürün adları, ürün sayısı 20+ olan kategorilerde tabak büyüklüğü, "Sepete ekle"nin gerçek sepete düşmesi (fixture'da boş fonksiyon).

## 2026-11-25 — Sushi bandı düzeltmeleri: pencere ve otomatik dönme

- Sorunlar: (1) Tabağa tıklayınca açılan pencere bozuk görünüyordu: tabaklar pencerenin üstüne çıkıyor, pencere sayfanın altında kalıyordu. Sebep: `.sahne` sınıfının `position: relative` kuralı pencerenin `position: fixed` kuralını eziyordu; ayrıca tabakların yüksek z-index'i pencerenin üstüne taşıyordu. (2) Bant kendiliğinden dönmüyordu: işletim sisteminde "hareketi azalt" açık olan cihazlarda bant tamamen duruyordu.
- Değişiklik: `kaiten.css`: pencere `.kb-dlg.sahne` ile sabitlendi, `.kb` yeni istif bağlamı (`isolation: isolate`) oluşturur, belt kapsayıcısından gereksiz `sahne` sınıfı kaldırıldı (min-height/arka plan veriyordu); pencerede "Sepete ekle" yazısı hep görünür. `KaitenBelt.tsx`: hareketi azalt açıkken bant artık yine akar ama yavaş (masaüstü 15 / telefon 12 px/sn) ve yaylanmasız; durdur düğmesi duruyor; ayrıntı penceresi açıkken bant durur, kapanınca devam eder.
- Doğrulama: tsc, vite build, Chrome fixture: normal ve hareket-azalt modlarında bant akıyor (41 / 19 px / 1,5 sn), pencere açıkken duruyor, kapanınca akıyor, pencerenin üstünde yalnızca pencere var; 1280 ve 390 ekran görüntüleri (pencere düzgün, telefonda alttan sayfa), taşma/konsol hatası yok.
- Doğrulanmadı: gerçek menüde gerçek fotoğraflarla, gerçek telefonda performans.

## 2026-11-25 — Sushi bandı: alttaki fiyat açıklaması kaldırıldı

- İstek: Bandın altındaki fiyat aralıklı renk açıklaması (mavi 230–270 ₺ vb.) kalksın.
- Değişiklik: `KaitenBelt.tsx`'ten `Legend` bileşeni ve fiyat dilimi listesi, `kaiten.css`'ten ilgili kurallar silindi. Tabak halkaları yine fiyata göre renkli kalır; ürün adı/fiyatı ortadaki adada (masaüstü) ya da bandın altındaki satırda (telefon) görünür. Altta yalnızca kısa ipucu satırı duruyor.
- Doğrulama: tsc, vite build, Chrome fixture (1280/390) hata yok.

## 2026-11-26 — Kategori ön izlemesi: parçalar birleşip tüm resmi gösteriyor

- Sorun: Masaüstünde kategori üstüne gelince çıkan parçalı resim, parçalar arasındaki boşluklar yüzünden resmin bazı kısımlarını gizli bırakıyordu.
- Değişiklik: `SahnePeek.tsx`. Parçalar önceki gibi her kategoride farklı biçimde belirir; ardından birbirine doğru büyüyüp birleşir (boşluklar kapanır, daireler köşeli parçalara dönüşür) ve en sonda tek yuvarlak köşeli resim olarak tamamı görünür. İmleç ayrılınca birleşik resim önce yeniden parçalanır, sonra kenarlardan kapanır. Önceki "nefes alma" hareketi kaldırıldı. Hareket azaltmada doğrudan tam resim gösterilir.
- Doğrulama: tsc, vite build, Chrome fixture (sahte resim): kareler/daireler birleşip tam yuvarlak köşeli resme dönüşüyor (ara kareler ve son hâl ekran görüntüsüyle), ayrılınca gizleniyor, konsol hatası yok.
- Doğrulanmadı: gerçek kategori fotoğraflarıyla ve diğer üç maske türünde (çubuklar, mozaik, dikey çubuklar) ayrı ayrı ekran görüntüsü; son adımdaki köşe geçişinde çok küçük bir sıçrama olabilir.

## 2026-11-26 — Sipariş sonrası fiş ekranı: onay damgası ve yandaki yazılar

- Amaç: Sipariş onaylandıktan sonraki fiş yazıcısı ekranını (21st.dev "food ticket print" ilhamıyla) daha anlamlı yapmak.
- Değişiklik: `ReceiptPrinter.tsx` ve `receipt-printer.css`. Fişe kağıda mürekkep gibi basılan kırmızı "SİPARİŞ ONAYLANDI" damgası eklendi (saat ile; zaten iletilmiş sipariş için turuncu "DAHA ÖNCE İLETİLDİ"). Geniş ekranda (1100 px ve üstü) fişin sağında duruma göre değişen yazı: alınıyor → basılıyor → "Tamam, mutfak fişi aldı" (masa/ürün/toplam çipleriyle) → fiş koparılınca "Koptu!" → top olunca "Fişini artık göremiyoruz. Ama olsun, senin için çoktan hazırlanmaya başladık bile." Dar ekranda yalnızca fiş koptuktan sonra, boşalan alanda bu son mesaj görünür; makine ekranındaki durum satırı da değişir. TR/EN metinler eklendi. Kopar/buruştur/fırlat mantığına dokunulmadı.
- Doğrulama: tsc, vite build, Chrome fixture (1280 ve 390): damga fiyatları kapatmıyor, yan yazı her aşamada değişiyor, kopar/top/savurma/otomatik kopar/hareket azaltma akışı çalışıyor, yatay taşma ve konsol hatası yok.
- Doğrulanmadı: gerçek telefon; 640–1099 px arası tablet genişliği; çok uzun ürün listesinde damganın konumu; 21st.dev paketi kurulmadı, yalnızca ekran görüntüsündeki tasarım örnek alındı.

## 2026-11-26 — Sushi bandı: tabağa dokununca doğrudan ürün sayfası, telefonda boşluk

- İstek: Bantta bir tabağa tıklayınca araya ikinci bir pencere girmesin, doğrudan ürün detayı açılsın (telefon ve masaüstü); telefonda sayfanın altında çok boşluk kalıyordu.
- Değişiklik: `KaitenBelt.tsx`, `kaiten.css`. Ara ayrıntı penceresi (ve CSS'i, "bant durur" mantığı) tamamen kaldırıldı; tabak tıklaması `onOpen(ürün id)` çağırır. Telefonda adı satırındaki ikinci ok düğmesi kaldırıldı (sepet/seçenek düğmesi zaten kalıyor). Telefon bandının tabakları büyütüldü (genişliğin %46'sı, en çok 200 px) ve bant + adı satırı + ipucu boş ekranın ortasında duruyor (`min-height`).
- Doğrulama: tsc, vite build, Chrome fixture (1280 ve 390): tıklayınca doğru ürün id'si gidiyor, ara pencere yok, bant akıyor/sürükleniyor, taşma ve konsol hatası yok.
- Doğrulanmadı: gerçek telefonda boşluğun azalması (fixture'da sayfa yalnızca bant içeriyor; gerçek sayfada başlık, alt bilgi ve alt menü ile yüksekliğin `calc(100svh - 330px)` tahmini uyuşmayabilir); gerçek ürün sayfasına geçiş.

## 2026-11-26 — Masa oturum geçmişi, masa sahibi ve kalabalık masa mantığı

- İstek: Garson tarafında masanın tüm geçmişi oturum bazlı log gibi tutulsun (kaç dakikada kim gitti, hesap ne zaman istendi, ne zaman kalktılar, toplam süre); masa boşken ilk okutan "masa sahibi" olsun, diğerleri ayrışsın; 10 kişilik masadaki sorunlar düzeltilsin.
- Bulunan gerçek hata: Sipariş de garson çağrısı de aynı türde ("waiter") kaydediliyordu ve aynı masadan 45 sn içinde gelen ikinci istek "tekrar" sayılıp sessizce atılıyordu. Yani 10 kişilik masada ikinci kişinin siparişi kaybolabiliyordu. Ayrıca masa kapatıldıktan sonra eski telefonlar çağrı/siparişle masayı yeniden açabiliyordu.
- Değişiklik (şema değişmedi, `db push` gerekmez; backend deploy gerekir):
  - `table-people.ts` (yeni, saf mantık + test): oturuma katılan telefonlar (rastgele kimlik; ilki masa sahibi, kod kapısı açıksa kodu giren), oturum günlüğü, geçmiş/özet üretimi (süreler, gelme süresi, hesap→kalkış, çağrı başına kim gitti). `table-session-log.ts`: karşılaştır-ve-yaz ile oturum meta'sına yazma. `table-floor.ts`: meta artık kişi/günlük alanlarını koruyor.
  - `public-menu.ts`: QR okutma, kapı, kod girişi, durum bildirimi ve çağrı/sipariş telefonu oturuma kaydeder; çağrı ve siparişler günlüğe yazılır. Tekrar kuralı düzeltildi: sipariş ile düz çağrı ayrı; aynı içerik başka telefondan gelirse kaydedilir; açık duran düz garson/hesap çağrısına başkaları da basarsa yeni satır açılmaz, "+N kişi" sayılır. Masa kapandıktan sonra o oturumdaki telefon çağrı yapamaz (409 `SESSION_CLOSED`, "QR'ı tekrar okutun").
  - `garson.ts`: gidiyorum/vazgeçti/hallettim/uğradım ve masayı kapatma günlüğe yazılır (kapatan garson dahil); pano çağrıda `repeats`, masada `people` verir; yeni `GET /garson/history` (son oturumlar, masa süzgeci, sayfalama) ve `GET /garson/history/:id` (özet + zaman çizelgesi).
  - Ön yüz: `GarsonHistory.tsx` (liste, ayrıntı: süre tileleri, çağrılar ve kim kaç dakikada gitti, zaman çizelgesi; kalabalıkta katılımlar tek satır), garson panelinde telefonda 4. sekme "Geçmiş", geniş ekranda sol menüde "Masa geçmişi", masa ayrıntısında "Bu masanın geçmişi" ve telefon sayısı, çağrıda "+N kişi de aynısını istedi". Müşteri tarafında kimlik artık kalıcı depoda (aynı telefondaki sekmeler tek kişi) ve QR/kapı/kod/çağrı isteklerine eklendi.
- Doğrulama: backend ve frontend tsc, vite build, `npm run test:garson` (yeni `table-people` testi: 10 kişi, sahip kuralı, tekrar basış, süre hesapları, kapalı/açık oturum özeti; `garson-code` testindeki sayaç yalnızca kod yazılarını sayacak şekilde güncellendi), Chrome fixture (geçmiş sayfası 390/320/1280: taşma ve konsol hatası yok; mevcut garson fixture'ı geçiyor).
- Doğrulanmadı: `public-menu.ts` içindeki çağrı/sipariş yolları (tekrar kuralı, `SESSION_CLOSED` koruması, kişi kaydı) gerçek veritabanı ve gerçek telefonlarla uçtan uca denenmedi; yalnızca derleme ve saf mantık testleri var. Eski (bu sürümden önceki) oturumlarda kişi/çağrı günlüğü yok: geçmişte yalnızca açılış, kapanış, ödeme ve garson siparişleri görünür. Masa sahibinin şimdilik ek bir yetkisi yok (yalnızca kayıt ve görünürlük).

## 2026-11-26 — Yorum ayarlarına "Google Place ID ile ekle"

- İstek: Patronun verdiği Google Place ID ve Places anahtarı sisteme girilsin.
- Değişiklik: `ReviewsIntegration.tsx`. İşletme seçilmemişken aramanın altında "Ya da Google Place ID" alanı ve "Kimlikle ekle" düğmesi var; kimlik Google'dan doğrulanır (ad/adres dolar), sonra "Kaydet" ile saklanır. Anahtar kod, günlük veya depoya yazılmadı; yalnızca sunucu `.env` içindeki `GOOGLE_PLACES_API_KEY` kullanılır (değişmedi).
- Doğrulama: frontend tsc temiz. Gerçek Google çağrısı yapılmadı.
- Bekleyen (kullanıcı yapar): sunucu `.env`'e anahtarı ekleyip uygulamayı yeniden başlatmak; panelde Place ID'yi ekleyip Kaydet'e basmak; Google Cloud'da anahtarı kısıtlamak.

## 2026-11-26 — Google hata mesajları
- Amaç: "anahtar reddedildi" tek mesajı yerine sebebi söyleyen mesajlar.
- Değişiklik: backend/src/lib/google-places.ts, Google hata gövdesi okunup (API kapalı, faturalama, kısıtlama, kota, geçersiz anahtar) ayrı Türkçe mesaj verir.
- Doğrulama: backend tsc temiz. Gerçek Google çağrısıyla denenmedi.

## 2026-11-27 — Müşteri girişinde Google ile devam et
- Amaç: menüdeki "Google ile Devam Et" (Yakında) düğmesini çalıştırmak.
- Değişiklik: backend/src/lib/customer-google.ts + routes/customer-auth.ts (google/status, start, callback; state çerezle tarayıcıya bağlı, kimlik belirteci aud/iss/exp/e-posta doğrulamalı). Aynı e-posta varsa o hesaba girer, yoksa açar (şifre rastgele). Frontend: CustomerSignIn düğmesi sunucu açıksa çalışır, CustomerAuthContext dönüşte belirteci alıp adresten siler.
- Env: CUSTOMER_GOOGLE_CLIENT_ID/SECRET (ya da GOOGLE_CLIENT_ID/SECRET). Google Console redirect URI: https://menu.guzelteknoloji.com/api/customer/auth/google/callback
- Doğrulama: backend tsc, customer-google testi, frontend tsc + vite build. Gerçek Google ile denenmedi; hata dönüşünde ekranda uyarı yok.

## 2026-11-27 — Vega Şefim entegrasyonu + Çırak köprü programı
- Amaç: Restoranın Şefim'deki ürün/fiyat/grup/porsiyonları QR menüye kendiliğinden gelsin. Tüm ayrıntı ve durum: `docs/sefim-entegrasyon/YOL-HARITASI.md` (yeni asistan önce onu okusun). Başlangıç noktası commit 8acbf63.
- Sahadan doğrulanan: Şefim yerel SQL Server (`C:\VEGA\Sefim\connectionstring.txt`, veritabanı `sefim`); ürünler `Product`, porsiyonlar `Choice1/Choice2`, fiyat şablonları `ProductTemplate(Price)`. `$Trendyol` vb. gruplar paket platformu kopyaları (sistem grubu).
- Backend: Prisma `SefimLink` + `SefimMap` (yeni tablolar → deploy'da `npm run setup`), `lib/sefim-sync.ts` (saf plan), `lib/sefim-link.ts`, `routes/sefim.ts` (`/api/sefim/*` köprü, `/api/admin/sefim/*` panel), `test:sefim`.
- Panel: Entegrasyonlar'da "Vega Şefim" kartı (`SefimIntegration.tsx`): kurulum adımları, eşleştirme kodu, soru kartlarıyla ayarlar (ne alınsın, hangi fiyat, hangi gruplar, otomatik/onaylı, silinen ürün, aynı adlı ürün, yeni ürün görünürlüğü, isim düzeltme), önizleme + "Menüye uygula", geçmiş.
- Çırak: qr-menu dışında `../Cirak` (kendi git deposu, README'li). .NET Framework 4.8 tek exe; `frontend/public/indir/Cirak.exe` olarak panelden indirilir.
- Doğrulama: backend tsc + test:sefim/test:garson/entegrasyon testleri; frontend tsc + vite build; panel fixture 1280/390/320 açık/koyu taşma ve hata yok; Çırak 46 birim testi + uçtan uca (gerçek /api/sefim kodu, bellek içi DB) + pencere ekran görüntüleri + exe duman testi.
- Yapılmayan: gerçek Şefim SQL Server'ında okuma, `Options` sütunları, kurulum/kısayol/başlangıç kaydının gerçek oturumda denenmesi, canlı sunucuda db push sonrası eşleşme. Exe imzasız (SmartScreen uyarısı).

## 2026-11-27 — Şefim paneli Bağlantılar'a taşındı + Çırak 1.0.1 (pencere kendini yenilemiyor)
- Kullanıcı düzeltmesi: Vega Şefim'in yeri Ayarlar → **Bağlantılar** (oradaki "Entegrasyon / Harici POS" yer tutucusu bunun içindi). Panel oraya taşındı, Entegrasyonlar kartlarından çıkarıldı. Hiçbir yerde okunmayan `integration_enabled` anahtarı kaldırıldı; OpenAI anahtarı "Yapay zekâ" kartında kaldı. Başlık afiş görünümüne geçti.
- Çırak 1.0.1: pencere her 2 sn tüm sayfayı yeniden çiziyordu (kaydırma sıfırlanıyor, tıklamalar kaçıyordu). Artık yalnızca gerçek değişiklikte çiziliyor, süre yazıları yerinde güncelleniyor. Sürüm artırıldı ki kurulu 1.0.0'ın yerine geçsin.
- Doğrulama: frontend tsc + vite build; panel fixture 1280/390/320 taşma/hata yok; Çırak birim + uçtan uca testleri; yeni kararlılık testi (6,5 sn bekleme sonrası kaydırma 400→400, öğe aynı). Ayarlar sayfasının içinde (gerçek sayfa düzeninde) tarayıcıda bakılmadı.

## 2026-11-27 — Şefim paneli tema rengi, Çırak'ı panelden indirme, Çırak 1.0.2 (kapanınca panele haber)
- Panel artık sabit turuncu değil, yönetimin tema rengini (`--admin-accent`) kullanıyor; Çırak logosu da tema renginde.
- Şefim → Çırak → Menü hattındaki ortadaki Çırak simgesine tıklayınca her zaman son sürüm (`/indir/Cirak.exe`) iner (indirme rozeti + "son sürümü indir").
- Sorun: Çırak tepsiden kapatılınca panel 3 dk boyunca "Bağlı" diyordu. Çırak 1.0.2 kapanırken/Windows oturumu kapanırken `/api/sefim/push {bye:true}` gönderiyor; sunucu `bridgeNote`'a kapanış notu yazıyor (şema değişikliği yok), panel "Çırak kapatıldı" gösteriyor; Çırak tekrar açılınca ilk gönderimde not siliniyor. İnternet yoksa en çok 3 sn bekleyip kapanıyor; o durumda panel yine 3 dk sonra çevrimdışı der.
- Doğrulama: backend tsc + test:sefim (kapanış/yeniden açılış eklendi); frontend tsc; panel fixture açık/koyu, 1280/390/320 taşma/hata yok; Çırak birim + uçtan uca (kapanış notu sunucuda doğrulandı). Gerçek exe kapanış duman testi yapılamadı: bu bilgisayarda kullanıcının kurulu Çırak 1.0.0'ı çalışıyordu (tek kopya koruması doğru davrandı, ona dokunulmadı). Bu da kendini kurma + Windows ile başlama kaydının gerçekte çalıştığını gösterdi.

## 2026-11-28 — Çırak 1.1.0: "Rota" arayüzü
- Kullanıcı 5 taslaktan (Cirak/design/konseptler: Fiş, Rota, Pas rayı, Sakin, Defter) "Rota"yı seçti. Çırak penceresi baştan yazıldı (Cirak/ui): krem şehir haritası, Şefim (tenteli dükkân) → Çırak durağı → QR menü (telefon) yolu, elle çizilmiş kurye (kask, paket kutusu, dönen tekerlek). Değişiklik taşınınca kurye paketi menüye götürür ve baloncukta ne taşındığını yazar; değişiklik yoksa yolda küçük bir "baktım" noktası koşar.
- Açılış: logo belirir, yıldızlar saçılır, kurye yoldan geçer (~2,7 sn, tıklayınca atlanır, hareket azaltma tercihine uyar).
- Yan menü 4 eşit sekme: Durum / Olaylar (güne göre) / Şefim / Ayarlar. Kurulumda yan menü adımlara dönüşür. "Menüyü aç" artık `<site>/menu` açıyor. Ekran bir kez kurulup yalnızca değişen yerler güncelleniyor (kurye animasyonu kesilmez).
- Çalışan kısma (okuma, eşleşme, gönderim, güvenlik) dokunulmadı. qr-menu'de yalnızca `frontend/public/indir/Cirak.exe` güncellendi.
- Doğrulama: Çırak birim + uçtan uca testleri; ekran görüntüleri (açılış, kurulum, gösterge, kurye yolda, Olaylar/Şefim/Ayarlar; 1060 ve 400 px); kararlılık testi (6,5 sn bekleme sonrası kaydırma ve öğeler yerinde); konsol hatası yok. Gerçek kasa bilgisayarında Edge penceresinde bakılmadı.

## 2026-11-30 — Vega Şefim paneli yenilendi: "Gelenler" karar paneli, elle eşleştirme, seçerek alma
- Patron isteği: Bağlantılar > Vega Şefim daha sade ama daha yetenekli olsun; restoran tek grup/tek ürün çekebilsin, adları tutmayan ürünleri kendisi eşleştirebilsin (menüde "Klasik Burger", Şefim'de "Klasik Mega Burger"), "Önce ben bakayım" modunda gelenleri ve mevcutları yan yana görüp karar versin.
- Backend: `SefimMap.manual` (şema değişti → deploy'da `npm run setup`), `kind='skip'` satırı = "bu ürünü alma". `planSync` artık atlananlara dokunmuyor, elle bağlananın menüdeki adını koruyor (ad güncellenmez), her Şefim ürünü için durum satırı üretiyor (new/link/update/same/skip/gone), `restrictPlan` ile yalnızca seçilenler uygulanabiliyor. Yeni uçlar: `GET /api/admin/sefim/review`, `GET /api/admin/sefim/local`, `POST /api/admin/sefim/items/:sid {action: link|new|skip|unskip|apply, localId}`, `POST /api/admin/sefim/apply {sids}`.
- Panel (SefimIntegration.tsx + css baştan): başlıkta durum + mini hat + aç/kapa (anında kaydeder); sekmeler Gelenler / Ayarlar / Geçmiş. Gelenler: durum süzgeçleri (Bekleyen, Yeni, Eşleşme önerisi, Değişen, Kalkan, Güncel, Alınmayan), arama, grup seçimi; her satırda Şefim'den gelen → menüdeki karşılığı ve Ekle/Bağla/Alma, Onayla/Değiştir, Uygula, Gizle/Dokunma, Geri al; seçip "Seçilenleri uygula" ya da "Hepsini uygula". Bağla penceresi (AdminOverlay; X/Escape ile kapanır): menüde arama, benzer adlar üstte, "Yeni ürün olarak ekle". Ayarlar kocaman kartlar yerine satır + segment düğmeleri; ince ayarlar anahtarlarla.
- Doğrulama: backend tsc, test:sefim (elle bağlama/adın korunması, atla, geri al + yalnızca o ürünü uygula, aynı adlıyı yine de yeni ekle, yetkisiz ürün/bağlama 400), test:garson; frontend tsc + vite build; panel fixture 1280/390/320 açık/koyu: kurulum, gelenler, bağla penceresi, seçim çubuğu, ayarlar, geçmiş — taşma ve konsol hatası yok. Canlı veritabanı ve gerçek Şefim verisiyle denenmedi.

## 2026-11-30 — Sipariş yönü (QR menü → Şefim) planlandı
- Amaç: QR siparişi isteğe bağlı olarak Şefim'e kendiliğinden düşsün (masaya ya da ayrı QR masasına; mutfak fişi ayarlı; açık adisyon varsa ona eklenir).
- Şefim'in sipariş tabloları (BillHeader, OrderHeader, Bill, PrintJob) incelendi, yazma tarifi çıkarıldı: `docs/sefim-entegrasyon/SIPARIS-YONU.md`.
- Doğrulanan: şirket bilgisayarında elle yazma denemesi başarılı (S-20 → 100,00 "QR MENU", Keşkül + Sütlaç). Mutfak fişi ve hesap kapatma henüz denenmedi.
- Kalan: sunucu kuyruğu, Çırak yazıcısı, panel ayarları, garson ekranı bilgisi (kod yazılmadı).

## 2026-11-30 — Sipariş yönü: sunucu kuyruğu
- Ayrıntı: `docs/sefim-entegrasyon/SIPARIS-YONU.md` → "Sunucu kısmı". Yeni tablo `SefimOrder` (deploy'da `npm run setup`), `lib/sefim-orders.ts`, Çırak uçları `/api/sefim/orders`, panel uçları `/api/admin/sefim/orders`. Ayar varsayılan kapalı; kapalıyken sipariş akışı aynen eskisi gibi.
- Doğrulama: backend tsc; test:sefim (yeni sefim-orders testi: masa adı, porsiyon eşleme, onay bekletme, tekrar koruması, eksik ürün, yönetici siparişi hariç, yeniden deneme, zaman aşımı, başka restoran); test:garson geçti. Gerçek veritabanında ve Çırak ile denenmedi (Çırak kısmı henüz yok).
- Kalan: Çırak yazıcısı, panel ayarları/listesi, garson ekranı bilgisi.

## 2026-11-30 — Sipariş yönü tamamlandı (Çırak 1.2.0) + masa grupları Şefim'den
- Çırak 1.2.0: `SefimWriter` (siparişi tarife göre tek işlemde, parametreli SQL ile yazar; ExtOrderNo ile tekrar koruması; geçici hata/kalıcı hata ayrımı), Engine'de 5 sn'de bir sipariş döngüsü (panelde ayar açıksa), Şefim `TableGroups` okunup görüntüye `tables` olarak ekleniyor. `frontend/public/indir/Cirak.exe` güncellendi.
- Sunucu: `tableGroups: 'sefim' | 'keep'` ayarı; "Şefim'den gelsin" seçiliyse barkod/masa grupları Şefim ile aynı tutuluyor (BAHÇE B- 24 → "Bahçe", kod b-1…; VIP PATRON,MÜZİSYEN → adlı masalar; masasız JOKER atlanır; masa tasarımları korunur; Şefim'de olmayan gruplar kaldırılır). Sipariş masası bu gruplardan kendiliğinden bulunuyor (b-5 → B-5, VIP 2 → MÜZİSYEN). Panel durumuna `tables`, `qrGroups`, `orders` eklendi.
- Panel: Ayarlar'da "Masa grupları" (Şefim'den gelsin / Mevcut dursun), "QR siparişleri Şefim'e düşsün" + nereye / ne zaman / mutfak fişi / masa eşleşmesi, son 5 sipariş durumu (düşmeyende Tekrar dene / Elle girdim). Barkod Yazdır: Şefim'den geliyorsa grup ekleme/silme/masa sayısı gizli, kısa not var.
- Doğrulama: backend tsc + test:sefim (masa grupları, adlı/numaralı masa eşleşmesi eklendi); frontend tsc + vite build; panel fixture açık/koyu 1280/390/320 taşma ve konsol hatası yok; Çırak birim (yazıcı SQL'inde sütun/değer sayıları, doğrulama) + uçtan uca (sahte yazıcıyla sipariş → sunucuda "sent", reddedilen → "failed"). GERÇEK Şefim'e Çırak koduyla yazma denenmedi (yalnızca elle S-20 denemesi yapıldı); barkod sayfası tarayıcıda açılıp bakılmadı; garson ekranında "Şefim'e düştü" bilgisi henüz yok.

## 2026-11-30 — Şefim: ayraç ürünler ve karışık seçenekler
- Sorun: Şefim kasa ekranındaki "<<<<<<" / ">>>>>>" sayfa düğmeleri menüye 0 ₺ ürün olarak geliyordu; kategorisi olmayan seçenekler (Çift Lavaş +15, Gobit Ekmek, Mayonezsiz, Turşusuz…) tek "Seçenekler" yığınında karışık görünüyordu.
- Çözüm (`sefim-sync.ts`): harf/rakam içermeyen ad ürün sayılmaz (`parseSnapshot`); kategorisiz seçenekler "Ekstralar" ve "Çıkarılsın" (-sız/-siz/-suz/-süz) olarak ikiye ayrılır (`splitLooseOptions`), seçenek Id'leri değişmez. Şefim'de kategorisi olan seçeneklere dokunulmaz. Daha önce gelen ayraç ürünler bir sonraki eşitlemede "Kalkan" olur ve gizlenir ("Şefim'den silinen ürünü gizle" açıksa; "Önce ben bakayım" modunda Gelenler'den uygulanır).
- Doğrulama: backend tsc + test:sefim (ayraç ve seçenek ayırma testleri eklendi). Gerçek menüde bakılmadı.
- Bekleyen: Şefim'deki "garson çağır" benzeri işlemler — kullanıcıdan `sefim-cagri.txt` sonucu bekleniyor.

## 2026-12-01 — Şefim seçim yapısı incelendi, devir notu yazıldı
- Şefim 1./2. seviye seçim (Choice1/Choice2, 2. seviye 1. seviyeye bağlı), Options (Quantitative, Category), OptionCats (min/max, 99 = sınırsız) ve Bill satır biçimi (ProductName "ÜRÜN.SEÇİM1.SEÇİM2", Price son birim fiyat, Options "A| 5xB") belgelendi.
- Kod değişmedi. Ayrıntı ve sıradaki adımlar: `docs/sefim-entegrasyon/DEVIR-NOTU.md` (kullanıcı işe başka asistanla devam edecek).

## 2026-12-01 — Şefim'e bağlı varyantlar ve miktarlı seçenekler

- Amaç: Varyant & ekstra yönetimi ile Şefim'deki iki seviyeli seçim ve ekstra akışını aynı ürün yapısında buluşturmak.
- Şefim seçenek aktarımı, Choice1 ana seçimini ve her Choice2 grubunun bağlı olduğu ana seçeneği koruyor. Çırak 1.3.0, Quantitative alanını ve kategori adı/kimliği eşleşmesini okuyor. Kategori alt/üst sınırları aktarılıyor ve 99 sınırsız kabul ediliyor. Ürün fiyatına imzalı fiyat farkları ve varsa Şefim fiyat şablonu uygulanıyor.
- Panelde ikinci seviye, seçilen ana seçeneğe göre düzenleniyor. Ekstra sekmesi birden fazla kategori arasında geçiş yapıyor. Temalar ve masa siparişi akışı yalnızca açık dalı gösteriyor. Sepet seçim kimliklerini saklıyor, sunucu seçimi ve fiyatı yeniden hesaplıyor. Şefim kuyruğunda birleşik ürün adı, seçim kimlikleri ve miktarlı seçenek yazımı kullanılıyor. Prisma şeması değişmedi.
- Doğrulama: ön yüz derlemesi, sunucu tip kontrolü, test:sefim, test:garson, Çırak birim ve yerel uçtan uca testleri. Yerel Chrome'da 360/768/1280 px örnek akışta panelde dal seçimi, müşteride dal değişimi, fiyat ve yatay taşma kontrol edildi.
- Kalan: gerçek Şefim bilgisayarında kategorisi dolu ürünün aktarımı, fiyat şablonu ve kasa/adisyon yazımı ile fiziksel cihaz kontrolü. Menü bekleyen onayla çalışıyorsa Bağlantılar > Vega Şefim > Gelenler'den değişiklikler uygulanmalı.

## 2026-12-01 — Şefim onay döngüsü, yeniden eşleştirme ve Çırak 1.3.1

- Gelenler: gelen ve kayıtlı seçenekler aynı normalizasyonla karşılaştırılıyor. Yapısı aynı olan seçenekler onay sonrası tekrar değişiklik sayılmıyor.
- Çırak 1.3.1: indirilen yeni sürüm çalıştırılınca açık önceki sürümün kapanmasını bekliyor ve yalnızca kurulu exe'yi değiştiriyor. Eşleşme ve Şefim ayar dosyası korunuyor. Eski indirme daha yeni kurulumun üzerine yazmıyor. Panel Geçmiş'te yeni eşleştirme kodu alınabiliyor ve kod gerçekten kullanıldığında kapanıyor. Yeni cihazın sürümü ilk bağlantıda gösteriliyor.
- Ercan: kategori metni, kategori kimliği veya kategori adı olarak ürün bazında eşleştiriliyor. Testte Aroma düz seçim, Kuruyemiş altındaki Fıstık miktarlı ve birim farkı 10 ₺. Çırak seçeneklerde eksi fiyat farkını da koruyor.
- Doğrulama: Şefim sunucu testleri ve tip kontrolü, Çırak Release, birim ve yerel uçtan uca testleri, ön yüz tip kontrolü ve derlemesi. Yerel Chrome 360/768/1280 px: eşleşme kodu beklerken ekranda kaldı, eşleşince kapandı ve yeni sürüm göründü. Gerçek kasa bilgisayarında eski sürümden yükseltme ve Ercan fiyatı henüz denenmedi.

## 2026-12-01 — Runner 1.3.2 ve Windows üzerinden Şefim keşfi

- Çırak görünen adı Runner oldu. Panel Runner.exe adıyla indiriyor, pencere ve kısayollar Runner adını gösteriyor. Kurulu dosya yolu ve ayar dizini eski sürümle uyumlu kaldı. Yeni kısayol oluşturulunca eski kısayol kaldırılıyor.
- Runner önce çalışan Şefim'in klasörüne, sonra Windows App Paths ve kurulum kayıtlarına ve Başlat menüsü kısayollarına bakıyor. Ardından sabit sürücülerde bilinen VEGA/Sefim yollarını deniyor. Geçersiz veya tekrar eden kaynakları atlıyor. SQL bağlantısı başarısızsa sonraki adayı deniyor ve bağlantıyı sınamadan ayarı kaydetmiyor.
- Doğrulama: özel kurulum dizini ve bozuk/tekrar eden dosya birim testi, Runner pencere başlığı, yerel uçtan uca entegrasyon, Release paket derlemesi, ön yüz tip kontrolü ve JavaScript sözdizimi. Gerçek Vega kasasında Windows kayıtlarıyla algılama, sürüm yükseltme ve Ercan siparişi henüz doğrulanmadı.

## 2026-12-01 — Varyant yönetiminde tek görünüm

- Varyant & ekstra yönetimi doğrudan ikinci tasarım olan seviyeli görünümle açılıyor. Galeri ve Kanban görünümleri, görünüm seçici, eski tercih kodu ve ilgili stiller/animasyonlar kaldırıldı.
- Seviyeli görünümün ürün seçimi, bağlı ikinci seviye ve ekstra yönetimi korunuyor. Sayfa başlığı ortak PageHeading, kayıt bildirimi ortak AdminToast kullanıyor.
- Doğrulama: ön yüz tip kontrolü ve Vite üretim derlemesi, Chrome 360/768/1280 px yerel örnek akışında eski Kanban tercihiyle açılış, ürün seçimi, bağlı alt seçenek düzenleme, kaydetme, toast ve yatay taşma kontrolü. Gerçek cihaz ve canlı kayıt yapılmadı.

## 2026-12-02 — Ürün satırından varyant düzenleme

- Ürünler sayfasında görünürlük anahtarının yanına Varyant düğmesi eklendi. Mevcut seviyeli düzenleyici seçilen ürün için aynı sayfada modal olarak açılıyor. Araçlar girişi ve eski bağımsız sayfa kaldırıldı, eski adres Ürünler'e yönlendiriliyor.
- Pencere ortak AdminOverlay'i kullanıyor. Dar ekranda alttan açılıyor, içerik kendi içinde kayıyor ve Kaydet altta görünür kalıyor. X/Escape ile kapanıyor, taslak varsa onay soruyor ve kayıt sürerken kapanmıyor. Başarılı kayıt ürün satırına yansıyor ve toast gösteriliyor.
- Doğrulama: ön yüz tip kontrolü ve üretim derlemesi, yerel Chrome 320/768/1280 px örnek akışı. Ürün satırından açılış, bağlı seviye düzenleme, arka plan tıklaması, Escape ve odak dönüşü, kayıt sırasında kapanmama, kayıt sonrası tekrar açma ve yatay taşma kontrol edildi. Canlı API ve fiziksel telefon denenmedi.

## 2026-12-02 — Menü alt grupları kaldırıldı

- Grup yönetimi ve ürün seçicileri düz liste kullanıyor. Alt grup oluşturma, filtreleme ve sıralama dalları ile müşteri temalarındaki alt kategori ekranları kaldırıldı. Prisma Group hiyerarşisi ve sunucu sorguları sadeleştirildi.
- Veri geçişi: prisma/remove-subgroups.mjs varsayılan çalıştırmada sayım yapar. --apply ile alt grupları ve içlerindeki ürünleri siler, Şefim'e eşlenmiş ürünlerin geri gelmesini önlemek için atlama kayıtları oluşturur ve üst grup sütununu kaldırır. Sunucuda yedekten sonra, uygulama durdurulmuşken ve npm run setup öncesi çalıştırılacak.
- Doğrulama: Prisma istemci üretimi, sunucu ve ön yüz tip kontrolü, Şefim/sofra/garson testleri, Chrome 320/768/1280 px yerel Gruplar akışı ve yatay taşma. Geçiş betiğinin sözdizimi kontrol edildi. Gerçek MySQL ve canlı veri geçişi bu oturumda çalıştırılmadı.

## 2026-12-02 — Runner yan menüye taşındı

- Runner, Ayarlar > Bağlantılar'dan alınarak yan menüde Toplu Çeviri'nin hemen altına taşındı. Çeviri paketi olmayan işletmelerde de Runner girişi görünür. Mobilde aynı giriş Menü bölümünde yer alıyor.
- Runner sayfası mevcut Vega Şefim kurulumunu, Gelenler, Ayarlar ve Geçmiş sekmelerini kullanıyor. Sayfa yalnızca açıldığında entegrasyon durumunu yüklemeye başlıyor.
- Doğrulama: ön yüz tip kontrolü ve Vite üretim derlemesi. Yerel Chrome 320/768/1280 px ile menü sırası, açılış, Geçmiş sekmesi ve yatay taşma kontrol edildi. Çeviri paketi olmayan örnek hesapta erişim doğrulandı. Canlı bağlantı ve fiziksel cihaz denenmedi.

## 2026-12-02 — Şefim ürünleri eşitleme sırasında salt okunur

- Eşleştirilmiş Runner bağlantısında eşitleme açıksa, Şefim ürün eşlemesi olan kayıtlar kilitlenir. Ürünler satırında Şefim kilidi gösterilir ve çift tıklama, ad/fiyat, varyant, stok, görünürlük, görsel ve işlem kontrolleri düzenleme açmaz. Yerel ürünler ve eşitlemesi kapalı işletmeler düzenlenebilir.
- Sunucu tekli ürün değişikliklerini (dosya yükleme dahil) 409 ile reddeder. Grup taşıma, toplu sıralama, toplu fiyat, fiyat geri alma ve toplu çeviri akışları da kilitli ürünleri korur. Runner eşitlemesi ve siparişin stok tüketimi mevcut akışını kullanır. Şema değişmedi.
- Doğrulama: sunucu ve ön yüz tip kontrolü, Vite üretim derlemesi, ürün HTTP, Şefim ve çeviri testleri. Chrome 320/768/1280 px örnek akışında kilit etiketi, çift tıklamanın engellenmesi, yerel ürünün varyant penceresi ve yatay taşma kontrol edildi. Canlı hesap ve fiziksel cihaz denenmedi.

## 2026-12-02 — QR masa çağrılarının Şefim'e aktarımı

- Runner 1.3.3, yetkili çağrı uç noktasından açık QR çağrılarını alıp QR_SYSCALL.dbo.TBLSYSCALONLINE tablosuna yazar. Garson/nargile 1, hesap 2, son çağrı kapanınca 0. Aynı masada hesap açıkken öncelik 2, hesap kapanınca diğer çağrı görünür. Sepet siparişi, vale ve eşleşmeyen masa kodları aktarılmaz.
- Runner Ayarlar'a varsayılan kapalı çağrı anahtarı eklendi. SQL hedefi ayrı QR veritabanıyla sınırlandı. Şefim yapılandırması, Runner bağlantı dosyası ve masa testi docs/sefim-entegrasyon/MASA-CAGRILARI.md içinde. QR menü Prisma şeması değişmedi.
- Doğrulama: Şefim ve garson sunucu testleri, Runner birim/yerel uçtan uca testleri, ön yüz ve sunucu tip kontrolü, üretim derlemesi. Chrome 320/768/1280 px çağrı anahtarı, kaydetme ve yatay taşma kontrolü. Gerçek SQL Server, Şefim masa renklendirmesi ve fiziksel çağrı sistemiyle birlikte kullanım denenmedi.

## 2026-12-02 — Runner 1.3.4 Windows adı ve kurulum yolu

- Panel indirmesi, Windows dosya bilgisi, kurulum yolu, kısayol ve başlangıç kaydı Runner adını kullanıyor. Kurulum yolu %LOCALAPPDATA%\Runner\Runner.exe. Günlük ve masa çağrısı bağlantı dosyasının belgeleri güncellendi.
- Güncelleme eski sürümü kapatır, şifreli eşleşme ve bağlantı ayarlarını, günlüğü ve masa çağrısı SQL dosyasını kopyalar. Yeni sürüm açılınca eski exe ve ilgili Windows başlangıç kaydı temizlenir. Eski veri dosyaları geri dönüş için saklanır.
- Doğrulama: Runner derlemesi, geçiş ve yerel uçtan uca testleri, exe sürüm/ad bilgileri ve sunucu Şefim testleri başarılı. Panel tip kontrolü, Vite derlemesi ve derleme çıktısındaki Runner.exe yolu doğrulandı. Fiziksel kasa bilgisayarında gerçek kurulum ve Görev Yöneticisi kontrolü yapılmadı.

## 2026-12-02 — Şefim varyant görünümü ve masa çağrısı kontrolü

- Ürünler ekranında Şefim kilitli ürünlerin adından veya Varyant düğmesinden salt okunur pencere açılır. Fiyat ve stok görünür; seçeneklerde miktar durumu, bağlı seviye ve fiyat gösterilir.
- Runner 1.3.5 mevcut SQL masa kodunun yazımını korur, boş STATUS ile kayıtlı masaları işler ve eksik bağlantı dosyasıyla SQL hata numarasını günlüğe yazar. Salon 2 saha kontrolü masa çağrısı belgesine eklendi.
- Doğrulama: Runner derleme ve birim testleri, backend Şefim testleri, panel tip kontrolü ve Vite derlemesi başarılı. Yerel Chrome denemesinde salt okunur pencere, Fıstık satırı ve kaydetme kontrolünün bulunmaması doğrulandı. Canlı SQL Server ve Salon 2 renklendirmesi doğrulanmadı.

## 2026-12-02 — Runner masa çağrılarında mevcut Şefim bağlantısı

- Runner 1.3.6 ek bağlantı dosyası yerine mevcut Şefim oturumuyla SYSCALL.dbo.TBLSYSCALONLINE tablosuna yazar. Yalnızca Runner’ın yazdığı ve SQL’de değişmemiş durumları kapatır. Panel ve kurulum belgesi güncellendi.
- Runner derlemesi ve birim testleri başarılı. Gerçek SQL hesabı izinleri ve Salon 2 renklendirmesi sahada doğrulanacak.

## 2026-12-02 — Runner Şefim’in gerçek masa çağrı ayarlarını okuyor

- Runner 1.3.7 kayıt defterindeki Vega masa çağrı tablosu ve bağlantı değerlerini kullanır. Bilinen kurulum klasöründeki Sef.exe.config varsa oradaki ayar önceliklidir. Kasa çıktısında (local) / sefim bağlantısının açıldığı ve tablonun sefim.dbo.TBLSYSCALONLINE olarak tanımlı olduğu görüldü.
- Runner derlemesi ve birim testleri geçti. Canlı SQL yazma ve Salon 2 renklendirmesi sahada doğrulanacak.

## 2026-12-02 — QR çağrılarında Şefim masa kodu

- Runner 1.3.8 çağrılar için siparişin kullandığı masa eşlemesini kullanır. Eski Runner yanıtı ve sipariş yazımı aynı kaldı. Runner’a ait eski küçük harfli SQL satırı doğru kodla güncellenebilir.
- Runner ve sunucu Şefim testleri geçti. Gerçek kasa masa rengi doğrulanacak.

## 2026-12-03 — Panel iyileştirmeleri

1. Uygulandı — Ürün görünürlüğü kutusunun boyutu sabit. Solda Gizle, ortada anahtar, sağda Göster.
2. Uygulandı — Sınırsız etiketi dahil stok yönetimini kaldır.
3. Uygulandı — Şefim ürünlerini standart tasarımla aç. Grup, ad, varyant ve fiyat salt okunur. Görsel ve hazırlanma gibi yerel alanlar düzenlenebilir.
4. Uygulandı — İçindekiler alanı yazarken içerik havuzundan önerir. Tab öneriyi ekler.
5. Uygulandı — Ürün penceresinde öne çıkarma, kapatma düğmesinin yanında açıklamalı yıldız.
6. Uygulandı — Admin varyantlarında varsayılan seçim. Şefim varsayılanlarını aktar ve müşteri tarafında başlangıçta seç.
7. Uygulandı — Başlangıç Ayarları sırası Tema, İletişim, Oyun.
8. Uygulandı — Fiyat Geçmişi Raporlar altında sayfa. Toplu fiyat, İçerik Havuzu ve Saatlik Menü filtre yanında. Araçlar kaldırılırken Ürün Fiyat Grafikleri erişimi de ele alınacak.
9. Uygulandı — İlk kurulum rehberinde isteğe bağlı menü fotoğrafından grup ve ürünler okunur, kullanıcı düzenleyip onaylayınca kaydedilir. Ayarlar’da geçici test düğmesi var.
10. Uygulandı — Entegrasyon kartlarında ve detaylarında taşma ve hizalamayı düzelt.
11. Bekliyor — Eşleştirilmiş Runner çevrimdışıysa restoran panelinde uyarı penceresi ve küçük durum göstergesi.
12. Uygulandı — Barkod Yazdır’da çerçeveler yatay satırı kullansın. Sağ üstte siyah ve özel renk seçici. Ortada Logo, Bağlantıyı Göster’in altında.

Doğrulama: Ön yüz tip kontrolü ve Vite derlemesi geçti. Yıldız 320, 768 ve 1280 px yerel Chrome örneğinde açma, açıklama ve yerleşim açısından doğrulandı. Başlangıç menüsü sırası ortak gezinme kaynağından kontrol edildi.

1. madde kontrolü: Tip kontrolü geçti. Yerel Chrome bileşen örneğinde 320, 768 ve 1280 px genişliklerde iki etiket, ortalanmış anahtar ve sabit kutu boyutu doğrulandı.

## 2026-12-03 — Stok takibinin kaldırılması

- Ürün listesindeki stok düğmesi, Sınırsız etiketi, stok penceresi ve stok API ucu kaldırıldı. QR ve garson siparişlerinde stok kontrolü, stok düşme, iade ve günlük sıfırlama kaldırıldı. Eski stok değerleri menü görünürlüğünü ve varyant seçimini etkilemez. Eski veritabanı sütunları veri kaybı oluşturmamak için korundu.
- Doğrulama: Ön yüz ve sunucu tip kontrolü, Şefim, garson, ürün ve menü testleri geçti. Chrome ürün satırı 320, 768 ve 1280 px kontrol edildi. Eski sıfır stoklu ürün ve varyant için regresyon kontrolleri geçti.

- 2026-12-03: Ürün görünürlük düğmesinde iki etiket için alan açıldı. Chrome örneğinde her iki durumda etiketlerin sığdığı ve anahtarın ortada kaldığı ölçüldü.

## 2026-12-03 — Entegrasyon panellerinin hizalanması

- Ayarlar > Entegrasyonlar detaylarında iç kart çerçevesi ve gölgesi kaldırıldı. E-posta ve SMS alanları panel genişliğine göre bir veya iki sütun olur. Google ve müşteri yorumlarında dar alan yerleşimi düzeltildi.
- Tip kontrolü geçti. Chrome’da örnek verilerle dört panelin 320, 768 ve 1280 px genişliklerde açıldığı ve alanların kutuya sığdığı doğrulandı.

## 2026-12-04 — Barkod Yazdır tasarım kontrolleri

- Siyah ve özel renk seçici sağ üste taşındı. Eski renkler açılışta korunur. Çerçeveler tam genişliği kullanır. Ortada Logo, Bağlantıyı Göster altına hem masaüstünde hem mobil Yazı tepsisinde taşındı.
- Tip kontrolü ve yerel Chrome tasarım kontrolü geçti. 320, 768 ve 1280 px genişliklerde renk, çerçeve ve logo kontrolleri denendi. Fiziksel baskı denenmedi.

## 2026-12-04 — İçindekiler havuz önerileri

- Ürün penceresindeki İçindekiler alanı yazarken havuzdan en fazla beş eşleşme gösterir. Tab veya tıklama yazılan parçayı tamamlar ve diğer malzemeleri korur. Ok tuşları öneri seçer, Escape listeyi kapatır.
- Tip kontrolü ve Chrome örneğinde 320, 768, 1280 px genişliklerde Tab, tıklama ve yatay taşma kontrolleri geçti.

- 2026-12-04: İçindekiler önerileri en az iki karakterle açılır. Liste ilk üç sonuçla sınırlandı ve daha kompakt hale getirildi. Tip kontrolü ve Chrome’da 320, 768, 1280 px genişliklerde eşik, sonuç sayısı ve Tab kontrolleri geçti.

## 2026-12-04 — Şefim ürünlerinde yerel düzenleme

- Şefim ürünleri standart pencerede açılır. Ad, grup, fiyat, para birimi ve varyantlar korunur. Görsel, hazırlanma, açıklama ve görünürlük düzenlenebilir. Sunucu korumalı alan değişikliğini reddeder ve yerel kayıt sonrası Şefim kilit durumunu döner.
- Kontroller: ürün API ve Şefim testleri, sunucu ve ön yüz tip kontrolü geçti. Chrome örneğinde 320, 768 ve 1280 px genişliklerde korunan alanlar, hazırlanma ve görsel erişimi doğrulandı. Canlı hesapta denenmedi.

- 2026-12-04: Şefim varyantları standart seviyeli varyant penceresinde salt okunur gösterildi. Sekmeler, alt seviye ve ekstra grubu seçicileri ile önizleme kullanılabilir. Chrome’da 320, 768 ve 1280 px genişliklerde gezinme ve düzenleme kilidi doğrulandı.

- 2026-12-04: Şefim varyantlarında fiyat değiştir simgesi yerine işaretli fiyat farkı gösterildi. Eski mutlak fiyatlar yalnızca görünümde taban fiyata göre fark olarak yazılır. Tip kontrolü ve Chrome’da 320, 768, 1280 px artı/eksi/sıfır kontrolleri geçti.

## 2026-12-04 — Ürün araçları ve fiyat geçmişi

- Toplu fiyat, İçerik Havuzu ve Saatlik Menü Ürünler filtrelerinin yanına taşındı. Araçlar penceresi kaldırıldı. Fiyat Geçmişi Raporlar altında, değişiklikler ve ürün fiyat grafikleriyle birlikte açılır. Kayıt silme ve geri alma aynı API uçlarını kullanır.
- Tip kontrolü, fiyat geçmişi testleri ve Chrome’da 320, 768, 1280 px kısayol, toplu fiyat penceresi, fiyat geri alma ve grafik görünümü kontrolleri geçti. Tarayıcı testinde örnek veriler kullanıldı.

- 2026-12-04: Yerel varyantlar da imzalı fiyat farkı ile düzenlenir. Eski mutlak fiyatlar tabana göre farka döner ve varyant yeniden kaydedilince toplama modunda saklanır. Birden fazla eski mutlak seviye varsa kayıttan sonra farklar birlikte uygulanır. Tip kontrolü ve Chrome’da 320, 768, 1280 px negatif giriş ve kayıt doğrulaması geçti.

- 2026-12-04: Ürünler araç çubuğunda Toplu Fiyat, İçerik Havuzu ve Saatlik Menü simgeye dönüştü. Filtre en sağa taşındı; grup seçici yazılı. Chrome’da 320, 768 ve 1280 px sıra, boyut, etiket ve filtre açılışı doğrulandı. Tip kontrolü geçti.

## 2026-12-04 — Varyantlarda varsayılan seçim

- Seçenek satırında tikle varsayılan seçilir. Tek seçimde bir, çoklu grupta birden fazla seçim kaydedilir. Müşteri ve garson ekranları ortak başlangıç seçimiyle fiyatı hesaplar. Mevcut seçim sınırları uygulanır.
- Runner 1.3.9 tanıdığı Choice1, Choice2 ve Options varsayılan sütunlarını aktarır. Canlı Vega kurulumundaki gerçek sütun adları ve aktarım sahada doğrulanacak.
- Tip kontrolleri, Vite ve Runner derlemeleri, Şefim testleri ve 320/768/1280 px Chrome tik kontrolleri geçti. Örnek varsayılanların müşteri ve sunucu fiyatları aynı hesaplandı.

- 2026-12-04: Varyant önizlemesi etkin sekmenin ilk seçeneği yerine müşteri tarafının başlangıç seçimlerini tikle vurgular. Tip kontrolü ve Chrome’da 320, 768, 1280 px tekli ve çoklu önizleme kontrolleri geçti.

## 2026-12-04 — Runner çevrimdışı uyarısı

- Eşleşmiş Runner kapandığında veya son sinyalin üzerinden üç dakika geçtiğinde restoran paneli uyarı açar. Kapatınca sol menüde ve mobil başlıkta bağlantı göstergesi kalır. Yeniden bağlanınca gösterge kalkar.
- Durum, menü ve sipariş önizlemesini hesaplamayan ayrı bir API üzerinden 20 saniyede bir kontrol edilir. Şefim testleri, tip kontrolleri, Vite derlemesi ve örnek verilerle Chrome’da 320, 768 ve 1280 px bağlantı ve kapatma senaryoları geçti. Canlı Runner kontrolü deploy sonrasında yapılabilir.

## 2026-12-04 — İlk kurulum rehberi

- Yönetici panelde ilk kez rehberi açtığında fotoğraf yükleyebilir veya kurulumu geçebilir. Tamamlanma durumu restoran bazında Ayarlar tablosunda tutulur. Ayarlar başlığından rehber tekrar açılabilir.
- En fazla dört fotoğraf mevcut restoran OpenAI anahtarıyla okunur. Düzenlenebilir önizlemede eksik fiyatlar boş kalır. Açık onaydan sonra TL fiyatlı ürün ve gruplar tek işlemde eklenir. Aynı grupta mevcut ürün korunur ve mükerrer kayıt atlanır.
- Ön yüz ve sunucu tip kontrolleri ile Vite derlemesi geçti. Örnek verilerle HTTP ve 320, 768, 1280 px Chrome kontrolleri onay, tekrar açma ve düzenleme akışını doğruladı. Gerçek OpenAI isteği ve canlı veritabanı denenmedi.

## 2026-12-04 — İlk kurulum rehberi yenilendi + ChatGPT işlerinin kontrolü
- Sorun: fotoğraf seçilince ekranda bir şey değişmiyordu; sunucu OpenAI'nin gerçek hatasını (geçersiz anahtar, kredi bitti, yoğunluk) genel bir mesajla gizliyordu; tek bozuk satır bütün okumayı düşürüyordu.
- Rehber baştan: Fotoğraf → Kontrol → Hazır adımları; sürükle-bırak; okunurken fotoğraf önizlemesi üstünde tarama ışığı ve ilerleyen aşama yazısı; gruplu, yerinde düzenlenen ad/fiyat listesi (grup adı da düzenlenir); eksik fiyatlı satır kırmızı ve buton "N satırı tamamla" der; "Emin misin?" onayı; bitti ekranı. Hareket azaltma tercihine uyar. Yeni stil: `components/admin/menu-setup.css`.
- Sunucu (`routes/menu-setup.ts`): OpenAI hata kodlarına göre Türkçe sebep; zaman aşımı ayrı mesaj; bozuk satırlar atlanır; başlıksız menülerde ürünler türüne göre gruplanır (Pizzalar, Tostlar…); görüntü yüksek ayrıntıyla okunur.
- Doğrulama: ön yüz ve sunucu tip kontrolü, Vite derlemesi; sahte sunucuyla Chrome 1280 ve 360 px akış (seç, okunuyor, kontrol, emin misin, bitti, hata) — taşma ve konsol hatası yok. Gerçek OpenAI isteği denenmedi.
- ChatGPT'nin 2026-12-01…04 arası 25 commit'i incelendi: tüm backend testleri, tip kontrolleri ve Vite derlemesi geçiyor. Dikkat: alt grup kaldırma betiği alt gruplardaki ürünleri siler; QR çağrıları Şefim veritabanına (TBLSYSCALONLINE) yazıyor.

## 2026-12-04 — İlk kurulum rehberi takılma düzeltmesi
- Sorun: Canlıda fotoğraf yüklenince pencere değişmiyor, X ile de kapanmıyordu (kapatma sunucu cevabını bekliyordu; okuma isteğinin istemci tarafında süre sınırı yoktu).
- Değişiklik: Fotoğraf göndermeden önce tarayıcıda küçültülüyor (en uzun kenar 2000 px, JPEG). Okumaya 75 sn süre sınırı; okuma sırasında X/Vazgeç isteği iptal ediyor. Kapatma artık ağı beklemiyor. Sunucuda fiyat ayıklama regex'i düzeltildi (`\d`), OpenAI süresi 50 sn.
- Doğrulama: frontend/backend tsc temiz, sahte sunucuyla 1280/360 px akış denendi. Canlı sunucuda denenmedi; nginx `client_max_body_size` ve `proxy_read_timeout` değerleri bilinmiyor.
- Ek: Rehber açıkken "Runner çevrimdışı" penceresi artık açılmıyor (iki pencere üst üste biniyordu); rehber penceresi en üst katmanda (z-index 120). tsc temiz; canlıda denenmedi.

## 2026-12-04 — Menü kurulumu pencereden ayrı sayfaya taşındı
- Amaç: Açılır pencere (modal) halindeki rehber canlıda takılıyor, başka pencerelerle üst üste biniyordu. Kullanıcı isteğiyle tamamen kaldırılıp baştan yazıldı.
- Değişiklik: `components/admin/MenuSetupGuide.tsx` ve `menu-setup.css` silindi. Yeni sayfa `pages/admin/MenuSetupPage.tsx` + `menu-setup-page.css`, adres `/admin/menu-setup`. Kurulumu bitmemiş işletmede panel, oturum başına bir kez bu sayfaya yönlendiriyor (sessionStorage `menu_setup_seen`). Ayarlar'daki düğme "Menü kurulumu" adıyla bu sayfayı açıyor. Akış aynı: fotoğraf → okuma (iptal + 75 sn sınır, foto küçültme) → kontrol/düzenleme → emin misin → hazır. Sunucu tarafı değişmedi.
- Doğrulama: tsc ve vite build temiz; sahte sunucuyla 1280/360 px başarı ve hata akışları denendi, taşma yok. Canlıda denenmedi.

## 2026-12-04 — Menü kurulumu: OpenAI anahtarı yoksa tarayıcıda okuma
- Amaç: Anahtarı olmayan işletme de fotoğraftan menü kurabilsin.
- Değişiklik: `tesseract.js@5` eklendi (frontend). `src/lib/menuOcr.ts`: fotoğrafı tarayıcıda Türkçe yazı tanımayla okuyor, "Ad .... 123 TL" satırlarını ürüne, fiyatsız kısa satırları grup başlığına çeviriyor. Anahtar varsa OpenAI (sunucu) kullanılır, yoksa bu yol. Ayrıca "Fotoğrafsız, elle gir" seçeneği eklendi. Tesseract dil dosyasını ilk kullanımda CDN'den (jsdelivr) indiriyor; fotoğraf hiçbir yere gönderilmiyor.
- Doğrulama: tsc/vite build temiz; test menü görselinde 8 ürün okundu, bazı fiyatlarda ₺ işareti "8" okunup "1238" çıktı (kontrol adımında düzeltilebiliyor). Gerçek menü fotoğrafıyla ve telefonda denenmedi.

## 2026-12-04 — Göster/Gizle anahtarı her yerde aynı
- Ürünlerdeki "Gizle [anahtar] Göster" görünümü `VisibilityToggle` için varsayılan yapıldı; Gruplar, Vitrin, İletişim Kartı ve Tema (Sofra) ayarları da aynı görünür. Yükseklik 44 px ortak CSS'e alındı, ürünlerdeki ayrı kural kaldırıldı.
- Doğrulama: tsc temiz. Sayfalar ekranda tek tek açılıp bakılmadı.

## 2026-12-04 — Varyant penceresi: önizleme ve birden çok seçenek grubu
- Önizleme: 2. seviyede bir 1. seviye seçeneği (ör. 1.5 Tabak) düzenlenirken önizlemede o seçenek seçili sayılıyor, böylece onun varsayılanı görünüyor (önceden hep 1. seviyenin varsayılanına göre gösteriyordu).
- Seçenekler sekmesi: Şefim'deki gibi birden çok grup (Aroma, Kuruyemiş…) eklenip silinebiliyor; her grupta başlık, "En fazla" (boş = sınırsız) ve seçenek başına "adetli" (#) düğmesi var. Önizleme tüm grupları gösteriyor. Veri modeli ve sunucu zaten `maxTotalQty`/`quantitative` destekliyordu; müşteri menüsü değişmedi.
- Doğrulama: tsc temiz. Pencere ekranda açılıp denenmedi.
- Ek (Şefim uyumu kontrolü): Şefim `OptionCats` → grup eşlemesi doğru (min→`minTotalQty`+zorunlu, max 99→sınırsız, adetli madde varsa `multi` yoksa `choice`); sunucu siparişte en az/en fazla kontrol ediyor. Panele grup başına "En az" alanı eklendi; adetli (#) düğmesi grup türünü Şefim kuralıyla `multi`/`choice` yapıyor; yeni grup `choice` açılıyor.
- (Tamamlandı, aşağıdaki "en az" kaydına bakın) Kalan iş: Müşteri menüsü temaları "en az" sınırını sepete eklemeden önce kontrol etmiyor; eksik seçimde hata ancak sipariş gönderilince sunucudan geliyor. Tüm temalara ortak kontrol eklenmeli.

## 2026-12-04 — Müşteri menüsünde "en az" kontrolü
- Ürün sayfasında (Sofra ve tabak görünümü) zorunlu/en az sınırı karşılanmamışsa sepete eklenmiyor: düğme "Aroma seç" / "X: en az N seç" yazıyor, eksik gruba kaydırıp kırmızı vurguluyor. Grup altında "En az · En fazla · seçilen" ipucu var. Ortak kod: `lib/productOptions.ts` (`selectionShortfall`), `components/public/siparis/optionGuard.ts`.
- Doğrulama: tsc/build temiz; sahte API ile 390/1280 px ekran görüntüsünde düğme ve vurgu görüldü. Telefonda denenmedi.

## 2026-12-04 — Eski temalar tamamen kaldırıldı (yalnızca Sofra)
- Amaç: Müşteri menüsü zaten hep Sofra; kullanılmayan karşılama/menü temaları (Standart, Sade, Sipariş, Canlı, Animasyon, Lüks, Linear, Basketbol, Bardaklar, Board…) kod kalabalığı yapıyordu.
- Frontend: tema bileşenleri, ayar pencereleri, tema seçici/karşılama/menü tema sayfaları, ilgili hook/lib ve CSS dosyaları silindi; `index.css` ~12.800 → ~4.800 satır. Eklentiler sayfasında yalnızca QR, Dil ve Menü Asistanı kaldı. Eski `startup/welcome` ve `startup/menu` adresleri `startup/theme`e yönleniyor.
- Backend: `menu-*-config` ve `welcome-{basketball,cups}-config` kütüphaneleri, `addons/themes.ts`, eklenti kataloğundaki tema kayıtları, `/addons/menu-*/config` ve `/addons/welcome-*/config` uçları, `PUT /settings/themes` ve public-menu yanıtlarındaki eski tema alanları kaldırıldı. `theme-settings`/`sofra-config` duruyor.
- Doğrulama: frontend/backend tsc temiz, vite build geçti, backend testleri (sofra, sofra-config, sefim, reviews, contact-card, image-fit) geçti. Eski/yeni derleme sahte API ile karşılaştırıldı: karşılama, ana sayfa, grup sayfası piksel piksel aynı; ürün sayfası yalnızca yeni "en az" ipucu kadar farklı.
- Sınırlama: CSS temizliği sonrası admin sayfaları tek tek ekranda gezilmedi. Veritabanındaki eski tema ayar satırları (`theme_menu`, `menu_*_config` vb.) silinmedi; artık okunmuyor, zararsız.

## 2026-12-04 — Müşteri menüsü: adetli olmayan seçenek sayaçsız
- Sorun: Grupta tek bir adetli (#) seçenek varsa grup `multi` oluyor ve tüm seçenekler +/− sayaçla görünüyordu (ör. Mantı'da Kıyma).
- Değişiklik: `SiparisProductOptions.tsx` — grupta adetli işaretli seçenek varsa yalnızca onlar sayaçlı; diğerleri tek dokunuşla seçilen yuvarlak tik düğmesi. Hiç işaretli yoksa (eski veri) davranış aynı. Sunucu adetli olmayanı zaten 1 adet sayıyordu.
- Doğrulama: tsc/build temiz. Ekranda denenmedi.

## 2026-12-05 — Menü fotoğrafında yanlış fiyat okuması

- Tarayıcı OCR’si fotoğrafı iki yerleşimle okur. Ayrı ürün ve fiyat sütunları tekrarlanan hizalarla eşleştirilir. Fiyattan ayrık ve rakamlara göre geniş bir karakter yanlışlıkla rakam olarak okunduğunda karakter konumları kontrol edilir.
- Moda Kafe WebP örneğinde yerel Tesseract testi 12 ürünün tamamını 123 TL olarak çıkardı ve kenar çizimlerinden üretilen satırları ayıkladı. 1236 TL ve 1.250,50 TL metin örnekleri gerçek fiyat olarak ayrıştırıldı.
- Aynı WebP, Chrome’da tarayıcı OCR akışından da 12 ürün ve doğru fiyatlarla geçti. Ön yüz tip kontrolü ve Vite derlemesi başarılı. Canlı panel ve OpenAI yolu denenmedi.

## 2026-12-07 — Runner sayfası tasarım önizlemeleri

- Runner sayfası için site renklerinde beş ayrı yerleşim HTML önizlemesinde hazırlandı. Örnek bağlantı durumları ve telefon görünümü seçilebilir. Uygulama koduna uygulanacak yerleşim seçimi bekliyor.
- Chrome’da beş tasarım, üç bağlantı durumu ve iki ekran modunda panel taşması ve örnek düğme etkileşimleri kontrol edildi.

## 2026-12-07 — Runner bağlantı haritası

- Seçilen bağlantı haritası Runner sayfasında uygulandı. Şefim, Runner ve QR Menü bağlantısı, aktarım yönleri ve mevcut durum bilgisi ayrı alanlarda gösteriliyor. Mevcut eşleştirme, aktarım ve ayar işlevleri aynı ön yüz çağrılarını kullanıyor.
- TypeScript kontrolü ve Vite üretim derlemesi geçti. Chrome’da 320, 768 ve 1280 px genişliklerde örnek bağlantı durumları, indirme bağlantısı, sekmeler ve eşitleme anahtarının mevcut ayar isteği doğrulandı. Canlı kasa testi yapılmadı.
- Canlı ekran görüntüsündeki sıkışma, bağlantı haritasının masa eşleştirmesiyle ortak CSS sınıfı kullanmasından kaynaklanıyordu. Harita ayrı sınıfa alındı ve sayfa ortalandı. Chrome’da 320, 768 ve 1653 px genişliklerde kartın satırlara ayrılması, Runner’ın ortalanması ve yatay taşma kontrol edildi.

## 2026-12-07 — Runner ana görünümü yeniden tasarlandı

- Bağlantı akışı ve iki yönlü aktarım özeti açılış ekranına yerleştirildi. Gelenler, Ayarlar ve Geçmiş istenince açılıyor. Eşitleme anahtarı Ayarlar ayrıntısında mevcut işlemi kullanıyor. Hareket, aktif bağlantıda kısa sürüyor ve sistemin hareket azaltma tercihine uyuyor.
- Tip kontrolü ve Vite derlemesi geçti. Chrome’da 320, 768 ve 1653 px genişliklerde örnek veriyle özet, ayrıntıları açma ve kapatma, odak dönüşü, taşma ve eşitleme isteği doğrulandı. Canlı kasa denenmedi.

## 2026-12-07 — Önceki Runner görünümüne dönüş

- Kullanıcının isteğiyle Runner’ın iki arayüz dosyası üç tasarım commit’i öncesindeki `ea530b5` sürümüne döndürüldü. Dosyaların eski Git sürümüyle birebir eşleştiği doğrulandı.

## 2026-12-08 — Panel sadeleştirme, ilk adım

- Üst çubukta Garson erişilebilir simgeye indirildi, Yakında kaldırıldı. Panel sayfa başlıklarından alt açıklamalar ve sayaçlar çıkarıldı. Barkod önizleme etiketi ve çeviri listesindeki tekrar eden alan/dil satırı kaldırıldı. Runner cihaz adı Ana bilgisayar oldu.
- Ön yüz tip kontrolü ve Vite derlemesi geçti. Örnek verili Chrome testinde 320, 768 ve 1440 px genişliklerde Barkod Yazdır ve Toplu Çeviri başlıkları, üst çubuk taşması, Garson dokunma alanı ve yönlendirmesi doğrulandı. Fiziksel cihaz ve canlı panel denenmedi.

## 2026-12-08 — Mobil açılır menü sadeleştirildi

- Arama, çarpı, Menü ve Hızlı İşlemler kaldırıldı. Barkod Yazdır, Toplu Çeviri ve Runner, mevcut yetki kurallarıyla Yönetim altında erişilebilir. Menü paneli içeriğe göre kısalır. Alt düğme ve Escape ile kapatılabilir.
- Tip kontrolü ve Vite derlemesi geçti. Chrome’da 320 ve 768 px genişliklerde gezinme, kapatma, odak dönüşü ve taşma, 1440 px genişlikte masaüstü kenar çubuğu kontrol edildi. Fiziksel cihaz ve canlı panel denenmedi.

## 2026-12-08 — Gruplar, Ürünler ve Vitrin satırları sadeleştirildi

- Grup ayrıntıları satıra çift tıklayarak veya ada basarak açılır. Ürün sayısı düğmesi listeyi ve atama girişini bir araya getirir. Grup ekleme filtre ikonunun yanına taşındı. Sıralama tutamacı telefonda da erişilir.
- Ürünlerde tek seçenek ikonu mevcut varyant penceresini açar. Ürün ve vitrin satırlarında silme doğrudan mevcut onayı açar. Şefim kilitli ürünlerde silme gösterilmez.
- Tip kontrolü ve üretim derlemesi geçti. Chrome’da örnek verilerle üç ekranın 320, 768 ve 1440 px genişliklerinde ilgili düğmeler, pencereler, yatay taşma ve onaydan önce silme isteği çıkmaması kontrol edildi. Fiziksel telefon ve canlı panel denenmedi.

## 2026-12-09 — Turuncu panel ve menü sıralamaları

- Turuncu panelde ilk seçenek ve varsayılan oldu. Önceki yerel renk seçimleri bir kez turuncuya geçer, yeni seçimler normal şekilde saklanır. Gece modu koyu yüzeylerde turuncu vurgu kullanır.
- Raporlarda İstatistikler başa, Fiyat Geçmişi sona alındı. Müşteri menüsünde Beslenme Tercihleri yukarı, karşılama iletişim işlemleri Öneri, Şikâyet, Yönetici sırasına taşındı.
- Chrome’da 320, 768 ve 1440 px genişliklerde önceki mavi kaydın geçişi, renk seçimi, açık ve koyu palet ve beslenme tercihlerinin açılması kontrol edildi. Sıralama ve ana vurgu kontrastı yerelde doğrulandı.

## 2026-12-09 — İletişim Formları Yönetim altında birleştirildi

- Öneri, Şikâyet ve Yönetici mesajları tek sayfada kategori seçicisinden açılır. Eski panel adresleri ilgili kategoriye yönlenir. Yönetici mesajları mevcut yetki kuralına tabidir. Okuma, yanıtlama ve silme için mevcut bileşenler ile API uçları kullanılır.
- Tip kontrolü ve üretim derlemesi geçti. Chrome’da 320, 768 ve 1440 px genişliklerde eski adresler, kategori geçişi, klavye odağı, Yönetici yetkisi ve yatay taşma örnek yanıtlarla kontrol edildi. Canlı panel denenmedi.

## 2026-12-09 — Varsayılan ürün ve grup görselleri

- Ayarlar > Görsel ayarları bölümünde işletmeye ait iki ayrı varsayılan görsel yüklenebilir ve kaldırılabilir. Menü yanıtlarında kayıt görseli önceliklidir. Varsayılanlar kayıtların kalıcı görsel alanlarına yazılmaz.
- Sunucu ve ön yüz tip kontrolleri, üretim derlemesi, Express menü ve garson testleri geçti. Varsayılanların ayrılığı, kayıt görselinin önceliği, işletme ayrımı ve kaldırma doğrulandı. Chrome’da 320, 768 ve 1440 px genişliklerde örnek verilerle yükleme ve kaldırma kontrol edildi. Canlı panel denenmedi.

## 2026-12-09 — Şefim için varsayılan para birimi

- Ayarlar’daki varsayılan para birimi işletme bazında kaydedilir. Yeni Şefim ürünleri bu birimi alır. Ayar yoksa veya seçilen birim pasifse ya da silinmişse TRY kullanılır. Mevcut ürünlerin para birimi ve aktarım tutarları korunur.
- Ön yüz ve sunucu tip kontrolü, Vite derlemesi ile Şefim ve ayar HTTP testleri geçti. Chrome’da 320, 768 ve 1440 px genişliklerde varsayılan seçim, etkin birimler ve kaydetme isteği örnek verilerle doğrulandı. Canlı Şefim aktarımı denenmedi.

## 2026-12-09 — İletişim Kartı rehber kaydı

- Rehbere kaydet düğmesi işletmenin VCF dosyasını açar. Kartın arkasındaki QR, kişi bilgileri varsa vCard içerir. Telefon ve WhatsApp alanları odak çıkışında biçimlenir. VCF telefon, e-posta ve adresi ayrı alanlara koyar. Kapalı kartların dosyası sunulmaz.
- Ön yüz ve sunucu tip kontrolleri, Vite derlemesi, vCard biçimi ve Express testleri geçti. Chrome’da 320, 768 ve 1440 px genişliklerde QR matrisi gösterim boyutunda okunarak telefon, e-posta, adres ve Türkçe karakterler kontrol edildi. Fiziksel iPhone ve Android’de kişi içe aktarma denenmedi.

## 2026-12-07 — Runner sayfası baştan tasarlandı
- Amaç: Daha sade, modern (Apple tarzı), az düğmeli ve telefonda rahat bir Runner sayfası.
- Yapı: `components/admin/SefimIntegration.tsx` artık yalnızca veri katmanı (tipler, yardımcılar, `useSefimState`); sunucu çağrıları ve davranış değişmedi. Görünüm yeni `components/admin/runner/RunnerPanel.tsx` + `runner.css`. Eski `sefim-integration.css` silindi.
- Görünüm: Üstte Şefim → Runner → Menü bağlantı şeridi (canlıyken hat üzerinde akan ışık) ve tek cümlelik durum; eşitleme anahtarı yanında. Kurulumda kod tek tek rakam kutularında, kalan süre dairesel sayaçta. Sekmeler kayan seçimli. Gelenler: renkli dağılım şeridi + süzgeç, satırda tek ana işlem, diğerleri "…" altında; toplu uygula ve Kaydet yüzen çubukta (yerleşimi kaydırmaz). Ayarlar iOS ayarları gibi gruplu listeler; Geçmiş zaman çizelgesi + kasa bilgisayarı kartı (yeniden eşleştirme, bağlantıyı kes onaylı). Bağla penceresi telefonda alttan açılır; X/Escape ile kapanır.
- Doğrulama: tsc ve vite build temiz. Sahte API ile 375/820/1366 px'te Gelenler, "…" menüsü, Bağla penceresi, Ayarlar, Kaydet çubuğu, Geçmiş, bağlı değilken kurulum kodu ve koyu tema ekran görüntüsüyle kontrol edildi; yatay taşma yok. Gerçek Runner/Şefim bağlantısıyla ve fiziksel telefonda denenmedi.
- Düzeltme (aynı gün, kullanıcı geri bildirimi: PC'de dağınık, sonsuz liste, ayarlar karışık): Sayfa genişliği 1440 px'e çıktı, her şey sola hizalı; sekmeler yapışkan değil. Gelenler sayfalı (12'şer, ‹ 1 2 3 › ve "13–24 / 38"); dağılım şeridi kaldırıldı; "Hepsini uygula" listenin üstünde sabit satır. Ayarlar iki bölmeli: solda Eşitleme / Gruplar / Masalar ve siparişler / Gelişmiş (altında o bölümün özeti), sağda yalnızca seçili bölüm; telefon/tablette önce bölüm listesi, dokununca bölüm açılır, geri okuyla dönülür. Geçmiş masaüstünde iki sütun (zaman çizelgesi + kasa bilgisayarı).
- Doğrulama: tsc/vite build temiz; sahte API ile 375/820/1920 px ekran görüntüleri, 38 ürünle sayfalama (2. sayfa doğru ürünle başlıyor), yatay taşma yok. Gerçek Runner ile denenmedi.

## 2026-12-07 — Runner "Gelen kutusu" tasarımı
- Amaç: Kullanıcının dört örnek arasından seçtiği 2. tasarım (e-posta gelen kutusu gibi üç sütun) Runner sayfasına uygulandı; önceki tasarım beğenilmemişti.
- Yerleşim (`components/admin/runner/RunnerPanel.tsx` + `runner.css`, sınıf öneki `rx-`): Solda bağlantı kartı (durum + Eşitleme anahtarı), GELENLER süzgeçleri (Bekleyen, Yeni, Değişen, Eşleşme, Kalkan, Güncel, Alınmayan, Tümü; sayılı, boş olanlar gizli) ve RUNNER bölümü (Siparişler, Geçmiş, Ayarlar, Kasa bilgisayarı/Kurulum). Ortada arama, grup seçimi, onay kutularıyla toplu seçim, "Hepsini uygula / N seçiliyi uygula" ve 20'şerli sayfalama. Sağda seçili ürün: "Menünüzde → Şefim'de" karşılaştırması ve duruma göre kararlar; ↑ ↓ ile gezme, Enter ile ana işlem; işlemden sonra sıradaki ürüne geçer. Bağla penceresi korunuyor (X/Escape).
- Siparişler: liste + ayrıntı, düşmeyen siparişte Tekrar dene / Elle girdim. Ayarlar: ortada bölümler ve özetleri, sağda form, altta Vazgeç/Kaydet. Kasa bilgisayarı: cihaz kartı, Runner.exe indirme, eşleştirme kodu (geri sayım, kopyalama), onaylı bağlantı kesme. Bağlı değilken yalnızca Ayarlar ve Kurulum görünür.
- Tablette sol sütun üste çip satırı olur; telefonda liste → dokununca ayrıntı, ‹ ile geri. Veri katmanı (`SefimIntegration.tsx`) değişmedi.
- Doğrulama: tsc ve vite build temiz. Sahte API ile 375/820/1920 px'te Bekleyen, ayrıntı, koyu tema, Bağla penceresi, Tümü 2. sayfa (ayrıntı o sayfanın ilk ürününe geçiyor), Siparişler, Ayarlar + Kaydet çubuğu, Masalar, Geçmiş, Kasa bilgisayarı ve bağlı değilken kurulum kodu ekran görüntüsüyle kontrol edildi; yatay taşma yok. Gerçek Runner/Şefim ile ve fiziksel telefonda denenmedi.

## 2026-12-09 — Panel tasarım son kontrolü

- Son istek listesi Git geçmişiyle karşılaştırıldı. Gruplar sayfasında filtre paneli kendi simgesinin altına hizalandı ve dar ekranda araç çubuğuna sığacak şekilde sınırlandı. Mobil filtre sayacı tema metin rengini kullanıyor.
- Ön yüz tip kontrolü ve Vite derlemesi geçti. Filtre hizası Chrome'da CSS örneğiyle 320, 768 ve 1440 pikselde doğrulandı. Canlı panel, fiziksel cihaz ve Şefim bağlantısı bu turda test edilmedi.

## 2026-12-09 — Panel ve karşılama ekranı geri bildirimleri

- Ortak panel sayfa başlıkları görsel akıştan kaldırıldı. Mobil Sayfalar bölümüne Gruplar, Ürünler ve Vitrin Görselleri döndü. Ürün seçenekleri satırın işlem alanına taşındı. Toplu Çeviri'deki kaynak başlık satırı çıkarıldı.
- Karşılamada beslenme tercihleri dil seçicinin yanına taşındı. Varsayılan görselin simgesi doğrudan dosya seçiciyi açıyor. Para birimi açıklaması bilgi simgesine taşındı.
- İletişim Formları, Başlangıç Ayarları'nın altında ayrı kategori oldu. Öneri, Şikâyet ve Yönetici ayrı adreslerden açılıyor. Eski adresler yönlendiriliyor ve Yönetici erişim kuralı korunuyor.
- Chrome yerleşim örneğinde ürün işlemleri, görsel kartı, bilgi ipucu ve karşılama başlığı 320, 768 ve 1440 pikselde kontrol edildi. Canlı panel ve fiziksel telefon denenmedi.

## 2026-12-09 — Panel işlem düğmeleri aynı satıra alındı

- Ürün ve vitrin ekleme artı simgeleri araç çubuklarına, masaüstünde barkod yazdırma simgesi tür seçicilerin yanına taşındı. Telefonun alt yazdırma alanı korunuyor.
- Tema ve İletişim Kartı kaydetme eylemleri alta alındı. Tema durum yazısı kaldırıldı ve geri alma simgeleştirildi. Müşteri işlemleri sekmelerle, kullanıcı işlemleri aramayla aynı satıra yerleştirildi.
- Menü kurulumu yönetici için Başlangıç Ayarları altına taşındı. Otomatik ilk kurulum yönlendirmesi korunuyor.
- Ön yüz tip kontrolü ve Vite derlemesi geçti. Chrome yerleşim örneğinde 320, 768 ve 1440 pikselde işlem satırları kontrol edildi. Canlı panel, gerçek yazıcı ve fiziksel telefon denenmedi.

## 2026-12-09 — Varyant bağlantısı ve Runner uyarısı

- Varyantlar, ürün adının altında Şefim ve Önerilen bilgilerinin yanında metin düğmesi olarak mevcut pencereyi açıyor. Runner çevrimdışı göstergesi üst çubuğun ilk simgesine taşındı.
- Chrome yerleşim örneğinde 320, 768 ve 1440 piksel kontrolü geçti. Canlı panel ve fiziksel telefon denenmedi.

## 2026-12-09 — Tema kaydetme simgesi

- Kaydet, düzenleyicinin üst araç çubuğunda geri alma simgesinin yanına taşındı ve yalnızca simge olarak gösteriliyor.
- Chrome yerleşim örneğinde 320, 768 ve 1440 pikselde iki düğme yan yana doğrulandı. Canlı panel ve fiziksel telefon denenmedi.

## 2026-12-09 — Şefim ürünlerinde Türk Lirası

- Varsayılan para birimi ayarı kaldırıldı. Şefim’den yeni gelen ve menü ürünüyle eşlenen ürünlere TRY atanıyor. Sunucu açılışında mevcut Şefim eşlemelerindeki para birimi TRY olarak düzeltiliyor. Fiyat tutarları değişmiyor.
- Ürün fiyat alanı, para birimi boşken ve Şefim ürünü açıldığında TRY gösteriyor. Şefim dışındaki ürünlerde diğer para birimleri seçilebilir.
- Ön yüz ve sunucu tip kontrolleri, Vite derlemesi, Şefim aktarım/sipariş testleri ve Express ayar testi geçti. Açılış düzeltmesi canlı veritabanında denenmedi.

## 2026-12-09 — Ürün satırında silme rozeti

- Silme işlemi satırın sağ üst köşesine alındı. Rozet ayrı sütun kullanmadığından ürün fiyatları ve görünürlük düğmeleri aynı hizada kalıyor. Şefim kilidi ve silme onayı korunuyor.
- Chrome yerleşim örneğinde 320, 768 ve 1440 pikselde rozetli ve rozetsiz satırların hizası doğrulandı.

## 2026-12-09 — Gruplar ve Ürünler mobil yerleşimi

- Mobil Gruplar satırında sürükleme tutamacı görselin soluna, ürün sayısı grup adının altına alındı. Grup görselleri kare yapıldı ve iç boşluklar azaltıldı.
- Mobil Ürünler satırında fiyat ve görünürlük aynı satıra alındı. İki sayfanın mobil dış boşlukları azaltıldı. Masaüstü yerleşimi korundu.
- Chrome yerleşim örneğinde 320, 390, 768 ve 1440 pikselde uzun ad, fiyat, ürün sayısı ve yatay taşma kontrol edildi. Fiziksel telefon ve canlı panel denenmedi.

## 2026-12-09 — Görünürlük anahtarı sadeleştirildi

- Ortak Gizle / Göster anahtarının dış çerçevesi ve arka planı kaldırıldı. Anahtarın durum renkleri, klavye odağı ve 44 piksel dokunma alanı korunuyor.
- Chrome yerleşim örneğinde 320, 768 ve 1440 pikselde açık ve kapalı durumlar doğrulandı.

## 2026-12-10 — Gruplar ve Ürünler: köşe "Sil" şeridi
- Amaç: İki sayfada silme düğmesi farklı yerdeydi; ikisi de satırın sağ üst köşesine iliştirilen, ucu kıvrık kırmızı "Sil" şeridine çevrildi (ödeme sayfasındaki "Komisyon Yok!" etiketi gibi).
- Ortak bileşen: `components/admin/DeleteRibbon.tsx` + `delete-ribbon.css` (44 px dokunma alanı, hareket azaltma tercihine uyuyor). Eski `ag-delete-trigger` / `ap-product__delete` stilleri ve onlara ayrılan sütun/boşluk kaldırıldı.
- Şefim: Ürünlerde `sefimLocked` olan ürünün şeridi zaten çıkmıyordu (sunucu da 409 veriyor). Gruplar için `lockedSefimGroupIds` eklendi (`lib/sefim-product-lock.ts`, eşitleme açıkken `kind: 'group'` eşlemeleri); grup listesi `sefimLocked` döndürüyor, bu gruplarda şerit çıkmıyor ve `DELETE /api/admin/groups/:id` 409 `SEFIM_GROUP_LOCKED` veriyor. Grup kaydedilince bayrak ön yüzde korunuyor.
- Doğrulama: ön yüz ve sunucu tsc temiz, vite build geçti. Sahte API ile 375 ve 1440 px'te Gruplar/Ürünler görüntülendi: Şefim'den gelenlerde şerit yok, diğerlerinde var, şerit silme penceresini açıyor, yatay taşma yok. Gerçek Şefim bağlantısıyla ve fiziksel telefonda denenmedi.

## 2026-12-10 — Patron geri bildirimi, Grup 1: yazı düzeltmeleri
- Amaç: Müşteri menüsü ve admin panelindeki düğme yazılarını büyük harfle başlatmak.
- Değişiklikler: Müzik Açık/Kapalı, Menüyü Keşfet, Menüde Ara, Sepete Ekle, Yöneticiye Yaz, Birlikte Bulalım, Siparişi Onayla ve "Beslenme tercihlerim" yerine "Tercihlerim" (Tema önizlemesi dahil). Toplu Çeviri düğmeleri: Seçimi Temizle, Tümünü Seç, Tümünü Çevir, Seçilenleri Çevir. Oyun ekranı: Oyunu Dene, Kartları Düzenle. Menü Kurulumu başlığı ve menü bağlantısı. Menü Vitrin sayfasındaki "Menünün vitrini … N yayında" satırı kaldırıldı ve boşluk .sc-grid/.sc-empty üzerine taşındı.
- Doğrulama: tsc ve vite build geçti. Tarayıcıda görsel kontrol yapılmadı (yalnızca metin değişikliği).
- Kalan iş: Grup 2–4 (görsel düzeltmeler, müşteri menüsü yerleşimi, Barkod/Vitrin ekle kutusu).

## 2026-12-10 — Patron geri bildirimi, Grup 2: görsel düzeltmeler
- Sil: köşe şeridi kaldırıldı; yerine sağ üstte sade çöp kutusu (components/admin/DeleteIconButton.tsx + delete-icon-button.css). Şefim kayıtlarında düğme soluk ve tıklanamaz, üzerine gelince "Şefim'den geliyor, buradan silinemez" yazar. DeleteRibbon dosyaları silindi.
- Ürünler: mobil kart yeniden düzenlendi (60px kare görsel, büyük harf grup adı, çip etiketler, fiyat + Göster tek satır; 44px dokunma alanı korunarak boşluk daraltıldı). Masaüstünde satır boşluğu 22px→14px. Gruplar masaüstünde 15px→10px.
- Sipariş sepeti: liste üst çizgisi ve son ürünün alt çizgisi kaldırıldı, çizgiler 1px; çift çizgi oluşmuyor.
- Toplu Çeviri: arama altı boşluğu açıldı, Tümünü Seç/Seçimi Temizle çerçeveli düğme, mobilde iki düğme eşit genişlikte; uzun kaynak metin iki satırda "…" ile kesilir (tamamı üzerine gelince görünür).
- Tema Ayarları mobil: araç çubuğu iki düzenli satır, boşta kalan ayraç kaldırıldı, inspector yan boşluğu 20→14px.
- Gece modu turuncusu #fb923c/#fdba74 → #f47321/#ff8f4d (index.css, adminAccentMorph, Dashboard grafiği, fiyat geçmişi).
- Backend varsayılan karşılama düğmesi "Menüyü Keşfet" (Grup 1 eksiği).
- Doğrulama: frontend/backend tsc, vite build; sahte API ile 375px ve 1440px ekran görüntüsü (Ürünler, Gruplar, Tema Ayarları, gece modu). Sepet ekranı ve Toplu Çeviri dolu liste görsel olarak kontrol edilmedi (Dil Paketi kilidi/sahte veri yok).
- Not: Teması önceden kaydedilmiş restoranlarda giriş düğmesi metni kayıtlı hâliyle kalır; Tema Ayarları'ndan düzeltilebilir.

## 2026-12-10 — Grup 1-2 düzeltmeleri (patron geri dönüşü)
- Ürün sayfası: seçim tamamlanmadan düğme yazısı artık "İstekler seç" değil, her zaman "Sepete Ekle"; düğme pasif görünür (soluk, çerçeveli, aria-disabled). Basılırsa eksik seçim kırmızıyla gösterilmeye devam eder, sepete eklemez. Plate ve Siparis ürün sayfaları.
- Sil: çöp kutusu köşeden alınıp Gizle/Göster anahtarının yanına, aynı hizaya taşındı (Gruplar: .ag-visibility kapsayıcı; Ürünler: .ap-product__controls). Satırlardaki 52px sağ boşluk kaldırıldı.
- Sepet notu: .cs textarea:focus-visible dış halkası (çift çizgi) kaldırıldı; tek 1px çerçeve, odakta turuncuya döner.
- Doğrulama: tsc, vite build; sahte API ile 375px/1440px ekran görüntüleri (Gruplar, Ürünler). Ürün sayfası düğmesi ve sepet notu tarayıcıda görülmedi.

## 2026-12-10 — Patron geri bildirimi, Grup 3: müşteri menüsü üst alanı
- Karşılama (telefon): logo varsa restoran adı görünmez (ekran okuyucuya kalır), logo 38→58px. Araç sırası: Salon/Masa etiketi en solda → Türkçe → Tercihlerim → müzik.
- Salon/Masa etiketi (.sh-table, .sofra-table): 15px kalın yazı, tema vurgu renginde yumuşak zemin ve çerçeve.
- Menü başlığı: sıra Masa → profil → Alerji/Tercih (yeni, yaprak simgesi, seçim sayısı rozeti) → Türkçe en sağda. Alerji/Tercih düğmesi Diğer panelini doğrudan tercih sayfasında açar (PublicSideMenu initialView). Telefonda menü logosu 54→64px.
- Diğer: Alerji/Tercih telefonda alta, Türkçe/Yorumlar satırına indi; masaüstünde üstte kalır.
- Doğrulama: tsc, vite build; sahte API ile karşılama, menü, Diğer ve tercih sayfası 375px/1440px ekran görüntüleri, yatay taşma yok. Gerçek restoran verisi ve fiziksel telefonda bakılmadı; müzik açıkken karşılama araç satırının genişliği görülmedi.

## 2026-12-10 — Grup 3 düzeltmeleri + Grup 4
- Salon/masa kodu büyük harfle gösterilir ("Salon s-2" → "Salon S-2"; lib/tableContext.ts useTableLabel, kayıtlı değer değişmez).
- Diğer: "NEREYE BAKALIM?" başlığı ve üstteki Alerji/Tercih kaldırıldı; Alerji/Tercih her ekran boyutunda altta, Türkçe ve Yorumlar'dan sonra. Kullanılmayan .sh-interlude__tool--preferences kuralı silindi.
- Menü Vitrin: araç çubuğundaki "+" kaldırıldı; listenin sonunda Barkod Yazdır'daki gibi kesik çerçeveli "Yeni afiş / Yeni hikâye" kartı (.sc-add).
- Barkod Yazdır (dar ekran, QR paketi açık): sekmeler ve renk seçici aynı satıra sıkışıp taşıyordu; sekmeler tam genişlik, renk seçici alt satırda ortalı.
- Doğrulama: tsc, vite build; sahte API ile Vitrin, Barkod (paket açık/kapalı), müşteri menüsü ve Diğer ekranı 375px/1440px ekran görüntüleri, yatay taşma yok. Yorumlar açıkken Diğer alt satırı ve fiziksel telefon görülmedi.
- Kalan: Google ile devam et (kullanıcı yapacak).

## 2026-12-10 — Vitrin "Yeni afiş/hikâye" kartı yeniden tasarlandı
- Düz şeftali blok yerine sade zemin + hafif vurgu ışıması, ortada beyaz yuvarlak "+" (vurgu halkalı), başlık ve kısa açıklama. Üzerine gelince çerçeve vurgu rengine döner, "+" dolar ve döner (hareket azaltmada dönmez). Afişte diğer kartların görsel oranı (2.3), hikâyede satır yüksekliğine uzar.
- Doğrulama: tsc, vite build, 1440px/375px ekran görüntüsü (afiş). Hikâye sekmesi görsel olarak kontrol edilmedi.

## 2026-12-10 — Admin panelinde yazı/büyük harf düzeltmeleri (patron listesi, 18 bölüm)
- Yalnızca metin: Özet (Tam Ekran), Gruplar (Menüdeki Sıra., Sürükleyerek Sırala., Yeni Grup, Menüde Göster, Menüde Görünürlük), Ürünler (Tüm Ürünler, Tüm Gruplar), Barkod (Çağrı Yazısı, Yeni Kampanya, Masa Adı, Kampanya Adı), Toplu Çeviri (Çevirileri Sıfırla), Runner (Bağlı Değil), İletişim Kartı (Menüde Göster, Kart Görünümü), Oyunlar (Menüde Oyunlar, Tek Kişilik, Aynı Masa), İletişim Formları/Garson (Okundu İşaretle), İstatistik (Tüm Yıl), Fiyat Geçmişi (Ürün Ara, Son Hareketler, N İşlem, N Ürün), Müşteriler (Müşteri Listesi, Puan Ödülleri, QR Okut, "Kod ile aç" → "Kodu Aç"), Kullanıcılar (Panel Ayarları, Kullanıcıyı Ekle), Ayarlar (İşletmenin Kimliği, İşletme Adı, Menü Deneyimi, Menüdeki Servisler, Garson/Nargileci/Vale Çağrısı, Hesap İsteği, X Titreşim / Titreşim Yok, Karşılama Müziği, Müzik Bağlantısı, Konum Kilidi, Görsel Ayarları, Varsayılan Görseller, Ürün/Grup Görseli, Canlı Önizleme, Ürün Kartı, Ürün Detay, Odak Noktası, Menünün Dilleri, Para Birimleri, Yapay Zekâ), Tanıtım turu başlıkları.
- Doğrulama: tsc, vite build. Tur düğme eşleşmesi /ürün ata/i büyük-küçük harf duyarsız, etkilenmez. Ekranlar tek tek tarayıcıda gezilmedi.

## 2026-12-10 — Tema Ayarları: büyük harf + Metin Dili seçicisi
- Etiketler: Karşılama/Menü Yazıları, Ana Başlık, Karşılama Yazısı, Menüye Giriş Düğmesi, Alt Yazı, Menü Başlığı, Menü Üst Yazısı, Önerilen Ürünler Başlığı, Çalışma Saatleri, Yönetici E-postası/Telefonu, Metin Dili.
- Metin Dili: yerel select korunarak hap biçimli kutuya alındı (bayrak, kalın dil adı, kendi oku, hover/odak halkası).
- Doğrulama: tsc, vite build, 1440px/375px ekran görüntüsü.

## 2026-12-10 — Patron listesi 2, Grup A
- Gruplar sayfa başlığı ve sol menü bağlantısı "Kategoriler".
- "Varyant" → "Seçenek" (ürün satırı çipi, seçenekler penceresi başlığı "Seçenekler ve Ekstralar", toplu fiyat özeti, Tema Ayarları, kayıt bildirimi). Müşteri menüsünde bu kelime geçmiyordu.
- Ürün penceresi başlığı düzenlemede ürünün Türkçe adı (örn. Latte); grup penceresi başlığı da grubun Türkçe adı.
- Arama: Ürünler'de "ARAMA SONUÇLARI / “…”" başlığı, Gruplar'da "N eşleşme" satırı kaldırıldı; Gruplar'da yalnızca görünürlük filtresi açıkken temizleme satırı kalır.
- Sil düğmesi 40px, hafif kırmızı zemin ve çerçeve, üzerine gelince dolu kırmızı (Gruplar ve Ürünler). Şefim kilitlisi soluk.
- Doğrulama: tsc, vite build, 375px/1440px ekran görüntüsü.

## 2026-12-10 — Patron listesi 2, Grup B (Kategoriler / Ürünler satırları)

- Kategori satırındaki "3 ürün" yazısı kaldırıldı; yerine `ClocheAddIcon` (artı rozetli servis tabağı) düğmesi geldi. Ürün sayısı title ve aria-label'da duruyor; tıklayınca yine Ürünleri Gör / Ürün Ata açılıyor.
- Kategoriler filtre paneli artık araç çubuğunun solunda (arama altında) açılıyor. Ürünler paneli zaten sağda açılıyordu; konumu korundu. Ürünler filtre düğmesindeki eksik boşluk (`ap-filteris-active`) düzeltildi.
- Ürün satırına "Önerilen" yıldızı eklendi: tek dokunuşla `PUT /api/admin/products/:id { isRecommended }`; açılışta kısa zıplama/halka animasyonu, hareket azaltma tercihinde animasyon yok. Eski "Önerilen" çipi kaldırıldı. Mobilde yıldız kartın sağ üst köşesinde.
- "Kontrol gerekli" ürünler amber zemin ve solda şeritle ayrışıyor.
- Doğrulama: tsc, vite build; 375 ve 1440 px ekran görüntüleri (satırlar, filtre panelleri), yatay taşma yok. Fiziksel cihazda denenmedi; yıldız isteği sahte API ile değil, kod incelemesiyle doğrulandı (gerçek sunucuda denenmeli).
- Kalan: Grup C ve D.

## 2026-12-10 — Kategoriler: "grup" yazıları, Göster/Gizle, pencere başlığı
- Kategoriler sayfası, kategori penceresi, ürün atama penceresi ve bildirimlerde görünen "grup" yazıları "kategori" oldu (Kategori Ara, Kategori adı, Kategoriye bir görsel ekle, Kategoriyi sil…). Kod adları değişmedi. Ürünler sayfasındaki "Tüm Gruplar" seçicisi henüz aynı.
- Göster/Gizle anahtarı büyüdü (134px, 12px yazı, 30×18 ray); ortak bileşen olduğu için Ürünler'de de büyük.
- Pencere başlığı X düğmesiyle dikeyde ortalı.
- Yeni kategoride ad alanı açılışta odaklanıyor; yazılan ad başlıkta canlı görünüyor, sonunda yanıp sönen imleç var (boşken soluk "Yeni Kategori"; hareket azaltmada imleç sabit).
- Doğrulama: tsc, vite build; 375/1440px ekran görüntüleri (yazarken başlık, satırlar). Fiziksel cihazda denenmedi.

## 2026-12-10 — Kontrol gerekli yeni görünüm + C1 ürün penceresinden kategori ekleme
- "Kontrol gerekli": amber satır zemini ve sol şerit kaldırıldı. Satır sade; ürün görselinin çevresinde nefes alan amber halka, rozette nefes alan nokta ve hafif parıltı (2,4 sn döngü; hareket azaltmada sabit).
- C1: Ürün penceresindeki "Grubu" alanı "Kategori" oldu; listenin sonunda "+ Yeni Kategori". Seçince alan yerinde tek satırlık giriş kutusuna dönüşür (Enter/✓ ekler, Esc/× vazgeçer). Kategori `POST /api/admin/groups` ile yalnız Türkçe adla, menüde görünür açılır ve ürüne seçilir.
- Doğrulama: tsc, vite build; 375/1440px ekran görüntüleri. Gerçek sunucuda kategori oluşturma denenmedi (sahte API ile yalnızca görünüm kontrol edildi).
- Kalan: C2–C5, D1–D2.

## 2026-12-10 — Filtreler yana açılır, Grup C ve D tamamlandı
- Filtreler: Kategoriler ve Ürünler'de görünürlük paneli aşağı değil, düğmenin içinden sola doğru, araç çubuğu satırında açılıyor (kırpma + kayma animasyonu, hareket azaltmada yok). Ürünler'de filtre düğmesi araçların en soluna alındı; telefonda solda yer olmadığından panel düğmeden sağa, diğer ikonların üstüne açılıyor.
- C2: Kategori penceresinde dil sekmeleri arasında ölçümde kayma çıkmadı (tr/en/ru yükseklikleri aynı); değişiklik yapılmadı.
- C3: Kategori görseli Vitrin kartı gibi geniş önizleme: sil sağ üstte, Değiştir sağ altta; görsel yokken kesikli ekleme kutusu. Görsel kaldırılırsa kaydederken `imageUrl: null` gönderilir.
- C4: Vitrin kartında çöp kutusu görselin sağ üstünde; alt satırda Göster/Gizle solda, Düzenle düğmesi sağda. Hikâye süresi rozeti görselin sol altına alındı.
- C5: Vitrin düzenleyici masaüstünde (≥900px) iki sütun: solda büyük görsel (yapışkan), sağda ad, bağlantılı ürün ve tüm dillerin başlık/alt başlıkları bayraklı kartlarda alt alta (sekme/katlanır bölüm kaldırıldı). Telefonda tek sütun.
- D1: Saatlik Menü telefonda: yapışkan yan panel ve iç içe kaydırma kaldırıldı, paneller ekrandan taşmıyor; dilimler 2 sütun, kategori filtresi saran çipler, ürün satırında işlemler adın altında.
- D2: "Tüm Gruplar" yavaşlığı arka uçtaydı: ürün listesi her istekte kategori kategori sırayla sıra-düzeltme sorgusu atıyordu. Tek sorguya indirildi; yalnızca boşluklu kategoriler için kilit kontrolü/yazma yapılır, davranış aynı.
- Doğrulama: frontend tsc + vite build, backend tsc, `tests/products-search.test.mjs` geçti; 375/1440px ekran görüntüleri. Gerçek sunucu ve fiziksel cihazda denenmedi; D2 hız kazancı canlıda ölçülmedi.

## 2026-12-10 — Ürün penceresi: canlı başlık ve kategori seçici
- Ürün penceresi başlığında "MENÜYE EKLE / MENÜNÜZDEN" üst yazısı kaldırıldı (yalnızca Şefim ürününde "ŞEFİM" kalır). Yeni üründe Ad alanı açılışta odaklanır, yazılan ad başlıkta canlı ve sonunda yanıp sönen imleçle görünür; boşken soluk "Yeni Ürün".
- Kategori alanı yeni `CategoryCombobox` (components/admin/products): yazdıkça süzülen, içten kayan liste, seçilide vurgu ve tik, ok tuşları/Enter/Esc; en altta sabit "Yeni kategori adı…" + düğmesi (pencereden çıkmadan ekler). Eski satır içi yeni kategori kutusu ve "+ Yeni Kategori" seçeneği kaldırıldı.
- "Kontrol gerekli" satırına soldan sağa sönen hafif amber zemin eklendi (nefes alan rozet ve halka korunuyor).
- Doğrulama: tsc, vite build; 375/1440px ekran görüntüleri (canlı başlık, açık seçici, süzme). Fiziksel cihazda ve gerçek sunucuda denenmedi.

## 2026-12-10 — Kategoriler (masaüstü): tabak ikonu silmeden hemen önce
- ≥768px'te satır sırası: Göster/Gizle, Ürünler (tabak), Sil. Yalnızca CSS (`display: contents` + `order`); telefon yerleşimi değişmedi.
- Doğrulama: vite build; 1440px ve 375px ekran görüntüsü.

## 2026-12-10 — Kategori/Fiyat eşit boy, kaydırma çubukları
- Ürün penceresi: Fiyat fieldset'inin çerçevesi legend ortasından başladığı için görünür kutusu 48,5px idi; Kategori kutusu 54px'ti. Kategori kutusu 48,5px + 5,5px üst boşluk yapıldı, etiket konumu/yazısı Fiyat'la aynı (ölçüm: ikisi de aynı üst/alt çizgide).
- `index.css`: genel kaydırma çubuğu — Chrome/Edge/Firefox için `scrollbar-width: thin` + yarı saydam gri tutamak; Safari için 8px yuvarlak `::-webkit-scrollbar`. Kendi gizli kaydırma ayarı olan alanlar (scrollbar-width: none) etkilenmez.
- Doğrulama: vite build, 375/1440px ölçüm ve görüntü. Safari ve Firefox'ta gerçek tarayıcıda denenmedi.

## 2026-12-10 — Ürünler: "Tüm Gruplar" seçici sadeleşti
- Seçici listesinden kategori görselleri/harf rozetleri, "Tüm Ürünler" ikonu ve ürün sayıları kaldırıldı; satırlar yalnız ad (44px). Düğmedeki "N ürün" yazısı da kaldırıldı. Arama "Kategori Ara". Kullanılmayan CSS silindi.
- Doğrulama: tsc, vite build; 1440px görüntü.

## 2026-12-10 — Ürün penceresi başlığı ortalı, Vitrin düzenleyici görsel boyunda
- Ürün penceresi: başlık (ürün adı) yıldız ve X düğmeleriyle dikeyde ortalı.
- Vitrin düzenleyici (≥900px): pencere yüksekliği görselin boyu kadar; altta beyaz boşluk yok. Sağ sütun (ad, ürün, tüm diller) kendi içinde kayar, altta yumuşak solma. "Fotoğrafı değiştir" yazısı tıklamada seçili görünmüyor.
- Doğrulama: tsc, vite build; 1440px ekran görüntüsü.

## 2026-12-10 — Vitrin kartları: Düzenle düğmesi kaldırıldı
- Afiş ve hikâye kartlarındaki ayrı "Düzenle" düğmesi kaldırıldı (hikâyelerde taşıyordu). Eskisi gibi görsel üzerine gelince ortada "Düzenle" beliriyor; görsel, ad ve çift tıklama düzenlemeyi açıyor.
- Afiş: Göster/Gizle ad ile aynı satırda sağda (ayrı satır boşluğu kalktı). Hikâye: Göster/Gizle ortada.
- Doğrulama: tsc, vite build; 1440/375px ekran görüntüleri.

## 2026-12-11 — Ürünler: kategori seçici yüksekliği sınırlı
- Panel 320px genişlik, en fazla 440px (telefonda 420px) yükseklik; başlık, arama ve "Tüm Ürünler" sabit, kategori listesi kendi içinde kayar. Seçili kategoride sağda küçük nokta.
- Doğrulama: vite build; 40 kategoriyle 1440/375px görüntü.

## 2026-12-11 — Müşteri e-posta kodu işletmenin Entegrasyonlar SMTP'siyle gider
- Sorun: menüde yeni müşteri hesabı açarken "E-posta doğrulama şu an kullanılamıyor" çıkıyordu. Müşteri kodu yalnızca sunucu .env CUSTOMER_SMTP_* ayarına bakıyordu; Entegrasyonlar'da açık ve çalışan işletme SMTP'si kullanılmıyordu.
- Çözüm: menü giriş penceresi `restaurantId` gönderiyor (start/code/verify). Arka uçta `resolveCustomerSmtp` önce o işletmenin açık ve tamam SMTP'sini (`loadActiveSmtp`), yoksa .env'i kullanır. Gönderen, işletmenin "Gönderen adı <e-posta>" bilgisi.
- Dosyalar: backend lib/customer-mail.ts, lib/customer-email.ts, routes/customer-email.ts; frontend CustomerSignIn.tsx, MenuCustomerAuthModal.tsx; testler customer-email/customer-mail.
- Doğrulama: backend/frontend tsc, vite build; customer-email, customer-mail (yeni işletme SMTP durumu dahil), customer-contact, integrations testleri geçti. Gerçek sunucuda kayıt denenmedi.

## 2026-12-11 — Kullanıcılar: arama kutusunda çift çerçeve
- Sayfanın genel `:focus-visible` kuralı arama kutusunun içindeki input'a ikinci bir çerçeve çiziyordu. Arama input'u bu kuraldan çıkarıldı; odakta yalnızca kutu vurgulanıyor (turuncu kenar + hafif halka). Diğer düğme/alanların odak çizgisi korunuyor.
- Doğrulama: vite build; 1440px odaklı ekran görüntüsü.

## 2026-12-11 — Kategoriler: mobilde kaydırmalı kartlar, sadeleştirme
- Mobilde her kategori ayrı bir kart. Sola kaydırınca sağda "Ürünler" (tabak ikonu + ürün sayısı), sağa kaydırınca solda "Sil" açılır. Yarıdan fazla kaydırıp bırakınca işlem doğrudan çalışır (silmede onay penceresi yine açılır). Eşik geçince kısa titreşim ve ikon büyümesi; aynı anda tek satır açık; dışarı dokunma/Escape kapatır. Şefim kategorisinde sağa kaydırma esneyip geri döner.
- Kaydırma tek yol değil: ad altındaki "N ürün ›" bağlantısı ürünleri açar; arkadaki düğmeler klavye/ekran okuyucu odağıyla da açılır.
- Mobil Göster/Gizle: topuzunda göz ikonlu anahtar, altında durum yazısı. Gizli kategori kesik çizgili ve soluk kart.
- İlk mobil ziyarette ilk kart bir kez sola-sağa kıpırdar (localStorage `ag_swipe_hint_v1`); hareket azaltma tercihinde kapalı.
- Kaldırılanlar: alttaki "Sıra, ad ve görünürlük…" yazısı, "Menüdeki Sıra · Ayrıntıları açmak için…" satırı, kategori penceresindeki "Menüde Göster" kutusu (görünürlük satırdaki anahtardan yönetilir; düzenlemede mevcut değer korunur, yeni kategori görünür başlar).
- Masaüstü: Sil düğmesi ürün (tabak) düğmesiyle eşit 44px.
- Yeni dosya: `components/admin/useSwipeReveal.ts` (Ürünler sayfasında da kullanılabilir). `VisibilityToggle` için isteğe bağlı `knobIcon`.
- Doğrulama: tsc, vite build; 375/320px kaydırma (aç, sil, tam kaydırma, Şefim kilidi, ipucu), gizli satır ve 1440px görüntüleri; yatay taşma yok. Fiziksel telefonda denenmedi.

## 2026-12-11 — Filtre paneli düğmeye yapışık; Ürünler mobilde kaydırmalı menü
- Filtre (Kategoriler + Ürünler, mobil + masaüstü): Ürünler panelindeki X kaldırıldı. Panel artık düğmeyle aynı yükseklikte (44px) ve düğmeye yapışık açılıyor; açıkken düğme ile panel tek parça görünür (aradaki boşluk ve çizgi yok). Açılış düğmenin içinden kayarak.
- Ürünler mobil: her ürün bir kart. Sola kaydırınca "Öner" (altın, yıldız; önerilen ise dolu) ve "Seçenekler"; sağa kaydırınca "Sil" (yarıdan fazla çekip bırakınca onay penceresi). Şefim ürününde sağa çekiş esneyip döner. Önerilen ürünlerde kartta "★ Önerilen" etiketi. Göster/Gizle göz ikonlu anahtar. Gizli ürün kesik çizgili kart; "Kontrol gerekli" vurgusu karta taşındı. İlk mobil ziyarette ilk kart kıpırdar (`ap_swipe_hint_v1`). Masaüstü değişmedi.
- Ortaklaştırma: kaydırma arka planı/animasyonları `components/admin/swipe-actions.css`, göz ikonlu anahtar `visibility-toggle.css` (`.vt--knob`). Kategoriler de bu ortak yapıya geçirildi. `useSwipeReveal`: sağ taraf için ayrı genişlik, tam kaydırma yalnızca işlem verilirse.
- Doğrulama: tsc, vite build; 375/1440px görüntüler, filtre panel-düğme boşluğu ölçümü (0), ürün kaydırma (sol/sağ, Şefim, Seçenekler penceresi), Kategoriler kaydırma tekrar; yatay taşma yok. Fiziksel telefonda denenmedi.

## 2026-12-11 — Vitrin Görselleri: telefonda sıralama, koyu küçük sil, eşit boylu ekleme kartı
- Sıralama: tarayıcının yerel sürükle-bırak'ı (dokunmatikte çalışmıyordu, mobilde tutamak gizliydi) yerine dnd-kit. Numara rozeti artık tutamak (⠿ 01); fare ve parmakla tutup sürüklenir, diğer kartlar yumuşakça yer açar, sürüklenen kart hafif büyüyüp eğilir ve rozet turuncuya döner, telefonda kısa titreşim. Klavyede tutamaktayken ok tuşları korunuyor. Ayrı tutamak düğmesi ve eski drag/drop durumları kaldırıldı.
- Sil düğmesi: 01/02 rozetiyle aynı koyu cam zemin, beyaz ve küçük çöp ikonu (32×30, dokunma alanı 44px); üzerine gelince kırmızı.
- Yeni Afiş/Hikâye kartı kartla aynı iskelete çevrildi (görsel alanı + ad/açıklama + Göster/Gizle kadar boşluk): boyu kartlarla birebir aynı.
- Doğrulama: tsc, vite build; 375/1440px afiş ve hikâye: kart boyları eşit ([220×3], [316×4], [314×3], [382×4]); iki genişlikte sürükleyerek sıra değişti; yatay taşma yok. Fiziksel telefonda parmakla denenmedi.

## 2026-12-11 — Ürünler mobil fiyat etiketi; mobilde sayfa kenar boşlukları
- Ürünler (telefon): fiyat kartın sağ üstünde, etiket biçiminde (açık turuncu zemin, ince çerçeve, kalın rakam; "başlangıç fiyatı" etiketin içinde). Şefim fiyatı gri etiket, gizli üründe soluk. Göster/Gizle sağ altta. Fiyata dokununca düzenleme alanı adın altına tam genişlikte iner (ad ezilmez). 360px altında görsel ve etiket biraz küçülür.
- Genel (telefon, <640px): admin içerik alanı tüm sayfalarda 10px kenar/üst boşluk; altta yalnızca yüzen menü düğmesi kadar (82px + güvenli alan). Önceden çoğu sayfada 20px kenar ve 112px alt boşluk vardı; Kategoriler/Ürünler için ayrı koşul kaldırıldı (`AdminLayout` → `.admin-main`, kural `index.css`). Vitrin'de sekmelerle kartlar arası 26px → 12px. Tablet/masaüstü değişmedi.
- Doğrulama: tsc, vite build; 375/320px ürün kartları ve fiyat düzenleme; 18 admin sayfasının 375px görüntüsü; ölçüm: telefon 10/10/82px, tablet 24px, masaüstü 32px; son içerik menü düğmesinin 12px üstünde; yatay taşma yok. Fiziksel telefonda denenmedi.

## 2026-12-11 — İletişim Kartı: kaydet ve önizleme yeniden tasarlandı
- Masaüstü (≥1100px): önizleme paneli "stüdyo" oldu; kart seçilen rengin ışığıyla aydınlanan sahnede, altında yumuşak gölge. Panelin altında kayıt durumu (yeşil nokta "Tüm değişiklikler kayıtlı" / nefes alan turuncu nokta "Kaydedilmemiş değişiklik var") ve Kaydet. Sağ altta tek başına duran Kaydet ve tekrarlanan "Kartı çevirmek için tıklayın" yazısı kaldırıldı.
- Kaydet düğmesi: değişiklik yokken sakin gri, varken dolu vurgu ve gölge, kaydedince 1,8 sn yeşil "✓ Kaydedildi".
- Telefon: alt çubuk yüzen cam dock; solda kartın canlı minyatürü (renk değişince değişir) + "Önizle" + durum, sağda Kaydet. Önizleme penceresinde kartın arkasında renk ışığı ve altta durum + Kaydet (önizlemeden çıkmadan kaydedilir).
- Dosyalar: `pages/admin/ContactCardAdminPage.tsx`, `pages/admin/contact-card-admin.css`.
- Doğrulama: tsc, vite build; 1440px (kayıtlı, değişiklik var, kaydedildi) ve 375px (dock, önizleme penceresi) görüntüleri; yatay taşma yok. Gerçek sunucuya kayıt denenmedi (sahte API).

## 2026-12-11 — İletişim Kartı (telefon): Önizle/Kaydet en altta sabit; yana kayma giderildi
- Önizle/Kaydet satırı artık yapışkan (sticky) değil; sayfanın en altında, içeriğin üstüne binmeden duruyor. Cam/gölge efekti kaldırıldı, sade kart zemini.
- Yana kayma: `.ccp__panel` ve `.ccp-map` ızgaralarında sütun tanımı yoktu (auto); harita arama satırının en küçük genişliği (~325px) panelleri dar telefonlarda ekrandan genişletiyordu (320px'te 359px). `grid-template-columns: minmax(0, 1fr)` ile giderildi.
- Doğrulama: vite build; 375 ve 320px'te main kaydırma genişliği = ekran genişliği (önce 320px'te 369px); alt satırın ve sayfa başının görüntüsü.

## 2026-12-11 — Mobil menü yazıları net; çıkış düğmesi kırmızı
- Alt menü balonları (Sayfalar, Görünüm, İletişim Formları, Raporlar, Yönetim): seçili balon artık `scale(1.14)` ile büyütülmüyor (yazıyı bulanıklaştırıyordu); renkli halka + gölgeyle öne çıkıyor. Etiketler 9.6px gri/750 → 9px koyu/650, yumuşatılmış çizim, en fazla 54px genişlikte ortalı iki satır; ikon 20 → 18px.
- Menü karoları (Özet, Kategoriler…): ad 16px/700 → 13.5px/650.
- Çıkış (üst çubuk): telefon/tablette (<1024px) kırmızı ikon, açık kırmızı zemin; dokununca dolu kırmızı. Masaüstünde eskisi gibi gri. Satır içi stil kaldırılıp `.admin-logout` sınıfına alındı (`index.css`); `aria-label` eklendi.
- Doğrulama: tsc, vite build; 375/320px açık menü, seçili bölüm; 3x çözünürlükte balon ve üst çubuk yakın görüntüsü. Fiziksel telefonda denenmedi.

## 2026-12-11 — Mobil sesli gezinme (1. aşama): sayfa adını söyle, sayfa açılsın
- Telefonda (<768px) sağ altta mikrofon düğmesi. Dokununca dinler (tr-TR, tarayıcının konuşma tanıma özelliği); "ürünleri aç", "kategorilere git", "vitrin görselleri" gibi sözlerden sayfayı bulup açar. Panelde ses dalgası, canlı yazı, "✓ Ürünler açılıyor"; anlaşılmazsa "Tekrar dinle"; izin verilmezse açıklama. Örnek sözler dokunularak da çalışır. Escape/X ile kapanır, hareket azaltma tercihine uyar.
- Eşleştirme `lib/voiceNav.ts`: Türkçe karakter/ek temizliği, eş anlamlılar (ör. "menü öğeleri" → Ürünler), en uzun eşleşme kazanır; yalnızca kullanıcının görebildiği menü sayfaları aranır.
- Tarayıcı desteklemiyorsa (ör. Firefox) mikrofon hiç görünmez; masaüstünde gösterilmez.
- Dosyalar: `lib/voiceNav.ts`, `components/admin/voice/VoiceNav.tsx`, `components/admin/voice/voice-nav.css`, `components/admin/MobileNav.tsx`.
- Doğrulama: tsc, vite build; eşleştirme 26/26 örnek; Playwright'ta sahte konuşma tanıyıcıyla "ürünleri aç" → /admin/products, örnek söz → /admin/groups; dinleme/başarılı/anlaşılmadı/izin yok görüntüleri; masaüstünde mikrofon gizli. Gerçek mikrofon ve fiziksel telefonda denenmedi.
- Bekleyen: 2. aşama ("latteyi aç" → ürün düzenleme), 3. aşama (sesle alan doldurma, "kaydet") — kullanıcı onayı bekleniyor.

## 2026-12-11 — Mobil sesli gezinme (2. aşama): ürün adını söyle, düzenleme penceresi açılsın
- "Latteyi aç", "kaşarlı tostu düzenle", "kapuçino aç" → ürün bulunur. Panelde ürün kartı belirir (fotoğraf/baş harfler, kategori, fiyat etiketi, kartın üstünden geçen ışık); cümlede ürün adına uyan sözcükler vurgulanır. Alttaki çizgi ~1,1 sn'de dolar, panel yukarı süzülür ve ürünün düzenleme penceresi açılır (`/products?edit=ID`, mevcut derin bağlantı).
- Birden çok ürün uyarsa ("tostu aç"): en fazla 4 numaralı satır (fotoğraf, ad, kategori, fiyat). Mikrofon kendiliğinden yeniden dinler; "ikinci", "3", "sonuncu" ya da adın söylenmesi seçer. Dokunarak da seçilir; sessiz kalınca liste kapanmaz.
- "Yeni ürün ekle" boş ürün formunu açar (`?new=1`).
- Sayfa mı ürün mü: ürün adının tamamı söylendiyse ve sayfa sözcüğünden uzunsa ürün kazanır ("ev yemeği" ürünü > "yemek" → Ürünler sayfası); "ürünleri aç" yine sayfayı açar.
- Eşleştirme (`lib/voiceNav.ts`): Türkçe ekler ("lattenin", "tostu"), bir harf tanıma hatası, yabancı yazım/söyleyiş yakınlığı ("cappuccino" ≈ "kapuçino"). Ürün listesi `/api/admin/products/picker` ile mikrofona basınca alınır, 1 dk saklanır. Ürünler sayfası menüde yoksa (yetki) ürün araması yapılmaz.
- Dinlerken örneklerden biri restoranın kendi ürünlerinden rastgele seçilir ("Türk Kahvesi aç").
- Doğrulama: tsc, vite build; eşleştirme 18/18 örnek, sıra sözcükleri 6/6; Playwright (sahte tanıyıcı, 375px): "latteyi aç" → düzenleme penceresi (fiyat 95 doğru ürün), "tostu aç" → 3 seçenek → "ikinci" → Kaşarlı Tost (120), dokunarak 3. → Karışık Tost (155), "yeni ürün ekle" → boş form; 320px karanlık temada kart görüntüsü; 1. aşama testi yeniden geçti. Gerçek mikrofon ve fiziksel telefonda denenmedi.
- Bekleyen: 3. aşama (sesle alan doldurma: "adını latte max yap", "fiyatını 120 yap", "kaydet") — kullanıcı onayı bekleniyor.

## 2026-12-11 — Mobil sesli komut (3. aşama): ürün penceresinde alanları sesle doldurma
- Ürün penceresinin başlığında (telefon/tablet, <1024px; ses tanıma destekleniyorsa) mikrofon düğmesi. Dokununca panel pencerenin üstünde açılır: "<Ürün> düzenleniyor", "Ne değiştirelim?" ve söylenebilecek komut ipuçları (dokununca uygulanmaz).
- Komutlar (bir cümlede birden çok olabilir): "adını latte max yap", "fiyatını 120 / yüz yirmi lira / kırk beş buçuk yap", "açıklamasını … yap", "kategorisini sıcak içecekler yap", "menüde gizle/göster", "kaydet". Örn. "adını latte max yap fiyatını 120 yap ve kaydet".
- Uygulanınca: pencerede dolan alanlar sırayla vurgu halkası ve içinden geçen ışıkla parlar (gerekirse görünür alana kaydırılır, Ürün sekmesine geçilir). Panelde "Doldurdum" listesi (alan simgesi, yeni değer, onay işareti); mikrofon kendiliğinden sıradaki komutu dinler; "Devam et" ve "Kaydet" düğmeleri de var. "Kaydet" pencerenin kendi kaydını çalıştırır (aynı doğrulama ve bildirim).
- Şefim ürünlerinde ad/fiyat/kategori değişmez; panelde üstü çizili ve "Şefim'den gelir" notuyla gösterilir.
- Güvenlik: "kapat/vazgeç" ve Escape yalnız paneli kapatır, pencere ve taslak durur. Pencere X ile kapanınca panel de kapanır. Yeni üründe ad söylenince mevcut tarif kataloğu otomatik doldurması aynen çalışır.
- Teknik: `lib/voiceForm.ts` (komut çözümleme, Türkçe sayı okuma, pencere-panel bağlantısı); `ProductModal.tsx` pencereyi sesli komut hedefi olarak kaydeder (`changeName` → saf `nameDraft` + tek seferde uygulama); panel artık `document.body`'ye çizilir (açık pencere uygulama kökünü `inert` yapıyor), masaüstünde CSS ile gizli.
- Doğrulama: tsc, vite build; komut çözümleme 20 örnek cümlede beklenen sonuç; Playwright (sahte tanıyıcı, 375px): "adını latte max yap fiyatını yüz yirmi lira yap kategorisini sıcak içecekler yap" → alanlar Latte Max / Sıcak İçecekler / 120; ardından "menüde gizle", "kaydet" → PUT gövdesi {name: Latte Max, price: 120, groupId: 9, isActive: false}, pencere kapandı, "Ürün kaydedildi" bildirimi; anlaşılmayan cümle; panel X pencereyi kapatmıyor; pencere X paneli kapatıyor; masaüstünde pencere mikrofonu gizli. 1. ve 2. aşama testleri yeniden geçti. Gerçek mikrofon ve fiziksel telefonda denenmedi.

## 2026-12-11 — Sesli komut: tek cümlede aç + doldur; kategoriler
- Ana mikrofondan tek cümle yeter (pencere mikrofonuna ikinci kez basmak gerekmez):
  - "lattenin adını barna yap", "türk kahvesinin fiyatını yüz lira yap ve kaydet" → ürün bulunur, penceresi açılır, alanlar doldurulur.
  - "baran adlı ürün aç fiyatını 20 tl yap kategorisini kahvaltılar yap" → "Baran" varsa açılır, yoksa yeni ürün formu açılıp ad/fiyat/kategori doldurulur. "yeni ürün ekle adını … yap" de olur.
  - Kategoriler: "kahvaltılar kategorisini aç / gizle", "kahvaltılar kategorisinin adını sabah kahvaltısı yap ve kaydet", "yeni kategori ekle adını tatlılar yap", "tatlılar adlı kategori oluştur".
- Görsel akış: kayıt kartı (yeni kayıtta kesik çerçeve + artı) altında "sırada" bekleyen değişiklik satırları (yanıp sönen nokta) ve "Açıp dolduruyorum" çizgisi → pencere açılır → satırlar yeşil onaylarla "Doldurdum"a döner, pencerede alanlar sırayla parlar → sıradaki komut dinlenir. "… ve kaydet" denirse "Kaydediyorum…" ve kayıt.
- Kategori penceresi: başlıkta mikrofon (telefon/tablet); ad ve menüde göster/gizle sesle değişir. Pencere tarayıcının üst katmanında (`showModal`) açıldığı için panel pencerenin içine çizilir.
- Kategoriler sayfasına derin bağlantı eklendi: `?edit=ID`, `?new=1` (ürünlerdeki gibi, bir kez okunup adresten silinir).
- Sesle doldururken odak bırakılır: yeni üründe ad öneri listesi formu örtmez.
- Dosyalar: yeni `lib/voiceIntent.ts` (cümleyi "hangi kayıt" + "ne yapılacak" diye ayırır); `lib/voiceForm.ts` (hedef türü/host, değişiklik özeti; "kategorinin" iyelik eki alan sayılmaz); `lib/voiceNav.ts` (kullanılmayan `isNewProduct` kaldırıldı); `VoiceNav.tsx`, `voice-nav.css`, `ProductModal.tsx`, `GroupModal.tsx`, `GroupsPage.tsx`.
- Doğrulama: tsc, vite build; cümle ayrıştırma 16 örnek; Playwright (sahte tanıyıcı, 375px): "lattenin adını barna yap" → pencere Barna, "kaydet" → PUT adı Barna; "baran adlı ürün aç fiyatını 20 tl yap kategorisini kahvaltılar yap" → yeni form Baran/Kahvaltılar/20; "kahvaltılar kategorisinin adını sabah kahvaltısı yap ve kaydet" → PUT /groups/1 "Sabah Kahvaltısı", panel pencere içinde; "yeni kategori ekle adını tatlılar yap" → Tatlılar; kategori penceresindeki mikrofonla "menüde gizle"; "kahvaltılar kategorisini aç". Önceki üç aşamanın testleri yeniden geçti. Gerçek mikrofon ve fiziksel telefonda denenmedi.
- Bekleyen: diğer sayfalar (vitrin, iletişim kartı, ayarlar…) sesle doldurma — kullanıcıyla sırası konuşulacak.

## 2026-12-12 — Sesli komut denetimi: eksikler giderildi
- Denetim (sahte tanıyıcı + cümle sınamaları) bulguları ve düzeltmeler:
  - Duraklama: Chrome kısa bir susmada dinlemeyi bitirir; "latteyi aç … fiyatını 30 yap" ikinci yarıyı kaybediyordu. Artık sesle açılan pencerede panel kısa süre dinlemeye devam eder; söylenirse uygular, susulursa kendiliğinden kapanır (pencere açık kalır).
  - Alan sözcüğü olmadan komutlar çalışmıyordu: "latteyi gizle", "latteyi menüden kaldır / menüye ekle", "latteyi 25 lira yap", "₺25", "25tl", "yirmi beş lira yap ve kaydet" artık anlaşılıyor.
  - "25 lira 50 kuruş" → 25,50 (önce 25 oluyordu).
  - Yeni komut: "öne çıkar / önerilen yap / önerilenden çıkar" (ürünün yıldızı).
  - "sıcak içeceklerin adını … yap" ("kategorisi" demeden): ürün bulunamazsa kategori aranır.
  - Kaydet hatası sessiz kalıyordu (panel "Kaydediliyor…" deyip kapanıyordu). Artık pencere hata verirse panelde "Kaydedilemedi: Geçerli bir fiyat yazın." görünür ve yeniden dinlemeye hazır olur. Pencereler sesli komuta kayıt/hata durumunu bildirir (`status`).
  - Yalnız "kaydet" (açık pencere yokken) → "Hangi kayıt? …" yönlendirmesi; "ürünleri göster" yine sayfayı açar.
  - Adlarda "ve/ile" küçük kalır ("Latte ve Süt").
  - Kullanılmayan `is-leaving` hareketi ve `fieldLabel` kaldırıldı.
- Dosyalar: `lib/voiceForm.ts`, `lib/voiceIntent.ts`, `components/admin/voice/VoiceNav.tsx`, `voice-nav.css`, `components/ProductModal.tsx`, `components/GroupModal.tsx`.
- Doğrulama: tsc, vite build; cümle sınamaları (29 + 20 örnek); Playwright (375px): duraklamalı açma+fiyat, susunca panel kapanır/pencere kalır, "latteyi gizle", "latteyi 25 lira 50 kuruş yap ve öne çıkar" (fiyat 25,50, yıldız açık), fiyatsız yeni ürün kaydında panelde hata, kategori geri dönüşü, "ürünleri göster", yalnız "kaydet"; önceki tüm ses testleri yeniden geçti (2. aşama testi yeni dinleme davranışına göre güncellendi). Gerçek mikrofon ve fiziksel telefonda denenmedi.
- Bilinen sınırlar: yabancı adların okunuşu çok farklıysa ("cheesecake" ↔ "çizkeyk") eşleşmeyebilir; sesli komut ürün ve kategori pencereleriyle sınırlı.

## 2026-12-12 — Sesli komut: hazırlanma süresi ve kalori
- Yeni söyleyişler (ana mikrofondan tek cümlede ya da ürün penceresindeki mikrofonla):
  - Süre: "hazırlanma süresini 10 dakika yap", "hazırlık süresi 15 dk", "süresi on beş dakika olsun", "pişme süresi 12 dakika", "10 dakika".
  - Kalori: "kalorisini 250 yap", "250 kalori", "kalori iki yüz elli".
  - Birlikte: "lattenin hazırlanma süresini 10 dakika yap 250 kalori", "fiyatını 20 yap hazırlanma süresi 10 dakika kalorisi 300 kaydet".
- Sayı, alan sözcüğünden önce de söylenebilir ("250 kalori"); bu sayılar önceki alanın değerine karışmaz. Değer tam sayıya çevrilir.
- Panelde "Hazırlanma 10 dk", "Kalori 250 kcal" satırları (saat ve alev simgeleri); pencerede alanlar parlar. Dolan alan artık pencerenin ortasına kaydırılır (alttaki panel örtmesin). Pencere ipuçlarına "Süresi 10 dakika", "250 kalori" eklendi.
- Dosyalar: `lib/voiceForm.ts`, `components/admin/voice/VoiceNav.tsx`, `components/ProductModal.tsx`.
- Doğrulama: tsc, vite build; cümle sınamaları 14 yeni + önceki 20 örnek; Playwright (375px): tek cümleyle 10 dk / 250 kcal ve "kaydet" → PUT prepTimeMinutes 10, calories 250; pencere mikrofonuyla "süresi on beş dakika olsun kalorisi iki yüz elli" → 15 / 250; önceki tüm ses testleri yeniden geçti. Gerçek mikrofon ve fiziksel telefonda denenmedi.

## 2026-12-12 — Sesli komut: toplu fiyat zammı / indirimi
- Ana mikrofondan tek cümle: "sıcak içeceklere yüzde 10 zam yap", "tüm ürünlere 5 lira indirim", "fiyatları yüzde 8 artır", "latte ve türk kahvesine yüzde 8 zam tam liraya yuvarla", "kahvaltılar kategorisine yüzde 12 zam yap 5 liraya yuvarla seçenekler dahil".
- Akış: panelde "%10 zam · Sıcak İçecekler" kartı → Ürünler sayfasında mevcut toplu fiyat penceresi bu ayarlarla açılır ve kendiliğinden önizlemeye geçer → panel özeti gösterir (kaç ürün değişecek, ilk 3 ürünün eski → yeni fiyatı) → fiyatlar yalnız "onayla" denince ya da Onayla'ya dokununca değişir. Seçenek fiyatı olan ürün varsa önce "seçenekler dahil / yalnız ürün fiyatı" sorulur (sesle ya da dokunarak).
- Kapsam: kategori adı (tam ya da "içeceklere" gibi kısmi; birden çok kategori uyarsa o kategorilerin ürünleri), ürün adları ya da "tüm ürünler / fiyatları / menüye". Kapsam anlaşılmazsa uygulamaz, "hangi ürünlere?" diye sorar. "İndirimli menü", "zamlı" gibi ürün adı sözcükleri komut sayılmaz.
- Uygulama hatası panelde "Uygulanamadı: …" olarak söylenir, pencere açık kalır. Elle açılan toplu fiyat penceresinin davranışı değişmedi.
- Dosyalar: yeni `lib/voiceBulk.ts` (cümle çözme, kapsam bulma, ön ayar aktarımı); `lib/voiceForm.ts` (onay isteyen pencere türü: `summary`, `respond`); `lib/voiceNav.ts` (`groupId`); `components/BulkPriceModal.tsx` (`preset`, otomatik önizleme, sesli hedef); `pages/admin/ProductsPage.tsx` (`?bulk=voice`); `components/admin/voice/VoiceNav.tsx`, `voice-nav.css` (onay paneli).
- Doğrulama: tsc, vite build; cümle sınamaları 16 örnek; Playwright (375px, sahte tanıyıcı ve sahte önizleme/uygulama uçları): kategori+yüzde → önizleme gövdesi doğru (scope category, groupId, value 10), dokunarak Onayla → apply isteği, pencere ve panel kapandı; "tüm ürünlere 5 lira indirim" → seçenek sorusu → sesle "seçenekler dahil" → yeniden önizleme → sesle "onayla" → apply base_and_options; yuvarlama 5 iletildi; uygulama hatası panelde göründü; kapsamsız cümle uyarı verdi; "lattenin fiyatını 25 lira yap" yine ürün penceresini açtı; elle açılışta önizleme istenmedi; önceki tüm ses testleri yeniden geçti. Gerçek mikrofon, gerçek sunucu ve fiziksel telefonda denenmedi.

## 2026-12-12 — Sesli komut: toplu gizle/göster, taşıma, içindekiler/alerjen, sorular, kampanyalar, sesli yanıt ve ayarlar
- Toplu gizle/göster (onaylı): "tatlıları menüde gizle", "kahvaltılar kategorisini göster" (kategori göster/gizle; önceden kategori penceresi açılıp "kaydet" bekleniyordu), "tatlılar kategorisindeki ürünleri göster", "latte ve türk kahvesini gizle", "tüm ürünleri göster". Panel özet + eski → yeni durum gösterir, "onayla" ya da dokunuşla uygulanır. Tek ürün ("latteyi gizle") eskisi gibi ürün penceresini açar.
- Kategoriye taşıma: "latteyi soğuk içeceklere taşı" (tek ürün onaysız), "latte ve türk kahvesini soğuk içeceklere taşı", "tatlılardaki ürünleri kahvaltılara taşı" (çoklu, onaylı). Şefim ürünlerinde sunucunun uyarısı panelde söylenir.
- Ürün penceresinde: "içindekiler süt, kahve", "içindekilere tarçın ekle" (ekler), "alerjenlerine gluten ekle", "alerjenlerden glüteni çıkar", "vegan yap", "glutensiz". İşletmenin kendi eklediği alerjen/tercihler de tanınır. Tek cümlede de olur: "lattenin içindekilerini süt ve espresso yap".
- Düzeltme: Şefim ürünlerinde sesle süre/kalori/öne çıkarma da kilitli sayılıyordu; pencerede yalnız ad, fiyat, kategori kilitli olduğu için ses de yalnız bunları kilitler.
- Sorular (hiçbir şey değişmez): "kaç ürünüm var", "kaç ürün gizli", "gizli ürünleri göster", "kaç kategori var", "sıcak içeceklerde kaç ürün var", "lattenin fiyatı ne", "latte kaç lira", "en pahalı / en ucuz ürün", "menüde künefe var mı", "lattenin kategorisi ne". Cevapta listelenen ürüne dokununca penceresi açılır.
- Kampanyalar (QR paketi varsa): "kampanyaları aç", "iftar kampanyasını aç", "yeni kampanya ekle adı ramazan menüsü" (eklenir, ürün seçme penceresi açılır), "iftar kampanyasının adını … yap". QR sayfasına `?view=campaign&kampanya=ID(&menu=1)` derin bağlantısı eklendi.
- Sesli yanıt: panel cevaplarını Türkçe okur. Okuma sürerken mikrofon açılmaz (telefon kendi sesini komut sanmasın); takılırsa en çok 8 sn beklenir. Panel başlığında hoparlör düğmesi ile tek dokunuşla kapanır.
- Ayarlar › Sesli komut (yeni bölüm, bu cihazda saklanır, hemen uygulanır): "Sesli komut" kapalıyken mikrofon hiç görünmez; "Sesli yanıt" aç/kapat. Varsayılan: ikisi de açık.
- Sesle yapılan değişiklikten sonra açık Ürünler/Kategoriler/QR sayfası listesini yeniler.
- Dosyalar: yeni `lib/voiceActions.ts` (gizle/göster, taşıma, kampanya çözümü, sayfa yenileme olayı), `lib/voiceAsk.ts` (sorular), `lib/voiceSpeak.ts` (ayarlar, sesli yanıt); `lib/voiceForm.ts` (içindekiler, alerjen/tercih), `components/admin/voice/VoiceNav.tsx`, `voice-nav.css`, `components/ProductModal.tsx`, `pages/admin/ProductsPage.tsx`, `pages/admin/GroupsPage.tsx`, `pages/admin/BarcodePage.tsx`, `pages/admin/SettingsPage.tsx`.
- Doğrulama: tsc, vite build; cümle sınamaları (görünürlük 9, taşıma 6, kampanya 7, soru 14, içindekiler/alerjen 11 örnek); Playwright (375px, sahte tanıyıcı, sahte okuma, sahte sunucu): kategori gizle → PATCH groups/6/toggle; iki ürün gizle sesle onay → 2 PATCH; tek taşıma → move-to-group; çoklu taşıma Şefim hatası panelde; sorular; kampanya ekle → POST, QR sayfasında ürün seçme penceresi açıldı; ad değiştir → PUT; pencerede içindekiler ve alerjen/vegan seçildi; ayarlarda kapatınca mikrofon kayboldu, yenilemede kalıcı, hoparlör düğmesi okumayı kesti. Önceki ses testleri sesli yanıt kapalıyken aynen geçti; açıkken okuma bitene kadar beklendiği için daha yavaş ilerler. Gerçek mikrofon, gerçek sunucu ve fiziksel telefonda denenmedi.
- Bilinen: kampanya ürün seçme penceresinde alttaki menü düğmesi ve mikrofon Kaydet düğmesinin üstüne biniyor (bu işten önce de vardı, ayrıca ele alınmalı). Sesli komut ayarı cihaz bazlı; işletme genelinde kapatma istenirse sunucu ayarı gerekir.

## 2026-12-12 — Yeni sipariş ve masa çağrılarının sesli okunması
- Yeni sipariş ya da çağrı gelince okunur: "Yeni sipariş, Masa 1: 2 Latte, 1 Su. Not: şekersiz.", "Masa 3 garson çağırdı.", "Masa 5 hesap istedi.", "Masa 7 vale çağırdı. 34 ABC 12.", "Masa 12 nargileci çağırdı." Masa grubu varsa "Bahçe 3" gibi okunur. Siparişte 4'ten fazla ürün varsa "… ve 2 ürün daha"; aynı anda 3'ten fazla bildirimde özet.
- Nerede: yönetim panelindeki bildirim zili (telefon ve bilgisayar, her 2 sn kontrol) ve garson uygulaması (/garson). Sayfa açılırken var olan çağrılar okunmaz; her kayıt bir kez okunur. Zil "sessize al" durumundayken okunmaz.
- Sesli soru: "sipariş geldi mi", "yeni sipariş var mı", "bekleyen çağrılar", "siparişleri oku", "kaç sipariş var", "masa 1 ne istedi", "masa 12 garson çağırdı mı". Panelde okunmamış bildirimler (masa sorulursa o masanın son kayıtları) listelenir ve okunur.
- Ayar: Ayarlar › Sesli komut › "Sipariş ve çağrıları sesli oku" (bu cihaz, varsayılan açık; açınca örnek cümle okunur). Garson uygulamasının üst çubuğunda tek dokunuşluk "Sesli oku" düğmesi.
- Dosyalar: yeni `lib/voiceAnnounce.ts`; `lib/voiceSpeak.ts` (announce ayarı, sıraya giren okuma), `lib/voiceAsk.ts` (cevap satırları ürün dışı kayıtları da gösterir), `components/AdminNotificationBell.tsx`, `pages/GarsonAppPage.tsx`, `pages/admin/SettingsPage.tsx`, `components/admin/voice/VoiceNav.tsx`, `voice-nav.css`.
- Doğrulama: tsc, vite build; cümle sınamaları (6 bildirim türü, 10 soru); Playwright (375px, sahte okuma ve sunucu): açılışta okunmadı, yeni sipariş ve iki çağrı okundu, tekrar okunmadı, zil sessizken ve ayar kapalıyken okunmadı, "sipariş geldi mi" / "masa 1 ne istedi" cevapları, ayar anahtarı, garson uygulamasında vale çağrısı okundu ve "Sesli oku" kapatınca okunmadı; önceki ses testleri yeniden geçti. Gerçek telefonda, gerçek siparişle denenmedi.
- Sınır: tarayıcılar, sayfaya hiç dokunulmadıysa sesli okumayı engelleyebilir (mevcut bildirim sesindeki kısıtla aynı); sayfayı açtıktan sonra bir kez dokunmak yeterli. Garson uygulaması, mevcut bildirim sesi gibi, kendisine atanmamış masaların çağrılarını da okur.

## 2026-12-12 — Garson uygulaması yalnız kendi masalarını sesli okur
- Garson uygulamasında sesli okuma yalnız garsona atanmış masaların sipariş/çağrıları için. Masası yoksa hiçbir şey okunmaz (mevcut bip sesi ve telefon bildirimi değişmedi: masası yoksa tüm çağrılarda, varsa kendi masalarında çalışır). Sonradan atanan masanın eski çağrıları okunmaz.
- Yönetim panelindeki zil (yönetici) eskisi gibi tüm masaları okur.
- Dosyalar: `components/admin/GarsonCallsPanel.tsx` (anlık görüntüde süzme bilgisi ve tüm çağrılar), `pages/GarsonAppPage.tsx`.
- Doğrulama: tsc, vite build; Playwright (sahte okuma/sunucu): masası yokken çağrı okunmadı; Masa 1 atanınca eski çağrısı okunmadı; Masa 1 siparişi okundu, Masa 3 hesabı okunmadı; Masa 3 atanınca eski hesap okunmadı, yeni çağrısı okundu; Masa 2 okunmadı. Gerçek cihazda denenmedi.

## 2026-12-12 — "Ne Yesem?" çarkı ve masaya özel hoş geldin
- Yeni oyun "Ne Yesem?" (Oyun Ekranı'nda 5. oyun, işletme anahtarla açar/kapatır; varsayılan açık). Müşteri çarkı çevirir (orta düğme; Android'de telefonu sallayarak da), çark menüden 8 ürün gösterir: önce önerilen/öne çıkan ürünler (saatlik menü açıksa o dilimin öne çıkanları), az ise menünün geri kalanıyla tamamlanır. Önerilenler 2 kat şanslı. Sonuç kartı: görsel, ad, fiyat, "Şefin önerisi" etiketi; "Ürüne git" oyunu kapatıp ürün sayfasını açar, "Tekrar çevir". Başlık saate göre değişir ("Bu akşam ne yesek?"). Admin "Dene" önizlemesinde örnek ürünler.
- Masaya özel karşılama: QR ile gelen müşteri karşılama ekranında "Bahçe 3'e hoş geldiniz" görür (Türkçe ek sayının okunuşuna göre: 6'ya, 9'a, 10'a, A'ya). Bu satır görününce üstteki küçük masa etiketi gizlenir (tekrar etmesin). Yalnız Türkçe/İngilizce; diğer dillerde eski etiket kalır.
- Geri gelen müşteri: sipariş verildiğinde en çok sipariş edilen 2 ürün yalnızca o telefonda saklanır. 3 saatten sonra ve 180 güne kadar karşılamada "Geçen sefer Menemen ve Türk Kahvesi almıştınız · Yine aynısı?" çıkar; dokununca doğrudan ilk ürünün sayfası açılır. Sunucuya kişisel bilgi gitmez; admin önizleme masasında kaydedilmez.
- Backend: `lib/menu-games.ts` (wheel ayarı, varsayılan, okuma, müşteri özeti), `routes/settings.ts` PUT /menu-games (wheel alanı), `routes/public-menu.ts` popular-products `fill=1` (önerilen azsa tamamlar) ve her ürüne `recommended` bilgisi.
- Frontend: yeni `components/public/games/WheelGame.tsx`, `wheel-game.css`, `lib/tableWelcome.ts`; `lib/menuGames.ts`, `lib/menuGamesConfig.ts`, `lib/menuGamesUi.ts`, `components/public/games/MenuGamesOverlay.tsx`, `pages/public/PublicMenuPage.tsx`, `components/public/sahne/SahneMore.tsx`, `sahne-more.css`, `SahneActivityArt.tsx`, `SahneWelcome.tsx`, `sahne.css`, `components/public/sofra/types.ts`, `pages/public/PublicWelcomePage.tsx`, `components/public/siparis/SiparisCartSheet.tsx`, `pages/admin/GamesScreenPage.tsx`, `components/admin/games/GamePreview.tsx`, `GameArtwork.tsx`, `games-screen.css`.
- Doğrulama: backend ve frontend tsc, vite build; ek sınaması (26 masa adı), son sipariş süre sınaması; Playwright (sahte sunucu, 320/375/1440px): karşılamada "Bahçe 3'e hoş geldiniz" ve "Yine aynısı?" → /menu/product/11; Diğer › oyun rafında Ne Yesem? → çark 8 dilim, istek `fill=1`, çevir → sonuç kartı → "Ürüne git" ürün sayfasını açtı ve oyunu kapattı; yatay taşma yok. Admin: anahtar kapat/aç → PUT wheel false/true, "Dene" önizlemesi çalıştı. Sallama, titreşim, gerçek sunucu ve fiziksel telefonda denenmedi (testte ürün sayfası sahte veri eksikliğinden hata verdi; gerçek ürün verisiyle ilgisi yok).
- Sınır: iPhone'da sallama izin gerektirdiği için kapalı (düğme her yerde çalışır). "Geçen sefer" bilgisi cihaz bazlı; tarayıcı verisi silinirse kaybolur.

## 2026-12-12 — "Geçen sefer" notu karşılamadan menüye taşındı
- Karşılamadaki "Geçen sefer … Yine aynısı?" hapı başlığın üstünde sıkışık duruyordu; kaldırıldı. Karşılamada yalnız "Bahçe 3'e hoş geldiniz" satırı kaldı.
- Yerine menüye girince (0,9 sn sonra) bir kez çıkan "Sizi hatırladık" notu: karanlık menü üstünde krem not kâğıdı (tırtıklı üst kenar, bantlı polaroid ürün fotoğrafı, polaroid altında el yazısıyla "Dün / 2 gün önce", ürün adının altında kendini çizen turuncu çizgi). Telefonda alt menünün hemen üstünde, masaüstünde sağ altta. "Yine aynısı" ilk ürünün sayfasını açar; "Yeni bir şey deneyeyim" ya da Escape kapatır. Sayfayı kilitlemez; aynı sekmede bir kez çıkar. Görsel yoksa ürünün baş harfi. Hareket azaltma tercihine uyar. Türkçe/İngilizce.
- Son siparişle birlikte ürün görseli de saklanıyor (eski kayıtlarda görsel yok → baş harf).
- **TEST İÇİN GEÇİCİ:** `lib/tableWelcome.ts` içinde `MIN_AGE = 0` (sipariş sonrası hemen çıkar). Denemeler bitince `3 * 60 * 60 * 1000` (3 saat) geri yazılacak — BEKLEYEN İŞ.
- Dosyalar: yeni `components/public/sahne/SahneWelcomeBack.tsx`, `sahne-welcome-back.css`; `lib/tableWelcome.ts`, `pages/public/PublicMenuPage.tsx`, `pages/public/PublicWelcomePage.tsx`, `components/public/sahne/SahneWelcome.tsx`, `sahne.css`, `components/public/sofra/types.ts`.
- Doğrulama: tsc, vite build; Playwright (sahte sunucu, 320/375/820/1440px): karşılamada not/hap yok; menüde not 0,8 sn'de yok, sonra çıkıyor; tek ve iki ürün, görselli/görselsiz, TR/EN; "Yine aynısı" → /menu/product/11; aynı sekmede tekrar açınca çıkmıyor; "Yeni bir şey" ve Escape kapatıyor; not alt menüyle çakışmıyor; yatay taşma yok. Fiziksel telefonda denenmedi.

## 2026-12-12 — "Sizi hatırladık" için Tema Ayarları anahtarı, Test et ve süre geri geldi
- Süre geri geldi: `lib/tableWelcome.ts` `MIN_AGE = 3 saat` (önceki kayıttaki bekleyen iş kapandı).
- Tema Ayarları › menü seçeneklerine "Sizi hatırladık" satırı: aç/kapa anahtarı (Kaydet ile yayınlanır; `SofraConfig.welcomeBackEnabled`, varsayılan açık, eski kayıtlarda açık sayılır), "Test et" düğmesi ve "Nasıl çalışır?" bilgi düğmesi (üzerine gelince/odaklanınca, dokunmatikte dokununca açılır; Escape/dışarı dokununca kapanır).
- Test et: menüyü yeni sekmede `/menu/home?masa=admin&grup=onizleme&wbtest=1` ile açar; not süre beklemeden ve ayar kapalı olsa da bir kez gösterilir. Bu cihazda sipariş yoksa menüdeki ilk öne çıkan ürünle örnek not çıkar. Aynı sekmede yenilenince tekrar çıkmaz.
- Dosyalar: `backend/src/lib/sofra-config.ts`, `frontend/src/lib/tableWelcome.ts`, `components/public/sahne/SahneWelcomeBack.tsx`, `pages/public/PublicMenuPage.tsx`, `pages/admin/SofraThemePage.tsx`, `pages/admin/sofra-editor.css`.
- Doğrulama: backend ve frontend tsc, vite build, `theme-settings` ve `sofra-config` testleri; Playwright (sahte sunucu): 1 saatlik siparişte not yok, 4 saatlikte var, ayar kapalıyken yok; Test et sekmesinde sipariş yokken örnek ürünle var, yenileyince yok; ayar kapalı + 5 dk'lık siparişte test sekmesinde var. Admin (375/1440): anahtar çalışıyor, bilgi baloncuğu ekran içinde, Test et yeni sekmede notu gösteriyor; yatay taşma yok. Fiziksel telefonda denenmedi.

## 2026-12-12 — Dijital damga kartı ("10 kahveye 1 bedava")
- Admin › Müşteriler › Puan Ödülleri › Yeni ödül: 5. tür **Damga**. Ürün ya da grup seçilir, "kaç adette 1 hediye" (2–50) yazılır; şablonlar "10 alana 1 bedava", "5 alana 1 bedava". Puan maliyeti yok (`pointsCost: 0`, `stampGoal`). Kural listesinde "10 damga" diye görünür; pasifleştir/düzenle mevcut akışla.
- Damga basılması: giriş yapmış müşterinin siparişi `X-Customer-Token` başlığıyla gelir, sunucu doğrularsa `orderJson.customerId` yazılır. Sipariş **onaylandığında** (panelde okundu / garson "Hallettim") eşleşen ürün adedi kadar damga basılır. Aynı sipariş iki kez sayılmaz; misafir siparişi ve admin önizleme masası sayılmaz. Hata olursa onay bozulmaz.
- Damgalar müşteri hesap hareketlerine `kind: 'stamp'` (+adet / hediye kullanınca −hedef, `metaJson.ruleId`) olarak yazılır; kart durumu bunların toplamı. Veritabanı şeması değişmedi; "Geri al" damgayı da geri alır. Hareket geçmişinde "Damga · +2 damga / Hediye".
- Admin müşteri detayı (kodla açılır): "Damga kartları" bölümü; ilerleme, "+1 damga" (elle) ve "Hediyeyi kullan" (yalnız hazırken).
- Müşteri › Avantajlar (yalnız giriş yapan): krem kafe kartı; mürekkep damgalar (hafif eğik), son kutu altın hediye, yeni gelen damgalar basılarak animasyonla gelir (son görülen sayı cihazda), dolunca "Hediyen hazır! Garsona kodunu göster" şeridi ve parıltı. TR/EN. Hareket azaltmaya uyar.
- Dosyalar: yeni `backend/src/lib/stamp-cards.ts`, `backend/tests/stamp-cards.test.mjs` (`npm run test:stamps`), `frontend/src/lib/stampCards.ts`, `components/public/StampCards.tsx`, `stamp-cards.css`; `backend/src/lib/customer-admin.ts`, `routes/public-menu.ts`, `routes/table-requests.ts`, `routes/garson.ts`, `routes/customers.ts` (GET detayda `stampCards`, POST `/:id/stamps`), `routes/customer-auth.ts` (GET `/stamps`), `backend/package.json`; `frontend/src/components/public/MenuCustomerProfileModal.tsx`, `siparis/SiparisCartSheet.tsx`, `pages/admin/CustomersPage.tsx`, `admin-customers.css`.
- Doğrulama: backend/frontend tsc, vite build; yeni damga testi (kural okuma, oturum, onayda damga, çift sayım yok, misafir/önizleme hariç, hediye kullan, elle damga, geri al) ve garson, sefim, menu-assistant-reviews, customer-contact, service-request testleri geçti. Playwright (sahte sunucu): Avantajlar 320/375/1280 (iki kart, yeni damga animasyonu, hazır şerit, taşma yok); admin 375/1440 (Damga sekmesi, önizleme, kayıt `stamp/10/ürün`, detayda +1 damga ve hediye kullan istekleri). Gerçek sunucuda uçtan uca sipariş→onay→damga ve fiziksel telefonda denenmedi.

## 2026-12-12 — Damga kartı tasarımı müşteri penceresine uyarlandı
- Krem kafe kartı koyu turkuaz profil penceresiyle uyumsuzdu. Kart artık pencerenin `--ca-*` renklerini kullanıyor (Özel indirim/Borç kutularıyla aynı zemin, çerçeve, köşe; açık temada da uyumlu). Basılı damga: puan kartıyla aynı turkuaz geçiş, içinde sarı yıldız; hediye kutusu sarı. Kutular sabit boyutta, sola dizili (3 damgalı kartta açılıp dağılmıyor; 12'den fazla damgada küçülür).
- Dosyalar: `frontend/src/components/public/stamp-cards.css`, `StampCards.tsx`.
- Doğrulama: tsc, vite build; Playwright (sahte sunucu) 320/375/1280: 3, 10 ve 6 damgalı kartlar, yeni damga animasyonu, hazır şerit; taşma yok. Fiziksel telefonda denenmedi.

## 2026-12-14 — Damga: onaylanmadan kapatılan masadaki siparişler de sayılır
- Sorun: garson masayı "Kapat" ile kapatınca masanın onaylanmamış siparişleri toplu "okundu" yapılıyor, damga basılmıyordu (müşteri damgasını kaybediyordu).
- Düzeltme: `routes/garson.ts` /close — kapanıştan önce bekleyen sipariş kayıtları toplanır, işlem bitince her biri için `awardStampsForRequest` çalışır (çift sayım koruması aynı).
- Doğrulama: backend tsc; garson-board, garson-code, table-presence, table-people, stamp-cards, sefim-orders testleri geçti. Masa kapatma uç noktasını kapsayan otomatik test yok; gerçek sunucuda denenmedi.
- Bekleyen (önceki kayıtlardan): kampanya ürün seçme penceresinde alttaki menü düğmesi ve mikrofon Kaydet'in üstüne biniyor; bugünkü özellikler fiziksel telefonda / gerçek sunucuda uçtan uca denenmedi.

## 2026-12-16 — Harici lisans doğrulaması (lic.guzelteknoloji.com)
- Kararlar (kullanıcıyla): lisans geçersizken yönetim paneli, garson uygulaması ve Şefim köprüsü kilitlenir; müşteri QR menüsünde yalnızca "Hizmet geçici olarak kullanılamıyor" yazısı çıkar (anahtar kutusu yok); anahtar girişi yalnızca yönetim/giriş adreslerinde. Dış müşteri kurulumlarında yalnızca Mod B (x-api-key); Mod A (hesap) kodda var, sadece kendi sunucumuzda geçici. Önbellek 60 sn. İlk deploy `LICENSE_ENABLED=false`; yazılmazsa production'da açık.
- Backend: yeni `lib/license.ts` (iki mod, 60 sn önbellek + eş zamanlı kontrolleri tek isteğe birleştirme + süresi dolanı arka planda yenileme; 24 sa tolerans yalnızca "lic'e ulaşılamadı" durumunda, son geçerli kontrol zamanı `ayarlar` tablosunda `license_state` olarak da saklanır, restart toleransı sıfırlamaz; lic açıkça reddederse tolerans kaydı silinir; tarih karşılaştırması Europe/Istanbul; alan adı LICENSE_DOMAIN yoksa CORS_ORIGIN'in ilk adresi). Anahtar `license_expected_key` (ilk restoranın ayarı; DB > .env). Migration yok.
- Uçlar: `/api` altında koruma (yalnızca `/api/health` ve `/api/public/*` açık) → 403 `{code:'LICENSE_INVALID'}`. `GET /api/public/license` (güvenli özet; denetim kapalıyken lic'e gitmez), `POST /api/public/license/activate` (10 dk/10 deneme; yalnızca lisans geçersizken), `GET/PUT /api/admin/license/info` (yalnızca admin rolü). Yeni anahtar her yerde önce lic'te doğrulanır; geçersiz/doğrulanamayan anahtar kaydedilmez, mevcut lisans bozulmaz. Anahtar/şifre/API anahtarı hiçbir yanıtta dönmez.
- Frontend: `components/LicenseGate.tsx` (+css) tüm rotaları sarar; açılışta durum en fazla 3 sn beklenir, sonra her fetch'te 403 LICENSE_INVALID görülürse anında kilitlenir; kilitliyken dakikada bir ve pencereye dönünce yeniden bakar, düzelirse kendiliğinden açılır. Aktivasyondan sonra /login'e gider (açık oturum varsa doğrudan panel). Lisans kilidinde admin ve müşteri oturumları silinmez (`AuthContext`, `CustomerAuthContext`). Ayarlar › Bağlantılar › Lisans ve Destek: eski `licenseExpiresAt` gösterimi yerine `components/admin/LicensePanel.tsx` (rozet Çalışıyor/Geçici çalışıyor/Geçersiz/Kapalı, firma, ürün/paket, alan adı, başlangıç, kalan süre/bitiş, son kontrol, kayıtlı anahtarın son 4 hanesi; "Kaydet ve Doğrula", sonuç toast). Panel yalnızca admin rolüne görünür; denetim kapalıyken de anahtar denenip kaydedilebilir (ilk kurulum testi için).
- Dosyalar: yeni `backend/src/lib/license.ts`, `backend/src/routes/license.ts`, `backend/tests/license.test.mjs` (`npm run test:license`), `frontend/src/components/LicenseGate.tsx`, `license-gate.css`, `components/admin/LicensePanel.tsx`; `backend/src/app.ts`, `backend/.env.example`, `backend/package.json`, `frontend/src/App.tsx`, `lib/license.ts`, `contexts/AuthContext.tsx`, `contexts/CustomerAuthContext.tsx`, `pages/admin/SettingsPage.tsx`, `admin-settings.css`.
- Doğrulama: backend/frontend tsc, vite build; yeni lisans testi (sahte lic: iki mod, 401'de bir kez yeniden giriş, önbellek/birleştirme/arka plan yenileme, tolerans + restart + 24 sa sonrası kilit, lic reddinden sonra tolerans yok, saat oynamasına karşı koruma, İstanbul tarihi, bitiş/başlangıç/pasif/süresiz, doğrula→kaydet, admin/personel yetkisi, aktivasyon yalnız geçersizken, kapalıyken engel yok, deneme sınırı) ve diğer tüm backend testleri geçti; `menu-recommendations` testi bu işten bağımsız olarak zaten kırık (3 Aralık'tan beri değişmemiş dosya). Playwright (sahte sunucu) 320/375/1440 + koyu tema: müşteri/garson/admin kilit ekranları, anahtar kutusu yalnız adminde, oturumlar korunuyor, yanlış/boş anahtar hatası, doğru anahtarla panele geçiş, açıkken 403 gelince anında kilit ve düzelince açılma, Ayarlar paneli (Çalışıyor/Kapalı, yanlış/doğru anahtar toast); yatay taşma yok. Gerçek lic sunucusuyla, gerçek sunucuda ve fiziksel telefonda denenmedi.
- Bekleyen: sunucu `.env`'ine LICENSE_* değerlerinin girilmesi (kullanıcı), `LICENSE_ENABLED=false` ile deploy → panelde anahtar doğrulama → `true`. Sunucu nginx arkasındaysa aktivasyon deneme sınırı tüm istemciler için ortak sayılır (Express `trust proxy` kapalı, bilerek değiştirilmedi). Şefim Runner'ın 403 LICENSE_INVALID yanıtında nasıl davrandığı denenmedi.

## 2026-12-16 — Lisans Mod A: token kesilmesi düzeltildi
- Sorun (kullanıcı buldu): `loginAccount` lic'in JWT'sini ekran metni yardımcısı `text()` ile okuyordu; bu 160 karakterde kesiyor. ~238 karakterlik token yarım gidiyor, `/api/lisanslar` 401 dönüyor, panelde "Lisans sunucusu bu sunucunun erişim bilgilerini kabul etmedi" çıkıyordu.
- Düzeltme: token kesilmeden okunuyor (`typeof r.body.token === 'string' ? trim : null`). Test, gerçek boyda (~226 karakter) token ile güncellendi ve Authorization başlığında tam token gönderildiğini doğruluyor.
- Doğrulama: `npm run test:license`, backend tsc. Gerçek lic ile denenmedi.

## 2026-12-17 — Lisans: durdur / askıya al / iptal / süre / başlangıç durumları
- Sebep kodları büyük harfe geçti ve ayrıntılandı: OK, GRACE, DISABLED, NOT_CONFIGURED (anahtar yok), MISCONFIGURED (.env eksik; ek kod), API_KEY_INVALID, KEY_MISMATCH, NO_ACTIVE_LICENSE, PAUSED, SUSPENDED, CANCELLED, EXPIRED, NOT_STARTED, SERVICE_DISABLED, SERVER_UNREACHABLE. Türkçe mesajlar istenen metinlerle.
- Backend (`lib/license.ts`): durum adları normalize edilir (Askıda/askida, suresi_dolmus/suresi-dolmus). Mod A'da kayıtlar durumla elenmez: önce alan adı (+ürün/paket) eşleşenler, anahtarı tutan kayıt önceliklidir; aynı anahtarla aktif kayıt varsa geçerli, yoksa geçici durumlar (durduruldu/askıda) iptal ve süre dolmasından önce gösterilir. Anahtar tutmuyorsa KEY_MISMATCH (bilgi kartı dönmez). Mod B'de lic erişim vermese bile lisans kaydı dönerse durumu ve firma/ürün/paket/alan adı/tarih bilgisi döner; kayıt yoksa genel `durum` alanına bakılır. Geçersiz durumda da bilgi kartı alanları public özette döner. `GET /api/public/license?refresh=1` (ve admin `/info?refresh=1`): önbelleği beklemeden yeniden sorar, en fazla 10 sn'de bir.
- Frontend (`LicenseGate.tsx`, `license-gate.css`): yönetici kilidinde duruma göre ikon, renk, rozet, başlık, açıklama ve bilgi kartı. PAUSED (amber, CirclePause) ve SUSPENDED (turuncu, Clock): anahtar kutusu gizli, "Durumu Kontrol Et" + "Farklı bir lisans anahtarı gir" bağlantısı. NOT_STARTED (mavi, CalendarClock): başlangıç tarihi vurgulu, yalnızca kontrol. SERVER_UNREACHABLE (WifiOff) / SERVICE_DISABLED / API_KEY_INVALID / MISCONFIGURED (ShieldAlert): yalnızca kontrol. EXPIRED (bitiş vurgulu), CANCELLED, KEY_MISMATCH, NOT_CONFIGURED, NO_ACTIVE_LICENSE: anahtar kutusu doğrudan açık. "Durum değişmedi" bilgisi; lisans açılınca ekran kendiliğinden kapanır. Yönetici ve garson kilidi artık uygulama temasını (`data-theme`) izler; müşteri uyarısı değişmedi (cihaz temasını izler, rozet/bilgi/kutu yok).
- Doğrulama: backend/frontend tsc, vite build; lisans testi (Mod A/B'de PAUSED, SUSPENDED, CANCELLED/silindi, EXPIRED durum+tarih, NOT_STARTED, öncelik sırası, anahtar önceliği, normalize, geçersizde bilgi kartı, zorla yenileme 10 sn sınırı) geçti. Playwright (sahte sunucu) 12 durum 375px, koyu tema, 1440px ve müşteri ekranı 320px açık/koyu; Kontrol Et → not, bağlantı → anahtar formu, durum değişince yeni görünüm, lisans açılınca kilit kalkıyor; taşma yok. Gerçek lic ile (gerçek `durum` değerleri) ve fiziksel telefonda denenmedi.

## 2026-12-18 — Lisans şablon özellikleri: kullanıcı sayısı, demo süresi, güvenlik
- Kural: bu üç özellik yalnızca lic'teki şablonda/lisansta açıkça tanımlıysa uygulanır; tanımlı değilse akış önceki gibidir (sınırsız kullanıcı, 24 sa tolerans, IP serbest, demo bandı yok).
- Backend: yeni `lib/license-features.ts` (özellik listesini ayrıştırma, kuralları uygulama). Mod A'da `sablon_id` ile `GET /api/sablonlar` okunur (5 dk RAM önbelleği; hata olursa son başarılı liste veya boş liste, lisans bozulmaz). Mod B'de `lisans.ozellikler` veya `lisans.moduller.sablon_verileri`. Özellikler `license_state` içinde de saklanır (restart sonrası tolerans süresi korunur).
  - `kullanici_sayisi`: şablonda yoksa lic'in varsayılan 1'i uygulanmaz. Sınır = kullanici_sayisi + ek_kullanici (şablon üst sınırını geçemez) veya şablon üst sınırı. Yeni aktif personel, pasiften aktife alma (PUT/toggle) ve AI asistanla kullanıcı ekleme sınırdaysa 403 `LICENSE_USER_LIMIT_REACHED`. Mevcut girişler engellenmez; aktif kullanıcılar kurulum genelinde sayılır.
  - `demo_suresi`: demo lisansta yalnızca yönetim panelinde üstte kapatılabilir "Demo Lisans — X gün kaldı" bandı (≤3 gün kırmızı; kapatma oturum boyunca saklanır). Müşteri ve garson ekranında yok.
  - `guvenlik`: çevrimiçi doğrulama + periyot tanımlıysa lic'e ulaşılamadığında tolerans = gün × 24 sa (en fazla 365 gün; 0 = tolerans yok). IP kısıtlaması açık ve `ip_adresi` doluysa panel/garson/Şefim API'leri başka IP'den 403 IP_NOT_ALLOWED; müşteri API'leri (`/menu`, `/customer`, `/map-tiles`) ve menü ekranı muaf; 127.0.0.1 ve ::1 her zaman serbest. İzinli IP listesi public yanıtta dönmez. MAC kontrolü ve cihaz sayısı tarayıcı uygulamasında uygulanamaz; yalnızca bilgi olarak gösterilir.
- `app.ts`: `trust proxy` artık `loopback` (veya `TRUST_PROXY` değeri). Nginx arkasında `req.ip` gerçek istemci IP'si olur; dışarıdan sahte X-Forwarded-For yazılamaz. Yan etki: mevcut istek sınırlayıcılar artık istemci başına sayar (önceki kayıttaki "ortak sayılır" notu artık geçerli değil).
- Frontend: kilit ekranına IP_NOT_ALLOWED görünümü (ShieldAlert, "IP Erişim Kısıtlaması", anahtar kutusu yok, yalnızca "Durumu Kontrol Et"); durum isteği `scope=menu|panel` gönderir. Ayarlar › Lisans panelinde yalnızca tanımlıysa "Kullanıcı Limiti" (aktif / sınır), "Lisans Türü" (Demo · X gün kaldı), "Güvenlik Politikası" satırları.
- Dosyalar: yeni `backend/src/lib/license-features.ts`, `backend/tests/license-features.test.mjs`; `backend/src/lib/license.ts`, `routes/license.ts`, `routes/users.ts`, `routes/ai-assistant.ts`, `app.ts`, `package.json`; `frontend/src/lib/license.ts`, `components/LicenseGate.tsx`, `license-gate.css`, `components/admin/LicensePanel.tsx`.
- Doğrulama: backend/frontend tsc, vite build; `license.test.mjs` (özelliksiz akış değişmedi) ve yeni `license-features.test.mjs` (kurallar, Mod A şablon önbelleği/hata toleransı, Mod B iki alan, dinamik tolerans 3 gün/0/varsayılan, IP engeli + müşteri muafiyeti + loopback + sahte XFF, kullanıcı sınırı POST/PUT/toggle, denetim kapalıyken etkisiz) geçti; diğer backend testleri geçti (`menu-recommendations` önceden de kırık). Playwright (sahte sunucu) 375/1440, açık/koyu: demo bandı yalnız yönetimde, kapatılınca gizli, özelliksizken yok; IP kilidi ekranı, müşteri menüsü açık; panel satırları yalnız tanımlıyken; taşma yok.
- Doğrulanmayan / bekleyen: gerçek lic yanıt biçimleri (`ozellikler`, `/api/sablonlar` alan adları) sahte verilerle varsayıldı. `ip_adresi` alanının istemci IP'leri mi yoksa sunucunun IP'si mi olduğu lic tarafında netleştirilmeli; sunucu IP'siyse IP kısıtlaması açık lisansta panel kilitlenir. Fiziksel telefonda ve gerçek sunucuda denenmedi.
