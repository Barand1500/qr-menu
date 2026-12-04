import { Router, type Request, type Response } from 'express';
import { authRequired, getRestaurantId } from '../lib/auth.js';
import { allowCustomerEmailRequest as allow } from '../lib/customer-email.js';
import { adminConnectionState, adminState, applyNow, applyOnly, createPairCode, itemAction, ItemError, linkFromToken, localProducts, pairWithCode, previewOps, receivePush, reviewData, saveSettings, unlink } from '../lib/sefim-link.js';
import { bridgeWaiterCalls } from '../lib/sefim-waiter-calls.js';
import { bridgeOrders, orderAction, recentOrders, reportOrder } from '../lib/sefim-orders.js';

/** Runner (restoran bilgisayarındaki köprü) bu uçları kullanır: /api/sefim/... */
export const sefimBridgeRouter = Router();
sefimBridgeRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

sefimBridgeRouter.post('/pair', async (req, res) => {
  if (!allow(`sefim-pair:${req.ip || 'unknown'}`, 20)) return res.status(429).json({ message: 'Çok fazla deneme. 15 dakika sonra tekrar deneyin.' });
  const done = await pairWithCode(req.body?.code, req.body?.device);
  if (!done) return res.status(400).json({ message: 'Kod hatalı ya da süresi dolmuş. Panelden yeni kod alın.' });
  res.json({ token: done.token, restaurant: done.restaurantName });
});

sefimBridgeRouter.post('/push', async (req, res) => {
  if (!allow(`sefim-push:${req.ip || 'unknown'}`, 600)) return res.status(429).json({ message: 'Çok sık gönderim.' });
  const link = await linkFromToken(req.headers.authorization);
  if (!link) return res.status(401).json({ message: 'Bağlantı anahtarı geçersiz. Runner\'ı panelden yeniden eşleştirin.', code: 'UNLINKED' });
  try {
    res.json(await receivePush(link, req.body));
  } catch (e) {
    console.error('[sefim] push', e);
    res.status(500).json({ message: 'Sunucu görüntüyü işleyemedi.' });
  }
});

sefimBridgeRouter.get('/waiter-calls', async (req, res) => {
  if (!allow(`sefim-waiter-calls:${req.ip || 'unknown'}`, 1200)) return res.status(429).json({ message: 'Çok sık istek.' });
  const link = await linkFromToken(req.headers.authorization);
  if (!link) return res.status(401).json({ message: 'Bağlantı anahtarı geçersiz.', code: 'UNLINKED' });
  res.json(await bridgeWaiterCalls(link.restaurantId, link.settings, req.query.sefimTable === '1' ? link : undefined));
});

/** Sipariş yönü: Runner bekleyen siparişleri alır. */
sefimBridgeRouter.get('/orders', async (req, res) => {
  if (!allow(`sefim-orders:${req.ip || 'unknown'}`, 1200)) return res.status(429).json({ message: 'Çok sık istek.' });
  const link = await linkFromToken(req.headers.authorization);
  if (!link) return res.status(401).json({ message: 'Bağlantı anahtarı geçersiz.', code: 'UNLINKED' });
  res.json(await bridgeOrders(link.restaurantId));
});

sefimBridgeRouter.post('/orders/result', async (req, res) => {
  const link = await linkFromToken(req.headers.authorization);
  if (!link) return res.status(401).json({ message: 'Bağlantı anahtarı geçersiz.', code: 'UNLINKED' });
  if (!(await reportOrder(link.restaurantId, req.body))) return res.status(404).json({ message: 'Sipariş bulunamadı.' });
  res.json({ ok: true });
});

/** Panel: /api/admin/sefim/... */
export const sefimAdminRouter = Router();
sefimAdminRouter.use(authRequired);

const rid = async (req: Request, res: Response) => {
  const id = await getRestaurantId(req);
  if (!id) res.status(403).json({ message: 'Restoran bulunamadı' });
  return id;
};

sefimAdminRouter.get('/', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.json(await adminState(id));
});

sefimAdminRouter.get('/status', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.set('Cache-Control', 'no-store').json(await adminConnectionState(id));
});

sefimAdminRouter.put('/settings', async (req, res) => {
  const id = await rid(req, res);
  if (!id) return;
  await saveSettings(id, req.body);
  res.json(await adminState(id));
});

sefimAdminRouter.post('/pair-code', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.json(await createPairCode(id));
});

sefimAdminRouter.get('/preview', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.json(await previewOps(id));
});

sefimAdminRouter.get('/review', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.json(await reviewData(id));
});

sefimAdminRouter.get('/local', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.json(await localProducts(id));
});

/** Tek ürün kararı: link (localId ile) · new · skip · unskip · apply */
sefimAdminRouter.post('/items/:sid', async (req, res) => {
  const id = await rid(req, res);
  if (!id) return;
  try {
    const r = await itemAction(id, String(req.params.sid), String(req.body?.action || ''), Number(req.body?.localId));
    res.json({ result: r, review: await reviewData(id), state: await adminState(id) });
  } catch (e) {
    if (e instanceof ItemError) return res.status(400).json({ message: e.message });
    console.error('[sefim] item', e);
    res.status(500).json({ message: 'İşlem tamamlanamadı. Hiçbir değişiklik yarım kalmadı; tekrar deneyin.' });
  }
});

sefimAdminRouter.post('/apply', async (req, res) => {
  const id = await rid(req, res);
  if (!id) return;
  try {
    const sids = Array.isArray(req.body?.sids) ? (req.body.sids as unknown[]).map(String).filter((x) => /^\d{1,10}$/.test(x)).slice(0, 5000) : null;
    if (sids) {
      const r = await applyOnly(id, sids);
      if (!r) return res.status(400).json({ message: "Henüz Şefim'den veri gelmedi." });
      return res.json({ ...r, warnings: [], state: await adminState(id), review: await reviewData(id) });
    }
    const r = await applyNow(id, false);
    if (!r) return res.status(400).json({ message: 'Henüz Şefim\'den veri gelmedi. Runner bağlanınca tekrar deneyin.' });
    res.json({ ...r, state: await adminState(id), review: await reviewData(id) });
  } catch {
    res.status(500).json({ message: 'Menü güncellenemedi. Hiçbir değişiklik yarım kalmadı; tekrar deneyin.' });
  }
});

sefimAdminRouter.get('/orders', async (req, res) => {
  const id = await rid(req, res);
  if (id) res.json(await recentOrders(id));
});

/** Düşmeyen sipariş: retry (tekrar dene) · dismiss (elle girdim, listeden kaldır) */
sefimAdminRouter.post('/orders/:oid', async (req, res) => {
  const id = await rid(req, res);
  if (!id) return;
  if (!(await orderAction(id, Number(req.params.oid), String(req.body?.action || '')))) return res.status(400).json({ message: 'Bu sipariş için bu işlem yapılamaz.' });
  res.json(await recentOrders(id));
});

sefimAdminRouter.delete('/', async (req, res) => {
  const id = await rid(req, res);
  if (!id) return;
  await unlink(id);
  res.json(await adminState(id));
});
