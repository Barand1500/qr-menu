import { prisma } from './prisma.js';
import { normalizeSettings } from './sefim-sync.js';

export const SEFIM_PRODUCT_LOCKED = {
  code: 'SEFIM_PRODUCT_LOCKED',
  message: 'Şefim eşitlemesi açıkken bağlı ürünün katalog alanları Şefim’den yönetilir.',
};

export async function lockedSefimProductIds(restaurantId: number, productIds?: number[]): Promise<Set<number>> {
  if (productIds?.length === 0) return new Set();
  const link = await prisma.sefimLink.findUnique({
    where: { restaurantId },
    select: { tokenHash: true, settings: true },
  });
  if (!link?.tokenHash || !normalizeSettings(link.settings).enabled) return new Set();

  const mappings = await prisma.sefimMap.findMany({
    where: { restaurantId, kind: 'product', ...(productIds ? { localId: { in: productIds } } : {}) },
    select: { localId: true },
  });
  return new Set(mappings.map((mapping) => mapping.localId));
}
