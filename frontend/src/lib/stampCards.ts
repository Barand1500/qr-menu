/** Dijital damga kartı: müşteri oturumu yardımcıları (sipariş başlığı ve Avantajlar listesi). */

export type StampCard = {
  id: string;
  title: string;
  description: string;
  targetName: string;
  targetKind: 'product' | 'group';
  imageUrl: string | null;
  goal: number;
  progress: number;
  ready: number;
  total: number;
};

export function customerToken() {
  try {
    return localStorage.getItem('customer_token') || sessionStorage.getItem('customer_token');
  } catch {
    return null;
  }
}

/** Siparişe eklenir: giriş yapmış müşterinin siparişi onaylanınca damga kartına işlenir. */
export function customerOrderHeaders(): Record<string, string> {
  const token = customerToken();
  return token ? { 'X-Customer-Token': token } : {};
}

export async function fetchStampCards(restaurantId: number): Promise<StampCard[]> {
  const token = customerToken();
  if (!token) return [];
  const base = import.meta.env.VITE_API_URL || '';
  const res = await fetch(`${base}/api/customer/auth/stamps?restaurantId=${restaurantId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => null)) as { cards?: StampCard[] } | null;
  return Array.isArray(data?.cards) ? data!.cards : [];
}

/** Kart son açıldığında kaç damga vardı: yeni damgalar "basılarak" gelsin. */
const seenKey = (restaurantId: number, id: string) => `stamp_seen_${restaurantId}_${id}`;

export function readSeenStamps(restaurantId: number, id: string): number | null {
  try {
    const raw = localStorage.getItem(seenKey(restaurantId, id));
    return raw == null ? null : Number(raw);
  } catch {
    return null;
  }
}

export function writeSeenStamps(restaurantId: number, id: string, total: number) {
  try {
    localStorage.setItem(seenKey(restaurantId, id), String(total));
  } catch {
    /* depolama kapalı */
  }
}
