import { useMemo } from 'react';
import { DrinkArt } from '../../art/DrinkArt';
import { SceneArt } from '../../art/SceneArt';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { drinks, recipes } from '../../content';
import { recommend, type SuggestInput, type Suggestion } from '../../engine';
import { useEntries } from '../../hooks/useEntries';
import { Icon } from '../../components/Icon';
import { parseSuggestQuery } from './query';
import { RecipeHero } from '../guide/RecipeArt';
import { recipeSpecs } from '../guide/RecipeDetailScreen';
import './quiz.css';

/** Öneriyi "içtim" diye kaydetme linki (günlük özelliğinin sözleşmesi). */
export function logLink(s: Suggestion): string {
  const p = new URLSearchParams({ drink: s.drink.id });
  if (s.recipe) p.set('recipe', s.recipe.id);
  return `/gunluk/yeni?${p.toString()}`;
}

/** Kart tıklaması: tarif varsa tarife, yoksa kayda. */
const primaryLink = (s: Suggestion) => (s.recipe ? `/rehber/tarif/${s.recipe.id}` : logLink(s));

function situationNote(s: Suggestion, input: SuggestInput): string | undefined {
  if (s.relaxed === 'time' && s.recipe && input.time !== 'relaxed') {
    return `Seçtiğin ${input.time} dakikaya tam sığmıyor, yaklaşık ${s.recipe.totalMinutes} dk sürer.`;
  }
  if (s.relaxed === 'equipment') return 'Elindeki ekipmanla yapılamıyor; en yakın kafeden alabilirsin.';
  if (!s.recipe) return 'Ekipman yok, dert değil: bunu kafeden al, sonra nasıl olduğunu kaydet.';
  return undefined;
}

/** "No. 04.12" — menü kartındaki gibi bugünün tarihi. */
function issueNo(d: Date) {
  return `No. ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function ResultScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const entries = useEntries();
  const search = params.toString();
  const input = useMemo(() => parseSuggestQuery(new URLSearchParams(search)), [search]);
  const result = useMemo(
    () => (input && entries ? recommend(input, { drinks, recipes, entries, now: new Date() }) : undefined),
    [input, entries],
  );

  if (!input) return <Navigate to="/oner" replace />;

  const backToQuiz = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/oner'));

  return (
    <div className="rs-page">
      <header className="flex items-center justify-between gap-gutter-sm pt-gutter-md">
        <button type="button" onClick={backToQuiz} aria-label="Sorulara dön" className="qz-back">
          <Icon name="arrow_back" className="text-2xl" />
        </button>
        <span className="spec-line">Bugünün menüsü · {issueNo(new Date())}</span>
        <Link to="/oner" className="inline-flex min-h-11 items-center px-gutter-xs font-label text-label-lg text-primary underline underline-offset-4">
          Tekrar seç
        </Link>
      </header>

      {result === undefined ? (
        <div aria-busy="true" aria-label="Öneri hazırlanıyor" className="flex flex-col gap-gutter-lg">
          <div className="rs-skel h-[420px] animate-pulse" />
          <div className="rs-skel h-24 animate-pulse" />
        </div>
      ) : result === null ? (
        <EmptyResult />
      ) : (
        <>
          <MainTicket s={result.main} input={input} />

          {result.hint && (
            <p role="note" className="rs-tape">
              {result.hint}
            </p>
          )}

          {result.alternatives.length > 0 && (
            <section className="flex flex-col gap-gutter-md">
              <h2 className="kicker border-b border-primary pb-gutter-xs">Ya da bunlar</h2>
              <ul className="rs-alts">
                {result.alternatives.map((s) => (
                  <li key={s.drink.id}>
                    <AltCard s={s} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Link to="/oner" className="rs-btn rs-btn-paper">
            Baştan sor
          </Link>
        </>
      )}
    </div>
  );
}

function MainTicket({ s, input }: { s: Suggestion; input: SuggestInput }) {
  const note = situationNote(s, input);
  const specs = s.recipe ? recipeSpecs(s.recipe, 1).filter((x) => ['Oran', 'Su °C', 'Öğütüm', 'Süre'].includes(x.label)) : [];
  return (
    <article className="rs-ticket" aria-labelledby="rs-name">
      {s.recipe ? (
        <RecipeHero recipe={s.recipe} eager badges={false} className="aspect-[4/5] w-full" />
      ) : (
        <span className="rs-plate">
          <DrinkArt id={s.drink.id} size={150} />
        </span>
      )}

      <div className="flex flex-col gap-gutter-xs">
        <span className="kicker">Bugünün kahvesi</span>
        <h1 id="rs-name" className="zine-title">
          {s.drink.name}
        </h1>
      </div>

      <p className="font-body text-body-lg text-on-surface">{s.drink.description}</p>

      <dl className="spec-block">
        <div>
          <dt>Kafein</dt>
          <dd>~{Math.round(s.drink.caffeineMg)} mg</dd>
        </div>
        <div>
          <dt>{s.recipe ? 'Tarif' : 'Nerede'}</dt>
          <dd className="prose">{s.recipe ? s.recipe.name : 'Kafeden al'}</dd>
        </div>
        {specs.map((x) => (
          <div key={x.label}>
            <dt>{x.label}</dt>
            <dd className={x.prose ? 'prose' : undefined}>{x.value}</dd>
          </div>
        ))}
      </dl>

      {s.reasons.length > 0 && (
        <div className="flex flex-col gap-gutter-sm">
          <span className="kicker">Neden bu?</span>
          <ul className="flex flex-wrap gap-gutter-xs" aria-label="Neden bu?">
            {s.reasons.map((r) => (
              <li key={r} className="rs-chip">
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {note && <p className="border-l-2 border-secondary pl-gutter-sm font-body text-body-md text-on-surface">{note}</p>}

      <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
        {s.recipe && (
          <Link to={`/rehber/tarif/${s.recipe.id}`} className="rs-btn rs-btn-ink">
            Nasıl yapılır
            <Icon name="arrow_forward" className="text-xl" />
          </Link>
        )}
        <Link to={logLink(s)} className={s.recipe ? 'rs-btn rs-btn-paper' : 'rs-btn rs-btn-ink'}>
          İçtim, kaydet
        </Link>
      </div>
    </article>
  );
}

function AltCard({ s }: { s: Suggestion }) {
  return (
    <Link to={primaryLink(s)} aria-label={`${s.drink.name}: ${s.recipe ? 'tarife git' : 'içtim, kaydet'}`} className="rs-alt">
      <span aria-hidden="true" className="rs-alt-art">
        <DrinkArt id={s.drink.id} size={44} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="menu-row">
          <span className="font-display text-[19px] leading-6 text-primary">{s.drink.name}</span>
          <span className="menu-dots" aria-hidden="true" />
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">{s.recipe ? `${s.recipe.totalMinutes} dk` : 'Kafe'}</span>
        </span>
        <span className="font-body text-body-md text-on-surface-variant">
          ~{Math.round(s.drink.caffeineMg)} mg{s.reasons[0] ? ` · ${s.reasons[0]}` : ''}
        </span>
      </span>
    </Link>
  );
}

function EmptyResult() {
  return (
    <section className="rs-ticket items-center text-center">
      <span className="rs-plate">
        <SceneArt id="equipment:none" size={120} />
      </span>
      <h1 className="zine-title">Bu sefer eli boş döndüm</h1>
      <p className="text-body-lg">
        Seçimlerine uyan bir kahve bulamadım. Süt tercihini “Fark etmez” yapmayı ya da başka bir ekipman eklemeyi dener misin?
      </p>
      <Link to="/oner" className="rs-btn rs-btn-ink">
        Baştan sor
      </Link>
    </section>
  );
}
