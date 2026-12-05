import { describe, expect, it } from 'vitest';
import type { Entry } from '../../content/types';
import { SyncError } from '../../db/sync';
import { buildHeatGrid, countdown, currentStreak, dayLabel, distinctCoffees, possessive, regionTally, formatOneDecimal, heatLevel, normalizeCode, relativeTimeTr, SYNC_MSG, syncErrorMessage } from './format';

const at = (y: number, m: number, d: number, h = 9): Entry => ({
  id: `${y}-${m}-${d}-${h}-${Math.random()}`,
  createdAt: new Date(y, m - 1, d, h).getTime(),
  name: 'x',
  place: { kind: 'home' },
  rating: 4,
  tags: [],
  caffeineMg: 100,
  favorite: false,
  neverAgain: false,
});

describe('buildHeatGrid', () => {
  // 2026-12-04 Cuma
  const today = new Date(2026, 11, 4, 15);

  it('12 sütun × 7 satır; son sütun bu hafta, Pazartesiden başlar, gelecek günler boş', () => {
    const g = buildHeatGrid([], today);
    expect(g.columns).toHaveLength(12);
    g.columns.forEach((c) => expect(c).toHaveLength(7));
    const last = g.columns[11];
    expect(last[0]!.date).toBe('2026-11-30'); // Pazartesi
    expect(last[4]!.date).toBe('2026-12-04'); // bugün, Cuma
    expect(last[5]).toBeNull();
    expect(last[6]).toBeNull();
    expect(g.columns[0][0]!.date).toBe('2026-09-14'); // 11 hafta önceki Pazartesi
    expect(new Date(2026, 8, 14).getDay()).toBe(1);
  });

  it('sayıları, seviyeleri ve erişilebilir başlıkları üretir', () => {
    const g = buildHeatGrid([at(2026, 12, 3), at(2026, 12, 3, 14), at(2026, 12, 1), at(2025, 1, 1)], today);
    const cell = g.columns[11][3]!;
    expect(cell).toMatchObject({ date: '2026-12-03', count: 2, level: 2, title: '3 Aralık: 2 kahve' });
    expect(g.columns[11][0]!.title).toBe('30 Kasım: kahve yok');
    expect(g.total).toBe(3);
  });

  it('ay etiketleri: ilk sütun ve ayın 1-i olan sütunlar', () => {
    const g = buildHeatGrid([], today);
    expect(g.monthLabels[0]).toBe('Eyl');
    expect(g.monthLabels[11]).toBe('Ara');
    expect(g.monthLabels.filter(Boolean)).toEqual(['Eyl', 'Eki', 'Kas', 'Ara']);
  });

  it('Pazar günü tam hafta', () => {
    const g = buildHeatGrid([], new Date(2026, 11, 6));
    expect(g.columns[11][6]!.date).toBe('2026-12-06');
  });
});

describe('küçük biçimlendiriciler', () => {
  it('heatLevel', () => {
    expect([0, 1, 2, 3, 4, 9].map(heatLevel)).toEqual([0, 1, 2, 3, 4, 4]);
  });
  it('dayLabel', () => {
    expect(dayLabel('2026-12-03')).toBe('3 Aralık');
    expect(dayLabel('2026-02-28')).toBe('28 Şubat');
  });
  it('formatOneDecimal tr-TR', () => {
    expect(formatOneDecimal(4.25)).toMatch(/^4,[23]$/);
    expect(formatOneDecimal(4)).toBe('4,0');
  });
  it('relativeTimeTr', () => {
    const now = new Date(2026, 11, 4, 12).getTime();
    expect(relativeTimeTr(now - 10_000, now)).toBe('az önce');
    expect(relativeTimeTr(now - 5 * 60_000, now)).toBe('5 dk önce');
    expect(relativeTimeTr(now - 3 * 3600_000, now)).toBe('3 saat önce');
    expect(relativeTimeTr(now - 26 * 3600_000, now)).toBe('dün');
    expect(relativeTimeTr(now - 4 * 86400_000, now)).toBe('4 gün önce');
    expect(relativeTimeTr(new Date(2026, 5, 1).getTime(), now)).toBe('1 Haziran');
    expect(relativeTimeTr(now + 5000, now)).toBe('az önce');
  });
  it('countdown', () => {
    expect(countdown(600_000)).toBe('10:00');
    expect(countdown(61_500)).toBe('01:02');
    expect(countdown(-5)).toBe('00:00');
  });
  it('normalizeCode', () => {
    expect(normalizeCode(' coff-7k2m 9qxt ')).toBe('COFF-7K2M9QXT');
  });
  it('syncErrorMessage', () => {
    for (const s of [400, 404, 410]) expect(syncErrorMessage(new SyncError('x', s))).toBe(SYNC_MSG.badCode);
    expect(syncErrorMessage(new SyncError('x', 500))).toBe(SYNC_MSG.generic);
    expect(syncErrorMessage(new TypeError('Failed to fetch'))).toBe(SYNC_MSG.offline);
    expect(syncErrorMessage(new Error('?'), false)).toBe(SYNC_MSG.offline);
    expect(syncErrorMessage(new Error('?'))).toBe(SYNC_MSG.generic);
  });
});

describe('Ben özeti', () => {
  it('possessive: Türkçe ünlü uyumu', () => {
    expect(possessive('Ayberk')).toBe("Ayberk'in");
    expect(possessive('Ayşe')).toBe("Ayşe'nin");
    expect(possessive('Oğuz')).toBe("Oğuz'un");
    expect(possessive('Ali')).toBe("Ali'nin");
    expect(possessive('Murat')).toBe("Murat'ın");
    expect(possessive('Gül')).toBe("Gül'ün");
    expect(possessive('Burcu')).toBe("Burcu'nun");
  });

  it('currentStreak: bugün yoksa dünden sayar, boşlukta kopar', () => {
    const now = new Date(2026, 11, 5, 15);
    expect(currentStreak([], now)).toBe(0);
    expect(currentStreak([at(2026, 12, 4), at(2026, 12, 3), at(2026, 12, 3, 18), at(2026, 12, 1)], now)).toBe(2);
    expect(currentStreak([at(2026, 12, 5), at(2026, 12, 4)], now)).toBe(2);
    expect(currentStreak([at(2026, 12, 2)], now)).toBe(0);
  });

  it('distinctCoffees ve regionTally', () => {
    const a = { ...at(2026, 12, 1), drinkId: 'latte', regionId: 'kenya' };
    const b = { ...at(2026, 12, 2), drinkId: 'latte', regionId: 'etiyopya' };
    const c = { ...at(2026, 12, 3), name: 'Filtre', regionId: 'etiyopya' };
    expect(distinctCoffees([a, b, c])).toBe(2);
    expect(regionTally([a, b, c])).toEqual([{ id: 'etiyopya', count: 2 }, { id: 'kenya', count: 1 }]);
  });
});
