import { prisma } from './prisma.js';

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

export async function normalizeSefimProductCurrencies(currencyId: number) {
  await prisma.$executeRaw`
    UPDATE urunler AS product
    INNER JOIN sefim_esler AS mapping
      ON mapping.restoran_id = product.restoran_id
      AND mapping.yerel_id = product.id
      AND mapping.kind = 'product'
    SET product.para_birimi_id = ${currencyId}
    WHERE product.para_birimi_id IS NULL OR product.para_birimi_id <> ${currencyId}
  `;
}
