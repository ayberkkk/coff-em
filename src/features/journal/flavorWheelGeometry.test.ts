import { describe, expect, it } from 'vitest';
import {
  FLAVOR_FAMILIES,
  annularSector,
  centerLabel,
  isBottom,
  polar,
  slices,
  subdivide,
  textArc,
  toggleTag,
} from './flavorWheelGeometry';

const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('polar', () => {
  it('0° üstte, saat yönünde artar', () => {
    expect(polar(100, 100, 50, 0)).toEqual([100, 50]);
    expect(polar(100, 100, 50, 90)).toEqual([150, 100]);
    expect(polar(100, 100, 50, 180)).toEqual([100, 150]);
    expect(polar(100, 100, 50, 270)).toEqual([50, 100]);
  });
});

describe('annularSector', () => {
  it('dış yay → iç yay, kapalı yol', () => {
    const d = annularSector(100, 100, 40, 80, 0, 90);
    expect(d).toBe('M100 20A80 80 0 0 1 180 100L140 100A40 40 0 0 0 100 60Z');
  });
  it('180°den büyük dilimde large-arc bayrağı 1', () => {
    const d = annularSector(0, 0, 10, 20, 0, 270);
    expect(d).toContain('A20 20 0 1 1');
    expect(d).toContain('A10 10 0 1 0');
  });
  it('tam halka iki alt yol üretir', () => {
    const d = annularSector(0, 0, 10, 20, 0, 360);
    expect(d.match(/M/g)).toHaveLength(2);
  });
  it('geçersiz açı aralığını reddeder', () => {
    expect(() => annularSector(0, 0, 10, 20, 30, 30)).toThrow();
  });
  it('tüm noktalar doğru yarıçapta', () => {
    const d = annularSector(160, 160, 55, 122, 30, 88);
    const n = nums(d);
    // M ox0 oy0 | A r r 0 l s ox1 oy1 | L ix1 iy1 | A r r 0 l s ix0 iy0
    const pts = [[n[0], n[1]], [n[7], n[8]], [n[9], n[10]], [n[16], n[17]]];
    const r = pts.map(([x, y]) => Math.hypot(x - 160, y - 160));
    expect(r[0]).toBeCloseTo(122, 1);
    expect(r[1]).toBeCloseTo(122, 1);
    expect(r[2]).toBeCloseTo(55, 1);
    expect(r[3]).toBeCloseTo(55, 1);
  });
});

describe('slices / subdivide', () => {
  it('6 dilim, ilk dilim üstte ortalanmış, boşluk payı düşülmüş', () => {
    const s = slices(6, 2);
    expect(s).toHaveLength(6);
    expect(s[0]).toMatchObject({ mid: 0, a0: -29, a1: 29 });
    expect(s[3].mid).toBe(180);
    for (const x of s) expect(x.a1 - x.a0).toBeCloseTo(58);
  });
  it('alt dilimler ebeveyni eşit böler', () => {
    const sub = subdivide(0, 60, 3);
    expect(sub.map((x) => x.mid)).toEqual([10, 30, 50]);
    expect(sub[0].a0).toBe(0);
    expect(sub[2].a1).toBe(60);
  });
});

describe('textArc', () => {
  it('üst yarıda saat yönünde, alt yarıda ters çizilir (yazı baş aşağı olmasın)', () => {
    expect(isBottom(0)).toBe(false);
    expect(isBottom(180)).toBe(true);
    expect(isBottom(-150)).toBe(true);
    expect(isBottom(90)).toBe(false);
    const top = textArc(0, 0, 10, -20, 20);
    const bottom = textArc(0, 0, 10, 160, 200);
    expect(top).toMatch(/A10 10 0 0 1 /);
    expect(bottom).toMatch(/A10 10 0 0 0 /);
    // alt yarıda soldan sağa: başlangıç x < bitiş x
    const n = nums(bottom);
    expect(n[0]).toBeLessThan(n[n.length - 2]);
  });
});

describe('seçim', () => {
  it('aç/kapa ve çark sırasını korur', () => {
    expect(toggleTag([], 'nutty')).toEqual(['nutty']);
    expect(toggleTag(['nutty'], 'fruity')).toEqual(['fruity', 'nutty']);
    expect(toggleTag(['fruity', 'nutty'], 'fruity')).toEqual(['nutty']);
  });
  it('merkez etiketi', () => {
    expect(centerLabel(0)).toBe('Dokun, seç');
    expect(centerLabel(2)).toBe('2 nota');
  });
  it('6 aile, her biri alt notalı ve benzersiz', () => {
    expect(new Set(FLAVOR_FAMILIES.map((f) => f.id)).size).toBe(6);
    for (const f of FLAVOR_FAMILIES) expect(f.notes.length).toBeGreaterThanOrEqual(2);
  });
});
