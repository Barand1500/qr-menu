import { Router, type Response } from 'express';
import { authRequired } from '../lib/auth.js';
import {
  adminLicenseInfo,
  allowLicenseActivation,
  applyLicenseKey,
  licenseCheck,
  licenseSettings,
  LicenseKeyError,
  publicLicenseStatus,
} from '../lib/license.js';

function sendKeyError(res: Response, err: unknown) {
  if (err instanceof LicenseKeyError)
    return res.status(err.status).json({ message: err.message, reason: err.reason ?? null });
  console.error('[license]', err instanceof Error ? err.message : err);
  return res.status(500).json({ message: 'Lisans doğrulanamadı. Tekrar deneyin.' });
}

/** /api/public/license — oturum gerekmez, lisans korumasının dışındadır. */
export const publicLicenseRouter = Router();
publicLicenseRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

publicLicenseRouter.get('/', async (req, res) => {
  res.json(
    await publicLicenseStatus({
      force: req.query.refresh === '1',
      ip: req.ip,
      // Müşteri menüsü IP kısıtlamasından muaftır; panel/garson ekranları 'panel' ister.
      scope: req.query.scope === 'menu' ? 'menu' : 'panel',
    }),
  );
});

/** Kilit ekranından anahtar girişi. Yalnızca lisans geçersizken çalışır. */
publicLicenseRouter.post('/activate', async (req, res) => {
  if (!allowLicenseActivation(req.ip || 'unknown'))
    return res
      .status(429)
      .setHeader('Retry-After', '600')
      .json({ message: 'Çok fazla deneme yapıldı. 10 dakika sonra tekrar deneyin.' });
  if (!licenseSettings().enabled)
    return res.status(409).json({ message: 'Lisans denetimi kapalı. Anahtarı yönetim panelinden kaydedebilirsiniz.' });
  const current = await licenseCheck();
  if (current.valid)
    return res
      .status(409)
      .json({ message: 'Lisans zaten etkin. Anahtar yalnızca yönetim panelinden değiştirilebilir.' });
  try {
    await applyLicenseKey(req.body?.expectedKey);
    res.json(await publicLicenseStatus({ ip: req.ip, scope: 'panel' }));
  } catch (err) {
    sendKeyError(res, err);
  }
});

/** /api/admin/license — yalnızca yönetici. */
export const adminLicenseRouter = Router();
adminLicenseRouter.use(authRequired, (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Bu işlem için yönetici yetkisi gerekir.' });
  next();
});

adminLicenseRouter.get('/info', async (req, res) => {
  res.json(await adminLicenseInfo({ force: req.query.refresh === '1' }));
});

adminLicenseRouter.put('/info', async (req, res) => {
  try {
    await applyLicenseKey(req.body?.expectedKey);
    res.json(await adminLicenseInfo());
  } catch (err) {
    sendKeyError(res, err);
  }
});
