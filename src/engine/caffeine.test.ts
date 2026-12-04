import { describe, expect, it } from 'vitest';
import { at, entry } from './__fixtures__';
import { caffeineOnDay, caffeineStatus } from './caffeine';

describe('caffeineOnDay', () => {
  it('yalnızca aynı yerel günün kayıtlarını toplar', () => {
    const entries = [
      entry({ caffeineMg: 100, createdAt: at(2026, 3, 9, 23, 59).getTime() }),
      entry({ caffeineMg: 65, createdAt: at(2026, 3, 10, 0, 30).getTime() }),
      entry({ caffeineMg: 120, createdAt: at(2026, 3, 10, 23, 30).getTime() }),
      entry({ caffeineMg: 80, createdAt: at(2026, 3, 11, 0, 0).getTime() }),
    ];
    expect(caffeineOnDay(entries, at(2026, 3, 10, 12))).toBe(185);
    expect(caffeineOnDay(entries, at(2026, 3, 12))).toBe(0);
  });
});

describe('caffeineStatus', () => {
  it('sıfır kafein: ok', () => {
    const s = caffeineStatus(0, 400);
    expect(s).toMatchObject({ pct: 0, level: 'ok' });
    expect(s.message).toBe('Bugün henüz kafein almadın.');
  });

  it('%75 altı ok', () => {
    const s = caffeineStatus(299, 400);
    expect(s.level).toBe('ok');
    expect(s.pct).toBe(74);
    expect(s.message).toContain('299 / 400 mg');
  });

  it('%75 ve üstü near', () => {
    expect(caffeineStatus(300, 400)).toMatchObject({ pct: 75, level: 'near' });
    const atLimit = caffeineStatus(400, 400);
    expect(atLimit).toMatchObject({ pct: 100, level: 'near' });
    expect(atLimit.message).toContain('Sınıra yaklaşıyorsun');
  });

  it('sınırın üstü over', () => {
    const s = caffeineStatus(520, 400);
    expect(s).toMatchObject({ pct: 130, level: 'over' });
    expect(s.message).toContain('sınırı aştın');
  });

  it('sınır 0 ise kafein varsa over', () => {
    expect(caffeineStatus(10, 0).level).toBe('over');
    expect(caffeineStatus(0, 0).level).toBe('ok');
  });
});
