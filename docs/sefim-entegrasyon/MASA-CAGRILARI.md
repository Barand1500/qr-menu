# Şefim’de QR masa çağrıları

Runner 1.3.8, Şefim’in masa çağrı tablo ve bağlantı ayarlarını okur. Ek Runner bağlantı dosyası gerekmez.

- `Feature.CallWaiterTable` ve `Feature.CallWaiterTableConnection`, mevcut Windows kullanıcısının `HKCU\Software\Vega\VR\Setting` kaydından okunur. Runner’ın bulduğu bağlantı dosyasıyla aynı klasördeki `Sef.exe.config` içinde tanımlanan değerler önceliklidir.
- Runner’ın kullandığı çağrı SQL hesabına bu tabloda SELECT, INSERT ve UPDATE yetkileri gerekir. Tablo ve STATUS sütunu Vega kurulumunda bulunmalı.
- Panelde **Runner → Ayarlar → Masa çağrılarını Şefim’de göster** ayarını açıp kaydedin.

Garson ve nargile durum 1, hesap durum 2 yazar. QR hesabı ve garson çağrısı birlikte açıksa 2 görünür. Son QR çağrısı bitince Runner yazdığı durumu 0 yapar. Tabloda başka bir kaynağın açık durumunu gördüğünde onu korur. Fiziksel buton ve Runner aynı masaya aynı durum değerini yazarsa SQL satırı bu iki kaynağı ayırt edemez.

Runner 1.3.8, çağrılarda siparişle aynı fiziksel masa eşlemesini kullanır. Örneğin QR kodu s-1 ise Şefim’in S-1 kodunu yazar. Ayrı sipariş masası seçili olsa bile çağrı fiziksel masaya gider.

## Kasa kontrolü

Salon 2 QR’ından garson çağırın. Panelde çağrı açıkken, örnekteki b-1 yerine Salon 2’nin gerçek QR ve Şefim masa kodunu kullanın. Sorgudaki tablo adını kasanızdaki `Feature.CallWaiterTable` değerine göre uyarlayın.

```sql
SELECT MASANO, STATUS
FROM sefim.dbo.TBLSYSCALONLINE
WHERE MASANO = N'b-1';
```

Durum SQL’de 1 olup renk değişmiyorsa Şefim’in okuduğu SQL sunucusu, tablo ve masa kodunu kontrol edin. SQL’de durum değişmiyorsa Runner günlüğündeki son masa çağrısı satırına bakın.
