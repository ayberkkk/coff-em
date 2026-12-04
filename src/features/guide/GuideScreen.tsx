import { Link, useSearchParams } from 'react-router';
import { recipes } from '../../content';
import type { Equipment, Recipe } from '../../content/types';
import { Tabs, cx } from '../../components/ui';
import { RecipeHero } from './RecipeArt';
import { KeyPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import { Shelf } from '../../components/Shelf';
import { Icon } from '../../components/Icon';
import { GlossaryPanel } from './GlossaryPanel';
import { RegionsPanel } from './RegionsPanel';
import { difficultyLabels, equipmentLabels, equipmentOrder, recipeLongWait } from './lib/recipeMeta';

type Tab = 'tarifler' | 'sozluk' | 'bolgeler';
const tabs: { value: Tab; label: string }[] = [
  { value: 'tarifler', label: 'Tarifler' },
  { value: 'sozluk', label: 'Sözlük' },
  { value: 'bolgeler', label: 'Bölgeler' },
];
const isTab = (v: string | null): v is Tab => tabs.some((t) => t.value === v);

export function GuideScreen() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = isTab(raw) ? raw : 'tarifler';

  const selectTab = (v: Tab) => setParams({ tab: v }, { replace: true });

  return (
    <div className="flex flex-col gap-gutter-lg py-gutter-md animate-surface-enter">
      <div className="flex flex-col gap-gutter-xs pt-gutter-sm">
        <span className="kicker">Demle · Öğren · Keşfet</span>
        <h1 className="zine-title">Kahve <em>rehberi</em></h1>
      </div>
      <div aria-label="Rehber bölümleri">
        <Tabs value={tab} onChange={selectTab} items={tabs} />
      </div>
      <section role="tabpanel" aria-label={tabs.find((t) => t.value === tab)!.label} className="flex flex-col gap-gutter-md">
        {tab === 'tarifler' && <RecipesPanel />}
        {tab === 'sozluk' && <GlossaryPanel />}
        {tab === 'bolgeler' && <RegionsPanel />}
      </section>
    </div>
  );
}

const availableEquipment = equipmentOrder.filter((e) => recipes.some((r) => r.equipment === e));

function RecipesPanel() {
  const [params, setParams] = useSearchParams();
  const rawEq = params.get('ekipman');
  const eq = availableEquipment.find((e) => e === rawEq) ?? null;
  const list = eq ? recipes.filter((r) => r.equipment === eq) : recipes;

  const setEq = (e: Equipment | null) =>
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set('tab', 'tarifler');
      if (e) next.set('ekipman', e);
      else next.delete('ekipman');
      return next;
    }, { replace: true });

  const options: { value: Equipment | null; label: string; count: number; scene: ImageKey }[] = [
    { value: null, label: 'Hepsi', count: recipes.length, scene: 'equipment:kettle' },
    ...availableEquipment.map((e) => ({
      value: e, label: equipmentLabels[e], count: recipes.filter((r) => r.equipment === e).length, scene: `equipment:${e}` as ImageKey,
    })),
  ];

  return (
    <>
      {/* Kaydırılan ekipman kartları: dokun/sürükle/tekerlek/oklar; seçiliye tekrar dokun → Hepsi */}
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex min-h-11 items-center justify-between gap-gutter-sm">
          <span id="ekipman-h" className="kicker">Ekipmanını seç</span>
          {eq && (
            <button type="button" onClick={() => setEq(null)}
              className="press inline-flex min-h-11 items-center gap-1 rounded-full border-2 border-outline px-gutter-sm font-label text-label-sm font-bold text-primary hover:border-primary">
              <Icon name="close" className="text-base" /> Filtreyi kaldır
            </button>
          )}
        </div>
        <Shelf label="Ekipman filtresi" className="-mx-gutter-xs">
          {options.map((o) => {
            const on = eq === o.value;
            return (
              <li key={o.label}>
                <button type="button" aria-pressed={on} onClick={() => setEq(on && o.value ? null : o.value)}
                  aria-label={`${o.label}: ${o.count} tarif`}
                  className="shelf-card press">
                  <KeyPhoto k={o.scene} alt="" ratio="1/1" className="shelf-card-photo" />
                  <span className="shelf-card-label">{o.label}</span>
                  <span className="shelf-card-count tabular-nums">{o.count} tarif</span>
                </button>
              </li>
            );
          })}
        </Shelf>
      </div>
      <p className="spec-line flex items-center gap-gutter-sm after:h-0.5 after:flex-1 after:rounded-full after:bg-outline-variant" aria-live="polite">
        {list.length} tarif{eq ? ` · ${equipmentLabels[eq]}` : ''}
      </p>
      <ul className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-lg">
        {list.map((r, i) => (
          <li key={r.id}>
            <RecipeCard recipe={r} tilt={i % 2 === 0 ? 'tilt-l' : 'tilt-r'} />
          </li>
        ))}
      </ul>
    </>
  );
}

function RecipeCard({ recipe, tilt }: { recipe: Recipe; tilt?: string }) {
  const wait = recipeLongWait(recipe);
  return (
    <Link to={`/rehber/tarif/${recipe.id}`} className="group flex h-full flex-col gap-gutter-sm">
      <RecipeHero recipe={recipe} className={cx('frame aspect-[4/5] w-full rounded-lg transition duration-state-change group-hover:rotate-0', tilt)} />
      <div className="flex flex-col gap-0.5">
        <h2 className="font-display text-[20px] font-semibold italic leading-6 text-primary group-hover:text-hl">{recipe.name}</h2>
        <span className="spec-line">
          {equipmentLabels[recipe.equipment]} · {wait ?? `${recipe.totalMinutes} dk`} · {difficultyLabels[recipe.difficulty]}
        </span>
      </div>
    </Link>
  );
}

export function DifficultyDots({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`Zorluk ${level}/3 — ${difficultyLabels[level]}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cx('h-1.5 w-4 rounded-full', i <= level ? 'bg-crema' : 'bg-outline-variant')} />
      ))}
    </span>
  );
}
