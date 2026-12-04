// Ekranlar arası kısa bildirim ("Hoş geldin, Ayşe!"). Basit modül deposu; AppLayout gösterir.
import { useSyncExternalStore } from 'react';

export interface FlashMessage {
  id: number;
  text: string;
}

let current: FlashMessage | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function flash(text: string) {
  current = { id: ++seq, text };
  emit();
}

export function dismissFlash(id?: number) {
  if (!current || (id !== undefined && current.id !== id)) return;
  current = null;
  emit();
}

export function useFlash(): FlashMessage | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}
