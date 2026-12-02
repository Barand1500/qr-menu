import { prisma } from './prisma.js';
import { readSnapshot } from './sefim-link.js';
import { sefimTableFor } from './sefim-orders.js';
import { normalizeSettings, sefimTableFromGroups } from './sefim-sync.js';
import { tableCode } from './table-floor.js';

type Call = { type: string; tableNumber: string; groupSlug: string | null };
type QrGroup = { slug: string; tableCount: number; prefix: string | null };
type ActiveCall = { table: string; status: 1 | 2 };

export function activeSefimCalls(requests: Call[], groups: QrGroup[], resolveTable: (request: Call) => string | null = (request: Call) => request.tableNumber.trim().toLowerCase()): ActiveCall[] {
  const validByGroup = new Map<string, Set<string>>();
  const tableGroups = new Map<string, number>();
  for (const group of groups) {
    const codes = new Set<string>();
    for (let n = 1; n <= group.tableCount; n++) {
      const code = tableCode(n, group.prefix ?? '');
      if (code.length > 20) continue;
      codes.add(code);
      tableGroups.set(code, (tableGroups.get(code) ?? 0) + 1);
    }
    validByGroup.set(group.slug, codes);
  }

  const active = new Map<string, 1 | 2>();
  for (const request of requests) {
    const status = request.type === 'bill' ? 2 : request.type === 'waiter' || request.type === 'hookah' ? 1 : null;
    if (!status) continue;
    const table = request.tableNumber.trim().toLowerCase();
    const validGroup = request.groupSlug == null || validByGroup.get(request.groupSlug)?.has(table);
    if (!validGroup || tableGroups.get(table) !== 1) continue;
    const target = resolveTable(request);
    if (!target || target.length > 20 || /[\u0000-\u001f\u007f]/.test(target)) continue;
    // One row per table. A bill stays visible until its own request is closed.
    if (active.get(target) !== 2) active.set(target, status);
  }
  return [...active].sort(([a], [b]) => a.localeCompare(b)).map(([table, status]) => ({ table, status }));
}

export async function bridgeWaiterCalls(restaurantId: number, rawSettings: unknown, snapshot?: Parameters<typeof readSnapshot>[0]) {
  const settings = normalizeSettings(rawSettings);
  if (!settings.waiterCalls) return { enabled: false, calls: [] };
  const [requests, groups] = await Promise.all([
    prisma.tableServiceRequest.findMany({
      where: { restaurantId, isRead: false, orderJson: null, type: { in: ['waiter', 'hookah', 'bill'] } },
      select: { type: true, tableNumber: true, groupSlug: true },
    }),
    prisma.qrTableGroup.findMany({
      where: { restaurantId },
      select: { slug: true, prefix: true, tableCount: true },
    }),
  ]);

  const tableGroups = snapshot ? readSnapshot(snapshot)?.tables ?? [] : [];
  const orders = { ...settings.orders, target: 'table' as const };
  const resolveTable = snapshot ? (request: Call) =>
    sefimTableFor(orders, request.groupSlug, request.tableNumber)
    ?? sefimTableFromGroups(tableGroups, request.groupSlug, request.tableNumber)
    ?? null : undefined;
  return { enabled: true, calls: activeSefimCalls(requests, groups, resolveTable) };
}
