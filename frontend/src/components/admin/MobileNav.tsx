import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react';
import VoiceNav from './voice/VoiceNav';
import './mobile-nav.css';

export type MobileNavItem = { to: string; label: string; icon: LucideIcon; end?: boolean };
export type MobileNavSection = {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** Bölümün rengi (balon, kutucuk ve düğme vurgusu). */
  tone: string;
  items: MobileNavItem[];
};

const RADIUS = 116;

function isItemActive(pathname: string, item: MobileNavItem) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const to = item.to.replace(/\/+$/, '') || '/';
  return item.end ? clean === to : clean === to || clean.startsWith(`${to}/`);
}

/**
 * Telefon gezinmesi: alt ortada yüzen "çark" düğmesi. Açılınca kategori balonları yay
 * biçiminde dizilir, seçilen kategorinin sayfaları üstte kutucuk olarak çıkar.
 * Masaüstünde görünmez (kenar çubuğu kullanılır).
 */
export default function MobileNav({ sections }: { sections: MobileNavSection[] }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState('');
  const [hidden, setHidden] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ y: number; id: number } | null>(null);

  const current = useMemo(
    () => sections.find((s) => s.items.some((i) => isItemActive(pathname, i))),
    [sections, pathname],
  );
  const currentItem = current?.items.find((i) => isItemActive(pathname, i));
  const multi = sections.filter((s) => s.items.length > 1);
  const pickedSection = sections.find((s) => s.id === picked) ?? multi[0];
  const FabIcon = current?.icon ?? sections[0].icon;
  const tone = current?.tone ?? 'var(--admin-accent)';

  function openNav() {
    setPicked(current && current.items.length > 1 ? current.id : multi[0]?.id ?? '');
    setOpen(true);
  }
  function closeNav() {
    setOpen(false);
    if (panelRef.current) {
      panelRef.current.style.transform = '';
      panelRef.current.style.transition = '';
    }
    drag.current = null;
    fabRef.current?.focus({ preventScroll: true });
  }

  // Sayfa değişince kapan
  useEffect(() => {
    setOpen(false);
    setHidden(false);
  }, [pathname]);

  // Açıkken: Escape ile kapan, arka plan kaymasın, odak panelde olsun
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeNav();
      }
      if (e.key !== 'Tab' || !fabRef.current) return;
      const controls = [...(panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? []), fabRef.current];
      const index = controls.indexOf(document.activeElement as HTMLElement);
      if (index === -1 || (e.shiftKey ? index === 0 : index === controls.length - 1)) {
        e.preventDefault();
        controls[e.shiftKey ? controls.length - 1 : 0]?.focus();
      }
    };
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(t);
      document.documentElement.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Aşağı kaydırınca düğme saklanır, yukarı kaydırınca geri gelir (sayfa altındaki işlemleri örtmesin)
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('main.admin-scroll');
    if (!el) return;
    let last = el.scrollTop;
    const onScroll = () => {
      const y = el.scrollTop;
      const atEnd = el.scrollHeight - el.clientHeight - y < 40;
      if (y < 60 || atEnd || y < last - 6) setHidden(false);
      else if (y > last + 8) setHidden(true);
      last = y;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  function pickSection(s: MobileNavSection) {
    navigator.vibrate?.(6);
    if (s.items.length === 1) return; // tek sayfalı bölüm bağlantı olarak çalışır
    setPicked(s.id);
  }

  // Tutamaçtan aşağı sürükleyerek kapatma
  function onGrabDown(e: React.PointerEvent) {
    drag.current = { y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (panelRef.current) panelRef.current.style.transition = 'none';
  }
  function onGrabMove(e: React.PointerEvent) {
    if (!drag.current || !panelRef.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    panelRef.current.style.transform = `translateY(${dy}px)`;
  }
  function onGrabUp(e: React.PointerEvent) {
    if (!drag.current || !panelRef.current) return;
    const dy = e.clientY - drag.current.y;
    drag.current = null;
    panelRef.current.style.transition = '';
    if (dy > 90) closeNav();
    else panelRef.current.style.transform = '';
  }

  const n = sections.length;
  // Sesli gezinme bütün sayfaları tanır
  const voicePages = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  return (
    <div className={`mnav${open ? ' is-open' : ''}`}>
      <div className="mnav__backdrop" onClick={() => closeNav()} aria-hidden />

      <section
        ref={panelRef}
        id="admin-mobile-page-menu"
        className="mnav__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Sayfa menüsü"
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
      >
        <div
          className="mnav__grab"
          onPointerDown={onGrabDown}
          onPointerMove={onGrabMove}
          onPointerUp={onGrabUp}
          onPointerCancel={onGrabUp}
          aria-hidden
        >
          <span />
        </div>

        <div className="mnav__scroll">
          {pickedSection ? (
            <>
              <h2 className="mnav__title" style={{ ['--tone' as string]: pickedSection.tone }}>
                <span>
                  <pickedSection.icon size={18} aria-hidden /> {pickedSection.label}
                </span>
                {pickedSection.hint && <small>{pickedSection.hint}</small>}
              </h2>
              <div className="mnav__grid" key={pickedSection.id}>
                {pickedSection.items.map((item, i) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`mnav__tile${isItemActive(pathname, item) ? ' is-current' : ''}`}
                    style={{ ['--tone' as string]: pickedSection.tone, ['--i' as string]: i }}
                    aria-current={isItemActive(pathname, item) ? 'page' : undefined}
                    onClick={closeNav}
                  >
                    <span className="mnav__tile-icon">
                      <item.icon size={22} strokeWidth={1.8} />
                    </span>
                    <b>{item.label}</b>
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </div>

        {/* Yay: kategori balonları çark düğmesinin çevresine açılır */}
        <div className="mnav__dock">
          <div className="mnav__origin" style={{ ['--r' as string]: `${RADIUS}px` }}>
            {sections.map((s, i) => {
              const angle = ((n === 1 ? 90 : 166 - (i * 152) / (n - 1)) * Math.PI) / 180;
              const x = Math.round(RADIUS * Math.cos(angle));
              const y = -Math.round(RADIUS * Math.sin(angle));
              const single = s.items.length === 1;
              const isPicked = !single && pickedSection?.id === s.id;
              const isHere = current?.id === s.id;
              const cls = `mnav__bubble${isPicked ? ' is-picked' : ''}${isHere ? ' is-here' : ''}`;
              const style = {
                ['--x' as string]: `${x}px`,
                ['--y' as string]: `${y}px`,
                ['--i' as string]: i,
                ['--tone' as string]: s.tone,
              };
              const inner = (
                <>
                  <s.icon size={18} strokeWidth={1.9} />
                  <span className="mnav__bubble-label">{s.label}</span>
                </>
              );
              return single ? (
                <Link
                  key={s.id}
                  to={s.items[0].to}
                  className={cls}
                  style={style}
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    navigator.vibrate?.(6);
                    closeNav();
                  }}
                >
                  {inner}
                </Link>
              ) : (
                <button
                  key={s.id}
                  type="button"
                  className={cls}
                  style={style}
                  aria-pressed={isPicked}
                  tabIndex={open ? 0 : -1}
                  onClick={() => pickSection(s)}
                >
                  {inner}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <button
        ref={fabRef}
        type="button"
        className={`mnav__fab${hidden && !open ? ' is-hidden' : ''}`}
        style={{ ['--tone' as string]: tone }}
        aria-label={open ? 'Menüyü kapat' : 'Sayfa menüsünü aç'}
        aria-expanded={open}
        aria-controls="admin-mobile-page-menu"
        onClick={() => (open ? closeNav() : openNav())}
      >
        <span className="mnav__fab-icon">
          <FabIcon size={24} strokeWidth={1.9} className="mnav__fab-i1" />
          <ChevronDown size={24} strokeWidth={2.2} className="mnav__fab-i2" aria-hidden />
        </span>
        <span className="mnav__fab-label">{currentItem?.label ?? current?.label ?? 'Menü'}</span>
        <ChevronUp size={18} className="mnav__fab-chev" aria-hidden />
      </button>
      <VoiceNav pages={voicePages} hidden={hidden || open} />
    </div>
  );
}
