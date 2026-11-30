# Sipariş yönü: QR menü → Vega Şefim (plan)

Durum: **sunucu, Çırak 1.2.0 ve panel yazıldı (2026-11-30). Kalan: şirket bilgisayarında gerçek deneme, garson ekranında durum bilgisi.** Şirket bilgisayarında elle yazma denemesi 2026-11-30'da başarılı oldu.

## Amaç
QR menüden gelen sipariş, restoran isterse Şefim'e kendiliğinden düşsün; garson ikinci kez elle girmesin. Ayar kapalıysa şimdiki gibi hiçbir şey yazılmaz.

## Kullanıcı kararları (2026-11-30)
1. **İsteğe bağlı.** Ayar panelde açılıp kapatılır, varsayılan değeri kapalıdır.
2. **İki seçenek var:**
   - **Masaya:** QR'daki "Salon 5" Şefim'de `S-5` adisyonuna düşer.
   - **Ayrı:** sipariş Şefim'de ayrı bir "QR" masasına ya da salonuna düşer.
3. **Mutfak fişi bir ayardır.** Önerilen değer açıktır.
4. **Masada açık adisyon varsa** sipariş ona eklenir, yoksa yeni adisyon açılır.

## Sahada doğrulananlar
- **Şefim deneme yazması (2026-11-30, S-20):** S-20 doluya döndü. Üstünde 100,00 ve "QR MENU" görünüyor; 1 Keşkül ve 1 Sütlaç 50'şer liradan girildi.
- **Mutfak fişi:** deneme yazmasında çıkıp çıkmadığı henüz kontrol edilmedi.
- **Hesap kapatma ve iptal:** deneme kaydında henüz denenmedi.

## Şefim tabloları ve yazma tarifi
Bütün adımlar tek işlemde yapılır (`SET XACT_ABORT ON; BEGIN TRAN … COMMIT`). Hata çıkarsa her şey geri alınır.

1. **Tekrar kontrolü.** `Bill.ExtOrderNo = 'QR-<siparişId>'` zaten varsa hiçbir şey yazılmaz ve "zaten yazıldı" döner.
2. **Açık adisyonu bul.** `BillHeader WITH (UPDLOCK, HOLDLOCK)` içinde şu koşullarla aranır: `TableNumber = @masa`, `BillState = 0` (açık), `BillType = 0` (masa). Birden fazla varsa en yüksek Id alınır.
3. **Adisyon yoksa yenisini aç.** `INSERT BillHeader(BillState 0, BillType 0, TableNumber, Persons 0, Fisno 'no-cashreg', DailyBillNumber = bugünün en büyüğü + 1, Aktarildi 0, IsSynced 0, BeginTime GETDATE())`.
4. **Sipariş turu ekle.** `INSERT OrderHeader(Date GETDATE(), UserName 'QR MENÜ', Aktarildi 0, IsSynced 0)` → `@o`.
5. **Her ürün için bir `Bill` satırı ekle:**
   - **Ürün:** `ProductName`, `ProductId`, `Choice1Id`/`Choice2Id` (yoksa -1).
   - **Seçenekler:** `Options` metin olarak, `"A| B| C"` biçiminde.
   - **Fiyat ve adet:** `Price` birim fiyattır, `OriginalPrice = Price`; `Quantity`.
   - **Not ve bağlantılar:** `Comment` müşteri notudur; `HeaderId` ve `OrderId` adisyona ve sipariş turuna bağlar.
   - **Sabit değerler:** `OrderState 0`, `isReady 0`, `isSee 0`, `ReadyDate GETDATE()`, `ExtOrderNo 'QR-…'`. Diğer bayraklar 0'dır.
6. **Mutfak fişi (ayar açıksa).** `INSERT PrintJob(BillHeaderId 0, OrderHeaderId @o, JobType 1, UserName, BillId 0, Discount 0, ComputerName 'KASA', Data '', Status 0, DateCreated GETDATE(), Aktarildi 0, IsSynced 0)`. `ComputerName` ayardan gelir; varsayılan olarak son `PrintJob`'daki değer kullanılır.
7. `COMMIT`.

Notlar:
- Tetikleyiciler (`tg_DelectedBill`, `tg_DelectedBillHeader`) yalnızca silmede çalışır; ekleme yaparken etkilenmeyiz.
- Gün sonu saati 00:00'dır. `DailyBillNumber` her gün sıfırlanır.
- Masa adları `TableGroups` öneklerinden gelir: BAHÇE `B-` (24), SALON `S-` (20), PAKET, VIP (PATRON, MÜZİSYEN), JOKER.
- Restorana Şefim'de "QR MENÜ" adında bir kullanıcı (garson) açmasını önereceğiz. Raporlarda daha düzgün görünür.

## QR menüde siparişin yaşadığı yer (kod incelemesi)
- **Müşterinin gönderdiği sipariş:** `TableServiceRequest` tablosuna (`masa_cagrilari`) `orderJson` alanıyla yazılır. Bunu yapan kod `routes/public-menu.ts` ~1379–1590, garson ekranında gösteren kod `lib/garson-board.ts`.
- **Masanın açık hesabı:** `TableFloorSession.ordersJson` içinde tutulur. Satır biçimi `{id, productId, name, qty, price, createdAt, source}`; `routes/table-floor.ts` ve `routes/garson.ts` kullanır.
- **Sonraki adım:** "garson onayı" anının hangi işlem olduğu netleştirilecek (garson çağrısını okundu yapmak mı, siparişi masaya eklemek mi). Kuyruk bu ana bağlanacak.

## Yapılacaklar
### Sunucu (qr-menu/backend)
- [ ] `SefimLink.settings` içine `orders` ayarı eklenir. Alanları:
  - `enabled`;
  - `target: 'table' | 'separate'`, ayrı seçilirse `separateTable` (masa adı);
  - `when: 'approved' | 'instant'` (varsayılan: garson onayından sonra);
  - `print` (mutfak fişi), `computerName`;
  - `tableMap`: QR masası → Şefim masa adı. Örnek kural: "Salon 5" → `S-5`.
- [ ] Bekleyen siparişler kuyruğu ve durum takibi tutulur (yeni tablo ya da Order alanları):
  - Durumlar: bekliyor, yazıldı, hata. Hata mesajı da saklanır.
  - Bir sipariş en fazla bir kez yazılabilir.
- [ ] Çırak'ın kullanacağı uçlar:
  - Bekleyen siparişleri verir. Ürünler `SefimMap` üzerinden Şefim `ProductId`'ye çevrilir, porsiyon ve seçenekler eşlenir.
  - Yazma sonucunu alır.
- [ ] Şefim'de karşılığı olmayan ürün varsa siparişin tamamı "elle girin" durumuna düşer; yarım sipariş yazılmaz.
- [ ] Testler: kuyruk, eşleme, tekrar koruması, ayar kapalıyken hiçbir şeyin gitmemesi.

### Çırak (../Cirak)
- [ ] `SefimWriter`: tarifi parametreli SQL ile tek işlemde uygular, metni birleştirerek SQL kurmaz.
- [ ] Engine döngüsü bekleyen siparişleri çeker, yazar ve sonucu bildirir. Kısa aralıkla çalışır (birkaç saniye).
- [ ] Arayüzdeki Olaylar listesinde "Sipariş S-5'e düştü" görünür.
- [ ] Testler: sahte SQL'e karşı birim testleri ve uçtan uca test.
- [ ] Sürüm yükseltilir, `frontend/public/indir/Cirak.exe` güncellenir.

### Panel (Ayarlar → Bağlantılar → Vega Şefim)
- [ ] "Siparişleri Şefim'e gönder" anahtarı.
- [ ] Masaya / ayrı seçimi; garson onayından sonra / hemen seçimi; mutfak fişi anahtarı.
- [ ] Masa eşleştirmesi: önek kuralı ve gerekirse tek tek düzeltme.

### Garson ekranı
- [ ] Sipariş üzerinde "Şefim'e düştü ✓" ya da "Düşmedi, elle girin" bilgisi.

### Doğrulama
- [ ] Yerel testler.
- [ ] Şirket bilgisayarında yedek alındıktan sonra gerçek deneme: masaya, ayrı, açık adisyona ekleme, mutfak fişi, hesap kapatma.

## Güvenlik
- Çırak yalnızca kendi bağlı restoranının siparişlerini alabilir (jeton).
- SQL'de parametre kullanılır. Şifreler koda ve kayıtlara yazılmaz.
- Gerçek restoranda açmadan önce şirket bilgisayarında denenir ve yedek alınır.

## Sunucu kısmı (yapıldı, 2026-11-30)
- **Ayarlar:** `SefimSettings.orders` alanı eklendi (`sefim-sync.ts` → `normalizeOrderSettings`). Varsayılan değeri kapalıdır. Yalnızca sipariş ayarı değişirse `settingsVer` artmaz, yani menü görüntüsü yeniden istenmez.
- **Kuyruk tablosu:** `SefimOrder` (`sefim_siparisler`) tablosu eklendi. Durumları: held, pending, sent, failed, cancelled. Şema değiştiği için deploy'da `npm run setup` çalıştırılmalı.
- **Kuyruk kodu:** `lib/sefim-orders.ts` içinde. Şunları yapar:
  - Masa adını bulur (`sefimTableFor`).
  - Porsiyon ve seçenekleri eşler (`matchChoices`): sepetteki "Ürün (Büyük, Acılı)" yazısından Şefim'deki Choice1/Choice2 numaraları çıkarılır, kalan seçimler seçenek metni olur.
  - Sipariş satırlarını Şefim satırlarına çevirir (`buildLines`). Şefim'de karşılığı olmayan ürün varsa siparişin tamamı "failed" olur, yarım yazılmaz.
  - Kuyruğa alır (`queueSefimOrder`).
  - Çırak'a verir (`bridgeOrders`). 20 dakikadan uzun bekleyen sipariş Şefim'e geç düşmesin diye "failed" olur.
  - Çırak'ın bildirdiği sonucu işler (`reportOrder`). Geçici hatada en fazla 5 deneme yapılır.
  - Panel işlemlerini yapar (`orderAction`): tekrar dene ya da kapat.
- **Siparişin kuyruğa girdiği yerler:**
  - Müşteri sipariş verince (`public-menu.ts` table-request) "held" olarak girer; "hemen gönder" seçiliyse doğrudan "pending" olur.
  - Garson "Hallettim" deyince (`garson.ts /resolve`) ya da panelde çağrı okundu yapılınca (`table-requests.ts PATCH /:id/read`) "pending" olur.
  - Garsonun ya da yöneticinin eklediği siparişler (`source: 'admin'`) kuyruğa girmez.
- **Uçlar:**
  - Çırak için: `GET /api/sefim/orders`, `POST /api/sefim/orders/result {id, ok, billId?, error?, retry?}`. `push` cevabındaki `config.orders` alanı Çırak'a siparişleri yoklaması gerekip gerekmediğini söyler.
  - Panel için: `GET /api/admin/sefim/orders`, `POST /api/admin/sefim/orders/:id {action: retry|dismiss}`.
- **Bilinen sınır:** Masa garson ekranından onaylanmadan kapatılırsa "held" durumundaki sipariş öyle kalır, Şefim'e gitmez. Bu bilerek böyle bırakıldı: masası kapanmış bir siparişin Şefim'de yeni bir adisyon açmasını istemiyoruz.
