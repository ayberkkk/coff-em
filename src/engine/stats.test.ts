import { describe, expect, it } from 'vitest';
import { at, entry, recipes } from './__fixtures__';
import { heatmap, localDateKey, monthStats } from './stats';

describe('monthStats', () => {
  const entries = [
    entry({ rating: 5, recipeId: 'r-espresso', createdAt: at(2026, 3, 1, 8).getTime() }),
    entry({ rating: 4, recipeId: 'r-latte', createdAt: at(2026, 3, 15, 9).getTime() }),
    entry({ rating: 3, place: { kind: 'cafe', name: 'Köşe' }, createdAt: at(2026, 3, 20).getTime() }),
    entry({ rating: 4, recipeId: 'r-instant', createdAt: at(2026, 3, 31, 23, 30).getTime() }),
    // Diğer aylar
    entry({ rating: 1, place: { kind: 'cafe', name: 'X' }, createdAt: at(2026, 2, 28, 23, 59).getTime() }),
    entry({ rating: 1, place: { kind: 'cafe', name: 'Y' }, createdAt: at(2026, 4, 1, 0, 0).getTime() }),
  ];

  it('ayın kayıtlarını sayar, ortalama puan ve en sık yöntemi bulur', () => {
    expect(monthStats(entries, at(2026, 3, 10), recipes)).toEqual({
      count: 4,
      topMethod: 'espresso',
      avgRating: 4,
    });
  });

  it('kafe yöntemi olarak sayılır', () => {
    const cafes = [1, 2].map((d) =>
      entry({ place: { kind: 'cafe', name: 'K' }, createdAt: at(2026, 5, d).getTime() }),
    );
    const s = monthStats([...cafes, entry({ recipeId: 'r-v60', createdAt: at(2026, 5, 3).getTime() })], at(2026, 5, 1), recipes);
    expect(s.topMethod).toBe('cafe');
  });

  it('boş ay', () => {
    expect(monthStats(entries, at(2026, 7, 1), recipes)).toEqual({ count: 0, topMethod: null, avgRating: null });
  });
});

describe('heatmap', () => {
  it('varsayılan 12 hafta = 84 gün, bitiş günü dahil, artan sırada', () => {
    const end = at(2026, 3, 10, 15);
    const cells = heatmap([], end);
    expect(cells).toHaveLength(84);
    expect(cells[83].date).toBe('2026-03-10');
    expect(cells[0].date).toBe(localDateKey(new Date(2026, 2, 10 - 83)));
    expect(cells.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.date))).toBe(true);
    expect(new Set(cells.map((c) => c.date)).size).toBe(84);
  });

  it('hafta sayısı parametresi', () => {
    expect(heatmap([], at(2026, 3, 10), 4)).toHaveLength(28);
  });

  it('kayıtları yerel güne göre sayar, pencere dışını yok sayar', () => {
    const entries = [
      entry({ createdAt: at(2026, 3, 10, 0, 5).getTime() }),
      entry({ createdAt: at(2026, 3, 10, 23, 55).getTime() }),
      entry({ createdAt: at(2026, 3, 9, 23, 55).getTime() }),
      entry({ createdAt: at(2026, 3, 11, 0, 5).getTime() }), // gelecekte
      entry({ createdAt: at(2025, 1, 1).getTime() }), // çok eski
    ];
    const cells = heatmap(entries, at(2026, 3, 10, 12), 1);
    expect(cells.map((c) => c.count)).toEqual([0, 0, 0, 0, 0, 1, 2]);
    expect(cells.reduce((s, c) => s + c.count, 0)).toBe(3);
  });

  it('localDateKey yerel tarihi kullanır', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
