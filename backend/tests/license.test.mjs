// Lisans doğrulaması: sahte lic sunucusu + bellek içi veritabanı. Gerçek lic'e hiç gidilmez.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import express from 'express';
import jwt from 'jsonwebtoken';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'node_modules/.garson-check/license.mjs');
await build({
  stdin: {
    contents: "export * from './src/lib/license.ts'; export * from './src/routes/license.ts';",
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
const db = { restaurants: [{ id: 1 }], settings: [], users: [{ id: 5, isActive: true, restaurantId: 1, role: 'admin', email: 'a@x' }, { id: 6, isActive: true, restaurantId: 1, role: 'staff', email: 's@x' }] };
globalThis.__db = {
  restaurant: { findFirst: async () => db.restaurants[0] ?? null },
  setting: {
    findUnique: async ({ where }) =>
      db.settings.find((s) => s.restaurantId === where.restaurantId_key.restaurantId && s.key === where.restaurantId_key.key) ?? null,
    upsert: async ({ where, create, update }) => {
      const k = where.restaurantId_key;
      const row = db.settings.find((s) => s.restaurantId === k.restaurantId && s.key === k.key);
      if (row) Object.assign(row, update);
      else db.settings.push({ ...create });
      return row;
    },
  },
  user: { findUnique: async ({ where }) => db.users.find((u) => u.id === where.id) ?? null },
};
const setting = (key) => db.settings.find((s) => s.key === key)?.value ?? null;

const realFetch = globalThis.fetch;
const calls = [];
let lic = () => ({ status: 503, body: {} });
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.startsWith('http://127.0.0.1')) return realFetch(url, init);
  calls.push({ url: u, init });
  const r = await lic(u, init);
  if (r === 'down') throw new TypeError('fetch failed');
  return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'Content-Type': 'application/json' } });
};

const realNow = Date.now;
let clock = realNow();
Date.now = () => clock;

const L = await import(pathToFileURL(out).href + '?t=' + realNow());

const BASE_ENV = {
  NODE_ENV: 'test',
  LICENSE_ENABLED: 'true',
  LICENSE_API_URL: 'https://lic.test/api/erisim/paket-kontrol',
  LICENSE_API_KEY: 'api-key-123',
  LICENSE_DOMAIN: '',
  CORS_ORIGIN: 'https://www.Menu.Ornek.com:443/x,http://menu.ornek.com',
  LICENSE_EXPECTED_KEY: '',
};
const LICENSE_ENV_KEYS = ['LICENSE_ENABLED', 'LICENSE_API_URL', 'LICENSE_API_KEY', 'LICENSE_AUTH_EMAIL', 'LICENSE_AUTH_PASSWORD', 'LICENSE_DOMAIN', 'LICENSE_PRODUCT_ID', 'LICENSE_PACKAGE_ID', 'LICENSE_EXPECTED_KEY', 'LICENSE_CACHE_TTL_SECONDS', 'LICENSE_GRACE_HOURS', 'CORS_ORIGIN', 'NODE_ENV'];
function env(over = {}) {
  for (const k of LICENSE_ENV_KEYS) delete process.env[k];
  Object.assign(process.env, BASE_ENV, over);
}
function reset({ keepDb = false } = {}) {
  L.resetLicenseForTests();
  calls.length = 0;
  if (!keepDb) db.settings.length = 0;
}
const today = L.istanbulDay(new Date());
const dayOffset = (n) => L.istanbulDay(new Date(realNow() + n * 86400000));
const tick = () => new Promise((r) => setTimeout(r, 5));

const KEY = 'GT-AAAA-BBBB-CCCC';
const okB = (over = {}) => ({
  status: 200,
  body: {
    basarili: true,
    erisim_var: true,
    veri: {
      musteri: { firma_adi: 'Örnek Lokanta' },
      lisans: { lisans_anahtari: KEY, durum: 'aktif', baslangic_tarihi: dayOffset(-30), bitis_tarihi: dayOffset(30), suresiz: 0, urun_adi: 'Menu QR', paket_adi: 'Pro', domain: 'menu.ornek.com', ...over },
    },
  },
});

/* ------------------------------------------------------------- ayarlar */
env();
{
  const s = L.licenseSettings();
  assert.equal(s.domain, 'menu.ornek.com', 'CORS_ORIGIN ilk adresi normalize edilir');
  assert.equal(s.mode, 'api-key');
  assert.equal(s.ttlMs, 60_000, 'varsayılan önbellek 60 sn');
  assert.equal(s.graceMs, 24 * 3600_000);
  assert.equal(L.licenseSettings({ ...process.env, LICENSE_DOMAIN: 'https://www.Lokanta.com.tr:8443/a' }).domain, 'lokanta.com.tr');
  assert.equal(L.licenseSettings({ NODE_ENV: 'production' }).enabled, true, 'production + yazılmamış = açık');
  assert.equal(L.licenseSettings({ NODE_ENV: 'production', LICENSE_ENABLED: 'false' }).enabled, false, 'false yazılırsa kapalı');
  assert.equal(L.licenseSettings({ NODE_ENV: 'development' }).enabled, false, 'geliştirmede varsayılan kapalı');
  assert.equal(L.licenseSettings({ NODE_ENV: 'development', LICENSE_ENABLED: 'true' }).enabled, true);
  assert.equal(L.licenseSettings({ LICENSE_AUTH_EMAIL: 'x@y', LICENSE_AUTH_PASSWORD: 'p', LICENSE_API_KEY: 'k' }).mode, 'account', 'Mod A öncelikli');
  assert.equal(L.licenseSettings({ CORS_ORIGIN: '*' }).domain, '');
}

/* ------------------------------------------------------- İstanbul tarihi */
assert.equal(L.istanbulDay(new Date('2026-12-16T21:30:00Z')), '2026-12-17', 'UTC 21:30 = İstanbul ertesi gün');
assert.equal(L.licenseDay('2026-12-31T21:00:00.000Z'), '2027-01-01', 'UTC gece yarısı kayması düzeltilir');
assert.equal(L.licenseDay('2027-01-01'), '2027-01-01');
assert.equal(L.licenseDay('2027-01-01 00:00:00'), '2027-01-01');
assert.equal(L.licenseDay(''), null);

/* ------------------------------------------------ Mod B: geçerli + önbellek */
env({ LICENSE_EXPECTED_KEY: KEY });
reset();
lic = () => okB();
{
  const [a, b, c] = await Promise.all([L.licenseCheck(), L.licenseCheck(), L.licenseCheck()]);
  assert.equal(calls.length, 1, 'eş zamanlı kontroller tek isteğe birleşir');
  assert.ok(a.valid && b.valid && c.valid);
  assert.equal(calls[0].init.headers['x-api-key'], 'api-key-123');
  assert.deepEqual(JSON.parse(calls[0].init.body), { domain: 'menu.ornek.com' });
  assert.equal(a.info.companyName, 'Örnek Lokanta');
  assert.equal(a.info.packageName, 'Pro');
  assert.equal(a.info.expiresAt, dayOffset(30));
  assert.ok(setting('license_state'), 'son geçerli kontrol veritabanına yazılır');
  assert.equal(JSON.parse(setting('license_state')).lastValidAt, clock);

  clock += 30_000;
  await L.licenseCheck();
  assert.equal(calls.length, 1, '60 sn dolmadan lic\'e gidilmez');

  clock += 31_000;
  lic = () => okB({ lisans_anahtari: 'BASKA' });
  const stale = await L.licenseCheck();
  assert.equal(stale.valid, true, 'süresi dolan sonuç beklemeden döner');
  await tick();
  assert.equal(calls.length, 2, 'arka planda yenilendi');
  const fresh = await L.licenseCheck();
  assert.equal(fresh.valid, false);
  assert.equal(fresh.reason, 'KEY_MISMATCH');
  assert.equal(JSON.parse(setting('license_state')).lastValidAt, null, 'lic reddedince tolerans kaydı silinir');

  clock += 61_000;
  lic = () => 'down';
  await L.licenseCheck();
  await tick();
  const after = await L.licenseCheck();
  assert.equal(after.valid, false, 'reddedilmiş lisans, lic çökünce toleransla geri açılmaz');
  assert.equal(after.reason, 'SERVER_UNREACHABLE');
}

/* ------------------------------------- tolerans + yeniden başlatma (DB) */
env({ LICENSE_EXPECTED_KEY: KEY });
reset();
lic = () => okB();
assert.equal((await L.licenseCheck()).valid, true);
{
  clock += 2 * 3600_000;
  reset({ keepDb: true }); // yeniden başlatma: bellek boş, veritabanı duruyor
  lic = () => 'down';
  const boot = await L.licenseCheck();
  assert.equal(boot.valid, true, 'açılışta DB kaydıyla beklemeden açılır');
  await tick();
  const g = await L.licenseCheck();
  assert.equal(g.valid, true);
  assert.equal(g.graceMode, true, 'lic yokken 24 sa tolerans');
  assert.equal(g.reason, 'GRACE');

  lic = () => ({ status: 500, body: {} });
  clock += 61_000;
  await L.licenseCheck();
  await tick();
  assert.equal((await L.licenseCheck()).graceMode, true, '5xx de ulaşılamaz sayılır');

  clock += 23 * 3600_000;
  reset({ keepDb: true });
  lic = () => 'down';
  const late = await L.licenseCheck();
  assert.equal(late.valid, false, '24 saati geçince kilitlenir');
  assert.equal(late.reason, 'SERVER_UNREACHABLE');
}
{
  // Saat ileri alınmış/oynanmış kayıt toleransa güvenilmez
  reset();
  db.settings.push({ restaurantId: 1, key: 'license_state', value: JSON.stringify({ lastValidAt: clock + 3 * 3600_000, keyHash: 'x', info: null }) });
  lic = () => 'down';
  assert.equal((await L.licenseCheck()).valid, false);
}

/* ------------------------------------------------------ yerel tarih kuralları */
env({ LICENSE_EXPECTED_KEY: KEY });
for (const [over, reason] of [
  [{ bitis_tarihi: dayOffset(-1) }, 'EXPIRED'],
  [{ bitis_tarihi: today }, 'OK'],
  [{ bitis_tarihi: dayOffset(-400), suresiz: 1 }, 'OK'],
  [{ baslangic_tarihi: dayOffset(2) }, 'NOT_STARTED'],
  [{ durum: 'pasif' }, 'NO_ACTIVE_LICENSE'],
  [{ durum: 'durduruldu' }, 'PAUSED'],
  [{ durum: 'Askıda' }, 'SUSPENDED'],
  [{ durum: 'askida' }, 'SUSPENDED'],
  [{ durum: 'iptal' }, 'CANCELLED'],
  [{ durum: 'silindi' }, 'CANCELLED'],
  [{ durum: 'suresi_dolmus', bitis_tarihi: dayOffset(30) }, 'EXPIRED'],
]) {
  reset();
  lic = () => okB(over);
  assert.equal((await L.licenseCheck()).reason, reason, JSON.stringify(over));
}
{
  // lic erişim vermese de kaydı döndürürse: durum + bilgi kartı (kilit ekranı için)
  reset();
  lic = () => {
    const r = okB({ durum: 'durduruldu' });
    r.body.erisim_var = false;
    r.body.mesaj = 'Lisans durduruldu';
    return r;
  };
  const c = await L.licenseCheck();
  assert.equal(c.reason, 'PAUSED');
  assert.equal(c.message, 'Lisansınız geçici olarak durdurulmuştur.');
  assert.equal(c.info.companyName, 'Örnek Lokanta', 'geçersizken de firma bilgisi döner');
  assert.equal(c.info.packageName, 'Pro');
  const pub = await L.publicLicenseStatus();
  assert.deepEqual([pub.valid, pub.reason, pub.companyName, pub.expiresAt], [false, 'PAUSED', 'Örnek Lokanta', dayOffset(30)]);
  // durdurulmuş lisansta anahtar farklıysa yine anahtar uyuşmazlığı
  reset();
  lic = () => {
    const r = okB({ durum: 'durduruldu', lisans_anahtari: 'BASKA' });
    r.body.erisim_var = false;
    return r;
  };
  assert.equal((await L.licenseCheck()).reason, 'KEY_MISMATCH');
  // kayıt yok, yalnızca genel durum
  reset();
  lic = () => ({ status: 403, body: { basarili: false, erisim_var: false, durum: 'askida' } });
  assert.equal((await L.licenseCheck()).reason, 'SUSPENDED');
  reset();
  lic = () => ({ status: 404, body: { basarili: false, mesaj: 'Lisans yok' } });
  assert.equal((await L.licenseCheck()).reason, 'NO_ACTIVE_LICENSE');
  assert.equal(L.normalizeLicenseStatus(' Süresi Dolmuş '), 'suresi-dolmus');
}
reset();
lic = () => ({ status: 200, body: { basarili: true, erisim_var: false, mesaj: 'Paket yok' } });
{
  const c = await L.licenseCheck();
  assert.equal(c.reason, 'SERVICE_DISABLED');
  assert.equal(c.detail, 'Paket yok');
}
reset();
lic = () => ({ status: 401, body: { mesaj: 'API anahtarı geçersiz' } });
assert.equal((await L.licenseCheck()).reason, 'API_KEY_INVALID');

/* ------------------------------------------------------- eksik ayarlar */
env({ LICENSE_EXPECTED_KEY: '' });
reset();
lic = () => okB();
assert.equal((await L.licenseCheck()).reason, 'NOT_CONFIGURED');
assert.equal(calls.length, 0, 'anahtar yoksa lic\'e gidilmez');
env({ LICENSE_API_KEY: '', LICENSE_EXPECTED_KEY: KEY });
reset();
assert.equal((await L.licenseCheck()).reason, 'MISCONFIGURED');

/* ----------------------------------------------- anahtar kaydı (doğrula → kaydet) */
env();
reset();
lic = (_u, init) => okB();
await assert.rejects(L.applyLicenseKey('YANLIS'), (e) => e.status === 422 && e.reason === 'KEY_MISMATCH');
assert.equal(setting('license_expected_key'), null, 'geçersiz anahtar kaydedilmez');
lic = () => 'down';
await assert.rejects(L.applyLicenseKey(KEY), (e) => e.status === 503);
assert.equal(setting('license_expected_key'), null, 'doğrulanamayan anahtar kaydedilmez');
lic = () => okB();
{
  const c = await L.applyLicenseKey(`  ${KEY}  `);
  assert.equal(c.valid, true);
  assert.equal(setting('license_expected_key'), KEY);
  calls.length = 0;
  assert.equal((await L.licenseCheck()).valid, true);
  assert.equal(calls.length, 0, 'kayıttan sonra önbellek güncel');
  env({ LICENSE_EXPECTED_KEY: 'ESKI-ENV' });
  const info = await L.adminLicenseInfo();
  assert.equal(info.keySource, 'database', 'DB anahtarı .env\'e göre önceliklidir');
  assert.equal(info.keyHint, '•••• CCCC');
  assert.ok(!JSON.stringify(info).includes(KEY), 'anahtar yanıtta dönmez');
  assert.ok(!JSON.stringify(info).includes('api-key-123'), 'API anahtarı yanıtta dönmez');
}

/* ------------------------------------------------------------ Mod A */
env({ LICENSE_AUTH_EMAIL: 'ops@gt', LICENSE_AUTH_PASSWORD: 'gizli', LICENSE_EXPECTED_KEY: KEY, LICENSE_PRODUCT_ID: '3' });
reset();
{
  let logins = 0;
  let listCalls = 0;
  let expireNext = false;
  const longToken = (n) => `eyJhbGciOiJIUzI1NiJ9.${'x'.repeat(200)}.sig${n}`; // gerçek JWT boyu (~238)
  const records = [
    { lisans_anahtari: KEY, durum: 'aktif', domain: 'https://menu.ornek.com', urun_id: 9, baslangic_tarihi: dayOffset(-5), bitis_tarihi: dayOffset(5) },
    { lisans_anahtari: KEY, durum: 'aktif', domain: 'baska.com', urun_id: 3, baslangic_tarihi: dayOffset(-5), bitis_tarihi: dayOffset(5) },
    { lisans_anahtari: KEY, durum: 'aktif', domain: 'www.menu.ornek.com', urun_id: 3, baslangic_tarihi: dayOffset(-5), suresiz: 1, musteri_adi: 'Örnek Lokanta', urun: { ad: 'Menu QR' } },
  ];
  lic = (u, init) => {
    if (u === 'https://lic.test/api/yetki/giris') {
      logins += 1;
      assert.deepEqual(JSON.parse(init.body), { eposta: 'ops@gt', sifre: 'gizli' });
      return { status: 200, body: { basarili: true, token: longToken(logins) } };
    }
    if (u === 'https://lic.test/api/lisanslar') {
      listCalls += 1;
      if (expireNext) {
        expireNext = false;
        return { status: 401, body: {} };
      }
      assert.equal(init.headers.Authorization, `Bearer ${longToken(logins)}`, 'token kesilmeden gönderilir');
      return { status: 200, body: { basarili: true, veri: records } };
    }
    throw new Error('beklenmeyen ' + u);
  };
  const c = await L.licenseCheck();
  assert.equal(c.valid, true);
  assert.equal(c.info.unlimited, true);
  assert.equal(c.info.productName, 'Menu QR');
  assert.equal(logins, 1);
  clock += 61_000;
  await L.licenseCheck();
  await tick();
  assert.equal(logins, 1, 'token 20 sa tekrar kullanılır');
  assert.equal(listCalls, 2);
  clock += 61_000;
  expireNext = true;
  await L.licenseCheck();
  await tick();
  assert.equal(logins, 2, '401 gelince bir kez yeniden giriş');
  assert.equal(listCalls, 4);
  assert.equal((await L.licenseCheck()).valid, true);

  env({ LICENSE_AUTH_EMAIL: 'ops@gt', LICENSE_AUTH_PASSWORD: 'gizli', LICENSE_EXPECTED_KEY: KEY, LICENSE_PRODUCT_ID: '7' });
  reset();
  assert.equal((await L.licenseCheck()).reason, 'NO_ACTIVE_LICENSE', 'ürün eşleşmezse kayıt yok');
}
{
  // Mod A: durum filtresi kayıtları silmez; alan adı eşleşen + anahtarı tutan kayıt seçilir
  env({ LICENSE_AUTH_EMAIL: 'ops@gt', LICENSE_AUTH_PASSWORD: 'gizli', LICENSE_EXPECTED_KEY: KEY });
  const base = { lisans_anahtari: KEY, domain: 'menu.ornek.com', baslangic_tarihi: dayOffset(-5), bitis_tarihi: dayOffset(5), musteri: { firma_adi: 'Örnek Lokanta' }, paket_adi: 'Pro' };
  let records = [];
  lic = (u) =>
    u.endsWith('/api/yetki/giris')
      ? { status: 200, body: { basarili: true, token: 't'.repeat(240) } }
      : { status: 200, body: { basarili: true, veri: records } };
  const reasonFor = async (list) => {
    records = list;
    reset();
    return L.licenseCheck();
  };
  for (const [durum, reason] of [['durduruldu', 'PAUSED'], ['askida', 'SUSPENDED'], ['iptal', 'CANCELLED'], ['silindi', 'CANCELLED'], ['suresi-dolmus', 'EXPIRED']]) {
    const c = await reasonFor([{ ...base, durum }]);
    assert.equal(c.reason, reason, durum);
    assert.equal(c.info.companyName, 'Örnek Lokanta', `${durum}: bilgi kartı dolu`);
    assert.equal(c.info.packageName, 'Pro');
  }
  let c = await reasonFor([{ ...base, durum: 'aktif', bitis_tarihi: dayOffset(-1) }]);
  assert.equal(c.reason, 'EXPIRED');
  assert.equal(c.message, 'Lisans süreniz dolmuştur. Devam etmek için lisansınızı yenileyin.');
  assert.equal(c.info.expiresAt, dayOffset(-1));
  c = await reasonFor([{ ...base, durum: 'aktif', baslangic_tarihi: dayOffset(3) }]);
  assert.equal(c.reason, 'NOT_STARTED');
  assert.equal(c.info.startsAt, dayOffset(3));
  c = await reasonFor([{ ...base, durum: 'durduruldu', lisans_anahtari: 'BASKA' }]);
  assert.equal(c.reason, 'KEY_MISMATCH', 'anahtar tutmuyorsa durum söylenmez');
  assert.equal(c.info, null);
  c = await reasonFor([{ ...base, domain: 'baska.com' }]);
  assert.equal(c.reason, 'NO_ACTIVE_LICENSE');
  c = await reasonFor([{ ...base, durum: 'iptal' }, { ...base, durum: 'durduruldu' }]);
  assert.equal(c.reason, 'PAUSED', 'geçici durum iptalden önce gösterilir');
  c = await reasonFor([{ ...base, durum: 'iptal' }, { ...base, durum: 'aktif' }]);
  assert.equal(c.valid, true, 'aynı anahtarla aktif kayıt varsa geçerli');
  c = await reasonFor([{ ...base, durum: 'aktif', lisans_anahtari: 'BASKA' }, { ...base, durum: 'askida' }]);
  assert.equal(c.reason, 'SUSPENDED', 'anahtarı tutan kayıt önceliklidir');

  // "Durumu Kontrol Et": önbelleği beklemeden, ama en fazla 10 sn'de bir
  records = [{ ...base, durum: 'durduruldu' }];
  reset();
  assert.equal((await L.licenseCheck()).reason, 'PAUSED');
  records = [{ ...base, durum: 'aktif' }];
  calls.length = 0;
  clock += 5_000;
  assert.equal((await L.licenseCheck({ force: true })).reason, 'PAUSED', '10 sn dolmadan zorla yenilenmez');
  assert.equal(calls.length, 0);
  clock += 6_000;
  assert.equal((await L.licenseCheck({ force: true })).valid, true, 'zorla yenileme lic\'e yeniden sorar');
}

/* ------------------------------------------------- HTTP: koruma ve uçlar */
env({ LICENSE_EXPECTED_KEY: '' });
reset();
lic = () => okB();
const app = express();
app.use(express.json());
app.get('/api/health', (_q, r) => r.json({ ok: true }));
app.use('/api/public/license', L.publicLicenseRouter);
app.use('/api', L.licenseGuard);
app.use('/api/admin/license', L.adminLicenseRouter);
app.get('/api/menu/x', (_q, r) => r.json({ ok: true }));
app.get('/api/public/site-title', (_q, r) => r.json({ title: 't' }));
const server = await new Promise((r) => {
  const s = app.listen(0, '127.0.0.1', () => r(s));
});
const base = `http://127.0.0.1:${server.address().port}`;
const req = async (p, init = {}) => {
  const res = await realFetch(base + p, { ...init, headers: { 'Content-Type': 'application/json', ...(init.headers || {}) } });
  return { status: res.status, body: await res.json() };
};
const adminToken = jwt.sign({ userId: 5, restaurantId: 1, email: 'a@x', role: 'admin' }, 'test-secret');
const staffToken = jwt.sign({ userId: 6, restaurantId: 1, email: 's@x', role: 'staff' }, 'test-secret');
try {
  let r = await req('/api/menu/x');
  assert.equal(r.status, 403);
  assert.equal(r.body.code, 'LICENSE_INVALID');
  assert.equal(r.body.details.reason, 'NOT_CONFIGURED');
  assert.equal((await req('/api/health')).status, 200, 'sağlık kontrolü açık');
  assert.equal((await req('/api/public/site-title')).status, 200, '/api/public açık');
  r = await req('/api/public/license');
  assert.equal(r.status, 200);
  assert.equal(r.body.valid, false);
  assert.equal(r.body.enabled, true);
  assert.equal((await req('/api/admin/license/info', { headers: { Authorization: `Bearer ${adminToken}` } })).status, 403, 'kilitliyken admin uçları da kapalı');

  r = await req('/api/public/license/activate', { method: 'POST', body: JSON.stringify({ expectedKey: 'YANLIS' }) });
  assert.equal(r.status, 422);
  r = await req('/api/public/license/activate', { method: 'POST', body: JSON.stringify({ expectedKey: KEY }) });
  assert.equal(r.status, 200);
  assert.equal(r.body.valid, true);
  assert.equal(r.body.companyName, 'Örnek Lokanta');
  assert.equal((await req('/api/menu/x')).status, 200, 'aktivasyondan sonra açılır');

  r = await req('/api/public/license/activate', { method: 'POST', body: JSON.stringify({ expectedKey: KEY }) });
  assert.equal(r.status, 409, 'lisans geçerliyken açık aktivasyon çalışmaz');

  assert.equal((await req('/api/admin/license/info')).status, 401);
  assert.equal((await req('/api/admin/license/info', { headers: { Authorization: `Bearer ${staffToken}` } })).status, 403, 'personel göremez');
  r = await req('/api/admin/license/info', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(r.status, 200);
  assert.equal(r.body.mode, 'api-key');
  assert.equal(r.body.keySource, 'database');
  r = await req('/api/admin/license/info', { method: 'PUT', headers: { Authorization: `Bearer ${adminToken}` }, body: JSON.stringify({ expectedKey: 'YANLIS' }) });
  assert.equal(r.status, 422, 'admin de geçersiz anahtarı kaydedemez');
  assert.equal(setting('license_expected_key'), KEY, 'eski anahtar korunur');
  assert.equal((await req('/api/menu/x')).status, 200, 'yanlış deneme siteyi kilitlemez');

  env({ LICENSE_ENABLED: 'false' });
  reset();
  calls.length = 0;
  assert.equal((await req('/api/menu/x')).status, 200, 'kapalıyken engel yok');
  r = await req('/api/public/license');
  assert.deepEqual([r.body.enabled, r.body.valid, r.body.reason], [false, true, 'DISABLED']);
  assert.equal(calls.length, 0, 'kapalıyken herkese açık uç lic\'e gitmez');
  r = await req('/api/public/license/activate', { method: 'POST', body: JSON.stringify({ expectedKey: KEY }) });
  assert.equal(r.status, 409);
  r = await req('/api/admin/license/info', { method: 'PUT', headers: { Authorization: `Bearer ${adminToken}` }, body: JSON.stringify({ expectedKey: KEY }) });
  assert.equal(r.status, 200, 'kapalıyken panelden anahtar denenip kaydedilebilir (ilk kurulum testi)');
  assert.equal(r.body.enabled, false);
  assert.equal(r.body.keyValid, true);
} finally {
  server.close();
}

/* -------------------------------------------------- aktivasyon sınırı */
L.resetLicenseForTests();
for (let i = 0; i < 10; i++) assert.equal(L.allowLicenseActivation('1.1.1.1', 1000), true);
assert.equal(L.allowLicenseActivation('1.1.1.1', 1000), false, '10 dk içinde 10 deneme');
assert.equal(L.allowLicenseActivation('2.2.2.2', 1000), true);
assert.equal(L.allowLicenseActivation('1.1.1.1', 1000 + 10 * 60_000 + 1), true, '10 dk sonra açılır');

Date.now = realNow;
console.log('license tests ok');
