import { BREWERS } from '../../content/pantry';
import { imageFor, type ImageKey } from '../../content/images';
import type { OwnedEquipment } from '../../hooks/useBeans';

/** "Mutfak aletleri" grubundaki demlikler: fotoğraflı çipler (ayar: Ekipmanlarım). */
export function BrewerChips({ selected, onToggle, small }: { selected: readonly OwnedEquipment[]; onToggle: (v: OwnedEquipment) => void; small?: boolean }) {
  return (
    <>
      {BREWERS.map((b) => (
        <button key={b.value} type="button" aria-pressed={selected.includes(b.value)} onClick={() => onToggle(b.value)}
          className={small ? 'kt-chip kt-chip--sm kt-chip--brew press' : 'kt-chip kt-chip--brew press'}>
          <span className="kt-chip__emoji kt-chip__photo" aria-hidden="true">
            <img src={imageFor(`equipment:${b.value}` as ImageKey)} alt="" loading="lazy" />
          </span>
          {small ? (
            <span className="kt-chip__label">{b.label}</span>
          ) : (
            <span className="kt-chip__text">
              <span className="kt-chip__label">{b.label}</span>
              <span className="kt-chip__hint">{b.hint}</span>
            </span>
          )}
        </button>
      ))}
    </>
  );
}
