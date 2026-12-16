import { queueSefimOrder } from '../lib/sefim-orders.js';
import { awardStampsForRequest } from '../lib/stamp-cards.js';
import { presencePrefs, summarizePresence } from '../lib/table-presence.js';
import { appendLog, buildHistory, repeatCounts } from '../lib/table-people.js';
import { logTable } from '../lib/table-session-log.js';
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authRequired, getRestaurantId } from '../lib/auth.js';
import {
  ACTIVE_STATUSES,
  findActiveSession,
  lineTotal,
  ordersTotal,
  parseOrdersJson,
  parsePaymentsJson,
  parseSeatingFee,
  remainingBalance,
  seatingFeeAmount,
  parseSessionMeta,
  tableCode,
} from '../lib/table-floor.js';
import { codeExpiryDate, generateUniqueAccessCode, loadTableSessionCodeConfig, resolveCodeGateStatus } from '../lib/table-session-code.js';
import {
  GARSON_KEY,
  assignCodeHandoff,
  activeClaim,
  buildBoard,
  logEvent,
  parseStore,
  parseVibration,
  parseVisitReminderMinutes,
  splitVariant,
  VIBRATION_KEY,
  releaseClaim,
  serializeStore,
  tableKeyValid,
  tryClaim,
  VISIT_REMINDER_KEY,
  type GarsonStore,
  type GroupIn,
  type RequestIn,
  type SessionIn,
} from '../lib/garson-board.js';

const router = Router();
router.use(authRequired);

const SIX_HOURS = 6 * 60 * 60 * 1000;

async function whoAmI(req: Parameters<typeof getRestaurantId>[0]) {
  const userId = req.user?.userId;
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, fullName: true } });
  return user ? { id: user.id, name: (user.fullName || '').trim() || 'Garson' } : null;
}

/**
 * Kayıt, aynı anda iki garson dokunsa da kaybolmasın: değer değişmediyse yaz, değiştiyse yeniden oku.
 * (Satır kilidi yok; çakışmada birkaç kez denenir.)
 */
async function mutateStore<T>(restaurantId: number, fn: (store: GarsonStore) => { store: GarsonStore; result: T }): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await prisma.setting.findUnique({ where: { restaurantId_key: { restaurantId, key: GARSON_KEY } } });
    const { store, result } = fn(parseStore(row?.value));
    const value = serializeStore(store, Date.now());
    if (row) {
      const done = await prisma.setting.updateMany({ where: { id: row.id, value: row.value }, data: { value } });
      if (done.count) return result;
    } else {
      try {
        await prisma.setting.create({ data: { restaurantId, key: GARSON_KEY, value } });
        return result;
      } catch (e) {
        if ((e as { code?: string }).code !== 'P2002') throw e;
      }
    }
  }
  throw new Error('Kayıt şu an yoğun, lütfen tekrar deneyin.');
}

function toGroups(groupRows: { slug: string; name: string; tableCount: number; prefix: string | null; tableStyles: unknown }[]): GroupIn[] {
  return groupRows.map((g) => {
    const styles = (g.tableStyles && typeof g.tableStyles === 'object' ? g.tableStyles : {}) as Record<string, { name?: string }>;
    return {
      slug: g.slug,
      name: g.name,
      tables: Array.from({ length: Math.max(1, g.tableCount) }, (_, i) => ({
        code: tableCode(i + 1, g.prefix || ''),
        name: styles[String(i + 1)]?.name?.trim() || `${g.name} ${i + 1}`,
      })),
    };
  });
}

/** Pano: tüm masalar, açık çağrılar, kim nereye gidiyor, son uğramalar ve akış. */
router.get('/board', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const me = await whoAmI(req);
  if (restaurantId == null || !me) return res.status(401).json({ message: 'Yetkisiz' });
  const now = Date.now();

  const [groupRows, sessionRows, requestRows, storeRow, restaurant, codeConfig, reminderRow, vibrationRow] = await Promise.all([
    prisma.qrTableGroup.findMany({ where: { restaurantId }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.tableFloorSession.findMany({ where: { restaurantId, status: { in: [...ACTIVE_STATUSES] } } }),
    prisma.tableServiceRequest.findMany({
      where: { restaurantId, OR: [{ isRead: false }, { createdAt: { gte: new Date(now - SIX_HOURS) } }] },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.setting.findUnique({ where: { restaurantId_key: { restaurantId, key: GARSON_KEY } } }),
    prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { name: true } }),
    loadTableSessionCodeConfig(restaurantId),
    prisma.setting.findUnique({ where: { restaurantId_key: { restaurantId, key: VISIT_REMINDER_KEY } } }),
    prisma.setting.findUnique({ where: { restaurantId_key: { restaurantId, key: VIBRATION_KEY } } }),
  ]);
  const visitMinutes = parseVisitReminderMinutes(reminderRow?.value);

  const groups = toGroups(groupRows);

  const sessions: SessionIn[] = sessionRows.map((s) => {
    const orders = parseOrdersJson(s.ordersJson);
    const meta = parseSessionMeta(s.metaJson);
    return {
      id: s.id,
      group: s.groupSlug || '',
      table: s.tableNumber,
      status: s.status,
      openedAt: s.openedAt.getTime(),
      openedBy: s.openedBy,
      guestName: s.guestName,
      codeStatus: codeConfig.enabled ? resolveCodeGateStatus(s) : 'empty',
      activity: summarizePresence(parseSessionMeta(s.metaJson).presence, now),
      prefs: presencePrefs(parseSessionMeta(s.metaJson).presence, now),
      people: meta.people?.length || 0,
      repeats: repeatCounts(meta.log || []),
      accessCode: s.accessCode,
      codeExpiresAt: s.codeExpiresAt?.getTime() ?? null,
      codeVerifiedAt: codeConfig.enabled ? s.codeVerifiedAt?.getTime() ?? null : null,
      orders: orders.slice(-80).map((o) => ({
        ...splitVariant(o.name),
        qty: o.qty,
        line: lineTotal(o),
        at: Date.parse(o.createdAt) || 0,
        note: [o.note, o.freeNote].filter(Boolean).join(' · ').slice(0, 160),
        paid: Boolean(o.settledAt),
      })),
      total: ordersTotal(orders),
      itemCount: orders.reduce((n, o) => n + (Number(o.qty) || 0), 0),
      waiterName: parseSessionMeta(s.metaJson).waiterName || null,
    };
  });

  const requests: RequestIn[] = requestRows.map((r) => ({
    id: r.id,
    type: r.type,
    group: r.groupSlug || '',
    table: r.tableNumber,
    note: r.note,
    orderJson: r.orderJson,
    isRead: r.isRead,
    at: r.createdAt.getTime(),
  }));

  const board = buildBoard({ groups, sessions, requests, store: parseStore(storeRow?.value), me, now, codeGateEnabled: codeConfig.enabled, visitMinutes });
  res.json({ now, codeGateEnabled: codeConfig.enabled, visitMinutes, vibration: parseVibration(vibrationRow?.value), restaurant: restaurant?.name || '', me, hasTables: groups.length > 0, ...board });
});

/** "Masaya uğradım" */
router.post('/visit', async (req, res) => {
  try {
    const restaurantId = await getRestaurantId(req);
    const me = await whoAmI(req);
    if (restaurantId == null || !me) return res.status(401).json({ message: 'Yetkisiz' });
    const at = tableKeyValid(req.body?.group, req.body?.table);
    if (!at) return res.status(400).json({ message: 'Geçersiz masa' });
    const now = Date.now();
    const [config, session] = await Promise.all([
      loadTableSessionCodeConfig(restaurantId),
      findActiveSession(restaurantId, at.n, at.g || null),
    ]);
    if (config.enabled && session && !session.codeVerifiedAt) {
      const assigned = await mutateStore(restaurantId, (store) => {
        const result = assignCodeHandoff(store, session.id, { u: me.id, w: me.name }, at, now);
        return { store: result.store, result };
      });
      if (!assigned.ok) {
        return res.status(409).json({ message: assigned.by.w + ' bu masaya kodu iletiyor.', code: 'CODE_ASSIGNED' });
      }
      // Keep a valid code stable. Compare-and-set avoids resetting a concurrent customer verification.
      if (resolveCodeGateStatus(session) !== 'pending') {
        const accessCode = await generateUniqueAccessCode(restaurantId);
        await prisma.tableFloorSession.updateMany({
          where: { id: session.id, restaurantId, status: { in: [...ACTIVE_STATUSES] }, accessCode: session.accessCode, codeVerifiedAt: null },
          data: { accessCode, codeExpiresAt: codeExpiryDate(config.ttlMinutes) },
        });
      }
    } else {
      await mutateStore(restaurantId, (store) => ({
        store: logEvent(store, { k: 'visit', g: at.g, n: at.n, u: me.id, w: me.name }, now),
        result: true,
      }));
    }
    await logTable(restaurantId, at.g || null, at.n, { k: 'visit', w: me.name });
    res.json({ ok: true, at: now, name: me.name });
  } catch {
    res.status(500).json({ message: 'Ziyaret kaydedilemedi. Lütfen tekrar deneyin.' });
  }
});


/** Gösterilen oturumu kapatır. Açık hesap varsa yalnızca garson açıkça onaylarsa (force) kapanır. */
router.post('/close', async (req, res) => {
  try {
    const restaurantId = await getRestaurantId(req);
    const me = await whoAmI(req);
    const sessionId = Number(req.body?.sessionId);
    const force = req.body?.force === true; // garson açık hesabı bilerek kapatıyor
    if (restaurantId == null || !me) return res.status(401).json({ message: 'Yetkisiz' });
    if (!Number.isSafeInteger(sessionId) || sessionId <= 0) return res.status(400).json({ message: 'Geçersiz oturum' });
    const result = await prisma.$transaction(async (tx) => {
      const session = await tx.tableFloorSession.findFirst({ where: { id: sessionId, restaurantId, status: { in: [...ACTIVE_STATUSES] } } });
      if (!session) return { status: 409, message: 'Bu masa oturumu zaten kapanmış. Pano güncellendi.' };
      const meta = parseSessionMeta(session.metaJson);
      const group = session.groupSlug ? await tx.qrTableGroup.findFirst({ where: { restaurantId, slug: session.groupSlug } }) : null;
      let seatFee = 0;
      if (group) {
        const styles = (group.tableStyles && typeof group.tableStyles === 'object' ? group.tableStyles : {}) as Record<string, { seatingFee?: unknown }>;
        for (let n = 1; n <= group.tableCount; n++) {
          if (tableCode(n, group.prefix || '') === session.tableNumber) {
            seatFee = seatingFeeAmount(parseSeatingFee(styles[String(n)]?.seatingFee), session.openedAt, session.status);
            break;
          }
        }
      }
      const remaining = remainingBalance(parseOrdersJson(session.ordersJson), parsePaymentsJson(session.paymentsJson), seatFee, meta.checkDiscount);
      if (remaining > 0.009 && !force) return { status: 409, message: 'Masada açık hesap var. Önce masa yönetiminden ödemeyi tamamlayın.' };
      const closedAt = new Date();
      let rawMeta: Record<string, unknown> = {};
      try {
        const parsed = JSON.parse(session.metaJson || '{}');
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) rawMeta = parsed as Record<string, unknown>;
      } catch {
        /* eski boş meta */
      }
      const changed = await tx.tableFloorSession.updateMany({
        where: { id: session.id, restaurantId, status: { in: [...ACTIVE_STATUSES] }, ordersJson: session.ordersJson, paymentsJson: session.paymentsJson, metaJson: session.metaJson },
        data: { status: 'closed', closedAt, accessCode: null, codeExpiresAt: null, codeVerifiedAt: null, metaJson: JSON.stringify(appendLog(rawMeta, { t: closedAt.getTime(), k: 'close', w: me.name })) },
      });
      if (!changed.count) return { status: 409, message: 'Masa bilgileri değişti. Kontrol edip tekrar deneyin.' };
      const pendingWhere = { restaurantId, groupSlug: session.groupSlug, tableNumber: session.tableNumber, isRead: false, createdAt: { lte: closedAt } };
      // Onaylanmadan kapanan masadaki siparişler de damga kartına işlensin.
      const pendingOrders = await tx.tableServiceRequest.findMany({ where: { ...pendingWhere, orderJson: { not: null } }, select: { id: true } });
      await tx.tableServiceRequest.updateMany({ where: pendingWhere, data: { isRead: true } });
      return { status: 200, message: 'Masa kapatıldı', orderIds: pendingOrders.map((o) => o.id) };
    });
    for (const id of ('orderIds' in result && result.orderIds) || []) await awardStampsForRequest(restaurantId, id);
    return res.status(result.status).json({ ok: result.status === 200, message: result.message });
  } catch {
    return res.status(500).json({ message: 'Masa kapatılamadı. Lütfen tekrar deneyin.' });
  }
});

async function loadRequest(restaurantId: number, id: unknown) {
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) return null;
  return prisma.tableServiceRequest.findFirst({ where: { id: requestId, restaurantId } });
}

/** "Ben gidiyorum": başka garson gidiyorsa 409 ile kimin gittiğini söyler. */
router.post('/claim', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const me = await whoAmI(req);
  if (restaurantId == null || !me) return res.status(401).json({ message: 'Yetkisiz' });
  const request = await loadRequest(restaurantId, req.body?.requestId);
  if (!request) return res.status(404).json({ message: 'Çağrı bulunamadı' });
  if (request.isRead) return res.status(409).json({ message: 'Bu çağrı zaten halledilmiş.', code: 'DONE' });
  const now = Date.now();
  const force = req.body?.force === true;
  const out = await mutateStore(restaurantId, (store) => {
    const r = tryClaim(store, request.id, { u: me.id, w: me.name }, { g: request.groupSlug || '', n: request.tableNumber }, now, force);
    return { store: r.store, result: r };
  });
  if (!out.ok) {
    return res.status(409).json({ message: `${out.by?.w || 'Başka bir garson'} zaten gidiyor.`, code: 'CLAIMED', by: out.by?.w || '' });
  }
  await logTable(restaurantId, request.groupSlug, request.tableNumber, { k: 'claim', w: me.name, r: request.id });
  res.json({ ok: true });
});

router.post('/unclaim', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const me = await whoAmI(req);
  if (restaurantId == null || !me) return res.status(401).json({ message: 'Yetkisiz' });
  const request = await loadRequest(restaurantId, req.body?.requestId);
  if (!request) return res.status(404).json({ message: 'Çağrı bulunamadı' });
  const now = Date.now();
  await mutateStore(restaurantId, (store) => {
    const c = activeClaim(store, request.id, now);
    // Yalnızca kendi işaretini kaldırabilir
    if (!c || c.u !== me.id) return { store, result: false };
    return { store: releaseClaim(store, request.id, { u: me.id, w: me.name }, { g: request.groupSlug || '', n: request.tableNumber }, now, false), result: true };
  }).then((ok) => (ok ? logTable(restaurantId, request.groupSlug, request.tableNumber, { k: 'unclaim', w: me.name, r: request.id }) : undefined));
  res.json({ ok: true });
});

/** "Hallettim": çağrı kapanır (okundu), işaret kalkar, masaya uğranmış sayılır. */
router.post('/resolve', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  const me = await whoAmI(req);
  if (restaurantId == null || !me) return res.status(401).json({ message: 'Yetkisiz' });
  const request = await loadRequest(restaurantId, req.body?.requestId);
  if (!request) return res.status(404).json({ message: 'Çağrı bulunamadı' });
  const now = Date.now();
  if (!request.isRead) {
    await prisma.tableServiceRequest.update({ where: { id: request.id }, data: { isRead: true } });
    await mutateStore(restaurantId, (store) => ({
      store: releaseClaim(store, request.id, { u: me.id, w: me.name }, { g: request.groupSlug || '', n: request.tableNumber }, now, true),
      result: true,
    }));
    await logTable(restaurantId, request.groupSlug, request.tableNumber, { k: 'done', w: me.name, r: request.id });
    await queueSefimOrder(restaurantId, request.id, 'approved');
    await awardStampsForRequest(restaurantId, request.id);
  }
  res.json({ ok: true });
});

const HISTORY_LIMIT = 40;

async function historyFor(restaurantId: number, rows: Awaited<ReturnType<typeof prisma.tableFloorSession.findMany>>, now: number) {
  const groups = toGroups(await prisma.qrTableGroup.findMany({ where: { restaurantId } }));
  const names = new Map<string, string>();
  for (const g of groups) for (const t of g.tables) names.set(`${g.slug}::${t.code}`, t.name);
  return rows.map((s) => {
    const orders = parseOrdersJson(s.ordersJson);
    const payments = parsePaymentsJson(s.paymentsJson);
    let meta: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(s.metaJson || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) meta = parsed as Record<string, unknown>;
    } catch {
      /* eski boş meta */
    }
    return buildHistory({
      session: { id: s.id, group: s.groupSlug || '', table: s.tableNumber, status: s.status, openedAt: s.openedAt.getTime(), closedAt: s.closedAt?.getTime() ?? null, openedBy: s.openedBy },
      label: names.get(`${s.groupSlug || ''}::${s.tableNumber}`) || `Masa ${s.tableNumber}`,
      meta,
      staffOrders: orders.filter((o) => o.source === 'admin').map((o) => ({ at: Date.parse(o.createdAt) || 0, qty: Number(o.qty) || 0 })),
      payments: payments.map((p) => ({ at: Date.parse(p.createdAt) || 0, amount: Number(p.amount) || 0, method: String(p.method) })),
      total: ordersTotal(orders),
      itemCount: orders.reduce((n, o) => n + (Number(o.qty) || 0), 0),
      now,
    });
  });
}

/** Masa geçmişi: son oturumlar (isteğe bağlı tek masa), her biri özetiyle. Ayrıntı için /history/:id. */
router.get('/history', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  if (restaurantId == null) return res.status(401).json({ message: 'Yetkisiz' });
  const at = req.query.table ? tableKeyValid(req.query.group ?? '', req.query.table) : null;
  if (req.query.table && !at) return res.status(400).json({ message: 'Geçersiz masa' });
  const before = Number(req.query.before);
  const rows = await prisma.tableFloorSession.findMany({
    where: {
      restaurantId,
      status: { in: ['open', 'closed'] },
      ...(at ? { tableNumber: at.n, groupSlug: at.g || null } : {}),
      ...(Number.isFinite(before) && before > 0 ? { openedAt: { lt: new Date(before) } } : {}),
    },
    orderBy: { openedAt: 'desc' },
    take: HISTORY_LIMIT + 1,
  });
  const now = Date.now();
  const page = (await historyFor(restaurantId, rows.slice(0, HISTORY_LIMIT), now)).map((h) => h.summary);
  res.json({ now, sessions: page, more: rows.length > HISTORY_LIMIT });
});

router.get('/history/:id', async (req, res) => {
  const restaurantId = await getRestaurantId(req);
  if (restaurantId == null) return res.status(401).json({ message: 'Yetkisiz' });
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ message: 'Geçersiz oturum' });
  const row = await prisma.tableFloorSession.findFirst({ where: { id, restaurantId } });
  if (!row) return res.status(404).json({ message: 'Oturum bulunamadı' });
  const now = Date.now();
  const [h] = await historyFor(restaurantId, [row], now);
  res.json({ now, ...h });
});

export default router;
