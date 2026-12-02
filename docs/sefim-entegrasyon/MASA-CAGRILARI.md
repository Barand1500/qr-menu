# Şefim’de QR masa çağrıları

Runner 1.3.6, mevcut Şefim SQL sunucusunu ve oturum bilgilerini kullanarak `SYSCALL.dbo.TBLSYSCALONLINE` tablosuna yazar. Ek Runner bağlantı dosyası gerekmez.

- Şefim’de `Feature.CallWaiterTable` değeri `SYSCALL.dbo.TBLSYSCALONLINE` olmalı. `Feature.CallWaiterTableConnection`, Runner’ın bağlandığı aynı SQL sunucusunu ve SYSCALL veritabanını göstermeli.
- Runner’ın kullandığı mevcut SQL hesabına bu tabloda SELECT, INSERT ve UPDATE yetkileri gerekir. Tablo ve STATUS sütunu Vega kurulumunda bulunmalı.
- Panelde **Runner → Ayarlar → Masa çağrılarını Şefim’de göster** ayarını açıp kaydedin.

Garson ve nargile durum 1, hesap durum 2 yazar. QR hesabı ve garson çağrısı birlikte açıksa 2 görünür. Son QR çağrısı bitince Runner yazdığı durumu 0 yapar. Tabloda başka bir kaynağın açık durumunu gördüğünde onu korur. Fiziksel buton ve Runner aynı masaya aynı durum değerini yazarsa SQL satırı bu iki kaynağı ayırt edemez.

## Kasa kontrolü

Salon 2 QR’ından garson çağırın. Panelde çağrı açıkken, örnekteki b-1 yerine Salon 2’nin gerçek QR ve Şefim masa kodunu kullanın.

```sql
SELECT MASANO, STATUS
FROM SYSCALL.dbo.TBLSYSCALONLINE
WHERE MASANO = N'b-1';
```

Durum SQL’de 1 olup renk değişmiyorsa Şefim’in okuduğu SQL sunucusu, tablo ve masa kodunu kontrol edin. SQL’de durum değişmiyorsa Runner günlüğündeki son masa çağrısı satırına bakın.
