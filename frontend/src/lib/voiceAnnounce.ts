/**
 * Yeni sipariş ve masa çağrılarının sesli okunması:
 *   "Yeni sipariş, Masa 1: 2 Latte, 1 Su. Not: şekersiz."  ·  "Masa 1 garson çağırdı."  ·  "Bahçe 3 hesap istedi."
 * Zil (yönetim paneli) ve garson uygulaması yeni kayıtları buraya verir; aynı kayıt iki kez okunmaz.
 */
import { formatTableServiceLabel } from './tableContext';
import { parseOrderJson } from './tableRequestNotify';
import { announce } from './voiceSpeak';
import { normalizeSpeech } from './voiceNav';
import { parsePrice } from './voiceForm';
import type { VoiceAnswer } from './voiceAsk';

export type TableRequestLike = {
  id: number;
  type: string;
  tableNumber: string;
  groupSlug?: string | null;
  note?: string | null;
  orderJson?: string | null;
};

/** Kısa başlık (panel ve liste için): "Yeni sipariş", "Garson çağırdı" … */
export function requestKind(row: TableRequestLike): string {
  if (parseOrderJson(row.orderJson)) return 'Yeni sipariş';
  if (row.type === 'bill') return 'Hesap istedi';
  if (row.type === 'valet') return 'Vale çağırdı';
  if (row.type === 'hookah') return 'Nargileci çağırdı';
  return 'Garson çağırdı';
}

/** Okunacak tam cümle */
export function requestSentence(row: TableRequestLike): string {
  const table = formatTableServiceLabel(row.tableNumber, row.groupSlug);
  const order = parseOrderJson(row.orderJson);
  if (order) {
    const shown = order.items.slice(0, 4).map((item) => `${item.qty} ${item.name}`);
    const more = order.items.length - shown.length;
    const list = more > 0 ? `${shown.join(', ')} ve ${more} ürün daha` : shown.join(', ');
    return `Yeni sipariş, ${table}: ${list}.${order.note ? ` Not: ${order.note}.` : ''}`;
  }
  const note = row.type === 'valet' && row.note?.trim() ? ` ${row.note.trim()}.` : '';
  return `${table} ${requestKind(row).toLocaleLowerCase('tr')}.${note}`;
}

const spoken = new Set<number>();
/** Henüz okunmamış kayıtları okur (üçten fazlaysa özetler). */
export function announceRequests(rows: TableRequestLike[]) {
  const fresh = rows.filter((row) => !spoken.has(row.id));
  if (!fresh.length) return;
  fresh.forEach((row) => spoken.add(row.id));
  if (fresh.length > 3) {
    const orders = fresh.filter((row) => parseOrderJson(row.orderJson)).length;
    announce(
      `${fresh.length} yeni bildirim${orders ? `, ${orders} tanesi sipariş` : ''}. ${requestSentence(fresh[0])}`,
    );
    return;
  }
  fresh.forEach((row) => announce(requestSentence(row)));
}
/** Sayfa ilk açıldığında mevcut kayıtlar okunmasın diye "okundu" sayılır. */
export function markRequestsSpoken(rows: TableRequestLike[]) {
  rows.forEach((row) => spoken.add(row.id));
}

/* ───────────── Sesli soru: "sipariş geldi mi", "masa 1 ne istedi" ───────────── */

const NUMBER_WORD = /^(bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli)$/;
const REQUEST_WORD = /^(siparis|cagri|cagir|cagiran|cagiril|bildirim|hesap|garson|masa)/;
/** Sipariş/çağrı sorusu değilse null; "masa 5" geçiyorsa yalnız o masa */
export function parseRequestQuestion(text: string, asked: boolean): { table: string } | null {
  const norm = normalizeSpeech(text).split(/\s+/).filter(Boolean);
  if (!norm.some((w) => REQUEST_WORD.test(w))) return null;
  const joined = ` ${norm.join(' ')} `;
  if (!asked && !/ (geldi|gelen|oku|okur|neler|ne|istedi|bekleyen|var mi|varmi|mi|kac) /.test(joined)) return null;
  // "masa 1", "masa 1de", "masa on iki"
  const at = norm.findIndex((w) => /^masa/.test(w));
  const after = at >= 0 ? norm.slice(at + 1, at + 3).map((w) => (/^\d/.test(w) ? w.replace(/\D/g, '') : w)) : [];
  let count = 0;
  while (count < after.length && (/^\d+$/.test(after[count]) || NUMBER_WORD.test(after[count]))) count++;
  const table = count ? parsePrice(after.slice(0, count)).split(',')[0] : '';
  return { table };
}

export function answerRequests(rows: (TableRequestLike & { isRead: boolean })[], table: string): VoiceAnswer {
  const forTable = (row: TableRequestLike) => row.tableNumber.replace(/\D/g, '') === table;
  const list = table ? rows.filter(forTable).slice(0, 4) : rows.filter((row) => !row.isRead);
  const where = table ? `Masa ${table}` : '';
  if (!list.length)
    return {
      title: table ? `${where} için bir şey yok` : 'Yeni sipariş ya da çağrı yok',
      lines: [],
      items: [],
      speech: table ? `${where} için bekleyen bir şey yok.` : 'Yeni sipariş ya da çağrı yok.',
    };
  const orders = list.filter((row) => parseOrderJson(row.orderJson)).length;
  const calls = list.length - orders;
  return {
    title: table ? `${where}: ${list.length} kayıt` : `${list.length} yeni bildirim`,
    lines: [orders ? `${orders} sipariş` : '', calls ? `${calls} çağrı` : ''].filter(Boolean),
    items: list.map((row) => {
      const order = parseOrderJson(row.orderJson);
      return {
        key: `r${row.id}`,
        name: formatTableServiceLabel(row.tableNumber, row.groupSlug),
        meta: order ? order.items.map((item) => `${item.qty} ${item.name}`).join(', ') : requestKind(row),
      };
    }),
    speech: list.slice(0, 3).map(requestSentence).join(' ') + (list.length > 3 ? ` ${list.length - 3} bildirim daha var.` : ''),
  };
}
