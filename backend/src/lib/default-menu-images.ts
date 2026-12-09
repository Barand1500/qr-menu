import { prisma } from './prisma.js';

export const DEFAULT_MENU_IMAGE_KEYS = {
  product: 'default_product_image_url',
  group: 'default_group_image_url',
} as const;

export async function loadDefaultMenuImages(restaurantId: number, kind?: keyof typeof DEFAULT_MENU_IMAGE_KEYS) {
  const rows = await prisma.setting.findMany({
    where: { restaurantId, key: { in: kind ? [DEFAULT_MENU_IMAGE_KEYS[kind]] : Object.values(DEFAULT_MENU_IMAGE_KEYS) } },
    select: { key: true, value: true },
  });
  return {
    product: rows.find((row) => row.key === DEFAULT_MENU_IMAGE_KEYS.product)?.value || null,
    group: rows.find((row) => row.key === DEFAULT_MENU_IMAGE_KEYS.group)?.value || null,
  };
}
