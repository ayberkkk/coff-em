import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COFFEE_ICON_NAMES, CoffeeIcon } from './CoffeeIcons';
import { SPOT_ART_NAMES, SpotArt } from './SpotArt';

const render = (props: Parameters<typeof CoffeeIcon>[0]) => renderToStaticMarkup(createElement(CoffeeIcon, props));

describe('CoffeeIcon', () => {
  it('names are unique', () => {
    expect(new Set(COFFEE_ICON_NAMES).size).toBe(COFFEE_ICON_NAMES.length);
  });

  it.each(COFFEE_ICON_NAMES)('renders %s as a 24px-grid svg that recolors with text', (name) => {
    const html = render({ name });
    expect(html).toMatch(/^<svg[^>]*viewBox="0 0 24 24"/);
    expect(html).toContain('width="1em"');
    expect(html).toContain('stroke="currentColor"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
    // no hard-coded colours (mask luminance #fff/#000 aside)
    expect(html.replace(/"#(fff|000)"/g, '')).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it('is decorative by default and an image with a label', () => {
    const html = render({ name: 'cup', label: 'Coff’em' });
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Coff’em"');
    expect(html).toContain('<title>Coff’em</title>');
    expect(html).not.toContain('aria-hidden');
  });

  it('duotone=false drops the tinted fill layer', () => {
    expect(render({ name: 'bean' })).toContain('fill-opacity="0.18"');
    expect(render({ name: 'bean', duotone: false })).not.toContain('fill-opacity="0.18"');
  });

  it('passes className through', () => {
    expect(render({ name: 'v60', className: 'text-2xl text-secondary' })).toContain('text-2xl text-secondary');
  });
});

describe('SpotArt', () => {
  it.each(SPOT_ART_NAMES)('renders %s with theme variables', (name) => {
    const html = renderToStaticMarkup(createElement(SpotArt, { name }));
    expect(html).toContain('viewBox="0 0 160 120"');
    expect(html).toContain('var(--art-ink)');
  });
});
