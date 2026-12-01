/**
 * Sipariş yönü: QR menü siparişini Şefim'e yazdırmak için kuyruk.
 * Sunucu siparişi Şefim diline çevirir (ürün Id, porsiyon, seçenek metni, masa adı);
 * Çırak "pending" olanları alır, Şefim'e tek işlemde yazar ve sonucu bildirir.
 * Ayrıntılı tarif: docs/sefim-entegrasyon/SIPARIS-YONU.md
 */
import type { OptionSelectionInput } from './product-options.js';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma.js';
import { normName, normalizeSettings, sefimTableFromGroups, type OrderSettings, type SnapProduct } from './sefim-sync.js';
import { readSnapshot } from './sefim-link.js';

/** Bu kadar süre Çırak'a ulaşamayan sipariş artık Şefim'e yazılmaz (geç düşmesin), elle girilir. */
export const ORDER_EXPIRE_MS = 20 * 60_000;
const MAX_TRIES = 5;
const MAX_BATCH = 10;

export type OrderLine = { pid: number; name: string; c1: number; c2: number; options: string; price: number; qty: number; comment: string };
export type OrderItemIn = { productId?: unknown; name?: unknown; qty?: unknown; price?: unknown; selections?: (OptionSelectionInput & { label?: string })[] };

// ───────────── Saf kurallar ─────────────

/** QR masasının Şefim'deki adı. Eşleşme yoksa null (sipariş elle girilmeli). */
export function sefimTableFor(o: OrderSettings, groupSlug: string | null, tableNumber: string): string | null {
  if (o.target === 'separate') return o.separateTable || null;
  const prefix = o.tables[groupSlug || ''];
  if (!prefix) return null;
  const num = /(\d+)\s*$/.exec(tableNumber)?.[1];
  if (!num) return null;
  return `${prefix}${Number(num)}`.slice(0, 50);
}

/** "Et Dürüm (Büyük, Acılı)" → ["Büyük", "Acılı"] */
export function variantParts(name: string): string[] {
  const m = /\(([^()]{1,200})\)\s*$/.exec(name);
  return m ? m[1].split(',').map((x) => x.trim()).filter(Boolean) : [];
}

/** Seçilen seçenek adlarından Şefim porsiyon Id'lerini bulur; kalanlar seçenek metni olur. */
export function matchChoices(sp: SnapProduct, parts: string[]): { c1: number; c2: number; options: string } {
  let c1 = -1;
  let c2 = -1;
  const rest: string[] = [];
  for (const part of parts) {
    const n = normName(part);
    if (c1 < 0) {
      const flat = sp.choices.find((c) => !c.subs.length && normName(c.name) === n);
      if (flat) {
        c1 = flat.id;
        continue;
      }
      const parent = sp.choices.find((c) => c.subs.some((s) => normName(s.name) === n));
      if (parent) {
        c1 = parent.id;
        c2 = parent.subs.find((s) => normName(s.name) === n)!.id;
        continue;
      }
    }
    rest.push(part);
  }
  return { c1, c2, options: rest.join('| ').slice(0, 400) };
}

/**
 * Sipariş satırlarını Şefim satırlarına çevirir. Şefim'de karşılığı olmayan ürün varsa
 * `missing` dolu döner: sipariş yarım yazılmaz, tamamı elle girilir.
 */
export function buildLines(items: OrderItemIn[], note: string, productMap: Map<number, number>, snapshot: Map<number, SnapProduct>) {
  const lines: OrderLine[] = [];
  const missing: string[] = [];
  for (const it of items) {
    const name = String(it.name ?? '').slice(0, 160);
    const qty = Math.min(99, Math.max(1, Math.trunc(Number(it.qty)) || 1));
    const price = Math.max(0, Math.round((Number(it.price) || 0) * 100) / 100);
    const sid = productMap.get(Number(it.productId));
    const sp = sid != null ? snapshot.get(sid) : undefined;
    if (!sp) {
      missing.push(name || 'Ürün');
      continue;
    }
    const selections = Array.isArray(it.selections) ? it.selections : undefined;
    const selectedIds = new Set(selections?.map((pick) => pick.optionId));
    const selectedMain = sp.choices.find((c) => selectedIds.has(`sf_c1_${c.id}`));
    const selectedSub = selectedMain?.subs.find((c) => selectedIds.has(`sf_c2_${c.id}`));
    const extraById = new Map(sp.options.flatMap((cat) => cat.items).map((option) => [`sf_o_${option.id}`, option]));
    if (selections?.some(({ optionId }) => {
      if (optionId.startsWith('sf_c1_')) return optionId !== `sf_c1_${selectedMain?.id}`;
      if (optionId.startsWith('sf_c2_')) return optionId !== `sf_c2_${selectedSub?.id}`;
      return optionId.startsWith('sf_o_') && !extraById.has(optionId);
    })) {
      missing.push(name || sp.name);
      continue;
    }
    const ch = selections
      ? {
          c1: selectedMain?.id ?? -1,
          c2: selectedSub?.id ?? -1,
          options: selections.flatMap((pick) => {
            if (pick.optionId.startsWith('sf_c1_') || pick.optionId.startsWith('sf_c2_')) return [];
            const option = extraById.get(pick.optionId);
            const label = option?.name ?? pick.label;
            if (!label) return [];
            const amount = pick.qty ?? 1;
            return [amount > 1 || option?.quantitative ? `${amount}x${label}` : label];
          }).join('| ').slice(0, 400),
        }
      : matchChoices(sp, variantParts(name));
    const main = sp.choices.find((c) => c.id === ch.c1);
    const sub = main?.subs.find((c) => c.id === ch.c2);
    const billName = [sp.name, main?.name, sub?.name].filter(Boolean).join('.');
    lines.push({ pid: sp.id, name: billName.slice(0, 100), ...ch, price, qty, comment: '' });
  }
  if (lines.length && note.trim()) lines[0].comment = note.trim().slice(0, 200);
  return { lines, missing };
}

// ───────────── Veritabanı ─────────────

function parseOrderJson(raw: string | null): { items: OrderItemIn[]; note: string; source?: string } | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as { items?: unknown; note?: unknown; source?: unknown };
    if (!Array.isArray(o.items) || !o.items.length) return null;
    return { items: o.items as OrderItemIn[], note: typeof o.note === 'string' ? o.note : '', source: typeof o.source === 'string' ? o.source : undefined };
  } catch {
    return null;
  }
}

/**
 * Yeni QR siparişi geldiğinde (trigger 'created') ya da garson onayladığında ('approved') çağrılır.
 * Hata fırlatmaz: sipariş akışını asla bozmamalı.
 */
export async function queueSefimOrder(restaurantId: number, requestId: number, trigger: 'created' | 'approved'): Promise<void> {
  try {
    const link = await prisma.sefimLink.findUnique({ where: { restaurantId } });
    if (!link?.tokenHash) return;
    const o = normalizeSettings(link.settings).orders;
    if (!o.enabled) return;

    if (trigger === 'approved') {
      await prisma.sefimOrder.updateMany({ where: { restaurantId, requestId, status: 'held' }, data: { status: 'pending', createdAt: new Date() } });
      return;
    }

    const req = await prisma.tableServiceRequest.findFirst({ where: { id: requestId, restaurantId } });
    const order = parseOrderJson(req?.orderJson ?? null);
    if (!req || !order || order.source === 'admin') return;

    const snap = readSnapshot(link);
    const maps = await prisma.sefimMap.findMany({ where: { restaurantId, kind: 'product' }, select: { sefimKey: true, localId: true } });
    const productMap = new Map(maps.map((m) => [m.localId, Number(m.sefimKey)]));
    const snapshot = new Map((snap?.products || []).map((p) => [p.id, p]));
    const { lines, missing } = buildLines(order.items, order.note, productMap, snapshot);
    // Önce elle verilen önek; yoksa masa grupları Şefim'den geldiyse oradan ("b-5" → "B-5", VIP 1 → "PATRON")
    const table = sefimTableFor(o, req.groupSlug, req.tableNumber) ?? sefimTableFromGroups(snap?.tables || [], req.groupSlug, req.tableNumber);

    let status = o.when === 'instant' ? 'pending' : 'held';
    let error: string | null = null;
    if (!table) {
      status = 'failed';
      error = "Bu masanın Şefim'deki karşılığı ayarlanmamış.";
    } else if (missing.length) {
      status = 'failed';
      error = `Şefim'de karşılığı yok: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}`.slice(0, 300);
    }
    const payload = { lines, missing, print: o.print, computerName: o.computerName } as unknown as Prisma.InputJsonValue;
    await prisma.sefimOrder.upsert({
      where: { restaurantId_requestId: { restaurantId, requestId } },
      create: { restaurantId, requestId, tableNumber: req.tableNumber, groupSlug: req.groupSlug, sefimTable: table || '', status, payload, error },
      update: {},
    });
  } catch (e) {
    console.error('[sefim] sipariş kuyruğa alınamadı', e);
  }
}

/** Çırak: yazılacak siparişler. Çok bekleyenler elle girilsin diye düşürülür. */
export async function bridgeOrders(restaurantId: number) {
  const link = await prisma.sefimLink.findUnique({ where: { restaurantId } });
  if (!link || !normalizeSettings(link.settings).orders.enabled) return { orders: [] };
  await prisma.sefimOrder.updateMany({
    where: { restaurantId, status: 'pending', createdAt: { lt: new Date(Date.now() - ORDER_EXPIRE_MS) } },
    data: { status: 'failed', error: "Çırak zamanında ulaşamadı; Şefim'e elle girin." },
  });
  const rows = await prisma.sefimOrder.findMany({ where: { restaurantId, status: 'pending' }, orderBy: { id: 'asc' }, take: MAX_BATCH });
  return {
    orders: rows.map((r) => {
      const p = r.payload as { lines?: OrderLine[]; print?: boolean; computerName?: string };
      return { id: r.id, ext: `QR-${r.id}`, table: r.sefimTable, lines: p.lines || [], print: p.print !== false, computerName: p.computerName || '' };
    }),
  };
}

/** Çırak: yazma sonucu. retry = geçici hata (Şefim kapalı vb.), birkaç kez daha denenir. */
export async function reportOrder(restaurantId: number, body: unknown): Promise<boolean> {
  const b = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const id = Number(b.id);
  if (!Number.isInteger(id)) return false;
  const row = await prisma.sefimOrder.findFirst({ where: { id, restaurantId } });
  if (!row || row.status === 'sent') return Boolean(row);
  const error = typeof b.error === 'string' ? b.error.slice(0, 300) : null;
  if (b.ok === true) {
    const billId = Number(b.billId);
    await prisma.sefimOrder.update({ where: { id }, data: { status: 'sent', sentAt: new Date(), error: null, sefimBillId: Number.isInteger(billId) ? billId : null } });
  } else if (b.retry === true && row.tries + 1 < MAX_TRIES && row.status === 'pending') {
    await prisma.sefimOrder.update({ where: { id }, data: { tries: { increment: 1 }, error } });
  } else {
    await prisma.sefimOrder.update({ where: { id }, data: { status: 'failed', tries: { increment: 1 }, error: error || "Şefim'e yazılamadı." } });
  }
  return true;
}

/** Panel ve garson ekranı: son siparişlerin Şefim durumu. */
export async function recentOrders(restaurantId: number, take = 30) {
  const rows = await prisma.sefimOrder.findMany({ where: { restaurantId }, orderBy: { id: 'desc' }, take });
  return rows.map((r) => ({
    id: r.id,
    requestId: r.requestId,
    table: r.tableNumber,
    group: r.groupSlug,
    sefimTable: r.sefimTable,
    status: r.status,
    error: r.error,
    at: r.createdAt,
    sentAt: r.sentAt,
    lines: ((r.payload as { lines?: OrderLine[] }).lines || []).map((l) => ({ name: l.name, qty: l.qty })),
  }));
}

/** Panel: düşmeyen siparişi tekrar dene ya da "elle girdim" diye kapat. */
export async function orderAction(restaurantId: number, id: number, action: string): Promise<boolean> {
  const row = await prisma.sefimOrder.findFirst({ where: { id, restaurantId } });
  if (!row) return false;
  const p = row.payload as { lines?: unknown[]; missing?: unknown[] };
  // Eksik ürünlü sipariş yarım yazılmasın diye tekrar denenmez
  if (action === 'retry' && row.status === 'failed' && row.sefimTable && (p.lines || []).length && !(p.missing || []).length) {
    await prisma.sefimOrder.update({ where: { id }, data: { status: 'pending', error: null, tries: 0, createdAt: new Date() } });
    return true;
  }
  if (action === 'dismiss' && row.status !== 'sent') {
    await prisma.sefimOrder.update({ where: { id }, data: { status: 'cancelled' } });
    return true;
  }
  return false;
}
