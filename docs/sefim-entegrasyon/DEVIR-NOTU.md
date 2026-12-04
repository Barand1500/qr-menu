# Vega Şefim entegrasyonu: devir notu (2026-12-01)

Bu dosya, işi devralacak kişinin ya da yapay zekânın nereden devam edeceğini anlatır.

Önce şu belgeleri okuyun:
- `AGENTS.md`: proje çalışma kuralları.
- `CALISMA-GUNLUGU.md`: yapılan işlerin günlüğü.
- `docs/sefim-entegrasyon/YOL-HARITASI.md`: genel mimari.
- `docs/sefim-entegrasyon/SIPARIS-YONU.md`: siparişlerin Şefim'e yazılması.

## 1. Sistem nasıl kurulu?
- **qr-menu (bu depo):**
  - React + Vite yönetim paneli ve müşteri menüsü.
  - Express + Prisma + MySQL sunucu.
  - Deploy'da `npm run setup` çalışır (prisma db push).
- **Çırak (`../Cirak`, ayrı git deposu `Barand1500/cirak`):**
  - .NET Framework 4.8 ile yazılmış tek dosyalık exe. Restoran bilgisayarında çalışır.
  - Şefim'in SQL Server veritabanını (`sefim`) okur ve menüyü sunucuya gönderir: `POST /api/sefim/push`.
  - Sipariş yönü açıksa QR siparişlerini Şefim'e yazar: `GET /api/sefim/orders`, `POST /api/sefim/orders/result`.
  - Paneldeki indirme dosyası: `frontend/public/indir/Cirak.exe` (şu an 1.2.0).
- **Önemli dosyalar:**
  - `backend/src/lib/sefim-sync.ts`: saf kurallar. Görüntüyü çözme, ayarlar, ürün şekli, eşleme planı, masa grupları.
  - `backend/src/lib/sefim-link.ts`: veritabanı işleri, gönderimi alma, panel durumu.
  - `backend/src/lib/sefim-orders.ts`: sipariş kuyruğu.
  - `frontend/src/components/admin/SefimIntegration.tsx`: Ayarlar → Bağlantılar → Vega Şefim paneli.
  - Çırak tarafında: `src/SefimReader.cs` (yalnızca okur), `src/SefimWriter.cs` (siparişi yazan tek yer), `src/Engine.cs`.
- **Testler:**
  - qr-menu: `cd backend && npm run test:sefim`
  - Çırak: `dotnet build tests -c Release`, ardından `tests/bin/Release/net48/Cirak.Tests.exe` ve `node tests/e2e.mjs`

## 2. Biten ve doğrulanan işler
- **Menü eşitleme:** Şefim'deki ürünler, fiyatlar ve gruplar menüye geliyor. "Gelenler" karar paneli ve elle eşleştirme çalışıyor. Kullanıcı şirket bilgisayarında gerçek veriyle denedi.
- **Sipariş yönü:**
  - Sunucu kuyruğu, Çırak 1.2.0'daki yazıcı ve paneldeki sipariş ayarları yazıldı, testleri geçiyor.
  - Elle yapılan SQL yazma denemesi Şefim'de doğru göründü (S-20 masası, 100 ₺).
  - Çırak'ın koduyla gerçek Şefim'e yazma henüz denenmedi.
- **Masa grupları:** "Şefim'den gelsin / Mevcut dursun" ayarı yazıldı ve testleri geçiyor. Barkod sayfasında gerçek veriyle bakılmadı.
- **Ayraç ürünler:** Şefim kasa ekranındaki `<<<<` ve `>>>>` gibi sayfa düğmeleri artık menüye gelmiyor.
- **Kategorisiz seçenekler:** Bu seçenekler şimdilik geçici bir çözümle "Ekstralar" ve "Çıkarılsın" (-sız/-siz) olarak ikiye ayrılıyor. Bu çözüm sıradaki işte gözden geçirilecek.

## 3. SIRADAKİ İŞ: varyant ve seçenekleri Şefim ile aynı yapmak
### Şefim'in seçim yapısı (kullanıcının videosu, ekranlar ve sorgu sonuçlarından)
**1. Seviye Seçim (`Choice1`: Id, ProductId, Name, Price, Order)**
- Ürüne basınca bu sorulur. Örnek: Nescafe → Sade / Sütlü.

**2. Seviye Seçim (`Choice2`: Id, ProductId, Choice1Id, Name, Price, Order)**
- Seçilen 1. seviyeye bağlıdır; her 1. seviye seçeneğin kendi alt seçenekleri vardır. Örnek: Sütlü → Şekerli / Şekersiz.
- Pizza örneği:
  - Choice1 1044 "BOYUT" seçilince Choice2 olarak KÜÇÜK / ORTA / BÜYÜK gelir.
  - Choice1 1045 "TÜRÜ" seçilince Choice2 olarak KARIŞIK… gelir.
- Müşteri bir 1. seviye seçenek ve onun altından bir 2. seviye seçenek seçer.

**Seçenekler (`Options`: Id, Name, Price, Quantitative, ProductId, Category, Order)**
- Ürüne eklenen istekler.
- `Quantitative = 1` olan seçenekten birden fazla alınabilir; Bill'e `5xPEYNİR` diye yazılır.
- `Category` metin bir sütun; çoğu satırda boş.

**Seçenek kategorileri (`OptionCats`: Id, Name, ProductId, MinSelections, MaxSelections, Order)**
- Örnekler: "Gramaj" min 1 / max 1; "İstek", "MALZEMELER", "AROMA", "KURUYEMİŞ" max 99.
- **Kullanıcının notu:** max 99 pratikte "sınırsız" demek.
- **Belirsiz:** Options ile OptionCats arasındaki bağ henüz kesin değil. `Options.Category` kategori adını ya da Id'sini tutuyor olabilir. Kategorisi dolu bir ürünle doğrulanmalı (bkz. 3.4).

### Bill (satış satırı) kayıtlarından çıkan gerçekler
- **`ProductName`, seçilen seviyelerle birleşik yazılıyor:** `PİZZA.BOYUT.BÜYÜK`, `ERCAN.KARIŞIK.500GR`. Biçim: ürün adı + "." + 1. seviye + "." + 2. seviye. Seçim yoksa yalnızca ürün adı yazılıyor.
  → **Yapılacak:** Çırak yazıcısı (`SefimWriter`) ve sunucudaki `buildLines` şu an yalnızca ürün adını yazıyor. Seçim varsa bu biçimde yazmalı.
- **`Price` ve `OriginalPrice` son birim fiyattır** (seçimler ve seçenekler dahil). Örnekler:
  - RAMAZAN KLASİK TAVUK MENÜ 325 + GOBİT EKMEK 20 = 345.
  - Pizza ORTA 300; 1xPEYNİR ile 310, 5xPEYNİR ile 350 (peynir tanesi 10 ₺).
  - Pizza BÜYÜK 400.
- **`Options`:** seçilen seçenekler `"A| B| C"` biçiminde, miktarlı olanlar `"5xPEYNİR"` biçiminde yazılıyor.
- **`Choice1Id` / `Choice2Id`:** seçilenlerin Id'leri; seçim yoksa -1.

### Bizim menüde eksik olan
- Bizdeki seçenek grupları (`backend/src/lib/product-options.ts`, `frontend/src/lib/productOptions.ts`) üç türde: `single`, `multi` (miktarlı), `choice` (çoklu işaretleme).
- "Şu seçilince şu grup görünsün" (bağlı grup) desteği yok. Varyantlar sayfasındaki (`ProductVariantsLevels.tsx`) 1. ve 2. seviyeler birbirinden bağımsız.
- Bu yüzden şu anki `productShape` (`sefim-sync.ts`) Nescafe gibi ürünlerde hatalı sonuç veriyor:
  - Her 1. seviye seçenek için ayrı ve zorunlu bir grup açıyor.
  - Sade/Sütlü sorusu hiç sorulmuyor.

### Yapılacaklar (önerilen sıra)
1. **Bağlı grup alanı:**
   - `ProductOptionGroup`'a `showWhen?: string[]` eklenecek: bu seçenek Id'lerinden biri seçiliyse grup görünür.
   - Sunucudaki doğrulamada görünmeyen grup zorunlu sayılmayacak, ona seçim gönderilirse reddedilecek.
   - Ortak frontend yardımcıları (`frontend/src/lib/productOptions.ts`: sanitize, prune, fiyat önizleme) güncellenecek. Bütün temalar (`components/public/*/…ProductOptions.tsx`) bu yardımcıları kullanıyor; her temada gizleme ve gösterme kontrol edilmeli.
2. **`productShape` yeniden yazılacak:**
   - 1. seviye: tek seçimli, zorunlu bir grup. Fiyatlar ekleme (`add`) olarak.
   - Her 1. seviye seçeneğin altındakiler: `showWhen: [o 1. seviye seçenek]` olan, tek seçimli ve zorunlu bir grup.
   - Seçenekler: OptionCats'e göre gruplanacak (min/max; 99 = sınırsız). Quantitative olanlar `multi`, diğerleri `choice` olacak.
   - Kategorisiz seçenekler için geçici `splitLooseOptions` çözümü yeniden değerlendirilecek.
   - Şablon fiyatları (`ProductTemplatePrice`, c1/c2) korunacak.
3. **Sipariş yazımı:**
   - Seçilen seçenek Id'lerinden (`sf_c1_…`, `sf_c2_…`, `sf_o_…`) Choice1Id ve Choice2Id doğrudan alınacak. Şu an ad eşleştirmesiyle bulunuyor (`matchChoices`).
   - Bunun için müşteri siparişinde `selections` saklanmalı. Şu an yalnızca ad içindeki "(…)" kısmı tutuluyor (`public-menu.ts` table-request).
   - Bill'e yazılacaklar: `ProductName` birleşik biçimde, Options `"A| 2xB"` biçiminde, Price son birim fiyat.
4. **Doğrulama:** Şirket bilgisayarında, kategorisi dolu bir ürün ve iki seviyeli bir ürün (Nescafe ya da Pizza) ile kontrol edilecek. Sorgu yalnızca okuma yapmalı. Önceki sorgularda NESCAFE ve DONDURMA adıyla Choice1/Choice2 satırı çıkmadı; gerçek adlarını kullanıcıya sorun ya da `LIKE` ile arayın.

## 4. Bekleyen diğer işler
- **Sipariş yönünün gerçek denemesi:**
  - Önce yedek alın.
  - Çırak 1.2.0, "Hemen" ayarıyla denensin.
  - Mutfak fişi ve hesap kapatma kontrol edilsin.
- **Garson ekranı:** "Şefim'e düştü ✓ / düşmedi" bilgisi henüz yok.
- **Garson çağrısı → Şefim:** Şefim veritabanında çağrı tablosu bulunamadı (`CallLog` telefon arayan numara kaydı). Öneri: Çırak penceresinde sesli bildirim ya da kasa yazıcısına fiş. Kullanıcı "sonra" dedi.

## 5. Kurallar (özet)
- Kullanıcıyla Türkçe ve sade konuşun.
- Commit ve push'u kullanıcı yapar. Commit mesajlarına Co-Authored-By satırı eklemeyin.
- `SUNUCU-KOMUTLAR.txt` asla commit'e eklenmez.
- Şifreler (Şefim `sa` şifresi, `.env`) koda, günlüğe ya da notlara yazılmaz. PowerShell komutları bağlantı bilgisini `C:\VEGA\Sefim\connectionstring.txt` dosyasından okur.
- Şefim'e yazan her deneme yalnızca şirket bilgisayarında ve yedek alındıktan sonra yapılır. Keşif sorguları yalnızca okuma yapar.
- Her işin sonunda kullanıcıya şunlar verilir:
  - ne yapıldığı ve neden,
  - yapılan kontroller ve kalan sınırlar,
  - commit mesajı ve git komutları.
  - Ayrıca `CALISMA-GUNLUGU.md` dosyasına kayıt eklenir.
