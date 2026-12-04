import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { CoffemDB } from '../../db/db';
import { addEntry, getEntry, updateEntry } from '../../db/entries';
import { fitWithin, savePhoto } from '../../lib/journal-photo';
import {
  emptyForm, formFromEntry, formFromQuery, pickDrink, toEntry, toggleFavorite, toggleNeverAgain, toggleTag, validate, isValid, parseCaffeine,
} from './form';
import { applyFilter, dayHeading, groupByDay, parseFilter } from './list';
import { cardTags, placeLabel, tasteAdjectives } from './labels';
import { coverCrop, layoutChips, slugify, starPoints, wrapText } from './share-layout';

describe('formFromQuery', () => {
  it('yalnız tarif: tarifin ilk içeceğini, kafeinini ve Evde yeri doldurur', () => {
    const f = formFromQuery({ recipe: 'v60' });
    expect(f.recipeId).toBe('v60');
    expect(f.drinkId).toBe('filtre');
    expect(f.name).toBe('Filtre Kahve');
    expect(f.caffeineMg).toBe('150');
    expect(f.placeKind).toBe('home');
    expect(f.rating).toBe(0);
  });
  it('içecek verilirse onu kullanır', () => {
    const f = formFromQuery({ recipe: 'moka-latte', drink: 'latte' });
    expect(f.drinkId).toBe('latte');
    expect(f.recipeId).toBe('moka-latte');
    expect(f.name).toBe('Latte');
  });
  it('bilinmeyen id\'ler yok sayılır', () => {
    const f = formFromQuery({ recipe: 'yok', drink: 'yok' });
    expect(f).toEqual(emptyForm());
  });
});

describe('form işlemleri', () => {
  it('pickDrink otomatik adı değiştirir ama kullanıcının yazdığına dokunmaz', () => {
    let f = pickDrink(emptyForm(), 'espresso');
    expect(f.name).toBe('Espresso');
    expect(f.caffeineMg).toBe('126');
    f = pickDrink(f, 'latte');
    expect(f.name).toBe('Latte');
    f = { ...f, name: 'Pazar latte\'m' };
    f = pickDrink(f, 'mocha');
    expect(f.name).toBe('Pazar latte\'m');
    expect(f.caffeineMg).toBe('130');
    f = pickDrink(f, '');
    expect(f.drinkId).toBe('');
    expect(f.caffeineMg).toBe('130');
  });
  it('favori ve bir daha asla birbirini dışlar', () => {
    let f = toggleFavorite(emptyForm());
    expect([f.favorite, f.neverAgain]).toEqual([true, false]);
    f = toggleNeverAgain(f);
    expect([f.favorite, f.neverAgain]).toEqual([false, true]);
    f = toggleFavorite(f);
    expect([f.favorite, f.neverAgain]).toEqual([true, false]);
    f = toggleFavorite(f);
    expect([f.favorite, f.neverAgain]).toEqual([false, false]);
  });
  it('etiket aç/kapa', () => {
    const f = toggleTag(toggleTag(emptyForm(), 'caramel'), 'fruity');
    expect(f.tags).toEqual(['caramel', 'fruity']);
    expect(toggleTag(f, 'caramel').tags).toEqual(['fruity']);
  });
});

describe('doğrulama', () => {
  it('ad ve puan zorunlu', () => {
    const e = validate(emptyForm());
    expect(e.rating).toBeTruthy();
    expect(e.name).toBeTruthy();
    expect(isValid({ ...emptyForm(), rating: 3, name: '  ' })).toBe(false);
    expect(isValid({ ...emptyForm(), rating: 3, name: 'Latte' })).toBe(true);
  });
  it('kafein sayısı', () => {
    expect(parseCaffeine('')).toBe(0);
    expect(parseCaffeine(' 126 ')).toBe(126);
    expect(parseCaffeine('12a')).toBeNull();
    expect(parseCaffeine('-5')).toBeNull();
    expect(parseCaffeine('5000')).toBeNull();
    expect(validate({ ...emptyForm(), rating: 2, name: 'x', caffeineMg: 'abc' }).caffeineMg).toBeTruthy();
  });
});

describe('toEntry', () => {
  it('tat yalnızca dokunulduysa kaydedilir; boş alanlar undefined', () => {
    const f = { ...formFromQuery({ recipe: 'v60' }), rating: 4 as const, bean: '  ', note: '' };
    const e = toEntry(f);
    expect(e.taste).toBeUndefined();
    expect(e.bean).toBeUndefined();
    expect(e.note).toBeUndefined();
    expect('bean' in e).toBe(true);
    expect(e.place).toEqual({ kind: 'home' });
    expect(e.caffeineMg).toBe(150);
    expect(toEntry({ ...f, tasteOn: true }).taste).toEqual({ acidity: 3, body: 3, sweetness: 3, bitterness: 3 });
  });
  it('kafe adı kırpılır', () => {
    const e = toEntry({ ...emptyForm(), rating: 5, name: 'Flat White', placeKind: 'cafe', cafeName: ' Petra ' });
    expect(e.place).toEqual({ kind: 'cafe', name: 'Petra' });
  });
  it('puansız dönüştürme hata verir', () => {
    expect(() => toEntry({ ...emptyForm(), name: 'x' })).toThrow();
  });
  it('kayıt → form → kayıt gidiş-dönüş; düzenlemede alanlar temizlenir', async () => {
    const d = new CoffemDB('journal-test-' + Math.random());
    await d.open();
    const created = await addEntry(toEntry({
      ...emptyForm(), rating: 4, name: 'Sabah', bean: 'Yirgacheffe', regionId: 'etiyopya', note: 'güzel', tasteOn: true,
      taste: { acidity: 5, body: 2, sweetness: 4, bitterness: 1 }, tags: ['floral'], caffeineMg: '150',
    }), d);
    const f = formFromEntry(created);
    expect(f.bean).toBe('Yirgacheffe');
    expect(f.tasteOn).toBe(true);
    await updateEntry(created.id, toEntry({ ...f, bean: '', note: '', tasteOn: false }), d);
    const after = await getEntry(created.id, d);
    expect(after?.bean).toBeUndefined();
    expect(after?.note).toBeUndefined();
    expect(after?.taste).toBeUndefined();
    expect(after?.regionId).toBe('etiyopya');
  });
});

describe('fotoğraf', () => {
  it('fitWithin büyütmez, en uzun kenarı sınırlar', () => {
    expect(fitWithin(4000, 3000, 1280)).toEqual({ w: 1280, h: 960 });
    expect(fitWithin(3000, 4000, 1280)).toEqual({ w: 960, h: 1280 });
    expect(fitWithin(800, 600, 1280)).toEqual({ w: 800, h: 600 });
  });
  it('savePhoto yüklenmemiş olarak yazar', async () => {
    const d = new CoffemDB('journal-photo-' + Math.random());
    await d.open();
    const id = await savePhoto(new Blob(['x'], { type: 'image/jpeg' }), d);
    const rec = await d.photos.get(id);
    expect(rec?.uploaded).toBe(0);
  });
});

describe('liste', () => {
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
  it('parseFilter', () => {
    expect(parseFilter('favoriler')).toBe('favoriler');
    expect(parseFilter('asla')).toBe('asla');
    expect(parseFilter('x')).toBe('hepsi');
    expect(parseFilter(null)).toBe('hepsi');
  });
  it('applyFilter', () => {
    const es = [{ favorite: true, neverAgain: false }, { favorite: false, neverAgain: true }, { favorite: false, neverAgain: false }];
    expect(applyFilter(es, 'hepsi')).toHaveLength(3);
    expect(applyFilter(es, 'favoriler')).toEqual([es[0]]);
    expect(applyFilter(es, 'asla')).toEqual([es[1]]);
  });
  it('gün başlıkları', () => {
    const now = at(2026, 12, 4, 9);
    expect(dayHeading(at(2026, 12, 4, 1), now)).toBe('Bugün');
    expect(dayHeading(at(2026, 12, 3, 23), now)).toBe('Dün');
    expect(dayHeading(at(2026, 12, 2), now)).toBe('2 Aralık Çarşamba');
    expect(dayHeading(at(2025, 12, 3), now)).toBe('3 Aralık 2025 Çarşamba');
  });
  it('güne göre gruplar, sırayı korur', () => {
    const now = at(2026, 12, 4, 20);
    const es = [at(2026, 12, 4, 18), at(2026, 12, 4, 8), at(2026, 12, 3, 9), at(2026, 11, 30)].map((createdAt) => ({ createdAt }));
    const g = groupByDay(es, now);
    expect(g.map((x) => x.heading)).toEqual(['Bugün', 'Dün', '30 Kasım Pazartesi']);
    expect(g[0].entries).toHaveLength(2);
  });
});

describe('etiketler', () => {
  it('kart etiketleri: notalar + belirgin tat, tekrar yok, sınırlı', () => {
    expect(tasteAdjectives({ acidity: 2, body: 5, sweetness: 4, bitterness: 1 })).toEqual(['Gövdeli', 'Tatlı']);
    expect(cardTags({ tags: ['chocolatey', 'caramel'], taste: { acidity: 2, body: 5, sweetness: 3, bitterness: 1 } }))
      .toEqual(['Çikolatamsı', 'Karamel', 'Gövdeli']);
    expect(cardTags({ tags: ['chocolatey', 'caramel', 'fruity', 'nutty', 'floral'] }, 4)).toHaveLength(4);
  });
  it('yer etiketi', () => {
    expect(placeLabel({ place: { kind: 'home' } })).toBe('Evde');
    expect(placeLabel({ place: { kind: 'cafe', name: '' } })).toBe('Kafede');
    expect(placeLabel({ place: { kind: 'cafe', name: 'Petra' } })).toBe('Petra');
  });
});

describe('paylaşım kartı yerleşimi', () => {
  const measure = (s: string) => s.length * 10;
  it('coverCrop yatay ve dikey kaynaklar', () => {
    expect(coverCrop(2000, 1000, 100, 100)).toEqual({ x: 500, y: 0, w: 1000, h: 1000 });
    expect(coverCrop(1000, 2000, 200, 100)).toEqual({ x: 0, y: 750, w: 1000, h: 500 });
    expect(coverCrop(800, 1000, 80, 100)).toEqual({ x: 0, y: 0, w: 800, h: 1000 });
  });
  it('wrapText satırlara böler ve kısaltır', () => {
    expect(wrapText('Sabah Flat White', 100, measure)).toEqual(['Sabah Flat', 'White']);
    expect(wrapText('aaa bbb ccc ddd eee', 70, measure, 2)).toEqual(['aaa bbb', 'ccc dd…']);
    expect(wrapText('abcdefghijkl', 50, measure)).toEqual(['abcde', 'fghij', 'kl']);
    expect(wrapText('   ', 100, measure)).toEqual([]);
  });
  it('layoutChips akış ve satır sınırı', () => {
    expect(layoutChips([40, 40, 40], 100, 10)).toEqual([
      { index: 0, x: 0, row: 0 }, { index: 1, x: 50, row: 0 }, { index: 2, x: 0, row: 1 },
    ]);
    expect(layoutChips([90, 90, 90], 100, 10, 2)).toHaveLength(2);
  });
  it('starPoints 10 köşe, tepe yukarıda', () => {
    const p = starPoints(0, 0, 10);
    expect(p).toHaveLength(10);
    expect(p[0][0]).toBeCloseTo(0);
    expect(p[0][1]).toBeCloseTo(-10);
  });
  it('slugify Türkçe karakterleri sadeleştirir', () => {
    expect(slugify("Sabah Flat White'ı")).toBe('sabah-flat-white-i');
    expect(slugify('Türk Kahvesi — İzmir Çeşme')).toBe('turk-kahvesi-izmir-cesme');
    expect(slugify('☕☕')).toBe('kahve');
  });
});
