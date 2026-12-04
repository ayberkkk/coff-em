import { describe, expect, it } from 'vitest';
import { barWidth, caffeineChip, greetingFor } from './greeting';

const at = (h: number, m = 0) => new Date(2026, 11, 4, h, m);

describe('greetingFor', () => {
  it('günün saatine göre selamlar', () => {
    expect(greetingFor(at(5)).title).toBe('Günaydın!');
    expect(greetingFor(at(10, 59)).title).toBe('Günaydın!');
    expect(greetingFor(at(11)).title).toBe('İyi günler!');
    expect(greetingFor(at(17, 59)).title).toBe('İyi günler!');
    expect(greetingFor(at(18)).title).toBe('İyi akşamlar!');
    expect(greetingFor(at(22, 59)).title).toBe('İyi akşamlar!');
    expect(greetingFor(at(23)).title).toBe('İyi geceler!');
    expect(greetingFor(at(0)).title).toBe('İyi geceler!');
    expect(greetingFor(at(4, 59)).title).toBe('İyi geceler!');
  });
});

describe('caffeineChip', () => {
  it('seviyeye göre etiket', () => {
    expect(caffeineChip('ok').label).toBe('Dengeli');
    expect(caffeineChip('near').label).toBe('Sınıra yakın');
    expect(caffeineChip('over').label).toBe('Bugünlük yeter');
  });

  it('çubuk genişliği 0-100 arasında kalır', () => {
    expect(barWidth(-5)).toBe(0);
    expect(barWidth(42)).toBe(42);
    expect(barWidth(180)).toBe(100);
  });
});
