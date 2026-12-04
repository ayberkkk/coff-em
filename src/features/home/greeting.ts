// Ana sayfa için saf yardımcılar: günün saatine göre selam ve kafein durumu etiketi.
import type { CaffeineLevel } from '../../engine';

export interface Greeting {
  title: string;
  subtitle: string;
}

/** 05-11 sabah, 11-18 gündüz, 18-23 akşam, 23-05 gece (yerel saat). */
export function greetingFor(now: Date): Greeting {
  const h = now.getHours();
  if (h >= 5 && h < 11) return { title: 'Günaydın!', subtitle: 'Bugün fincanında ne olsun?' };
  if (h >= 11 && h < 18) return { title: 'İyi günler!', subtitle: 'Bir kahve molası hak ettin.' };
  if (h >= 18 && h < 23) return { title: 'İyi akşamlar!', subtitle: 'Akşam için hafif bir fincana ne dersin?' };
  return { title: 'İyi geceler!', subtitle: 'Gece kuşu musun? Kafeinsiz bir şey iyi gider.' };
}

export interface CaffeineChip {
  label: string;
  /** Çip arka planı/yazı rengi */
  chipClass: string;
  /** İlerleme çubuğu rengi */
  barClass: string;
}

export function caffeineChip(level: CaffeineLevel): CaffeineChip {
  switch (level) {
    case 'over':
      return { label: 'Bugünlük yeter', chipClass: 'bg-error-container text-on-error-container', barClass: 'bg-error' };
    case 'near':
      return { label: 'Sınıra yakın', chipClass: 'bg-secondary-container text-on-secondary-container', barClass: 'bg-secondary' };
    default:
      return { label: 'Dengeli', chipClass: 'bg-tertiary-container text-on-tertiary-container', barClass: 'bg-tertiary' };
  }
}

/** Çubuk genişliği yüzdesi (0-100) */
export const barWidth = (pct: number) => Math.min(100, Math.max(0, pct));
