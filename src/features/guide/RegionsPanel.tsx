import { useEffect, useRef, useState } from 'react';
import { regions } from '../../content';
import type { Region, TasteVector } from '../../content/types';
import { cx } from '../../components/ui';
import { mountWorldMap, type WorldMapHandle } from '../../art/worldMap';
import { imageFor } from '../../content/images';
import { KeyPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import {
  noteIconSvg, journey, journeyIcon, lerpPoints, miniCard, pointsAttr, processInfo, radarPoints, tasteAxes,
} from './lib/origin';
import './guide.css';
import './origin.css';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Görünür olunca bir kez `true` olur (animasyonları tetiklemek için). */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { setInView(true); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);
  return [ref, inView] as const;
}

export function RegionsPanel() {
  const [selected, setSelected] = useState<string>(regions[0].id);
  const region = regions.find((r) => r.id === selected) ?? regions[0];

  const goTo = (id: string) => {
    setSelected(id);
    const card = document.getElementById('bolge-detay');
    if (!card) return;
    card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  };

  return (
    <div className="origin flex flex-col gap-gutter-lg">
      <Journey />

      <section aria-labelledby="harita-h" className="flex flex-col gap-gutter-sm">
        <span className="cap text-accent">Kahve kuşağı</span>
        <h2 id="harita-h" className="font-display text-[30px] leading-[1.05] text-on-surface">Nereden geliyor?</h2>
        <p className="text-[15px] leading-[1.6] text-text-2">
          Renkli bir ülkeye dokun: tadını ve fincanına gelen yolu gör.
        </p>
        <WorldMap selected={selected} onSelect={setSelected} onMore={goTo} />
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Bölge seç">
          {regions.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={r.id === selected}
              onClick={(e) => { setSelected(r.id); e.currentTarget.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); }}
              className={cx('shrink-0 rounded-full border px-4 py-2 text-[14px] transition duration-state-change',
                r.id === selected ? 'border-accent bg-accent text-on-ivory' : 'border-line text-text-2')}>
              {r.name}
            </button>
          ))}
        </div>
      </section>

      <RegionDetail region={region} />
    </div>
  );
}

/* ---------- Oynanabilir dünya haritası (ortak vanilla modül) ---------- */
function WorldMap({ selected, onSelect, onMore }: { selected: string; onSelect: (id: string) => void; onMore: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<WorldMapHandle | null>(null);
  const cb = useRef(onSelect);
  cb.current = onSelect;
  const moreCb = useRef(onMore);
  moreCb.current = onMore;
  const first = useRef(selected);
  useEffect(() => {
    let alive = true;
    const el = host.current!;
    const onClick = (e: MouseEvent) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-card-more]');
      if (b) moreCb.current(b.dataset.cardMore!);
    };
    el.addEventListener('click', onClick);
    void mountWorldMap(el, {
      regions, selected: first.current, onSelect: (id) => cb.current(id),
      card: (id) => { const r = regions.find((x) => x.id === id); return r ? miniCard(r) : ''; },
    }).then((m) => {
      if (alive) handle.current = m; else m.destroy();
    });
    return () => { alive = false; el.removeEventListener('click', onClick); handle.current?.destroy(); handle.current = null; };
  }, []);
  const last = useRef(selected);
  useEffect(() => {
    if (last.current === selected) return;
    last.current = selected;
    handle.current?.select(selected, true);
  }, [selected]);
  // Kıta şeridi haritanın kardeşi olarak eklenir: React'in yönetmediği bir sarmalayıcıda kalsın.
  return <div className="-mx-gutter-md"><div ref={host} className="world-map h-[min(58vh,480px)]" /></div>;
}

/* ---------- Kirazdan fincana ---------- */
function Journey() {
  const [ref, inView] = useInView<HTMLElement>();
  return (
    <section ref={ref} aria-labelledby="yolculuk-h" className={cx('flex flex-col gap-gutter-sm', inView && 'is-in')}>
      <span className="cap text-accent">Kahve nedir?</span>
      <h2 id="yolculuk-h" className="font-display text-[30px] leading-[1.05] text-on-surface">Kirazdan fincana</h2>
      <ol className="-mx-gutter-md flex snap-x snap-mandatory gap-3 overflow-x-auto px-gutter-md pb-2 [scrollbar-width:none]">
        {journey.map((s, i) => (
          <li key={s.id} className="o-stop flex w-[220px] shrink-0 snap-start flex-col gap-2 rounded-[22px] bg-raised p-4" style={{ ['--i' as string]: i }}>
            <span className="o-stop__art block h-[92px] w-[92px] rounded-[18px] bg-raised-2 p-2" dangerouslySetInnerHTML={{ __html: journeyIcon(s.id) }} />
            <span className="cap text-muted">{s.kicker}</span>
            <h3 className="font-display text-[20px] leading-[1.15] text-on-surface">{s.title}</h3>
            <p className="text-[14px] leading-[1.55] text-text-2">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- Tat pusulası: seçilen bölgeye göre biçim değiştiren radar ---------- */
const R = 40;
function useMorphingRadar(profile: TasteVector) {
  const target = radarPoints(profile, R);
  const [pts, setPts] = useState(target);
  const cur = useRef(pts);
  const key = tasteAxes.map((a) => profile[a.key]).join();
  useEffect(() => {
    const to = radarPoints(profile, R);
    if (prefersReducedMotion()) { cur.current = to; setPts(to); return; }
    const from = cur.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 650);
      const e = 1 - Math.pow(1 - t, 3);
      const p = lerpPoints(from, to, e);
      cur.current = p;
      setPts(p);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return pts;
}

export function Radar({ profile, className }: { profile: TasteVector; className?: string }) {
  const pts = useMorphingRadar(profile);
  const lab: [number, number, 'middle' | 'start' | 'end'][] = [[0, -R - 7, 'middle'], [R + 5, 2, 'start'], [0, R + 11, 'middle'], [-R - 5, 2, 'end']];
  const desc = tasteAxes.map((a) => `${a.label} ${profile[a.key]}/5`).join(', ');
  return (
    <svg viewBox="-75 -55 150 112" className={cx('o-radar', className)} role="img" aria-label={`Tat profili: ${desc}`}>
      {[1, 2, 3, 4, 5].map((l) => (
        <polygon key={l} className="o-radar__grid" points={pointsAttr(radarPoints({ acidity: l, body: l, sweetness: l, bitterness: l }, R))} />
      ))}
      <path className="o-radar__axis" d={`M0 ${-R}V${R}M${-R} 0H${R}`} />
      <polygon className="o-radar__shape" points={pointsAttr(pts)} />
      {pts.map(([x, y], i) => <circle key={i} className="o-radar__dot" cx={x} cy={y} r={2.2} />)}
      {tasteAxes.map((a, i) => (
        <text key={a.key} className="o-radar__label" x={lab[i][0]} y={lab[i][1]} textAnchor={lab[i][2]}>{a.label}</text>
      ))}
    </svg>
  );
}

/* ---------- Seçili bölge: tek, kısa kart (uzun liste yerine) ---------- */
function RegionDetail({ region }: { region: Region }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [region.id]);
  const photo = imageFor(`region:${region.id}` as ImageKey);
  return (
    <section id="bolge-detay" tabIndex={-1} aria-live="polite" aria-labelledby="bolge-detay-h"
      className="flex scroll-mt-gutter-md flex-col gap-gutter-md rounded-[28px] bg-raised p-gutter-md outline-none">
      <div key={region.id} className="o-swap flex flex-col gap-gutter-md">
        <header className="flex items-start gap-gutter-md">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="cap text-accent">{region.continent}</span>
            <h3 id="bolge-detay-h" className="font-display text-[32px] leading-[1] text-on-surface">{region.name}</h3>
          </div>
          {photo && <KeyPhoto k={`region:${region.id}` as ImageKey} alt="" ratio="1/1" className="w-20 shrink-0 rounded-[18px]" />}
        </header>
        <p className="text-[15px] leading-[1.55] text-text-2">{region.summary}</p>
        <div className="flex items-center gap-gutter-md">
          <Radar profile={region.profile} className="w-[46%] max-w-[180px] shrink-0" />
          <ul className="o-notes is-live flex-1">
            {region.typicalNotes.map((n, i) => (
              <li key={n} className="o-note" style={{ ['--i' as string]: i }}><b aria-hidden="true" dangerouslySetInnerHTML={{ __html: noteIconSvg(n) }} />{n}</li>
            ))}
          </ul>
        </div>
        {open ? (
          <>
            <div className="flex flex-col gap-2">
              <span className="cap text-muted">Nasıl işlenir?</span>
              <ul className="o-proc">
                {region.processes.map((p) => (
                  <li key={p}><b>{p}</b>{processInfo[p] && <span>{processInfo[p]}</span>}</li>
                ))}
              </ul>
            </div>
            {region.funFact && (
              <aside className="border-l border-accent pl-gutter-md">
                <span className="cap block pb-1 text-accent">Biliyor muydun?</span>
                <p className="text-[15px] leading-[1.5] text-on-surface">{region.funFact}</p>
              </aside>
            )}
          </>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="self-start text-[14px] font-medium text-accent underline underline-offset-4">
            İşlenişi ve ilginç bilgi ↓
          </button>
        )}
      </div>
    </section>
  );
}

export function TasteBars({ profile }: { profile: TasteVector }) {
  return (
    <dl className="o-bars">
      {tasteAxes.map(({ key, label }, i) => {
        const v = Math.max(0, Math.min(5, Math.round(profile[key])));
        return (
          <div key={key} className="contents">
            <dt>{label}</dt>
            <dd className="o-bar" role="img" aria-label={`${label}: ${v}/5`}>
              <i style={{ ['--v' as string]: v / 5, ['--i' as string]: i }} />
            </dd>
            <dd className="o-val" aria-hidden="true">{v}/5</dd>
          </div>
        );
      })}
    </dl>
  );
}
