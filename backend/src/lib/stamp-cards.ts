/**
 * Dijital damga kartı: "Her kahve siparişine 1 damga, 10 damgada 1 kahve bedava".
 * Kurallar ödül listesinde (kind: 'stamp') durur; damgalar müşteri hesap hareketlerine
 * kind 'stamp' olarak yazılır (+adet ya da −hedef). Kart durumu bu hareketlerin toplamıdır,
 * böylece "Geri al" ek bir işlem gerektirmeden damgayı da geri alır.
 */
import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from './prisma.js';
import { loadPointsRewards, type PointsRewardRule } from './customer-admin.js';

export const STAMP_KIND = 'stamp';

type StampMeta = { ruleId?: string; requestId?: number; redeem?: boolean };

function metaOf(raw: unknown): StampMeta {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as StampMeta) : {};
}

/** Siparişle gelen müşteri oturumu (X-Customer-Token). Geçersizse sessizce null. */
export async function customerIdFromRequest(req: Request): Promise<number | null> {
  const raw = req.headers['x-customer-token'];
  const token = typeof raw === 'string' ? raw.trim() : '';
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      typ?: string;
      customerId?: number;
      version?: number;
    };
    if (decoded.typ !== 'customer' || !decoded.customerId) return null;
    const row = await prisma.menuCustomer.findUnique({
      where: { id: decoded.customerId },
      select: { id: true, authVersion: true },
    });
    if (!row || (decoded.version ?? 0) !== row.authVersion) return null;
    return row.id;
  } catch {
    return null;
  }
}

export function stampRules(rules: PointsRewardRule[]) {
  return rules.filter((r) => r.kind === 'stamp' && r.active && (r.stampGoal ?? 0) > 0);
}

export type StampCard = {
  id: string;
  title: string;
  description: string;
  targetName: string;
  targetKind: 'product' | 'group';
  imageUrl: string | null;
  goal: number;
  /** Bu turdaki damga (0…goal-1) */
  progress: number;
  /** Kullanılmayı bekleyen hediye sayısı */
  ready: number;
  total: number;
};

async function stampTotals(restaurantId: number, customerId: number) {
  const rows = await prisma.menuCustomerLedger.findMany({
    where: { restaurantId, customerId, kind: STAMP_KIND },
    select: { amount: true, metaJson: true },
  });
  const totals = new Map<string, number>();
  for (const row of rows) {
    const ruleId = metaOf(row.metaJson).ruleId;
    if (!ruleId) continue;
    totals.set(ruleId, (totals.get(ruleId) ?? 0) + Math.round(Number(row.amount) || 0));
  }
  return totals;
}

export async function customerStampCards(
  restaurantId: number,
  customerId: number,
  rules?: PointsRewardRule[],
): Promise<StampCard[]> {
  const list = stampRules(rules ?? (await loadPointsRewards(restaurantId)));
  if (!list.length) return [];
  const totals = await stampTotals(restaurantId, customerId);
  const productIds = list.map((r) => r.productId).filter((id): id is number => !!id);
  const groupIds = list.map((r) => r.groupId).filter((id): id is number => !!id);
  const [products, groups] = await Promise.all([
    productIds.length
      ? prisma.product.findMany({
          where: { restaurantId, id: { in: productIds } },
          select: { id: true, imageUrl: true },
        })
      : [],
    groupIds.length
      ? prisma.group.findMany({
          where: { restaurantId, id: { in: groupIds } },
          select: { id: true, imageUrl: true },
        })
      : [],
  ]);
  const productImg = new Map(products.map((p) => [p.id, p.imageUrl]));
  const groupImg = new Map(groups.map((g) => [g.id, g.imageUrl]));
  return list.map((rule) => {
    const goal = rule.stampGoal!;
    const total = Math.max(0, totals.get(rule.id) ?? 0);
    const isProduct = !!rule.productId;
    return {
      id: rule.id,
      title: rule.title,
      description: rule.description,
      targetName: (isProduct ? rule.productName : rule.groupName) || rule.title,
      targetKind: isProduct ? 'product' : 'group',
      imageUrl:
        (isProduct ? productImg.get(rule.productId!) : groupImg.get(rule.groupId!)) ?? null,
      goal,
      progress: total % goal,
      ready: Math.floor(total / goal),
      total,
    };
  });
}

/**
 * Sipariş onaylandığında (panelde okundu / garson "Hallettim") giriş yapmış müşterinin
 * kartlarına damga basar. Aynı sipariş iki kez sayılmaz.
 */
export async function awardStampsForRequest(restaurantId: number, requestId: number) {
  try {
    const request = await prisma.tableServiceRequest.findFirst({
      where: { id: requestId, restaurantId },
      select: { id: true, orderJson: true, tableNumber: true },
    });
    if (!request?.orderJson || request.tableNumber === 'admin') return;
    let order: { customerId?: unknown; items?: { productId?: unknown; qty?: unknown }[] };
    try {
      order = JSON.parse(request.orderJson);
    } catch {
      return;
    }
    const customerId = Number(order.customerId);
    if (!Number.isInteger(customerId) || customerId <= 0 || !Array.isArray(order.items)) return;
    const rules = stampRules(await loadPointsRewards(restaurantId));
    if (!rules.length) return;

    const qtyByProduct = new Map<number, number>();
    for (const item of order.items) {
      const id = Number(item?.productId);
      const qty = Math.min(99, Math.max(1, Math.round(Number(item?.qty) || 1)));
      if (Number.isInteger(id) && id > 0) qtyByProduct.set(id, (qtyByProduct.get(id) ?? 0) + qty);
    }
    if (!qtyByProduct.size) return;
    const products = await prisma.product.findMany({
      where: { restaurantId, id: { in: [...qtyByProduct.keys()] } },
      select: { id: true, groupId: true },
    });
    const groupOf = new Map(products.map((p) => [p.id, p.groupId]));

    const existing = await prisma.menuCustomerLedger.findMany({
      where: { restaurantId, customerId, kind: STAMP_KIND },
      select: { metaJson: true },
    });
    const alreadyCounted = new Set(
      existing
        .map((row) => metaOf(row.metaJson))
        .filter((m) => m.requestId === request.id && m.ruleId)
        .map((m) => m.ruleId!),
    );

    for (const rule of rules) {
      if (alreadyCounted.has(rule.id)) continue;
      let count = 0;
      for (const [productId, qty] of qtyByProduct) {
        if (rule.productId ? productId === rule.productId : groupOf.get(productId) === rule.groupId)
          count += qty;
      }
      if (!count) continue;
      const target = rule.productName || rule.groupName || rule.title;
      await prisma.menuCustomerLedger.create({
        data: {
          restaurantId,
          customerId,
          kind: STAMP_KIND,
          amount: count,
          note: `${target} kartı: +${count} damga (sipariş #${request.id})`.slice(0, 300),
          metaJson: { ruleId: rule.id, requestId: request.id },
        },
      });
    }
  } catch (err) {
    // Damga basılamaması siparişin onayını bozmasın.
    console.warn('[stamp-cards] damga basılamadı:', err);
  }
}

/** Panelden: elle +1 damga ya da hazır hediyeyi kullan (−hedef). */
export async function changeStamps(
  restaurantId: number,
  customerId: number,
  ruleId: string,
  action: 'add' | 'redeem',
  userId: number | null,
): Promise<{ ok: true; cards: StampCard[] } | { ok: false; message: string }> {
  const rules = await loadPointsRewards(restaurantId);
  const rule = stampRules(rules).find((r) => r.id === ruleId);
  if (!rule) return { ok: false, message: 'Damga kartı bulunamadı' };
  const card = (await customerStampCards(restaurantId, customerId, rules)).find((c) => c.id === ruleId)!;
  const target = card.targetName;
  if (action === 'redeem') {
    if (card.ready < 1) return { ok: false, message: 'Henüz kullanılacak hediye yok' };
    await prisma.menuCustomerLedger.create({
      data: {
        restaurantId,
        customerId,
        kind: STAMP_KIND,
        amount: -card.goal,
        note: `${target} kartı: hediye kullanıldı`.slice(0, 300),
        metaJson: { ruleId, redeem: true },
        createdByUserId: userId,
      },
    });
  } else {
    await prisma.menuCustomerLedger.create({
      data: {
        restaurantId,
        customerId,
        kind: STAMP_KIND,
        amount: 1,
        note: `${target} kartı: +1 damga (elle)`.slice(0, 300),
        metaJson: { ruleId },
        createdByUserId: userId,
      },
    });
  }
  return { ok: true, cards: await customerStampCards(restaurantId, customerId, rules) };
}
