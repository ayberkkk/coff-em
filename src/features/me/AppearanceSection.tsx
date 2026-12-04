import { Card, cx } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import { useThemePref, type ThemePref } from '../../lib/theme';

const OPTIONS: { value: ThemePref; label: string; icon: IconName }[] = [
  { value: 'dark', label: 'Koyu', icon: 'dark_mode' },
  { value: 'light', label: 'Açık', icon: 'light_mode' },
  { value: 'system', label: 'Sistem', icon: 'devices' },
];

/** Görünüm: koyu (varsayılan) / açık / sistem — yalnızca bu cihazda saklanır. */
export function AppearanceSection() {
  const [pref, setPref] = useThemePref();
  return (
    <Card as="section" className="flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-0.5">
        <span className="kicker">Bu cihazda</span>
        <h2 id="gorunum-h" className="font-display text-[24px] font-semibold italic leading-7 text-primary">Görünüm</h2>
      </div>
      <div role="radiogroup" aria-labelledby="gorunum-h" className="grid grid-cols-3 gap-gutter-sm">
        {OPTIONS.map((o) => {
          const on = pref === o.value;
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => setPref(o.value)}
              className={cx(
                'press flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 font-label text-label-lg font-semibold',
                on ? 'chip-on border-action-line bg-action text-on-action shadow-[3px_3px_0_var(--color-pop-shadow)]'
                  : 'border-outline text-primary hover:border-primary',
              )}>
              <Icon name={o.icon} filled={on} className="text-2xl" />
              {o.label}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
