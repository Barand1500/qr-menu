import { prisma } from './prisma.js';

export const DEFAULT_CURRENCY_KEY = 'default_currency_code';

/** Uygulama açılışında en az TRY aktif olsun */
export async function ensureDefaultCurrency() {
  const existing = await prisma.currency.findUnique({ where: { code: 'TRY' } });
  if (existing) {
    if (!existing.isActive) {
      return prisma.currency.update({
        where: { id: existing.id },
        data: { isActive: true },
      });
    }
    return existing;
  }

  return prisma.currency.create({
    data: {
      code: 'TRY',
      name: 'Türk Lirası',
      symbol: '₺',
      isActive: true,
    },
  });
}

export async function listCurrencies() {
  await ensureDefaultCurrency();
  return prisma.currency.findMany({ orderBy: { id: 'asc' } });
}

export async function getRestaurantDefaultCurrency(restaurantId: number) {
  const setting = await prisma.setting.findUnique({
    where: { restaurantId_key: { restaurantId, key: DEFAULT_CURRENCY_KEY } },
    select: { value: true },
  });
  if (setting?.value && setting.value !== 'TRY') {
    const currency = await prisma.currency.findUnique({ where: { code: setting.value } });
    if (currency?.isActive) return currency;
  }
  return ensureDefaultCurrency();
}
