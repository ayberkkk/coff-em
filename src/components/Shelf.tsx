// Yatay kaydırılan kart rafı: dokunmatikte doğal kaydırma + scroll-snap; farede sürükle-kaydır,
// tekerlek (yalnızca raf üstündeyken, uçlarda sayfayı bırakır), ok düğmeleri; kenarlarda solma
// maskesi; ←/→ ile kartlar arası odak. Seçili kart (aria-pressed / aria-current) açılışta görünür.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { cx } from './ui';

const DRAG_THRESHOLD = 6;

function items(track: HTMLElement): HTMLElement[] {
  return Array.from(track.querySelectorAll<HTMLElement>(':scope > * > button, :scope > * > a, :scope > button, :scope > a'));
}

export function Shelf({ label, children, className, trackClassName, as = 'ul' }: {
  label: string;
  children: ReactNode;
  className?: string;
  trackClassName?: string;
  as?: 'ul' | 'div';
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [edges, setEdges] = useState({ l: false, r: false });
  const [dragging, setDragging] = useState(false);

  const update = useCallback(() => {
    const t = ref.current;
    if (!t) return;
    const max = t.scrollWidth - t.clientWidth;
    setEdges({ l: t.scrollLeft > 2, r: t.scrollLeft < max - 2 });
  }, []);

  // Seçili kartı görünür yap (ilk kez genişlik kazanınca: kapalı bir dialog içindeyse açılınca)
  const centered = useRef(false);
  const centerSelected = useCallback(() => {
    const t = ref.current;
    if (!t || centered.current || t.clientWidth === 0) return;
    centered.current = true;
    const sel = t.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="true"]');
    if (!sel) return;
    const li = (sel.parentElement && sel.parentElement !== t ? sel.parentElement : sel) as HTMLElement;
    t.scrollLeft = Math.max(0, li.offsetLeft - (t.clientWidth - li.offsetWidth) / 2);
  }, []);

  // Uç durumları: kaydırma, boyut değişimi
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    centerSelected();
    update();
    t.addEventListener('scroll', update, { passive: true });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { centerSelected(); update(); }) : null;
    ro?.observe(t);
    return () => {
      t.removeEventListener('scroll', update);
      ro?.disconnect();
    };
  }, [update, centerSelected]);

  // Tekerlek: dikey hareketi yataya çevir, ama uçta sayfaya bırak
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 0 : e.deltaY;
      if (!d) return; // yatay tekerlek/trackpad: tarayıcı halletsin
      const max = t.scrollWidth - t.clientWidth;
      if (max <= 0) return;
      if ((d < 0 && t.scrollLeft <= 0) || (d > 0 && t.scrollLeft >= max - 1)) return;
      e.preventDefault();
      t.scrollBy({ left: d, behavior: 'auto' });
    };
    t.addEventListener('wheel', onWheel, { passive: false });
    return () => t.removeEventListener('wheel', onWheel);
  }, []);

  // Fareyle sürükle-kaydır (dokunmatik doğal kaydırmayı kullanır)
  const drag = useRef<{ x: number; left: number; id: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !ref.current) return;
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, id: e.pointerId, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const t = ref.current;
    if (!d || !t || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      t.setPointerCapture(e.pointerId);
    }
    t.scrollLeft = d.left - dx;
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) {
      suppressClick.current = true;
      setDragging(false);
      ref.current?.releasePointerCapture?.(e.pointerId);
      // bırakınca en yakın karta otursun
      const t = ref.current;
      if (t) {
        const cards = items(t);
        const near = cards.reduce<{ el: HTMLElement | null; dist: number }>((acc, el) => {
          const box = (el.parentElement && el.parentElement !== t ? el.parentElement : el) as HTMLElement;
          const dist = Math.abs(box.offsetLeft - 4 - t.scrollLeft);
          return dist < acc.dist ? { el: box, dist } : acc;
        }, { el: null, dist: Infinity });
        if (near.el) t.scrollTo({ left: near.el.offsetLeft - 4, behavior: 'smooth' });
      }
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // ←/→/Home/End: kartlar arasında odak
  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = ref.current;
    if (!t || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const list = items(t);
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : Math.min(list.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)));
    if (next === i) return;
    e.preventDefault();
    list[next].focus({ preventScroll: true });
    const box = (list[next].parentElement && list[next].parentElement !== t ? list[next].parentElement : list[next]) as HTMLElement;
    const left = box.offsetLeft, right = left + box.offsetWidth;
    if (left < t.scrollLeft + 8) t.scrollTo({ left: left - 40, behavior: 'smooth' });
    else if (right > t.scrollLeft + t.clientWidth - 8) t.scrollTo({ left: right - t.clientWidth + 40, behavior: 'smooth' });
  };

  const page = (dir: 1 | -1) => {
    const t = ref.current;
    if (!t) return;
    t.scrollBy({ left: dir * Math.max(120, t.clientWidth - 80), behavior: 'smooth' });
  };

  const Track = as;
  return (
    <div className={cx('shelf', className)} data-fade-l={edges.l} data-fade-r={edges.r} data-dragging={dragging}>
      <button type="button" className="shelf-arrow shelf-arrow-l press" aria-label="Sola kaydır" tabIndex={-1}
        disabled={!edges.l} onClick={() => page(-1)}>
        <Icon name="chevron_left" className="text-2xl" />
      </button>
      <Track
        ref={(el: HTMLElement | null) => { ref.current = el; }}
        aria-label={label}
        className={cx('shelf-track', trackClassName)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
        onDragStart={(e: React.DragEvent) => e.preventDefault()}
      >
        {children}
      </Track>
      <button type="button" className="shelf-arrow shelf-arrow-r press" aria-label="Sağa kaydır" tabIndex={-1}
        disabled={!edges.r} onClick={() => page(1)}>
        <Icon name="chevron_right" className="text-2xl" />
      </button>
    </div>
  );
}
