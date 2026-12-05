import { useMemo, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { drinks, recipes } from '../../content';
import { recommend, type SuggestInput, type Suggestion } from '../../engine';
import { useEntries } from '../../hooks/useEntries';
import { usePantry } from '../../hooks/useBeans';
import { ButtonLink, IconButton, SectionHeader } from '../../components/ui';
import { parseSuggestQuery } from './query';
import { KeyPhoto, Photo, drinkPhoto, recipeHeroPhoto } from '../../components/Photo';
import { brewLink, durationLabel, equipmentLabel, logLink, primaryLink } from './links';
import './quiz.css';

export { logLink } from './links';

function situationNote(s: Suggestion, input: SuggestInput): string | undefined {
  if (s.relaxed === 'time' && s.recipe && input.time !== 'relaxed') {
    return `Seçtiğin ${input.time} dakikaya tam sığmıyor, yaklaşık ${s.recipe.totalMinutes} dk sürer.`;
  }
  if (s.relaxed === 'equipment') return 'Elindeki ekipmanla yapılamıyor; en yakın kafeden alabilirsin.';
  if (!s.recipe) return 'Ekipman yok, dert değil: bunu kafeden al, sonra nasıl olduğunu kaydet.';
  return undefined;
}

export function ResultScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const entries = useEntries();
  const search = params.toString();
  const input = useMemo(() => parseSuggestQuery(new URLSearchParams(search)), [search]);
  const pantry = usePantry();
  // Mutfak kayıtlıysa yalnızca malzemesi evde olan tarifler önerilir.
  const result = useMemo(
    () => (input && entries && pantry !== undefined ? recommend({ ...input, pantry }, { drinks, recipes, entries, now: new Date() }) : undefined),
    [input, entries, pantry],
  );

  if (!input) return <Navigate to="/oner" replace />;

  const backToQuiz = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/oner'));

  const top = (
    <header className="over-abs rs-top left-page-margin right-page-margin flex items-center justify-between">
      <IconButton icon="arrow_back" label="Sorulara dön" variant="glass" onClick={backToQuiz} />
      <Link to="/oner" className="press glass-chip cap inline-flex min-h-11 items-center rounded-full px-4">
        Tekrar seç
      </Link>
    </header>
  );

  return (
    <div className="flex flex-col gap-9 pb-gutter-lg">
      {result === undefined ? (
        <div aria-busy="true" aria-label="Öneri hazırlanıyor" className="rs-hero photo-fade animate-pulse">
          {top}
        </div>
      ) : result === null ? (
        <EmptyResult top={top} />
      ) : (
        <>
          <MainResult s={result.main} input={input} top={top} hint={result.hint} />

          {result.alternatives.length > 0 && (
            <section aria-label="Ya da bunlar" className="flex flex-col gap-gutter-md">
              <SectionHeader title={<>Ya da <em>bunlar</em></>} />
              <ul className="grid grid-cols-2 gap-3">
                {result.alternatives.slice(0, 2).map((s) => (
                  <li key={s.drink.id}>
                    <AltCard s={s} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ButtonLink to="/oner" variant="outline" block>
            Baştan sor
          </ButtonLink>
        </>
      )}
    </div>
  );
}

function MainResult({ s, input, top, hint }: { s: Suggestion; input: SuggestInput; top: ReactNode; hint?: string }) {
  const note = situationNote(s, input);
  const src = drinkPhoto(s.drink.id) ?? (s.recipe ? recipeHeroPhoto(s.recipe.id) : undefined);
  const brew = brewLink(s);
  return (
    <article aria-labelledby="rs-name" className="flex flex-col gap-gutter-lg">
      <div className="rs-hero photo-fade">
        <Photo src={src} alt={s.drink.name} ratio="none" priority label={s.drink.name} className="!absolute inset-0 h-full w-full" />
        {top}
        <div className="over-abs bottom-7 left-page-margin right-page-margin flex flex-col gap-[14px]">
          <span className="cap text-accent">Bugünün kahvesi · senin için</span>
          <h1 id="rs-name" className="rs-name font-display text-on-surface">
            {s.drink.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-2">
            <span>{durationLabel(s)}</span>
            <span aria-hidden="true" className="h-3 w-px bg-on-surface/25" />
            <span>{s.recipe ? (s.recipe.name !== s.drink.name ? s.recipe.name : equipmentLabel(s.recipe.equipment)) : 'Kafede'}</span>
            <span aria-hidden="true" className="h-3 w-px bg-on-surface/25" />
            <span className="tabular-nums">~{Math.round(s.drink.caffeineMg)} mg</span>
          </div>
        </div>
      </div>

      <p className="text-[15px] leading-6 text-text-2">{s.drink.description}</p>

      {s.reasons.length > 0 && (
        <section aria-labelledby="rs-why" className="flex flex-col gap-2">
          <h2 id="rs-why" className="cap text-muted">Neden bu?</h2>
          <ul className="hairline-list hairline-y">
            {s.reasons.map((r) => (
              <li key={r} className="flex items-start gap-3 py-3 text-[15px] leading-6 text-on-surface">
                <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {r}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(note || hint) && (
        <div className="flex flex-col gap-1.5" role="note">
          {note && <p className="font-display text-[19px] leading-6 text-on-surface"><em>{note}</em></p>}
          {hint && <p className="text-[14px] leading-5 text-muted">{hint}</p>}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {brew ? (
          <>
            <ButtonLink to={brew} arrow>Demlemeye başla</ButtonLink>
            <div className="grid grid-cols-2 gap-3">
              <ButtonLink to={`/rehber/tarif/${s.recipe!.id}`} variant="outline" size="sm">Tarife bak</ButtonLink>
              <ButtonLink to={logLink(s)} variant="outline" size="sm">İçtim, kaydet</ButtonLink>
            </div>
          </>
        ) : (
          <ButtonLink to={logLink(s)} arrow>İçtim, kaydet</ButtonLink>
        )}
      </div>
    </article>
  );
}

function AltCard({ s }: { s: Suggestion }) {
  return (
    <Link to={primaryLink(s)} aria-label={`${s.drink.name}: ${s.recipe ? 'tarife git' : 'içtim, kaydet'}`}
      className="press photo-fade-bottom block h-[200px] overflow-hidden rounded-[22px]">
      <Photo src={drinkPhoto(s.drink.id)} alt="" ratio="none" className="!absolute inset-0 h-full w-full" />
      <span className="over-abs bottom-3 left-[14px] right-3 flex flex-col">
        <span className="font-display text-[22px] leading-7 text-on-surface">{s.drink.name}</span>
        <span className="text-[11px] leading-4 text-text-2 tabular-nums">
          ~{Math.round(s.drink.caffeineMg)} mg · {s.recipe ? `${s.recipe.totalMinutes} dk` : 'Kafe'}
        </span>
      </span>
    </Link>
  );
}

function EmptyResult({ top }: { top: ReactNode }) {
  return (
    <section aria-labelledby="rs-empty" className="flex flex-col gap-gutter-lg">
      <div className="rs-hero photo-fade">
        <KeyPhoto k="equipment:none" alt="" ratio="none" className="!absolute inset-0 h-full w-full" />
        {top}
        <div className="over-abs bottom-7 left-page-margin right-page-margin flex flex-col gap-[14px]">
          <span className="cap text-accent">Bu sefer</span>
          <h1 id="rs-empty" className="rs-name font-display text-on-surface">Eli boş <em>döndüm.</em></h1>
        </div>
      </div>
      <p className="text-[15px] leading-6 text-text-2">
        Seçimlerine uyan bir kahve bulamadım. Süt tercihini “Fark etmez” yapmayı ya da başka bir ekipman eklemeyi dener misin?
      </p>
      <ButtonLink to="/oner" arrow>
        Baştan sor
      </ButtonLink>
    </section>
  );
}
