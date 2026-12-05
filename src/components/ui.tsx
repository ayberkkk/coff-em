// Tasarım sistemindeki temel bileşenler — "Espresso Noir" (v2, sessiz lüks).
// API'ler fanzin dönemiyle geriye uyumlu; yeni seçenekler: variant 'accent' | 'outline', arrow, size, ScreenHeader.size/title(ReactNode).
import { Link, useNavigate, type LinkProps } from 'react-router';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Girdi kutusu sınıfı (input/select/textarea). */
export const inputCls = 'field';

export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'outline' | 'accent' | 'ghost' | 'danger';
type Variant = ButtonVariant;
const variants: Record<Variant, string> = {
  // ivory hap, espresso yazı (açık temada tersi)
  primary: 'bg-ivory text-on-ivory border-transparent hover:opacity-90',
  // yükseltilmiş yüzey + ince kenar
  secondary: 'bg-raised-2 text-on-surface border-hairline hover:border-line',
  // ince konturlu hap (1px #3A3029)
  tonal: 'bg-transparent text-on-surface border-line hover:border-muted',
  outline: 'bg-transparent text-on-surface border-line hover:border-muted',
  // krema dolgu
  accent: 'bg-accent text-on-accent border-transparent hover:bg-accent-hi',
  ghost: 'border-transparent text-on-surface underline-offset-4 hover:underline',
  danger: 'bg-transparent text-error border-error/60 hover:bg-error-container',
};
const sizes = {
  md: 'min-h-[56px] px-gutter-lg text-[15px]',
  sm: 'min-h-11 px-[18px] text-[14px]',
} as const;
// Hap butonlar: 56px, 1px kenar, gölgesiz; basınca .97 küçülür (.press).
const btnBase =
  'press inline-flex items-center justify-center gap-[10px] rounded-full border font-label font-semibold leading-none tracking-normal disabled:opacity-40 disabled:pointer-events-none';

type BtnExtra = {
  variant?: Variant;
  icon?: IconName;
  iconRight?: IconName;
  block?: boolean;
  /** Sağda koyu daire içinde ok (tasarımdaki "Sonraki ·" düğmesi). Metin sola yaslanır. */
  arrow?: boolean;
  size?: keyof typeof sizes;
};

function BtnInner({ icon, iconRight, arrow, children }: Pick<BtnExtra, 'icon' | 'iconRight' | 'arrow'> & { children?: ReactNode }) {
  return (
    <>
      {icon && <Icon name={icon} className="text-xl" />}
      {arrow ? <span className="min-w-0 flex-1 text-left">{children}</span> : children}
      {iconRight && <Icon name={iconRight} className="text-xl" />}
      {arrow && <ArrowDot />}
    </>
  );
}

/** Birincil düğmenin sağındaki koyu daire + ok. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span aria-hidden="true"
      className={cx('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-on-ivory text-ivory', className)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );
}

const btnCls = (variant: Variant, size: keyof typeof sizes, block?: boolean, arrow?: boolean, className?: string) =>
  cx(btnBase, variants[variant], sizes[size], arrow && '!justify-between !pl-gutter-lg !pr-2', block && 'w-full', className);

export function Button({ variant = 'primary', size = 'md', icon, iconRight, block, arrow, className, children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & BtnExtra) {
  return (
    <button type="button" className={btnCls(variant, size, block, arrow, className)} {...rest}>
      <BtnInner icon={icon} iconRight={iconRight} arrow={arrow}>{children}</BtnInner>
    </button>
  );
}

export function ButtonLink({ variant = 'primary', size = 'md', icon, iconRight, block, arrow, className, children, ...rest }:
  LinkProps & BtnExtra) {
  return (
    <Link className={btnCls(variant, size, block, arrow, className)} {...rest}>
      <BtnInner icon={icon} iconRight={iconRight} arrow={arrow}>{children}</BtnInner>
    </Link>
  );
}

type IconBtnVariant = 'plain' | 'outline' | 'glass';
const iconBtnVariants: Record<IconBtnVariant, string> = {
  plain: 'text-on-surface hover:bg-on-surface/10',
  outline: 'border border-line text-on-surface hover:border-muted',
  glass: 'glass-chip',
};

/** Yuvarlak ikon düğmesi: 44px (size="lg" → 56px). Etiket hem aria-label hem title (ipucu). */
export function IconButton({ icon, label, variant = 'plain', size = 'md', className, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; variant?: IconBtnVariant; size?: 'md' | 'lg' }) {
  return (
    <button type="button" aria-label={label} title={label}
      className={cx('press inline-flex shrink-0 items-center justify-center rounded-full transition duration-state-change',
        size === 'lg' ? 'h-14 w-14' : 'h-11 w-11', iconBtnVariants[variant], className)} {...rest}>
      <Icon name={icon} className={size === 'lg' ? 'text-[22px]' : 'text-xl'} />
    </button>
  );
}

/** Yükseltilmiş yüzey kartı: 24px köşe, ince kenar, gölgesiz. */
export function Card({ className, children, as: As = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('rounded-[24px] border border-hairline bg-raised p-gutter-md', className)}>{children}</As>;
}

/** Hap çip: 40px (size="sm" → 36px). Seçili: krema kenar + %14 krema dolgu. */
export function Chip({ selected, onClick, children, icon, leading, className, size = 'md' }:
  { selected?: boolean; onClick?: () => void; children: ReactNode; icon?: IconName; leading?: ReactNode; className?: string; size?: 'sm' | 'md' }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={cx('press inline-flex items-center gap-1.5 rounded-full border font-label font-medium transition-colors duration-state-change',
        size === 'sm' ? 'min-h-9 px-[14px] text-[13px]' : 'min-h-10 px-4 text-[14px]',
        selected ? 'border-accent bg-accent-soft text-on-surface' : 'border-line bg-transparent text-on-surface-variant hover:border-muted hover:text-on-surface',
        className)}>
      {icon && <Icon name={icon} filled={selected} className="text-lg" />}
      {leading}
      {children}
    </button>
  );
}

/** Sekmeler: ince konturlu ray; seçili sekme hafif yükseltilmiş. */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return (
    <div role="tablist" className="grid gap-1 rounded-full border border-hairline bg-raised p-1" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((it) => {
        const on = value === it.value;
        return (
          <button key={it.value} role="tab" type="button" aria-selected={on} onClick={() => onChange(it.value)}
            className={cx('min-h-10 rounded-full font-label text-[14px] font-medium transition-colors duration-state-change',
              on ? 'bg-raised-3 text-on-surface shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-muted hover:text-on-surface')}>
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Ekran başlığı: geri düğmesi (konturlu daire) + .cap üst etiket + serif başlık.
 * title ReactNode olabilir: <>Tadı <em>nasıldı?</em></> → <em> italik krema.
 * size="lg": başlık geri satırının altında büyük serif (Ben ekranındaki gibi).
 */
export function ScreenHeader({ title, back = true, right, kicker, size = 'md' }:
  { title?: ReactNode; back?: boolean | string; right?: ReactNode; kicker?: ReactNode; size?: 'md' | 'lg' }) {
  const nav = useNavigate();
  const backBtn = back && (
    <IconButton icon="arrow_back" label="Geri" variant="outline"
      onClick={() => (typeof back === 'string' ? nav(back) : window.history.length > 1 ? nav(-1) : nav('/'))} />
  );
  if (size === 'lg') {
    return (
      <header className="flex flex-col gap-gutter-md pt-gutter-lg pb-gutter-sm">
        {(backBtn || right) && (
          <div className="flex items-center justify-between gap-gutter-sm">
            {backBtn || <span />}
            {right}
          </div>
        )}
        <div className="flex flex-col gap-2">
          {kicker && <span className="cap text-muted">{kicker}</span>}
          {title && <h1 className="font-display text-[44px] leading-[0.98] tracking-[-0.01em] text-on-surface text-balance">{title}</h1>}
        </div>
      </header>
    );
  }
  return (
    <header className="flex items-center gap-gutter-md pt-gutter-md pb-gutter-sm">
      {backBtn}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {kicker && <span className="cap text-muted">{kicker}</span>}
        {title && <h1 className="truncate font-display text-[28px] leading-[1.1] text-on-surface">{title}</h1>}
      </div>
      {right}
    </header>
  );
}

/** Bölüm başlığı: serif başlık + sağda küçük bağlantı/değer, altında ince çizgi (tasarımdaki "Ritüelin ……… Tümü"). */
export function SectionHeader({ title, right, as: As = 'h2', className }: { title: ReactNode; right?: ReactNode; as?: 'h2' | 'h3'; className?: string }) {
  return (
    <div className={cx('flex items-baseline justify-between gap-gutter-sm border-b border-hairline pb-3', className)}>
      <As className="font-display text-[28px] leading-[1.1] text-on-surface">{title}</As>
      {right && <span className="shrink-0 text-[13px] text-muted">{right}</span>}
    </div>
  );
}

export function Stars({ value, size = 'text-title-md' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex text-star" aria-label={`${value} / 5 yıldız`} role="img">
      {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" filled={i <= Math.round(value)} className={cx(size, i > Math.round(value) && 'opacity-40')} />)}
    </span>
  );
}

export function StarInput({ value, onChange, size = 'text-[44px]' }: { value: number; onChange: (v: 1 | 2 | 3 | 4 | 5) => void; size?: string }) {
  const labels = ['Hiç olmamış', 'Eh işte', 'Fena değil', 'Güzel', 'Bayıldım'];
  return (
    <div role="radiogroup" aria-label="Puan" className="flex justify-center gap-gutter-xs text-star">
      {([1, 2, 3, 4, 5] as const).map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} yıldız — ${labels[i - 1]}`}
          onClick={() => onChange(i)} className="transition duration-state-change active:scale-90">
          <Icon name="star" filled={i <= value} className={cx(size, i > value && 'opacity-40')} />
        </button>
      ))}
    </div>
  );
}

/**
 * 1–5 basamaklı seçici (tasarımdaki "pip" sırası: Asidite/Gövde…). Dolu basamaklar krema degrade.
 * label görünür başlık; valueLabel sağda serif krema değer ("Hafif").
 */
export function PipScale({ label, value, onChange, valueLabel, max = 5 }:
  { label: string; value: number; onChange: (v: number) => void; valueLabel?: ReactNode; max?: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[14px] text-on-surface">{label}</span>
        {valueLabel && <span className="font-display text-[20px] text-hl">{valueLabel}</span>}
      </div>
      <div role="radiogroup" aria-label={label} className="flex gap-1.5">
        {Array.from({ length: max }, (_, k) => k + 1).map((i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${label}: ${i} / ${max}`}
            onClick={() => onChange(i)}
            className={cx('press h-[30px] flex-1 rounded-[10px] border',
              i <= value ? 'border-accent bg-[linear-gradient(180deg,var(--color-accent),color-mix(in_srgb,var(--color-accent)_78%,#000))]' : 'border-hairline bg-transparent hover:border-line')} />
        ))}
      </div>
    </div>
  );
}

export { cx };
