// Damga kartı (bellek içi veritabanı): kural okuma, onayda damga, çift sayım yok, hediye kullanma, oturum.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import jwt from 'jsonwebtoken';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'node_modules/.garson-check/stamp-cards.mjs');
await build({
  stdin: {
    contents:
      "export * from './src/lib/stamp-cards.ts'; export { normalizePointsRewards } from './src/lib/customer-admin.ts';",
    resolveDir: root,
    loader: 'ts',
  },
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
        b.onResolve({ filter: /\/config\.js$/ }, () => ({ path: 'config', namespace: 'test' }));
        b.onLoad({ filter: /.*/, namespace: 'test' }, (a) => ({
          loader: 'js',
          contents:
            a.path === 'prisma'
              ? 'export const prisma = globalThis.__db;'
              : "export const config = { jwtSecret: 'test-secret' };",
        }));
      },
    },
  ],
});

const SECRET = 'test-secret';
const tables = {
  setting: [],
  ledger: [],
  request: [],
  product: [
    { id: 1, restaurantId: 1, groupId: 10, imageUrl: '/u/kahve.jpg' },
    { id: 2, restaurantId: 1, groupId: 10, imageUrl: null },
    { id: 3, restaurantId: 1, groupId: 20, imageUrl: null },
  ],
  group: [{ id: 10, restaurantId: 1, imageUrl: null }],
  customer: [{ id: 7, authVersion: 0 }],
};
let seq = 1;
const inIds = (w, v) => !w || (w.in ? w.in.includes(v) : w === v);
globalThis.__db = {
  setting: {
    findFirst: async ({ where }) =>
      tables.setting.find((s) => s.restaurantId === where.restaurantId && s.key === where.key) ?? null,
  },
  tableServiceRequest: {
    findFirst: async ({ where }) =>
      tables.request.find((r) => r.id === where.id && r.restaurantId === where.restaurantId) ?? null,
  },
  product: {
    findMany: async ({ where }) =>
      tables.product.filter((p) => p.restaurantId === where.restaurantId && inIds(where.id, p.id)),
  },
  group: {
    findMany: async ({ where }) =>
      tables.group.filter((g) => g.restaurantId === where.restaurantId && inIds(where.id, g.id)),
  },
  menuCustomer: {
    findUnique: async ({ where }) => tables.customer.find((c) => c.id === where.id) ?? null,
  },
  menuCustomerLedger: {
    findMany: async ({ where }) =>
      tables.ledger.filter(
        (l) => l.restaurantId === where.restaurantId && l.customerId === where.customerId && l.kind === where.kind,
      ),
    create: async ({ data }) => {
      const row = { id: seq++, ...data };
      tables.ledger.push(row);
      return row;
    },
  },
};

const lib = await import(pathToFileURL(out).href + `?t=${Date.now()}`);

// 1) Kural okuma: damga kartı puan istemez, hedef 2–50, ürün ya da grup şart
const rules = lib.normalizePointsRewards([
  { id: 'kahve', kind: 'stamp', stampGoal: 3, productId: 1, productName: 'Türk Kahvesi' },
  { id: 'sicak', kind: 'stamp', stampGoal: 5, groupId: 10, groupName: 'Sıcak İçecekler' },
  { id: 'bos', kind: 'stamp', stampGoal: 10 },
  { id: 'tek', kind: 'stamp', stampGoal: 1, productId: 1 },
  { id: 'puan', kind: 'custom', title: 'Çay', pointsCost: 50 },
]);
assert.deepEqual(rules.map((r) => r.id), ['kahve', 'sicak', 'puan'], 'hedefsiz/ürünsüz kart atılır');
assert.equal(rules[0].pointsCost, 0);
assert.equal(rules[0].stampGoal, 3);
assert.equal(rules[0].title, '3 Türk Kahvesi alana 1 Türk Kahvesi bedava');
assert.equal(rules[2].stampGoal, null, 'puan ödülünde damga hedefi yok');
tables.setting.push({ restaurantId: 1, key: 'customer_points_rewards', value: JSON.stringify({ rules }) });

// 2) Oturum: geçerli müşteri token'ı → id; bozuk / eski sürüm → null
const token = jwt.sign({ typ: 'customer', customerId: 7, version: 0 }, SECRET);
assert.equal(await lib.customerIdFromRequest({ headers: { 'x-customer-token': token } }), 7);
assert.equal(await lib.customerIdFromRequest({ headers: {} }), null);
assert.equal(await lib.customerIdFromRequest({ headers: { 'x-customer-token': 'bozuk' } }), null);
const old = jwt.sign({ typ: 'customer', customerId: 7, version: 3 }, SECRET);
assert.equal(await lib.customerIdFromRequest({ headers: { 'x-customer-token': old } }), null, 'şifre değişince eski oturum sayılmaz');

// 3) Onayda damga: 2 kahve + 1 ürün2 (aynı grup) + 1 başka grup
tables.request.push({
  id: 50,
  restaurantId: 1,
  tableNumber: '3',
  orderJson: JSON.stringify({ customerId: 7, items: [{ productId: 1, qty: 2 }, { productId: 2, qty: 1 }, { productId: 3, qty: 4 }] }),
});
await lib.awardStampsForRequest(1, 50);
let cards = await lib.customerStampCards(1, 7);
const kahve = () => cards.find((c) => c.id === 'kahve');
const sicak = () => cards.find((c) => c.id === 'sicak');
assert.equal(kahve().total, 2, 'kahve kartına 2 damga');
assert.equal(sicak().total, 3, 'grup kartına 3 damga (kahve 2 + ürün2 1)');
assert.equal(kahve().imageUrl, '/u/kahve.jpg');

// 4) Aynı sipariş ikinci kez onaylansa da sayılmaz
await lib.awardStampsForRequest(1, 50);
cards = await lib.customerStampCards(1, 7);
assert.equal(kahve().total, 2, 'çift sayım yok');

// 5) Misafir siparişi ve admin önizleme masası damga almaz
tables.request.push({ id: 51, restaurantId: 1, tableNumber: '3', orderJson: JSON.stringify({ items: [{ productId: 1, qty: 5 }] }) });
tables.request.push({ id: 52, restaurantId: 1, tableNumber: 'admin', orderJson: JSON.stringify({ customerId: 7, items: [{ productId: 1, qty: 5 }] }) });
await lib.awardStampsForRequest(1, 51);
await lib.awardStampsForRequest(1, 52);
cards = await lib.customerStampCards(1, 7);
assert.equal(kahve().total, 2);

// 6) Hedef dolunca hediye hazır; erken kullanma reddedilir; kullanınca kalan damga devreder
assert.equal((await lib.changeStamps(1, 7, 'kahve', 'redeem', 1)).ok, false, 'hediye yokken kullanılamaz');
tables.request.push({ id: 53, restaurantId: 1, tableNumber: '4', orderJson: JSON.stringify({ customerId: 7, items: [{ productId: 1, qty: 2 }] }) });
await lib.awardStampsForRequest(1, 53);
cards = await lib.customerStampCards(1, 7);
assert.equal(kahve().total, 4);
assert.equal(kahve().ready, 1, '3 damgada 1 hediye');
assert.equal(kahve().progress, 1, 'artan 1 damga sonraki karta');
const redeemed = await lib.changeStamps(1, 7, 'kahve', 'redeem', 1);
assert.equal(redeemed.ok, true);
cards = redeemed.cards;
assert.equal(kahve().ready, 0);
assert.equal(kahve().total, 1);
const added = await lib.changeStamps(1, 7, 'kahve', 'add', 1);
assert.equal(added.cards.find((c) => c.id === 'kahve').total, 2, 'elle +1 damga');
assert.equal((await lib.changeStamps(1, 7, 'yok', 'add', 1)).ok, false);

// 7) Geri al: son hareket silinince kart da geri döner (toplam hareketlerden hesaplanır)
tables.ledger.pop();
cards = await lib.customerStampCards(1, 7);
assert.equal(kahve().total, 1);

console.log('PASS: damga kartı kuralı, müşteri oturumu, onayda damga, çift sayım yok, misafir/önizleme hariç, hediye kullan, elle damga, geri al.');
