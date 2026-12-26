// Oynanabilir dünya haritası — React'siz; uygulama (RegionsPanel) ve web rehberi (/rehber/#bolgeler) ortak kullanır.
// Sürükle = kaydır, tekerlek (haritaya dokununca etkin) / çimdik / +− = yakınlaştır, kahve ülkesine dokun = seç.
// Koordinatlar regionGeo ile aynı eşdikdörtgen düzlemde (x = boylam + 180, y = 90 − enlem).
import { HOME, REGION_COORDS, REGION_ISO, project, routePath } from './regionGeo';
import './worldMap.css';

export interface WorldRegion { id: string; name: string; continent?: string }
export interface WorldMapOptions {
  regions: readonly WorldRegion[];
  selected?: string;
  onSelect?: (id: string) => void;
  /** Haritanın sağını kaplayan panel genişliği (px); uçuşta hedef bu alanın dışına ortalanır. */
  insetRight?: () => number;
  /** Haritada iğnenin yanında açılan küçük kartın HTML'i (seçili ya da üstüne gelinen bölge). */
  card?: (id: string) => string;
}
export interface WorldMapHandle {
  select(id: string, fly?: boolean): void;
  destroy(): void;
}

const NS = 'http://www.w3.org/2000/svg';
const W = 360;
const TOP = 10; // 80°K
const H = 140;  // 60°G'ye kadar
const MAX_Z = 14;
const MIN_Z = 0.55;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Kıta kısayolları: [merkez boylam, merkez enlem, yakınlık] */
const VIEWS: Record<string, [number, number, number]> = {
  'Amerika': [-82, 4, 2.6],
  'Afrika': [28, 2, 3.2],
  'Asya · Okyanusya': [110, 8, 2.6],
};

export async function mountWorldMap(host: HTMLElement, opts: WorldMapOptions): Promise<WorldMapHandle> {
  const { WORLD_PATHS } = await import('./worldPaths');
  const isoToRegion = new Map<string, WorldRegion>();
  for (const r of opts.regions) { const iso = REGION_ISO[r.id]; if (iso) isoToRegion.set(iso, r); }
  let selected = opts.selected ?? '';

  host.classList.add('wm');
  host.innerHTML = `
    <svg class="wm__svg" xmlns="${NS}" role="group" aria-label="Kahve ülkeleri haritası. Sürükleyerek gez, yakınlaştır, bir ülkeye dokun.">
      <rect class="wm__sea" x="-400" y="-300" width="1160" height="740" />
      <g class="wm__land">${WORLD_PATHS.map(([iso, d]) => {
        const r = isoToRegion.get(iso);
        return r
          ? `<path class="wm__c" d="${d}" data-region="${r.id}"><title>${esc(r.name)}</title></path>`
          : `<path d="${d}" />`;
      }).join('')}</g>
      <g class="wm__route" data-route></g>
      <g class="wm__pins">${opts.regions.map((r, i) => {
        const c = REGION_COORDS[r.id];
        if (!c) return '';
        const { x, y } = project(c.lat, c.lon);
        return `<g class="wm__pin" data-region="${r.id}" data-x="${x}" data-y="${y}" role="button" tabindex="0" aria-label="${esc(r.name)}">
          <g class="wm__pin-s"><circle r="16" fill="transparent" /><g class="map-pin" style="--i:${i % 8}">
            <circle class="map-pin__wave" r="6" /><circle class="wm__dot" r="6" /><circle class="wm__core" r="2.2" /></g>
            <text class="wm__label" y="-13" text-anchor="middle">${esc(r.name)}</text></g></g>`;
      }).join('')}</g>
    </svg>
    <div class="wm__ui">
      <div class="wm__zoom">
        <button type="button" data-z="in" aria-label="Yakınlaştır">+</button>
        <button type="button" data-z="out" aria-label="Uzaklaştır">−</button>
        <button type="button" data-z="reset" aria-label="Tüm dünyayı göster">⤢</button>
      </div>
    </div>
    <p class="wm__hint" aria-hidden="true">Sürükle, ülkeye dokun</p>`;

  // Kıta kısayolları haritanın üstünde değil, hemen altında ayrı bir şeritte (ülkeleri kapatmasın).
  const views = document.createElement('div');
  views.className = 'wm-views';
  views.setAttribute('role', 'group');
  views.setAttribute('aria-label', 'Kıtaya git');
  views.innerHTML = `<button type="button" data-z="reset">Tüm dünya</button>${Object.keys(VIEWS).map((k) => `<button type="button" data-view="${k}">${k}</button>`).join('')}`;
  host.insertAdjacentElement('afterend', views);

  const svg = host.querySelector<SVGSVGElement>('.wm__svg')!;
  const pins = [...host.querySelectorAll<SVGGElement>('.wm__pin')];
  const countries = [...host.querySelectorAll<SVGPathElement>('.wm__c')];
  const routeG = host.querySelector<SVGGElement>('[data-route]')!;

  /* ---------- görünüm durumu ---------- */
  let cw = 1, ch = 1;
  let cx = 200, cy = TOP + H / 2 + 6, z = 1; // açılışta Afrika–Avrupa ortada
  let anim = 0;

  const base = () => {
    const a = cw / ch;
    // Yatay kutuda tüm dünya sığar; dikey (telefon) kutuda harita yüksekliği doldurur, yana sürüklenir.
    if (a < 1.3) return { bw: H * a, bh: H };
    return a > W / H ? { bw: H * a, bh: H } : { bw: W, bh: W / a };
  };
  // Serbest gezinme: dünya kenarı ekranın ortasına kadar gelebilir, yalnızca tamamen kaybolmasın.
  const clamp = () => {
    z = Math.min(MAX_Z, Math.max(MIN_Z, z));
    cx = Math.min(W + 20, Math.max(-20, cx));
    cy = Math.min(TOP + H + 20, Math.max(TOP - 20, cy));
  };
  const apply = () => {
    clamp();
    const { bw, bh } = base();
    const vw = bw / z, vh = bh / z;
    svg.setAttribute('viewBox', `${(cx - vw / 2).toFixed(3)} ${(cy - vh / 2).toFixed(3)} ${vw.toFixed(3)} ${vh.toFixed(3)}`);
    const u = vw / cw; // 1 piksel kaç harita birimi
    host.style.setProperty('--wm-u', String(u));
    for (const p of pins) p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y}) scale(${u.toFixed(4)})`);
    routeG.querySelectorAll<SVGGElement>('[data-px]').forEach((g) => g.setAttribute('transform', `${g.dataset.px ?? ''} scale(${u.toFixed(4)})`));
    host.classList.toggle('is-zoomed', z > 1.05);
    host.classList.toggle('is-close', z > 2.2);
    placeCard();
  };
  const flyTo = (tx: number, ty: number, tz: number) => {
    cancelAnimationFrame(anim);
    if (reduce()) { cx = tx; cy = ty; z = tz; apply(); return; }
    const f = { cx, cy, z }, t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 750);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      cx = f.cx + (tx - f.cx) * e; cy = f.cy + (ty - f.cy) * e;
      z = Math.exp(Math.log(f.z) + (Math.log(tz) - Math.log(f.z)) * e);
      apply();
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  /** Ekrandaki (px) bir noktayı sabit tutarak yakınlaştır. */
  const zoomAt = (px: number, py: number, factor: number) => {
    const { bw, bh } = base();
    const vw = bw / z, vh = bh / z;
    const mx = cx - vw / 2 + (px / cw) * vw, my = cy - vh / 2 + (py / ch) * vh;
    const nz = Math.min(MAX_Z, Math.max(MIN_Z, z * factor));
    const nvw = bw / nz, nvh = bh / nz;
    cx = mx - (px / cw - 0.5) * nvw; cy = my - (py / ch - 0.5) * nvh; z = nz;
    apply();
  };

  const ro = new ResizeObserver(() => {
    const r = svg.getBoundingClientRect();
    cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    apply();
  });
  ro.observe(svg);

  /* ---------- küçük kart ---------- */
  const cardEl = document.createElement('div');
  cardEl.className = 'wm__card';
  cardEl.hidden = true;
  host.appendChild(cardEl);
  let cardId = '';
  let hoverId = '';
  let dismissed = false; // × ile kapatıldı: yeni bir seçime kadar seçili bölgenin kartı geri gelmesin
  const hideCard = () => { cardEl.hidden = true; cardId = ''; };
  const restCard = () => (dismissed ? hideCard() : showCard(selected));
  const showCard = (id: string) => {
    if (!opts.card || !id) { hideCard(); return; }
    if (id !== cardId) {
      cardId = id;
      cardEl.innerHTML = `<button type="button" class="wm__card-x" aria-label="Kartı kapat"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>${opts.card(id)}`;
      cardEl.classList.remove('is-pop'); void cardEl.offsetWidth; cardEl.classList.add('is-pop');
    }
    cardEl.hidden = false;
    placeCard();
  };
  function placeCard() {
    if (!cardId || cardEl.hidden) return;
    const c = REGION_COORDS[cardId];
    if (!c) return;
    const { bw, bh } = base();
    const vw = bw / z, vh = bh / z;
    const p = project(c.lat, c.lon);
    const x = ((p.x - (cx - vw / 2)) / vw) * cw, y = ((p.y - (cy - vh / 2)) / vh) * ch;
    const w = cardEl.offsetWidth, h = cardEl.offsetHeight;
    const out = x < -10 || x > cw + 10 || y < -10 || y > ch + 10;
    cardEl.classList.toggle('is-away', out);
    const below = y - h - 26 < 8;
    const left = Math.min(cw - w - 8, Math.max(8, x - w / 2));
    const top = below ? y + 22 : y - h - 22;
    cardEl.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    cardEl.style.setProperty('--ax', `${Math.min(w - 16, Math.max(16, x - left)).toFixed(1)}px`);
    cardEl.classList.toggle('is-below', below);
  }
  cardEl.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.wm__card-x')) { dismissed = true; hideCard(); e.stopPropagation(); }
  });
  cardEl.addEventListener('pointerdown', (e) => e.stopPropagation()); // kart üstünde sürükleme/tıklama haritaya geçmesin
  cardEl.addEventListener('keydown', (e) => { if (e.key === 'Escape') { dismissed = true; hideCard(); } });

  /* ---------- seçim ---------- */
  const drawRoute = (id: string) => {
    const c = REGION_COORDS[id];
    if (!c) { routeG.innerHTML = ''; return; }
    const from = project(c.lat, c.lon), home = project(HOME.lat, HOME.lon);
    const d = routePath(from, home);
    routeG.innerHTML = `<g class="map-route">
      <path d="${d}" class="wm__trail" />
      <path d="${d}" class="map-route__draw wm__line" pathLength="1" />
      <g class="map-route__runner"><animateMotion dur="2.6s" begin="0.9s" repeatCount="indefinite" path="${d}" rotate="auto" />
        <g data-px=""><ellipse rx="6" ry="4.2" class="wm__bean" /><path d="M-4.6 0Q0 -2 4.6 0" class="wm__crease" /></g></g>
      <g data-px="translate(${home.x} ${home.y})"><circle r="12" class="map-home__pulse wm__home-pulse" /><circle r="5" class="wm__home" />
        <text y="-11" text-anchor="middle" class="wm__home-label">Fincanın</text></g>
    </g>`;
    apply();
  };
  const select = (id: string, fly = false) => {
    if (fly && id === selected && routeG.childElementCount) return; // aynı seçim: uçuşu yeniden başlatma
    selected = id;
    dismissed = false;
    for (const p of pins) {
      const on = p.dataset.region === id;
      p.classList.toggle('is-on', on);
      p.setAttribute('aria-pressed', String(on));
      if (on) p.parentNode?.appendChild(p); // seçili iğne en üstte
    }
    for (const c of countries) c.classList.toggle('is-on', c.dataset.region === id);
    drawRoute(id);
    if (!hoverId) showCard(id);
    const c = REGION_COORDS[id];
    if (fly && c) {
      const p = project(c.lat, c.lon), h = project(HOME.lat, HOME.lon);
      // rota görünsün: bölge ile Türkiye arasını kadraja al
      const span = Math.max(Math.abs(p.x - h.x) * 1.5, Math.abs(p.y - h.y) * 2.2, 40);
      const inset = Math.min(opts.insetRight?.() ?? 0, cw * 0.6);
      const { bw } = base();
      const free = (cw - inset) / cw; // görünür genişlik oranı
      const raw = (bw * free) / span;
      if (raw < 1) { // rota kadraja sığmıyor (dar ekran): ülkenin kendisini ortala
        const tz = 1.4, u = bw / tz / cw;
        flyTo(p.x + (inset / 2) * u, p.y, tz);
      } else {
        const tz = Math.min(4, raw), u = bw / tz / cw;
        flyTo((p.x + h.x) / 2 + (inset / 2) * u, (p.y + h.y) / 2 - 4, tz);
      }
    }
  };
  if (selected) select(selected);

  /* ---------- işaretçi: sürükle, çimdik, dokun ---------- */
  const pts = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let pinch = 0;
  let wheelOn = false;
  const local = (e: PointerEvent | WheelEvent | MouseEvent) => {
    const r = svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    wheelOn = true;
    host.classList.add('is-active');
    pts.set(e.pointerId, local(e));
    moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  };
  const onMove = (e: PointerEvent) => {
    const prev = pts.get(e.pointerId);
    if (!prev) return;
    const cur = local(e);
    if (pts.size === 1) {
      const dx = cur.x - prev.x, dy = cur.y - prev.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4) {
        if (!svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
        host.classList.add('is-dragging');
        cancelAnimationFrame(anim);
        const { bw } = base();
        const u = bw / z / cw;
        cx -= dx * u; cy -= dy * u;
        apply();
      }
      pts.set(e.pointerId, cur);
    } else if (pts.size === 2) {
      pts.set(e.pointerId, cur);
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch);
      pinch = d;
      moved = 99;
    }
  };
  const onUp = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = 0;
    if (!pts.size) host.classList.remove('is-dragging');
  };
  const onClick = (e: MouseEvent) => {
    if (moved > 6) { moved = 0; return; }
    const el = (e.target as Element).closest<SVGElement>('[data-region]');
    if (el?.dataset.region) { select(el.dataset.region, true); opts.onSelect?.(el.dataset.region); }
  };
  const onKey = (e: KeyboardEvent) => {
    const el = (e.target as Element).closest<SVGElement>('.wm__pin');
    if (el && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      select(el.dataset.region!, true);
      opts.onSelect?.(el.dataset.region!);
    }
  };
  const onWheel = (e: WheelEvent) => {
    if (!wheelOn && !e.ctrlKey && !e.metaKey) {
      host.classList.add('is-hinting');
      window.setTimeout(() => host.classList.remove('is-hinting'), 1400);
      return; // sayfa kaydırması bozulmasın: önce haritaya dokun
    }
    e.preventDefault();
    const p = local(e);
    zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0022));
  };
  const onLeave = () => { wheelOn = false; host.classList.remove('is-active'); if (hoverId) { hoverId = ''; restCard(); } };
  const onDbl = (e: MouseEvent) => { const p = local(e); zoomAt(p.x, p.y, 2); };
  const onUi = (e: MouseEvent) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.z === 'in') zoomAt(cw / 2, ch / 2, 1.6);
    else if (b.dataset.z === 'out') zoomAt(cw / 2, ch / 2, 1 / 1.6);
    else if (b.dataset.z === 'reset') flyTo(W / 2, TOP + H / 2 + 6, 1);
    else if (b.dataset.view) {
      const [lon, lat, vz] = VIEWS[b.dataset.view];
      const p = project(lat, lon);
      flyTo(p.x, p.y, vz);
    }
  };

  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || pts.size) return;
    const id = (e.target as Element).closest<SVGElement>('[data-region]')?.dataset.region ?? '';
    if (id === hoverId) return;
    hoverId = id;
    if (id) showCard(id); else restCard();
  };
  svg.addEventListener('pointerover', onOver);
  svg.addEventListener('pointerdown', onDown);
  svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerup', onUp);
  svg.addEventListener('pointercancel', onUp);
  svg.addEventListener('click', onClick);
  svg.addEventListener('keydown', onKey);
  svg.addEventListener('wheel', onWheel, { passive: false });
  svg.addEventListener('dblclick', onDbl);
  host.addEventListener('pointerleave', onLeave);
  const ui = host.querySelector('.wm__ui')!;
  ui.addEventListener('click', onUi as EventListener);
  views.addEventListener('click', onUi as EventListener);

  return {
    select,
    destroy() {
      cancelAnimationFrame(anim);
      ro.disconnect();
      host.removeEventListener('pointerleave', onLeave);
      host.innerHTML = '';
      views.remove();
      host.classList.remove('wm', 'is-zoomed', 'is-close', 'is-active', 'is-dragging');
    },
  };
}
