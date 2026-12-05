import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { LineIcon } from '../../components/LineIcon';
import { getRecipe } from '../../content';
import type { Recipe, RecipeStep } from '../../content/types';
import { classifyStep } from '../../art/brewStepClassify';
import { Icon } from '../../components/Icon';
import { Button, ButtonLink, IconButton, cx } from '../../components/ui';
import { HighlightLast, RecipeNotFound } from './RecipeDetailScreen';
import { RecipeHero, StepImage } from './RecipeArt';
import { RecipeSwitcher } from './RecipeSwitcher';
import { useCountdown, useWakeLock } from './hooks';
import { formatSeconds, longWaitLabel, splitStepText, stepActionLabels } from './lib/recipeMeta';
import { clampServings, formatNum, scaleAmounts, scaleText } from './lib/scale';
import './guide.css';

export function BrewModeScreen() {
  const { recipeId } = useParams();
  const recipe = recipeId ? getRecipe(recipeId) : undefined;
  if (!recipe || recipe.steps.length === 0) return <RecipeNotFound />;
  return <BrewMode key={recipe.id} recipe={recipe} />;
}

const RUNNING_MSG = 'Sayaç hâlâ çalışıyor. Yine de çıkmak istiyor musun?';
const pad2 = (n: number) => String(n).padStart(2, '0');

/** Adımın hareket adı: "Dökme", "Bloom"…; anlaşılmazsa boş. */
function actionLabel(recipe: Recipe, i: number): string {
  const s = recipe.steps[i];
  if (!s) return '';
  const raw = classifyStep(s.text, recipe.equipment);
  const a = raw === 'other' && !s.seconds && longWaitLabel(s.text) ? 'wait-long' : raw;
  return stepActionLabels[a] ?? '';
}

/**
 * Demleme modu: ekranda TEK adım. ?adim=1..N (N+1 = "Afiyet olsun" bitiş ekranı), ?kisi porsiyonu.
 * Kaydırma (sola/sağa), ←/→ tuşları, alttaki Geri/Sonraki ile gezinilir.
 * Görünüm: üstte tam genişlik fotoğraf (zemine eriyen), üstüne cam Kapat + cam "Tarif · N kişi";
 * büyük kontur adım numarası, serif başlık, sayaç satırı ince çizgiler arasında, altta yuvarlak Geri + ivory "Sonraki".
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
      if (e.key === 'ArrowRight') advanceRef.current('next');
      else if (e.key === 'ArrowLeft' && index > 0) advanceRef.current('prev');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, switching]);
  const advanceRef = useRef<(d: 'next' | 'prev') => void>(() => {});

  // Kart sürükleme: parmağı takip eder (hafif döner), eşiği geçince kart uçar ve adım değişir.
  const drag = useRef<{ x: number; y: number; id: number; locked: boolean | null } | null>(null);
  const [dx, setDx] = useState(0);
  const [fly, setFly] = useState<'left' | 'right' | null>(null);
  const enterFrom = useRef<'next' | 'prev'>('next');
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const advance = useCallback((dir: 'next' | 'prev') => {
    if (dir === 'prev' && index === 0) return;
    enterFrom.current = dir;
    if (reduce) {
      if (dir === 'next') onNext(); else onBack();
      return;
    }
    setFly(dir === 'next' ? 'left' : 'right');
    window.setTimeout(() => {
      setFly(null);
      setDx(0);
      if (dir === 'next') onNext(); else onBack();
    }, 230);
  }, [index, onNext, onBack, reduce]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (fly || (e.target as HTMLElement).closest('button, a, input')) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, locked: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (d.locked === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
      d.locked = Math.abs(mx) > Math.abs(my) * 1.2;
      if (d.locked) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (d.locked) setDx(index === 0 && mx > 0 ? mx * 0.25 : mx);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !d.locked) return setDx(0);
    const mx = e.clientX - d.x;
    if (mx < -80) advance('next');
    else if (mx > 80 && index > 0) advance('prev');
    else setDx(0);
  };

  advanceRef.current = advance;
  const nextLabel = isLast ? 'Bitir' : actionLabel(recipe, index + 1);
  const { title, body } = splitStepText(scaleText(step.text, servings));
  const titleSize = title.length <= 36 ? 'text-[36px] leading-[1]' : title.length <= 72 ? 'text-[29px] leading-[1.06]' : 'text-[24px] leading-[1.12]';
  const action = actionLabel(recipe, index);
  const peek = Math.min(2, total - index - 1);
  const cardStyle: React.CSSProperties | undefined = fly
    ? undefined
    : dx ? { transform: `translateX(${dx}px) rotate(${dx / 22}deg)`, transition: 'none' } : undefined;

  return (
    <div className="brew-root relative -mx-page-margin -mt-[env(safe-area-inset-top)] flex min-h-dvh flex-1 flex-col overflow-x-hidden">
      {/* Arka plan: adımın fotoğrafı, bulanık ve karartılmış */}
      <div className="brew-backdrop" aria-hidden="true">
        {finished
          ? <RecipeHero recipe={recipe} eager alt="" className="h-full w-full rounded-none" />
          : <StepImage key={index} recipe={recipe} index={index} className="h-full w-full rounded-none" />}
      </div>

      <header className="relative z-[2] flex flex-col gap-gutter-sm px-5 pt-[calc(env(safe-area-inset-top)+14px)]">
        <div className="flex items-center justify-between gap-gutter-sm">
          <IconButton icon="close" label="Demleme modundan çık" variant="glass" onClick={exit} />
          <button type="button" onClick={() => setSwitching(true)}
            aria-label={`${recipe.name} · ${servings} kişi — tarifi değiştir`}
            className="glass-chip cap press inline-flex min-h-11 max-w-[70%] items-center gap-2 rounded-full px-4">
            <span className="truncate">{recipe.name} · {servings} kişi</span>
            <Icon name="swap_horiz" className="shrink-0 text-base opacity-80" />
          </button>
        </div>
        {/* hikâye tarzı adım çubukları */}
        <div className="flex gap-1" role="progressbar" aria-label="Demleme ilerlemesi"
          aria-valuemin={1} aria-valuemax={total} aria-valuenow={Math.min(index + 1, total)}
          aria-valuetext={finished ? 'Bitti' : `Adım ${index + 1} / ${total}`}>
          {recipe.steps.map((_, i) => (
            <span key={i} className={cx('brew-seg', i < index || finished ? 'is-done' : i === index ? 'is-now' : '')} />
          ))}
        </div>
      </header>

      {finished ? (
        <Finish recipe={recipe} onAnother={() => setSwitching(true)} onBack={() => goTo(total - 1)} />
      ) : (
        <>
          <section aria-label="Şu anki adım" className="relative z-[2] flex flex-1 flex-col px-4 pt-gutter-md">
            <div className="brew-deck relative flex flex-1 flex-col" data-peek={peek}>
              {peek >= 2 && <span className="brew-ghost brew-ghost-2" aria-hidden="true" />}
              {peek >= 1 && <span className="brew-ghost brew-ghost-1" aria-hidden="true" />}
              <article key={index}
                onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
                onPointerCancel={() => { drag.current = null; setDx(0); }}
                style={cardStyle}
                className={cx('brew-card relative flex flex-1 touch-pan-y select-none flex-col overflow-hidden',
                  fly === 'left' && 'is-fly-left', fly === 'right' && 'is-fly-right',
                  !fly && (enterFrom.current === 'prev' ? 'is-in-prev' : 'is-in-next'))}>
                <div className="photo-fade-bottom relative min-h-[150px] flex-1 overflow-hidden" aria-hidden="true">
                  <span className="absolute inset-0">
                    <StepImage recipe={recipe} index={index} eager className="h-full w-full rounded-none" />
                  </span>
                  <span className="over-abs left-4 top-4 flex items-center gap-2">
                    <span className="brew-num">{pad2(index + 1)}</span>
                    {action && <span className="glass-chip cap rounded-full px-3 py-1.5">{action}</span>}
                  </span>
                  <span className="over-abs right-4 top-4 cap rounded-full bg-black/35 px-3 py-1.5 text-ivory/80 tabular-nums">
                    {index + 1} / {total}
                  </span>
                </div>
                <div className="relative z-[2] -mt-8 flex shrink-0 flex-col gap-gutter-md px-[22px] pb-[22px]">
                  <div aria-live="polite" className="flex flex-col gap-gutter-sm">
                    <h1 className={cx('font-display text-on-surface text-balance', titleSize)}>
                      <span className="sr-only">Adım {index + 1} / {total}: </span>
                      <HighlightLast text={title} />
                    </h1>
                    {body && <p className="text-[15px] leading-[1.55] text-text-2">{body}</p>}
                  </div>
                  <StepExtra recipe={recipe} servings={servings} step={step} onDone={onTimerDone} onRunning={setTimerRunning} />
                </div>
              </article>
            </div>
            {index === 0 && <p className="cap pt-gutter-sm text-center text-muted" aria-hidden="true">← kaydırarak da geçebilirsin</p>}
          </section>

          <footer className="relative z-[3] flex flex-col gap-gutter-sm px-4 pt-gutter-md pb-[calc(20px+env(safe-area-inset-bottom))]">
            {wake.supported && wake.active && (
              <p className="cap text-center text-muted">Ekran açık kalacak</p>
            )}
            <div className="flex items-center gap-[10px]">
              <IconButton icon="arrow_back" size="lg" variant="glass" onClick={() => (index === 0 ? onBack() : advance('prev'))}
                label={index === 0 ? 'Tarife dön' : 'Önceki adım'} />
              <Button arrow onClick={() => advance('next')} className={cx('min-w-0 flex-1', timerDone && 'brew-next-ready')}>
                <span className="block truncate">{isLast ? 'Bitir · Afiyet olsun' : nextLabel ? `Sonraki · ${nextLabel}` : 'Sonraki'}</span>
              </Button>
            </div>
          </footer>
        </>
      )}

      <RecipeSwitcher open={switching} onClose={() => setSwitching(false)} currentId={recipe.id}
        confirmMessage={timerRunning ? 'Sayaç çalışıyor. Bu demlemeyi bırakıp başka tarife geçilsin mi?' : undefined} />
    </div>
  );
}

/** Su / Isı mini istatistikleri (sağda, serif sayı + küçük birim) */
function Stats({ recipe, servings }: { recipe: Recipe; servings: number }) {
  const a = scaleAmounts(recipe, servings);
  const liquid = a.brewWaterMl !== undefined
    ? { label: 'Su', value: String(a.brewWaterMl), unit: ' ml' }
    : a.shotG !== undefined ? { label: 'Shot', value: formatNum(a.shotG), unit: ' g' } : null;
  return (
    <dl className="flex shrink-0 flex-wrap justify-end gap-1.5">
      {liquid && (
        <div className="brew-chip">
          <dt className="sr-only">{liquid.label}</dt>
          <dd><LineIcon name="droplet" className="mr-1 inline-block align-[-0.1em] text-[0.85em] text-accent" />{liquid.value}<span className="text-muted">{liquid.unit}</span></dd>
        </div>
      )}
      <div className="brew-chip">
        <dt className="sr-only">Isı</dt>
        <dd><LineIcon name="thermometer" className="mr-1 inline-block align-[-0.1em] text-[0.85em] text-accent" />{recipe.waterTempC}<span className="text-muted">°C</span></dd>
      </div>
    </dl>
  );
}

function StepExtra({ recipe, servings, step, onDone, onRunning }:
  { recipe: Recipe; servings: number; step: RecipeStep; onDone: () => void; onRunning: (r: boolean) => void }) {
  if (step.seconds) return <StepTimer seconds={step.seconds} onDone={onDone} onRunning={onRunning} stats={<Stats recipe={recipe} servings={servings} />} />;
  const wait = longWaitLabel(step.text);
  return (
    <div className="brew-panel flex items-center justify-between gap-gutter-md">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="cap text-muted">{wait ? 'Bekleme' : 'Süre'}</span>
        <span className={cx('whitespace-nowrap font-display leading-none tabular-nums', wait ? 'text-[34px] text-on-surface' : 'text-[22px] text-text-2')}>{wait ?? 'Kendi hızında'}</span>
        {wait && <span className="text-[12px] text-muted">Hazır olunca devam et</span>}
      </div>
      <Stats recipe={recipe} servings={servings} />
    </div>
  );
}

function StepTimer({ seconds, onDone, onRunning, stats }:
  { seconds: number; onDone: () => void; onRunning: (r: boolean) => void; stats: React.ReactNode }) {
  const t = useCountdown(seconds, onDone);
  const { status } = t.timer;
  const done = status === 'done';
  const running = status === 'running';
  useEffect(() => onRunning(running), [running, onRunning]);

  const label = { idle: 'Hazır mısın?', running: 'Demleniyor…', paused: 'Duraklatıldı', done: 'Süre doldu!' }[status];
  const R = 46;
  const C = 2 * Math.PI * R;
  const pct = Math.min(1, t.progress);

  return (
    <div className={cx('brew-panel flex flex-col gap-gutter-md', done && 'is-done')}>
      <div className="flex items-center gap-gutter-md">
        <div className={cx('brew-ring relative h-[108px] w-[108px] shrink-0', running && 'is-running')}>
          <svg viewBox="0 0 108 108" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="54" cy="54" r={R} className="brew-ring-track" />
            <circle cx="54" cy="54" r={R} className="brew-ring-fill"
              style={{ strokeDasharray: C, strokeDashoffset: C * (1 - pct), transition: running ? 'stroke-dashoffset 200ms linear' : undefined }} />
          </svg>
          <span role="timer" aria-label={`Kalan süre ${formatSeconds(t.remainingMs / 1000)}`}
            className={cx('absolute inset-0 flex items-center justify-center font-display text-[30px] leading-none tabular-nums', done ? 'text-accent' : 'text-on-surface')}>
            {formatSeconds(t.remainingMs / 1000)}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm">
          <span className={cx('cap truncate', done ? 'text-accent' : 'text-muted')}>{label}</span>
          {stats}
        </div>
      </div>
      <div className="flex items-center gap-gutter-sm">
        <Button size="sm" variant={running ? 'outline' : 'accent'} onClick={running ? t.pause : t.start} className="flex-1"
          icon={running ? 'pause' : done ? 'replay' : 'play_arrow'}
          aria-label={running ? 'Duraklat' : done ? 'Yeniden başlat' : status === 'paused' ? 'Devam et' : 'Başlat'}>
          {running ? 'Duraklat' : done ? 'Yeniden' : status === 'paused' ? 'Devam et' : 'Başlat'}
        </Button>
        <Button size="sm" variant="outline" onClick={t.addTen} aria-label="10 saniye ekle" className="tabular-nums">+10 sn</Button>
        <IconButton icon="replay" label="Sayacı sıfırla" variant="outline" onClick={t.reset} disabled={status === 'idle'}
          className="disabled:opacity-40" />
      </div>
      <p className="sr-only" aria-live="assertive">{done ? 'Süre doldu, sonraki adıma geçebilirsin.' : ''}</p>
    </div>
  );
}

function Finish({ recipe, onAnother, onBack }: { recipe: Recipe; onAnother: () => void; onBack: () => void }) {
  return (
    <section aria-labelledby="afiyet-h"
      className="page-enter relative z-[2] flex flex-1 flex-col gap-gutter-xl px-[26px] pt-[max(200px,calc(44dvh-60px))] pb-[calc(24px+env(safe-area-inset-bottom))]">
      <div className="brew-burst" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--i': i } as React.CSSProperties} />)}
      </div>
      <div className="flex flex-col gap-gutter-md">
        <span className="cap text-accent">{recipe.name} · hazır</span>
        <h1 id="afiyet-h" className="font-display text-[64px] leading-[0.92] tracking-[-0.01em] text-on-surface">
          Afiyet <em>olsun.</em>
        </h1>
        <p className="max-w-[34ch] text-[15px] leading-[1.6] text-text-2">
          Tadı nasıldı? Günlüğüne yazıp puanlarsan bir dahakine sana daha iyi kahve önerebiliriz.
        </p>
      </div>
      <div className="mt-auto flex flex-col gap-gutter-sm">
        <ButtonLink to={`/gunluk/yeni?recipe=${encodeURIComponent(recipe.id)}`} arrow block>
          Tadını puanla
        </ButtonLink>
        <Button variant="outline" block icon="swap_horiz" onClick={onAnother}>Başka bir tarif</Button>
        <button type="button" onClick={onBack}
          className="min-h-11 text-[14px] text-muted underline underline-offset-4 hover:text-on-surface">
          Son adıma dön
        </button>
      </div>
    </section>
  );
}
