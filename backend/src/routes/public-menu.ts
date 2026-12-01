import { PRESENCE_KINDS, updatePresence, type PresenceKind } from '../lib/table-presence.js';
import { recommendMeals, type MealHunger, type MealTaste, type MealBudget } from '../lib/menu-recommendations.js';
import { searchMenu } from '../lib/menuSearch.js';
import { IMAGE_FIT_KEY, parseImageFit } from '../lib/image-fit.js';
import { parseServiceRequest } from '../lib/table-service-request.js';
import { Router, type Request } from 'express';
import { prisma } from '../lib/prisma.js';
import { loadSofraConfig } from '../lib/sofra.js';
import { parseClientMeta } from '../lib/client-meta.js';
import {
  getGroupName,
  getRawField,
  getLanguages,
  getProductField,
  getShowcaseTitles,
  getWelcomeMessage,
} from '../lib/i18n-json.js';
import { parseSocialLinks, publicSocialLinks } from '../lib/social.js';
import { isAddonActive } from '../addons/ownership.js';
import { parseMenuAssistantStyle, MENU_ASSISTANT_STYLE_KEY } from '../lib/menu-assistant-style.js';
import {
  MENU_LINEAR_CONFIG_KEY,
  parseLinearThemeConfig,
} from '../lib/menu-linear-config.js';
import {
  MENU_ANIMASYON_CONFIG_KEY,
  parseAnimasyonThemeConfig,
} from '../lib/menu-animasyon-config.js';
import {
  MENU_SADE_CONFIG_KEY,
  parseSadeThemeConfig,
} from '../lib/menu-sade-config.js';
import {
  MENU_STANDART_CONFIG_KEY,
  parseStandartThemeConfig,
} from '../lib/menu-standart-config.js';
import {
  MENU_ALIVE_CONFIG_KEY,
  parseAliveThemeConfig,
} from '../lib/menu-alive-config.js';
import {
  MENU_LUXURY_CONFIG_KEY,
  parseLuxuryThemeConfig,
} from '../lib/menu-luxury-config.js';
import {
  MENU_SIPARIS_CONFIG_KEY,
  parseSiparisThemeConfig,
} from '../lib/menu-siparis-config.js';
import { loadTableServiceState } from '../lib/table-service.js';
import { isMenuGamesEnabled, MENU_GAMES_CONFIG_KEY, MENU_GAMES_KEY, parseMenuGamesConfig, publicMenuGamesPayload } from '../lib/menu-games.js';
import {
  TIME_MENU_KEY,
  buildTimeMenuRuntime,
  patchProductForSlot,
  type TimeMenuRuntime,
} from '../lib/time-menu.js';
import {
  isCodeVerified,
  loadTableSessionCodeConfig,
  resolveCodeGateStatus,
} from '../lib/table-session-code.js';
import { cleanVisitorId, callPerson, joinPerson } from '../lib/table-people.js';
import { logRepeatCall, logSession, recordPerson } from '../lib/table-session-log.js';
import {
  appendOrdersToSession,
  findActiveSession,
  openOrGetSession,
  parseSessionMeta,
  type FloorOrderItem,
} from '../lib/table-floor.js';
import { consumeStockForItems, isSoldOut } from '../lib/product-stock.js';
import { parseProductImages } from '../lib/product-images.js';
import { parseAllergenTags } from '../lib/diet-allergens.js';
import {
  loadPrefCatalog,
  sanitizeAllergenTagsForCatalog,
  sanitizeDietTagsForCatalog,
} from '../lib/pref-catalog.js';
import {
  applyCampaignPrice,
  getCampaignSlug,
  loadCampaignContext,
  type CampaignCtx,
} from '../lib/campaigns.js';
import { distanceMeters, isWithinGeoLock, loadGeoLock } from '../lib/geo-lock.js';
import { isMaintenanceEnabled } from '../lib/maintenance.js';
import { addRunnerScore, getRunnerScores } from '../lib/maintenance-scores.js';
import { ABOUT_PAGE_KEY, parseAboutPage } from '../lib/about-page.js';
import { REVIEWS_KEY, parseReviews } from '../lib/reviews-config.js';
import { loadDict, translateStoryName, translateAbout, translateCampaignName, translateContact, translateOptionGroups } from '../lib/translatable.js';
import { buildPublicReviews } from '../lib/reviews-public.js';
import { CONTACT_CARD_KEY, contactCardHasContent, parseContactCard } from '../lib/contact-card.js';
import {
  WELCOME_BASKETBALL_CONFIG_KEY,
  parseWelcomeBasketballConfig,
} from '../lib/welcome-basketball-config.js';
import {
  WELCOME_CUPS_CONFIG_KEY,
  parseWelcomeCupsConfig,
} from '../lib/welcome-cups-config.js';
import { activeOptionGroups, computeUnitPrice, validateSelections, type OptionSelectionInput } from '../lib/product-options.js';
import { queueSefimOrder } from '../lib/sefim-orders.js';

/** Müşteriye yalnızca açık ve içeriği olan kart gider; metinler istenen dile çevrilmiş gelir. */
function publicContactCard(raw: string | null | undefined, dict: Awaited<ReturnType<typeof loadDict>>, lang: string) {
  const card = parseContactCard(raw);
  return card.enabled && contactCardHasContent(card) ? translateContact(card, dict, lang) : null;
}

const router = Router();

function getLangCode(req: { query: Record<string, unknown> }): string {
  return String(req.query.lang || 'tr');
}

function mapCurrency(currency?: {
  id: number;
  code: string;
  name: string;
  symbol: string;
} | null) {
  if (!currency) {
    return { code: 'TRY', name: 'Türk Lirası', symbol: '₺' };
  }
  return {
    code: currency.code,
    name: currency.name,
    symbol: currency.symbol,
  };
}

function campaignMeta(campaign: CampaignCtx | null, dict: Awaited<ReturnType<typeof loadDict>>, lang: string) {
  if (!campaign) return null;
  return {
    name: translateCampaignName(campaign.name, campaign.slug, dict, lang),
    slug: campaign.slug,
    itemCount: campaign.productIds.length,
  };
}

function stockPublicFields(p: { stockQty?: number | null }) {
  const stockQty = p.stockQty ?? null;
  return { stockQty, soldOut: isSoldOut(stockQty) };
}

async function getTimeMenuRuntime(restaurantId: number): Promise<TimeMenuRuntime> {
  const row = await prisma.setting.findFirst({
    where: { restaurantId, key: TIME_MENU_KEY },
  });
  return buildTimeMenuRuntime(row?.value);
}

async function trackView(
  restaurantId: number,
  entityType: 'group' | 'product' | 'showcase' | 'menu',
  entityId: number,
  sessionId: string,
  req: Request,
  lang?: string | null
) {
  const meta = parseClientMeta(String(req.headers['user-agent'] || ''), lang);
  await prisma.viewEvent.create({
    data: {
      restaurantId,
      entityType,
      entityId,
      sessionId,
      lang: meta.lang,
      device: meta.device,
      os: meta.os,
    },
  });
}

router.get('/resolve', async (_req, res) => {
  const restaurant = await prisma.restaurant.findFirst({ orderBy: { id: 'asc' } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const maintenance = await isMaintenanceEnabled(restaurant.id);
  res.json({
    id: restaurant.id,
    name: restaurant.name,
    slug: restaurant.slug,
    logoUrl: restaurant.logoUrl,
    themes: { welcome: 'sofra', menu: 'sofra' },
    maintenance,
  });
});

/** Bakım modu durumu */
// Menüdeki servis butonları: açık olanlar, gösterim sırasıyla
router.get('/:slug/services', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { slug: String(req.params.slug) },
  });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const state = await loadTableServiceState(restaurant.id);
  res.json({ kinds: state.kinds });
});

router.get('/:slug/maintenance', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const enabled = await isMaintenanceEnabled(restaurant.id);
  res.json({
    enabled,
    restaurantName: restaurant.name,
  });
});

/** Garson koşusu skor tablosu */
router.get('/:slug/maintenance/scores', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const scores = await getRunnerScores(restaurant.id);
  res.json({ scores });
});

router.post('/:slug/maintenance/scores', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  try {
    const scores = await addRunnerScore(
      restaurant.id,
      String(req.body?.name ?? ''),
      Number(req.body?.score)
    );
    res.json({ scores });
  } catch (e) {
    res.status(400).json({ message: e instanceof Error ? e.message : 'Kayıt başarısız' });
  }
});

/** Konum kilidi durumu (karşılama öncesi) */
router.get('/:slug/geo-lock', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const cfg = await loadGeoLock(restaurant.id);
  if (!cfg.enabled) {
    return res.json({ enabled: false });
  }
  res.json({
    enabled: true,
    lat: cfg.lat,
    lng: cfg.lng,
    radiusMeters: cfg.radiusMeters,
  });
});

/** Konum doğrulama */
router.post('/:slug/geo-check', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const cfg = await loadGeoLock(restaurant.id);
  if (!cfg.enabled) {
    return res.json({ allowed: true, enabled: false });
  }

  const lat = Number((req.body as { lat?: number }).lat);
  const lng = Number((req.body as { lng?: number }).lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({
      allowed: false,
      enabled: true,
      code: 'GEO_REQUIRED',
      message: 'Konum izni gerekli',
    });
  }

  const dist = distanceMeters(cfg.lat, cfg.lng, lat, lng);
  const allowed = dist <= cfg.radiusMeters;
  res.json({
    allowed,
    enabled: true,
    distanceMeters: Math.round(dist),
    radiusMeters: cfg.radiusMeters,
    code: allowed ? 'OK' : 'GEO_OUTSIDE',
    message: allowed ? 'Tamam' : 'Bölge dışındasınız',
  });
});

router.get('/:slug/reviews', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: String(req.params.slug) } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const row = await prisma.setting.findUnique({
    where: { restaurantId_key: { restaurantId: restaurant.id, key: REVIEWS_KEY } },
  });
  const lang = String(req.query.lang || 'tr').slice(0, 8);
  const reviews = await buildPublicReviews(parseReviews(row?.value), lang, await loadDict(restaurant.id));
  // Visibility must be fresh; Google responses are cached separately on the server.
  res.setHeader('Cache-Control', 'no-store');
  res.json({ reviews });
});

router.get('/:slug/welcome', async (req, res) => {
  const slug = req.params.slug;
  const campaignSlug = getCampaignSlug(req.query);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const [
    languages,
    musicSetting,
    socialSetting,
    campaign,
    prefCatalog,
    basketballSetting,
    cupsSetting,
  ] = await Promise.all([
    prisma.language.findMany({ where: { isActive: true }, orderBy: { id: 'asc' } }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: 'welcome_music_url' },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: 'social_links' },
      },
    }),
    loadCampaignContext(restaurant.id, campaignSlug),
    loadPrefCatalog(restaurant.id),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: {
          restaurantId: restaurant.id,
          key: WELCOME_BASKETBALL_CONFIG_KEY,
        },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: {
          restaurantId: restaurant.id,
          key: WELCOME_CUPS_CONFIG_KEY,
        },
      },
    }),
  ]);

  const welcomeI18n = (restaurant.welcomeI18n as Record<string, { message?: string }>) || {};
  const welcomeByLang = Object.fromEntries(
    languages.map((l) => [l.code, welcomeI18n[l.code]?.message || welcomeI18n.tr?.message || ''])
  );

  res.json({
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      logoUrl: restaurant.logoUrl,
    },
    languages: languages.map((l) => ({ code: l.code, name: l.name })),
    welcomeByLang,
    welcomeMusicUrl: musicSetting?.value || null,
    theme: 'sofra',
    sofra: await loadSofraConfig(restaurant.id, restaurant.welcomeI18n),
    campaign: campaignMeta(campaign, await loadDict(restaurant.id), getLangCode(req).toLowerCase().split('-')[0]),
    socialLinks: publicSocialLinks(parseSocialLinks(socialSetting?.value), 'welcome'),
    prefCatalog,
    basketballConfig: parseWelcomeBasketballConfig(basketballSetting?.value),
    cupsConfig: parseWelcomeCupsConfig(cupsSetting?.value),
  });
});

router.get('/:slug/products/:productId', async (req, res) => {
  const slug = req.params.slug;
  const productId = Number(req.params.productId);
  const lang = getLangCode(req);
  const sessionId = String(req.query.sessionId || 'anonymous');
  const campaignSlug = getCampaignSlug(req.query);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const language = await prisma.language.findFirst({ where: { code: lang, isActive: true } });
  const activeLang = language?.code || 'tr';
  const dict = await loadDict(restaurant.id);
  const campaign = await loadCampaignContext(restaurant.id, campaignSlug);

  if (campaignSlug && !campaign) {
    return res.status(404).json({ message: 'Kampanya bulunamadı' });
  }
  if (campaign && !campaign.itemByProductId.has(productId)) {
    return res.status(404).json({ message: 'Ürün bu kampanyada yok' });
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, restaurantId: restaurant.id, isActive: true },
    include: { group: true, currency: true },
  });
  if (!product) return res.status(404).json({ message: 'Ürün bulunamadı' });

  const timeMenu = await getTimeMenuRuntime(restaurant.id);
  if (timeMenu.config.enabled && timeMenu.slot) {
    const rule = timeMenu.rules.get(product.id);
    if (rule?.hidden) return res.status(404).json({ message: 'Ürün bulunamadı' });
  }

  await trackView(restaurant.id, 'product', productId, sessionId, req, activeLang);

  const features = Array.isArray(product.features)
    ? product.features.filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
    : [];
  const legacyFeatures: string[] = [];
  if (product.isVegan) legacyFeatures.push('Vegan');
  if (product.isVegetarian) legacyFeatures.push('Vejeteryan');
  if (product.isGlutenFree) legacyFeatures.push('Glutensiz');
  if (product.isDiabetic) legacyFeatures.push('Diyabetik');

  const images = parseProductImages(product);
  const priced = applyCampaignPrice(
    product.id,
    {
      price: Number(product.price),
      currency: mapCurrency(product.currency),
    },
    campaign,
    mapCurrency
  );
  const timePatch = timeMenu.config.enabled
    ? patchProductForSlot(
        product.id,
        { isRecommended: product.isRecommended, price: priced.price },
        timeMenu.rules.get(product.id)
      )
    : null;
  const prefCatalog = await loadPrefCatalog(restaurant.id);
  const [tableServiceSetting, gamesConfigSetting, gamesLegacySetting, animasyonConfigSetting, sadeConfigSetting, standartConfigSetting, aliveConfigSetting, luxuryConfigSetting, linearConfigSetting, siparisConfigSetting] =
    await Promise.all([
    loadTableServiceState(restaurant.id),
    prisma.setting.findFirst({
      where: { restaurantId: restaurant.id, key: MENU_GAMES_CONFIG_KEY },
    }),
    prisma.setting.findFirst({
      where: { restaurantId: restaurant.id, key: MENU_GAMES_KEY },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_ANIMASYON_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_SADE_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_STANDART_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_ALIVE_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_LUXURY_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_LINEAR_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_SIPARIS_CONFIG_KEY },
      },
    }),
  ]);

  const sadeCfg = parseSadeThemeConfig(sadeConfigSetting?.value);
  const standartCfg = parseStandartThemeConfig(standartConfigSetting?.value);
  const aliveCfg = parseAliveThemeConfig(aliveConfigSetting?.value);
  const animasyonCfg = parseAnimasyonThemeConfig(animasyonConfigSetting?.value);
  const luxuryCfg = parseLuxuryThemeConfig(luxuryConfigSetting?.value);
  const linearCfg = parseLinearThemeConfig(linearConfigSetting?.value);
  const siparisCfg = parseSiparisThemeConfig(siparisConfigSetting?.value);
  const plateSetting = await prisma.setting.findUnique({
    where: { restaurantId_key: { restaurantId: restaurant.id, key: 'product_plate_view' } },
  });
  const gamesCfg = parseMenuGamesConfig(gamesConfigSetting?.value, gamesLegacySetting?.value);

  res.json({
    id: product.id,
    name: getProductField(product.i18n, activeLang, 'name'),
    description: getProductField(product.i18n, activeLang, 'description'),
    ingredients: getProductField(product.i18n, activeLang, 'ingredients'),
    allergens: getProductField(product.i18n, activeLang, 'allergens'),
    allergenTags: sanitizeAllergenTagsForCatalog(product.allergenTags, prefCatalog),
    dietTags: sanitizeDietTagsForCatalog(product.dietTags, prefCatalog),
    isVegan: product.isVegan,
    isVegetarian: product.isVegetarian,
    isGlutenFree: product.isGlutenFree,
    isDiabetic: product.isDiabetic,
    price: timePatch?.price ?? priced.price,
    currency: priced.currency,
    imageUrl: images[0] ?? null,
    images,
    prepTimeMinutes: product.prepTimeMinutes,
    calories: product.calories,
    isRecommended: timePatch?.isRecommended ?? product.isRecommended,
    features: features.length > 0 ? features : legacyFeatures,
    campaign: campaignMeta(campaign, dict, activeLang),
    theme: 'sofra',
    sofra: await loadSofraConfig(restaurant.id, restaurant.welcomeI18n),
    group: {
      id: product.group.id,
      name: getGroupName(product.group.i18n, activeLang),
    },
    restaurant: {
      name: restaurant.name,
      slug: restaurant.slug,
      logoUrl: restaurant.logoUrl,
    },
    menuFeatures: {
      tableService: tableServiceSetting.enabled,
      menuGames: publicMenuGamesPayload(gamesCfg),
      animasyonCart: animasyonCfg.cartEnabled,
      animasyonVariants: animasyonCfg.variantsEnabled,
      standartCart: standartCfg.cartEnabled,
      standartVariants: standartCfg.variantsEnabled,
      sadeCart: sadeCfg.cartEnabled,
      sadeVariants: sadeCfg.variantsEnabled,
      aliveCart: aliveCfg.cartEnabled,
      aliveVariants: aliveCfg.variantsEnabled,
      luxuryCart: luxuryCfg.cartEnabled,
      luxuryVariants: luxuryCfg.variantsEnabled,
      linearCart: linearCfg.cartEnabled,
      linearVariants: linearCfg.variantsEnabled,
      siparisCart: siparisCfg.cartEnabled,
      siparisVariants: siparisCfg.variantsEnabled,
      plateView: plateSetting?.value === 'true',
    },
    optionGroups: translateOptionGroups(activeOptionGroups(product.optionGroups), product.id, dict, activeLang),
    ...stockPublicFields(product),
  });
});

router.get('/:slug', async (req, res) => {
  const slug = req.params.slug;
  const lang = getLangCode(req);
  const sessionId = String(req.query.sessionId || 'anonymous');
  const campaignSlug = getCampaignSlug(req.query);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const language = await prisma.language.findFirst({ where: { code: lang, isActive: true } });
  const activeLang = language?.code || 'tr';
  const dict = await loadDict(restaurant.id);
  const campaign = await loadCampaignContext(restaurant.id, campaignSlug);

  if (campaignSlug && !campaign) {
    return res.status(404).json({ message: 'Kampanya bulunamadı' });
  }

  const [
    groups,
    bannerShowcase,
    storyShowcase,
    languages,
    aboutSetting,
    aboutPageSetting,
    contactCardSetting,
    socialSetting,
    menuAssistant,
    assistantStyleSetting,
    tableServiceSetting,
    gamesConfigSetting,
    gamesLegacySetting,
    linearConfigSetting,
    animasyonConfigSetting,
    sadeConfigSetting,
    standartConfigSetting,
    aliveConfigSetting,
    luxuryConfigSetting,
    siparisConfigSetting,
  ] = await Promise.all([
    prisma.group.findMany({
      where: { restaurantId: restaurant.id, isActive: true, parentId: null },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.showcaseImage.findMany({
      where: {
        restaurantId: restaurant.id,
        isActive: true,
        isDeleted: false,
        displayType: 'banner',
      },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.showcaseImage.findMany({
      where: {
        restaurantId: restaurant.id,
        isActive: true,
        isDeleted: false,
        displayType: 'story',
      },
      include: {
        product: { select: { id: true, groupId: true, i18n: true } },
      },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.language.findMany({ where: { isActive: true } }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: 'company_about' },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: ABOUT_PAGE_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: CONTACT_CARD_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: 'social_links' },
      },
    }),
    isAddonActive(restaurant.id, 'menu-assistant'),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_ASSISTANT_STYLE_KEY },
      },
    }),
    loadTableServiceState(restaurant.id),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_GAMES_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_GAMES_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_LINEAR_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_ANIMASYON_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_SADE_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_STANDART_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_ALIVE_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_LUXURY_CONFIG_KEY },
      },
    }),
    prisma.setting.findUnique({
      where: {
        restaurantId_key: { restaurantId: restaurant.id, key: MENU_SIPARIS_CONFIG_KEY },
      },
    }),
  ]);

  await trackView(restaurant.id, 'menu', restaurant.id, sessionId, req, activeLang);

  const timeMenu = await getTimeMenuRuntime(restaurant.id);
  const hiddenProductIds =
    timeMenu.config.enabled && timeMenu.slot
      ? new Set(
          [...timeMenu.rules.entries()]
            .filter(([, r]) => r.hidden)
            .map(([id]) => id)
        )
      : null;

  /** Dilimde gizli ürünler düşülünce grup başına kalan aktif ürün sayısı */
  let visibleCountByGroup = new Map<number, number>();
  if (hiddenProductIds) {
    const activeProducts = await prisma.product.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
      select: { id: true, groupId: true },
    });
    visibleCountByGroup = new Map();
    for (const p of activeProducts) {
      if (hiddenProductIds.has(p.id)) continue;
      visibleCountByGroup.set(p.groupId, (visibleCountByGroup.get(p.groupId) || 0) + 1);
    }
  }

  const campaignCounts = new Map<number, number>();
  if (campaign) {
    for (const item of campaign.itemByProductId.values()) {
      if (hiddenProductIds?.has(item.productId)) continue;
      campaignCounts.set(item.groupId, (campaignCounts.get(item.groupId) || 0) + 1);
    }
  }

  const mappedGroups = groups
    .map((g) => {
      const children = g.children
        .filter((c) => {
          if (campaign && (campaignCounts.get(c.id) || 0) === 0) return false;
          if (hiddenProductIds && (visibleCountByGroup.get(c.id) || 0) === 0) return false;
          return true;
        })
        .map((c) => ({
          id: c.id,
          name: getGroupName(c.i18n, activeLang),
          imageUrl: c.imageUrl,
          sortOrder: c.sortOrder,
        }));

      let productCount = campaign
        ? campaignCounts.get(g.id) || 0
        : g._count.products;

      if (hiddenProductIds && !campaign) {
        productCount = visibleCountByGroup.get(g.id) || 0;
      }

      if (campaign && productCount === 0 && children.length === 0) {
        return null;
      }

      if (hiddenProductIds && productCount === 0 && children.length === 0) {
        return null;
      }

      return {
        id: g.id,
        name: getGroupName(g.i18n, activeLang),
        imageUrl: g.imageUrl,
        sortOrder: g.sortOrder,
        productCount,
        children,
      };
    })
    .filter(Boolean);

  const stories = storyShowcase
    .filter((s) => s.imageUrl && s.productId && s.product)
    .filter((s) => !campaign || campaign.itemByProductId.has(s.productId!))
    .filter((s) => !hiddenProductIds || !hiddenProductIds.has(s.productId!))
    .map((s) => ({
      id: s.id,
      name: translateStoryName(s.id, s.name, dict, activeLang),
      imageUrl: s.imageUrl,
      productId: s.productId!,
      groupId: s.product!.groupId,
      sortOrder: s.sortOrder,
      durationSeconds: s.durationSeconds,
      productName: getProductField(s.product!.i18n, activeLang, 'name'),
    }));

  res.json({
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      logoUrl: restaurant.logoUrl,
    },
    welcomeMessage: getWelcomeMessage(restaurant.welcomeI18n, activeLang),
    about: aboutSetting?.value || '',
    aboutPage: translateAbout(parseAboutPage(aboutPageSetting?.value, aboutSetting?.value || ''), dict, activeLang),
    contactCard: publicContactCard(contactCardSetting?.value, dict, activeLang),
    languages: languages.map((l) => ({ code: l.code, name: l.name })),
    theme: 'sofra',
    sofra: await loadSofraConfig(restaurant.id, restaurant.welcomeI18n),
    campaign: campaignMeta(campaign, dict, activeLang),
    features: {
      menuAssistant,
      menuAssistantStyle: menuAssistant
        ? parseMenuAssistantStyle(assistantStyleSetting?.value)
        : undefined,
      tableService: tableServiceSetting.enabled,
      menuGames: publicMenuGamesPayload(
        parseMenuGamesConfig(gamesConfigSetting?.value, gamesLegacySetting?.value)
      ),
      linear: parseLinearThemeConfig(linearConfigSetting?.value),
      animasyon: parseAnimasyonThemeConfig(animasyonConfigSetting?.value),
      standart: parseStandartThemeConfig(standartConfigSetting?.value),
      sade: parseSadeThemeConfig(sadeConfigSetting?.value),
      alive: parseAliveThemeConfig(aliveConfigSetting?.value),
      luxury: parseLuxuryThemeConfig(luxuryConfigSetting?.value),
      siparis: parseSiparisThemeConfig(siparisConfigSetting?.value),
    },
    socialLinks: publicSocialLinks(parseSocialLinks(socialSetting?.value), 'menu'),
    showcase: bannerShowcase.map((s) => {
      const { title1, title2 } = getShowcaseTitles(s.i18n, activeLang);
      return {
        id: s.id,
        imageUrl: s.imageUrl,
        title1,
        title2,
        sortOrder: s.sortOrder,
      };
    }),
    stories,
    groups: mappedGroups,
  });
});

router.get('/:slug/image-fit', async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
  const row = await prisma.setting.findUnique({
    where: { restaurantId_key: { restaurantId: restaurant.id, key: IMAGE_FIT_KEY } },
  });
  res.setHeader('Cache-Control', 'no-cache');
  res.json(parseImageFit(row?.value));
});

router.get('/:slug/assistant-suggest', async (req, res) => {
  const slug = req.params.slug;
  const lang = getLangCode(req);
  const hunger = String(req.query.hunger || 'hungry'); // light | hungry | stuffed
  const taste = String(req.query.taste || 'savory'); // sweet | savory | fresh
  const budget = String(req.query.budget || 'mid'); // low | mid | high
  const campaignSlug = getCampaignSlug(req.query);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const active = await isAddonActive(restaurant.id, 'menu-assistant');
  if (!active) {
    return res.status(403).json({ message: 'Menü asistanı aktif değil' });
  }

  const language = await prisma.language.findFirst({ where: { code: lang, isActive: true } });
  const activeLang = language?.code || 'tr';
  const campaign = await loadCampaignContext(restaurant.id, campaignSlug);

  if (!['light', 'hungry', 'stuffed'].includes(hunger) || !['sweet', 'savory', 'fresh'].includes(taste) || !['low', 'mid', 'high'].includes(budget)) {
    return res.status(400).json({ message: 'Geçersiz menü tercihi' });
  }
  if (campaignSlug && !campaign) return res.status(404).json({ message: 'Kampanya bulunamadı' });
  const timeMenu = await getTimeMenuRuntime(restaurant.id);
  const products = await prisma.product.findMany({
    where: { restaurantId: restaurant.id, isActive: true, group: { isActive: true } },
    include: { group: { include: { parent: true } }, currency: true },
  });
  const candidates = products
    .filter(p => !isSoldOut(p.stockQty) && (!p.group.parent || p.group.parent.isActive) &&
      (!campaign || campaign.itemByProductId.has(p.id)))
    .flatMap(p => {
      const name = getProductField(p.i18n, activeLang, 'name') || '';
      const description = getProductField(p.i18n, activeLang, 'description') || '';
      const priced = applyCampaignPrice(p.id, { price: Number(p.price), currency: mapCurrency(p.currency) }, campaign, mapCurrency);
      const patch = timeMenu.config.enabled ? patchProductForSlot(p.id,
        { isRecommended: p.isRecommended, price: priced.price }, timeMenu.rules.get(p.id)) : null;
      if (patch?.hidden) return [];
      const canonical = getRawField(p.i18n, 'tr', 'name');
      return [{
        id: p.id, name, description, price: patch?.price ?? priced.price, currency: priced.currency,
        imageUrl: parseProductImages(p)[0] ?? null, calories: p.calories,
        groupId: p.groupId, groupName: getGroupName(p.group.i18n, activeLang),
        classificationName: canonical || name,
        classificationDescription: getProductField(p.i18n, canonical ? 'tr' : activeLang, 'description') || '',
        classificationLang: canonical ? 'tr' : activeLang,
        groupNames: [getGroupName(p.group.i18n, 'tr'), p.group.parent ? getGroupName(p.group.parent.i18n, 'tr') : ''],
        isRecommended: patch?.isRecommended ?? p.isRecommended,
        ...stockPublicFields(p),
      }];
    });
  const scored = recommendMeals(candidates, {
    hunger: hunger as MealHunger, taste: taste as MealTaste, budget: budget as MealBudget,
  }).map(({ classificationName, classificationDescription, classificationLang, groupNames, isRecommended, ...product }) => product);

  res.json({ products: scored });
});

router.get('/:slug/groups/:groupId/products', async (req, res) => {
  const slug = req.params.slug;
  const groupId = Number(req.params.groupId);
  const lang = getLangCode(req);
  const sessionId = String(req.query.sessionId || 'anonymous');
  const campaignSlug = getCampaignSlug(req.query);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const language = await prisma.language.findFirst({ where: { code: lang, isActive: true } });
  const activeLang = language?.code || 'tr';
  const campaign = await loadCampaignContext(restaurant.id, campaignSlug);

  if (campaignSlug && !campaign) {
    return res.status(404).json({ message: 'Kampanya bulunamadı' });
  }

  const group = await prisma.group.findFirst({
    where: { id: groupId, restaurantId: restaurant.id, isActive: true },
    include: {
      children: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      },
    },
  });
  if (!group) return res.status(404).json({ message: 'Kategori bulunamadı' });

  const childIds = group.children.map((c) => c.id);
  const allProducts = await prisma.product.findMany({
    where: {
      restaurantId: restaurant.id,
      isActive: true,
      groupId: { in: [groupId, ...childIds] },
      ...(campaign ? { id: { in: campaign.productIds } } : {}),
    },
    include: { currency: true },
    orderBy: { sortOrder: 'asc' },
  });

  const timeMenu = await getTimeMenuRuntime(restaurant.id);

  await trackView(restaurant.id, 'group', groupId, sessionId, req, activeLang);

  function mapProduct(p: (typeof allProducts)[number]) {
    const images = parseProductImages(p);
    const priced = applyCampaignPrice(
      p.id,
      {
        price: Number(p.price),
        currency: mapCurrency(p.currency),
      },
      campaign,
      mapCurrency
    );
    const patch = timeMenu.config.enabled
      ? patchProductForSlot(
          p.id,
          { isRecommended: p.isRecommended, price: priced.price },
          timeMenu.rules.get(p.id)
        )
      : null;
    return {
      id: p.id,
      name: getProductField(p.i18n, activeLang, 'name'),
      description: getProductField(p.i18n, activeLang, 'description'),
      price: patch?.price ?? priced.price,
      currency: priced.currency,
      imageUrl: images[0] ?? null,
      calories: p.calories ?? null,
      isRecommended: patch?.isRecommended ?? p.isRecommended,
      allergens: getProductField(p.i18n, activeLang, 'allergens'),
      allergenTags: parseAllergenTags(p.allergenTags),
      isVegan: p.isVegan,
      isVegetarian: p.isVegetarian,
      isGlutenFree: p.isGlutenFree,
      isDiabetic: p.isDiabetic,
      groupId: p.groupId,
      sortOrder: campaign?.itemByProductId.get(p.id)?.sortOrder ?? p.sortOrder,
      hasOptions: activeOptionGroups(p.optionGroups).length > 0,
      ...stockPublicFields(p),
      _hidden: patch?.hidden === true,
    };
  }

  const mappedAll = allProducts
    .map(mapProduct)
    .filter((p) => !p._hidden)
    .map(({ _hidden: _, ...rest }) => rest)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const strip = <T extends { sortOrder: number }>(rows: T[]) =>
    rows.map(({ sortOrder: _s, ...rest }) => rest);

  const mapped = strip(mappedAll.filter((p) => p.groupId === groupId));

  const children = group.children
    .map((c) => {
      const childProducts = strip(mappedAll.filter((p) => p.groupId === c.id));
      if (childProducts.length === 0) return null;
      return {
        id: c.id,
        name: getGroupName(c.i18n, activeLang),
        imageUrl: c.imageUrl,
        products: childProducts,
      };
    })
    .filter(Boolean);

  res.json({
    group: {
      id: group.id,
      name: getGroupName(group.i18n, activeLang),
      imageUrl: group.imageUrl,
    },
    campaign: campaignMeta(campaign, await loadDict(restaurant.id), lang.toLowerCase().split('-')[0]),
    products: mapped,
    children,
  });
});

router.get('/:slug/popular-products', async (req, res) => {
  const slug = req.params.slug;
  const lang = getLangCode(req);
  const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 20);
  const campaignSlug = getCampaignSlug(req.query);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const language = await prisma.language.findFirst({ where: { code: lang, isActive: true } });
  const activeLang = language?.code || 'tr';
  const campaign = await loadCampaignContext(restaurant.id, campaignSlug);

  if (campaignSlug && !campaign) {
    return res.json([]);
  }

  if (campaign && campaign.productIds.length === 0) {
    return res.json([]);
  }

  const campaignFilter = campaign ? { id: { in: campaign.productIds } } : {};

  const timeMenu = await getTimeMenuRuntime(restaurant.id);
  const slotActive = Boolean(timeMenu.config.enabled && timeMenu.slot);
  const featuredIds = slotActive
    ? [...timeMenu.rules.entries()]
        .filter(([, r]) => r.featured && !r.hidden)
        .map(([id]) => id)
    : [];
  const hiddenIds = slotActive
    ? [...timeMenu.rules.entries()].filter(([, r]) => r.hidden).map(([id]) => id)
    : [];

  /**
   * Saatlik menü açıksa önerilenler = sadece dilimde “öne çıkan” seçilenler.
   * Kapalıysa klasik isRecommended.
   */
  const products = await prisma.product.findMany({
    where: {
      restaurantId: restaurant.id,
      isActive: true,
      ...campaignFilter,
      ...(slotActive
        ? {
            id: { in: featuredIds.length ? featuredIds : [-1] },
            ...(hiddenIds.length ? { NOT: { id: { in: hiddenIds } } } : {}),
          }
        : {
            isRecommended: true,
          }),
    },
    include: { group: true, currency: true },
    orderBy: { sortOrder: 'asc' },
    take: Math.max(limit * 2, featuredIds.length || limit),
  });

  const featuredOrder = new Map(featuredIds.map((id, i) => [id, i]));

  const items = products
    .map((p) => {
      const priced = applyCampaignPrice(
        p.id,
        {
          price: Number(p.price),
          currency: mapCurrency(p.currency),
        },
        campaign,
        mapCurrency
      );
      const patch = timeMenu.config.enabled
        ? patchProductForSlot(
            p.id,
            { isRecommended: p.isRecommended, price: priced.price },
            timeMenu.rules.get(p.id)
          )
        : null;
      if (patch?.hidden) return null;
      return {
        id: p.id,
        name: getProductField(p.i18n, activeLang, 'name'),
        price: patch?.price ?? priced.price,
        currency: priced.currency,
        imageUrl: parseProductImages(p)[0] ?? null,
        calories: p.calories ?? null,
        allergens: getProductField(p.i18n, activeLang, 'allergens'),
        allergenTags: parseAllergenTags(p.allergenTags),
        isVegan: p.isVegan,
        isVegetarian: p.isVegetarian,
        isGlutenFree: p.isGlutenFree,
        isDiabetic: p.isDiabetic,
        groupId: p.groupId,
        groupName: getGroupName(p.group.i18n, activeLang),
        hasOptions: activeOptionGroups(p.optionGroups).length > 0,
        ...stockPublicFields(p),
        _featOrder: featuredOrder.has(p.id)
          ? featuredOrder.get(p.id)!
          : 10_000 + p.sortOrder,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x != null)
    .sort((a, b) => a._featOrder - b._featOrder)
    .map(({ _featOrder: _, ...rest }) => rest)
    .slice(0, limit);

  res.json(items);
});

router.get('/:slug/search', async (req, res) => {
  const slug = req.params.slug;
  const q = String(req.query.q || '').trim().slice(0, 80);
  const lang = getLangCode(req);
  const campaignSlug = getCampaignSlug(req.query);

  if (!q) return res.json([]);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const language = await prisma.language.findFirst({ where: { code: lang, isActive: true } });
  const activeLang = language?.code || 'tr';
  const campaign = await loadCampaignContext(restaurant.id, campaignSlug);

  if (campaignSlug && !campaign) {
    return res.json([]);
  }

  const products = await prisma.product.findMany({
    where: {
      restaurantId: restaurant.id,
      isActive: true,
      ...(campaign ? { id: { in: campaign.productIds } } : {}),
    },
    include: { group: true, currency: true },
  });

  const timeMenu = await getTimeMenuRuntime(restaurant.id);

  const available = products.filter((p) => {
    if (!timeMenu.config.enabled || !timeMenu.slot) return true;
    return timeMenu.rules.get(p.id)?.hidden !== true;
  });
  const filtered = searchMenu(available, q, (p) => [
    getProductField(p.i18n, activeLang, 'name'),
    getGroupName(p.group.i18n, activeLang),
  ]).slice(0, 20);

  res.json(
    filtered.map(({ item: p, suggestion }) => {
      const priced = applyCampaignPrice(
        p.id,
        {
          price: Number(p.price),
          currency: mapCurrency(p.currency),
        },
        campaign,
        mapCurrency
      );
      const patch = timeMenu.config.enabled
        ? patchProductForSlot(
            p.id,
            { isRecommended: p.isRecommended, price: priced.price },
            timeMenu.rules.get(p.id)
          )
        : null;
      return {
        id: p.id,
        ...(suggestion ? { searchSuggestion: suggestion } : {}),
        name: getProductField(p.i18n, activeLang, 'name'),
        price: patch?.price ?? priced.price,
        currency: priced.currency,
        imageUrl: parseProductImages(p)[0] ?? null,
        allergens: getProductField(p.i18n, activeLang, 'allergens'),
        allergenTags: parseAllergenTags(p.allergenTags),
        isVegan: p.isVegan,
        isVegetarian: p.isVegetarian,
        isGlutenFree: p.isGlutenFree,
        isDiabetic: p.isDiabetic,
        groupName: getGroupName(p.group.i18n, activeLang),
        groupId: p.groupId,
        ...stockPublicFields(p),
      };
    })
  );
});

router.post('/:slug/complaints', async (req, res) => {
  const slug = req.params.slug;
  const { fullName, phone, email, message } = req.body as {
    fullName?: string;
    phone?: string;
    email?: string;
    message?: string;
  };

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const name = String(fullName || '').trim();
  const text = String(message || '').trim();
  const tel = phone ? String(phone).trim() : null;
  const mailRaw = email ? String(email).trim() : '';
  const mail = mailRaw || null;

  if (name.length < 2) {
    return res.status(400).json({ message: 'Ad soyad en az 2 karakter olmalı' });
  }
  if (text.length < 10) {
    return res.status(400).json({ message: 'Lütfen şikayetinizi biraz daha detaylı yazın' });
  }
  if (text.length > 2000) {
    return res.status(400).json({ message: 'Mesaj çok uzun (en fazla 2000 karakter)' });
  }
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    return res.status(400).json({ message: 'Geçerli bir e-posta adresi girin' });
  }
  if (mail && mail.length > 150) {
    return res.status(400).json({ message: 'E-posta çok uzun' });
  }

  const complaint = await prisma.complaint.create({
    data: {
      restaurantId: restaurant.id,
      fullName: name,
      phone: tel || null,
      email: mail,
      message: text,
    },
  });

  res.status(201).json({ ok: true, id: complaint.id });
});

router.post('/:slug/suggestions', async (req, res) => {
  const slug = req.params.slug;
  const { fullName, phone, email, message, rating } = req.body as {
    fullName?: string;
    phone?: string;
    email?: string;
    message?: string;
    rating?: number;
  };

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ message: 'Lütfen 1 ile 5 arasında puan verin' });
  }

  const name = fullName ? String(fullName).trim() : null;
  const text = message ? String(message).trim() : null;
  const tel = phone ? String(phone).trim() : null;
  const mailRaw = email ? String(email).trim() : '';
  const mail = mailRaw || null;

  if (name && name.length < 2) {
    return res.status(400).json({ message: 'Ad soyad en az 2 karakter olmalı' });
  }
  if (text && text.length > 2000) {
    return res.status(400).json({ message: 'Mesaj çok uzun (en fazla 2000 karakter)' });
  }
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    return res.status(400).json({ message: 'Geçerli bir e-posta adresi girin' });
  }
  if (mail && mail.length > 150) {
    return res.status(400).json({ message: 'E-posta çok uzun' });
  }

  const suggestion = await prisma.suggestion.create({
    data: {
      restaurantId: restaurant.id,
      fullName: name || null,
      phone: tel || null,
      email: mail,
      message: text || null,
      rating: stars,
    },
  });

  res.status(201).json({ ok: true, id: suggestion.id });
});

router.post('/:slug/table-request', async (req, res) => {
  const slug = req.params.slug;
  const { type, tableNumber, groupSlug, note, plate, order } = req.body as {
    type?: string;
    tableNumber?: string;
    groupSlug?: string;
    note?: string;
    plate?: string;
    order?: {
      items?: {
        productId?: number;
        selections?: OptionSelectionInput[];
        name?: string;
        qty?: number;
        price?: number;
        calories?: number | null;
      }[];
      totalPrice?: number;
      totalCalories?: number | null;
      currency?: { code?: string; symbol?: string } | null;
    };
  };

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const tableService = await loadTableServiceState(restaurant.id);
  if (!tableService.enabled) {
    return res.status(403).json({ message: 'Masa hizmeti kapalı' });
  }

  let service;
  try {
    service = parseServiceRequest(type, plate, note, order);
  } catch (err) {
    return res.status(400).json({ message: err instanceof Error ? err.message : 'Geçersiz istek' });
  }
  const { requestType, noteText } = service;
  if (!tableService.kinds.includes(requestType)) {
    return res.status(403).json({ message: 'Bu servis şu an kapalı' });
  }

  const masa = String(tableNumber || '').trim();
  if (!masa || masa.length > 40) {
    return res.status(400).json({ message: 'Masa numarası gerekli' });
  }

  const grup = groupSlug ? String(groupSlug).trim().slice(0, 100) : null;

  const codeCfg = await loadTableSessionCodeConfig(restaurant.id);
  if (codeCfg.enabled && masa !== 'admin') {
    const session = await findActiveSession(restaurant.id, masa, grup);
    if (!session || !isCodeVerified(session)) {
      return res.status(403).json({
        message: 'Önce masa kodunu girin',
        code: 'CODE_REQUIRED',
      });
    }
  }

  // Masa kapandıktan sonra eski telefonlar yeni oturum açmasın: yeniden QR okutmaları gerekir
  const visitorId = cleanVisitorId((req.body as { visitorId?: unknown }).visitorId);
  const activeSession = masa !== 'admin' ? await findActiveSession(restaurant.id, masa, grup) : null;
  if (masa !== 'admin' && visitorId && !activeSession) {
    const last = await prisma.tableFloorSession.findFirst({
      where: { restaurantId: restaurant.id, tableNumber: masa, groupSlug: grup, status: 'closed', closedAt: { gte: new Date(Date.now() - 4 * 60 * 60 * 1000) } },
      orderBy: { closedAt: 'desc' },
      select: { metaJson: true },
    });
    if (last && parseSessionMeta(last.metaJson).people?.some((p) => p.v === visitorId)) {
      return res.status(409).json({ message: 'Bu masa kapatıldı. Yeni sipariş veya çağrı için QR kodunu tekrar okutun.', code: 'SESSION_CLOSED' });
    }
  }
  const person = activeSession && visitorId ? await recordPerson(restaurant.id, activeSession.id, visitorId) : null;

  let orderJson: string | null = null;
  let floorLines: FloorOrderItem[] = [];
  let stockItems: Parameters<typeof consumeStockForItems>[1] = [];
  if (order && Array.isArray(order.items) && order.items.length > 0) {
    const rawItems = order.items.slice(0, 40);
    const productIds = [
      ...new Set(
        rawItems
          .map((i) => Number(i.productId))
          .filter((id) => Number.isFinite(id) && id > 0)
      ),
    ];
    const products = productIds.length
      ? await prisma.product.findMany({
          where: {
            restaurantId: restaurant.id,
            id: { in: productIds },
            isActive: true,
          },
        })
      : [];
    const byId = new Map(products.map((p) => [p.id, p]));
    const timeRt = await getTimeMenuRuntime(restaurant.id);
    const langs = await getLanguages();
    const langCode = langs.find((l) => l.code === 'tr')?.code || langs[0]?.code || 'tr';

    const campaignMin = new Map<number, number>();
    if (productIds.length) {
      const campaignRows = await prisma.campaignItem.findMany({
        where: {
          productId: { in: productIds },
          campaign: { restaurantId: restaurant.id, isActive: true },
        },
        select: { productId: true, price: true },
      });
      for (const row of campaignRows) {
        const p = Number(row.price);
        if (!Number.isFinite(p)) continue;
        const prev = campaignMin.get(row.productId);
        if (prev == null || p < prev) campaignMin.set(row.productId, p);
      }
    }

    const items: {
      productId: number;
      selections?: (OptionSelectionInput & { label: string })[];
      name: string;
      qty: number;
      price: number;
      calories: number | null;
    }[] = [];

    for (const i of rawItems) {
      const productId = Number(i.productId);
      if (!Number.isFinite(productId) || productId <= 0) continue;
      const product = byId.get(productId);
      if (!product) continue;

      const qty = Math.min(99, Math.max(1, Number(i.qty) || 1));
      const slotPatch = patchProductForSlot(
        product.id,
        { price: Number(product.price) },
        timeRt.rules.get(product.id)
      );
      if (slotPatch.hidden) continue;

      const slotOrBase =
        slotPatch.price != null && Number.isFinite(slotPatch.price)
          ? Number(slotPatch.price)
          : Number(product.price) || 0;
      const campaignPrice = campaignMin.get(product.id);
      const floorPrice =
        campaignPrice != null ? Math.min(slotOrBase, campaignPrice) : slotOrBase;
      const clientPrice = Number(i.price) || 0;
      const groups = activeOptionGroups(product.optionGroups);
      const hasStructuredSelections = Array.isArray(i.selections);
      const checked = (hasStructuredSelections || groups.some((g) => g.parentOptionId))
        ? validateSelections(groups, hasStructuredSelections ? i.selections! : [])
        : null;
      if (checked && !checked.ok) return res.status(400).json({ message: checked.message });
      // Reprice structured selections; keep the price floor for older carts.
      const price = checked?.ok
        ? computeUnitPrice(floorPrice, checked.picks)
        : clientPrice >= floorPrice - 0.001
          ? Math.min(clientPrice, Math.max(floorPrice * 40, floorPrice) + 2000)
          : floorPrice;
      const baseName =
        getProductField(product.i18n, langCode, 'name') ||
        String(i.name || '').trim() ||
        'Ürün';
      // Sepetteki "Ürün (Büyük, Peynirli)" seçenek özeti kaybolmasın: sonundaki parantezi koru
      const variant = /\s\(([^()]{1,120})\)\s*$/.exec(String(i.name || ''))?.[1]?.trim();
      const name = variant && !/\([^()]*\)\s*$/.test(baseName) ? `${baseName} (${variant})` : baseName;

      items.push({
        productId: product.id,
        selections: checked?.ok ? checked.picks.map(({ group, option, qty }) => ({
          groupId: group.id, optionId: option.id, qty, label: option.name,
        })) : undefined,
        name: name.slice(0, 120),
        qty,
        price: Math.round(price * 100) / 100,
        calories:
          i.calories != null && Number(i.calories) > 0 ? Number(i.calories) : null,
      });
    }

    if (rawItems.length > 0 && items.length === 0) {
      return res.status(400).json({ message: 'Geçerli ürün bulunamadı' });
    }

    if (items.length > 0) {
      stockItems = items;
      const totalPrice = items.reduce((s, i) => s + i.price * i.qty, 0);
      orderJson = JSON.stringify({
        items,
        totalPrice,
        totalCalories:
          order.totalCalories != null && Number(order.totalCalories) > 0
            ? Number(order.totalCalories)
            : null,
        currency: order.currency ?? null,
        note: noteText || null,
      });
      const now = new Date().toISOString();
      floorLines = items.map((i) => ({
        id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId: i.productId,
        name: i.name,
        qty: i.qty,
        price: i.price,
        selections: i.selections?.map((pick) => ({ ...pick, qty: pick.qty ?? 1 })),
        createdAt: now,
        source: 'customer' as const,
      }));
    }
  }

  // Aynı içerik aynı telefondan 45 sn içinde tekrar gelirse (çift dokunma) tek kayıt. Başka telefon sipariş verirse yeni kayıt.
  // Açık duran düz "garson / hesap" çağrısına başka kişiler de basarsa yeni satır açılmaz, "+1 kişi" olarak sayılır.
  const sameKind = { restaurantId: restaurant.id, tableNumber: masa, groupSlug: grup, type: requestType, orderJson: orderJson ?? null };
  let recent = await prisma.tableServiceRequest.findFirst({
    where: { ...sameKind, createdAt: { gte: new Date(Date.now() - 45_000) } },
    orderBy: { createdAt: 'desc' },
  });
  if (recent && orderJson && activeSession && person) {
    let rawMeta: Record<string, unknown> = {};
    try { rawMeta = JSON.parse(activeSession.metaJson || '{}') as Record<string, unknown>; } catch { /* eski boş meta */ }
    const first = callPerson(rawMeta, recent.id);
    if (first && first !== person.index) recent = null;
  }
  if (!recent && !orderJson && (requestType === 'waiter' || requestType === 'bill')) {
    recent = await prisma.tableServiceRequest.findFirst({
      where: { ...sameKind, isRead: false, createdAt: { gte: new Date(Date.now() - 30 * 60_000) } },
      orderBy: { createdAt: 'desc' },
    });
  }
  if (recent) {
    if (requestType === 'valet' && recent.note !== noteText) {
      return res.status(409).json({ message: 'Önceki vale çağrınız iletildi. Farklı plaka için lütfen kısa bir süre bekleyin.' });
    }
    if (activeSession && person) void logRepeatCall(restaurant.id, activeSession.id, person.index, requestType, recent.id);
    return res.json({
      ok: true,
      duplicate: true,
      id: recent.id,
      type: recent.type,
      tableNumber: recent.tableNumber,
      groupSlug: recent.groupSlug,
      note: recent.note,
      orderJson: recent.orderJson,
      createdAt: recent.createdAt,
    });
  }

  if (stockItems.length) {
    const stockCheck = await consumeStockForItems(restaurant.id, stockItems);
    if (!stockCheck.ok) {
      return res.status(409).json({ message: stockCheck.message, code: 'OUT_OF_STOCK' });
    }
  }

  const row = await prisma.tableServiceRequest.create({
    data: {
      restaurantId: restaurant.id,
      type: requestType,
      tableNumber: masa,
      groupSlug: grup,
      note: noteText || null,
      orderJson,
    },
  });

  // Vega Şefim sipariş yönü açıksa kuyruğa al (ayar kapalıysa hiçbir şey yapmaz)
  if (orderJson) await queueSefimOrder(restaurant.id, row.id, 'created');

  // Masa görünümü: oturumu aç + müşteri siparişini ekle
  if (masa !== 'admin') {
    try {
      const session = activeSession || (await openOrGetSession(restaurant.id, masa, grup, 'qr'));
      if (floorLines.length) await appendOrdersToSession(session.id, floorLines);
      const who = person || (await recordPerson(restaurant.id, session.id, visitorId));
      await logSession(
        restaurant.id,
        session.id,
        orderJson
          ? { k: 'order', p: who?.index, r: row.id, n: floorLines.reduce((n, l) => n + l.qty, 0), a: Math.round(floorLines.reduce((n, l) => n + l.price * l.qty, 0) * 100) / 100 }
          : { k: 'call', p: who?.index, ty: requestType, r: row.id },
      );
    } catch {
      /* floor sync best-effort */
    }
  }

  res.status(201).json({
    ok: true,
    id: row.id,
    type: row.type,
    tableNumber: row.tableNumber,
    groupSlug: row.groupSlug,
    note: row.note,
    orderJson: row.orderJson,
    createdAt: row.createdAt.toISOString(),
  });
});

/** QR okutulunca / menü açılınca masa oturumu başlat */
router.post('/:slug/table-checkin', async (req, res) => {
  const slug = req.params.slug;
  const { tableNumber, groupSlug, lat, lng } = req.body as {
    tableNumber?: string;
    groupSlug?: string;
    lat?: number;
    lng?: number;
  };

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  if (await isMaintenanceEnabled(restaurant.id)) {
    return res.status(503).json({
      message: 'Menü bakımda',
      code: 'MAINTENANCE',
    });
  }

  const masa = String(tableNumber || '').trim();
  if (!masa || masa === 'admin' || masa.length > 40) {
    return res.status(400).json({ message: 'Geçersiz masa' });
  }

  const geo = await loadGeoLock(restaurant.id);
  if (geo.enabled) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    if (!isWithinGeoLock(geo, userLat, userLng)) {
      return res.status(403).json({
        message: 'Bölge dışındasınız',
        code: 'GEO_OUTSIDE',
      });
    }
  }

  const grup = groupSlug ? String(groupSlug).trim().slice(0, 100) : null;
  const session = await openOrGetSession(restaurant.id, masa, grup, 'qr');
  const person = await recordPerson(restaurant.id, session.id, cleanVisitorId((req.body as { visitorId?: unknown }).visitorId));

  res.json({
    ok: true,
    sessionId: session.id,
    openedAt: session.openedAt.toISOString(),
    openedBy: session.openedBy,
    person: person ? { no: person.index, owner: person.owner, people: person.people } : null,
  });
});

/** Masa erişim kodu kapısı durumu */
router.get('/:slug/table-session-gate', async (req, res) => {
  const slug = req.params.slug;
  const masa = String(req.query.masa || '').trim();
  const grup = String(req.query.grup || '').trim().slice(0, 100) || null;

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const codeCfg = await loadTableSessionCodeConfig(restaurant.id);
  const groupRow = grup ? await prisma.qrTableGroup.findFirst({ where: { restaurantId: restaurant.id, slug: grup }, select: { name: true } }) : null;
  const groupName = groupRow?.name || null;
  const gateVisitor = cleanVisitorId(req.query.v);
  if (!codeCfg.enabled || !masa || masa === 'admin') {
    const activeSession = masa && masa !== 'admin' ? await findActiveSession(restaurant.id, masa, grup) : null;
    if (activeSession) await recordPerson(restaurant.id, activeSession.id, gateVisitor);
    return res.json({
      enabled: false,
      needsCode: false,
      sessionId: activeSession?.id ?? null,
      groupName,
      tableNumber: masa || null,
      groupSlug: grup,
      status: 'empty',
      ttlMinutes: codeCfg.ttlMinutes,
    });
  }

  const session = await openOrGetSession(restaurant.id, masa, grup, 'qr');
  await recordPerson(restaurant.id, session.id, gateVisitor);
  const status = resolveCodeGateStatus(session);
  res.json({
    enabled: true,
    needsCode: status !== 'verified',
    sessionId: session.id,
    groupName,
    tableNumber: masa,
    groupSlug: grup,
    status,
    expiresAt: session.codeExpiresAt?.toISOString() || null,
    ttlMinutes: codeCfg.ttlMinutes,
  });
});

/** Coarse live screen state. Never opens/reopens a seating or stores form contents. */
router.post('/:slug/table-presence', async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({ where: { slug: req.params.slug }, select: { id: true } });
    if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });
    const body = req.body || {};
    const table = String(body.tableNumber || '').trim();
    const group = String(body.groupSlug || '').trim() || null;
    const sessionId = Number(body.sessionId);
    const visitorId = String(body.visitorId || '');
    const kind = body.kind as PresenceKind;
    if (!Number.isSafeInteger(sessionId) || sessionId <= 0 || !table || table === 'admin' || !/^[a-zA-Z0-9-]{8,80}$/.test(visitorId) || !PRESENCE_KINDS.includes(kind)) return res.status(400).json({ message: 'Geçersiz durum' });
    for (let attempt = 0; attempt < 3; attempt++) {
      const session = await prisma.tableFloorSession.findFirst({ where: { id: sessionId, restaurantId: restaurant.id, tableNumber: table, groupSlug: group, status: { in: ['open', 'reserved'] } } });
      if (!session) return res.status(409).json({ code: 'SESSION_CLOSED' });
      let raw: Record<string, unknown> = {};
      try { const parsed = JSON.parse(session.metaJson || '{}'); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) raw = parsed; } catch { /* legacy empty metadata */ }
      const presence = updatePresence(raw.presence, { id: visitorId, kind, label: String(body.label || ''), at: Date.now(), prefs: Array.isArray(body.prefs) ? body.prefs : undefined }, body.active !== false);
      const joined = joinPerson(raw, visitorId, Date.now());
      const changed = await prisma.tableFloorSession.updateMany({ where: { id: session.id, restaurantId: restaurant.id, status: { in: ['open', 'reserved'] }, metaJson: session.metaJson }, data: { metaJson: JSON.stringify({ ...joined.raw, presence }) } });
      if (changed.count) return res.json({ ok: true });
    }
    return res.status(409).json({ code: 'PRESENCE_BUSY' });
  } catch { return res.status(503).json({ message: 'Durum güncellenemedi' }); }
});

/** Masa erişim kodunu doğrula */
router.post('/:slug/table-session-unlock', async (req, res) => {
  const slug = req.params.slug;
  const { tableNumber, groupSlug, code } = req.body as {
    tableNumber?: string;
    groupSlug?: string;
    code?: string;
  };

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  const codeCfg = await loadTableSessionCodeConfig(restaurant.id);
  if (!codeCfg.enabled) {
    return res.json({ ok: true, verified: true, enabled: false });
  }

  const masa = String(tableNumber || '').trim();
  const grup = groupSlug ? String(groupSlug).trim().slice(0, 100) : null;
  const pin = String(code || '').replace(/\D/g, '').slice(0, 12);
  if (!masa || masa === 'admin') {
    return res.status(400).json({ message: 'Masa gerekli', code: 'TABLE_REQUIRED' });
  }
  if (pin.length < 4) {
    return res.status(400).json({ message: 'Geçersiz kod', code: 'BAD_CODE' });
  }

  let session = await findActiveSession(restaurant.id, masa, grup);
  if (!session) {
    session = await openOrGetSession(restaurant.id, masa, grup, 'qr');
  }

  if (!session.accessCode || session.accessCode !== pin) {
    const owner = await prisma.tableFloorSession.findFirst({
      where: {
        restaurantId: restaurant.id,
        accessCode: pin,
        status: { in: ['open', 'reserved'] },
      },
      select: { tableNumber: true, groupSlug: true },
    });
    if (owner) {
      const group = owner.groupSlug
        ? await prisma.qrTableGroup.findFirst({
            where: { restaurantId: restaurant.id, slug: owner.groupSlug },
            select: { name: true },
          })
        : null;
      const label = group?.name
        ? `${group.name} · Masa ${owner.tableNumber}`
        : `Masa ${owner.tableNumber}`;
      return res.status(403).json({
        message: `Bu kod ${label} için kullanılıyor`,
        code: 'CODE_OTHER_TABLE',
      });
    }
    return res.status(403).json({ message: 'Kod hatalı', code: 'CODE_MISMATCH' });
  }
  if (!session.codeExpiresAt || session.codeExpiresAt.getTime() <= Date.now()) {
    return res.status(403).json({ message: 'Kodun süresi dolmuş', code: 'CODE_EXPIRED' });
  }

  const updated = await prisma.tableFloorSession.update({
    where: { id: session.id },
    data: { codeVerifiedAt: new Date() },
  });
  await recordPerson(restaurant.id, session.id, cleanVisitorId((req.body as { visitorId?: unknown }).visitorId), { verify: true });

  res.json({
    ok: true,
    verified: true,
    enabled: true,
    expiresAt: updated.codeExpiresAt?.toISOString() || null,
    tableNumber: masa,
    groupSlug: grup,
  });
});

router.post('/:slug/track', async (req, res) => {
  const slug = req.params.slug;
  const { entityType, entityId, sessionId, lang } = req.body;

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return res.status(404).json({ message: 'Menü bulunamadı' });

  if (entityType && entityId && sessionId) {
    await trackView(
      restaurant.id,
      entityType,
      Number(entityId),
      String(sessionId),
      req,
      lang != null ? String(lang) : null
    );
  }

  res.json({ ok: true });
});

export default router;
