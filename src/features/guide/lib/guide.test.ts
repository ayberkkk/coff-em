import { describe, expect, it } from 'vitest';
import { getRecipe, glossary, recipes } from '../../../content';
import type { GlossaryTerm } from '../../../content/types';
import {
  formatSeconds, formatStepDuration, longWaitLabel, recipeAmounts, recipeLongWait, showsGrind, splitStepText, tempLabel,
} from './recipeMeta';
import { clampServings, roundMl, scaleAmounts, scaleText } from './scale';
import { addTime, createTimer, pause, progress, remainingMs, reset, start, tick } from './timer';
import { normalizeTr, searchGlossary } from './search';

describe('recipeMeta', () => {
  it('espresso tariflerinde waterMl shot verimidir', () => {
    const a = recipeAmounts(getRecipe('latte')!);
    expect(a).toEqual({ coffeeG: 18, shotG: 36, milkMl: 200 });
  });
  it('americano üst suyu ayrıştırır', () => {
    expect(recipeAmounts(getRecipe('americano')!)).toEqual({ coffeeG: 18, shotG: 36, topUpMl: 150 });
    expect(recipeAmounts(getRecipe('moka-americano')!)).toEqual({ coffeeG: 17, brewWaterMl: 170, topUpMl: 100 });
  });
  it('filtre tarifinde demleme suyu döner', () => {
    expect(recipeAmounts(getRecipe('v60')!)).toEqual({ coffeeG: 15, brewWaterMl: 250 });
  });
  it('hazır kahvede öğütme gizlenir', () => {
    expect(showsGrind(getRecipe('hazir-kahve')!)).toBe(false);
    expect(showsGrind(getRecipe('v60')!)).toBe(true);
  });
  it('uzun bekleme adımını yakalar', () => {
    expect(longWaitLabel('buzdolabında 12-16 saat demlenmeye bırak')).toBe('12-16 sa');
    expect(longWaitLabel('8 saat beklet')).toBe('8 sa');
    expect(longWaitLabel('3 dakika bekle')).toBeNull();
    expect(recipeLongWait(getRecipe('soguk-demleme')!)).toBe('12-16 sa');
    expect(recipeLongWait(getRecipe('v60')!)).toBeNull();
  });
  it('süreleri biçimler', () => {
    expect(formatSeconds(90)).toBe('1:30');
    expect(formatSeconds(39.2)).toBe('0:40');
    expect(formatSeconds(-3)).toBe('0:00');
    expect(formatStepDuration(40)).toBe('40 sn');
    expect(formatStepDuration(180)).toBe('3 dk');
    expect(formatStepDuration(150)).toBe('2 dk 30 sn');
  });
  it('soğuk su sıcaklığını etiketler', () => {
    expect(tempLabel(93)).toBe('93°C');
    expect(tempLabel(20)).toBe('20°C · soğuk su');
  });
  it('tüm tarif id’leri benzersiz, süreli adımlar pozitif', () => {
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length);
    for (const r of recipes) for (const s of r.steps) if (s.seconds !== undefined) expect(s.seconds).toBeGreaterThan(0);
  });
});

describe('scale', () => {
  it('kişi sayısını 1-3 arasına sıkıştırır', () => {
    expect(clampServings(0)).toBe(1);
    expect(clampServings(5)).toBe(3);
    expect(clampServings('2')).toBe(2);
    expect(clampServings('abc')).toBe(1);
    expect(clampServings(null)).toBe(1);
  });
  it('miktarları ölçekler', () => {
    expect(scaleAmounts(getRecipe('v60')!, 2)).toMatchObject({ coffeeG: 30, brewWaterMl: 500 });
    expect(scaleAmounts(getRecipe('americano')!, 3)).toMatchObject({ coffeeG: 54, shotG: 108, topUpMl: 450 });
    expect(scaleAmounts(getRecipe('turk-kahvesi')!, 3)).toMatchObject({ coffeeG: 21, brewWaterMl: 210 });
    expect(scaleAmounts(getRecipe('hazir-kahve')!, 1)).toMatchObject({ coffeeG: 2, brewWaterMl: 200 });
  });
  it('ml yuvarlaması', () => {
    expect(roundMl(37)).toBe(37);
    expect(roundMl(253)).toBe(255);
  });
  it('metindeki miktarları ölçekler, süre/sıcaklığa dokunmaz', () => {
    expect(scaleText('15 g kahve ve 250 ml su', 2)).toBe('30 g kahve ve 500 ml su');
    expect(scaleText("150 ml'ye kadar dök", 2)).toBe("300 ml'ye kadar dök");
    expect(scaleText('Suyu 80-150 ml arasında ayarla', 2)).toBe('Suyu 160-300 ml arasında ayarla');
    expect(scaleText('1 tatlı kaşığı şeker', 3)).toBe('3 tatlı kaşığı şeker');
    expect(scaleText('1,5 tatlı kaşığı', 3)).toBe('4,5 tatlı kaşığı');
    expect(scaleText('7 g (1 tepeleme tatlı kaşığı) Türk kahvesi', 2)).toBe('14 g (2 tepeleme tatlı kaşığı) Türk kahvesi');
    expect(scaleText('60-65°C ısıt, 3 dakika bekle, 1 cm bastır, 2 gece', 2)).toBe('60-65°C ısıt, 3 dakika bekle, 1 cm bastır, 2 gece');
    expect(scaleText('15 g kahve', 1)).toBe('15 g kahve');
  });
});

describe('timer', () => {
  const T0 = 1_000_000;
  it('deadline tabanlı geri sayar (tik saymadan)', () => {
    let t = start(createTimer(40_000), T0);
    expect(remainingMs(t, T0 + 10_000)).toBe(30_000);
    // sekme arka planda kaldı; 60 sn sonra dönüldü
    expect(remainingMs(t, T0 + 60_000)).toBe(0);
    t = tick(t, T0 + 60_000);
    expect(t.status).toBe('done');
    expect(progress(t, T0 + 60_000)).toBe(1);
  });
  it('tick süre dolmadan aynı nesneyi döndürür', () => {
    const t = start(createTimer(5000), T0);
    expect(tick(t, T0 + 1000)).toBe(t);
  });
  it('duraklat / devam', () => {
    let t = start(createTimer(30_000), T0);
    t = pause(t, T0 + 10_000);
    expect(t.status).toBe('paused');
    expect(remainingMs(t, T0 + 99_000)).toBe(20_000);
    t = start(t, T0 + 100_000);
    expect(remainingMs(t, T0 + 105_000)).toBe(15_000);
    expect(progress(t, T0 + 105_000)).toBeCloseTo(0.5);
  });
  it('sıfırla', () => {
    let t = start(createTimer(30_000), T0);
    t = reset(t);
    expect(t).toEqual(createTimer(30_000));
  });
  it('+10 sn ekler (çalışırken, duraklamışken, bitmişken)', () => {
    let t = start(createTimer(20_000), T0);
    t = addTime(t, 10_000, T0 + 5000);
    expect(remainingMs(t, T0 + 5000)).toBe(25_000);
    expect(t.totalMs).toBe(30_000);
    t = pause(t, T0 + 5000);
    t = addTime(t, 10_000, T0 + 6000);
    expect(remainingMs(t, T0 + 6000)).toBe(35_000);
    let d = tick(start(createTimer(1000), T0), T0 + 2000);
    d = addTime(d, 10_000, T0 + 3000);
    expect(d.status).toBe('running');
    expect(remainingMs(d, T0 + 4000)).toBe(9000);
  });
  it('bitmiş sayaç başlatılınca baştan başlar', () => {
    const d = tick(start(createTimer(1000), T0), T0 + 2000);
    const r = start(d, T0 + 3000);
    expect(remainingMs(r, T0 + 3000)).toBe(1000);
  });
  it('durdurma deadline geçtikten sonra yapılırsa done olur', () => {
    const t = pause(start(createTimer(1000), T0), T0 + 5000);
    expect(t.status).toBe('done');
  });
});

describe('search', () => {
  const terms: GlossaryTerm[] = [
    { id: 'a', term: 'Işık Kavrum', definition: 'açık renk' },
    { id: 'b', term: 'İnce öğütme', definition: 'toz gibi' },
    { id: 'c', term: 'Bloom', definition: 'Islatınca kabaran kahve' },
  ];
  it('Türkçe büyük/küçük harf duyarsız', () => {
    expect(normalizeTr('IŞIK')).toBe('ışık');
    expect(searchGlossary(terms, 'ışık').map((t) => t.id)).toEqual(['a']);
    expect(searchGlossary(terms, 'INCE').map((t) => t.id)).toEqual([]); // I → ı, İ → i
    expect(searchGlossary(terms, 'İNCE').map((t) => t.id)).toEqual(['b']);
    expect(searchGlossary(terms, 'ince').map((t) => t.id)).toEqual(['b']);
  });
  it('önce terim, sonra tanım eşleşmeleri', () => {
    const more: GlossaryTerm[] = [{ id: 'x', term: 'Crema', definition: 'Espresso üstündeki köpük' }, { id: 'y', term: 'Köpük', definition: 'süt' }];
    expect(searchGlossary(more, 'KÖPÜK').map((t) => t.id)).toEqual(['y', 'x']);
    expect(searchGlossary(terms, '  ').length).toBe(3);
  });
  it('gerçek sözlükte related id’leri geçerli', () => {
    const ids = new Set(glossary.map((g) => g.id));
    for (const g of glossary) for (const r of g.related ?? []) expect(ids.has(r), `${g.id} → ${r}`).toBe(true);
  });
});

describe('splitStepText', () => {
  it('ilk cümleyi başlık, kalanı gövde yapar', () => {
    expect(splitStepText('Cezveyi en kısık ateşe al. Kenarlardan köpük toplanır.')).toEqual({
      title: 'Cezveyi en kısık ateşe al.', body: 'Kenarlardan köpük toplanır.',
    });
  });
  it('tek cümlede gövde boş, ondalıkta bölmez', () => {
    expect(splitStepText('1.5 dakika bekle')).toEqual({ title: '1.5 dakika bekle', body: '' });
    expect(splitStepText("Suyu 250 ml'ye tamamla.")).toEqual({ title: "Suyu 250 ml'ye tamamla.", body: '' });
  });
});
