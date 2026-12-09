// Uçtan uca (bellek içi veritabanı): panel kodu → Çırak eşleşir → görüntü gönderir → menü güncellenir.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import express from 'express';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'node_modules/.garson-check/sefim-routes.mjs');
await build({
  entryPoints: [path.join(root, 'src/routes/sefim.ts')],
  outfile: out,
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  logLevel: 'error',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  plugins: [
    {
      name: 'memory-db',
      setup(b) {
        b.onResolve({ filter: /\/prisma\.js$/ }, () => ({ path: 'prisma', namespace: 'test' }));
        b.onResolve({ filter: /\/lib\/auth\.js$/ }, () => ({ path: 'auth', namespace: 'test' }));
        b.onLoad({ filter: /.*/, namespace: 'test' }, (a) => ({
          loader: 'js',
          contents:
            a.path === 'prisma'
              ? 'export const prisma = globalThis.__db;'
              : "export const authRequired=(req,res,next)=>{if(!req.headers['x-user'])return res.sendStatus(401);req.user={userId:1,restaurantId:Number(req.headers['x-restaurant']||1)};next();};export const getRestaurantId=async req=>req.user?.restaurantId??null;",
        }));
      },
    },
  ],
});

// ── basit bellek içi Prisma
const tables = { sefimLink: [], sefimMap: [], group: [], product: [], currency: [], qrTableGroup: [{ id: 1, restaurantId: 1, slug: 'salon', name: 'Salon', tableCount: 12, prefix: '', sortOrder: 0, tableStyles: { 3: { colorId: 'mavi' } } }, { id: 2, restaurantId: 1, slug: 'teras', name: 'Teras', tableCount: 8, prefix: '', sortOrder: 1, tableStyles: {} }], sefimOrder: [], tableServiceRequest: [], restaurant: [{ id: 1, name: 'Test Dürüm' }] };
let seq = 100;
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const matches = (row, where = {}) =>
  Object.entries(where).every(([k, v]) => {
    if (k === 'restaurantId_kind_sefimKey') return row.restaurantId === v.restaurantId && row.kind === v.kind && row.sefimKey === v.sefimKey;
    if (k === 'NOT') return !matches(row, v);
    if (k === 'restaurantId_slug') return row.restaurantId === v.restaurantId && row.slug === v.slug;
    if (v && typeof v === 'object' && Array.isArray(v.in)) return v.in.includes(row[k]);
    if (v && typeof v === 'object' && !(v instanceof Date) && 'gt' in v) return row[k] > v.gt;
    return row[k] === v;
  });
const pick = (row, select) => (select ? Object.fromEntries(Object.keys(select).map((k) => [k, row[k]])) : row);
const applyData = (row, data) => {
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v === 'object' && 'increment' in v) row[k] = (row[k] || 0) + v.increment;
    else if (k === 'group' && v?.connect) row.groupId = v.connect.id;
    else row[k] = v instanceof Date ? v : clone(v);
  }
  row.updatedAt = new Date();
};
function model(name, defaults = () => ({})) {
  const rows = tables[name];
  return {
    findUnique: async ({ where, select, include }) => {
      const r = rows.find((x) => matches(x, where));
      if (!r) return null;
      const res = { ...pick(r, select) };
      if (include?.restaurant) res.restaurant = tables.restaurant.find((x) => x.id === r.restaurantId);
      return res;
    },
    findFirst: async ({ where }) => rows.find((x) => matches(x, where)) || null,
    findMany: async ({ where, select } = {}) => rows.filter((x) => matches(x, where)).map((r) => pick(r, select)),
    create: async ({ data }) => {
      const row = { ...defaults(), ...clone(data), createdAt: new Date(), updatedAt: new Date() };
      if (row.id == null && name !== 'sefimLink') row.id = ++seq;
      rows.push(row);
      return row;
    },
    update: async ({ where, data }) => {
      const r = rows.find((x) => matches(x, where));
      if (!r) throw new Error(`${name} yok`);
      applyData(r, data);
      return r;
    },
    updateMany: async ({ where, data }) => {
      const hit = rows.filter((x) => matches(x, where));
      hit.forEach((r) => applyData(r, data));
      return { count: hit.length };
    },
    deleteMany: async ({ where }) => {
      const before = rows.length;
      for (let i = rows.length - 1; i >= 0; i--) if (matches(rows[i], where)) rows.splice(i, 1);
      return { count: before - rows.length };
    },
    upsert: async ({ where, create, update }) => {
      const r = rows.find((x) => matches(x, where));
      if (r) {
        applyData(r, update);
        return r;
      }
      const row = { id: ++seq, ...clone(create) };
      rows.push(row);
      return row;
    },
    aggregate: async ({ where }) => {
      const hit = rows.filter((x) => matches(x, where));
      return { _max: { sortOrder: hit.length ? Math.max(...hit.map((x) => x.sortOrder || 0)) : null } };
    },
  };
}
const db = {
  sefimLink: model('sefimLink', () => ({ bridgeNote: null, bridgeVersion: null, settingsVer: 1, tokenHash: null, pairHash: null, snapshot: null, snapshotHash: null, appliedKey: null, lastSeenAt: null })),
  tableServiceRequest: model('tableServiceRequest'),
  sefimMap: model('sefimMap', () => ({ hiddenBySync: false, sefimGroup: null, manual: false })),
  group: model('group', () => ({ isActive: true, parentId: null })),
  product: model('product', () => ({ isActive: true, optionGroups: [] })),
  currency: model('currency', () => ({ isActive: true })),
  setting: { findUnique: async ({ where }) => where.restaurantId_key.restaurantId === 1 ? { value: 'USD' } : null },
  qrTableGroup: model('qrTableGroup'),
  sefimOrder: model('sefimOrder'),
  $transaction: async (fn) => fn(db),
};
tables.currency.push({ id: 1, code: 'TRY', isActive: true });
tables.currency.push({ id: 3, code: 'USD', isActive: true });
globalThis.__db = db;

const { sefimAdminRouter, sefimBridgeRouter } = await import(pathToFileURL(out).href);
const app = express();
app.use(express.json({ limit: '10mb' }));
app.use('/api/admin/sefim', sefimAdminRouter);
app.use('/api/sefim', sefimBridgeRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const call = async (method, url, body, headers = {}) => {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const admin = { 'x-user': '1', 'x-restaurant': '1' };

try {
  // restoranın elle eklediği bir ürün ve grup zaten var
  tables.group.push({ id: 1, restaurantId: 1, parentId: null, sortOrder: 1, isActive: true, i18n: { tr: { name: 'İçecekler' }, en: { name: 'Drinks' } } });
  tables.product.push({ id: 2, restaurantId: 1, groupId: 1, currencyId: 1, price: 35, sortOrder: 1, isActive: true, optionGroups: [], i18n: { tr: { name: 'Ayran', description: 'Ev yapımı' }, en: { name: 'Ayran' } }, imageUrl: '/u/ayran.jpg' });

  // 1) panel kod üretir
  assert.equal((await call('POST', '/api/admin/sefim/pair-code')).status, 401, 'giriş yapmadan kod alınamaz');
  const code = (await call('POST', '/api/admin/sefim/pair-code', null, admin)).body.code;
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

  // 2) Çırak kodla eşleşir (küçük harf / tiresiz de olur); kod ikinci kez kullanılamaz
  assert.equal((await call('POST', '/api/sefim/pair', { code: 'AAAA-AAAA' })).status, 400);
  const pair = await call('POST', '/api/sefim/pair', { code: code.toLowerCase().replace('-', ''), device: 'KASA-PC' });
  assert.equal(pair.status, 200);
  assert.equal(pair.body.restaurant, 'Test Dürüm');
  const token = pair.body.token;
  assert.equal((await call('POST', '/api/sefim/pair', { code })).status, 400, 'tek kullanımlık');
  const bearer = { Authorization: `Bearer ${token}` };
  assert.equal((await call('POST', '/api/sefim/push', { unchanged: true }, { Authorization: 'Bearer crk_yanlisyanlisyanlisyanlis' })).status, 401);

  // 3) ilk görüntü → menü otomatik dolar
  const snapshot = {
    groups: [{ name: '$Trendyol', count: 5000 }, { name: 'İÇECEKLER', count: 2 }, { name: 'DÜRÜMLER', count: 1 }],
    templates: [{ id: 1, name: 'PAKET' }],
    scope: null,
    products: [
      { id: 41, name: 'AYRAN', group: 'İÇECEKLER', price: 40, tpl: [{ t: 1, c1: 0, c2: 0, p: 45 }] },
      { id: 42, name: 'KOLA', group: 'İÇECEKLER', price: 60 },
      { id: 1021, name: 'TAVUK DÜRÜM', group: 'DÜRÜMLER', price: 0, choices: [{ id: 1, name: '80 GR', price: 275 }, { id: 2, name: '100 GR', price: 315 }] },
    ],
  };
  let push = await call('POST', '/api/sefim/push', { snapshot }, bearer);
  assert.equal(push.status, 200);
  assert.deepEqual(push.body.applied && [push.body.applied.create, push.body.applied.link, push.body.applied.price, push.body.applied.groups], [2, 1, 1, 1]);
  assert.equal(push.body.config.intervalSec, 60);
  const ayran = tables.product.find((p) => p.id === 2);
  assert.equal(ayran.price, 40, 'elle eklenen ayran eşleşti, fiyatı güncellendi');
  assert.equal(ayran.currencyId, 1, 'eşleşen ürünün mevcut para birimi korunur');
  assert.equal(ayran.i18n.tr.description, 'Ev yapımı', 'açıklama korunur');
  assert.equal(ayran.imageUrl, '/u/ayran.jpg', 'fotoğraf korunur');
  assert.equal(tables.product.filter((p) => p.i18n.tr.name === 'Ayran').length, 1, 'kopya açılmaz');
  const durum = tables.product.find((p) => p.i18n.tr.name === 'Tavuk Dürüm');
  assert.equal(durum.price, 275);
  assert.equal(durum.currencyId, 3, 'yeni Şefim ürünü işletmenin varsayılan para birimini kullanır');
  assert.equal(durum.optionGroups[0].name, 'Porsiyon');
  const durumGroup = tables.group.find((g) => g.id === durum.groupId);
  assert.equal(durumGroup.i18n.tr.name, 'Dürümler', 'yeni grup düzgün adla açılır');
  assert.equal(tables.product.find((p) => p.i18n.tr.name === 'Kola').groupId, 1, 'var olan İçecekler grubu kullanılır');
  assert.ok(!tables.product.some((p) => /trendyol/i.test(p.i18n.tr.name)));

  // 4) değişmedi sinyali: hiçbir şey yapılmaz
  const hash = push.body.hash;
  push = await call('POST', '/api/sefim/push', { unchanged: true, hash }, bearer);
  assert.equal(push.body.applied, null);

  // 5) Şefim'de fiyat değişti + kola silindi
  const snap2 = { ...snapshot, products: [{ ...snapshot.products[0], price: 50 }, snapshot.products[2]] };
  push = await call('POST', '/api/sefim/push', { snapshot: snap2 }, bearer);
  assert.equal(push.body.applied.price, 1);
  assert.equal(push.body.applied.hide, 1);
  assert.equal(ayran.price, 50);
  const kola = tables.product.find((p) => p.i18n.tr.name === 'Kola');
  assert.equal(kola.isActive, false, 'silinen ürün gizlenir');

  // 6) panel: onaylı moda geç, PAKET fiyatını seç → otomatik uygulanmaz, önizlemede bekler
  let state = (await call('PUT', '/api/admin/sefim/settings', { ...(await call('GET', '/api/admin/sefim', null, admin)).body.settings, autoApply: false, price: 't:1' }, admin)).body;
  assert.equal(state.linked, true);
  assert.equal(state.online, true);
  assert.equal(state.device, 'KASA-PC');
  assert.deepEqual(state.groups.map((g) => [g.name, g.system, g.on]), [['$Trendyol', true, false], ['İÇECEKLER', false, true], ['DÜRÜMLER', false, true]]);
  assert.equal(state.preview.summary.price, 1, 'Ayran PAKET fiyatına geçecek');
  push = await call('POST', '/api/sefim/push', { unchanged: true, hash: push.body.hash }, bearer);
  assert.equal(push.body.applied, null, 'onaylı modda kendiliğinden uygulanmaz');
  assert.equal(ayran.price, 50);
  const prev = (await call('GET', '/api/admin/sefim/preview', null, admin)).body;
  assert.deepEqual(prev.ops.map((o) => [o.k, o.name, o.oldPrice, o.price]), [['update', 'Ayran', 50, 45]]);
  const applied = await call('POST', '/api/admin/sefim/apply', null, admin);
  assert.equal(applied.status, 200);
  assert.equal(ayran.price, 45);
  assert.equal(applied.body.state.preview.pending, false);
  assert.ok(applied.body.state.history.length >= 3);

  // 6b) yanlış özetle "değişmedi" → sunucu tam görüntü ister, menüye dokunmaz
  const before = JSON.stringify(tables.product);
  push = await call('POST', '/api/sefim/push', { unchanged: true, hash: 'baska' }, bearer);
  assert.equal(push.body.resend, true);
  push = await call('POST', '/api/sefim/push', {}, bearer);
  assert.equal(push.body.resend, true, 'görüntüsüz istek boş görüntü olarak kaydedilmez');
  assert.equal(JSON.stringify(tables.product), before);
  // 6c) Çırak Şefim'i okuyamadı → panelde görünür, menüye dokunulmaz
  push = await call('POST', '/api/sefim/push', { problem: 'Şefim veritabanına bağlanılamadı', version: '1.0.0' }, bearer);
  assert.equal(push.status, 200);
  state = (await call('GET', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.bridgeNote, 'Şefim veritabanına bağlanılamadı');
  assert.equal(state.bridgeVersion, '1.0.0');
  assert.equal(JSON.stringify(tables.product), before);
  await call('POST', '/api/sefim/push', { snapshot: snap2, version: '1.0.0' }, bearer);
  assert.equal((await call('GET', '/api/admin/sefim', null, admin)).body.bridgeNote, null, 'sorun geçince not silinir');

  // 6d) Çırak kapatıldı → panel hemen çevrimdışı/kapatıldı der; tekrar açılınca düzelir
  await call('POST', '/api/sefim/push', { bye: true, version: '1.0.2' }, bearer);
  state = (await call('GET', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.online, false);
  assert.equal(state.closed, true);
  assert.equal(state.bridgeNote, null, 'kapanış notu sorun gibi gösterilmez');
  await call('POST', '/api/sefim/push', { snapshot: snap2, version: '1.0.2' }, bearer);
  state = (await call('GET', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.online, true);
  assert.equal(state.closed, false);

  // 6e) "Önce ben bakayım" paneli: ürün ürün karar
  tables.group.push({ id: 50, restaurantId: 1, parentId: null, sortOrder: 9, isActive: true, i18n: { tr: { name: 'Burgerler' } } });
  tables.product.push({ id: 900, restaurantId: 1, groupId: 50, price: 100, sortOrder: 1, isActive: true, optionGroups: [], i18n: { tr: { name: 'Klasik Burger', description: 'Ev yapımı köfte' } }, imageUrl: '/u/burger.jpg' });
  tables.product.push({ id: 901, restaurantId: 1, groupId: 1, price: 20, sortOrder: 5, isActive: true, optionGroups: [], i18n: { tr: { name: 'Su' } } });
  const snap3 = {
    ...snapshot,
    groups: [...snapshot.groups, { name: 'BURGERLER', count: 1 }, { name: 'DENEMELER', count: 1 }],
    products: [
      ...snap2.products,
      { id: 500, name: 'KLASİK MEGA BURGER', group: 'BURGERLER', price: 150 },
      { id: 76860, name: 'ERCAN', group: 'DENEMELER', price: 100, options: [
        { id: 'c4', name: 'AROMA', items: [{ id: 100, name: 'CILEK', price: 0 }] },
        { id: 'c5', name: 'KURUYEMIS', max: 99, items: [{ id: 101, name: 'FISTIK', price: 10, quantitative: true }] },
      ] },
      { id: 501, name: 'COLA ZERO', group: 'İÇECEKLER', price: 45 },
      { id: 502, name: 'SU', group: 'İÇECEKLER', price: 15 },
    ],
  };
  await call('POST', '/api/sefim/push', { snapshot: snap3 }, bearer);
  let review = (await call('GET', '/api/admin/sefim/review', null, admin)).body;
  const st = (sid) => review.items.find((i) => i.sid === sid)?.status;
  assert.equal(st(500), 'new', 'adı farklı burger yeni görünür');
  assert.equal(st(501), 'new');
  assert.equal(st(502), 'link', 'aynı adlı Su için eşleşme önerisi');
  assert.equal(review.items.find((i) => i.sid === 502).local.name, 'Su');
  assert.equal(review.items.find((i) => i.sid === 500).sefim.name, 'Klasik Mega Burger');
  // bağlama penceresi: menüdeki ürünler
  const localList = (await call('GET', '/api/admin/sefim/local', null, admin)).body;
  assert.ok(localList.some((p) => p.id === 900 && p.linkedTo === null && p.group === 'Burgerler'));
  // elle bağla: Klasik Mega Burger → Klasik Burger (ad korunur, fiyat gelir)
  let r = await call('POST', '/api/admin/sefim/items/500', { action: 'link', localId: 900 }, admin);
  assert.equal(r.status, 200);
  const burger = tables.product.find((p) => p.id === 900);
  assert.equal(burger.i18n.tr.name, 'Klasik Burger', 'elle bağlanınca menüdeki ad korunur');
  assert.equal(burger.price, 150, "fiyat Şefim'den gelir");
  assert.equal(burger.imageUrl, '/u/burger.jpg');
  assert.equal(r.body.review.items.find((i) => i.sid === 500).manual, true);
  assert.equal(r.body.review.items.find((i) => i.sid === 500).status, 'same');
  assert.equal((await call('GET', '/api/admin/sefim/local', null, admin)).body.find((p) => p.id === 900).linkedTo, 500);
  // atla: tümü uygulansa da gelmez
  await call('POST', '/api/admin/sefim/items/501', { action: 'skip' }, admin);
  await call('POST', '/api/admin/sefim/apply', null, admin);
  assert.ok(!tables.product.some((p) => p.i18n.tr.name === 'Cola Zero'), 'atlanan ürün eklenmez');
  review = (await call('GET', '/api/admin/sefim/review', null, admin)).body;
  assert.equal(st(501), 'skip');
  const ercan = tables.product.find((p) => p.i18n.tr.name === 'Ercan');
  assert.equal(st(76860), 'same', 'applied option groups do not reappear in review');
  assert.equal(ercan.optionGroups.find((g) => g.id === 'sf_oc_c4').type, 'choice');
  const nuts = ercan.optionGroups.find((g) => g.id === 'sf_oc_c5');
  assert.equal(nuts.type, 'multi');
  assert.equal(nuts.options[0].price, 10);
  assert.equal(nuts.options[0].quantitative, true);
  // tam uygulama aynı adlı Su'yu eşleştirdi; yine de ayrı ürün olarak ekle
  assert.equal(tables.product.filter((p) => p.i18n.tr.name === 'Su').length, 1);
  r = await call('POST', '/api/admin/sefim/items/502', { action: 'new' }, admin);
  assert.equal(r.status, 200);
  assert.equal(tables.product.filter((p) => p.i18n.tr.name === 'Su').length, 2, 'aynı adlı ürün olsa da yeni eklendi');
  // atlamayı geri al, sadece o ürünü uygula
  tables.currency.find((currency) => currency.code === 'USD').isActive = false;
  await call('POST', '/api/admin/sefim/items/501', { action: 'unskip' }, admin);
  const one = await call('POST', '/api/admin/sefim/apply', { sids: ['501'] }, admin);
  assert.equal(one.body.summary.create, 1);
  assert.equal(tables.product.find((p) => p.i18n.tr.name === 'Cola Zero')?.currencyId, 1, 'pasif varsayılan yerine TRY kullanılır');
  assert.equal((await call('POST', '/api/admin/sefim/items/999999', { action: 'link', localId: 900 }, admin)).status, 400, 'listede olmayan ürün');
  assert.equal((await call('POST', '/api/admin/sefim/items/502', { action: 'link', localId: 424242 }, admin)).status, 400, 'menüde olmayan ürüne bağlanamaz');

  // 6b) masa grupları Şefim'den gelsin: Salon güncellenir (stil korunur), Teras kalkar, VIP adlı masalarla gelir, JOKER (masasız) atlanır
  const groupsBefore = tables.qrTableGroup.length;
  state = (await call('PUT', '/api/admin/sefim/settings', { ...state.settings, tableGroups: 'keep' }, admin)).body;
  const withTables = { ...snapshot, tables: [{ id: 1, name: 'BAHÇE', prefix: 'B-', count: 24 }, { id: 3, name: 'SALON', prefix: 'S-', count: 20 }, { id: 1005, name: 'VIP', prefix: 'PATRON,MÜZİSYEN', count: 0 }, { id: 1006, name: 'JOKER', prefix: '', count: 0 }] };
  await call('POST', '/api/sefim/push', { snapshot: withTables }, bearer);
  assert.equal(tables.qrTableGroup.length, groupsBefore, 'mevcut dursun iken gruplara dokunulmaz');
  state = (await call('PUT', '/api/admin/sefim/settings', { ...state.settings, tableGroups: 'sefim' }, admin)).body;
  assert.deepEqual(tables.qrTableGroup.map((g) => g.slug).sort(), ['bahce', 'salon', 'vip'], 'Şefim gruplarıyla aynı');
  const salon = tables.qrTableGroup.find((g) => g.slug === 'salon');
  assert.equal(salon.tableCount, 20);
  assert.equal(salon.prefix, 's');
  assert.equal(salon.name, 'Salon');
  assert.equal(salon.tableStyles[3].colorId, 'mavi', 'masa tasarımı korunur');
  const vip = tables.qrTableGroup.find((g) => g.slug === 'vip');
  assert.equal(vip.tableCount, 2);
  assert.equal(vip.tableStyles[2].name, 'MÜZİSYEN');
  assert.equal(state.tables.length, 3);
  assert.equal(state.qrGroups.length, 3);
  assert.deepEqual(state.orders, []);

  const replacementCode = (await call('POST', '/api/admin/sefim/pair-code', null, admin)).body.code;
  state = (await call('GET', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.linked, true);
  assert.equal(state.pairPending, true);
  const replacement = await call('POST', '/api/sefim/pair', { code: replacementCode, device: 'KASA-PC' });
  assert.equal(replacement.status, 200);
  state = (await call('GET', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.pairPending, false);
  assert.equal(state.online, false);
  assert.equal(state.bridgeVersion, null);
  assert.equal((await call('POST', '/api/sefim/push', { unchanged: true, hash }, bearer)).status, 401);
  const replacementBearer = { Authorization: `Bearer ${replacement.body.token}` };
  assert.equal((await call('POST', '/api/sefim/push', { snapshot: snap3, version: '1.3.1' }, replacementBearer)).status, 200);
  state = (await call('GET', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.online, true);
  assert.equal(state.bridgeVersion, '1.3.1');

  const readCalls = (auth = replacementBearer) => call('GET', '/api/sefim/waiter-calls', null, auth);
  assert.equal((await readCalls(bearer)).status, 401);
  assert.deepEqual((await readCalls()).body, { enabled: false, calls: [] });
  const callSettings = { ...state.settings, waiterCalls: true, orders: { ...state.settings.orders, tables: { bahce: 'B-' } } };
  assert.equal((await call('PUT', '/api/admin/sefim/settings', callSettings, admin)).status, 200);
  const openCall = { restaurantId: 1, tableNumber: 'b-1', groupSlug: 'bahce', isRead: false, orderJson: null };
  const waiter = { ...openCall, type: 'waiter' };
  const hookah = { ...openCall, type: 'hookah' };
  const bill = { ...openCall, type: 'bill' };
  tables.tableServiceRequest.push(waiter, hookah, bill,
    { ...openCall, tableNumber: 'b-2', type: 'waiter', orderJson: '{}' },
    { ...openCall, tableNumber: 'b-3', type: 'valet' },
    { ...openCall, tableNumber: 'b-4', type: 'bill', restaurantId: 2 },
    { ...openCall, tableNumber: 'b-999', type: 'bill' },
  );
  assert.deepEqual((await readCalls()).body, { enabled: true, calls: [{ table: 'b-1', status: 2 }] });
  assert.deepEqual((await call('GET', '/api/sefim/waiter-calls?sefimTable=1', null, replacementBearer)).body, { enabled: true, calls: [{ table: 'B-1', status: 2 }] });
  bill.isRead = true;
  waiter.isRead = true;
  assert.deepEqual((await readCalls()).body, { enabled: true, calls: [{ table: 'b-1', status: 1 }] });
  hookah.isRead = true;
  assert.deepEqual((await readCalls()).body, { enabled: true, calls: [] });
  console.log('sefim-waiter-calls: mixed calls, resolve, unsupported calls, and tenant isolation passed');

  // 7) bağlantıyı kes → eski anahtar çalışmaz
  state = (await call('DELETE', '/api/admin/sefim', null, admin)).body;
  assert.equal(state.linked, false);
  assert.equal((await call('POST', '/api/sefim/push', { unchanged: true, hash }, replacementBearer)).status, 401);
  console.log('sefim-link testleri geçti');
} finally {
  server.close();
}
