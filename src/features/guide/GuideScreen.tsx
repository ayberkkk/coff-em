import { Link, useSearchParams } from 'react-router';
import { recipes } from '../../content';
import type { Equipment, Recipe } from '../../content/types';
import { SectionHeader, Tabs, cx } from '../../components/ui';
import { RecipeHero } from './RecipeArt';
import { Shelf } from '../../components/Shelf';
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
    <div className="flex flex-col gap-gutter-xl pt-10 pb-gutter-md">
      <header className="flex flex-col gap-3">
        <span className="cap text-accent">Demle · Öğren · Keşfet</span>
        <h1 className="font-display text-[54px] leading-[0.92] tracking-[-0.01em] text-on-surface">
          Rehber, <em>adım adım.</em>
        </h1>
      </header>
      <div aria-label="Rehber bölümleri">
        <Tabs value={tab} onChange={selectTab} items={tabs} />
      </div>
      <section role="tabpanel" aria-label={tabs.find((t) => t.value === tab)!.label} className="flex flex-col gap-gutter-lg">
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

  const options: { value: Equipment | null; label: string; count: number }[] = [
    { value: null, label: 'Hepsi', count: recipes.length },
    ...availableEquipment.map((e) => ({
      value: e, label: equipmentLabels[e], count: recipes.filter((r) => r.equipment === e).length,
    })),
  ];

  return (
    <>
      {/* Kaydırılan ekipman çipleri: dokun/sürükle/tekerlek/oklar; seçiliye tekrar dokun → Hepsi */}
      <div className="-mx-page-margin flex flex-col">
        <h2 id="ekipman-h" className="sr-only">Ekipmanını seç</h2>
        <Shelf label="Ekipman filtresi" trackClassName="!gap-2 !px-page-margin !py-1 [scroll-padding-inline:var(--spacing-page-margin)]">
          {options.map((o) => {
            const on = eq === o.value;
            return (
              <li key={o.label}>
                <button type="button" aria-pressed={on} onClick={() => setEq(on && o.value ? null : o.value)}
                  aria-label={`${o.label}: ${o.count} tarif`}
                  className={cx('press inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-[18px] text-[14px] font-medium transition-colors duration-state-change',
                    on ? 'border-accent bg-accent-soft text-on-surface' : 'border-line text-text-2 hover:border-muted hover:text-on-surface')}>
                  {o.label}
                  <span className={cx('text-[12px] tabular-nums', on ? 'text-accent' : 'text-muted')}>{o.count}</span>
                </button>
              </li>
            );
          })}
        </Shelf>
      </div>
      <SectionHeader as="h2"
        title={eq ? <>{equipmentLabels[eq]} <em>tarifleri</em></> : <>Bütün <em>tarifler</em></>}
        right={<span aria-live="polite">{list.length} tarif</span>} />
      <ul className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-xl lg:grid-cols-4 lg:gap-x-6">
        {list.map((r) => (
          <li key={r.id}>
            <RecipeCard recipe={r} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** Editoryal tarif kartı: büyük yuvarlak fotoğraf (3:4), serif ad, soluk künye. */
export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const wait = recipeLongWait(recipe);
  return (
    <Link to={`/rehber/tarif/${recipe.id}`} className="group flex h-full flex-col gap-3">
      <RecipeHero recipe={recipe} className="aspect-[3/4] w-full rounded-[22px] transition-opacity duration-state-change group-hover:opacity-90" />
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-[22px] leading-[1.05] text-on-surface group-hover:text-accent">{recipe.name}</h3>
        <span className="text-[12px] text-muted">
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
        <span key={i} className={cx('h-1 w-4 rounded-full', i <= level ? 'bg-accent' : 'bg-hairline')} />
      ))}
    </span>
  );
}
