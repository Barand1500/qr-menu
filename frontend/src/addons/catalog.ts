import type { AddonProduct } from './types';

/** Frontend katalog — kilit durumu API'deki owned listesine göre hesaplanır */
export const ADDON_CATALOG: AddonProduct[] = [
  {
    id: 'qr-pack',
    category: 'qr',
    name: 'QR Paketi',
    description:
      'Renkli QR, logo ortalı, masa bazlı linkler, kampanya QR ve gelişmiş yazdırma.',
    previewClass: 'theme-preview--qr',
  },
  {
    id: 'lang-pack',
    category: 'lang',
    name: 'Dil Paketi',
    description:
      'Toplu çeviri: ürün, kategori, vitrin ve hikaye boş alanlarını seçtiğin dile doldur.',
    previewClass: 'theme-preview--lang',
  },
  {
    id: 'menu-assistant',
    category: 'feature',
    name: 'Menü Asistanı',
    description:
      '3 soruluk akıllı yardımcı: müşteriye 3–5 ürün önerir. İstediğin zaman menüden kapatıp açabilirsin.',
    previewClass: 'theme-preview--assistant',
    toggleable: true,
  },
];

