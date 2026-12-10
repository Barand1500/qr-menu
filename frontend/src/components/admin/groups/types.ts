export interface AdminGroup {
  id: number;
  name: string;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  /** Şefim eşitlemesi açıkken Şefim'den gelen grup: silinemez */
  sefimLocked?: boolean;
  translations: { languageId: number; languageCode: string; name: string }[];
}
