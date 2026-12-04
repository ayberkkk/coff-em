import { describe, expect, it } from 'vitest';
import type { Bean } from '../../content/types';
import { emptyForm } from '../journal/form';
import { applyBeanToEntryForm, beanLabel } from './journal';

const bean: Bean = {
  id: 'b1', createdAt: 1, name: 'Brezilya Cerrado', roaster: 'Kronotrop', regionId: 'brezilya', roast: 'medium',
  notes: ['fındık', 'sütlü çikolata'], profile: { acidity: 2, body: 4, sweetness: 4, bitterness: 3 }, finished: false,
};

describe('applyBeanToEntryForm', () => {
  it('çekirdek, bölge, tat ve etiketleri doldurur', () => {
    const f = applyBeanToEntryForm({ ...emptyForm(), tags: ['nutty'] }, bean);
    expect(f.bean).toBe('Brezilya Cerrado · Kronotrop');
    expect(f.regionId).toBe('brezilya');
    expect(f.tasteOn).toBe(true);
    expect(f.taste).toEqual(bean.profile);
    expect(f.tags).toEqual(['nutty', 'chocolatey']);
  });

  it('dokunulmuş tat profilini ezmez; bölgesiz kahvede bölgeyi boşaltır', () => {
    const touched = { ...emptyForm(), tasteOn: true, taste: { acidity: 1, body: 1, sweetness: 1, bitterness: 1 }, regionId: 'kenya' };
    const f = applyBeanToEntryForm(touched, { ...bean, regionId: undefined, roaster: undefined, notes: [] });
    expect(f.taste).toEqual(touched.taste);
    expect(f.regionId).toBe('');
    expect(f.bean).toBe('Brezilya Cerrado');
    expect(f.tags).toEqual([]);
  });

  it('etiket 80 karakteri aşmaz', () => {
    expect(beanLabel({ name: 'x'.repeat(100) })).toHaveLength(80);
  });
});
