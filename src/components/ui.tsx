// Tasarım sistemindeki temel bileşenler (stitch components: button, card, chip, tabs).
import { Link, useNavigate, type LinkProps } from 'react-router';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'tonal' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-action text-on-action border-action-line shadow-[3px_3px_0_var(--color-pop-shadow)]',
  secondary: 'bg-surface-container-lowest text-primary border-sticker-line shadow-[3px_3px_0_var(--color-hard-shadow)]',
  tonal: 'bg-surface-container-high text-primary border-outline shadow-[3px_3px_0_var(--color-hard-shadow)] hover:border-primary',
  ghost: 'border-transparent text-primary underline-offset-4 hover:underline active:!translate-x-0 active:!translate-y-0',
  danger: 'bg-error-container text-on-error-container border-error shadow-[3px_3px_0_var(--color-hard-shadow)]',
};
// Tombul hap butonlar: 2.5px kenar, sert gölge, basınca aşağı iner (.press).
const btnBase =
  'press inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-lg rounded-full border-[2.5px] font-label text-label-lg font-bold tracking-[0.01em] disabled:opacity-40 disabled:pointer-events-none';

export function Button({ variant = 'primary', icon, iconRight, block, className, children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; iconRight?: IconName; block?: boolean }) {
  return (
    <button type="button" className={cx(btnBase, variants[variant], block && 'w-full', className)} {...rest}>
      {icon && <Icon name={icon} className="text-xl" />}
      {children}
      {iconRight && <Icon name={iconRight} className="text-xl" />}
    </button>
  );
}

export function ButtonLink({ variant = 'primary', icon, iconRight, block, className, children, ...rest }:
  LinkProps & { variant?: Variant; icon?: IconName; iconRight?: IconName; block?: boolean }) {
  return (
    <Link className={cx(btnBase, variants[variant], block && 'w-full', className)} {...rest}>
      {icon && <Icon name={icon} className="text-xl" />}
      {children}
      {iconRight && <Icon name={iconRight} className="text-xl" />}
    </Link>
  );
}

export function IconButton({ icon, label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button type="button" aria-label={label} title={label}
      className={cx('inline-flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-surface-container-high transition duration-state-change', className)} {...rest}>
      <Icon name={icon} className="text-2xl" />
    </button>
  );
}

export function Card({ className, children, as: As = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('slab bg-surface-container-lowest rounded-lg p-gutter-md', className)}>{children}</As>;
}

export function Chip({ selected, onClick, children, icon, leading, className }: { selected?: boolean; onClick?: () => void; children: ReactNode; icon?: IconName; leading?: ReactNode; className?: string }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={cx('press inline-flex items-center gap-gutter-xs min-h-11 px-gutter-md rounded-full border-2 font-label text-label-lg font-semibold',
        selected ? 'chip-on bg-action text-on-action border-action-line shadow-[3px_3px_0_var(--color-pop-shadow)]' : 'bg-transparent text-primary border-outline hover:border-primary', className)}>
      {icon && <Icon name={icon} filled={selected} className="text-lg" />}
      {leading}
      {children}
    </button>
  );
}

/** Sekmeler: koyu hap ray, seçili sekme krema ve hafif eğik. */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return (
    <div role="tablist" className="grid gap-1 rounded-full border-2 border-outline-variant bg-surface-container-lowest p-1" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((it) => {
        const on = value === it.value;
        return (
          <button key={it.value} role="tab" type="button" aria-selected={on} onClick={() => onChange(it.value)}
            className={cx('min-h-11 rounded-full border-2 font-label text-label-lg font-semibold transition duration-state-change',
              on ? 'chip-on border-action-line bg-action text-on-action shadow-[2px_2px_0_var(--color-pop-shadow)]' : 'border-transparent text-on-surface-variant hover:text-primary')}>
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
/** Geri oklu ekran başlığı. */
export function ScreenHeader({ title, back = true, right, kicker }: { title?: string; back?: boolean | string; right?: ReactNode; kicker?: string }) {
  const nav = useNavigate();
  return (
    <header className="flex items-center gap-gutter-sm pt-gutter-md pb-gutter-sm">
      {back && (
        <IconButton icon="arrow_back" label="Geri" className="-ml-gutter-xs -rotate-3 border-2 border-sticker-line bg-surface-container-lowest shadow-[2px_2px_0_var(--color-hard-shadow)]"
          onClick={() => (typeof back === 'string' ? nav(back) : window.history.length > 1 ? nav(-1) : nav('/'))} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {kicker && <span className="kicker">{kicker}</span>}
        {title && <h1 className="truncate font-headline text-headline-md font-semibold italic text-primary">{title}</h1>}
      </div>
      {right}
    </header>
  );
}

export function Stars({ value, size = 'text-title-md' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex text-star" aria-label={`${value} / 5 yıldız`} role="img">
      {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" filled={i <= Math.round(value)} className={size} />)}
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
          <Icon name="star" filled={i <= value} className={size} />
        </button>
      ))}
    </div>
  );
}

export { cx };
