import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { CustomerAuthProvider } from '@/contexts/CustomerAuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import LoginPage from '@/pages/LoginPage';
import AdminLayout from '@/layouts/AdminLayout';
import DashboardPage from '@/pages/admin/DashboardPage';
import GroupsPage from '@/pages/admin/GroupsPage';
import ProductsPage from '@/pages/admin/ProductsPage';
import PriceHistoryPage from '@/pages/admin/PriceHistoryPage';
import ShowcasePage from '@/pages/admin/ShowcasePage';
import BarcodePage from '@/pages/admin/BarcodePage';
import StatsPage from '@/pages/admin/StatsPage';
import UsersPage from '@/pages/admin/UsersPage';
import CustomersPage from '@/pages/admin/CustomersPage';
import ContactFormsPage from '@/pages/admin/ContactFormsPage';
import SettingsPage from '@/pages/admin/SettingsPage';
import GamesScreenPage from '@/pages/admin/GamesScreenPage';
import SofraThemePage from '@/pages/admin/SofraThemePage';
import ContactCardAdminPage from '@/pages/admin/ContactCardAdminPage';
import GarsonBoardPage from '@/pages/GarsonBoardPage';
import ExtensionsHubPage from '@/pages/admin/ExtensionsHubPage';
import BulkTranslatePage from '@/pages/admin/BulkTranslatePage';
import RunnerPage from '@/pages/admin/RunnerPage';
import MenuSetupPage from '@/pages/admin/MenuSetupPage';
import TableFloorPage from '@/pages/admin/TableFloorPage';
import IngredientPoolPage from '@/pages/admin/IngredientPoolPage';
import TimeMenuPage from '@/pages/admin/TimeMenuPage';
import GarsonAppPage from '@/pages/GarsonAppPage';
import PublicWelcomePage from '@/pages/public/PublicWelcomePage';
import PublicMenuPage from '@/pages/public/PublicMenuPage';
import PublicProductPage from '@/pages/public/PublicProductPage';
import {
  menuGroupPath,
  menuHomePath,
  menuProductPath,
  menuWelcomePath,
} from '@/lib/menuPaths';
import {
  adminPath,
  fetchAndCacheAdminPath,
  getAdminPathSlug,
} from '@/lib/adminPath';
import { fetchAndCacheSiteTitle } from '@/lib/siteTitle';
import { primeLicenseStatus } from '@/lib/license';
import LicenseGate from '@/components/LicenseGate';

function LegacyMenuRedirect({ to }: { to: 'welcome' | 'home' | 'group' | 'product' }) {
  const { groupId, productId } = useParams();
  if (to === 'product' && productId) return <Navigate to={menuProductPath(productId)} replace />;
  if (to === 'group' && groupId) return <Navigate to={menuGroupPath(groupId)} replace />;
  if (to === 'home') return <Navigate to={menuHomePath()} replace />;
  return <Navigate to={menuWelcomePath()} replace />;
}

function AdminRoutes({ slug }: { slug: string }) {
  const base = `/${slug}`;
  return (
    <Route element={<ProtectedRoute />}>
      <Route path={`${base}/masa-gorunumu`} element={<TableFloorPage />} />
      <Route path={`${base}/garson-paneli`} element={<GarsonBoardPage />} />
      <Route path={`${base}/urun-secenekleri`} element={<Navigate to={`${base}/products`} replace />} />
      <Route path={base} element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="groups" element={<GroupsPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="price-history" element={<PriceHistoryPage />} />
        <Route path="icerik-havuzu" element={<IngredientPoolPage />} />
        <Route path="saatlik-menu" element={<TimeMenuPage />} />
        <Route path="showcase" element={<ShowcasePage />} />
        <Route path="barcode" element={<BarcodePage />} />
        <Route path="bulk-translate" element={<BulkTranslatePage />} />
        <Route path="runner" element={<RunnerPage />} />
        <Route path="menu-setup" element={<MenuSetupPage />} />
        <Route path="startup/welcome" element={<Navigate to={`${base}/startup/theme`} replace />} />
        <Route path="startup/menu" element={<Navigate to={`${base}/startup/theme`} replace />} />
        <Route path="startup/games" element={<GamesScreenPage />} />
        <Route path="startup/theme" element={<SofraThemePage />} />
        <Route path="contact-card" element={<ContactCardAdminPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="iletisim-formlari" element={<ContactFormsPage />} />
        <Route path="iletisim-formlari/oneri" element={<ContactFormsPage key="suggestion" kind="suggestion" />} />
        <Route path="iletisim-formlari/sikayet" element={<ContactFormsPage key="complaint" kind="complaint" />} />
        <Route path="iletisim-formlari/yonetici" element={<ContactFormsPage key="manager" kind="manager" />} />
        <Route path="complaints" element={<Navigate to={`${base}/iletisim-formlari/sikayet`} replace />} />
        <Route path="suggestions" element={<Navigate to={`${base}/iletisim-formlari/oneri`} replace />} />
        <Route path="manager-messages" element={<Navigate to={`${base}/iletisim-formlari/yonetici`} replace />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="extensions" element={<ExtensionsHubPage />} />
        <Route
          path="extensions/welcome"
          element={<Navigate to={adminPath('extensions') + '?tab=startup'} replace />}
        />
        <Route
          path="extensions/menu"
          element={<Navigate to={adminPath('extensions') + '?tab=startup'} replace />}
        />
        <Route
          path="extensions/qr"
          element={<Navigate to={adminPath('extensions') + '?tab=qr'} replace />}
        />
        <Route
          path="extensions/lang"
          element={<Navigate to={adminPath('extensions') + '?tab=lang'} replace />}
        />
      </Route>
    </Route>
  );
}

function AppRouter() {
  const [slug, setSlug] = useState(() => getAdminPathSlug());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.all([fetchAndCacheAdminPath(), fetchAndCacheSiteTitle(), primeLicenseStatus()]).then(([p]) => {
      setSlug(p);
      setReady(true);
    });
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <LicenseGate>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/garson" element={<GarsonAppPage />} />
        <Route path="/menu" element={<PublicWelcomePage />} />
        <Route path="/menu/home" element={<PublicMenuPage />} />
        <Route path="/menu/group/:groupId" element={<PublicMenuPage />} />
        <Route path="/menu/product/:productId" element={<PublicProductPage />} />

        <Route path="/m/:slug" element={<LegacyMenuRedirect to="welcome" />} />
        <Route path="/m/:slug/menu" element={<LegacyMenuRedirect to="home" />} />
        <Route path="/m/:slug/group/:groupId" element={<LegacyMenuRedirect to="group" />} />
        <Route path="/m/:slug/product/:productId" element={<LegacyMenuRedirect to="product" />} />

        {AdminRoutes({ slug })}

        {/* Eski /admin: özel yol farklıysa kapat */}
        {slug !== 'admin' ? (
          <Route path="/admin/*" element={<Navigate to="/menu" replace />} />
        ) : null}

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </LicenseGate>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CustomerAuthProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </CustomerAuthProvider>
    </AuthProvider>
  );
}
