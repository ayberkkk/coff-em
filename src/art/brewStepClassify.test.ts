import { describe, expect, it } from 'vitest';
import { recipes } from '../content/recipes';
import { BREW_ACTIONS, classifyStep, stepEquipment, type BrewAction } from './brewStepClassify';

/** Tüm tarif adımları için beklenen hareket (içerik değişirse bilinçli güncellenmeli). */
const EXPECTED: Record<string, BrewAction[]> = {
  'turk-kahvesi': ['pour', 'stir', 'heat', 'serve', 'heat', 'serve', 'serve'],
  'sutlu-turk-kahvesi': ['pour', 'stir', 'heat', 'serve', 'heat', 'serve'],
  v60: ['heat', 'rinse', 'add-coffee', 'bloom', 'pour', 'pour', 'steep', 'serve'],
  aeropress: ['heat', 'rinse', 'stir', 'steep', 'press', 'serve'],
  'french-press': ['heat', 'pour', 'steep', 'stir', 'press', 'serve'],
  'soguk-demleme': ['add-coffee', 'stir', 'wait-long', 'press', 'serve'],
  'moka-pot': ['pour', 'add-coffee', 'other', 'heat', 'heat', 'serve'],
  'moka-latte': ['add-coffee', 'heat', 'heat', 'steam-milk', 'steam-milk', 'serve'],
  'moka-americano': ['add-coffee', 'heat', 'heat', 'pour'],
  espresso: ['heat', 'grind', 'press', 'brew-espresso', 'brew-espresso', 'serve'],
  americano: ['pour', 'press', 'brew-espresso', 'serve'],
  latte: ['heat', 'brew-espresso', 'steam-milk', 'steam-milk', 'steam-milk', 'pour'],
  cappuccino: ['heat', 'brew-espresso', 'steam-milk', 'steam-milk', 'pour'],
  'flat-white': ['heat', 'brew-espresso', 'steam-milk', 'steam-milk', 'pour'],
  mocha: ['pour', 'brew-espresso', 'stir', 'steam-milk', 'pour'],
  'karamel-latte': ['pour', 'brew-espresso', 'steam-milk', 'pour', 'pour'],
  'buzlu-latte': ['pour', 'pour', 'brew-espresso', 'serve'],
  'hazir-kahve': ['heat', 'stir', 'stir'],
  'sutlu-hazir-kahve': ['heat', 'heat', 'stir', 'stir'],
  'dalgona': ['pour', 'stir', 'serve', 'stir'],
  'frappe': ['pour', 'stir', 'serve', 'serve'],
  'kavanoz-cold-brew': ['pour', 'stir', 'wait-long', 'pour', 'serve'],
  'tencerede-kahve': ['heat', 'stir', 'steep', 'serve', 'serve'],
  'kahveli-muz-shake': ['stir', 'pour', 'stir', 'serve'],
  'hazir-kahve-mocha': ['stir', 'heat', 'stir', 'serve'],
  'kavanoz-latte': ['pour', 'heat', 'pour', 'add-coffee'],
  'dibek-kahvesi': ['stir', 'heat', 'serve', 'serve'],
  'menengic-kahvesi': ['stir', 'heat', 'serve'],
  'kakuleli-turk-kahvesi': ['stir', 'heat', 'serve', 'serve'],
  'french-press-latte': ['add-coffee', 'press', 'heat', 'steam-milk', 'pour'],
  'cafe-au-lait': ['add-coffee', 'heat', 'press', 'pour'],
  'kahve-tonik': ['pour', 'pour', 'stir'],
  'balli-tarcinli-kahve': ['pour', 'steep', 'press', 'stir'],
  'affogato': ['pour', 'heat', 'serve', 'serve'],
  'vietnam-kahvesi': ['pour', 'heat', 'stir', 'serve'],
  'shakerato': ['heat', 'pour', 'stir', 'serve'],
  'viyana-kahvesi': ['heat', 'serve', 'pour', 'serve'],
  'buzlu-americano': ['heat', 'pour', 'stir'],
};

describe('classifyStep — tüm tarifler', () => {
  const rows: string[] = [];
  for (const r of recipes) {
    it(`${r.id}`, () => {
      const got = r.steps.map((s) => classifyStep(s.text, r.equipment));
      r.steps.forEach((s, i) =>
        rows.push(`${`${r.id}#${i + 1}`.padEnd(22)} ${got[i].padEnd(14)} ${stepEquipment(s.text, r.equipment).padEnd(12)} ${s.text.slice(0, 60)}`),
      );
      expect(got).toEqual(EXPECTED[r.id]);
    });
  }
  it('her tarif beklenti tablosunda; "other" yalnızca bilinçli istisna', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(recipes.map((r) => r.id).sort());
    const others = Object.values(EXPECTED).flat().filter((a) => a === 'other');
    expect(others.length).toBeLessThanOrEqual(1); // moka-pot#3 "vidala"
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BREW_TABLE) console.log(`\n${rows.join('\n')}`);
  });
  it('tüm hareketler geçerli', () => {
    for (const a of Object.values(EXPECTED).flat()) expect(BREW_ACTIONS).toContain(a);
  });
});

describe('classifyStep — kelime kuralları', () => {
  it('olumsuz fiil biçimlerini yakalamaz', () => {
    expect(classifyStep('Huniyi doldur, parmağınla düzle ama bastırma.')).toBe('add-coffee');
    expect(classifyStep('Karıştırmadan servis et.')).toBe('serve');
    expect(classifyStep('Sütü ılıt; kaynatma.')).toBe('heat');
  });
  it('büyük harf ve Türkçe karakterler', () => {
    expect(classifyStep('KAHVEYİ TAZE ÇEK')).toBe('grind');
    expect(classifyStep('Çekirdekleri öğüt')).toBe('grind');
  });
  it('eşleşme yoksa other', () => {
    expect(classifyStep('Derin bir nefes al.')).toBe('other');
  });
});

describe('stepEquipment', () => {
  it('adımda anılan kabı tercih eder', () => {
    expect(stepEquipment('Sütü küçük bir cezvede ısıt', 'moka')).toBe('cezve');
    expect(stepEquipment("Sütü french press'e dök", 'moka')).toBe('frenchpress');
    expect(stepEquipment('Kupaya 150 ml sıcak su koy.', 'espresso')).toBe('none');
    expect(stepEquipment("AeroPress'i kupanın üzerine koy.", 'aeropress')).toBe('aeropress');
    expect(stepEquipment('Suyu dök.', 'v60')).toBe('v60');
  });
});
