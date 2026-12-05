import { BREWERS, PANTRY_GROUPS, type PantryItem } from '../../content/pantry';
import { recipes } from '../../content';
import type { Equipment } from '../../content/types';
import { ButtonLink } from '../../components/ui';
import { saveEquipment, savePantry, useEquipment, usePantry, type OwnedEquipment } from '../../hooks/useBeans';
import { BrewerChips } from './BrewerChips';
import { makeableRecipes } from './kitchen';
import './kitchen.css';
import { LineIcon } from '../../components/LineIcon';

/** Ben → Mutfağım: malzemeleri yerinde aç/kapa; kaç tarifin açıldığını göster. */
export function PantrySection() {
  const pantry = usePantry();
  const owned = useEquipment();
  if (pantry === undefined || owned === undefined) return null;

  if (pantry === null) {
    return (
      <div className="flex flex-col gap-gutter-sm">
        <p className="text-[14px] leading-[21px] text-text-2">Evde neler olduğunu söyle; sana yalnızca gerçekten yapabileceğin kahveleri önerelim.</p>
        <ButtonLink to="/mutfak" state={{ from: '/ben' }} arrow block>Mutfağımı anlat</ButtonLink>
      </div>
    );
  }

  const equipment: Equipment[] = owned.length ? owned : ['none'];
  const count = makeableRecipes(recipes, equipment, pantry).length;
  const toggleBrewer = (v: OwnedEquipment) =>
    void saveEquipment(BREWERS.map((b) => b.value).filter((b) => (b === v ? !owned.includes(v) : owned.includes(b))));
  const toggle = (v: PantryItem) => void savePantry(pantry.includes(v) ? pantry.filter((p) => p !== v) : [...pantry, v]);

  return (
    <div className="flex flex-col gap-gutter-md">
      <p className="text-[14px] leading-[21px] text-text-2">
        Elindekilerle <b className="text-on-surface tabular-nums">{count}</b> tarif yapabilirsin. Öneriler buna göre gelir.
      </p>
      {PANTRY_GROUPS.map((g) => (
        <fieldset key={g.id} className="kt-group">
          <legend className="cap text-muted">{g.title}</legend>
          <div className="kt-chips">
            {g.id === 'alet' && <BrewerChips small selected={owned} onToggle={toggleBrewer} />}
            {g.items.map((it) => (
              <button key={it.value} type="button" aria-pressed={pantry.includes(it.value)} onClick={() => toggle(it.value)} className="kt-chip kt-chip--sm press">
                <LineIcon name={it.icon} className="kt-chip__emoji" />
                <span className="kt-chip__label">{it.label}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
