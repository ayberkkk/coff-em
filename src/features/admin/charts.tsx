// Yönetim grafikleri: tek seri, tek renk (krema vurgu); düz SVG, üzerine gelince değer balonu.
// Renk paleti yok: her grafik tek bir ölçüyü gösterir, başlık seriyi adlandırır (efsane gerekmez).
import { useId, useState } from 'react';

const dayLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('tr', { day: 'numeric', month: 'short' });

/** Son 30 günün günlük sayıları: dikey çubuklar, ince taban çizgisi, yalnızca uç tarihler etiketli. */
export function DailyBars({ title, unit, data }: { title: string; unit: string; data: { day: string; value: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const tableId = useId();
  const W = 600;
  const H = 160;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = W / data.length;
  const bw = Math.max(2, step - 2); // çubuklar arasında 2px boşluk
  const total = data.reduce((s, d) => s + d.value, 0);
  const h = hover != null ? data[hover] : null;

  return (
    <figure className="flex flex-col gap-3" aria-describedby={tableId}>
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="cap text-muted">{title}</span>
        <span className="text-[13px] tabular-nums text-muted">30 günde <b className="font-semibold text-on-surface">{total}</b> {unit}</span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H + 1}`} className="block h-40 w-full" preserveAspectRatio="none" onMouseLeave={() => setHover(null)}>
          <line x1={0} x2={W} y1={H + 0.5} y2={H + 0.5} stroke="var(--color-line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {data.map((d, i) => {
            const bh = d.value === 0 ? 0 : Math.max(6, (d.value / max) * (H - 8));
            const x = i * step + 1;
            return (
              <g key={d.day}>
                {/* İsabet alanı: çubuğun tamamı kadar geniş, tam yükseklik */}
                <rect x={i * step} y={0} width={step} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
                {bh > 0 && (
                  <path
                    d={`M${x},${H} v${-(bh - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${bh - 4} z`}
                    fill="var(--color-accent)"
                    opacity={hover == null || hover === i ? 1 : 0.45}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
        </svg>
        {h && hover != null && (
          <div role="status"
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-[10px] border border-line bg-raised-3 px-2.5 py-1.5 text-[12px] text-on-surface shadow-lg"
            style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}>
            <span className="text-muted">{dayLabel(h.day)}</span> · <b className="tabular-nums">{h.value}</b> {unit}
          </div>
        )}
      </div>
      <div className="flex justify-between text-[11px] tabular-nums text-muted" aria-hidden>
        <span>{data[0] && dayLabel(data[0].day)}</span>
        <span>{data.at(-1) && dayLabel(data.at(-1)!.day)}</span>
      </div>
      <table id={tableId} className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>Gün</th><th>{unit}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

/** Sıralı liste: ad + yatay çubuk + sayı. En büyük değer tam genişlik. */
export function RankBars({ title, rows, empty }: { title: string; rows: { label: string; value: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <h3 className="cap text-muted">{title}</h3>
      {rows.length === 0 ? <p className="text-[13px] text-muted">{empty}</p> : (
        <ol className="flex flex-col gap-2.5">
          {rows.map((r) => (
            <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
              <span className="truncate text-[14px] text-on-surface">{r.label}</span>
              <span className="text-[13px] tabular-nums text-muted">{r.value}</span>
              <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-on-surface/10" aria-hidden>
                <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.value / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
