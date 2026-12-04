import { describe, it, expect } from 'vitest';
import type { Bean } from '../../content/types';
import { emptyForm, formFromQuery, DEFAULT_TASTE } from './form';
import {
  canAdvance, chooseBean, chooseDrink, cupPreview, enableTaste, enterTasteStep, filterDrinks, initialTasteMode,
  setTasteAxis, skipTaste, stepBlocker, stepFromQuery, stepOfField, tasteFromDrink, STEPS, TOTAL_STEPS,
} from './wizard';

const bean: Bean = {
  id: 'b1', createdAt: 0, name: 'Yirgacheffe', roaster: 'Kavurucu', regionId: undefined,
  notes: ['çilek', 'çiçek'], profile: { acidity: 5, body: 2, sweetness: 4, bitterness: 1 }, finished: false,
} as unknown as Bean;

describe('adımlar', () => {
  it('6 adım, sıralı id', () => {
    expect(STEPS.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(TOTAL_STEPS).toBe(6);
  });
});

describe('canAdvance / stepBlocker', () => {
  it('1. adım ad ister', () => {
    const f = emptyForm();
    expect(canAdvance(1, f)).toBe(false);
    expect(stepBlocker(1, f)?.field).toBe('name');
    expect(canAdvance(1, { ...f, name: 'Latte' })).toBe(true);
  });
  it('1. adım bozuk kafeini engeller', () => {
    expect(stepBlocker(1, { ...emptyForm(), name: 'X', caffeineMg: '9999' })?.field).toBe('caffeineMg');
  });
  it('2. adım puan ister; diğer adımlar serbest', () => {
    const f = { ...emptyForm(), name: 'X' };
    expect(canAdvance(2, f)).toBe(false);
    expect(canAdvance(2, { ...f, rating: 4 })).toBe(true);
    expect(canAdvance(3, f)).toBe(true);
    expect(canAdvance(4, f)).toBe(true);
    expect(canAdvance(5, f)).toBe(true);
  });
  it('özet tüm eksikleri yakalar, ilk eksiğin adımını verir', () => {
    const f = { ...emptyForm(), name: 'X' };
    const b = stepBlocker(6, f);
    expect(b?.field).toBe('rating');
    expect(stepOfField(b!.field)).toBe(2);
    expect(stepOfField('name')).toBe(1);
    expect(canAdvance(6, { ...f, rating: 3 })).toBe(true);
  });
});

describe('stepFromQuery', () => {
  const ok = { ...emptyForm(), name: 'Latte', rating: 4 as const };
  it('geçersiz/eksik → fallback', () => {
    expect(stepFromQuery(null, ok)).toBe(1);
    expect(stepFromQuery('abc', ok)).toBe(1);
    expect(stepFromQuery('9', ok)).toBe(1);
    expect(stepFromQuery('0', ok)).toBe(1);
    expect(stepFromQuery(null, ok, 6)).toBe(6);
  });
  it('geçerli adım', () => {
    expect(stepFromQuery('4', ok)).toBe(4);
    expect(stepFromQuery('6', ok)).toBe(6);
  });
  it('önündeki eksik adıma çeker', () => {
    expect(stepFromQuery('5', emptyForm())).toBe(1);
    expect(stepFromQuery('5', { ...emptyForm(), name: 'X' })).toBe(2);
  });
  it('sorgudan gelen içecekle 2. adıma doğrudan gidilebilir', () => {
    const f = formFromQuery({ recipe: 'v60' });
    expect(stepFromQuery('2', f)).toBe(2);
  });
});

describe('tat adımı', () => {
  it('tasteFromDrink: içeceğin profili, yoksa ortalama', () => {
    expect(tasteFromDrink('turk-kahvesi')).toEqual({ acidity: 2, body: 5, sweetness: 2, bitterness: 4 });
    expect(tasteFromDrink('')).toEqual(DEFAULT_TASTE);
    expect(tasteFromDrink('yok')).toEqual(DEFAULT_TASTE);
  });
  it('enterTasteStep: yeni kayıtta içeceğin profiliyle açar', () => {
    const f = formFromQuery({ drink: 'turk-kahvesi' });
    const r = enterTasteStep(f, initialTasteMode(f, false));
    expect(r.mode).toBe('auto');
    expect(r.form.tasteOn).toBe(true);
    expect(r.form.taste).toEqual({ acidity: 2, body: 5, sweetness: 2, bitterness: 4 });
  });
  it('enterTasteStep: karar verilmişse dokunmaz', () => {
    const f = { ...emptyForm(), drinkId: 'turk-kahvesi' };
    expect(enterTasteStep(f, 'off').form).toBe(f);
    expect(enterTasteStep(f, 'user').form).toBe(f);
  });
  it('düzenlemede tatsız kayıt kapalı başlar', () => {
    expect(initialTasteMode(emptyForm(), true)).toBe('off');
    expect(initialTasteMode({ ...emptyForm(), tasteOn: true }, true)).toBe('user');
  });
  it('skip/enable/setTasteAxis', () => {
    const on = enterTasteStep(formFromQuery({ drink: 'latte' }), 'unset').form;
    const off = skipTaste(on);
    expect(off.form.tasteOn).toBe(false);
    expect(off.mode).toBe('off');
    const again = enableTaste(off.form);
    expect(again.form.tasteOn).toBe(true);
    expect(again.form.taste).toEqual(tasteFromDrink('latte'));
    const u = setTasteAxis(again.form, 'body', 5);
    expect(u.mode).toBe('user');
    expect(u.form.taste.body).toBe(5);
  });
  it('chooseDrink: otomatik tat yeni içeceğe uyar, kullanıcının tadı korunur', () => {
    const auto = enterTasteStep(formFromQuery({ drink: 'turk-kahvesi' }), 'unset').form;
    expect(chooseDrink(auto, 'latte', 'auto').taste).toEqual(tasteFromDrink('latte'));
    expect(chooseDrink(auto, 'latte', 'auto').name).toBe('Latte');
    const user = setTasteAxis(auto, 'acidity', 5).form;
    expect(chooseDrink(user, 'latte', 'user').taste.acidity).toBe(5);
  });
  it('chooseBean: otomatikse çekirdeğin profili, kapalıysa kapalı kalır, kullanıcınınki korunur', () => {
    const auto = enterTasteStep(formFromQuery({ drink: 'turk-kahvesi' }), 'unset').form;
    const a = chooseBean(auto, bean, 'auto');
    expect(a.form.taste).toEqual(bean.profile);
    expect(a.form.tasteOn).toBe(true);
    expect(a.form.bean).toContain('Yirgacheffe');
    const off = chooseBean(skipTaste(auto).form, bean, 'off');
    expect(off.form.tasteOn).toBe(false);
    expect(off.form.bean).toContain('Yirgacheffe');
    const user = setTasteAxis(auto, 'body', 1).form;
    expect(chooseBean(user, bean, 'user').form.taste.body).toBe(1);
  });
});

describe('filterDrinks', () => {
  it('boş sorgu hepsini döner', () => {
    expect(filterDrinks('').length).toBeGreaterThan(5);
  });
  it('Türkçe karakterlere duyarsız', () => {
    expect(filterDrinks('turk').map((d) => d.id)).toContain('turk-kahvesi');
    expect(filterDrinks('TÜRK').map((d) => d.id)).toContain('turk-kahvesi');
    expect(filterDrinks('sütlü').map((d) => d.id)).toContain('sutlu-turk-kahvesi');
    expect(filterDrinks('zzz')).toEqual([]);
  });
});

describe('cupPreview', () => {
  it('tadı açık kayıt kupayı bir doldurur, 3te durur', () => {
    expect(cupPreview(0, true, 3)).toEqual({ before: 0, after: 1, full: false });
    expect(cupPreview(1, false, 3)).toEqual({ before: 1, after: 1, full: false });
    expect(cupPreview(2, true, 3)).toEqual({ before: 2, after: 3, full: false });
    expect(cupPreview(5, true, 3)).toEqual({ before: 3, after: 3, full: true });
  });
});
