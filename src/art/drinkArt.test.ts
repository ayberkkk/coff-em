import { describe, expect, it } from 'vitest';
import { DRINK_ART_IDS, drinkArtSvgString } from './DrinkArt';
import { drinks } from '../content/drinks';

describe('DrinkArt', () => {
  it('17 içeceğin hepsi için çizim var', () => {
    expect(DRINK_ART_IDS).toHaveLength(17);
    expect(new Set(DRINK_ART_IDS).size).toBe(DRINK_ART_IDS.length);
  });

  it.each(DRINK_ART_IDS.map((id) => [id]))('%s geçerli görünen bağımsız SVG üretir', (id) => {
    const svg = drinkArtSvgString(id);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).not.toContain('var(');
    expect(svg).not.toMatch(/NaN|undefined/);
    expect(svg).toMatch(/<(path|ellipse|circle|rect)\b/);
  });

  it('her çizim farklı', () => {
    const all = DRINK_ART_IDS.map((id) => drinkArtSvgString(id));
    expect(new Set(all).size).toBe(all.length);
  });

  it('bilinmeyen id genel fincana düşer', () => {
    const svg = drinkArtSvgString('yok-boyle-bir-kahve');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(DRINK_ART_IDS.map((id) => drinkArtSvgString(id))).not.toContain(svg);
  });

  it('renk geçersiz kılma uygulanır', () => {
    const svg = drinkArtSvgString('espresso', { ink: '#000000' });
    expect(svg).toContain('#000000');
    expect(svg).not.toContain('#2A1C14');
  });

  it('src/content/drinks.ts içindeki tüm içecekleri kapsar', () => {
    for (const d of drinks) expect(DRINK_ART_IDS).toContain(d.id);
  });
});
