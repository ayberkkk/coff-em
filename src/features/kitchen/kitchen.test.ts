import { describe, expect, it } from 'vitest';
import { drinks, recipes } from '../../content';
import { PANTRY_ITEMS, RECIPE_NEEDS, isPantryItem, missingFor } from '../../content/pantry';
import { rankSuggestions } from '../../engine';
import { makeableRecipes, shouldAskKitchen } from './kitchen';

describe('mutfak', () => {
  it('her tarifin gerekenler listesi var ve geçerli', () => {
    expect(Object.keys(RECIPE_NEEDS).sort()).toEqual(recipes.map((r) => r.id).sort());
    for (const needs of Object.values(RECIPE_NEEDS)) for (const n of needs) expect(isPantryItem(n)).toBe(true);
  });

  it('eksik malzemeleri bulur; mutfak sorulmadıysa hiçbir şey eksik sayılmaz', () => {
    const dalgona = recipes.find((r) => r.id === 'dalgona')!;
    expect(missingFor(dalgona, ['hazir-kahve'])).toEqual(['seker', 'sut']);
    expect(missingFor(dalgona, null)).toEqual([]);
  });

  it('ekipmansız + yalnızca hazır kahve: sadece sade hazır kahve', () => {
    expect(makeableRecipes(recipes, ['none'], ['hazir-kahve']).map((r) => r.id)).toEqual(['hazir-kahve']);
  });

  it('her şey varsa tüm tarifler yapılabilir', () => {
    expect(makeableRecipes(recipes, ['cezve', 'v60', 'frenchpress', 'moka', 'aeropress', 'espresso'], PANTRY_ITEMS)).toHaveLength(recipes.length);
  });

  it('öneriler malzemesi olmayan tarifi seçmez', () => {
    const pantry = ['hazir-kahve', 'sut'] as const;
    const out = rankSuggestions(
      { mood: 'sweet', milk: 'any', time: 'relaxed', equipment: ['none'], pantry: [...pantry] },
      { drinks, recipes, entries: [], now: new Date(2026, 0, 5, 12) },
    );
    for (const s of out) if (s.recipe) expect(missingFor(s.recipe, [...pantry])).toEqual([]);
    expect(out.some((s) => s.recipe?.id === 'sutlu-hazir-kahve')).toBe(true);
  });

  it('yalnızca hiç sorulmadıysa ve "sonra" denmediyse sorar', () => {
    expect(shouldAskKitchen(null, null)).toBe(true);
    expect(shouldAskKitchen(null, '1')).toBe(false);
    expect(shouldAskKitchen([], null)).toBe(false);
    expect(shouldAskKitchen(undefined, null)).toBe(false);
  });
});
