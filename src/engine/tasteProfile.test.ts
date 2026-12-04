import { describe, expect, it } from 'vitest';
import type { TasteVector } from '../content/types';
import { entry } from './__fixtures__';
import { computeTasteProfile, similarity, summarizeProfile, type TasteProfile } from './tasteProfile';

const tv = (acidity: number, body: number, sweetness: number, bitterness: number): TasteVector => ({
  acidity,
  body,
  sweetness,
  bitterness,
});

const profile = (over: Partial<TasteProfile> = {}): TasteProfile => ({
  vector: tv(3, 3, 3, 3),
  topTags: [],
  favoriteDrinkIds: [],
  avgRating: 3,
  count: 5,
  tastedCount: 5,
  ...over,
});

describe('computeTasteProfile', () => {
  it('tat bilgili kayıt 3ten azsa null', () => {
    const entries = [
      entry({ rating: 5, taste: tv(3, 3, 3, 3) }),
      entry({ rating: 5, taste: tv(3, 3, 3, 3) }),
      entry({ rating: 5 }),
      entry({ rating: 5 }),
    ];
    expect(computeTasteProfile(entries)).toBeNull();
    expect(computeTasteProfile([])).toBeNull();
  });

  it('yüksek puanlar vektörü kendi yönüne çeker', () => {
    const p = computeTasteProfile([1, 2, 3].map(() => entry({ rating: 5, taste: tv(2, 5, 4, 3) })))!;
    expect(p.vector).toEqual(tv(2, 5, 4, 3));
  });

  it('düşük puan vektörü o tattan uzaklaştırır', () => {
    const entries = [
      entry({ rating: 5, taste: tv(3, 3, 3, 3) }),
      entry({ rating: 5, taste: tv(3, 3, 3, 3) }),
      entry({ rating: 1, taste: tv(5, 3, 3, 3) }),
    ];
    const p = computeTasteProfile(entries)!;
    expect(p.vector.acidity).toBeLessThan(3);
    expect(p.vector.body).toBe(3);
  });

  it('değerleri 1-5 arasında tutar', () => {
    const entries = [
      entry({ rating: 5, taste: tv(5, 5, 5, 5) }),
      entry({ rating: 1, taste: tv(1, 1, 1, 1) }),
      entry({ rating: 1, taste: tv(1, 1, 1, 1) }),
    ];
    const p = computeTasteProfile(entries)!;
    for (const v of Object.values(p.vector)) {
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(5);
    }
    expect(p.vector.body).toBe(5);
  });

  it('notları puana göre ağırlıklandırır, sevilmeyenleri dışarıda bırakır', () => {
    const t = tv(3, 3, 3, 3);
    const entries = [
      entry({ rating: 5, taste: t, tags: ['chocolatey', 'nutty'] }),
      entry({ rating: 4, taste: t, tags: ['chocolatey'] }),
      entry({ rating: 1, taste: t, tags: ['fruity'] }),
      entry({ rating: 2, taste: t, tags: ['nutty'] }),
    ];
    const p = computeTasteProfile(entries)!;
    expect(p.topTags).toEqual(['chocolatey', 'nutty']);
  });

  it('favoriler, ortalama puan ve sayılar', () => {
    const t = tv(3, 3, 3, 3);
    const entries = [
      entry({ rating: 5, taste: t, drinkId: 'v60', favorite: true }),
      entry({ rating: 4, taste: t, drinkId: 'latte', favorite: true }),
      entry({ rating: 5, taste: t, drinkId: 'latte', favorite: true }),
      entry({ rating: 2, drinkId: 'espresso' }),
    ];
    const p = computeTasteProfile(entries)!;
    expect(p.favoriteDrinkIds).toEqual(['latte', 'v60']);
    expect(p.avgRating).toBe(4);
    expect(p.count).toBe(4);
    expect(p.tastedCount).toBe(3);
  });
});

describe('similarity', () => {
  it('aynı vektör 1, zıt uçlar 0', () => {
    expect(similarity(tv(2, 4, 3, 1), tv(2, 4, 3, 1))).toBe(1);
    expect(similarity(tv(1, 1, 1, 1), tv(5, 5, 5, 5))).toBe(0);
  });

  it('simetrik ve [0,1] aralığında', () => {
    const a = tv(1, 4, 2, 5);
    const b = tv(3, 2, 5, 1);
    const s = similarity(a, b);
    expect(s).toBe(similarity(b, a));
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(1);
  });

  it('yakın vektör uzak olandan daha benzer', () => {
    const base = tv(2, 5, 2, 4);
    expect(similarity(base, tv(2, 4, 2, 4))).toBeGreaterThan(similarity(base, tv(4, 2, 3, 2)));
  });
});

describe('summarizeProfile', () => {
  it('gövdeli + düşük asidite + çikolata + tatlı', () => {
    const lines = summarizeProfile(
      profile({ vector: tv(1.8, 4.4, 4, 3), topTags: ['chocolatey'] }),
    );
    expect(lines).toContain('Gövdeli, düşük asiditeli kahveleri seviyorsun.');
    expect(lines).toContain('Çikolatamsı notlara bayılıyorsun.');
    expect(lines).toContain('Tatlı tarafın ağır basıyor.');
  });

  it('iki not tek cümlede birleşir', () => {
    const lines = summarizeProfile(profile({ topTags: ['fruity', 'floral'] }));
    expect(lines).toContain('Meyvemsi ve çiçeksi notlara bayılıyorsun.');
  });

  it('hafif ve parlak profil', () => {
    const lines = summarizeProfile(profile({ vector: tv(4.2, 2, 3, 1.5) }));
    expect(lines).toContain('Hafif gövdeli, parlak asiditeli kahveleri seviyorsun.');
    expect(lines).toContain('Acılığı pek sevmiyorsun.');
  });

  it('nötr profilde dengeli bir cümle döner', () => {
    expect(summarizeProfile(profile())).toEqual(['Damak zevkin dengeli; her şeye açıksın.']);
  });

  it('yüksek ortalama puan memnuniyet cümlesi ekler', () => {
    expect(summarizeProfile(profile({ avgRating: 4.3 }))).toContain('Kahvelerinden genelde çok memnunsun.');
  });
});
