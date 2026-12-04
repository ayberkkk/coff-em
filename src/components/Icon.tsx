import { icons, type IconName } from './icons';

export type { IconName };

const cache = new Map<string, string>();
function prep(svg: string) {
  let out = cache.get(svg);
  if (!out) {
    out = svg.replace(/width="48" height="48"/, 'width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false"');
    cache.set(svg, out);
  }
  return out;
}

/** Material Symbols (Outlined) ikonu. Boyutu font-size ile (text-xl vb.), rengi currentColor ile alır. */
export function Icon({ name, filled = false, className = '', label }: { name: IconName; filled?: boolean; className?: string; label?: string }) {
  const [outline, fill] = icons[name];
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center leading-none [&>svg]:block ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: prep(filled ? fill : outline) }}
    />
  );
}
