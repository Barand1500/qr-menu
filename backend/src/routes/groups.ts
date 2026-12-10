import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { prisma } from '../lib/prisma.js';
import { SEFIM_GROUP_LOCKED, lockedSefimGroupIds } from '../lib/sefim-product-lock.js';
import { authRequired, getRestaurantId } from '../lib/auth.js';
import { config } from '../config.js';
import {
  buildGroupI18n,
  getGroupName,
  getLanguages,
  mergeGroupI18n,
  textMatchesI18n,
  toGroupTranslations,
} from '../lib/i18n-json.js';

const router = Router();
router.use(authRequired);

const uploadDir = path.resolve(config.uploadDir);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const { search, active, page = '1', limit = '100' } = req.query;
  const pageNum = Math.max(1, parseInt(String(page), 10));
  const limitNum = Math.min(200, Math.max(1, parseInt(String(limit), 10)));
  const skip = (pageNum - 1) * limitNum;

  const where: Record<string, unknown> = { restaurantId };
  if (active === 'true') where.isActive = true;
  if (active === 'false') where.isActive = false;
  const [groups, languages, total] = await Promise.all([
    prisma.group.findMany({
      where,
      include: {
        _count: { select: { products: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      skip,
      take: limitNum,
    }),
    getLanguages(),
    prisma.group.count({ where }),
  ]);

  let filtered = groups;
  if (search) {
    const q = String(search).toLowerCase();
    filtered = groups.filter((g) => textMatchesI18n(g.i18n, 'tr', ['name'], q));
  }

  const locked = await lockedSefimGroupIds(restaurantId!, filtered.map((g) => g.id));
  res.json({
    data: filtered.map((g) => ({ ...mapGroup(g, languages), sefimLocked: locked.has(g.id) })),
    pagination: { page: pageNum, limit: limitNum, total },
  });
});

router.get('/:id', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const [group, languages] = await Promise.all([
    prisma.group.findFirst({
      where: { id: Number(req.params.id), restaurantId: restaurantId! },
      include: {
        _count: { select: { products: true } },
      },
    }),
    getLanguages(),
  ]);
  if (!group) return res.status(404).json({ message: 'Grup bulunamadı' });
  res.json(mapGroup(group, languages));
});

router.post('/', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const { translations, sortOrder, isActive } = req.body;

  const [maxOrder, languages] = await Promise.all([
    prisma.group.aggregate({ where: { restaurantId: restaurantId! }, _max: { sortOrder: true } }),
    getLanguages(),
  ]);

  const group = await prisma.group.create({
    data: {
      restaurantId: restaurantId!,
      sortOrder: sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      isActive: isActive ?? true,
      i18n: buildGroupI18n(translations || [], languages),
    },
    include: {
      _count: { select: { products: true } },
    },
  });

  res.status(201).json(mapGroup(group, languages));
});

router.put('/:id', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const id = Number(req.params.id);
  const { translations, sortOrder, isActive, imageUrl } = req.body;

  const existing = await prisma.group.findFirst({ where: { id, restaurantId: restaurantId! } });
  if (!existing) return res.status(404).json({ message: 'Grup bulunamadı' });

  const languages = await getLanguages();
  const i18n =
    translations?.length > 0
      ? mergeGroupI18n(existing.i18n, translations, languages)
      : undefined;

  const group = await prisma.group.update({
    where: { id },
    data: {
      ...(sortOrder !== undefined && { sortOrder }),
      ...(isActive !== undefined && { isActive }),
      ...(imageUrl !== undefined && { imageUrl }),
      ...(i18n !== undefined && { i18n }),
    },
    include: {
      _count: { select: { products: true } },
    },
  });

  res.json(mapGroup(group, languages));
});

router.patch('/:id/toggle', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const id = Number(req.params.id);
  const existing = await prisma.group.findFirst({ where: { id, restaurantId: restaurantId! } });
  if (!existing) return res.status(404).json({ message: 'Grup bulunamadı' });

  const [group, languages] = await Promise.all([
    prisma.group.update({
      where: { id },
      data: { isActive: !existing.isActive },
      include: {
        _count: { select: { products: true } },
      },
    }),
    getLanguages(),
  ]);
  res.json(mapGroup(group, languages));
});

router.put('/reorder/bulk', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const { items } = req.body as { items: { id: number; sortOrder: number }[] };

  for (const item of items || []) {
    await prisma.group.updateMany({
      where: { id: item.id, restaurantId: restaurantId! },
      data: { sortOrder: item.sortOrder },
    });
  }

  res.json({ ok: true });
});

router.post('/:id/image', upload.single('image'), async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const id = Number(req.params.id);
  const existing = await prisma.group.findFirst({ where: { id, restaurantId: restaurantId! } });
  if (!existing) return res.status(404).json({ message: 'Grup bulunamadı' });
  if (!req.file) return res.status(400).json({ message: 'Görsel gerekli' });

  const imageUrl = `/uploads/${req.file.filename}`;
  const [group, languages] = await Promise.all([
    prisma.group.update({
      where: { id },
      data: { imageUrl },
      include: {
        _count: { select: { products: true } },
      },
    }),
    getLanguages(),
  ]);
  res.json(mapGroup(group, languages));
});

router.delete('/:id', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const id = Number(req.params.id);

  const group = await prisma.group.findFirst({ where: { id, restaurantId: restaurantId! }, select: { id: true } });
  if (!group) return res.status(404).json({ message: 'Grup bulunamadı' });
  if ((await lockedSefimGroupIds(restaurantId!, [id])).has(id)) return res.status(409).json(SEFIM_GROUP_LOCKED);

  const productCount = await prisma.product.count({ where: { groupId: id, restaurantId: restaurantId! } });
  if (productCount > 0) {
    return res.status(400).json({ message: 'Grupta ürün var, önce ürünleri silin veya taşıyın' });
  }

  await prisma.group.delete({ where: { id } });
  res.json({ ok: true });
});

type GroupRecord = {
  id: number;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  i18n: unknown;
  _count?: { products: number };
};

function mapGroup(
  group: GroupRecord,
  languages: { id: number; code: string }[]
) {
  return {
    id: group.id,
    name: getGroupName(group.i18n),
    imageUrl: group.imageUrl,
    sortOrder: group.sortOrder,
    isActive: group.isActive,
    productCount: group._count?.products ?? 0,
    translations: toGroupTranslations(group.i18n, languages),
  };
}

export default router;
