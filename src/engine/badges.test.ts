import { describe, expect, it } from 'vitest';
import type { Entry, Place } from '../content/types';
import { BADGE_DEFS, computeBadges, localDayNumber, type Badge, type BadgeId } from './badges';
import { recipe } from './__fixtures__';

const recipes = [
  recipe('r-cezve', 'cezve', 5),
  recipe('r-v60', 'v60', 5),
  recipe('r-moka', 'moka', 8),
  recipe('r-fp', 'frenchpress', 8),
  recipe('r-espresso', 'espresso', 2),
];

let seq = 0;
/** Yerel saatle kayıt: at(2026, 3, 5, 9, 30) → 5 Nisan 2026 09:30. */
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();

function entry(createdAt: number, over: Partial<Entry> = {}): Entry {
  seq += 1;
  return {
    id: `e${seq}`,
    createdAt,
    name: 'Kahve',
    place: { kind: 'home' },
    rating: 4,
    tags: [],
    caffeineMg: 80,
    favorite: false,
    neverAgain: false,
    ...over,
  };
}

const NOW = new Date(2026, 11, 31, 23, 0);
const get = (badges: Badge[], id: BadgeId) => {
  const b = badges.find((x) => x.id === id);
  if (!b) throw new Error(`rozet yok: ${id}`);
  return b;
};
const run = (entries: Entry[], now = NOW) => computeBadges(entries, recipes, now);

describe('computeBadges — genel', () => {
  it('boş günlükte tüm rozetler kilitli ve ilerleme 0', () => {
    const badges = run([]);
    expect(badges).toHaveLength(BADGE_DEFS.length);
    expect(badges.length).toBeGreaterThanOrEqual(12);
    for (const b of badges) {
      expect(b.unlocked).toBe(false);
      expect(b.unlockedAt).toBeUndefined();
      expect(b.progress.current).toBe(0);
      expect(b.progress.target).toBeGreaterThan(0);
      expect(b.title).not.toBe('');
      expect(b.description).not.toBe('');
    }
  });

  it('id\'ler benzersiz', () => {
    const ids = BADGE_DEFS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('girdi sırasından bağımsız; unlockedAt eşiği geçen kaydın zamanı', () => {
    const a = entry(at(2026, 5, 1, 9));
    const b = entry(at(2026, 5, 2, 9));
    const badges = run([b, a]);
    const first = get(badges, 'ilk-fincan');
    expect(first.unlocked).toBe(true);
    expect(first.unlockedAt).toBe(a.createdAt);
    expect(first.progress).toEqual({ current: 1, target: 1 });
  });

  it('now\'dan sonraki kayıtları saymaz', () => {
    const future = entry(at(2027, 1, 1));
    expect(get(run([future]), 'ilk-fincan').unlocked).toBe(false);
  });

  it('girdi dizisini değiştirmez', () => {
    const list = [entry(at(2026, 5, 2)), entry(at(2026, 5, 1))];
    const ids = list.map((e) => e.id);
    run(list);
    expect(list.map((e) => e.id)).toEqual(ids);
  });
});

describe('Haftalık ritüel (seri)', () => {
  const days = (start: [number, number, number], n: number, hour = 9) =>
    Array.from({ length: n }, (_, i) => entry(new Date(start[0], start[1] - 1, start[2] + i, hour).getTime()));

  it('7 gün üst üste açılır; unlockedAt 7. günün kaydı', () => {
    const list = days([2026, 3, 1], 7);
    const b = get(run(list), 'haftalik-rituel');
    expect(b.unlocked).toBe(true);
    expect(b.unlockedAt).toBe(list[6].createdAt);
    expect(b.progress).toEqual({ current: 7, target: 7 });
  });

  it('aynı günde birden çok kayıt seriyi uzatmaz', () => {
    const list = [...days([2026, 3, 1], 6), entry(at(2026, 3, 6, 20)), entry(at(2026, 3, 6, 21))];
    const b = get(run(list, new Date(2026, 2, 6, 22)), 'haftalik-rituel');
    expect(b.unlocked).toBe(false);
    expect(b.progress.current).toBe(6);
  });

  it('gece yarısı sınırı yerel saate göre: 23:59 ve 00:01 ardışık iki gün', () => {
    const list: Entry[] = [];
    for (let i = 0; i < 6; i++) list.push(entry(new Date(2026, 3, 1 + i, 23, 59).getTime()));
    // 7. gün: 6 Nisan 23:59'dan sadece iki dakika sonra, 7 Nisan 00:01
    list.push(entry(new Date(2026, 3, 7, 0, 1).getTime()));
    const b = get(run(list), 'haftalik-rituel');
    expect(b.unlocked).toBe(true);
    expect(b.unlockedAt).toBe(list[6].createdAt);
  });

  it('24 saatten az ama aynı gün: 00:01 ve 23:59 tek gün sayılır', () => {
    const list = [entry(at(2026, 4, 1, 0, 1)), entry(at(2026, 4, 1, 23, 59))];
    expect(get(run(list, new Date(2026, 3, 1, 23, 59)), 'haftalik-rituel').progress.current).toBe(1);
  });

  it('bir gün atlanınca seri sıfırlanır', () => {
    const list = [...days([2026, 3, 1], 4), ...days([2026, 3, 6], 3)]; // 5 Mart boş
    const b = get(run(list, new Date(2026, 2, 8, 20)), 'haftalik-rituel');
    expect(b.unlocked).toBe(false);
    expect(b.progress.current).toBe(3);
  });

  it('ay ve yıl sınırını aşan seri', () => {
    const list = days([2026, 12, 28], 7); // 28 Ara → 3 Oca
    const b = get(run(list, new Date(2027, 0, 3, 20)), 'haftalik-rituel');
    expect(b.unlocked).toBe(true);
    expect(new Date(b.unlockedAt!).getFullYear()).toBe(2027);
  });

  it('canlı ilerleme: bugün kayıt yoksa dünkü seri sürer, iki gün boşlukta 0 olur', () => {
    const list = days([2026, 3, 1], 4); // 1–4 Mart
    expect(get(run(list, new Date(2026, 2, 5, 8)), 'haftalik-rituel').progress.current).toBe(4);
    expect(get(run(list, new Date(2026, 2, 6, 8)), 'haftalik-rituel').progress.current).toBe(0);
  });

  it('açıldıktan sonra seri bozulsa da açık kalır', () => {
    const list = days([2026, 3, 1], 7);
    const b = get(run(list), 'haftalik-rituel');
    expect(b.unlocked).toBe(true);
    expect(b.progress.current).toBe(7);
  });
});

describe('localDayNumber', () => {
  it('ardışık yerel günler 1 fark eder, gün içinde sabittir', () => {
    expect(localDayNumber(new Date(2026, 2, 2, 0, 0)) - localDayNumber(new Date(2026, 2, 1, 23, 59))).toBe(1);
    expect(localDayNumber(new Date(2026, 2, 1, 0, 0))).toBe(localDayNumber(new Date(2026, 2, 1, 23, 59)));
  });
  it('yaz saati geçişi olan aylarda da tam gün sayar', () => {
    // Mart sonu / Ekim sonu birçok saat diliminde DST geçişi
    expect(localDayNumber(new Date(2026, 3, 1)) - localDayNumber(new Date(2026, 2, 1))).toBe(31);
    expect(localDayNumber(new Date(2026, 10, 1)) - localDayNumber(new Date(2026, 9, 1))).toBe(31);
  });
});

describe('Ayın kahvecisi', () => {
  const month = (y: number, m: number, n: number) =>
    Array.from({ length: n }, (_, i) => entry(new Date(y, m - 1, 1 + (i % 28), 8 + Math.floor(i / 28)).getTime()));

  it('aynı takvim ayında 30 kayıtla açılır', () => {
    const list = month(2026, 5, 30);
    const b = get(run(list), 'ayin-kahvecisi');
    expect(b.unlocked).toBe(true);
    const last = Math.max(...list.map((e) => e.createdAt));
    expect(b.unlockedAt).toBe(last);
  });

  it('iki aya bölünen 30 kayıt saymaz; canlı ilerleme bu ayın sayısı', () => {
    const list = [...month(2026, 5, 20), ...month(2026, 6, 15)];
    const inJune = get(run(list, new Date(2026, 5, 29)), 'ayin-kahvecisi');
    expect(inJune.unlocked).toBe(false);
    expect(inJune.progress).toEqual({ current: 15, target: 30 });
    const inJuly = get(run(list, new Date(2026, 6, 2)), 'ayin-kahvecisi');
    expect(inJuly.progress.current).toBe(0);
  });

  it('ayın son günü 23:59 ile sonraki ayın 00:00\'ı farklı aylardır', () => {
    const list = [...month(2026, 1, 29), entry(at(2026, 2, 1, 0, 0))];
    expect(get(run(list), 'ayin-kahvecisi').unlocked).toBe(false);
    const ok = [...month(2026, 1, 29), entry(at(2026, 1, 31, 23, 59))];
    expect(get(run(ok), 'ayin-kahvecisi').unlocked).toBe(true);
  });
});

describe('Çeşitlilik rozetleri', () => {
  it('Kâşif: 5 farklı içecek; tekrarlar sayılmaz', () => {
    const ids = ['latte', 'latte', 'espresso', 'v60', 'mocha'];
    const list = ids.map((d, i) => entry(at(2026, 5, 1 + i), { drinkId: d }));
    let b = get(run(list), 'kasif');
    expect(b.unlocked).toBe(false);
    expect(b.progress).toEqual({ current: 4, target: 5 });
    const fifth = entry(at(2026, 5, 9), { drinkId: 'cortado' });
    b = get(run([...list, fifth]), 'kasif');
    expect(b.unlocked).toBe(true);
    expect(b.unlockedAt).toBe(fifth.createdAt);
  });

  it('Kâşif: drinkId yoksa ad (büyük/küçük harf duyarsız) kullanılır', () => {
    const list = [
      entry(at(2026, 5, 1), { drinkId: undefined, name: 'Ihlamurlu Kahve' }),
      entry(at(2026, 5, 2), { drinkId: undefined, name: 'ıhlamurlu kahve ' }),
    ];
    expect(get(run(list), 'kasif').progress.current).toBe(1);
  });

  it('Dünya turu: 3 farklı bölge', () => {
    const list = [
      entry(at(2026, 5, 1), { regionId: 'kenya' }),
      entry(at(2026, 5, 2), { regionId: 'kenya' }),
      entry(at(2026, 5, 3)),
      entry(at(2026, 5, 4), { regionId: 'etiyopya' }),
    ];
    expect(get(run(list), 'dunya-turu').progress).toEqual({ current: 2, target: 3 });
    const third = entry(at(2026, 5, 5), { regionId: 'brezilya' });
    const b = get(run([...list, third]), 'dunya-turu');
    expect(b.unlocked).toBe(true);
    expect(b.unlockedAt).toBe(third.createdAt);
  });

  it('Kafe avcısı: farklı kafe adları, boşluk/harf farkı aynı kafe', () => {
    const cafe = (name: string): Place => ({ kind: 'cafe', name });
    const names = ['Kahve Durağı', 'kahve  durağı', 'Moda Kafe', 'Kat 3', '  ', 'Çekirdek'];
    const list = names.map((n, i) => entry(at(2026, 5, 1 + i), { place: cafe(n) }));
    expect(get(run(list), 'kafe-avcisi').progress).toEqual({ current: 4, target: 5 });
    const fifth = entry(at(2026, 5, 20), { place: cafe('Sahil') });
    expect(get(run([...list, fifth]), 'kafe-avcisi').unlockedAt).toBe(fifth.createdAt);
  });
});

describe('Sayaç rozetleri', () => {
  it('Ev baristası: yalnızca evdeki kayıtlar', () => {
    const list = [
      ...Array.from({ length: 9 }, (_, i) => entry(at(2026, 5, 1 + i))),
      entry(at(2026, 5, 15), { place: { kind: 'cafe', name: 'X' } }),
    ];
    expect(get(run(list), 'ev-baristasi').progress).toEqual({ current: 9, target: 10 });
    const tenth = entry(at(2026, 5, 20));
    const b = get(run([...list, tenth]), 'ev-baristasi');
    expect(b.unlocked).toBe(true);
    expect(b.unlockedAt).toBe(tenth.createdAt);
  });

  it('ekipman rozetleri recipe.equipment üzerinden sayılır', () => {
    const list = [
      ...Array.from({ length: 5 }, (_, i) => entry(at(2026, 6, 1 + i), { recipeId: 'r-cezve' })),
      ...Array.from({ length: 4 }, (_, i) => entry(at(2026, 6, 10 + i), { recipeId: 'r-v60' })),
      ...Array.from({ length: 5 }, (_, i) => entry(at(2026, 6, 15 + i), { recipeId: 'r-moka' })),
      entry(at(2026, 6, 25), { recipeId: 'r-fp' }),
      entry(at(2026, 6, 26), { recipeId: 'bilinmeyen' }),
      entry(at(2026, 6, 27), { recipeId: 'r-espresso' }),
    ];
    const badges = run(list);
    expect(get(badges, 'cezve-ustasi').unlocked).toBe(true);
    expect(get(badges, 'cezve-ustasi').unlockedAt).toBe(list[4].createdAt);
    expect(get(badges, 'v60-sevdalisi').progress).toEqual({ current: 4, target: 5 });
    expect(get(badges, 'moka-meraklisi').unlocked).toBe(true);
    expect(get(badges, 'french-press-dostu').progress.current).toBe(1);
  });

  it('Eleştirmen: tat vektörü ya da aroma etiketi olan kayıtlar', () => {
    const taste = { acidity: 3, body: 3, sweetness: 3, bitterness: 3 };
    const list = [
      ...Array.from({ length: 5 }, (_, i) => entry(at(2026, 7, 1 + i), { taste })),
      ...Array.from({ length: 4 }, (_, i) => entry(at(2026, 7, 10 + i), { tags: ['fruity'] })),
      entry(at(2026, 7, 20), { note: 'sadece not' }),
    ];
    expect(get(run(list), 'elestirmen').progress).toEqual({ current: 9, target: 10 });
    const tenth = entry(at(2026, 7, 21), { tags: ['nutty', 'caramel'] });
    expect(get(run([...list, tenth]), 'elestirmen').unlockedAt).toBe(tenth.createdAt);
  });
});

describe('Saat rozetleri (yerel saat)', () => {
  const unlocked = (h: number, m: number, id: BadgeId) => get(run([entry(at(2026, 8, 1, h, m))]), id).unlocked;

  it('Gece kuşu: 22:00 ve sonrası, gece yarısından sonra 03:59\'a kadar', () => {
    expect(unlocked(21, 59, 'gece-kusu')).toBe(false);
    expect(unlocked(22, 0, 'gece-kusu')).toBe(true);
    expect(unlocked(23, 59, 'gece-kusu')).toBe(true);
    expect(unlocked(1, 30, 'gece-kusu')).toBe(true);
    expect(unlocked(4, 0, 'gece-kusu')).toBe(false);
  });

  it('Erken kalkan: 04:00–06:59', () => {
    expect(unlocked(3, 59, 'erken-kalkan')).toBe(false);
    expect(unlocked(4, 0, 'erken-kalkan')).toBe(true);
    expect(unlocked(6, 59, 'erken-kalkan')).toBe(true);
    expect(unlocked(7, 0, 'erken-kalkan')).toBe(false);
  });

  it('unlockedAt ilk uygun kaydın zamanı', () => {
    const a = entry(at(2026, 8, 1, 12));
    const b = entry(at(2026, 8, 2, 23, 15));
    const c = entry(at(2026, 8, 3, 22, 30));
    expect(get(run([c, a, b]), 'gece-kusu').unlockedAt).toBe(b.createdAt);
  });
});
