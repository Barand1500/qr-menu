export type AddonProductId = 'qr-pack' | 'lang-pack' | 'menu-assistant';

export type AddonCategory = 'qr' | 'lang' | 'feature';

export interface AddonProductDef {
  id: AddonProductId;
  category: AddonCategory;
  name: string;
  description: string;
  /** Bedava — her zaman açık, satın alma yok */
  free?: boolean;
  /** Satın alındıktan sonra aç/kapa yapılabilir */
  toggleable?: boolean;
}
