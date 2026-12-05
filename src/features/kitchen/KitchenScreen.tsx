import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { recipes } from '../../content';
import { PANTRY_GROUPS, type PantryItem } from '../../content/pantry';
import type { Equipment } from '../../content/types';
import { Button, IconButton } from '../../components/ui';
import { Photo, recipeHeroPhoto } from '../../components/Photo';
import { savePantry, saveEquipment, useEquipment, usePantry, type OwnedEquipment } from '../../hooks/useBeans';
import { EQUIPMENT_OPTIONS, EQUIPMENT_STORAGE_KEY } from '../suggest/labels';
import { OptionCard } from '../suggest/QuizScreen';
import { makeableRecipes, KITCHEN_LATER_KEY } from './kitchen';
import { BrewerChips } from './BrewerChips';
import '../suggest/quiz.css';
import './kitchen.css';
import { LineIcon } from '../../components/LineIcon';

const STEPS = 3;
const OWNED_ORDER: OwnedEquipment[] = ['cezve', 'v60', 'frenchpress', 'moka', 'aeropress', 'espresso'];

const EQ_OPTIONS = EQUIPMENT_OPTIONS.map((o) =>
  o.value === 'none' ? { ...o, label: 'Hiçbiri', hint: 'Kupa, kaşık, ocak yeter.' } : o,
);

/**
 * "Mutfağında ne var?" — demlik/makine ve evdeki malzemeler. İlk açılışta (hesap şart değil)
 * ve Ben → Mutfağım'dan açılır; öneriler ve tarif listesi buna göre süzülür.
 */
export function KitchenScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const savedEq = useEquipment();
  const savedPantry = usePantry();
  const firstTime = savedPantry === null;

  const [step, setStep] = useState(0);
  const [eq, setEq] = useState<OwnedEquipment[]>([]);
  const [noGear, setNoGear] = useState(false);
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current || savedEq === undefined || savedPantry === undefined) return;
    loaded.current = true;
    setEq(savedEq);
    setNoGear(savedPantry !== null && savedEq.length === 0);
    // İlk kez: en yaygın üçü hazır seçili gelsin
    setPantry(savedPantry ?? ['sut', 'seker', 'buz']);
  }, [savedEq, savedPantry]);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const equipment: Equipment[] = noGear || eq.length === 0 ? ['none'] : eq;
  const makeable = useMemo(() => makeableRecipes(recipes, equipment, pantry), [equipment.join(), pantry.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleEq = (v: Equipment) => {
    if (v === 'none') { setNoGear(true); setEq([]); return; }
    setNoGear(false);
    setEq((cur) => {
      const next = cur.includes(v as OwnedEquipment) ? cur.filter((e) => e !== v) : [...cur, v as OwnedEquipment];
      return OWNED_ORDER.filter((o) => next.includes(o));
    });
  };
  const togglePantry = (v: PantryItem) => setPantry((cur) => (cur.includes(v) ? cur.filter((p) => p !== v) : [...cur, v]));

  const save = async () => {
    await saveEquipment(eq);
    await savePantry(pantry);
    try {
      window.localStorage.setItem(EQUIPMENT_STORAGE_KEY, equipment.join(','));
    } catch { /* yoksa da olur */ }
    setStep(2);
  };

  const later = () => {
    try { window.sessionStorage.setItem(KITCHEN_LATER_KEY, '1'); } catch { /* yoksa da olur */ }
    navigate(from, { replace: true });
  };
  const back = () => (step > 0 ? setStep(step - 1) : firstTime ? later() : navigate(-1));
  const eqPicked = noGear || eq.length > 0;

  return (
    <div className="qz-screen kt-screen">
      <header className="qz-head">
        {step === 1 ? (
          <IconButton icon="arrow_back" label="Önceki adım" variant="outline" onClick={back} />
        ) : (
          <span className="h-11 w-11 shrink-0" aria-hidden="true" />
        )}
        <div className="qz-progress" role="progressbar" aria-label="İlerleme" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step + 1}>
          {Array.from({ length: STEPS }, (_, i) => <span key={i} className="qz-seg" data-on={i <= step || undefined} />)}
        </div>
        {step < 2 ? (
          firstTime ? (
            <button type="button" onClick={later} className="kt-later cap">Sonra</button>
          ) : (
            <IconButton icon="close" label="Kapat" variant="glass" onClick={() => navigate(-1)} />
          )
        ) : (
          <span className="h-11 w-11 shrink-0" aria-hidden="true" />
        )}
      </header>

      <div key={step} className="qz-enter flex flex-1 flex-col gap-gutter-lg">
        {step === 0 && (
          <>
            <Intro n={1} kicker="Mutfağın" headingRef={headingRef}
              title={<>Kahveyi neyle <em>yaparsın?</em></>}
              lead={firstTime
                ? 'Sana gerçekten evde yapabileceğin kahveleri önermek istiyoruz. Hiçbir şeyin yoksa sorun değil: kupa ve kaşıkla yapılan bir sürü tarif var.'
                : 'Birden fazla seçebilirsin.'} />
            <div className="qz-grid" role="group" aria-label="Ekipman">
              {EQ_OPTIONS.map((o) => (
                <OptionCard key={o.value} option={o} selected={o.value === 'none' ? noGear : eq.includes(o.value as OwnedEquipment)} onPick={() => toggleEq(o.value)} />
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <Intro n={2} kicker="Dolabın" headingRef={headingRef}
              title={<>Evde neler <em>var?</em></>}
              lead="Aklına gelenlere dokun. Sonra istediğin zaman Ben → Mutfağım'dan değiştirebilirsin." />
            {PANTRY_GROUPS.map((g) => (
              <fieldset key={g.id} className="kt-group">
                <legend className="cap text-muted">{g.title}</legend>
                <div className="kt-chips">
                  {g.id === 'alet' && <BrewerChips selected={eq} onToggle={(v) => toggleEq(v)} />}
                  {g.items.map((it) => {
                    const on = pantry.includes(it.value);
                    return (
                      <button key={it.value} type="button" aria-pressed={on} onClick={() => togglePantry(it.value)} className="kt-chip press">
                        <LineIcon name={it.icon} className="kt-chip__emoji" />
                        <span className="kt-chip__text">
                          <span className="kt-chip__label">{it.label}</span>
                          {it.hint && <span className="kt-chip__hint">{it.hint}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </>
        )}

        {step === 2 && (
          <>
            <Intro n={3} kicker="Hazır" headingRef={headingRef}
              title={makeable.length ? <>Bunları hemen <em>yapabilirsin.</em></> : <>Şimdilik <em>az ama</em> olur.</>}
              lead={makeable.length
                ? `Mutfağındakilerle ${makeable.length} tarif çıkıyor. Öneriler artık bunlardan gelecek.`
                : 'Bir paket hazır kahve ya da Türk kahvesi alırsan bir sürü tarif açılır. O zamana kadar sana kafeden alabileceklerini öneririz.'} />
            {makeable.length > 0 && (
              <ul className="kt-results" role="list">
                {makeable.slice(0, 12).map((r) => (
                  <li key={r.id}>
                    <Link to={`/rehber/tarif/${r.id}`} className="kt-result press">
                      <Photo src={recipeHeroPhoto(r.id)} alt="" ratio="1/1" className="kt-result__photo" />
                      <span className="kt-result__name">{r.name}</span>
                      <span className="kt-result__meta">{r.totalMinutes >= 60 ? 'Bir gece' : `${r.totalMinutes} dk`} · {r.difficulty === 1 ? 'Kolay' : r.difficulty === 2 ? 'Orta' : 'Usta işi'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="qz-bar">
        {step === 0 && (
          <Button onClick={() => setStep(1)} disabled={!eqPicked} arrow={eqPicked} block>
            {eqPicked ? 'Devam' : 'Birini seç (yoksa “Hiçbiri”)'}
          </Button>
        )}
        {step === 1 && (
          <Button onClick={() => void save()} arrow block>
            <span className="flex items-baseline gap-2">
              Kaydet
              <span className="cap text-on-ivory/60 tabular-nums">{makeable.length} tarif yapabilirsin</span>
            </span>
          </Button>
        )}
        {step === 2 && (
          <Button onClick={() => navigate(from === '/mutfak' ? '/' : from, { replace: true })} arrow block>
            {firstTime || from === '/' ? 'Başlayalım' : 'Tamam'}
          </Button>
        )}
      </div>
    </div>
  );
}

function Intro({ n, kicker, title, lead, headingRef }: { n: number; kicker: string; title: React.ReactNode; lead: string; headingRef: React.Ref<HTMLHeadingElement> }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-[14px]">
        <span aria-hidden="true" className="serif-outline text-[88px] leading-[0.75]">{String(n).padStart(2, '0')}</span>
        <span className="cap pb-1 text-muted tabular-nums">/ {String(STEPS).padStart(2, '0')} · {kicker}</span>
      </div>
      <h1 ref={headingRef} tabIndex={-1} className="qz-title">{title}</h1>
      <p className="text-[15px] leading-6 text-text-2">{lead}</p>
    </div>
  );
}
