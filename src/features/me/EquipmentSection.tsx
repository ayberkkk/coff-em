import { cx } from '../../components/ui';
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

/** Ekipman seçimi (başlık dıştaki satırda: labelId). */
export function EquipmentSection({ labelId = 'me-equipment' }: { labelId?: string }) {
  const owned = useEquipment();

  function toggle(eq: OwnedEquipment) {
    if (!owned) return;
    const next = owned.includes(eq) ? owned.filter((e) => e !== eq) : [...owned, eq];
    // Sabit sırada sakla (önerilerde ve ana sayfada tutarlı görünsün)
    void saveEquipment(OWNED_EQUIPMENT.map((o) => o.value).filter((v) => next.includes(v)));
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <p className="text-[14px] leading-[21px] text-text-2">Elindekileri seç; önerilerde hazır gelsin.</p>
      <ul className="grid grid-cols-3 gap-gutter-sm" aria-labelledby={labelId}>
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
                  'press relative flex w-full flex-col items-center justify-center gap-2 rounded-[20px] border px-1 pb-3 pt-3 text-center',
                  on ? 'border-accent bg-accent-soft' : 'border-hairline hover:border-line',
                )}
              >
                {on && (
                  <span aria-hidden="true" className="absolute right-2 top-2 z-10 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-on-accent">
                    <Icon name="check" className="text-[13px]" />
                  </span>
                )}
                <KeyPhoto k={`equipment:${o.value}`} alt="" ratio="1/1"
                  className={cx('w-16 rounded-full border transition duration-state-change', on ? 'border-accent' : 'border-line opacity-60 saturate-50')} />
                <span className={cx('text-[13px] leading-tight', on ? 'text-on-surface' : 'text-text-2')}>{o.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
