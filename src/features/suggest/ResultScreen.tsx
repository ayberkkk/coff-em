import { useMemo } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { drinks, recipes } from '../../content';
import { recommend, type SuggestInput, type Suggestion } from '../../engine';
import { useEntries } from '../../hooks/useEntries';
import { Icon } from '../../components/Icon';
import { parseSuggestQuery } from './query';
import { KeyPhoto, Photo, drinkPhoto, recipeHeroPhoto } from '../../components/Photo';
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
      <header className="rs-band">
        <button type="button" onClick={backToQuiz} aria-label="Sorulara dön" className="qz-back">
          <Icon name="arrow_back" className="text-2xl" />
        </button>
        <span className="rs-no">{issueNo(new Date())}</span>
        <Link to="/oner" className="rs-again">Tekrar seç</Link>
      </header>

      {result === undefined ? (
        <div aria-busy="true" aria-label="Öneri hazırlanıyor" className="-mt-10 flex flex-col gap-gutter-lg">
          <div className="rs-skel h-[460px] animate-pulse" />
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
              <h2 className="kicker">Ya da bunlar</h2>
              <ul className="rs-alts">
                {result.alternatives.slice(0, 2).map((s) => (
                  <li key={s.drink.id}>
                    <AltCard s={s} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Link to="/oner" className="rs-btn rs-btn-out">
            Baştan sor
          </Link>
        </>
      )}
    </div>
  );
}

function MainTicket({ s, input }: { s: Suggestion; input: SuggestInput }) {
  const note = situationNote(s, input);
  const src = drinkPhoto(s.drink.id) ?? (s.recipe ? recipeHeroPhoto(s.recipe.id) : undefined);
  return (
    <article className="rs-ticket" aria-labelledby="rs-name">
      <div className="rs-top">
        <span className="rs-sunburst" aria-hidden="true" />
        <Photo src={src} alt={s.drink.name} ratio="4/5" priority label={s.drink.name} className="rs-photo" />
      </div>
      <div className="rs-tear" aria-hidden="true" />
      <div className="rs-body">
        <span className="rs-kicker">Bugünün kahvesi</span>
        <h1 id="rs-name" className="rs-name">
          {s.drink.name}
        </h1>
        <div className="rs-stamps">
          <span className="rs-stamp"><Icon name="bolt" className="text-base" /> ~{Math.round(s.drink.caffeineMg)} mg</span>
          <span className="rs-stamp"><Icon name="schedule" className="text-base" /> {s.recipe ? `${s.recipe.totalMinutes} dk` : 'Kafeden'}</span>
          {s.recipe && s.recipe.name !== s.drink.name && <span className="rs-stamp">{s.recipe.name}</span>}
        </div>
        <p className="rs-desc">{s.drink.description}</p>

        {s.reasons.length > 0 && (
          <ul className="rs-chips" aria-label="Neden bu?">
            {s.reasons.map((r) => (
              <li key={r} className="rs-chip">
                {r}
              </li>
            ))}
          </ul>
        )}

        {note && <p className="rs-note">{note}</p>}

        <div className="flex flex-col gap-gutter-md pt-gutter-xs">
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
      </div>
    </article>
  );
}

function AltCard({ s }: { s: Suggestion }) {
  return (
    <Link to={primaryLink(s)} aria-label={`${s.drink.name}: ${s.recipe ? 'tarife git' : 'içtim, kaydet'}`} className="rs-alt">
      <Photo src={drinkPhoto(s.drink.id)} alt="" ratio="1/1" className="rs-alt-art" />
      <span className="font-display text-[19px] font-bold italic leading-6">{s.drink.name}</span>
      <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant tabular-nums">
        ~{Math.round(s.drink.caffeineMg)} mg · {s.recipe ? `${s.recipe.totalMinutes} dk` : 'Kafe'}
      </span>
    </Link>
  );
}

function EmptyResult() {
  return (
    <section className="rs-ticket" aria-labelledby="rs-empty">
      <div className="rs-top">
        <KeyPhoto k="equipment:none" alt="" ratio="1/1" className="rs-plate" />
      </div>
      <div className="rs-tear" aria-hidden="true" />
      <div className="rs-body items-center text-center">
        <h1 id="rs-empty" className="rs-name">Bu sefer eli boş döndüm</h1>
        <p className="rs-desc">
          Seçimlerine uyan bir kahve bulamadım. Süt tercihini “Fark etmez” yapmayı ya da başka bir ekipman eklemeyi dener misin?
        </p>
        <Link to="/oner" className="rs-btn rs-btn-ink w-full">
          Baştan sor
        </Link>
      </div>
    </section>
  );
}
