import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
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

  const nextLabel = isLast ? 'Bitir' : actionLabel(recipe, index + 1);
  const { title, body } = splitStepText(scaleText(step.text, servings));
  const titleSize = title.length <= 36 ? 'text-[46px] leading-[0.95]' : title.length <= 72 ? 'text-[36px] leading-[1.02]' : 'text-[29px] leading-[1.1]';
  const action = actionLabel(recipe, index);

  return (
    <div className="brew-root relative -mx-page-margin -mt-[env(safe-area-inset-top)] flex min-h-dvh flex-1 flex-col">
      {/* Tam genişlik fotoğraf: altı zemine erir */}
      <div className="photo-fade absolute inset-x-0 top-0 h-[min(560px,66dvh)] overflow-hidden" aria-hidden="true">
        {finished
          ? <RecipeHero recipe={recipe} eager alt="" className="h-full w-full rounded-none" />
          : <StepImage key={index} recipe={recipe} index={index} eager className="brew-photo h-full w-full rounded-none" />}
      </div>

      <header className="relative z-[2] flex items-center justify-between gap-gutter-sm px-5 pt-[calc(env(safe-area-inset-top)+14px)]">
        <IconButton icon="close" label="Demleme modundan çık" variant="glass" onClick={exit} />
        <button type="button" onClick={() => setSwitching(true)}
          aria-label={`${recipe.name} · ${servings} kişi — tarifi değiştir`}
          className="glass-chip cap press inline-flex min-h-11 max-w-[70%] items-center gap-2 rounded-full px-4">
          <span className="truncate">{recipe.name} · {servings} kişi</span>
          <Icon name="swap_horiz" className="shrink-0 text-base opacity-80" />
        </button>
      </header>

      {finished ? (
        <Finish recipe={recipe} onAnother={() => setSwitching(true)} onBack={() => goTo(total - 1)} />
      ) : (
        <>
          <section aria-label="Şu anki adım" onPointerDown={onPointerDown} onPointerUp={onPointerUp}
            onPointerCancel={() => (start.current = null)}
            className="relative z-[2] flex flex-1 touch-pan-y flex-col px-[26px] pt-[max(160px,calc(32dvh-60px))]">
            <div key={index} className="page-enter flex flex-col gap-[22px]">
              <div className="flex items-end gap-[14px]" role="progressbar" aria-label="Demleme ilerlemesi"
                aria-valuemin={1} aria-valuemax={total} aria-valuenow={index + 1}
                aria-valuetext={`Adım ${index + 1} / ${total}`}>
                <span className="serif-outline text-[120px] leading-[0.75]" aria-hidden="true">{pad2(index + 1)}</span>
                <span className="cap pb-1.5 text-muted" aria-hidden="true">
                  / {pad2(total)}{action ? ` · ${action}` : ''}
                </span>
              </div>
              <div aria-live="polite" className="flex flex-col gap-gutter-md">
                <h1 className={cx('max-w-[14ch] font-display text-on-surface text-balance', titleSize, title.length > 36 && 'max-w-[20ch]')}>
                  <span className="sr-only">Adım {index + 1} / {total}: </span>
                  <HighlightLast text={title} />
                </h1>
                {body && <p className="max-w-[36ch] text-[15px] leading-[1.6] text-text-2">{body}</p>}
              </div>
              <StepExtra recipe={recipe} servings={servings} step={step} onDone={onTimerDone} onRunning={setTimerRunning} />
            </div>
          </section>

          <footer className="brew-footer sticky bottom-0 z-[3] mt-auto flex flex-col gap-gutter-sm px-[26px] pt-gutter-lg pb-[calc(24px+env(safe-area-inset-bottom))]">
            {wake.supported && wake.active && (
              <p className="cap text-center text-muted">Ekran açık kalacak</p>
            )}
            <div className="flex items-center gap-[10px]">
              <IconButton icon="arrow_back" size="lg" variant="outline" onClick={onBack}
                label={index === 0 ? 'Tarife dön' : 'Önceki adım'} />
              <Button arrow onClick={onNext} className={cx('min-w-0 flex-1', timerDone && 'brew-next-ready')}>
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
    <dl className="flex gap-[22px]">
      {liquid && (
        <div className="flex flex-col gap-1 text-right">
          <dt className="cap text-muted">{liquid.label}</dt>
          <dd className="font-display text-[26px] leading-none tabular-nums">{liquid.value}<span className="font-sans text-[14px] text-muted">{liquid.unit}</span></dd>
        </div>
      )}
      <div className="flex flex-col gap-1 text-right">
        <dt className="cap text-muted">Isı</dt>
        <dd className="font-display text-[26px] leading-none tabular-nums">{recipe.waterTempC}<span className="font-sans text-[14px] text-muted">°</span></dd>
      </div>
    </dl>
  );
}

function StepExtra({ recipe, servings, step, onDone, onRunning }:
  { recipe: Recipe; servings: number; step: RecipeStep; onDone: () => void; onRunning: (r: boolean) => void }) {
  if (step.seconds) return <StepTimer seconds={step.seconds} onDone={onDone} onRunning={onRunning} stats={<Stats recipe={recipe} servings={servings} />} />;
  const wait = longWaitLabel(step.text);
  return (
    <div className="hairline-y flex items-center justify-between gap-gutter-md py-[18px]">
      {wait ? (
        <div className="flex flex-col gap-1">
          <span className="cap text-muted">Bekleme</span>
          <span className="font-display text-[44px] leading-none tabular-nums">{wait}</span>
          <span className="text-[13px] text-muted">Sayaç yok, hazır olunca devam et</span>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <span className="cap text-muted">Süre</span>
          <span className="font-display text-[26px] leading-none text-text-2">Kendi hızında</span>
        </div>
      )}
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

  const label = { idle: 'Hazır olunca başlat', running: 'Demleniyor…', paused: 'Duraklatıldı', done: 'Süre doldu' }[status];
  const pct = Math.min(100, t.progress * 100);

  return (
    <div className="flex flex-col">
      <div className="hairline-y flex items-center justify-between gap-gutter-md py-[18px]">
        <div className="flex flex-col gap-1">
          <span className="cap text-muted">Kalan</span>
          <span role="timer" aria-label={`Kalan süre ${formatSeconds(t.remainingMs / 1000)}`}
            className={cx('font-display text-[52px] leading-none tabular-nums', done && 'text-accent')}>
            {formatSeconds(t.remainingMs / 1000)}
          </span>
        </div>
        {stats}
      </div>
      {/* ince krema ilerleme çizgisi */}
      <div className="relative -mt-px h-0.5 rounded-[1px] bg-hairline" aria-hidden="true">
        <span className={cx('brew-progress absolute inset-y-0 left-0 rounded-[1px]', running && 'transition-[width] duration-200 ease-linear')}
          style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-gutter-sm pt-gutter-md">
        <Button size="sm" variant={running ? 'outline' : 'accent'} onClick={running ? t.pause : t.start}
          icon={running ? 'pause' : done ? 'replay' : 'play_arrow'}
          aria-label={running ? 'Duraklat' : done ? 'Yeniden başlat' : status === 'paused' ? 'Devam et' : 'Başlat'}>
          {running ? 'Duraklat' : done ? 'Yeniden' : status === 'paused' ? 'Devam et' : 'Başlat'}
        </Button>
        <Button size="sm" variant="outline" onClick={t.addTen} aria-label="10 saniye ekle" className="tabular-nums">+10 sn</Button>
        <span className={cx('cap ml-auto truncate', done ? 'text-accent' : 'text-muted')}>{label}</span>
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
