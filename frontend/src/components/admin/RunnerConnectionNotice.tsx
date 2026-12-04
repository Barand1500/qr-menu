import { useEffect, useState } from 'react';
import { ArrowRight, WifiOff, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import AdminOverlay from './AdminOverlay';

type ConnectionStatus = {
  linked: boolean;
  closed: boolean;
  online: boolean;
  lastSeenAt: string | null;
};

export function useRunnerOffline(restaurantId: number | undefined) {
  const [status, setStatus] = useState<{ restaurantId: number; offline: boolean }>();

  useEffect(() => {
    if (restaurantId === undefined) return;
    const controller = new AbortController();
    let checking = false;
    async function refresh() {
      if (checking || document.hidden || controller.signal.aborted || restaurantId === undefined) return;
      checking = true;
      try {
        const result = await api<ConnectionStatus>('/api/admin/sefim/status', { signal: controller.signal });
        if (!controller.signal.aborted) {
          const offline = result.linked && !result.online && (result.closed || Boolean(result.lastSeenAt));
          setStatus({ restaurantId, offline });
        }
      } catch {
        // A failed panel request does not establish that Runner disconnected.
      } finally {
        checking = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [restaurantId]);

  return status?.restaurantId === restaurantId && Boolean(status?.offline);
}

const title = 'Runner çevrimdışı';

export function RunnerOfflineBadge({ to, compact = false }: { to: string; compact?: boolean }) {
  return (
    <Link
      to={to}
      title={title}
      aria-label={title}
      className={compact
        ? 'lg:hidden inline-flex shrink-0 items-center justify-center size-9 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300'
        : 'mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-300/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-300/25'}
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0" />
      {!compact && title}
    </Link>
  );
}

export function RunnerOfflineDialog({ to }: { to: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root?.inert) {
      setOpen(true);
      return;
    }
    // Wait until an existing admin overlay releases focus.
    const observer = new MutationObserver(() => {
      if (root.inert) return;
      observer.disconnect();
      setOpen(true);
    });
    observer.observe(root, { attributes: true, attributeFilter: ['inert'] });
    return () => observer.disconnect();
  }, []);

  const close = () => setOpen(false);
  return (
    <AdminOverlay open={open} label={title} onClose={close}>
      <section className="relative w-full max-w-[420px] max-h-[calc(100dvh-16px)] overflow-y-auto rounded-3xl border border-[var(--admin-card-border)] bg-[var(--admin-card)] p-5 text-[var(--admin-text)] shadow-xl sm:p-6">
        <button
          type="button"
          onClick={close}
          aria-label="Kapat"
          className="absolute right-4 top-4 grid size-11 place-items-center rounded-xl border border-[var(--admin-card-border)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-accent-soft)]"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
        <div className="mb-4 grid size-11 place-items-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
          <WifiOff aria-hidden="true" className="size-5" />
        </div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--admin-text-muted)]">
          Şefim’e aktarım duraklamış olabilir. Bağlantıyı geri getirmek için Şefim’in kurulu olduğu bilgisayarda Runner’ı açın.
        </p>
        <Link
          to={to}
          onClick={close}
          className="mb-5 mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--admin-accent)] px-4 text-sm font-semibold text-white min-[768px]:mb-0 sm:w-auto"
        >
          Runner’a git <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>
    </AdminOverlay>
  );
}
