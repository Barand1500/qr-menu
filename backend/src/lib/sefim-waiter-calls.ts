import { prisma } from './prisma.js';
import { normalizeSettings } from './sefim-sync.js';
import { tableCode } from './table-floor.js';

type Call = { type: string; tableNumber: string; groupSlug: string | null };
type QrGroup = { slug: string; tableCount: number; prefix: string | null };
type ActiveCall = { table: string; status: 1 | 2 };

export function activeSefimCalls(requests: Call[], groups: QrGroup[]): ActiveCall[] {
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
    // One row per table. A bill stays visible until its own request is closed.
    if (active.get(table) !== 2) active.set(table, status);
  }
  return [...active].sort(([a], [b]) => a.localeCompare(b)).map(([table, status]) => ({ table, status }));
}

export async function bridgeWaiterCalls(restaurantId: number, rawSettings: unknown) {
  if (!normalizeSettings(rawSettings).waiterCalls) return { enabled: false, calls: [] };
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

  return { enabled: true, calls: activeSefimCalls(requests, groups) };
}
