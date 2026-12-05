import { cx } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import type { ThemePref } from '../../lib/theme';

export const THEME_OPTIONS: { value: ThemePref; label: string; icon: IconName }[] = [
  { value: 'dark', label: 'Koyu', icon: 'dark_mode' },
  { value: 'light', label: 'Açık', icon: 'light_mode' },
  { value: 'system', label: 'Sistem', icon: 'devices' },
];

/** Görünüm: koyu (varsayılan) / açık / sistem — yalnızca bu cihazda saklanır. Başlık dıştaki satırda (labelId). */
export function AppearanceSection({ pref, onChange, labelId }: { pref: ThemePref; onChange: (p: ThemePref) => void; labelId: string }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-3 gap-gutter-sm">
        {THEME_OPTIONS.map((o) => {
          const on = pref === o.value;
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
              className={cx(
                'press flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-[18px] border text-[14px] font-medium',
                on ? 'border-accent bg-accent-soft text-on-surface' : 'border-hairline text-text-2 hover:border-line',
              )}>
              <Icon name={o.icon} filled={on} className={cx('text-[22px]', on && 'text-accent')} />
              {o.label}
            </button>
          );
        })}
      </div>
      <p className="text-[13px] text-muted">Yalnızca bu cihazda saklanır.</p>
    </div>
  );
}
