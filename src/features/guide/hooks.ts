import { useEffect, useMemo, useRef, useState } from 'react';
import { addTime, createTimer, pause, progress, remainingMs, reset, start, tick, type TimerState } from './lib/timer';

/**
 * Geri sayım: saf timer modülünü React'e bağlar. Arayüz 200 ms'de bir tazelenir ama süre
 * Date.now() bitiş anından hesaplanır; sekme arka planda kalsa da doğru kalır.
 */
export function useCountdown(durationSec: number, onDone?: () => void) {
  const durationMs = durationSec * 1000;
  const [timer, setTimer] = useState<TimerState>(() => createTimer(durationMs));
  const [now, setNow] = useState(() => Date.now());
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    if (timer.status !== 'running') return;
    const update = () => {
      const n = Date.now();
      setNow(n);
      setTimer((t) => tick(t, n));
    };
    const id = window.setInterval(update, 200);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [timer.status]);

  const prevStatus = useRef(timer.status);
  useEffect(() => {
    if (prevStatus.current === 'running' && timer.status === 'done') onDoneRef.current?.();
    prevStatus.current = timer.status;
  }, [timer.status]);

  const actions = useMemo(() => {
    const at = (fn: (t: TimerState, n: number) => TimerState) => () => {
      const n = Date.now();
      setNow(n);
      setTimer((t) => fn(t, n));
    };
    return {
      start: at(start),
      pause: at(pause),
      reset: () => setTimer((t) => reset(t, durationMs)),
      addTen: at((t, n) => addTime(t, 10_000, n)),
    };
  }, [durationMs]);

  return { timer, remainingMs: remainingMs(timer, now), progress: progress(timer, now), ...actions };
}

/**
 * Screen Wake Lock: ekran bu bileşen ekrandayken kararmaz. Sekme gizlenince tarayıcı kilidi bırakır;
 * görünür olunca yeniden alınır. Desteklenmiyorsa sessizce hiçbir şey yapmaz.
 */
export function useWakeLock(): { supported: boolean; active: boolean } {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!supported) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;
    let pending = false;

    const acquire = async () => {
      if (cancelled || pending || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
      pending = true;
      try {
        const s = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void s.release();
          return;
        }
        sentinel = s;
        setActive(true);
        s.addEventListener('release', () => {
          if (!cancelled) setActive(false);
        });
      } catch {
        if (!cancelled) setActive(false);
      } finally {
        pending = false;
      }
    };

    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      if (sentinel && !sentinel.released) sentinel.release().catch(() => {});
    };
  }, [supported]);

  return { supported, active };
}
