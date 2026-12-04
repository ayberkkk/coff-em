import { describe, expect, it } from 'vitest';
import type { Drink, Entry } from '../content/types';
import { EVENING, MIDDAY, MORNING, drink, drinks, entry, recipe, recipes } from './__fixtures__';
import {
  EVENING_HINT,
  VARIETY_PENALTY,
  pickRecipe,
  rankSuggestions,
  recommend,
  type RecommendContext,
  type SuggestInput,
} from './recommend';

const ALL_GEAR: SuggestInput['equipment'] = ['cezve', 'frenchpress', 'v60', 'moka', 'espresso', 'aeropress'];

const input = (over: Partial<SuggestInput> = {}): SuggestInput => ({
  mood: 'wake',
  milk: 'any',
  time: 'relaxed',
  equipment: ALL_GEAR,
  ...over,
});

const ctx = (over: Partial<RecommendContext> = {}): RecommendContext => ({
  drinks,
  recipes,
  entries: [],
  now: MIDDAY,
  ...over,
});

const ids = (list: { drink: Drink }[]) => list.map((s) => s.drink.id);

describe('recommend — sert filtreler', () => {
  it("milk 'yes' yalnızca sütlü içecekleri döndürür", () => {
    const all = rankSuggestions(input({ milk: 'yes' }), ctx());
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((s) => s.drink.hasMilk)).toBe(true);
  });

  it("milk 'no' sütlüleri dışarıda bırakır", () => {
    const all = rankSuggestions(input({ milk: 'no' }), ctx());
    expect(all.length).toBeGreaterThan(0);
    expect(all.some((s) => s.drink.hasMilk)).toBe(false);
  });

  it("milk 'any' ikisini de kabul eder", () => {
    const all = rankSuggestions(input({ milk: 'any' }), ctx());
    expect(all.some((s) => s.drink.hasMilk)).toBe(true);
    expect(all.some((s) => !s.drink.hasMilk)).toBe(true);
  });

  it('yalnızca kullanıcının ekipmanıyla (ya da hazır) yapılabilen tarifleri seçer', () => {
    const all = rankSuggestions(input({ equipment: ['espresso'] }), ctx());
    expect(ids(all).sort()).toEqual(['decaf-latte', 'espresso', 'hazir-kahve', 'latte']);
    for (const s of all) {
      expect(s.relaxed).toBeUndefined();
      expect(['espresso', 'none']).toContain(s.recipe?.equipment);
    }
  });

  it("yalnızca 'none' seçilirse: dışarıda bulunabilenler + hazır tarifliler", () => {
    const all = rankSuggestions(input({ equipment: ['none'] }), ctx());
    expect(ids(all).sort()).toEqual(['decaf-latte', 'espresso', 'hazir-kahve', 'latte', 'turk-kahvesi']);
    const instant = all.find((s) => s.drink.id === 'hazir-kahve');
    expect(instant?.recipe?.id).toBe('r-instant');
    const outside = all.find((s) => s.drink.id === 'turk-kahvesi');
    expect(outside?.recipe).toBeUndefined();
    expect(outside?.reasons).toContain('Kafeden kolayca alabilirsin');
  });

  it('boş ekipman listesi de dışarıda modu sayılır', () => {
    expect(ids(rankSuggestions(input({ equipment: [] }), ctx())).sort()).toEqual(
      ids(rankSuggestions(input({ equipment: ['none'] }), ctx())).sort(),
    );
  });

  it('süre sınırı: 5 dk → en fazla 6 dk süren tarifler', () => {
    const gear: SuggestInput['equipment'] = ['espresso', 'frenchpress'];
    const quick = rankSuggestions(input({ equipment: gear, time: 5 }), ctx());
    expect(ids(quick)).not.toContain('french-press'); // 8 dk
    expect(quick.every((s) => (s.recipe?.totalMinutes ?? 0) <= 6)).toBe(true);
    const relaxed = rankSuggestions(input({ equipment: gear, time: 'relaxed' }), ctx());
    expect(ids(relaxed)).toContain('french-press');
  });

  it('süre sınırı: 2 dk → en fazla 3 dk', () => {
    const all = rankSuggestions(input({ time: 2 }), ctx());
    expect(ids(all.filter((s) => !s.relaxed)).sort()).toEqual(['espresso', 'hazir-kahve']);
    for (const s of all.filter((x) => !x.relaxed)) expect(s.recipe!.totalMinutes).toBeLessThanOrEqual(3);
  });

  it('dışarıdan alınan içeceklerde süre uygulanmaz', () => {
    const all = rankSuggestions(input({ equipment: ['none'], time: 2 }), ctx());
    const turk = all.find((s) => s.drink.id === 'turk-kahvesi');
    expect(turk).toBeDefined();
    expect(turk?.relaxed).toBeUndefined();
  });

  it('neverAgain işaretli içecek asla önerilmez', () => {
    const entries = [entry({ drinkId: 'french-press', neverAgain: true, rating: 1 })];
    const before = recommend(input(), ctx());
    expect(before?.main.drink.id).toBe('french-press');
    const all = rankSuggestions(input(), ctx({ entries }));
    expect(ids(all)).not.toContain('french-press');
  });

  it('hiç aday yoksa null döner', () => {
    const noMilkDrinks = drinks.filter((d) => !d.hasMilk);
    expect(recommend(input({ milk: 'yes' }), ctx({ drinks: noMilkDrinks }))).toBeNull();
  });
});

describe('recommend — gevşetme', () => {
  it('önce süreyi, sonra ekipmanı gevşetir', () => {
    const all = rankSuggestions(input({ equipment: ['frenchpress'], time: 2 }), ctx());
    const strict = all.filter((s) => !s.relaxed);
    const timeRelaxed = all.filter((s) => s.relaxed === 'time');
    const gearRelaxed = all.filter((s) => s.relaxed === 'equipment');

    expect(ids(strict)).toEqual(['hazir-kahve']);
    expect(ids(timeRelaxed)).toEqual(['french-press']);
    expect(timeRelaxed[0].recipe?.id).toBe('r-fp');
    expect(timeRelaxed[0].reasons).toContain('Biraz daha uzun sürer ama değer');
    expect(ids(gearRelaxed).sort()).toEqual(['decaf-latte', 'espresso', 'latte', 'turk-kahvesi']);
    for (const s of gearRelaxed) {
      expect(s.recipe).toBeUndefined();
      expect(s.reasons).toContain('Bunu kafeden alabilirsin');
    }
  });

  it('süre gevşetmesi 3 adaya yetiyorsa ekipman gevşetilmez', () => {
    const all = rankSuggestions(input({ equipment: ['frenchpress', 'v60'], time: 2 }), ctx());
    expect(all.some((s) => s.relaxed === 'equipment')).toBe(false);
    expect(ids(all.filter((s) => s.relaxed === 'time')).sort()).toEqual(['french-press', 'v60']);
  });

  it('yeterli aday varsa hiç gevşetme yapılmaz', () => {
    const all = rankSuggestions(input({ equipment: ['espresso'], time: 5 }), ctx());
    expect(all.length).toBeGreaterThanOrEqual(3);
    expect(all.some((s) => s.relaxed)).toBe(false);
  });

  it('gevşetilmiş adaylar sıkı eşleşmelerin gerisinde kalır', () => {
    const all = rankSuggestions(input({ equipment: ['frenchpress'], time: 2, mood: 'wake' }), ctx());
    // wake için french press skoru daha yüksek olsa da sıkı eşleşme (hazır kahve) önde
    expect(all[0].drink.id).toBe('hazir-kahve');
    expect(all[1].drink.id).toBe('french-press');
    expect(all.slice(2).every((s) => s.relaxed === 'equipment')).toBe(true);
    const fp = all.find((s) => s.drink.id === 'french-press')!;
    expect(fp.score).toBeGreaterThan(all[0].score);
  });

  it('süt tercihi asla gevşetilmez (az aday olsa bile)', () => {
    const all = rankSuggestions(input({ milk: 'yes', equipment: ['v60'], time: 2 }), ctx());
    expect(all.length).toBe(2);
    expect(all.every((s) => s.drink.hasMilk)).toBe(true);
    expect(all.every((s) => s.relaxed === 'equipment')).toBe(true);
  });

  it('neverAgain gevşetmede de geri gelmez', () => {
    const entries = [entry({ drinkId: 'latte', neverAgain: true })];
    const all = rankSuggestions(input({ milk: 'yes', equipment: ['v60'] }), ctx({ entries }));
    expect(ids(all)).toEqual(['decaf-latte']);
  });
});

describe('recommend — skor', () => {
  it('ruh hali eşleşmesi: light için düşük gövde/kafein öne çıkar', () => {
    const res = recommend(input({ mood: 'light' }), ctx());
    expect(['decaf-latte', 'v60']).toContain(res?.main.drink.id);
  });

  it('wake gerekçesinde kafein miktarı yazar', () => {
    const res = recommend(input({ mood: 'wake' }), ctx());
    expect(res?.main.reasons[0]).toBe('Uyanmana yardım eder: ~110 mg kafein');
  });

  it('akşam: kafein cezası sıralamayı değiştirir ve ipucu eklenir', () => {
    const noon = recommend(input(), ctx({ now: MIDDAY }))!;
    const night = recommend(input(), ctx({ now: EVENING }))!;
    expect(noon.main.drink.id).toBe('french-press');
    expect(noon.hint).toBeUndefined();
    expect(night.main.drink.id).not.toBe('french-press');
    expect(night.hint).toBe(EVENING_HINT);
    const fpNoon = rankSuggestions(input(), ctx({ now: MIDDAY })).find((s) => s.drink.id === 'french-press')!;
    const fpNight = rankSuggestions(input(), ctx({ now: EVENING })).find((s) => s.drink.id === 'french-press')!;
    expect(fpNight.score).toBeLessThan(fpNoon.score);
  });

  it('akşam düşük kafeinliyi gerekçeyle öne çıkarır', () => {
    const res = recommend(input({ mood: 'light' }), ctx({ now: EVENING }))!;
    expect(res.main.drink.id).toBe('decaf-latte');
    expect(res.main.reasons).toContain('Akşam için ideal: düşük kafein');
  });

  it('gece yarısından sonra (04:00) da akşam sayılır', () => {
    const res = recommend(input(), ctx({ now: new Date(2026, 2, 10, 4) }))!;
    expect(res.hint).toBe(EVENING_HINT);
  });

  it('sabah kafeinli içeceklere küçük bonus verir', () => {
    const score = (now: Date) => rankSuggestions(input(), ctx({ now })).find((s) => s.drink.id === 'espresso')!.score;
    expect(score(MORNING)).toBeGreaterThan(score(MIDDAY));
  });

  it('geçmişte yüksek puan verilen içecek öne geçer', () => {
    const base = recommend(input({ mood: 'enjoy', milk: 'no' }), ctx())!;
    expect(base.main.drink.id).toBe('turk-kahvesi');
    const entries = [entry({ drinkId: 'v60', rating: 5 }), entry({ drinkId: 'v60', rating: 5 })];
    const res = recommend(input({ mood: 'enjoy', milk: 'no' }), ctx({ entries }))!;
    expect(res.main.drink.id).toBe('v60');
    expect(res.main.reasons).toContain('Daha önce sevdin (ort. 5,0★)');
  });

  it('düşük puan içeceği geri iter', () => {
    const entries = [entry({ drinkId: 'turk-kahvesi', rating: 1 })];
    const res = recommend(input({ mood: 'enjoy', milk: 'no' }), ctx({ entries }))!;
    expect(res.main.drink.id).not.toBe('turk-kahvesi');
  });

  it('favori bonusu ve gerekçesi', () => {
    const entries = [entry({ drinkId: 'french-press', rating: 4, favorite: true })];
    const res = recommend(input({ mood: 'enjoy', milk: 'no' }), ctx({ entries }))!;
    expect(res.main.drink.id).toBe('french-press');
    expect(res.main.reasons).toContain('Favorilerinden');
  });

  it('son 48 saatte içilene çeşitlilik cezası uygulanır', () => {
    const scoreWith = (entries: Entry[]) =>
      rankSuggestions(input(), ctx({ entries })).find((s) => s.drink.id === 'espresso')!.score;
    const none = scoreWith([]);
    const old = scoreWith([entry({ drinkId: 'espresso', rating: 3, createdAt: MIDDAY.getTime() - 72 * 3600e3 })]);
    const recent = scoreWith([entry({ drinkId: 'espresso', rating: 3, createdAt: MIDDAY.getTime() - 2 * 3600e3 })]);
    expect(old).toBeCloseTo(none);
    expect(recent).toBeCloseTo(none - VARIETY_PENALTY);
  });

  it('öğrenilen tat profiline benzeyen içecek bonus alır', () => {
    const taste = { acidity: 2, body: 5, sweetness: 2, bitterness: 4 };
    const entries = [1, 2, 3].map(() => entry({ rating: 5, taste }));
    const all = rankSuggestions(input({ mood: 'enjoy' }), ctx({ entries }));
    const turk = all.find((s) => s.drink.id === 'turk-kahvesi')!;
    expect(all[0].drink.id).toBe('turk-kahvesi');
    expect(turk.reasons).toContain('Damak zevkine çok uygun');
  });

  it('en fazla 2 alternatif döner, ana öneri alternatiflerde tekrar etmez', () => {
    const res = recommend(input(), ctx())!;
    expect(res.alternatives).toHaveLength(2);
    expect(ids(res.alternatives)).not.toContain(res.main.drink.id);
    expect(res.main.score).toBeGreaterThanOrEqual(res.alternatives[0].score);
    expect(res.alternatives[0].score).toBeGreaterThanOrEqual(res.alternatives[1].score);
  });
});

describe('recommend — determinizm', () => {
  it('aynı girdi, katalog sırası farklı olsa da aynı sonucu verir', () => {
    const a = recommend(input({ mood: 'enjoy' }), ctx());
    const b = recommend(input({ mood: 'enjoy' }), ctx({ drinks: [...drinks].reverse(), recipes: [...recipes].reverse() }));
    expect(b).toEqual(a);
  });

  it('eşit skorlarda drink.id artan sırayla', () => {
    const twin = (id: string) => drink(id, { moods: ['wake'], recipeIds: ['r-espresso'] });
    const all = rankSuggestions(input(), ctx({ drinks: [twin('b'), twin('c'), twin('a')] }));
    expect(ids(all)).toEqual(['a', 'b', 'c']);
    expect(all[0].score).toBe(all[2].score);
  });
});

describe('recommend — tarif seçimi', () => {
  it('süre sınırına uyan tarifi seçer', () => {
    const latte = rankSuggestions(input({ milk: 'yes', equipment: ['moka', 'espresso'], time: 5 }), ctx()).find(
      (s) => s.drink.id === 'latte',
    );
    expect(latte?.recipe?.id).toBe('r-latte');
  });

  it('yalnızca yapılabilen tarifi seçer', () => {
    const latte = rankSuggestions(input({ milk: 'yes', equipment: ['moka'] }), ctx()).find(
      (s) => s.drink.id === 'latte',
    );
    expect(latte?.recipe?.id).toBe('r-latte-moka');
  });

  it('süre gevşetildiğinde de en kısa yapılabilen tarif', () => {
    const latte = rankSuggestions(input({ milk: 'yes', equipment: ['moka'], time: 2 }), ctx()).find(
      (s) => s.drink.id === 'latte',
    );
    expect(latte?.relaxed).toBe('time');
    expect(latte?.recipe?.id).toBe('r-latte-moka');
  });

  it('pickRecipe: sınır içindekiler arasında en kısa, yoksa genel en kısa', () => {
    const rs = [recipe('a', 'v60', 6), recipe('b', 'v60', 4), recipe('c', 'v60', 10)];
    expect(pickRecipe(rs, 6)?.id).toBe('b');
    expect(pickRecipe([rs[0], rs[2]], 3)?.id).toBe('a');
    expect(pickRecipe([], 3)).toBeUndefined();
  });
});
