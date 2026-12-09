import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = path.join(root, 'backend/node_modules/.contact-card-check/lib.mjs');
await build({ entryPoints: [path.join(root, 'backend/src/lib/contact-card.ts')], outfile, bundle: true, platform: 'node', format: 'esm' });
const m = await import(pathToFileURL(outfile).href);

// boş / bozuk kayıt: kapalı varsayılan
assert.equal(m.parseContactCard(null).enabled, false);
assert.equal(m.parseContactCard('{bozuk').enabled, false);
assert.deepEqual(m.parseContactCard('{bozuk').signature, []);
// yalnızca boolean true açar
assert.equal(m.normalizeContactCard({ enabled: 'true' }).enabled, false);
assert.equal(m.normalizeContactCard({ enabled: true }).enabled, true);
// alan temizliği
const c = m.normalizeContactCard({
  phone: '+90 (532) 111 22 33 abc', email: 'kotu', website: 'ornek.com', mapUrl: 'javascript:alert(1)',
  tone: 'x', managerName: '  Ali   Veli \n', signature: ['M 1 2 L 3 4', 'M 1 2 <script>', 'L 1 2', 5],
});
assert.equal(c.phone, '+90 (532) 111 22 33');
assert.equal(c.email, '');
assert.equal(c.website, 'https://ornek.com/');
assert.equal(c.mapUrl, '');
assert.equal(c.tone, 'ember');
assert.equal(c.managerName, 'Ali Veli');
assert.deepEqual(c.signature, ['M 1 2 L 3 4']); // sahte/bozuk yollar atılır
assert.equal(m.normalizeContactCard({ email: 'a@b.co' }).email, 'a@b.co');
// imza sınırı
assert.equal(m.normalizeContactCard({ signature: Array(30).fill('M 1 1 L 2 2') }).signature.length, 12);
// içerik kontrolü
assert.equal(m.contactCardHasContent(m.CONTACT_CARD_DEFAULTS), false);
assert.equal(m.contactCardHasContent({ ...m.CONTACT_CARD_DEFAULTS, phone: '555' }), true);
// konum ve WhatsApp bağlantıları
assert.equal(m.contactCardMapUrl({ mapUrl: '', address: 'Bahçe Sk. 5' }), 'https://www.google.com/maps/search/?api=1&query=Bah%C3%A7e%20Sk.%205');
assert.equal(m.contactCardMapUrl({ mapUrl: 'https://maps.app.goo.gl/x', address: 'a' }), 'https://maps.app.goo.gl/x');
assert.equal(m.contactCardMapUrl({ mapUrl: '', address: '' }), '');
assert.equal(m.contactCardWhatsappUrl('0532 111 22 33'), 'https://wa.me/905321112233');
assert.equal(m.contactCardWhatsappUrl('+90 532 111 22 33'), 'https://wa.me/905321112233');
assert.equal(m.contactCardWhatsappUrl(''), '');
assert.equal(m.contactCardPhoneNumber('0532 111 22 33'), '+905321112233');
assert.equal(m.contactCardPhoneNumber('532 111 22 33'), '+905321112233');
assert.equal(m.contactCardPhoneNumber('0090 532 111 22 33'), '+905321112233');
assert.equal(m.contactCardPhoneNumber('+90 (0) 312 123 45 67'), '+903121234567');
assert.equal(m.contactCardPhoneNumber('+44 20 7946 0958'), '+442079460958');
assert.equal(m.contactCardPhoneNumber('444 1 234'), '4441234');
assert.equal(m.contactCardPhoneNumber('555'), '');
assert.equal(m.formatContactCardPhone('0532-111-22-33'), '+90 532 111 22 33');
const contact = m.contactCardVcf({
  ...m.CONTACT_CARD_DEFAULTS,
  phone: '0532 111 22 33',
  whatsapp: '+44 20 7946 0958',
  email: 'info@example.test',
  address: 'Ç, Ş; Sokak\\B\n' + 'ğ'.repeat(60),
}, 'Güzel, Restoran');
const unfolded = contact.replace(/\r\n /g, '');
assert.ok(unfolded.includes('FN:Güzel\\, Restoran\r\n'));
assert.ok(unfolded.includes('TEL;TYPE=WORK,VOICE:+905321112233\r\n'));
assert.ok(unfolded.includes('TEL;TYPE=WORK,CELL:+442079460958\r\n'));
assert.ok(unfolded.includes('EMAIL;TYPE=INTERNET,WORK:info@example.test\r\n'));
assert.ok(unfolded.includes('ADR;TYPE=WORK:;;Ç\\, Ş\\; Sokak\\\\B\\n'));
assert.ok(contact.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
assert.ok(contact.endsWith('END:VCARD\r\n'));
assert.equal(m.contactCardVcf(m.CONTACT_CARD_DEFAULTS, 'Test'), null);
// harita noktası: geçerli çift tutulur, yarım/aralık dışı atılır
const pin = m.normalizeContactCard({ lat: 41.0082123456, lng: 28.9784 });
assert.equal(pin.lat, 41.008212);
assert.equal(pin.lng, 28.9784);
assert.deepEqual([m.normalizeContactCard({ lat: 41 }).lat, m.normalizeContactCard({ lat: 41 }).lng], [null, null]);
assert.equal(m.normalizeContactCard({ lat: 91, lng: 10 }).lat, null);
assert.equal(m.normalizeContactCard({ lat: '41', lng: '29' }).lat, null);
assert.equal(m.contactCardHasContent({ ...m.CONTACT_CARD_DEFAULTS, lat: 41, lng: 29 }), true);
assert.equal(m.contactCardMapUrl({ mapUrl: '', address: 'x', lat: 41, lng: 29 }), 'https://www.google.com/maps/search/?api=1&query=41,29');
assert.equal(m.contactCardMapUrl({ mapUrl: 'https://maps.app.goo.gl/x', address: 'x', lat: 41, lng: 29 }), 'https://maps.app.goo.gl/x');
assert.equal(m.normalizeContactCard({ placeLabel: '  Bahçe   Sk., Kadıköy ' }).placeLabel, 'Bahçe Sk., Kadıköy');
assert.equal(m.normalizeContactCard({}).placeLabel, '');
assert.equal(m.normalizeContactCard({ photoUrl: '/uploads/logo-123.jpg' }).photoUrl, '/uploads/logo-123.jpg');
assert.equal(m.normalizeContactCard({ photoUrl: 'https://kotu.com/x.jpg' }).photoUrl, '');
assert.equal(m.normalizeContactCard({ photoUrl: '/uploads/../etc/passwd' }).photoUrl, '');
assert.equal(m.normalizeContactCard({ photoUrl: '/uploads/a/b.jpg' }).photoUrl, '');
// kaydet-oku turu değişmez
assert.deepEqual(m.parseContactCard(m.serializeContactCard(c)), c);
console.log('PASS: iletişim kartı şeması');
