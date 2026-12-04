import { describe, expect, it } from 'vitest';
import type { Bean } from '../../content/types';
import { addNote, applyRegionRoast, beanFormFromBean, defaultsNotice, emptyBeanForm, genitive, removeNote, setAxis, toBean, validateBean } from './form';

describe('bean form', () => {
  it('bölge seçilince profil, notalar ve işlem yüklenir; kavrum değişince profil yeniden hesaplanır', () => {
    const { form: f1, applied } = applyRegionRoast(emptyBeanForm(), 'kenya', 'medium');
    expect(applied).toBe(true);
    expect(f1.profile).toEqual({ acidity: 5, body: 3, sweetness: 3, bitterness: 2 });
    expect(f1.notes).toEqual(['frenk üzümü', 'greyfurt', 'domates', 'böğürtlen']);
    expect(f1.process).toBe('Yıkanmış');
    const { form: f2 } = applyRegionRoast(f1, 'kenya', 'dark');
    expect(f2.profile).toEqual({ acidity: 4, body: 4, sweetness: 2, bitterness: 4 });
    expect(f2.notes).toBe(f1.notes);
  });

  it('elle değiştirilen tat/nota/işlem ezilmez', () => {
    let f = applyRegionRoast(emptyBeanForm(), 'kenya', 'medium').form;
    f = setAxis(f, 'body', 1);
    f = removeNote(f, 'domates');
    f = { ...f, process: 'Natural', touched: { ...f.touched, process: true } };
    const { form: g, applied } = applyRegionRoast(f, 'brezilya', 'dark');
    expect(applied).toBe(false);
    expect(g.profile.body).toBe(1);
    expect(g.notes).not.toContain('domates');
    expect(g.notes).toContain('greyfurt');
    expect(g.process).toBe('Natural');
    expect(g.regionId).toBe('brezilya');
  });

  it('Harman / Diğer seçilince nötr profil ve boş notalar', () => {
    const f = applyRegionRoast(applyRegionRoast(emptyBeanForm(), 'kenya', 'light').form, '', 'light').form;
    expect(f.profile).toEqual({ acidity: 4, body: 3, sweetness: 3, bitterness: 2 });
    expect(f.notes).toEqual([]);
    expect(f.process).toBe('');
  });

  it('nota ekleme: kırpar, tekrarı (büyük/küçük harf) ve boşu yok sayar', () => {
    let f = emptyBeanForm();
    f = addNote(f, '  Kiraz ');
    f = addNote(f, 'kiraz');
    f = addNote(f, '   ');
    expect(f.notes).toEqual(['Kiraz']);
    expect(f.touched.notes).toBe(true);
  });

  it('doğrulama ve kayda dönüştürme', () => {
    expect(validateBean(emptyBeanForm()).name).toBeTruthy();
    const f = { ...applyRegionRoast(emptyBeanForm(), 'etiyopya', 'light').form, name: ' Yirgacheffe ', roaster: ' ', origin: 'Gedeo' };
    expect(validateBean(f)).toEqual({});
    expect(toBean(f)).toEqual({
      name: 'Yirgacheffe', roaster: undefined, regionId: 'etiyopya', origin: 'Gedeo', process: 'Yıkanmış', roast: 'light',
      notes: ['yasemin', 'bergamot', 'limon', 'yaban mersini', 'şeftali'], profile: { acidity: 5, body: 2, sweetness: 4, bitterness: 1 }, finished: false,
    });
  });

  it('kayıtlı kahvede varsayılandan farklı alanlar dokunulmuş sayılır', () => {
    const b: Bean = { id: 'b', createdAt: 1, name: 'K', regionId: 'kenya', roast: 'medium', notes: ['frenk üzümü', 'greyfurt', 'domates', 'böğürtlen'], profile: { acidity: 5, body: 3, sweetness: 3, bitterness: 2 }, process: 'Yıkanmış', finished: false };
    expect(beanFormFromBean(b).touched).toEqual({ profile: false, notes: false, process: false });
    expect(beanFormFromBean({ ...b, profile: { ...b.profile, body: 5 }, notes: ['x'] }).touched).toEqual({ profile: true, notes: true, process: false });
  });

  it('Türkçe tamlayan eki ve bildirim', () => {
    expect(genitive('Kenya')).toBe("Kenya'nın");
    expect(genitive('Peru')).toBe("Peru'nun");
    expect(genitive('Mısır')).toBe("Mısır'ın");
    expect(genitive('Şili')).toBe("Şili'nin");
    expect(defaultsNotice('kenya', 'light')).toBe("Kenya'nın standart profili yüklendi (açık kavrum) — istersen değiştir.");
  });
});
