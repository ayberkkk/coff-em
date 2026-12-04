import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SCENE_IDS, SceneArt, sceneArtSvgString, type SceneId } from './SceneArt';

describe('SceneArt', () => {
  it('22 sahnenin hepsi kayıtlı ve benzersiz', () => {
    expect(SCENE_IDS).toHaveLength(22);
    expect(new Set(SCENE_IDS).size).toBe(SCENE_IDS.length);
    for (const id of SCENE_IDS) expect(id).toMatch(/^(equipment|mood|milk|time|misc):[a-z0-9-]+$/);
  });

  it.each(SCENE_IDS.map((id) => [id]))('%s geçerli bağımsız SVG üretir', (id) => {
    const svg = sceneArtSvgString(id);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('viewBox="0 0 96 96"');
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).not.toContain('var(');
    expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    expect(svg).toMatch(/<(path|ellipse|circle|rect)\b/);
    // etiketler dengeli
    const opens = (svg.match(/<g\b/g) ?? []).length;
    const closes = (svg.match(/<\/g>/g) ?? []).length;
    expect(opens).toBe(closes);
  });

  it('her sahne farklı', () => {
    const all = SCENE_IDS.map((id) => sceneArtSvgString(id));
    expect(new Set(all).size).toBe(all.length);
  });

  it('renk geçersiz kılma uygulanır', () => {
    const svg = sceneArtSvgString('equipment:cezve', { ink: '#000000' });
    expect(svg).toContain('#000000');
    expect(svg).not.toContain('#2A1C14');
  });

  it.each(SCENE_IDS.map((id) => [id]))('%s React bileşeni olarak render olur', (id: SceneId) => {
    const html = renderToStaticMarkup(createElement(SceneArt, { id, size: 72 }));
    expect(html).toContain('viewBox="0 0 96 96"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('var(--art-ink');
  });

  it('title verilince erişilebilir görsel olur', () => {
    const html = renderToStaticMarkup(createElement(SceneArt, { id: 'misc:bag', title: 'Kahve <paketi>' }));
    expect(html).toContain('role="img"');
    expect(html).not.toContain('aria-hidden');
    expect(html).toContain('<title>Kahve &lt;paketi&gt;</title>');
  });
});
