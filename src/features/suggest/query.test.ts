import { describe, expect, it } from 'vitest';
import { parseEquipmentList, parseSuggestQuery, parseTime, serializeSuggestQuery, toggleEquipment } from './query';

const q = (s: string) => parseSuggestQuery(new URLSearchParams(s));

describe('parseSuggestQuery', () => {
  it('geçerli sorguyu çözer', () => {
    expect(q('mood=wake&milk=any&time=5&eq=v60,cezve')).toEqual({ mood: 'wake', milk: 'any', time: 5, equipment: ['cezve', 'v60'] });
    expect(q('mood=sweet&milk=yes&time=relaxed&eq=none')).toEqual({ mood: 'sweet', milk: 'yes', time: 'relaxed', equipment: ['none'] });
    expect(q('mood=light&milk=no&time=2&eq=espresso')?.time).toBe(2);
  });

  it('eksik ya da geçersiz alanlarda null döner', () => {
    expect(q('')).toBeNull();
    expect(q('mood=angry&milk=any&time=5&eq=v60')).toBeNull();
    expect(q('mood=wake&milk=maybe&time=5&eq=v60')).toBeNull();
    expect(q('mood=wake&milk=any&time=3&eq=v60')).toBeNull();
    expect(q('mood=wake&milk=any&time=5&eq=v60,toaster')).toBeNull();
    expect(q('mood=wake&milk=any&time=5')).toBeNull();
    expect(q('mood=wake&milk=any&time=5&eq=')).toBeNull();
  });

  it('none başka ekipmanla gelirse yok sayılır', () => {
    expect(q('mood=wake&milk=any&time=5&eq=none,v60')?.equipment).toEqual(['v60']);
  });
});

describe('serializeSuggestQuery', () => {
  it('okunur sorgu üretir ve geri çözülür', () => {
    const input = { mood: 'enjoy', milk: 'no', time: 'relaxed', equipment: ['v60', 'cezve'] } as const;
    const s = serializeSuggestQuery({ ...input, equipment: [...input.equipment] });
    expect(s).toBe('mood=enjoy&milk=no&time=relaxed&eq=cezve,v60');
    expect(parseSuggestQuery(new URLSearchParams(s))).toEqual({ ...input, equipment: ['cezve', 'v60'] });
  });

  it('boş ekipman listesini none olarak yazar', () => {
    expect(serializeSuggestQuery({ mood: 'wake', milk: 'any', time: 2, equipment: [] })).toBe('mood=wake&milk=any&time=2&eq=none');
  });
});

describe('parseTime / parseEquipmentList', () => {
  it('süre değerleri', () => {
    expect(parseTime('2')).toBe(2);
    expect(parseTime('5')).toBe(5);
    expect(parseTime('relaxed')).toBe('relaxed');
    expect(parseTime('10')).toBeNull();
    expect(parseTime(null)).toBeNull();
  });

  it('ekipman listesi kanonik ve tekrarsız', () => {
    expect(parseEquipmentList('aeropress,v60,v60, cezve')).toEqual(['cezve', 'v60', 'aeropress']);
    expect(parseEquipmentList(null)).toEqual([]);
    expect(parseEquipmentList('')).toEqual([]);
    expect(parseEquipmentList('none')).toEqual(['none']);
    expect(parseEquipmentList('kettle')).toBeNull();
  });
});

describe('toggleEquipment', () => {
  it('ekler ve çıkarır', () => {
    expect(toggleEquipment([], 'v60')).toEqual(['v60']);
    expect(toggleEquipment(['v60'], 'cezve')).toEqual(['cezve', 'v60']);
    expect(toggleEquipment(['cezve', 'v60'], 'v60')).toEqual(['cezve']);
  });

  it('Hiçbiri diğerleriyle birlikte seçilemez', () => {
    expect(toggleEquipment(['cezve', 'v60'], 'none')).toEqual(['none']);
    expect(toggleEquipment(['none'], 'moka')).toEqual(['moka']);
    expect(toggleEquipment(['none'], 'none')).toEqual([]);
  });
});
