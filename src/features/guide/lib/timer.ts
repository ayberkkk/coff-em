// Demleme modu geri sayımı — saf durum makinesi.
// Süre tik saymakla değil, Date.now() tabanlı bitiş zamanıyla (deadline) hesaplanır;
// sekme arka plana alınıp setInterval yavaşlasa da kalan süre doğru kalır.

export type TimerStatus = 'idle' | 'running' | 'paused' | 'done';

export interface TimerState {
  status: TimerStatus;
  /** Halka ilerlemesi için toplam süre (+10 sn ile büyür) */
  totalMs: number;
  /** running değilken kalan süre */
  remainingMs: number;
  /** running iken bitiş anı (epoch ms) */
  deadline: number | null;
}

export function createTimer(durationMs: number): TimerState {
  const d = Math.max(0, durationMs);
  return { status: 'idle', totalMs: d, remainingMs: d, deadline: null };
}

export function remainingMs(t: TimerState, now: number): number {
  if (t.status === 'running' && t.deadline !== null) return Math.max(0, t.deadline - now);
  return t.status === 'done' ? 0 : t.remainingMs;
}

/** 0 → 1 arası tamamlanma oranı */
export function progress(t: TimerState, now: number): number {
  if (t.totalMs <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - remainingMs(t, now) / t.totalMs));
}

export function start(t: TimerState, now: number): TimerState {
  if (t.status === 'running') return t;
  if (t.status === 'done') {
    // Bitmiş sayacı baştan başlat
    return { status: 'running', totalMs: t.totalMs, remainingMs: t.totalMs, deadline: now + t.totalMs };
  }
  if (t.remainingMs <= 0) return { ...t, status: 'done', remainingMs: 0, deadline: null };
  return { ...t, status: 'running', deadline: now + t.remainingMs };
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.status !== 'running') return t;
  const rem = remainingMs(t, now);
  if (rem <= 0) return { ...t, status: 'done', remainingMs: 0, deadline: null };
  return { ...t, status: 'paused', remainingMs: rem, deadline: null };
}

export function reset(t: TimerState, durationMs?: number): TimerState {
  return createTimer(durationMs ?? t.totalMs);
}

/** +10 sn gibi süre ekleme. Bitmişse, eklenen süreyle yeniden çalışır. */
export function addTime(t: TimerState, ms: number, now: number): TimerState {
  if (ms <= 0) return t;
  switch (t.status) {
    case 'running':
      return { ...t, totalMs: t.totalMs + ms, deadline: (t.deadline ?? now) + ms };
    case 'done':
      return { status: 'running', totalMs: ms, remainingMs: ms, deadline: now + ms };
    default:
      return { ...t, totalMs: t.totalMs + ms, remainingMs: t.remainingMs + ms };
  }
}

/** Süre dolduysa done'a geçirir; değişiklik yoksa aynı nesneyi döndürür. */
export function tick(t: TimerState, now: number): TimerState {
  if (t.status === 'running' && t.deadline !== null && now >= t.deadline) {
    return { ...t, status: 'done', remainingMs: 0, deadline: null };
  }
  return t;
}
