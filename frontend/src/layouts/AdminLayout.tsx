import { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LogOut,
  Mail,
  ExternalLink,
  ChevronDown,
  RotateCcw,
  Puzzle,
  Armchair,
  Construction,
  LayoutDashboard,
  UtensilsCrossed,
  Layers,
  Package,
  Images,
  ScanBarcode,
  Languages,
  Cable,
  Palette,
  Gamepad2,
  PartyPopper,
  LayoutTemplate,
  BarChart3,
  Lightbulb,
  MessageSquareWarning,
  UsersRound,
  UserCog,
  Settings,
  IdCard,
  ConciergeBell,
  Sparkles,
  CircleHelp,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDemoData } from '@/contexts/DemoDataContext';
import { api } from '@/lib/api';
import { useAddons } from '@/hooks/useAddons';
import AdminNotificationBell from '@/components/AdminNotificationBell';
import ThemeToggleButton from '@/components/admin/ThemeToggleButton';
import { useAdminImageFit } from '@/hooks/useImageFit';
import AdminTour, { AdminTourHelpButton } from '@/components/admin/AdminTour';
import AdminToast, { type AdminToastNotice } from '@/components/admin/AdminToast';
import { ImageBackgroundProvider } from '@/components/admin/ImageBackgroundProvider';
import AdminAIChat, { AdminAIButton } from '@/components/admin/AdminAIChat';
import type { TourOpenGroup } from '@/lib/adminTourSteps';
import { adminPreviewMenuUrl } from '@/lib/tableContext';
import { adminPath } from '@/lib/adminPath';
import { SHOW_LEGACY_THEME_SETTINGS, SHOW_EXTENSIONS_ENTRY } from '@/lib/adminThemeSettings';
import { moveSidebarNavIndicator, isSidebarNavIndicatorAnimating } from '@/lib/sidebarNavIndicator';
import MobileNav, { type MobileNavSection, type MobileNavAction } from '@/components/admin/MobileNav';
import { RunnerOfflineBadge, RunnerOfflineDialog, useRunnerOffline } from '@/components/admin/RunnerConnectionNotice';
import { MENU_SETUP_SEEN } from '@/pages/admin/MenuSetupPage';
import AdminPageTransition from '@/components/admin/AdminPageTransition';
import '@/admin-tour.css';
import '@/admin-ai.css';

function buildNav(manager: boolean) {
  const base = adminPath();
  return {
    mainNavBase: [
      { to: base, label: 'Özet', end: true, tourId: 'nav-ozet' },
      { to: adminPath('groups'), label: 'Gruplar', tourId: 'nav-groups' },
      { to: adminPath('products'), label: 'Ürünler', tourId: 'nav-products' },
      { to: adminPath('showcase'), label: 'Vitrin Görselleri', tourId: 'nav-showcase' },
      { to: adminPath('barcode'), label: 'Barkod Yazdır', tourId: 'nav-barcode' },
    ],
    startupNav: [
      { to: adminPath('startup', 'theme'), label: 'Tema Ayarları', tourId: 'nav-sofra-theme' },
      { to: adminPath('contact-card'), label: 'İletişim Kartı', tourId: 'nav-contact-card' },
      { to: adminPath('startup', 'games'), label: 'Oyun Ekranı', tourId: 'nav-games-screen' },
      ...(SHOW_LEGACY_THEME_SETTINGS ? [
        { to: adminPath('startup', 'welcome'), label: 'Karşılama Ekranı', tourId: 'nav-welcome-theme' },
        { to: adminPath('startup', 'menu'), label: 'Menü Ekranı', tourId: 'nav-menu-theme' },
      ] : []),
    ],
    reportNav: [
      { to: adminPath('price-history'), label: 'Fiyat Geçmişi', tourId: 'nav-price-history' },
      { to: adminPath('stats'), label: 'İstatistikler', tourId: 'nav-stats' },
      { to: adminPath('suggestions'), label: 'Öneri Kutusu', tourId: 'nav-suggestions' },
      { to: adminPath('complaints'), label: 'Şikayet Kutusu', tourId: 'nav-complaints' },
      ...(manager ? [{ to: adminPath('manager-messages'), label: 'Yönetici Mesajları', tourId: 'nav-manager-messages' }] : []),
    ],
    managementNav: [
      { to: adminPath('customers'), label: 'Müşteriler', tourId: 'nav-customers' },
      { to: adminPath('users'), label: 'Kullanıcılar', tourId: 'nav-users' },
      { to: adminPath('settings'), label: 'Ayarlar', tourId: 'nav-settings' },
    ],
  };
}

function NavGroup({
  label,
  open,
  onToggle,
  children,
  tourId,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  tourId?: string;
}) {
  return (
    <div className="pt-1">
      <button
        type="button"
        onClick={onToggle}
        data-tour={tourId}
        className={`sidebar-nav-group-btn ${open ? 'sidebar-nav-group-btn--open' : ''}`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="sidebar-nav-submenu">{children}</div>}
    </div>
  );
}

function NavItem({
  to,
  label,
  end,
  sub,
  onNavigate,
  tourId,
}: {
  to: string;
  label: string;
  end?: boolean;
  sub?: boolean;
  onNavigate?: () => void;
  tourId?: string;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      data-tour={tourId}
      className={({ isActive }) =>
        `sidebar-nav-link${sub ? ' sidebar-nav-link--sub' : ''}${
          isActive ? ' sidebar-nav-link--active' : ''
        }`
      }
    >
      {label}
    </NavLink>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const runnerOffline = useRunnerOffline(user?.restaurant?.id);
  const runnerPath = adminPath('runner');
  useAdminImageFit();
  const { demoEnabled, toggleDemo } = useDemoData();
  const { isOwned } = useAddons();
  const navigate = useNavigate();
  const location = useLocation();
  // Kurulumu bitmemiş işletmede oturum başına bir kez menü kurulumu sayfasına götür
  const setupRestaurant = user?.role === 'admin' ? user.restaurant?.id : undefined;
  useEffect(() => {
    if (setupRestaurant === undefined || sessionStorage.getItem(MENU_SETUP_SEEN)) return;
    const controller = new AbortController();
    void api<{ finished: boolean }>('/api/admin/menu-setup', { signal: controller.signal }).then((s) => {
      if (!s.finished && !sessionStorage.getItem(MENU_SETUP_SEEN)) navigate(adminPath('menu-setup'));
    }).catch(() => {});
    return () => controller.abort();
  }, [setupRestaurant, navigate]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [managementOpen, setManagementOpen] = useState(false);
  const [startupOpen, setStartupOpen] = useState(false);
  const [resettingAddons, setResettingAddons] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [maintenanceOn, setMaintenanceOn] = useState(false);
  const [maintenanceBusy, setMaintenanceBusy] = useState(false);
  const [notice, setNotice] = useState<AdminToastNotice>(null);
  const navRef = useRef<HTMLElement>(null);
  const navIndicatorRef = useRef<HTMLDivElement>(null);

  const { mainNavBase, startupNav, reportNav, managementNav } = buildNav(user?.role === 'admin');
  const mainNav = [
    ...mainNavBase,
    ...(isOwned('lang-pack')
      ? [{ to: adminPath('bulk-translate'), label: 'Toplu Çeviri', tourId: 'nav-bulk' }]
      : []),
    { to: adminPath('runner'), label: 'Runner', tourId: 'nav-runner' },
  ];

  const closeMobile = () => setMobileOpen(false);

  const navIcons: Record<string, typeof Package> = {
    'nav-ozet': LayoutDashboard,
    'nav-groups': Layers,
    'nav-products': Package,
    'nav-showcase': Images,
    'nav-barcode': ScanBarcode,
    'nav-bulk': Languages,
    'nav-runner': Cable,
    'nav-welcome-theme': PartyPopper,
    'nav-menu-theme': LayoutTemplate,
    'nav-games-screen': Gamepad2,
    'nav-sofra-theme': Palette,
    'nav-contact-card': IdCard,
    'nav-stats': BarChart3,
    'nav-price-history': BarChart3,
    'nav-suggestions': Lightbulb,
    'nav-complaints': MessageSquareWarning,
    'nav-manager-messages': Mail,
    'nav-customers': UsersRound,
    'nav-users': UserCog,
    'nav-settings': Settings,
  };
  const toMobileItems = (list: { to: string; label: string; end?: boolean; tourId: string }[]) =>
    list.map((i) => ({ to: i.to, label: i.label, end: i.end, icon: navIcons[i.tourId] ?? Package }));
  const mobileSections: MobileNavSection[] = [
    {
      id: 'ozet',
      label: 'Özet',
      hint: 'Genel durum',
      icon: LayoutDashboard,
      tone: '#38bdf8',
      items: toMobileItems(mainNav.filter((i) => i.tourId === 'nav-ozet')),
    },
    {
      id: 'menu',
      label: 'Menü',
      hint: 'Grup, ürün ve vitrin',
      icon: UtensilsCrossed,
      tone: '#f97316',
      items: toMobileItems(mainNav.filter((i) => i.tourId !== 'nav-ozet')),
    },
    {
      id: 'gorunum',
      label: 'Görünüm',
      hint: 'Tema ve ekranlar',
      icon: Palette,
      tone: '#a855f7',
      items: toMobileItems(startupNav),
    },
    {
      id: 'rapor',
      label: 'Raporlar',
      hint: 'Sayılar ve geri bildirim',
      icon: BarChart3,
      tone: '#10b981',
      items: toMobileItems(reportNav),
    },
    {
      id: 'yonetim',
      label: 'Yönetim',
      hint: 'Müşteri, kullanıcı, ayar',
      icon: Settings,
      tone: '#3b82f6',
      items: toMobileItems(managementNav),
    },
  ];


  function handleOpenTourGroup(group: TourOpenGroup) {
    if (group === 'startup') setStartupOpen(true);
    if (group === 'reports') setReportsOpen(true);
    if (group === 'management') setManagementOpen(true);
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function openPublicMenu() {
    window.open(adminPreviewMenuUrl(), '_blank');
  }

  async function handleResetPurchases() {
    if (
      !confirm(
        'Tüm eklenti satın alımları silinsin mi?\nTemalar ücretsiz haline döner. Test için kullanılır.'
      )
    ) {
      return;
    }
    setResettingAddons(true);
    try {
      await api('/api/admin/addons/reset', { method: 'POST' });
      alert('Satın alımlar geri yüklendi. Sayfa yenileniyor…');
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Sıfırlanamadı');
    } finally {
      setResettingAddons(false);
    }
  }

  const reportsActive =
    location.pathname.startsWith(adminPath('price-history')) ||
    location.pathname.startsWith(adminPath('stats')) ||
    location.pathname.startsWith(adminPath('suggestions')) ||
    location.pathname.startsWith(adminPath('complaints')) ||
    location.pathname.startsWith(adminPath('manager-messages'));
  const managementActive =
    location.pathname.startsWith(adminPath('users')) ||
    location.pathname.startsWith(adminPath('settings'));
  const startupActive =
    location.pathname.startsWith(adminPath('startup')) ||
    location.pathname.startsWith(adminPath('contact-card'));
  const extensionsActive = location.pathname.startsWith(adminPath('extensions'));

  useLayoutEffect(() => {
    if (reportsActive) setReportsOpen(true);
  }, [reportsActive]);

  useLayoutEffect(() => {
    if (managementActive) setManagementOpen(true);
  }, [managementActive]);

  useLayoutEffect(() => {
    if (startupActive) setStartupOpen(true);
  }, [startupActive]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const indicator = navIndicatorRef.current;
    if (!nav || !indicator) return;

    let frame = 0;
    const run = (instant?: boolean) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        moveSidebarNavIndicator(nav, indicator, { instant });
      });
    };

    run();

    const onWinResize = () => run(true);
    const onScroll = () => {
      if (isSidebarNavIndicatorAnimating(indicator)) return;
      run(true);
    };
    const onRo = () => {
      // Aktif yazı / layout kayması animasyonu kesmesin
      if (isSidebarNavIndicatorAnimating(indicator)) return;
      run(true);
    };

    window.addEventListener('resize', onWinResize);
    nav.addEventListener('scroll', onScroll, { passive: true });

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onRo) : null;
    ro?.observe(nav);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onWinResize);
      nav.removeEventListener('scroll', onScroll);
      ro?.disconnect();
    };
  }, [
    location.pathname,
    startupOpen,
    reportsOpen,
    managementOpen,
    mainNav.length,
    mobileOpen,
  ]);

  useEffect(() => {
    api<{ enabled: boolean }>('/api/admin/settings/maintenance')
      .then((r) => setMaintenanceOn(Boolean(r.enabled)))
      .catch(() => setMaintenanceOn(false));
  }, []);

  async function toggleMaintenance() {
    const next = !maintenanceOn;
    setMaintenanceBusy(true);
    try {
      const res = await api<{ enabled: boolean }>('/api/admin/settings/maintenance', {
        method: 'PUT',
        body: JSON.stringify({ enabled: next }),
      });
      const on = Boolean(res.enabled);
      setMaintenanceOn(on);
      setNotice({
        error: false,
        text: on
          ? 'Bakım modu açıldı. Müşteriler menü yerine bakım ekranını görüyor.'
          : 'Bakım modu kapandı. Menü yeniden herkese açık.',
      });
    } catch (err) {
      setNotice({ error: true, text: err instanceof Error ? err.message : 'Bakım modu güncellenemedi' });
    } finally {
      setMaintenanceBusy(false);
    }
  }
  const mobileActions: MobileNavAction[] = [
    { id: 'menu', label: 'Menüyü gör', icon: ExternalLink, onClick: openPublicMenu },
    { id: 'ai', label: 'Asistan', icon: Sparkles, onClick: () => setAiOpen(true) },
    {
      id: 'maint',
      label: 'Bakım modu',
      icon: Construction,
      on: maintenanceOn,
      onClick: () => void toggleMaintenance(),
    },
    ...(SHOW_EXTENSIONS_ENTRY
      ? [{ id: 'ext', label: 'Eklentiler', icon: Puzzle, onClick: () => navigate(adminPath('extensions')) }]
      : []),
    { id: 'tour', label: 'Tanıtım', icon: CircleHelp, onClick: () => setTourOpen(true) },
  ];
  const sidebar = (
    <aside
      className="flex flex-col w-full h-full overflow-hidden"
      style={{ background: 'var(--admin-sidebar)' }}
    >
      <div className="px-6 pt-8 pb-6">
        <h1 className="text-xl font-bold text-white tracking-tight">Menu QR</h1>
        <p className="text-[11px] text-white/50 uppercase tracking-[0.15em] mt-1">
          Restoran Paneli
        </p>
        {runnerOffline && <RunnerOfflineBadge to={runnerPath} />}
      </div>

      <div className="px-5 mb-5">
        <button
          onClick={openPublicMenu}
          data-tour="menu-preview"
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all hover:brightness-105 active:scale-[0.98]"
          style={{
            background: 'var(--admin-sidebar-active-bg)',
            color: 'var(--admin-sidebar-active-text)',
          }}
        >
          <ExternalLink className="w-4 h-4" />
          Menüyü Gör
        </button>
      </div>

      <div className="mx-5 h-px bg-white/10 mb-2" />

      <nav ref={navRef} className="sidebar-nav flex-1 overflow-y-auto admin-scroll pb-8">
        <div ref={navIndicatorRef} className="sidebar-nav-indicator" aria-hidden />
        {mainNav.map(({ to, label, end, tourId }) => (
          <NavItem
            key={to}
            to={to}
            label={label}
            end={end}
            tourId={tourId}
            onNavigate={closeMobile}
          />
        ))}

        <NavGroup
          label="Başlangıç Ayarları"
          tourId="nav-startup"
          open={startupOpen}
          onToggle={() => setStartupOpen(!startupOpen)}
        >
          {startupNav.map(({ to, label, tourId }) => (
            <NavItem key={to} to={to} label={label} tourId={tourId} sub onNavigate={closeMobile} />
          ))}
        </NavGroup>

        <NavGroup
          label="Raporlar"
          tourId="nav-reports"
          open={reportsOpen}
          onToggle={() => setReportsOpen(!reportsOpen)}
        >
          {reportNav.map(({ to, label, tourId }) => (
            <NavItem key={to} to={to} label={label} tourId={tourId} sub onNavigate={closeMobile} />
          ))}
        </NavGroup>

        <NavGroup
          label="Yönetim"
          tourId="nav-management"
          open={managementOpen}
          onToggle={() => setManagementOpen(!managementOpen)}
        >
          {managementNav.map(({ to, label, tourId }) => (
            <NavItem key={to} to={to} label={label} tourId={tourId} sub onNavigate={closeMobile} />
          ))}
        </NavGroup>
      </nav>

      <div className="px-5 py-4 border-t border-white/10 mt-auto">
        <div className="sidebar-footer-actions">
          <AdminTourHelpButton onClick={() => setTourOpen(true)} />
          <button
            type="button"
            className={`sidebar-footer-btn${maintenanceOn ? ' sidebar-footer-btn--on' : ''}`}
            title={maintenanceOn ? 'Bakım modunu kapat' : 'Bakım modunu aç'}
            aria-label={maintenanceOn ? 'Bakım modunu kapat' : 'Bakım modunu aç'}
            aria-pressed={maintenanceOn}
            disabled={maintenanceBusy}
            data-tour="maintenance"
            onClick={() => void toggleMaintenance()}
          >
            <Construction className={`w-[18px] h-[18px]${maintenanceBusy ? " animate-pulse" : ""}`} strokeWidth={1.75} />
          </button>
          {SHOW_EXTENSIONS_ENTRY && <NavLink
            to={adminPath('extensions')}
            onClick={closeMobile}
            data-tour="extensions"
            title="Eklentiler"
            aria-label="Eklentiler"
            className={`sidebar-footer-btn${extensionsActive ? ' sidebar-footer-btn--active' : ''}`}
          >
            <Puzzle className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </NavLink>}
          <AdminAIButton onClick={() => setAiOpen(true)} />
        </div>
      </div>
    </aside>
  );

  return (
    <ImageBackgroundProvider>
    <div className="h-dvh flex overflow-hidden" style={{ background: 'var(--admin-bg)' }}>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={closeMobile}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-50 w-[260px] transform transition-transform duration-300 lg:static lg:translate-x-0 lg:z-auto lg:shrink-0 lg:h-full ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebar}
      </div>

      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        <header
          className="shrink-0 z-30 px-4 sm:px-6 h-16 flex items-center gap-4"
          style={{
            background: 'var(--admin-header-bg)',
            borderBottom: '1px solid var(--admin-header-border)',
          }}
        >
          <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
            <span className="text-base font-bold tracking-tight" style={{ color: 'var(--admin-text)' }}>
              Menu QR
            </span>
            {runnerOffline && <RunnerOfflineBadge to={runnerPath} compact />}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            <ThemeToggleButton />

            <button
              type="button"
              onClick={() => navigate(adminPath('garson-paneli'))}
              data-tour="header-garson"
              className="flex items-center gap-1.5 p-2 rounded-lg hover:bg-[var(--admin-accent-soft)] transition"
              title="Garson paneli"
              aria-label="Garson paneli"
            >
              <ConciergeBell className="w-[18px] h-[18px]" style={{ color: 'var(--admin-accent)' }} />
              <span className="hidden sm:inline text-[11px] font-semibold" style={{ color: 'var(--admin-accent)' }}>
                Garson
              </span>
            </button>

            <button
              type="button"
              disabled
              data-tour="header-floor"
              className="flex items-center gap-1.5 p-2 rounded-lg opacity-60 cursor-not-allowed"
              title="Masa görünümü — yakında"
              aria-label="Masa görünümü, yakında"
            >
              <Armchair className="w-[18px] h-[18px]" style={{ color: 'var(--admin-text-muted)' }} />
              <span className="hidden sm:inline text-[11px] font-semibold" style={{ color: 'var(--admin-text-muted)' }}>
                Yakında
              </span>
            </button>

            {!import.meta.env.PROD && (
              <button
                onClick={toggleDemo}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  demoEnabled
                    ? 'ring-2 ring-[var(--admin-accent)] ring-offset-1 ring-offset-[var(--admin-header-bg)]'
                    : 'border border-[var(--admin-input-border)]'
                }`}
                style={
                  demoEnabled
                    ? { background: 'var(--admin-accent)', color: '#ffffff' }
                    : {
                        background: 'var(--admin-input-bg)',
                        color: 'var(--admin-text-muted)',
                      }
                }
                title="Test için sahte veri göster"
              >
                Sahte Veri
              </button>
            )}

            {!import.meta.env.PROD && (
              <button
                onClick={handleResetPurchases}
                disabled={resettingAddons}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition border border-[var(--admin-input-border)] hover:border-amber-400 hover:text-amber-700 disabled:opacity-50"
                style={{
                  background: 'var(--admin-input-bg)',
                  color: 'var(--admin-text-muted)',
                }}
                title="Test: tüm eklenti satın alımlarını sıfırla"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${resettingAddons ? 'animate-spin' : ''}`} />
                {resettingAddons ? 'Sıfırlanıyor…' : 'Satın alımları geri yükle'}
              </button>
            )}

            <div data-tour="header-bell">
              <AdminNotificationBell />
            </div>

            <div className="hidden sm:flex items-center gap-2 pl-1">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  background: 'var(--admin-accent-soft)',
                  color: 'var(--admin-accent-text)',
                }}
              >
                {user?.fullName.charAt(0)}
              </div>
              <span
                className="text-sm font-medium max-w-[120px] truncate hidden md:block"
                style={{ color: 'var(--admin-text)' }}
              >
                {user?.fullName}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-[var(--admin-accent-soft)] transition"
              title="Çıkış"
            >
              <LogOut className="w-[18px] h-[18px]" style={{ color: 'var(--admin-text-muted)' }} />
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0 p-5 pb-28 sm:p-6 sm:pb-28 lg:p-8 overflow-y-auto admin-scroll">
          <AdminPageTransition>
            <Outlet />
          </AdminPageTransition>
        </main>
      </div>

      <MobileNav sections={mobileSections} actions={mobileActions} />
      {runnerOffline && !location.pathname.endsWith('/menu-setup') && <RunnerOfflineDialog key={user?.restaurant?.id} to={runnerPath} />}

      <AdminTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onOpenGroup={handleOpenTourGroup}
        onNeedMobileNav={() => setMobileOpen(true)}
        onNotice={(text, error) => setNotice({ error: Boolean(error), text })}
      />
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
      <AdminAIChat open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
    </ImageBackgroundProvider>
  );
}
