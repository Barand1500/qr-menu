export interface AdminGroup {
  id: number;
  name: string;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  translations: { languageId: number; languageCode: string; name: string }[];
}
