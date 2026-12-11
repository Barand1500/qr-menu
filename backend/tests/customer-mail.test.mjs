import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = path.join(root, 'backend/node_modules/.login-check/customer-mail.mjs');
const test = { options: [], messages: [], closed: 0, fail: false };
globalThis.__smtpTest = test;
await build({
  entryPoints: [path.join(root, 'backend/src/lib/customer-mail.ts')],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  plugins: [
    {
      name: 'fake-smtp-transport',
      setup(b) {
        b.onResolve({ filter: /^nodemailer$/ }, () => ({ path: 'smtp', namespace: 'test' }));
        // İşletme SMTP'si bu testte yok: .env yolu sınanır
        b.onResolve({ filter: /(^|\/)integrations\.js$/ }, () => ({ path: 'integrations', namespace: 'test' }));
        b.onResolve({ filter: /(^|\/)integration-send\.js$/ }, () => ({ path: 'integration-send', namespace: 'test' }));
        b.onLoad({ filter: /^integrations$/, namespace: 'test' }, () => ({ contents: 'export async function loadActiveSmtp(id){return id===7?{host:"smtp.isletme.test",fromEmail:"destek@isletme.test",fromName:"İşletme"}:null}', loader: 'js' }));
        b.onLoad({ filter: /^integration-send$/, namespace: 'test' }, () => ({ contents: 'export function smtpTransport(c){const t=globalThis.__smtpTest;t.own=c.host;return{async sendMail(m){t.messages.push(m);return{}},close(){t.closed++}}}export function smtpFrom(c){return c.fromName+" <"+c.fromEmail+">"}', loader: 'js' }));
        b.onLoad({ filter: /^smtp$/, namespace: 'test' }, () => ({
          contents: `export default {createTransport(options){const t=globalThis.__smtpTest;t.options.push(options);return{async sendMail(message){if(t.fail)throw Error('SMTP failed');t.messages.push(message);return{}},close(){t.closed++}}}};`,
          loader: 'js',
        }));
      },
    },
  ],
});
const { sendCustomerCode, customerMailConfigured, customerMailAvailable } = await import(pathToFileURL(outfile).href);
Object.assign(process.env, {
  CUSTOMER_SMTP_HOST: 'smtp.example.test',
  CUSTOMER_SMTP_PORT: '587',
  CUSTOMER_SMTP_USER: 'test',
  CUSTOMER_SMTP_PASSWORD: 'test-secret',
  CUSTOMER_MAIL_FROM: 'Menu QR <login@example.test>',
});
assert.equal(customerMailConfigured(), true);
await sendCustomerCode('customer@example.test', '123456', 'register');
assert.equal(test.options[0].secure, false);
assert.equal(test.options[0].requireTLS, true);
assert.equal(test.options[0].port, 587);
assert.deepEqual(test.messages[0].to, { address: 'customer@example.test', name: '' });
assert.ok(test.messages[0].text.includes('123456'));
assert.ok(test.messages[0].html.includes('123456'));
assert.equal(test.closed, 1);
process.env.CUSTOMER_SMTP_PORT = '465';
await sendCustomerCode('customer@example.test', '234567', 'reset');
assert.equal(test.options[1].secure, true);
assert.equal(test.options[1].requireTLS, false);
assert.equal(test.closed, 2);
assert.ok(test.messages[1].subject.includes('şifre'));
await assert.rejects(sendCustomerCode('customer@example.test', '<bad>', 'register'));
assert.equal(test.options.length, 2);
test.fail = true;
await assert.rejects(sendCustomerCode('customer@example.test', '345678', 'register'));
assert.equal(test.closed, 3);
delete process.env.CUSTOMER_SMTP_PASSWORD;
assert.equal(customerMailConfigured(), false);
await assert.rejects(sendCustomerCode('customer@example.test', '456789', 'register'));
assert.equal(test.options.length, 3);
// .env boşken menüdeki işletmenin Entegrasyonlar SMTP'si kullanılır
assert.equal(await customerMailAvailable(7), true);
assert.equal(await customerMailAvailable(8), false);
assert.equal(await customerMailAvailable(null), false);
await sendCustomerCode('customer@example.test', '456789', 'register', 7);
assert.equal(test.own, 'smtp.isletme.test');
assert.equal(test.messages.at(-1).from, 'İşletme <destek@isletme.test>');
await assert.rejects(sendCustomerCode('customer@example.test', '456789', 'register', 8));
console.log(
  'PASS: SMTP settings, mandatory STARTTLS on 587, TLS on 465, message recipient/body, transport close on success/failure, missing-configuration rejection, restaurant integration SMTP fallback. No external email sent.'
);
