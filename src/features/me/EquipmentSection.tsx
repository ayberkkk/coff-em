import { Card, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { KeyPhoto } from '../../components/Photo';
import { saveEquipment, useEquipment, type OwnedEquipment } from '../../hooks/useBeans';

export const OWNED_EQUIPMENT: { value: OwnedEquipment; label: string }[] = [
  { value: 'cezve', label: 'Cezve' },
  { value: 'v60', label: 'V60' },
  { value: 'frenchpress', label: 'French press' },
  { value: 'moka', label: 'Moka pot' },
  { value: 'aeropress', label: 'Aeropress' },
  { value: 'espresso', label: 'Espresso makinesi' },
];

export function EquipmentSection() {
  const owned = useEquipment();

  function toggle(eq: OwnedEquipment) {
    if (!owned) return;
    const next = owned.includes(eq) ? owned.filter((e) => e !== eq) : [...owned, eq];
    // Sabit sırada sakla (önerilerde ve ana sayfada tutarlı görünsün)
    void saveEquipment(OWNED_EQUIPMENT.map((o) => o.value).filter((v) => next.includes(v)));
  }

  return (
    <Card as="section" className="flex flex-col gap-gutter-md" >
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 id="me-equipment" className="font-display text-[24px] font-semibold italic leading-7 text-primary">Ekipmanlarım</h2>
          <p className="font-body text-body-md text-on-surface-variant">Elindekileri seç; önerilerde hazır gelsin.</p>
        </div>
        {owned && owned.length > 0 && (
          <span className="shrink-0 rounded-full bg-secondary-container px-gutter-sm py-gutter-xs font-mono text-mono-sm tabular-nums text-on-secondary-container">
            {owned.length}/{OWNED_EQUIPMENT.length}
          </span>
        )}
      </div>
      <ul className="grid grid-cols-3 gap-gutter-sm" aria-labelledby="me-equipment">
        {OWNED_EQUIPMENT.map((o) => {
          const on = !!owned?.includes(o.value);
          return (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={on}
                disabled={!owned}
                onClick={() => toggle(o.value)}
                className={cx(
                  'press relative flex w-full flex-col items-center justify-center gap-gutter-xs rounded-lg border-2 px-gutter-xs pb-gutter-sm pt-gutter-xs text-center font-semibold',
                  on
                    ? 'chip-on border-action-line bg-action text-on-action shadow-[3px_3px_0_var(--color-pop-shadow)]'
                    : 'border-outline-variant text-on-surface-variant hover:border-outline',
                )}
              >
                {on && (
                  <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-action-line bg-ink text-crema">
                    <Icon name="check" className="text-sm" />
                  </span>
                )}
                <KeyPhoto k={`equipment:${o.value}`} alt="" ratio="1/1"
                  className={cx('w-[68px] rounded-full border-2 border-sticker-line transition duration-state-change', !on && 'opacity-60 saturate-50')} />
                <span className={cx('font-label text-label-sm leading-tight', on ? 'font-semibold text-primary' : 'text-primary')}>{o.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
