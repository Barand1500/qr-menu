import { useManagerContact } from '@/lib/managerContact';
import { SahneLanguage, SahneNavProvider } from '@/components/public/sahne/shared';
import SahneDock from '@/components/public/sahne/SahneDock';
import { useEffect, useState, type ComponentProps } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Leaf, UserRound } from 'lucide-react';
import { api, getSessionId } from '@/lib/api';
import PublicSideMenu, { type PublicTab } from '@/components/public/PublicSideMenu';
import MobileStoriesStrip, { type MenuStory } from '@/components/public/MobileStoriesStrip';
import { useDemoData } from '@/contexts/DemoDataContext';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import MenuCustomerAuthModal from '@/components/public/MenuCustomerAuthModal';
import { avatarHue } from '@/lib/customerAvatar';
import CustomerFilterBar from '@/components/public/CustomerFilterBar';
import MenuGamesOverlay from '@/components/public/games/MenuGamesOverlay';
import SahneWelcomeBack from '@/components/public/sahne/SahneWelcomeBack';
import type { MenuGameId } from '@/lib/menuGames';
import ServiceCallNotice from '@/components/public/ServiceCallNotice';
import { isPublicGamesOn, type PublicMenuGames } from '@/lib/menuGamesConfig';
import {
  DEMO_MENU_BANNERS,
  DEMO_POPULAR_PRODUCTS,
  mapDemoStoriesToGroups,
} from '@/lib/demoData';
import { checkInTable } from '@/lib/tableCheckin';
import GeoLockGate from '@/components/public/GeoLockGate';
import MaintenanceGate from '@/components/public/MaintenanceGate';
import { usePresenceEntry } from '@/lib/tablePresence';
import TableSessionCodeGate from '@/components/public/TableSessionCodeGate';
import type { GeoCoords } from '@/lib/geoLock';
import { useMenuSlug } from '@/hooks/useMenuSlug';
import { useMenuImageEntries, usePublicImageFit } from '@/hooks/useImageFit';
import { setMenuBrand } from '@/lib/menuBrand';
import { usePublicRtl } from '@/hooks/usePublicRtl';
import {
  enteredKey,
  menuGroupPath,
  menuHomePath,
  menuProductPath,
  menuWelcomePath,
} from '@/lib/menuPaths';
import SahneAboutPage from '@/components/public/sahne/SahneAboutPage';
import { useReviews } from '@/lib/reviews';
import ContactCardPage from '@/components/contact-card/ContactCardPage';
import type { ContactCardConfig } from '@/lib/contactCard';
import SahneSocialLinks from '@/components/public/sahne/SahneSocialLinks';
import { parseAboutPage, type AboutPageConfig } from '@/lib/aboutPage';
import '@/about-page.css';
import MenuAssistantModal from '@/components/public/MenuAssistantModal';
import { Sparkles } from 'lucide-react';
import TableServiceButtons from '@/components/public/TableServiceButtons';
import { parseMenuAssistantStyle } from '@/lib/menuAssistantStyle';
import { customerProfileUi } from '@/lib/customerProfileUi';
import type { PublicSocialLink } from '@/lib/socialCatalog';
import SiparisCartSheet from '@/components/public/siparis/SiparisCartSheet';
import { SiparisCartProvider } from '@/hooks/useSiparisCart';
import { useSiparisCart } from '@/hooks/useSiparisCart';
import { SofraMenuView, type SofraProduct } from '@/components/public/sofra/SofraCanvas';
import { normalizeSofraConfig, type SofraConfig } from '@/lib/sofra';
import { pickMenuLang } from '@/lib/menuLang';
import { useTableLabel } from '@/lib/tableContext';
import {
  loadDietaryPrefs,
  preferenceUi,
  prefsActive,
  productMatchesCustomerProfile,
  productMatchesPrefs,
  saveDietaryPrefs,
  type DietaryPrefs,
} from '@/lib/dietAllergens';

interface PopularProduct {
  id: number;
  name: string;
  price: number;
  currency?: { code?: string; symbol?: string } | null;
  imageUrl?: string | null;
  calories?: number | null;
  groupId: number;
  groupName: string;
  allergens?: string | null;
  allergenTags?: string[];
  isVegan?: boolean;
  isVegetarian?: boolean;
  isGlutenFree?: boolean;
  isDiabetic?: boolean;
}

interface ShowcaseItem {
  id: number;
  imageUrl?: string | null;
  title1: string;
  title2: string;
}

interface MenuData {
  restaurant: { id: number; name: string; slug: string; logoUrl?: string | null };
  welcomeMessage: string;
  about?: string;
  aboutPage?: AboutPageConfig;
  contactCard?: ContactCardConfig | null;
  languages: { code: string; name: string }[];
  showcase?: ShowcaseItem[];
  stories?: MenuStory[];
  groups: {
    id: number;
    name: string;
    imageUrl?: string | null;
    productCount?: number;
  }[];
  theme?: string;
  sofra?: SofraConfig;
  campaign?: { name: string; slug: string; itemCount: number } | null;
  socialLinks?: PublicSocialLink[];
  features?: {
    menuAssistant?: boolean;
    menuAssistantStyle?: 'sunset' | 'berry' | 'dark';
    tableService?: boolean;
    menuGames?: PublicMenuGames | boolean;
  };
}

interface ProductData {
  group: { id: number; name: string; imageUrl?: string | null };
  products: {
    id: number;
    name: string;
    description: string;
    price: number;
    currency?: { code?: string; symbol?: string } | null;
    imageUrl?: string | null;
    calories?: number | null;
    isRecommended?: boolean;
    allergens?: string | null;
    allergenTags?: string[];
    isVegan?: boolean;
    isVegetarian?: boolean;
    isGlutenFree?: boolean;
    isDiabetic?: boolean;
    hasOptions?: boolean;
  }[];
}

export default function PublicMenuPage() {
  const { slug, error: slugError } = useMenuSlug();

  if (slugError) {
    return (
      <div className="sofra sofra-state text-center">
        <p className="text-sm text-slate-600">{slugError}</p>
      </div>
    );
  }

  if (!slug) {
    return (
      <div className="sofra sofra-state gap-3">
        <div className="sofra-loading-ring" />
      </div>
    );
  }

  return (
    <MaintenanceGate slug={slug}>
      <GeoLockGate slug={slug}>
        {({ coords }) => <PublicMenuWithCodeGate slug={slug} coords={coords} />}
      </GeoLockGate>
    </MaintenanceGate>
  );
}

function PublicMenuWithCodeGate({
  slug,
  coords,
}: {
  slug: string;
  coords: import('@/lib/geoLock').GeoCoords | null;
}) {
  const [searchParams] = useSearchParams();
  return (
    <TableSessionCodeGate
      slug={slug}
      masa={searchParams.get('masa')}
      grup={searchParams.get('grup')}
    >
      <PublicMenuPageInner slug={slug} coords={coords} />
    </TableSessionCodeGate>
  );
}

function PublicMenuPageInner({
  slug,
  coords,
}: {
  slug: string;
  coords: GeoCoords | null;
}) {
  const { demoEnabled } = useDemoData();
  const { groupId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightProductId = searchParams.get('urun');
  const [lang, setLang] = useState(() => localStorage.getItem('menu_lang') || 'tr');
  const [menu, setMenu] = useState<MenuData | null>(null);
  usePublicImageFit(slug, useMenuImageEntries(menu));
  const [products, setProducts] = useState<ProductData | null>(null);
  const tableText = useTableLabel(lang.split('-')[0] === 'en' ? 'Table' : 'Masa');
  usePresenceEntry('category', products?.group.name || '', Boolean(groupId && products));
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [groupRetry, setGroupRetry] = useState(0);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [searchResults, setSearchResults] = useState<
    {
      searchSuggestion?: string;
      id: number;
      name: string;
      price: number;
      currency?: { code?: string; symbol?: string } | null;
      imageUrl?: string | null;
      groupName: string;
      groupId: number;
      allergens?: string | null;
      allergenTags?: string[];
      isVegan?: boolean;
      isVegetarian?: boolean;
      isGlutenFree?: boolean;
      isDiabetic?: boolean;
    }[]
  >([]);
  // Paylaşılan bağlantı (?sayfa=iletisim) doğrudan iletişim kartını açar
  const [tab, setTab] = useState<PublicTab>(() =>
    new URLSearchParams(window.location.search).get('sayfa') === 'iletisim' ? 'contact' : 'home'
  );
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [sideMenuStart, setSideMenuStart] = useState<'preferences' | undefined>();
  const reviews = useReviews(slug, lang);
  const managerContact = useManagerContact(menu ? slug : null, menu?.sofra?.managerContact);
  const [popularProducts, setPopularProducts] = useState<PopularProduct[]>([]);
  const [popularLoading, setPopularLoading] = useState(false);
  const [popularError, setPopularError] = useState<string | null>(null);
  const [dietaryPrefs, setDietaryPrefs] = useState<DietaryPrefs>(() => loadDietaryPrefs());
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [customerAuthOpen, setCustomerAuthOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [gamesInitial, setGamesInitial] = useState<MenuGameId | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuLoading, setMenuLoading] = useState(true);
  const {
    customer,
    filterEnabled,
    refresh: refreshCustomer,
  } = useCustomerAuth();
  const sessionId = getSessionId();

  usePublicRtl(lang);

  useEffect(() => {
    const masa = searchParams.get('masa');
    const grup = searchParams.get('grup');
    const kampanya = searchParams.get('kampanya');
    if (masa) sessionStorage.setItem('menu_masa', masa);
    if (grup) sessionStorage.setItem('menu_grup', grup);
    if (kampanya) sessionStorage.setItem('menu_kampanya', kampanya);
  }, [searchParams]);

  useEffect(() => {
    const masa = searchParams.get('masa') || sessionStorage.getItem('menu_masa');
    const grup = searchParams.get('grup') || sessionStorage.getItem('menu_grup');
    if (masa) checkInTable(slug, masa, grup, coords ?? undefined);
  }, [slug, searchParams, coords]);

  useEffect(() => {
    if (menu?.restaurant) setMenuBrand(slug, { name: menu.sofra?.brandName || menu.restaurant.name, logoUrl: menu.restaurant.logoUrl });
  }, [slug, menu?.restaurant, menu?.sofra?.brandName]);

  useEffect(() => {
    if (!menu?.restaurant?.id || !customer) return;
    void refreshCustomer(menu.restaurant.id).catch(() => undefined);
  }, [menu?.restaurant?.id, customer?.id, refreshCustomer]);

  const campaignSlug =
    searchParams.get('kampanya') ||
    (typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('menu_kampanya')
      : null) ||
    '';

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setMenuLoading(true);
    setMenuError(null);
    const params = new URLSearchParams({ lang, sessionId });
    if (campaignSlug) params.set('kampanya', campaignSlug);
    api<MenuData>(`/api/menu/${slug}?${params}`)
      .then((res) => {
        if (!cancelled) {
          setMenu(res);
          setMenuLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMenuError(
            campaignSlug
              ? 'Kampanya menüsü açılamadı. Menü bağlantısını kontrol edip tekrar deneyin.'
              : 'Menü yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.'
          );
          setMenuLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug, lang, sessionId, campaignSlug]);

  useEffect(() => {
    if (!slug || !groupId) {
      setProducts(null);
      setGroupLoading(false);
      return;
    }
    let cancelled = false;
    setProducts(null);
    setGroupError(null);
    setGroupLoading(true);
    const params = new URLSearchParams({ lang, sessionId });
    if (campaignSlug) params.set('kampanya', campaignSlug);
    api<ProductData>(`/api/menu/${slug}/groups/${groupId}/products?${params}`)
      .then((res) => { if (!cancelled) setProducts(res); })
      .catch(() => { if (!cancelled) setGroupError('Ürünler yüklenemedi. Tekrar deneyin.'); })
      .finally(() => { if (!cancelled) setGroupLoading(false); });
    return () => { cancelled = true; };
  }, [slug, groupId, lang, sessionId, campaignSlug, groupRetry]);

  useEffect(() => {
    if (!slug || !search.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }
    let cancelled = false;
    setSearchLoading(true);
    setSearchError(null);
    setSearchResults([]);
    const t = setTimeout(() => {
      const params = new URLSearchParams({
        q: search,
        lang,
      });
      if (campaignSlug) params.set('kampanya', campaignSlug);
      api<typeof searchResults>(`/api/menu/${slug}/search?${params}`)
        .then((res) => { if (!cancelled) setSearchResults(res); })
        .catch(() => { if (!cancelled) setSearchError('Arama yapılamadı. Tekrar deneyin.'); })
        .finally(() => { if (!cancelled) setSearchLoading(false); });
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [search, slug, lang, campaignSlug, groupRetry]);

  useEffect(() => {
    if (!highlightProductId || !slug) return;
    navigate(menuProductPath(highlightProductId), { replace: true });
  }, [highlightProductId, slug, navigate]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setPopularError(null);
    if (demoEnabled) {
      setPopularProducts(DEMO_POPULAR_PRODUCTS);
      setPopularLoading(false);
      return;
    }
    setPopularLoading(true);
    const params = new URLSearchParams({ lang, limit: '8' });
    if (campaignSlug) params.set('kampanya', campaignSlug);
    api<PopularProduct[]>(`/api/menu/${slug}/popular-products?${params}`)
      .then(res=>{ if (!cancelled) setPopularProducts(res); })
      .catch(()=>{ if (!cancelled) { setPopularProducts([]); setPopularError('Önerilen ürünler yüklenemedi.'); } })
      .finally(()=>{ if (!cancelled) setPopularLoading(false); });
    return ()=>{ cancelled = true; };
  }, [slug, lang, demoEnabled, campaignSlug, groupRetry]);

  // Opened without the welcome screen and without an earlier choice: follow the browser language.
  useEffect(() => {
    if (!menu || localStorage.getItem('menu_lang')) return;
    const next = pickMenuLang(menu.languages);
    localStorage.setItem('menu_lang', next);
    if (next !== lang) setLang(next);
  }, [menu, lang]);

  function changeLang(code: string) {
    setLang(code);
    localStorage.setItem('menu_lang', code);
    if (code !== 'tr') setAssistantOpen(false);
  }

  function changeDietaryPrefs(prefs: DietaryPrefs) {
    setDietaryPrefs(prefs);
    saveDietaryPrefs(prefs);
  }

  if (menuLoading && !menu) {
    return (
      <div className="sofra sofra-state gap-3">
        <div className="sofra-loading-ring" />
        <p className="text-sm text-slate-500">Menü yükleniyor…</p>
      </div>
    );
  }

  if (menuError && !menu) {
    return (
      <div className="sofra sofra-state gap-4 text-center">
        <p className="text-lg font-semibold text-slate-800">Bağlantı kurulamadı</p>
        <p className="text-sm text-slate-500 max-w-sm">{menuError}</p>
        <button
          type="button"
          className="sofra-primary"
          onClick={() => {
            setMenuLoading(true);
            setMenuError(null);
            if (!slug) return;
            const params = new URLSearchParams({ lang, sessionId });
            if (campaignSlug) params.set('kampanya', campaignSlug);
            api<MenuData>(`/api/menu/${slug}?${params}`)
              .then(setMenu)
              .catch(() => setMenuError('Hâlâ bağlanamıyoruz.'))
              .finally(() => setMenuLoading(false));
          }}
        >
          Tekrar Dene
        </button>
        {slug && (
          <button
            type="button"
            className="text-sm text-sky-600 underline"
            onClick={() => {
              sessionStorage.removeItem(enteredKey(slug));
              navigate(menuWelcomePath());
            }}
          >
            Karşılama ekranına dön
          </button>
        )}
      </div>
    );
  }

  if (!menu) return null;
  // Kart kapatılmışsa ya da yoksa iletişim sekmesi açık kalmasın
  if (tab === 'contact' && !menu.contactCard) setTab('home');

  // Business photos for the customer sign-in screen: showcase first, then categories, then popular dishes.
  const signInPhotos = [
    ...new Set(
      [
        ...(menu.showcase || []).map((item) => item.imageUrl),
        ...menu.groups.map((group) => group.imageUrl),
        ...popularProducts.map((product) => product.imageUrl),
      ].filter((src): src is string => Boolean(src))
    ),
  ].slice(0, 3);

  const allergyCopy = preferenceUi(lang);
  const profileEnabled = true;

  const matchProduct = (
    p: {
      name?: string | null;
      groupName?: string | null;
      features?: string[] | null;
      allergenTags?: string[];
      dietTags?: string[];
      isVegan?: boolean;
      isVegetarian?: boolean;
      isGlutenFree?: boolean;
      isDiabetic?: boolean;
    },
    groupName?: string | null
  ) => {
    if (customer && profileEnabled) {
      if (!filterEnabled) return true;
      return productMatchesCustomerProfile(
        { ...p, groupName: p.groupName || groupName || null },
        { allergens: customer.allergenTags || [], diets: customer.dietTags || [] },
        customer.dislikedFoods || [],
        customer.drinksAlcohol
      );
    }
    return productMatchesPrefs(p, dietaryPrefs);
  };

  const filteredPopular = popularProducts.filter((p) => matchProduct(p));
  const filteredSearchResults = searchResults.filter((r) => matchProduct(r));
  const filteredGroupProducts =
    products?.products.filter((p) => matchProduct(p, products.group.name)) ?? [];
  const allergyActive =
    customer && profileEnabled
      ? filterEnabled &&
        (prefsActive({
          allergens: customer.allergenTags || [],
          diets: customer.dietTags || [],
        }) ||
          (customer.dislikedFoods || []).length > 0)
      : prefsActive(dietaryPrefs);
  const profileCopy = customerProfileUi(lang);
  const profileBanner =
    profileEnabled && customer ? (
      <CustomerFilterBar
        lang={lang}
        activeCount={
          (customer.allergenTags || []).length +
          (customer.dietTags || []).length +
          (customer.dislikedFoods || []).length +
          (customer.drinksAlcohol === false ? 1 : 0)
        }
        onOpenAccount={() => setCustomerAuthOpen(true)}
      />
    ) : null;

  const allergyBanner = profileBanner ? (
    profileBanner
  ) : allergyActive ? (
    <div className="public-allergy-banner" role="status">
      <p className="public-allergy-banner__text">{allergyCopy.banner}</p>
      <button
        type="button"
        className="public-allergy-banner__clear"
        onClick={() => changeDietaryPrefs({ allergens: [], diets: [] })}
      >
        {allergyCopy.clear}
      </button>
    </div>
  ) : null;

  const displayShowcase =
    demoEnabled && menu ? DEMO_MENU_BANNERS : menu?.showcase;
  const displayStories =
    demoEnabled && menu ? mapDemoStoriesToGroups(menu.groups) : menu?.stories;

  const menuAssistantOn = Boolean(menu.features?.menuAssistant);
  const assistantStyle = parseMenuAssistantStyle(menu.features?.menuAssistantStyle);
  const tableServiceOn = menu.features?.tableService !== false;
  const gamesEnabled = isPublicGamesOn(menu.features?.menuGames);
  const gamesConfig = menu.features?.menuGames;
  const assistantLabel =
    (lang || 'tr').split('-')[0] === 'en'
      ? { title: 'What to eat?', sub: 'Ask me' }
      : { title: 'Ne yesem?', sub: 'Sana öneriyim' };

  const profileIcon = profileEnabled ? (
    <button
      type="button"
      className={`public-menu-header__icon-btn public-menu-header__profile-btn${customer ? ' is-active' : ''}`}
      aria-label={customer ? profileCopy.profile : profileCopy.loginRegister}
      title={customer ? profileCopy.profile : profileCopy.loginRegister}
      onClick={() => setCustomerAuthOpen(true)}
    >
      {customer ? (
        <span className="ca-avatar ca-avatar--sm" style={{ ['--h' as string]: avatarHue(customer.id) }}>
          {(customer.fullName.trim().charAt(0) || '?').toLocaleUpperCase('tr')}
        </span>
      ) : (
        <UserRound className="w-5 h-5" />
      )}
    </button>
  ) : null;

  const prefCount = dietaryPrefs.allergens.length + dietaryPrefs.diets.length;
  // Menü başlığında sağ üstte: Alerji/Tercih sayfasını doğrudan açar
  const preferencesIcon = (
    <button
      type="button"
      className={`public-menu-header__icon-btn public-menu-header__prefs-btn${prefCount ? ' is-active' : ''}`}
      aria-label={allergyCopy.sideTitle}
      title={allergyCopy.sideTitle}
      onClick={() => {
        setSideMenuStart('preferences');
        setSideMenuOpen(true);
      }}
    >
      <Leaf className="w-5 h-5" aria-hidden />
      {prefCount ? <b aria-hidden>{prefCount}</b> : null}
    </button>
  );

  const sideMenu = (
    <PublicSideMenu
      sahne
      managerContact={managerContact}
      menuSlug={slug || undefined}
      hasContact={Boolean(menu.contactCard)}
      reviews={reviews}
      open={sideMenuOpen}
      tab={tab}
      restaurantName={menu.sofra?.brandName || menu.restaurant.name}
      languages={menu.languages}
      activeLang={lang}
      onAssistant={menuAssistantOn && lang === "tr" ? () => setAssistantOpen(true) : undefined}
      socialLinks={menu.socialLinks}
      dietaryPrefs={dietaryPrefs}
      initialView={sideMenuStart}
      onClose={() => {
        setSideMenuOpen(false);
        setSideMenuStart(undefined);
      }}
      onTab={(t) => {
        setTab(t);
        if (groupId && t !== 'about' && t !== 'contact') navigate(menuHomePath());
      }}
      onLangChange={changeLang}
      onDietaryPrefsChange={changeDietaryPrefs}
      gamesEnabled={gamesEnabled}
      gamesConfig={gamesConfig}
      onOpenGames={(game) => {
        setGamesInitial(game ?? null);
        setGamesOpen(true);
      }}
    />
  );

  const gamesOverlay =
    gamesEnabled && slug ? (
      <MenuGamesOverlay
        sahne
        open={gamesOpen}
        onClose={() => {
          setGamesOpen(false);
          setGamesInitial(null);
        }}
        slug={slug}
        lang={lang}
        initialGame={gamesInitial}
        gamesConfig={gamesConfig}
        products={popularProducts.map((p) => ({
          id: String(p.id),
          name: p.name,
          imageUrl: p.imageUrl,
        }))}
        onOpenProduct={(id) => {
          setGamesOpen(false);
          setGamesInitial(null);
          navigate(menuProductPath(id));
        }}
      />
    ) : null;

  const serviceNotice = (
    <ServiceCallNotice
      onGames={gamesEnabled ? () => {
        setSideMenuOpen(false);
        setGamesInitial(null);
        setGamesOpen(true);
      } : undefined}
    />
  );

  const assistantUi = menuAssistantOn && slug && lang === 'tr' ? (
    <>
        <button
          type="button"
          className={`menu-assistant-launcher menu-assistant-launcher--${assistantStyle} sofra-assistant-launcher`}
          onClick={() => setAssistantOpen(true)}
          aria-label={assistantLabel.title}
        >
          <span className="menu-assistant-launcher__face" aria-hidden>
            <Sparkles size={20} />
          </span>
          <span className="menu-assistant-launcher__copy">
            <strong>{assistantLabel.title}</strong>
            <span>{assistantLabel.sub}</span>
          </span>
        </button>
      <MenuAssistantModal
        open={assistantOpen}
        slug={slug}
        lang={lang}
        campaignSlug={campaignSlug}
        onClose={() => setAssistantOpen(false)}
      />
    </>
  ) : null;

  const tableServiceSlot = <TableServiceButtons lang={lang} slug={slug} enabled={tableServiceOn} showLabel />;

    const config = normalizeSofraConfig(menu.sofra);
    const en = lang.split('-')[0] === 'en';
    const selectedId = groupId ? Number(groupId) : null;
    const sofraRows: SofraProduct[] = search.trim()
      ? filteredSearchResults
      : selectedId != null
        ? filteredGroupProducts
        : filteredPopular;
    // Varyantlar kapalıysa ürünler seçenek istemez: listeden doğrudan ana fiyatla eklenir.
    const rows: SofraProduct[] = config.variantsEnabled ? sofraRows : sofraRows.map((r) => ({ ...r, hasOptions: false }));
    return (
      <SahneNavProvider>
      <SiparisCartProvider slug={slug} enabled={config.cartEnabled}>
        <div className="sofra-public-shell" data-theme-menu="sofra">
          {tab === 'home' ? (
            <SofraLiveMenu
              cartEnabled={config.cartEnabled}
              config={config}
              lang={lang}
              menu={menu}
              products={rows}
              activeGroup={selectedId}
              search={search}
              searchSuggestion={filteredSearchResults.find(row=>row.searchSuggestion)?.searchSuggestion}
              onSearchChange={setSearch}
              loading={
                search.trim() ? searchLoading : selectedId != null ? groupLoading : popularLoading
              }
              error={search.trim() ? searchError : selectedId != null ? groupError : popularError}
              onRetry={() => setGroupRetry((n) => n + 1)}
              onGroupChange={(id) => {
                setSearch('');
                navigate(id == null ? menuHomePath() : menuGroupPath(id));
              }}
              headerTools={
                <>
                  {tableText && <span className="sofra-table">{tableText}</span>}
                  {profileIcon}
                  {preferencesIcon}
                  <SahneLanguage lang={lang} languages={menu.languages} onChange={changeLang} />
                </>
              }
              showcase={displayShowcase || []}
              stories={
                displayStories && displayStories.length > 0 ? (
                  <MobileStoriesStrip
                    lang={lang}
                    stories={displayStories}
                    sahne
                    seenScope={String(menu.restaurant.id)}
                  />
                ) : null
              }
              beforeContent={
                allergyBanner || menu.campaign ? (
                  <>
                    {allergyBanner}
                    {menu.campaign && <p className="sofra-overline">{menu.campaign.name}</p>}
                  </>
                ) : null
              }
            />
          ) : tab === 'contact' && menu.contactCard ? (
            <ContactCardPage
              card={menu.contactCard}
              restaurant={{ name: menu.sofra?.brandName || menu.restaurant.name, logoUrl: menu.restaurant.logoUrl, slug: menu.restaurant.slug }}
              lang={lang}
              onBack={() => setTab('home')}
            />
          ) : tab === 'about' ? (
            <SahneAboutPage
              config={parseAboutPage(
                menu.aboutPage ? JSON.stringify(menu.aboutPage) : null,
                menu.about || menu.welcomeMessage || ''
              )}
              restaurantName={menu.restaurant.name}
              logoUrl={menu.restaurant.logoUrl}
              photos={signInPhotos}
              lang={lang}
              social={<SahneSocialLinks links={menu.socialLinks || []} lang={lang} />}
              onBack={() => setTab('home')}
            />
          ) : (
            <div className="sofra sofra-secondary-content">
              <button type="button" className="sofra-back" onClick={() => setTab('home')}>
                <ArrowLeft size={17} aria-hidden />
                {en ? 'Back to menu' : 'Menüye dön'}
              </button>
              <div className="public-lang-list">
                {menu.languages.map((l) => (
                  <button key={l.code} className="public-lang-btn" onClick={() => changeLang(l.code)}>
                    {l.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <SahneDock
            onCategories={() => setTab('home')}
            lang={lang}
            onMenu={() => setSideMenuOpen(true)}
            onGames={gamesEnabled ? () => setGamesOpen(true) : undefined}
            onAssistant={
              menuAssistantOn && lang === 'tr' ? () => setAssistantOpen(true) : undefined
            }
            service={tableServiceSlot}
          />
          {sideMenu}
          {gamesOverlay}
          {serviceNotice}
          {assistantUi}
          <SahneWelcomeBack
            slug={slug}
            lang={lang}
            enabled={config.welcomeBackEnabled}
            demo={popularProducts[0] ? { productId: popularProducts[0].id, name: popularProducts[0].name, imageUrl: popularProducts[0].imageUrl } : null}
            onAgain={(id) => navigate(menuProductPath(id))}
          />
          <SiparisCartSheet lang={lang} />
          <MenuCustomerAuthModal
            open={customerAuthOpen}
            onClose={() => setCustomerAuthOpen(false)}
            restaurantId={menu.restaurant.id}
            restaurantName={menu.restaurant.name}
            logoUrl={menu.restaurant.logoUrl}
            photos={signInPhotos}
            lang={lang}
          />
        </div>
      </SiparisCartProvider>
      </SahneNavProvider>
    );}

function SofraLiveMenu({
  menu,
  cartEnabled = true,
  ...props
}: Omit<
  ComponentProps<typeof SofraMenuView>,
  'restaurant' | 'groups' | 'onProductOpen' | 'onAdd'
> & { menu: MenuData; cartEnabled?: boolean }) {
  const navigate = useNavigate();
  const { addItem } = useSiparisCart();
  return (
    <SofraMenuView
      {...props}
      restaurant={menu.restaurant}
      groups={menu.groups}
      onProductOpen={(id) => navigate(menuProductPath(id))}
      onAdd={
        cartEnabled
          ? (p, from) => {
              if (p.hasOptions !== false) {
                navigate(menuProductPath(p.id));
                return;
              }
              addItem(
                {
                  productId: p.id,
                  name: p.name,
                  price: p.price,
                  currency: p.currency
                    ? { code: p.currency.code || undefined, symbol: p.currency.symbol || undefined }
                    : null,
                  imageUrl: p.imageUrl,
                  calories: p.calories,
                },
                { fromEl: from },
              );
            }
          : undefined
      }
    />
  );
}

