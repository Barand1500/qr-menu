import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { config } from './config.js';
import authRouter from './routes/auth.js';
import groupsRouter from './routes/groups.js';
import productsRouter from './routes/products.js';
import dashboardRouter from './routes/dashboard.js';
import statsRouter from './routes/stats.js';
import showcaseRouter from './routes/showcase.js';
import usersRouter from './routes/users.js';
import settingsRouter from './routes/settings.js';
import menuSetupRouter from './routes/menu-setup.js';
import publicMenuRouter from './routes/public-menu.js';
import languagesRouter from './routes/languages.js';
import translateRouter from './routes/translate.js';
import complaintsRouter from './routes/complaints.js';
import suggestionsRouter from './routes/suggestions.js';
import managerMessagesRouter, { publicManagerMessages } from './routes/manager-messages.js';
import tableRequestsRouter from './routes/table-requests.js';
import currenciesRouter from './routes/currencies.js';
import addonsRouter from './routes/addons.js';
import barcodeRouter from './routes/barcode.js';
import campaignsRouter from './routes/campaigns.js';
import bulkTranslateRouter from './routes/bulk-translate.js';
import tableFloorRouter from './routes/table-floor.js';
import garsonRouter from './routes/garson.js';
import mapTilesRouter from './routes/map-tiles.js';
import publicConfigRouter from './routes/public-config.js';
import aiAssistantRouter from './routes/ai-assistant.js';
import customerAuthRouter from './routes/customer-auth.js';
import menuGamesRouter from './routes/menu-games.js';
import customersRouter from './routes/customers.js';
import themeSettingsRouter from './routes/theme-settings.js';
import { sefimAdminRouter, sefimBridgeRouter } from './routes/sefim.js';
import { adminLicenseRouter, publicLicenseRouter } from './routes/license.js';
import { licenseGuard } from './lib/license.js';

export function createApp() {
  const app = express();
  // nginx aynı makinede (127.0.0.1) çalışır: yalnızca ondan gelen X-Forwarded-For'a güvenilir, böylece
  // req.ip gerçek ziyaretçi IP'si olur (lisans IP kısıtlaması ve deneme sınırları için). Dışarıdan
  // gönderilen sahte başlıkla IP taklit edilemez. Gerekirse TRUST_PROXY ile değiştirilebilir.
  app.set('trust proxy', process.env.TRUST_PROXY?.trim() || 'loopback');

  app.use((_req, res, next) => {
    // OSM / harita karoları için Referer gönderilebilsin (no-referrer engelini gevşet)
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin: config.corsOrigin.includes('*') ? true : config.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(path.resolve(config.uploadDir)));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', version: config.version });
  });

  // Lisans: /api/health ve /api/public/* dışındaki tüm API uçları geçerli lisans ister.
  app.use('/api/public/license', publicLicenseRouter);
  app.use('/api', licenseGuard);
  app.use('/api/admin/license', adminLicenseRouter);

  app.use('/api/auth', authRouter);
  app.use('/api/customer/auth', customerAuthRouter);
  app.use('/api/admin/groups', groupsRouter);
  app.use('/api/admin/products', productsRouter);
  app.use('/api/admin/dashboard', dashboardRouter);
  app.use('/api/admin/stats', statsRouter);
  app.use('/api/admin/showcase', showcaseRouter);
  app.use('/api/admin/users', usersRouter);
  app.use('/api/admin/customers', customersRouter);
  app.use('/api/admin/settings', settingsRouter);
  app.use('/api/admin/menu-setup', menuSetupRouter);
  app.use('/api/admin/theme-settings', themeSettingsRouter);
  app.use('/api/admin/languages', languagesRouter);
  app.use('/api/admin/translate', translateRouter);
  app.use('/api/admin/complaints', complaintsRouter);
  app.use('/api/admin/suggestions', suggestionsRouter);
  app.use('/api/admin/manager-messages', managerMessagesRouter);
  app.use('/api/admin/table-requests', tableRequestsRouter);
  app.use('/api/admin/currencies', currenciesRouter);
  app.use('/api/admin/addons', addonsRouter);
  app.use('/api/admin/barcode', barcodeRouter);
  app.use('/api/admin/campaigns', campaignsRouter);
  app.use('/api/admin/bulk-translate', bulkTranslateRouter);
  app.use('/api/admin/table-floor', tableFloorRouter);
  app.use('/api/admin/garson', garsonRouter);
  app.use('/api/admin/ai', aiAssistantRouter);
  app.use('/api/admin/sefim', sefimAdminRouter);
  app.use('/api/sefim', sefimBridgeRouter);
  app.use('/api/menu', publicManagerMessages);
  app.use('/api/menu', publicMenuRouter);
  app.use('/api/menu', menuGamesRouter);
  app.use('/api/map-tiles', mapTilesRouter);
  app.use('/api/public', publicConfigRouter);

  const publicDir = path.resolve(process.env.PUBLIC_DIR || './public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      res.sendFile(path.join(publicDir, 'index.html'), (err) => {
        if (err) next();
      });
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ message: 'Endpoint bulunamadı' });
  });

  app.use((err: Error & { status?: number; statusCode?: number; type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Geçersiz istek gövdesi' });
    }
    res.status(err.status || err.statusCode || 500).json({ message: 'Sunucu hatası' });
  });

  return app;
}
