import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent } from 'react';

/**
 * Mobil liste satırını parmakla sağa/sola kaydırıp arkadaki işlemi açar.
 * offset < 0: satır sola kaydı, sağdaki işlem görünür.
 * offset > 0: satır sağa kaydı, soldaki işlem görünür.
 * Eşik geçildiğinde kısa titreşim; satırın büyük kısmı kaydırılırsa işlem doğrudan çalışır.
 * Aynı anda yalnızca bir satır açık kalır.
 */
export type SwipeSide = 'start' | 'end' | null;
type Stage = 'idle' | 'armed' | 'full';

const OPEN_EVENT = 'admin-swipe-open';
const FULL_RATIO = 0.5;

export function useSwipeReveal({
  enabled,
  width = 92,
  widthEnd,
  allowStart = true,
  allowEnd = true,
  onFullStart,
  onFullEnd,
}: {
  enabled: boolean;
  /** Açık durumda görünen işlem genişliği (px) */
  width?: number;
  /** Sağdaki (sola kaydırınca açılan) işlemlerin genişliği; verilmezse width */
  widthEnd?: number;
  /** Sağa kaydırma (soldaki işlem) */
  allowStart?: boolean;
  /** Sola kaydırma (sağdaki işlem) */
  allowEnd?: boolean;
  /** Yarıdan fazla kaydırıp bırakınca çalışır; verilmezse o yönde tam kaydırma yok */
  onFullStart?: () => void;
  onFullEnd?: () => void;
}) {
  const wEnd = widthEnd ?? width;
  const sideWidth = (v: number) => (v < 0 ? wEnd : width);
  const ref = useRef<HTMLDivElement>(null);
  const id = useRef(Math.random().toString(36).slice(2));
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState<Stage>('idle');
  const offsetRef = useRef(0);
  const stageRef = useRef<Stage>('idle');
  const moved = useRef(false);
  const drag = useRef<{
    x: number;
    y: number;
    base: number;
    pointer: number;
    locked: boolean;
    rowWidth: number;
    lastX: number;
    lastT: number;
    v: number;
  } | null>(null);

  const set = useCallback((v: number) => {
    offsetRef.current = v;
    setOffset(v);
  }, []);
  const setStageSafe = useCallback((s: Stage) => {
    if (stageRef.current === s) return;
    if (s !== 'idle') navigator.vibrate?.(s === 'full' ? 14 : 8);
    stageRef.current = s;
    setStage(s);
  }, []);
  const close = useCallback(() => {
    set(0);
    stageRef.current = 'idle';
    setStage('idle');
  }, [set]);
  const openSide = useCallback(
    (side: Exclude<SwipeSide, null>) => {
      set(side === 'end' ? -wEnd : width);
      stageRef.current = 'armed';
      setStage('armed');
      window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id.current }));
    },
    [set, width, wEnd],
  );

  // Başka satır açılınca, dışarı dokununca veya masaüstüne geçince kapan
  useEffect(() => {
    const other = (e: Event) => {
      if ((e as CustomEvent).detail !== id.current) close();
    };
    window.addEventListener(OPEN_EVENT, other);
    return () => window.removeEventListener(OPEN_EVENT, other);
  }, [close]);
  useEffect(() => {
    if (!offset || dragging) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', key);
    };
  }, [offset, dragging, close]);
  useEffect(() => {
    if (!enabled) close();
  }, [enabled, close]);

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if ((e.target as Element).closest('[data-swipe-ignore]')) return;
    moved.current = false;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      base: offsetRef.current,
      pointer: e.pointerId,
      locked: false,
      rowWidth: ref.current?.getBoundingClientRect().width || 360,
      lastX: e.clientX,
      lastT: e.timeStamp,
      v: 0,
    };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // Dikey hareket sayfa kaydırmasıdır; satıra dokunma
      if (Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      d.locked = true;
      moved.current = true;
      setDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id.current }));
    }
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    let next = d.base + dx;
    const allowed = next < 0 ? allowEnd : allowStart;
    const abs = Math.abs(next);
    const w = sideWidth(next);
    if (!allowed) {
      // Kapalı yön: hafif esneyip geri döner
      next = Math.sign(next) * Math.min(28, abs * 0.25);
    } else if (abs > w) {
      // Tam kaydırma yoksa daha sert esner
      const canFull = next < 0 ? onFullEnd : onFullStart;
      next = Math.sign(next) * (w + (abs - w) * (canFull ? 0.8 : 0.3));
    }
    set(next);
    const canFull = Boolean(next < 0 ? onFullEnd : onFullStart);
    const full = allowed && canFull && Math.abs(next) > Math.max(d.rowWidth * FULL_RATIO, w + 24);
    setStageSafe(!allowed ? 'idle' : full ? 'full' : Math.abs(next) >= w * 0.5 ? 'armed' : 'idle');
  };
  const finish = (cancelled: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.locked) return;
    setDragging(false);
    const cur = offsetRef.current;
    const side: Exclude<SwipeSide, null> = cur < 0 ? 'end' : 'start';
    const allowed = side === 'end' ? allowEnd : allowStart;
    if (!cancelled && allowed && stageRef.current === 'full') {
      close();
      (side === 'end' ? onFullEnd : onFullStart)?.();
      return;
    }
    // Hızlı fiske de açar
    const flick = Math.abs(d.v) > 0.45 && Math.sign(d.v) === Math.sign(cur);
    if (!cancelled && allowed && (Math.abs(cur) >= sideWidth(cur) * 0.5 || (flick && Math.abs(cur) > 16))) {
      openSide(side);
    } else close();
  };
  // Kaydırma sonrası gelen tıklamayı yut; açık satıra dokunmak önce kapatır
  const onClickCapture = (e: ReactMouseEvent<HTMLElement>) => {
    if (moved.current) {
      // Kaydırmanın sonundaki tıklama: yalnızca yut, satır açık kalsın
      e.preventDefault();
      e.stopPropagation();
      moved.current = false;
    } else if (offsetRef.current !== 0) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  return {
    ref,
    offset,
    dragging,
    stage,
    side: (offset < 0 ? 'end' : offset > 0 ? 'start' : null) as SwipeSide,
    close,
    openSide,
    bind: {
      onPointerDown,
      onPointerMove,
      onPointerUp: () => finish(false),
      onPointerCancel: () => finish(true),
      onClickCapture,
    },
  };
}
