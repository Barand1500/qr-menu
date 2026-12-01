// Sipariş yönü kuyruğu: masa adı, porsiyon eşleme, kuyruk durumları, Çırak sonucu (bellek içi veritabanı).
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'node_modules/.garson-check/sefim-orders.mjs');
await build({
  entryPoints: [path.join(root, 'src/lib/sefim-orders.ts')],
  outfile: out,
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  logLevel: 'error',
  plugins: [
    {
      name: 'memory-db',
      setup(b) {
        b.onResolve({ filter: /\/prisma\.js$/ }, () => ({ path: 'prisma', namespace: 'test' }));
        b.onLoad({ filter: /.*/, namespace: 'test' }, () => ({ loader: 'js', contents: 'export const prisma = globalThis.__db;' }));
      },
    },
  ],
});

// ── bellek içi veritabanı (yalnızca gereken sorgular)
const T = { link: null, maps: [], requests: [], orders: [] };
let seq = 1;
const match = (row, where = {}) =>
  Object.entries(where).every(([k, v]) => {
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if ('lt' in v) return row[k] < v.lt;
      if ('in' in v) return v.in.includes(row[k]);
      return true;
    }
    return row[k] === v;
  });
const apply = (row, data) => {
  for (const [k, v] of Object.entries(data)) row[k] = v && typeof v === 'object' && 'increment' in v ? row[k] + v.increment : v;
};
globalThis.__db = {
  sefimLink: { findUnique: async () => T.link },
  sefimMap: { findMany: async ({ where }) => T.maps.filter((m) => match(m, where)) },
  tableServiceRequest: { findFirst: async ({ where }) => T.requests.find((r) => match(r, where)) || null },
  sefimOrder: {
    upsert: async ({ where, create }) => {
      const k = where.restaurantId_requestId;
      const old = T.orders.find((o) => o.restaurantId === k.restaurantId && o.requestId === k.requestId);
      if (old) return old;
      const row = { id: seq++, tries: 0, error: null, sentAt: null, sefimBillId: null, createdAt: new Date(), ...create };
      T.orders.push(row);
      return row;
    },
    updateMany: async ({ where, data }) => {
      const rows = T.orders.filter((o) => match(o, where));
      rows.forEach((r) => apply(r, data));
      return { count: rows.length };
    },
    findMany: async ({ where, take }) => T.orders.filter((o) => match(o, where)).slice(0, take),
    findFirst: async ({ where }) => T.orders.find((o) => match(o, where)) || null,
    update: async ({ where, data }) => apply(T.orders.find((o) => o.id === where.id), data),
  },
};

const m = await import(pathToFileURL(out).href);
const { sefimTableFor, variantParts, matchChoices, buildLines, queueSefimOrder, bridgeOrders, reportOrder, orderAction } = m;

// ── saf kurallar
const o = { enabled: true, target: 'table', separateTable: 'QR MENÜ', when: 'approved', print: true, computerName: '', tables: { salon: 'S-', bahce: 'B-' } };
assert.equal(sefimTableFor(o, 'salon', '5'), 'S-5');
assert.equal(sefimTableFor(o, 'bahce', 'b-07'), 'B-7');
assert.equal(sefimTableFor(o, 'teras', '5'), null, 'eşlenmemiş grup');
assert.equal(sefimTableFor({ ...o, target: 'separate' }, 'teras', '5'), 'QR MENÜ');
assert.deepEqual(variantParts('Et Dürüm (Büyük, Acılı)'), ['Büyük', 'Acılı']);
assert.deepEqual(variantParts('Ayran'), []);

const durum = { id: 26, name: 'ET DÜRÜM', group: 'DÜRÜM', price: 300, vat: 10, code: '', order: 1, choices: [{ id: 3, name: 'BÜYÜK', price: 350, order: 1, subs: [] }, { id: 4, name: 'KÜÇÜK', price: 250, order: 2, subs: [] }], options: [], tpl: [] };
const kahve = { id: 30, name: 'TÜRK KAHVESİ', group: 'SICAK', price: 60, vat: 10, code: '', order: 1, choices: [{ id: 7, name: 'Şeker', price: 0, order: 1, subs: [{ id: 71, name: 'Orta', price: 0, order: 1 }, { id: 72, name: 'Sade', price: 0, order: 2 }] }], options: [], tpl: [] };
assert.deepEqual(matchChoices(durum, ['Büyük', 'Acılı']), { c1: 3, c2: -1, options: 'Acılı' });
assert.deepEqual(matchChoices(kahve, ['Sade']), { c1: 7, c2: 72, options: '' });
assert.deepEqual(matchChoices(durum, []), { c1: -1, c2: -1, options: '' });

const snap = new Map([[26, durum], [30, kahve]]);
const pmap = new Map([[10, 26], [11, 30]]);
const built = buildLines([{ productId: 10, name: 'Et Dürüm (Büyük)', qty: 2, price: 350 }, { productId: 11, name: 'Türk Kahvesi (Sade)', qty: 1, price: 60 }], 'Acele lütfen', pmap, snap);
assert.deepEqual(built.missing, []);
assert.equal(built.lines[0].pid, 26);
assert.equal(built.lines[0].c1, 3);
assert.equal(built.lines[0].qty, 2);
assert.equal(built.lines[0].comment, 'Acele lütfen', 'not ilk satırda');
assert.equal(built.lines[1].c2, 72);
assert.deepEqual(buildLines([{ productId: 99, name: 'Menüde var Şefim\'de yok', qty: 1, price: 5 }], '', pmap, snap).missing, ["Menüde var Şefim'de yok"]);

const withExtras = { ...kahve, options: [{ items: [{ id: '8', name: 'PEYNIR', quantitative: true }] }] };
const picks = [
  { groupId: 'main', optionId: 'sf_c1_7', label: 'Main', qty: 1 },
  { groupId: 'sub', optionId: 'sf_c2_72', label: 'Sub', qty: 1 },
  { groupId: 'extras', optionId: 'sf_o_8', label: 'Cheese', qty: 5 },
];
const structured = buildLines([{ productId: 11, name: 'Translated', price: 110, selections: picks }], '', pmap, new Map([[30, withExtras]]));
assert.equal(structured.lines[0].name, [kahve.name, kahve.choices[0].name, kahve.choices[0].subs[1].name].join('.'));
assert.equal(structured.lines[0].options, '5xPEYNIR');
assert.equal(structured.lines[0].c2, 72);
assert.deepEqual(buildLines([{ productId: 11, name: 'Stale', selections: [{ groupId: 'sub', optionId: 'sf_c2_999' }] }], '', pmap, snap).missing, ['Stale']);

// ── kuyruk
const snapshot = JSON.stringify({ groups: [], templates: [], products: [durum, kahve], notes: [], scope: null });
const setLink = (orders) => (T.link = { restaurantId: 1, tokenHash: 'x', snapshot, settings: { orders } });
T.maps = [{ restaurantId: 1, kind: 'product', sefimKey: '26', localId: 10 }, { restaurantId: 1, kind: 'product', sefimKey: '30', localId: 11 }];
const req = (id, items, extra = {}) => T.requests.push({ id, restaurantId: 1, tableNumber: '5', groupSlug: 'salon', orderJson: JSON.stringify({ items, note: null, ...extra }) });
req(1, [{ productId: 10, name: 'Et Dürüm (Büyük)', qty: 1, price: 350 }]);
req(2, [{ productId: 99, name: 'Bilinmeyen', qty: 1, price: 5 }]);
req(3, [{ productId: 11, name: 'Türk Kahvesi', qty: 1, price: 60 }], { source: 'admin' });
req(4, [{ productId: 11, name: 'Türk Kahvesi', qty: 1, price: 60 }]);

setLink({ ...o, enabled: false });
await queueSefimOrder(1, 1, 'created');
assert.equal(T.orders.length, 0, 'ayar kapalıyken hiçbir şey kuyruğa girmez');

setLink(o);
await queueSefimOrder(1, 1, 'created');
await queueSefimOrder(1, 1, 'created');
assert.equal(T.orders.length, 1, 'aynı sipariş iki kez girmez');
assert.equal(T.orders[0].status, 'held', 'garson onayı bekler');
assert.equal(T.orders[0].sefimTable, 'S-5');
assert.equal((await bridgeOrders(1)).orders.length, 0, 'onaysız sipariş Çırak\'a verilmez');
await queueSefimOrder(1, 1, 'approved');
let batch = (await bridgeOrders(1)).orders;
assert.equal(batch.length, 1);
assert.equal(batch[0].ext, `QR-${T.orders[0].id}`);
assert.equal(batch[0].table, 'S-5');
assert.equal(batch[0].lines[0].c1, 3);

await queueSefimOrder(1, 2, 'created');
assert.equal(T.orders[1].status, 'failed', 'eksik ürünlü sipariş yarım yazılmaz');
assert.match(T.orders[1].error, /karşılığı yok/);
assert.equal(await orderAction(1, T.orders[1].id, 'retry'), false, 'eksik ürünlü sipariş tekrar denenemez');
assert.equal(await orderAction(1, T.orders[1].id, 'dismiss'), true);
assert.equal(T.orders[1].status, 'cancelled');

await queueSefimOrder(1, 3, 'created');
assert.equal(T.orders.length, 2, 'garsonun/yöneticinin eklediği sipariş kuyruğa girmez');

setLink({ ...o, when: 'instant' });
await queueSefimOrder(1, 4, 'created');
assert.equal(T.orders[2].status, 'pending', 'hemen gönder modunda doğrudan bekleyen');

// ── Çırak sonucu
const first = T.orders[0];
await reportOrder(1, { id: first.id, ok: false, retry: true, error: 'Şefim kapalı' });
assert.equal(first.status, 'pending');
assert.equal(first.tries, 1);
await reportOrder(1, { id: first.id, ok: true, billId: 233504 });
assert.equal(first.status, 'sent');
assert.equal(first.sefimBillId, 233504);
await reportOrder(1, { id: first.id, ok: false, error: 'geç gelen hata' });
assert.equal(first.status, 'sent', 'yazılmış sipariş sonradan hataya düşmez');
assert.equal(await reportOrder(2, { id: first.id, ok: true }), false, 'başka restoranın siparişi');

const third = T.orders[2];
for (let i = 0; i < 5; i++) await reportOrder(1, { id: third.id, ok: false, retry: true, error: 'bağlanamadı' });
assert.equal(third.status, 'failed', 'birkaç denemeden sonra elle girilmeli');
assert.equal(await orderAction(1, third.id, 'retry'), true);
assert.equal(third.status, 'pending');

third.createdAt = new Date(Date.now() - 21 * 60_000);
assert.equal((await bridgeOrders(1)).orders.length, 0, 'çok bekleyen sipariş geç düşmesin');
assert.equal(third.status, 'failed');

// ── masa grupları Şefim'den geldiyse önek yazmaya gerek yok
const tablesSnap = JSON.stringify({ groups: [], templates: [], products: [durum, kahve], notes: [], scope: null, tables: [{ id: 3, name: 'SALON', prefix: 'S-', count: 20 }, { id: 1005, name: 'VIP', prefix: 'PATRON,MÜZİSYEN', count: 0 }] });
T.link = { restaurantId: 1, tokenHash: 'x', snapshot: tablesSnap, settings: { orders: { ...o, tables: {}, when: 'instant' } } };
T.requests.push({ id: 10, restaurantId: 1, tableNumber: '2', groupSlug: 'vip', orderJson: JSON.stringify({ items: [{ productId: 11, name: 'Türk Kahvesi', qty: 1, price: 60 }] }) });
T.requests.push({ id: 11, restaurantId: 1, tableNumber: 's-7', groupSlug: 'salon', orderJson: JSON.stringify({ items: [{ productId: 11, name: 'Türk Kahvesi', qty: 1, price: 60 }] }) });
T.requests.push({ id: 12, restaurantId: 1, tableNumber: 's-21', groupSlug: 'salon', orderJson: JSON.stringify({ items: [{ productId: 11, name: 'Türk Kahvesi', qty: 1, price: 60 }] }) });
for (const id of [10, 11, 12]) await queueSefimOrder(1, id, 'created');
const byReq = (id) => T.orders.find((x) => x.requestId === id);
assert.equal(byReq(10).sefimTable, 'MÜZİSYEN', 'adlı masa');
assert.equal(byReq(11).sefimTable, 'S-7', 'numaralı masa');
assert.equal(byReq(12).status, 'failed', "Şefim'de olmayan masa numarası elle girilir");

console.log('sefim-orders testleri geçti');
