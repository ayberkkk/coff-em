import { describe, expect, it } from 'vitest';
import type { Entry } from '../../content/types';
import { dayLabel, matchPct, moodFor, todayInput, todaysEntries } from './today';

const at = (h: number, m = 0) => new Date(2026, 11, 5, h, m); // 5 Aralık 2026, Cumartesi

describe('todayInput', () => {
  it('saate göre ruh hali ve süre', () => {
    expect(moodFor(at(8))).toBe('wake');
    expect(moodFor(at(13))).toBe('enjoy');
    expect(moodFor(at(20))).toBe('light');
    expect(todayInput(at(8), ['v60'], null).time).toBe(5);
    expect(todayInput(at(13), ['v60'], null).time).toBe('relaxed');
  });

  it('ekipman: kayıtlı → son seçilen → hepsi', () => {
    expect(todayInput(at(8), ['cezve'], ['v60']).equipment).toEqual(['cezve']);
    expect(todayInput(at(8), [], ['v60']).equipment).toEqual(['v60']);
    expect(todayInput(at(8), undefined, null).equipment.length).toBeGreaterThan(3);
  });
});

describe('matchPct', () => {
  it('monoton ve 50–99 arasında', () => {
    expect(matchPct(-20)).toBe(50);
    expect(matchPct(40)).toBe(99);
    expect(matchPct(2)).toBeLessThan(matchPct(5));
  });
});

describe('dayLabel', () => {
  it('gün + bölüm', () => {
    expect(dayLabel(at(8))).toBe('Cumartesi sabahı');
    expect(dayLabel(at(19))).toBe('Cumartesi akşamı');
    expect(dayLabel(at(2))).toBe('Cuma gecesi');
  });
});

describe('todaysEntries', () => {
  it('yalnız bugünü, eskiden yeniye', () => {
    const e = (id: string, d: Date) => ({ id, createdAt: d.getTime() }) as Entry;
    const list = [e('b', at(9)), e('x', new Date(2026, 11, 4, 9)), e('a', at(7))];
    expect(todaysEntries(list, at(12)).map((x) => x.id)).toEqual(['a', 'b']);
  });
});
