# Şefim'de QR masa çağrıları

Runner 1.3.3 ve sonrası, QR menüdeki açık masa çağrılarını Şefim'in okuduğu SQL tablosuna yazar. Garson ve nargile için 1, hesap için 2 kullanılır. Hesap ve garson/nargile aynı anda açıksa hesap görünür. Hesap kapanınca diğer çağrı açıksa durum tekrar 1 olur. Son çağrı kapanınca durum 0 olur. Sepet siparişi ve vale bu tabloya gönderilmez.

## SQL Server ve Şefim kurulumu

Aşağıdaki örnek Runner'a ayrılmış bir veritabanı oluşturur. Runner bu tablonun tüm çağrı durumlarını QR menüye göre eşitler. Fiziksel çağrı butonlarının tablosu varsa, onun üzerine çalıştırmayın. Şefim'de aynı anda fiziksel ve QR çağrılarını göstermek için iki kaynağı birleştiren ayrı bir okuma düzeni gerekir.

SQL Server yöneticisi, SSMS ile bir kez çalıştırır:

```sql
IF DB_ID(N'QR_SYSCALL') IS NULL
    CREATE DATABASE QR_SYSCALL;
GO
USE QR_SYSCALL;
GO
IF OBJECT_ID(N'dbo.TBLSYSCALONLINE', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TBLSYSCALONLINE (
        MASANO nvarchar(20) NOT NULL PRIMARY KEY,
        STATUS int NOT NULL CHECK (STATUS IN (0, 1, 2))
    );
END;
```

- Şefim'de `Feature.CallWaiterTable` değeri `QR_SYSCALL.dbo.TBLSYSCALONLINE`.
- Şefim'de `Feature.CallWaiterTableConnection` değeri bu SQL veritabanına bağlanan bağlantı metni. Şefim hesabına tabloyu okuma izni yeterli.
- Runner'ın çalıştığı Windows hesabında `%LOCALAPPDATA%\Runner\syscall-connectionstring.txt` dosyasına, `Initial Catalog=QR_SYSCALL` içeren SQL bağlantı metnini koyun. Bu hesabın tabloda SELECT, INSERT ve UPDATE yetkisi gerekir. Bağlantı bilgisi Runner bilgisayarında kalır. Örnek, Windows kimlik doğrulaması ile `Server=SUNUCU;Initial Catalog=QR_SYSCALL;Integrated Security=True;`.
- QR masa kodu tekil olmalı ve Şefim'in beklediği kodla eşleşmeli. Örneğin Bahçe grubunda önek b, masa 1 ise kod b-1. QR masa gruplarında tanımlı olmayan veya iki grupta aynı olan kodlar gönderilmez.
- Runner sayfasında Ayarlar > Masa çağrılarını Şefim’de göster anahtarını açıp ayarları kaydedin. Anahtar varsayılan olarak kapalıdır.

## Kasa kontrolü

Bir QR masasında önce Garson Çağır, sonra Hesap İste. Aşağıdaki sorguyla 1 -> 2 durumunu izleyin. Hesabı Hallettim ile kapatınca 1, garsonu da kapatınca 0 görünmeli.

```sql
SELECT MASANO, STATUS
FROM QR_SYSCALL.dbo.TBLSYSCALONLINE
WHERE MASANO = N'b-1';
```

Runner yaklaşık 5 saniyede bir eşitler. Bağlantı kesilirse son durum SQL'de kalır ve Runner yeniden bağlandığında düzelir. Aktarım sonlandırılacaksa önce panelde çağrı aktarımını kapatıp Runner'ın tabloyu 0'a çekmesini bekleyin.

### Salon 2 rengi değişmiyorsa

1. Garson ekranında çağrının açık olduğunu ve QR grubunda Salon 2 için kullanılan masa kodunu kontrol edin. Salon 2 görünen masa adı olabilir. SQL örneğindeki b-1 yerine gerçek kodu yazın.
2. %LOCALAPPDATA%\Runner\gunluk.txt dosyasında masa çağrı kaydına bakın. Runner 1.3.5, ayar açıkken eksik bağlantı dosyasını ve SQL hata numarasını günlüğe yazar.
3. Tabloda doğru kod STATUS = 1 alıyor ama renk değişmiyorsa, Şefim tarafında okunan tabloyu, bağlantıyı ve gerçek masa kodunu karşılaştırın. Ayar değiştiyse Şefim'i yeniden açarak deneyin.
