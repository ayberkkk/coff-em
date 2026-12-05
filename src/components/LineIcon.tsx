import { lineIconSvg, type LineIconName } from './lineIcons';

/** Lucide çizgisel ikon (boyut: font-size, renk: currentColor). */
export function LineIcon({ name, className }: { name: LineIconName; className?: string }) {
  return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: lineIconSvg(name) }} />;
}
