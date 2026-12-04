import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { glossary } from '../../content';
import type { GlossaryTerm } from '../../content/types';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/ui';
import { searchGlossary } from './lib/search';

const termById = new Map(glossary.map((g) => [g.id, g]));

export function GlossaryPanel() {
  const [params, setParams] = useSearchParams();
  const linked = params.get('terim');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Set<string>>(() => new Set(linked && termById.has(linked) ? [linked] : []));
  const [scrollTo, setScrollTo] = useState<string | null>(linked && termById.has(linked) ? linked : null);

  const results = useMemo(() => searchGlossary(glossary, query), [query]);

  useEffect(() => {
    if (!scrollTo) return;
    const el = document.getElementById(`terim-${scrollTo}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.querySelector<HTMLButtonElement>('button[aria-expanded]')?.focus({ preventScroll: true });
    }
    setScrollTo(null);
  }, [scrollTo]);

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const jumpTo = (id: string) => {
    if (!results.some((r) => r.id === id)) setQuery('');
    setOpen((s) => new Set(s).add(id));
    setScrollTo(id);
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set('tab', 'sozluk');
      next.set('terim', id);
      return next;
    }, { replace: true });
  };

  return (
    <>
      <label className="flex min-h-12 items-center gap-gutter-sm rounded-full border-2 border-outline bg-surface-container-lowest px-gutter-md focus-within:border-primary">
        <Icon name="search" className="text-xl text-on-surface-variant" />
        <span className="sr-only">Sözlükte ara</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Terim ara: bloom, asidite…" enterKeyHint="search" autoComplete="off" lang="tr"
          className="min-w-0 flex-1 bg-transparent py-gutter-sm font-body text-body-md text-on-surface outline-none placeholder:text-on-surface-variant/70" />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Aramayı temizle"
            className="-mr-gutter-xs flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container">
            <Icon name="close" className="text-xl" />
          </button>
        )}
      </label>
      <p className="sr-only" aria-live="polite">{query ? `${results.length} terim bulundu` : ''}</p>

      {results.length === 0 ? (
        <div className="flex flex-col items-center gap-gutter-sm rounded-lg border-2 border-dashed border-outline-variant p-gutter-lg text-center">
          <span className="text-4xl" aria-hidden="true">🤔</span>
          <p className="font-body text-body-md text-on-surface-variant">
            “{query.trim()}” için bir şey bulamadık. Başka bir kelime dener misin?
          </p>
        </div>
      ) : (
        <ul className="flex flex-col border-t border-primary">
          {results.map((t) => (
            <li key={t.id}>
              <TermCard term={t} open={open.has(t.id)} onToggle={() => toggle(t.id)} onJump={jumpTo} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TermCard({ term, open, onToggle, onJump }: { term: GlossaryTerm; open: boolean; onToggle: () => void; onJump: (id: string) => void }) {
  const related = (term.related ?? []).map((id) => termById.get(id)).filter((t): t is GlossaryTerm => !!t);
  const bodyId = `terim-govde-${term.id}`;
  return (
    <article id={`terim-${term.id}`} className="scroll-mt-gutter-lg border-b border-outline-variant">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}
          className="flex min-h-12 w-full items-center gap-gutter-sm pt-gutter-md text-left">
          <span className="flex-1 font-display text-[20px] leading-7 text-primary">{term.term}</span>
          <Icon name="chevron_right" className={cx('text-2xl text-on-surface-variant transition duration-state-change', open && 'rotate-90')} />
        </button>
      </h3>
      <div id={bodyId} className="flex flex-col gap-gutter-sm pb-gutter-md">
        <p className={cx('font-body text-body-md text-on-surface-variant', !open && 'line-clamp-2')}>{term.definition}</p>
        {open && related.length > 0 && (
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">İlgili:</span>
            {related.map((r) => (
              <button key={r.id} type="button" onClick={() => onJump(r.id)}
                className="inline-flex min-h-10 items-center rounded-full border-2 border-outline-variant px-gutter-md font-label text-label-lg text-primary hover:border-primary">
                {r.term}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
