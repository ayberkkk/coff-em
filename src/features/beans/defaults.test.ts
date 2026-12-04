import { describe, expect, it } from 'vitest';
import { adjustForRoast, beanDefaultsForRegion, flavorTagsForNotes, processOptions } from './defaults';

describe('beanDefaultsForRegion', () => {
  it('orta kavrumda bölgenin profilini, notalarını ve ilk işlemini verir', () => {
    expect(beanDefaultsForRegion('kenya', 'medium')).toEqual({
      profile: { acidity: 5, body: 3, sweetness: 3, bitterness: 2 },
      notes: ['frenk üzümü', 'greyfurt', 'domates', 'böğürtlen'],
      process: 'Yıkanmış',
    });
  });

  it('açık kavrum: asidite +1 (5te sınırlı), acılık −1', () => {
    expect(beanDefaultsForRegion('etiyopya', 'light').profile).toEqual({ acidity: 5, body: 2, sweetness: 4, bitterness: 1 });
    expect(beanDefaultsForRegion('brezilya', 'light').profile).toEqual({ acidity: 3, body: 4, sweetness: 4, bitterness: 2 });
  });

  it('koyu kavrum: asidite −1 (en az 1), gövde +1, acılık +2, tatlılık −1', () => {
    expect(beanDefaultsForRegion('endonezya', 'dark').profile).toEqual({ acidity: 1, body: 5, sweetness: 2, bitterness: 5 });
    expect(beanDefaultsForRegion('kolombiya', 'dark').profile).toEqual({ acidity: 2, body: 4, sweetness: 3, bitterness: 4 });
  });

  it('bölge yoksa ya da bilinmiyorsa nötr 3ler (kavrum ayarlı)', () => {
    expect(beanDefaultsForRegion(undefined, 'medium')).toEqual({ profile: { acidity: 3, body: 3, sweetness: 3, bitterness: 3 }, notes: [] });
    expect(beanDefaultsForRegion('mars', 'dark').profile).toEqual({ acidity: 2, body: 4, sweetness: 2, bitterness: 5 });
  });

  it('bölge verisini değiştirmez', () => {
    const d = beanDefaultsForRegion('kenya', 'light');
    d.notes.push('x');
    expect(beanDefaultsForRegion('kenya', 'light').notes).not.toContain('x');
  });

  it('adjustForRoast her ekseni 1–5 aralığında tutar', () => {
    expect(adjustForRoast({ acidity: 1, body: 5, sweetness: 1, bitterness: 5 }, 'dark')).toEqual({ acidity: 1, body: 5, sweetness: 1, bitterness: 5 });
  });
});

describe('processOptions', () => {
  it('bölge yöntemleri önce, yaygınlar sonra, tekrarsız', () => {
    expect(processOptions('brezilya')).toEqual(['Natural', 'Pulped Natural', 'Yıkanmış', 'Honey']);
    expect(processOptions(undefined)).toEqual(['Yıkanmış', 'Natural', 'Honey']);
  });
});

describe('flavorTagsForNotes', () => {
  it('Türkçe notaları aroma etiketlerine eşler', () => {
    expect(flavorTagsForNotes(['Sütlü çikolata', 'fındık', 'karamel'])).toEqual(['chocolatey', 'nutty', 'caramel']);
    expect(flavorTagsForNotes(['yasemin', 'bergamot', 'limon', 'yaban mersini'])).toEqual(['fruity', 'floral']);
    expect(flavorTagsForNotes(['frenk üzümü', 'greyfurt'])).toEqual(['fruity']);
    expect(flavorTagsForNotes(['Tarçın', 'KAKAO'])).toEqual(['chocolatey', 'spicy']);
    expect(flavorTagsForNotes(['Yer fıstığı', 'kırmızı elma', 'çiçeksi', 'fındığımsı'])).toEqual(['fruity', 'nutty', 'floral']);
  });

  it('eşleşme yoksa boş', () => {
    expect(flavorTagsForNotes([])).toEqual([]);
    expect(flavorTagsForNotes(['toprak', 'sedir', 'tütün'])).toEqual([]);
  });
});
