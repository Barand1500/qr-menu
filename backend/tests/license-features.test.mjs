// Lisans şablon özellikleri: kullanıcı sayısı, demo süresi, güvenlik. Sahte lic + bellek içi veritabanı.
// Ana kural: özellik lic'te tanımlı değilse hiçbir şey değişmez.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import express from 'express';
import jwt from 'jsonwebtoken';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'node_modules/.garson-check/license-features.mjs');
await build({
  stdin: {
    contents: [
      "export * from './src/lib/license.ts';",
      "export * from './src/routes/license.ts';",
      "export { buildFeatures, parseFeatureList, licenseOwnFeatures, graceMsFor, ipAllowed, parseIpList, noFeatures } from './src/lib/license-features.ts';",
      "export { default as usersRouter } from './src/routes/users.ts';",
    ].join('\n'),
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

/* ------------------------------------------------------------ sahte ortam */
const db = { settings: [], users: [] };
let seq = 100;
const resetUsers = (activeCount, inactive = 0) => {
  db.users = [];
  for (let i = 0; i < activeCount; i++) db.users.push({ id: i + 1, isActive: true, restaurantId: 1, role: i ? 'staff' : 'admin', email: `u${i}@x`, fullName: `U${i}` });
  for (let i = 0; i < inactive; i++) db.users.push({ id: 50 + i, isActive: false, restaurantId: 1, role: 'staff', email: `p${i}@x`, fullName: `P${i}` });
};
const pick = (u) => ({ id: u.id, email: u.email, fullName: u.fullName, phone: null, role: u.role, isActive: u.isActive });
globalThis.__db = {
  restaurant: { findFirst: async () => ({ id: 1 }) },
  setting: {
    findUnique: async ({ where }) => db.settings.find((s) => s.key === where.restaurantId_key.key) ?? null,
    upsert: async ({ where, create, update }) => {
      const row = db.settings.find((s) => s.key === where.restaurantId_key.key);
      if (row) Object.assign(row, update);
      else db.settings.push({ ...create });
    },
  },
  user: {
    findUnique: async ({ where }) => db.users.find((u) => (where.id != null ? u.id === where.id : u.email === where.email)) ?? null,
    findFirst: async ({ where }) => db.users.find((u) => u.id === where.id) ?? null,
    count: async ({ where } = {}) => db.users.filter((u) => where?.isActive === undefined || u.isActive === where.isActive).length,
    create: async ({ data }) => {
      const u = { id: ++seq, ...data };
      db.users.push(u);
      return pick(u);
    },
    update: async ({ where, data }) => {
      const u = db.users.find((x) => x.id === where.id);
      Object.assign(u, data);
      return pick(u);
    },
  },
};

const realFetch = globalThis.fetch;
const calls = [];
let lic = () => ({ status: 503, body: {} });
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.startsWith('http://127.0.0.1')) return realFetch(url, init);
  calls.push(u);
  const r = await lic(u, init);
  if (r === 'down') throw new TypeError('fetch failed');
  return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'Content-Type': 'application/json' } });
};
const realNow = Date.now;
let clock = realNow();
Date.now = () => clock;

const L = await import(pathToFileURL(out).href + '?t=' + realNow());
const today = L.istanbulDay(new Date());
const dayOffset = (n) => L.istanbulDay(new Date(realNow() + n * 86400000));
const tick = () => new Promise((r) => setTimeout(r, 5));
const KEY = 'GT-AAAA-BBBB-CCCC';
const ENV_KEYS = ['LICENSE_ENABLED', 'LICENSE_API_URL', 'LICENSE_API_KEY', 'LICENSE_AUTH_EMAIL', 'LICENSE_AUTH_PASSWORD', 'LICENSE_DOMAIN', 'LICENSE_EXPECTED_KEY', 'LICENSE_GRACE_HOURS', 'CORS_ORIGIN', 'NODE_ENV'];
function env(over = {}) {
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, { NODE_ENV: 'test', LICENSE_ENABLED: 'true', LICENSE_API_URL: 'https://lic.test/api/erisim/paket-kontrol', LICENSE_API_KEY: 'api-key', LICENSE_DOMAIN: 'menu.ornek.com', LICENSE_EXPECTED_KEY: KEY }, over);
}
function reset({ keepDb = false } = {}) {
  L.resetLicenseForTests();
  calls.length = 0;
  if (!keepDb) db.settings.length = 0;
}
const lisans = (over = {}) => ({ lisans_anahtari: KEY, durum: 'aktif', baslangic_tarihi: dayOffset(-30), bitis_tarihi: dayOffset(30), suresiz: 0, kullanici_sayisi: 1, ek_kullanici: 0, domain: 'menu.ornek.com', ...over });
const modeB = (lisansOver = {}) => () => ({ status: 200, body: { basarili: true, erisim_var: true, veri: { musteri: { firma_adi: 'Örnek' }, lisans: lisans(lisansOver) } } });

/* ---------------------------------------------- 1) saf kurallar (buildFeatures) */
const F = (list) => L.parseFeatureList(list);
const end = dayOffset(5);
{
  // Özellik yok: lic'in varsayılan kullanici_sayisi: 1 değeri sınır olmaz
  const f = L.buildFeatures(lisans(), F([]), today, end);
  assert.deepEqual(f, L.noFeatures(), 'şablonda özellik yoksa hiçbir kısıtlama yok');
  assert.equal(f.maxUsers, null);

  const ku = (deger) => F([{ kod: 'kullanici_sayisi', deger }]);
  assert.equal(L.buildFeatures(lisans(), ku({ min: 1, max: 5 }), today, end).maxUsers, 5, 'tek kullanıcılı lisans → şablon max');
  assert.equal(L.buildFeatures(lisans(), ku({ min: 2, max: 5 }), today, end).minUsers, 2);
  assert.equal(L.buildFeatures(lisans({ kullanici_sayisi: 3, ek_kullanici: 1 }), ku({ max: 5 }), today, end).maxUsers, 4, 'lisans + ek');
  assert.equal(L.buildFeatures(lisans({ kullanici_sayisi: 3, ek_kullanici: 4 }), ku({ max: 5 }), today, end).maxUsers, 5, 'şablon max aşılmaz');
  assert.equal(L.buildFeatures(lisans({ kullanici_sayisi: 1, ek_kullanici: 2 }), ku({}), today, end).maxUsers, 3, 'şablon max yoksa lisans + ek');
  assert.equal(L.buildFeatures(lisans(), ku({}), today, end).maxUsers, null, 'şablonda max da yoksa sınırsız');
  assert.equal(L.buildFeatures(lisans(), ku('{"max":"7"}'), today, end).maxUsers, 7, 'değer JSON metni olabilir');
  // Biçim çeşitleri: nesne haritası, iç içe özellik, pasif özellik
  assert.equal(L.buildFeatures(lisans(), F({ kullanici_sayisi: { max: 4 } }), today, end).maxUsers, 4);
  assert.equal(L.buildFeatures(lisans(), F([{ ozellik: { kod: 'Kullanıcı Sayısı' }, deger: { max: 6 } }]), today, end).maxUsers, 6);
  assert.equal(L.buildFeatures(lisans(), F([{ kod: 'kullanici_sayisi', aktif: false, deger: { max: 6 } }]), today, end).maxUsers, null, 'pasif özellik yok sayılır');

  // Demo
  const demo = L.buildFeatures(lisans({ bitis_tarihi: end }), F([{ kod: 'demo_suresi', deger: { gun: 14 } }]), today, end);
  assert.deepEqual(demo.demo, { active: true, days: 14, remainingDays: 5 });
  assert.equal(L.buildFeatures(lisans({ suresiz: 1 }), F([{ kod: 'demo_suresi', deger: { gun: 14 } }]), today, null).demo.active, false, 'süresiz lisans demo değil');
  const byType = L.buildFeatures(lisans({ lisans_tipi_adi: 'Demo Paket', kullanim_gunu: 30 }), F([]), today, end);
  assert.deepEqual(byType.demo, { active: true, days: 30, remainingDays: 5 }, 'lisans tipi adında demo geçiyorsa');
  assert.equal(L.buildFeatures(lisans({ lisans_tipi: 'demo' }), F([]), today, dayOffset(-3)).demo.remainingDays, 0, 'kalan gün eksiye düşmez');

  // Güvenlik
  const g = (deger, ip = '10.0.0.5, ::ffff:10.0.0.6 bozuk') =>
    L.buildFeatures(lisans({ ip_adresi: ip }), F([{ kod: 'guvenlik', deger }]), today, end).security;
  assert.equal(L.buildFeatures(lisans({ ip_adresi: '1.2.3.4' }), F([]), today, end).security.enabled, false, 'şablonda güvenlik yoksa kapalı');
  const sec = g({ ip_kisitlama: true, online_dogrulama: true, dogrulama_periyot_gun: 3, mac_kontrolu: true, max_cihaz: 2 });
  assert.deepEqual(sec, { enabled: true, ipRestriction: true, allowedIps: ['10.0.0.5', '10.0.0.6'], onlineVerification: true, verificationPeriodDays: 3, macCheck: true, maxDevices: 2 });
  assert.equal(L.graceMsFor({ security: sec }, 1), 3 * 24 * 3600_000, 'tolerans = periyot gün × 24 sa');
  assert.equal(L.graceMsFor({ security: { ...sec, verificationPeriodDays: 0 } }, 1), 0);
  assert.equal(L.graceMsFor({ security: { ...sec, onlineVerification: false } }, 123), 123, 'online doğrulama kapalıysa varsayılan');
  assert.equal(L.graceMsFor(L.noFeatures(), 456), 456);

  // IP
  assert.equal(L.ipAllowed({ security: sec }, '10.0.0.5'), true);
  assert.equal(L.ipAllowed({ security: sec }, '::ffff:10.0.0.6'), true);
  assert.equal(L.ipAllowed({ security: sec }, '8.8.8.8'), false);
  assert.equal(L.ipAllowed({ security: sec }, '127.0.0.1'), true, 'sunucunun kendisi serbest');
  assert.equal(L.ipAllowed({ security: sec }, '::1'), true);
  assert.equal(L.ipAllowed({ security: { ...sec, allowedIps: [] } }, '8.8.8.8'), true, 'IP listesi boşsa kimse engellenmez');
  assert.equal(L.ipAllowed({ security: { ...sec, ipRestriction: false } }, '8.8.8.8'), true);
  assert.equal(L.ipAllowed(L.noFeatures(), '8.8.8.8'), true);
}

/* ------------------------------------- 2) Mod B: özellik yokken normal akış */
env();
reset();
lic = modeB();
{
  const c = await L.licenseCheck();
  assert.equal(c.valid, true);
  assert.deepEqual(c.info.features, L.noFeatures(), 'lic kullanici_sayisi: 1 döndürse de sınır yok');
  const pub = await L.publicLicenseStatus({ ip: '8.8.8.8' });
  assert.equal(pub.valid, true, 'güvenlik tanımlı değilse herhangi bir IP serbest');
  assert.equal(pub.features.demo.active, false);
}

/* --------------------- 3) Mod B: lisans.ozellikler / moduller.sablon_verileri */
reset();
lic = modeB({
  kullanici_sayisi: 2,
  ek_kullanici: 1,
  ip_adresi: '10.0.0.5,10.0.0.6',
  ozellikler: [{ kod: 'kullanici_sayisi', deger: { max: 10 } }],
  moduller: JSON.stringify({ sablon_verileri: { guvenlik: { deger: { ip_kisitlama: true, online_dogrulama: true, dogrulama_periyot_gun: 3 } }, demo_suresi: { gun: 7 } } }),
});
{
  const c = await L.licenseCheck();
  assert.equal(c.info.features.maxUsers, 3);
  assert.equal(c.info.features.security.ipRestriction, true);
  assert.deepEqual(c.info.features.security.allowedIps, ['10.0.0.5', '10.0.0.6']);
  assert.deepEqual(c.info.features.demo, { active: true, days: 7, remainingDays: 30 });
  const blocked = await L.publicLicenseStatus({ ip: '8.8.8.8' });
  assert.deepEqual([blocked.valid, blocked.reason, blocked.message], [false, 'IP_NOT_ALLOWED', 'Bu IP adresinden erişime izin verilmiyor.']);
  assert.deepEqual(blocked.features.security.allowedIps, [], 'izinli IP listesi herkese açık özette görünmez');
  assert.equal((await L.publicLicenseStatus({ ip: '8.8.8.8', scope: 'menu' })).valid, true, 'müşteri menüsü IP kısıtlamasından muaf');
  assert.equal((await L.publicLicenseStatus({ ip: '::ffff:10.0.0.5' })).valid, true);
  const admin = await L.adminLicenseInfo();
  assert.deepEqual(admin.features.security.allowedIps, ['10.0.0.5', '10.0.0.6'], 'yönetici IP listesini görür');
}

/* ---------------- 4) dinamik çevrimdışı tolerans (dogrulama_periyot_gun) + restart */
{
  const withPeriod = (days) =>
    modeB({ ozellikler: { guvenlik: { online_dogrulama: true, dogrulama_periyot_gun: days } } });
  env();
  reset();
  lic = withPeriod(3);
  assert.equal((await L.licenseCheck()).valid, true);
  clock += 48 * 3600_000;
  reset({ keepDb: true }); // restart: bellek boş, DB kaydı (özelliklerle) duruyor
  lic = () => 'down';
  await L.licenseCheck();
  await tick();
  const g = await L.licenseCheck();
  assert.deepEqual([g.valid, g.reason], [true, 'GRACE'], '48 sa: varsayılan 24 sa geçti ama periyot 3 gün');
  clock += 25 * 3600_000;
  reset({ keepDb: true });
  const late = await L.licenseCheck();
  assert.deepEqual([late.valid, late.reason], [false, 'SERVER_UNREACHABLE'], '73 sa: 3 günlük tolerans bitti');

  reset();
  lic = withPeriod(0);
  assert.equal((await L.licenseCheck()).valid, true);
  clock += 61_000;
  lic = () => 'down';
  await L.licenseCheck();
  await tick();
  assert.equal((await L.licenseCheck()).valid, false, 'periyot 0: lic yoksa tolerans yok');

  reset();
  lic = modeB();
  assert.equal((await L.licenseCheck()).valid, true);
  clock += 20 * 3600_000;
  reset({ keepDb: true });
  lic = () => 'down';
  await L.licenseCheck();
  await tick();
  assert.equal((await L.licenseCheck()).graceMode, true, 'özellik yoksa varsayılan 24 sa aynen');
}

/* ------------------------------------- 5) Mod A: /api/sablonlar (5 dk önbellek) */
{
  env({ LICENSE_AUTH_EMAIL: 'ops@gt', LICENSE_AUTH_PASSWORD: 'x' });
  let templates = [{ id: 9, ad: 'Pro', ozellikler: [{ kod: 'kullanici_sayisi', deger: { max: 4 } }, { kod: 'demo_suresi', deger: { gun: 10 } }] }];
  let templatesDown = false;
  let records = [lisans({ sablon_id: 9 })];
  lic = (u) => {
    if (u.endsWith('/api/yetki/giris')) return { status: 200, body: { basarili: true, token: 't'.repeat(240) } };
    if (u.endsWith('/api/lisanslar')) return { status: 200, body: { basarili: true, veri: records } };
    if (u.endsWith('/api/sablonlar')) return templatesDown ? 'down' : { status: 200, body: { basarili: true, veri: templates } };
    throw new Error(u);
  };
  const tplCalls = () => calls.filter((u) => u.endsWith('/api/sablonlar')).length;
  reset();
  let c = await L.licenseCheck();
  assert.equal(c.info.features.maxUsers, 4);
  assert.equal(c.info.features.demo.active, true);
  assert.equal(tplCalls(), 1);
  clock += 61_000;
  await L.licenseCheck();
  await tick();
  assert.equal(tplCalls(), 1, 'şablonlar 5 dk önbellekte');
  clock += 5 * 60_000;
  templatesDown = true;
  await L.licenseCheck();
  await tick();
  c = await L.licenseCheck();
  assert.equal(c.valid, true, 'şablon ucu çökse de doğrulama bozulmaz');
  assert.equal(c.info.features.maxUsers, 4, 'son başarılı şablon kullanılır');
  reset();
  c = await L.licenseCheck();
  assert.equal(c.valid, true, 'hiç şablon alınamadıysa normal akış');
  assert.deepEqual(c.info.features, L.noFeatures());
  templatesDown = false;
  records = [lisans()]; // sablon_id yok
  reset();
  c = await L.licenseCheck();
  assert.equal(tplCalls(), 0, 'sablon_id yoksa şablon istenmez');
  assert.deepEqual(c.info.features, L.noFeatures());
}

/* ------------------------- 6) HTTP: IP kısıtlaması + kullanıcı sınırı + usage */
env();
reset();
lic = modeB({ kullanici_sayisi: 2, ip_adresi: '10.0.0.5', ozellikler: [{ kod: 'kullanici_sayisi', deger: { max: 5 } }, { kod: 'guvenlik', deger: { ip_kisitlama: true } }] });
resetUsers(2, 1);
const app = express();
app.set('trust proxy', 'loopback');
app.use(express.json());
app.use('/api/public/license', L.publicLicenseRouter);
app.use('/api', L.licenseGuard);
app.use('/api/admin/license', L.adminLicenseRouter);
app.use('/api/admin/users', L.usersRouter);
app.get('/api/menu/x', (_q, r) => r.json({ ok: true }));
app.get('/api/customer/auth/me', (_q, r) => r.json({ ok: true }));
app.get('/api/admin/x', (_q, r) => r.json({ ok: true }));
app.get('/api/sefim/x', (_q, r) => r.json({ ok: true }));
const server = await new Promise((r) => {
  const s = app.listen(0, '127.0.0.1', () => r(s));
});
const base = `http://127.0.0.1:${server.address().port}`;
const token = jwt.sign({ userId: 1, restaurantId: 1, email: 'u0@x', role: 'admin' }, 'test-secret');
const req = async (p, { ip, method = 'GET', body, auth = true } = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(ip ? { 'X-Forwarded-For': ip } : {}), ...(auth ? { Authorization: `Bearer ${token}` } : {}) };
  const res = await realFetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json() };
};
try {
  // IP
  let r = await req('/api/admin/x', { ip: '8.8.8.8' });
  assert.deepEqual([r.status, r.body.code, r.body.details.reason], [403, 'LICENSE_INVALID', 'IP_NOT_ALLOWED']);
  assert.equal((await req('/api/sefim/x', { ip: '8.8.8.8' })).status, 403, 'Şefim köprüsü de kısıtlı');
  assert.equal((await req('/api/admin/x', { ip: '10.0.0.5' })).status, 200, 'izinli IP');
  assert.equal((await req('/api/admin/x')).status, 200, 'yerel istek (127.0.0.1) serbest');
  assert.equal((await req('/api/menu/x', { ip: '8.8.8.8' })).status, 200, 'müşteri menüsü etkilenmez');
  assert.equal((await req('/api/customer/auth/me', { ip: '8.8.8.8' })).status, 200, 'müşteri hesabı etkilenmez');
  assert.equal((await req('/api/admin/x', { ip: '8.8.8.8, 10.0.0.5' })).status, 200, 'nginx sonuna gerçek IP ekler');
  assert.equal((await req('/api/admin/x', { ip: '10.0.0.5, 8.8.8.8' })).status, 403, 'sahte X-Forwarded-For ile izinli IP taklit edilemez');
  r = await req('/api/public/license', { ip: '8.8.8.8', auth: false });
  assert.deepEqual([r.status, r.body.valid, r.body.reason], [200, false, 'IP_NOT_ALLOWED']);
  r = await req('/api/public/license?scope=menu', { ip: '8.8.8.8', auth: false });
  assert.equal(r.body.valid, true);

  // Kullanıcı sınırı (aktif 2, şablon max 5, lisans 2 → sınır 2)
  r = await req('/api/admin/license/info', { ip: '10.0.0.5' });
  assert.equal(r.body.usage.activeStaffCount, 2);
  assert.equal(r.body.features.maxUsers, 2);
  r = await req('/api/admin/users', { ip: '10.0.0.5', method: 'POST', body: { email: 'yeni@x', password: '123456', fullName: 'Yeni' } });
  assert.deepEqual([r.status, r.body.code, r.body.message], [403, 'LICENSE_USER_LIMIT_REACHED', 'Lisans paketinizin maksimum kullanıcı sınırına (2) ulaştınız.']);
  r = await req('/api/admin/users', { ip: '10.0.0.5', method: 'POST', body: { email: 'pasif@x', password: '123456', fullName: 'Pasif', isActive: false } });
  assert.equal(r.status, 201, 'pasif kullanıcı eklenebilir');
  r = await req('/api/admin/users/50/toggle', { ip: '10.0.0.5', method: 'PATCH' });
  assert.equal(r.status, 403, 'pasifi aktif etmek sınırı aşamaz');
  r = await req('/api/admin/users/50', { ip: '10.0.0.5', method: 'PUT', body: { isActive: true } });
  assert.equal(r.status, 403, 'düzenleyerek aktif etmek de sınırlı');
  r = await req('/api/admin/users/2', { ip: '10.0.0.5', method: 'PUT', body: { fullName: 'Ad değişti' } });
  assert.equal(r.status, 200, 'mevcut kullanıcı düzenlenebilir');
  r = await req('/api/admin/users/2/toggle', { ip: '10.0.0.5', method: 'PATCH' });
  assert.deepEqual([r.status, r.body.isActive], [200, false], 'pasife almak serbest');
  r = await req('/api/admin/users/50/toggle', { ip: '10.0.0.5', method: 'PATCH' });
  assert.deepEqual([r.status, r.body.isActive], [200, true], 'yer açılınca aktif edilebilir');
  assert.equal((await req('/api/admin/x', { ip: '10.0.0.5' })).status, 200, 'sınır doluyken mevcut kullanıcılar çalışır');

  // Özellik yokken sınırsız
  reset();
  lic = modeB();
  resetUsers(9);
  r = await req('/api/admin/users', { ip: '8.8.8.8', method: 'POST', body: { email: 'on@x', password: '123456', fullName: 'Onuncu' } });
  assert.equal(r.status, 201, 'şablonda kullanıcı sayısı yoksa sınır yok (IP de serbest)');

  // Denetim kapalıyken hiçbir özellik uygulanmaz
  env({ LICENSE_ENABLED: 'false' });
  reset();
  lic = modeB({ ip_adresi: '10.0.0.5', ozellikler: [{ kod: 'kullanici_sayisi', deger: { max: 1 } }, { kod: 'guvenlik', deger: { ip_kisitlama: true } }] });
  assert.equal((await req('/api/admin/x', { ip: '8.8.8.8' })).status, 200);
  r = await req('/api/admin/users', { ip: '8.8.8.8', method: 'POST', body: { email: 'kapali@x', password: '123456', fullName: 'Kapalı' } });
  assert.equal(r.status, 201);
} finally {
  server.close();
}

Date.now = realNow;
console.log('license feature tests ok');
