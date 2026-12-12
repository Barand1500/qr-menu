import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw, Sparkles } from 'lucide-react';
import { api, formatMoney, imageUrl } from '@/lib/api';
import './wheel-game.css';

export type WheelProduct = {
  id: number | string;
  name: string;
  price?: number;
  currency?: { code?: string | null; symbol?: string | null } | null;
  imageUrl?: string | null;
  groupName?: string;
  recommended?: boolean;
};

const DEMO: WheelProduct[] = [
  { id: 'd1', name: 'Serpme Kahvaltı', groupName: 'Kahvaltı', recommended: true },
  { id: 'd2', name: 'Izgara Köfte', groupName: 'Ana Yemek', recommended: true },
  { id: 'd3', name: 'Mantı', groupName: 'Ana Yemek' },
  { id: 'd4', name: 'Sezar Salata', groupName: 'Salata' },
  { id: 'd5', name: 'Künefe', groupName: 'Tatlı', recommended: true },
  { id: 'd6', name: 'Limonata', groupName: 'İçecek' },
  { id: 'd7', name: 'Mercimek Çorbası', groupName: 'Çorba' },
  { id: 'd8', name: 'Türk Kahvesi', groupName: 'Sıcak İçecek' },
];

const MAX_SLICES = 8;
const SPIN_MS = 4200;

type Copy = {
  kicker: string;
  title: string;
  spin: string;
  spinning: string;
  shake: string;
  again: string;
  open: string;
  chef: string;
  loading: string;
  result: string;
};

function copyFor(lang: string): Copy {
  if (lang.startsWith('tr'))
    return {
      kicker: moment('tr'),
      title: 'Karar çarkta.',
      spin: 'Çevir',
      spinning: 'Dönüyor…',
      shake: 'ya da telefonu salla',
      again: 'Tekrar çevir',
      open: 'Ürüne git',
      chef: 'Şefin önerisi',
      loading: 'Menü hazırlanıyor…',
      result: 'Bugünün seçimi',
    };
  return {
    kicker: moment('en'),
    title: 'Let the wheel decide.',
    spin: 'Spin',
    spinning: 'Spinning…',
    shake: 'or shake your phone',
    again: 'Spin again',
    open: 'View item',
    chef: "Chef's pick",
    loading: 'Getting the menu…',
    result: "Today's pick",
  };
}

/** Günün saatine göre kısa bir soru: "Bu akşam ne yesek?" */
function moment(lang: 'tr' | 'en') {
  const h = new Date().getHours();
  if (lang === 'tr') {
    if (h >= 5 && h < 11) return 'BU SABAH NE YESEK?';
    if (h >= 11 && h < 16) return 'ÖĞLEDEN NE YESEK?';
    if (h >= 16 && h < 22) return 'BU AKŞAM NE YESEK?';
    return 'GECE ATIŞTIRMASI?';
  }
  if (h >= 5 && h < 11) return 'BREAKFAST IDEAS?';
  if (h >= 11 && h < 16) return 'WHAT FOR LUNCH?';
  if (h >= 16 && h < 22) return 'WHAT FOR DINNER?';
  return 'LATE NIGHT BITE?';
}

/** Önerilen ürünler iki kat şansla gelir. */
function pickIndex(items: WheelProduct[]) {
  const weights = items.map((p) => (p.recommended ? 2 : 1));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return items.length - 1;
}

/** Ad, dilimde ortadaki düğmeye değmeden sığsın: uzun adlar küçülür, çok uzunsa kısalır. */
function sliceLabel(name: string) {
  const n = name.trim();
  const text = n.length > 16 ? n.slice(0, 15).trimEnd() + '…' : n;
  return { text, size: Math.max(5.8, Math.min(8.2, 52 / (text.length * 0.56))) };
}

function slicePath(i: number, count: number, r: number) {
  const a0 = (i / count) * Math.PI * 2 - Math.PI / 2;
  const a1 = ((i + 1) / count) * Math.PI * 2 - Math.PI / 2;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M0 0L${(Math.cos(a0) * r).toFixed(2)} ${(Math.sin(a0) * r).toFixed(2)}A${r} ${r} 0 ${large} 1 ${(Math.cos(a1) * r).toFixed(2)} ${(Math.sin(a1) * r).toFixed(2)}Z`;
}

type Props = {
  lang?: string;
  /** Verilirse ürünler menüden alınır (önerilenler önde). */
  slug?: string;
  products?: WheelProduct[];
  onOpenProduct?: (id: number | string) => void;
};

export default function WheelGame({
  lang = 'tr',
  slug,
  products,
  onOpenProduct,
}: Props) {
  const ui = copyFor(lang);
  const [remote, setRemote] = useState<WheelProduct[] | null>(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<WheelProduct | null>(null);
  const [canShake, setCanShake] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const spinRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    const params = new URLSearchParams({ lang, limit: String(MAX_SLICES), fill: '1' });
    api<WheelProduct[]>(`/api/menu/${slug}/popular-products?${params}`)
      .then((rows) => !cancelled && setRemote(rows))
      .catch(() => !cancelled && setRemote([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug, lang]);

  const items = useMemo(() => {
    const source = (remote ?? products ?? []).filter((p) => p.name?.trim());
    return (source.length >= 3 ? source : DEMO).slice(0, MAX_SLICES);
  }, [remote, products]);

  const count = items.length;
  const step = 360 / count;

  function spin() {
    if (spinning || count < 2) return;
    const index = pickIndex(items);
    // Dilimin ortası tepedeki işaretin altına gelsin; küçük sapma doğal dursun.
    const jitter = (Math.random() - 0.5) * step * 0.6;
    const target = 360 - (index * step + step / 2) + jitter;
    const base = angle - (angle % 360);
    setWinner(null);
    setSpinning(true);
    setAngle(base + 360 * 5 + ((target % 360) + 360) % 360);
    window.clearTimeout(timer.current);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    timer.current = window.setTimeout(
      () => {
        setSpinning(false);
        setWinner(items[index]);
        navigator.vibrate?.([18, 40, 28]);
      },
      reduce ? 700 : SPIN_MS,
    );
  }
  spinRef.current = spin;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Sallayarak çevirme: izin istemeyen cihazlarda (Android) çalışır; düğme her zaman var.
  useEffect(() => {
    const Motion = (window as { DeviceMotionEvent?: { requestPermission?: unknown } })
      .DeviceMotionEvent;
    if (!Motion || typeof Motion.requestPermission === 'function') return;
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      if (!a || a.x == null) return;
      setCanShake(true);
      const force = Math.abs(a.x) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0);
      const now = Date.now();
      if (force > 28 && now - last > 1500) {
        last = now;
        spinRef.current();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, []);

  if (loading)
    return (
      <div className="menu-wheel menu-wheel--loading" role="status">
        {ui.loading}
      </div>
    );

  return (
    <div className="menu-wheel">
      <header className="menu-wheel__hero">
        <small>{ui.kicker}</small>
        <h3>{ui.title}</h3>
      </header>

      <div className="menu-wheel__stage">
        <span className="menu-wheel__pointer" aria-hidden />
        <svg
          className="menu-wheel__disc"
          viewBox="-110 -110 220 220"
          style={{ transform: `rotate(${angle}deg)` }}
          aria-hidden
        >
          <circle r="108" className="menu-wheel__rim" />
          {items.map((p, i) => {
            const mid = i * step + step / 2;
            const label = sliceLabel(p.name);
            return (
              <g key={p.id}>
                <path
                  d={slicePath(i, count, 100)}
                  className={`menu-wheel__slice menu-wheel__slice--${i % 2 ? 'b' : 'a'}${p.recommended ? ' is-pick' : ''}`}
                />
                <text
                  transform={`rotate(${mid - 90}) translate(92 0)`}
                  className="menu-wheel__label"
                  textAnchor="end"
                  dominantBaseline="middle"
                  style={{ fontSize: label.size }}
                >
                  {label.text}
                </text>
              </g>
            );
          })}
          {items.map((_, i) => (
            <circle
              key={'dot' + i}
              r="2.2"
              cx={Math.cos(((i * step - 90) * Math.PI) / 180) * 104}
              cy={Math.sin(((i * step - 90) * Math.PI) / 180) * 104}
              className="menu-wheel__stud"
            />
          ))}
        </svg>
        <button
          type="button"
          className="menu-wheel__hub"
          onClick={spin}
          disabled={spinning}
          aria-label={ui.spin}
        >
          {spinning ? <Sparkles size={22} /> : ui.spin}
        </button>
      </div>

      <p className="menu-wheel__status" role="status" aria-live="polite">
        {spinning ? ui.spinning : winner ? '' : canShake ? ui.shake : ''}
      </p>

      {winner && (
        <article className="menu-wheel__result">
          {winner.imageUrl ? (
            <img src={imageUrl(winner.imageUrl)} alt="" />
          ) : (
            <span className="menu-wheel__result-art" aria-hidden>
              <Sparkles size={26} />
            </span>
          )}
          <div className="menu-wheel__result-copy">
            <small>
              {winner.recommended ? ui.chef : winner.groupName || ui.result}
            </small>
            <strong>{winner.name}</strong>
            {typeof winner.price === 'number' && (
              <span>{formatMoney(winner.price, winner.currency)}</span>
            )}
          </div>
          <div className="menu-wheel__result-actions">
            {onOpenProduct && typeof winner.id === 'number' && (
              <button
                type="button"
                className="menu-wheel__go"
                onClick={() => onOpenProduct(winner.id)}
              >
                {ui.open} <ArrowUpRight size={17} />
              </button>
            )}
            <button type="button" className="menu-wheel__again" onClick={spin}>
              <RotateCcw size={16} /> {ui.again}
            </button>
          </div>
        </article>
      )}
    </div>
  );
}
