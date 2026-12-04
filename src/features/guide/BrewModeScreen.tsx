import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { getRecipe } from '../../content';
import type { Recipe, RecipeStep } from '../../content/types';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/ui';
import { RecipeNotFound } from './RecipeDetailScreen';
import { RecipeHero, StepImage } from './RecipeArt';
import { RecipeSwitcher } from './RecipeSwitcher';
import { useCountdown, useWakeLock } from './hooks';
import { formatSeconds, longWaitLabel } from './lib/recipeMeta';
import { clampServings, scaleText } from './lib/scale';

export function BrewModeScreen() {
  const { recipeId } = useParams();
  const recipe = recipeId ? getRecipe(recipeId) : undefined;
  if (!recipe || recipe.steps.length === 0) return <RecipeNotFound />;
  return <BrewMode key={recipe.id} recipe={recipe} />;
}

const btn =
  'press inline-flex min-h-[58px] items-center justify-center gap-gutter-sm rounded-full border-[2.5px] px-gutter-lg font-label text-[17px] font-bold disabled:opacity-40';
const btnInk = 'border-action-line bg-action text-on-action shadow-[4px_4px_0_var(--color-pop-shadow)]';
const btnPaper = 'border-sticker-line bg-surface-container-lowest text-primary shadow-[4px_4px_0_var(--color-hard-shadow)]';
const RUNNING_MSG = 'Sayaç hâlâ çalışıyor. Yine de çıkmak istiyor musun?';

/**
 * Demleme modu: ekranda TEK adım. ?adim=1..N (N+1 = "Afiyet olsun" bitiş ekranı), ?kisi porsiyonu.
 * Kaydırma (sola/sağa), ←/→ tuşları, alttaki Geri/Sonraki ile gezinilir.
 */
function BrewMode({ recipe }: { recipe: Recipe }) {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const servings = clampServings(params.get('kisi'));
  const total = recipe.steps.length;
  const rawStep = Number.parseInt(params.get('adim') ?? '1', 10);
  const index = Number.isFinite(rawStep) ? Math.min(total + 1, Math.max(1, rawStep)) - 1 : 0;
  const finished = index >= total;
  const step = recipe.steps[Math.min(index, total - 1)];
  const isLast = index === total - 1;
  const wake = useWakeLock();
  const [timerDone, setTimerDone] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [switching, setSwitching] = useState(false);

  const recipeHref = `/rehber/tarif/${recipe.id}${servings > 1 ? `?kisi=${servings}` : ''}`;

  const goTo = useCallback((i: number) => {
    setTimerDone(false);
    setTimerRunning(false);
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set('adim', String(i + 1));
      return next;
    }, { replace: true });
  }, [setParams]);

  const onNext = useCallback(() => {
    if (index < total) goTo(index + 1);
  }, [index, total, goTo]);
  const onBack = useCallback(() => {
    if (index === 0) nav(recipeHref, { replace: true });
    else goTo(index - 1);
  }, [index, goTo, nav, recipeHref]);

  const exit = () => {
    if (timerRunning && !window.confirm(RUNNING_MSG)) return;
    nav(recipeHref, { replace: true });
  };

  const onTimerDone = useCallback(() => {
    setTimerDone(true);
    setTimerRunning(false);
    try {
      navigator.vibrate?.([250, 120, 250]);
    } catch {
      /* titreşim desteklenmiyor */
    }
  }, []);

  // ←/→ tuşları (sayfa üstünde dialog açık değilken)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (switching || e.altKey || e.metaKey || e.ctrlKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === 'ArrowRight') onNext();
      else if (e.key === 'ArrowLeft' && index > 0) onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNext, onBack, index, switching]);

  // Kaydırma: yatay hareket baskınsa ve 56px'i geçtiyse adım değiştir
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) onNext();
    else if (index > 0) onBack();
  };

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 -mx-page-margin flex flex-col gap-gutter-sm border-b-2 border-outline-variant bg-surface/95 px-page-margin pb-gutter-sm pt-gutter-md backdrop-blur">
        <Progress total={total} index={index} />
        <div className="flex items-center gap-gutter-xs">
          <button type="button" onClick={exit} aria-label="Demleme modundan çık"
            className="press inline-flex min-h-11 -rotate-2 items-center gap-1 rounded-full border-2 border-sticker-line bg-surface-container-lowest pl-gutter-xs pr-gutter-md font-label text-label-lg font-bold text-primary shadow-[2px_2px_0_var(--color-hard-shadow)]">
            <Icon name="close" className="text-2xl" /> Çık
          </button>
          <span className="kicker min-w-0 flex-1 truncate text-center tabular-nums">
            {finished ? 'Bitti' : <>Adım {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</>}
          </span>
          <button type="button" onClick={() => setSwitching(true)}
            className="press inline-flex min-h-11 rotate-2 items-center gap-1 rounded-full border-2 border-action-line bg-action px-gutter-sm font-label text-label-sm font-bold text-on-action shadow-[2px_2px_0_var(--color-pop-shadow)]">
            <Icon name="swap_horiz" className="text-lg" /> Tarifi değiştir
          </button>
        </div>
      </header>

      {finished ? (
        <Finish recipe={recipe} onAnother={() => setSwitching(true)} onBack={() => goTo(total - 1)} />
      ) : (
        <>
          <section aria-label="Şu anki adım" onPointerDown={onPointerDown} onPointerUp={onPointerUp}
            onPointerCancel={() => (start.current = null)}
            className="flex flex-1 touch-pan-y flex-col gap-gutter-md pt-gutter-sm">
            <div key={index} className="flex flex-1 flex-col gap-gutter-md animate-surface-enter">
              <div className="relative">
                <StepImage recipe={recipe} index={index} eager
                  className={cx('frame w-full rounded-xl', step.seconds ? 'h-[32dvh]' : 'h-[44dvh]')} />
              </div>
              <div className="flex flex-col gap-gutter-sm">
                <span className="kicker">{recipe.name}</span>
                <p aria-live="polite" className="max-w-[30ch] text-pretty font-display text-[26px] font-medium leading-[1.3] text-on-surface [font-variation-settings:'SOFT'_50,'WONK'_0]">
                  <span className="sr-only">Adım {index + 1} / {total}: </span>
                  {scaleText(step.text, servings)}
                </p>
              </div>
              <StepExtra step={step} onDone={onTimerDone} onRunning={setTimerRunning} />
            </div>
          </section>

          <footer className="sticky bottom-0 -mx-page-margin flex flex-col gap-gutter-xs border-t-2 border-outline-variant bg-surface/95 px-page-margin pb-gutter-md pt-gutter-md backdrop-blur">
            {wake.supported && wake.active && (
              <p className="text-center font-label text-label-sm text-on-surface-variant">Ekran açık kalacak</p>
            )}
            <div className="grid grid-cols-[1fr_1.4fr] gap-gutter-sm">
              <button type="button" onClick={onBack}
                className={cx(btn, btnPaper)}>
                <Icon name="arrow_back" className="text-xl" />
                {index === 0 ? 'Tarif' : 'Geri'}
              </button>
              <button type="button" onClick={onNext}
                className={cx(btn, btnInk, timerDone && 'animate-pulse ring-4 ring-secondary/60')}>
                {isLast ? 'Bitir' : 'Sonraki'}
                <Icon name={isLast ? 'check' : 'arrow_forward'} className="text-xl" />
              </button>
            </div>
          </footer>
        </>
      )}

      <RecipeSwitcher open={switching} onClose={() => setSwitching(false)} currentId={recipe.id}
        confirmMessage={timerRunning ? 'Sayaç çalışıyor. Bu demlemeyi bırakıp başka tarife geçilsin mi?' : undefined} />
    </div>
  );
}

function Progress({ total, index }: { total: number; index: number }) {
  return (
    <div className="flex gap-1" role="progressbar" aria-label="Demleme ilerlemesi"
      aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(index + 1, total)}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx('h-2 flex-1 rounded-full border-2 transition-colors duration-state-change',
          i <= index ? 'border-action-line bg-crema' : 'border-outline-variant bg-transparent')} />
      ))}
    </div>
  );
}

function StepExtra({ step, onDone, onRunning }: { step: RecipeStep; onDone: () => void; onRunning: (r: boolean) => void }) {
  if (step.seconds) return <StepTimer seconds={step.seconds} onDone={onDone} onRunning={onRunning} />;
  const wait = longWaitLabel(step.text);
  if (wait) {
    return (
      <p className="slab flex items-center gap-gutter-sm rounded-lg bg-surface-container-lowest p-gutter-md font-body text-body-md text-on-surface-variant">
        <Icon name="hourglass_top" className="text-2xl text-crema" />
        <span><span className="font-mono font-bold text-primary tabular-nums">{wait}</span> bekleme · sayaç yok, hazır olunca devam et</span>
      </p>
    );
  }
  return null;
}

function StepTimer({ seconds, onDone, onRunning }: { seconds: number; onDone: () => void; onRunning: (r: boolean) => void }) {
  const t = useCountdown(seconds, onDone);
  const { status } = t.timer;
  const done = status === 'done';
  const running = status === 'running';
  useEffect(() => onRunning(running), [running, onRunning]);

  const label = { idle: 'Hazır olunca başlat', running: 'Demleniyor…', paused: 'Duraklatıldı', done: 'Süre doldu' }[status];

  return (
    <div className="flex flex-col gap-gutter-sm rounded-xl border-[2.5px] border-ink bg-crema p-gutter-md text-ink shadow-[5px_5px_0_var(--color-pop-shadow)] [[data-theme=light]_&]:shadow-[5px_5px_0_var(--color-ink)]">
      <div className="flex items-center gap-gutter-md">
        <div className="flex min-w-0 flex-1 flex-col">
          <span role="timer" aria-label={`Kalan süre ${formatSeconds(t.remainingMs / 1000)}`}
            className="font-mono text-[46px] font-bold leading-none tracking-tight tabular-nums">
            {formatSeconds(t.remainingMs / 1000)}
          </span>
          <span className={cx('pt-1 font-mono text-[11.5px] font-bold uppercase tracking-[0.12em]', done ? 'text-[#8a2e0e]' : 'text-[#5a3a24]')}>{label}</span>
        </div>
        <button type="button" onClick={t.reset} aria-label="Sayacı sıfırla" disabled={status === 'idle'}
          className="press inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-cream text-ink disabled:opacity-40">
          <Icon name="replay" className="text-2xl" />
        </button>
        <button type="button" onClick={t.addTen} aria-label="10 saniye ekle"
          className="press inline-flex h-12 items-center justify-center rounded-full border-2 border-ink bg-cream px-gutter-sm font-mono text-mono-sm font-bold text-ink tabular-nums">
          +10 sn
        </button>
        <button type="button" onClick={running ? t.pause : t.start}
          aria-label={running ? 'Duraklat' : done ? 'Yeniden başlat' : status === 'paused' ? 'Devam et' : 'Başlat'}
          className="press inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-ink text-crema shadow-[3px_3px_0_rgb(30_20_16/0.35)]">
          <Icon name={running ? 'pause' : done ? 'replay' : 'play_arrow'} filled className="text-3xl" />
        </button>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-cream" aria-hidden="true">
        <div className={cx('h-full', done ? 'bg-[#b8461f]' : 'bg-ink', running && 'transition-[width] duration-200 ease-linear')}
          style={{ width: `${Math.min(100, t.progress * 100)}%` }} />
      </div>
      <p className="sr-only" aria-live="assertive">{done ? 'Süre doldu, sonraki adıma geçebilirsin.' : ''}</p>
    </div>
  );
}

function Finish({ recipe, onAnother, onBack }: { recipe: Recipe; onAnother: () => void; onBack: () => void }) {
  return (
    <section aria-labelledby="afiyet-h" className="flex flex-1 flex-col gap-gutter-lg pt-gutter-md animate-surface-enter">
      <RecipeHero recipe={recipe} eager className="frame tilt-l mx-1 h-[36dvh] rounded-xl" />
      <div className="flex flex-col gap-gutter-sm">
        <span className="kicker">{recipe.name} · hazır</span>
        <h1 id="afiyet-h" className="zine-title">Afiyet <em>olsun.</em></h1>
        <p className="max-w-[34ch] font-body text-body-lg text-on-surface-variant">
          Tadı nasıldı? Günlüğüne yazarsan bir dahakine sana daha iyi kahve önerebiliriz.
        </p>
      </div>
      <div className="mt-auto flex flex-col gap-gutter-sm pb-gutter-md">
        <Link to={`/gunluk/yeni?recipe=${encodeURIComponent(recipe.id)}`}
          className={cx(btn, btnInk)}>
          <Icon name="edit" className="text-xl" /> Günlüğe kaydet
        </Link>
        <button type="button" onClick={onAnother} className={cx(btn, btnPaper)}>
          <Icon name="swap_horiz" className="text-xl" /> Başka bir tarif
        </button>
        <button type="button" onClick={onBack}
          className="min-h-11 font-label text-label-lg text-on-surface-variant underline underline-offset-4 hover:text-primary">
          Son adıma dön
        </button>
      </div>
    </section>
  );
}
