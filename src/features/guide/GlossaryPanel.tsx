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
      <label className="flex min-h-[52px] items-center gap-gutter-sm rounded-full border border-line bg-raised px-5 transition-colors focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-soft)]">
        <Icon name="search" className="text-xl text-muted" />
        <span className="sr-only">Sözlükte ara</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Terim ara: bloom, asidite…" enterKeyHint="search" autoComplete="off" lang="tr"
          className="min-w-0 flex-1 bg-transparent py-gutter-sm text-[16px] text-on-surface outline-none placeholder:text-muted" />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Aramayı temizle"
            className="-mr-3 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-on-surface">
            <Icon name="close" className="text-xl" />
          </button>
        )}
      </label>
      <p className="sr-only" aria-live="polite">{query ? `${results.length} terim bulundu` : ''}</p>

      {results.length === 0 ? (
        <div className="flex flex-col items-center gap-gutter-sm rounded-[24px] border border-dashed border-line p-gutter-lg text-center">
          <p className="font-display text-[24px] leading-[1.1] text-on-surface">Bulamadık.</p>
          <p className="text-[15px] leading-[1.6] text-text-2">
            “{query.trim()}” için bir şey bulamadık. Başka bir kelime dener misin?
          </p>
        </div>
      ) : (
        <ul className="hairline-list hairline-y flex flex-col">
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
    <article id={`terim-${term.id}`} className="scroll-mt-gutter-lg">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}
          className="flex min-h-12 w-full items-center gap-gutter-sm pt-gutter-md text-left">
          <span className="flex-1 font-display text-[24px] leading-[1.15] text-on-surface">{term.term}</span>
          <Icon name="chevron_right" className={cx('text-xl text-muted transition duration-state-change', open && 'rotate-90 text-accent')} />
        </button>
      </h3>
      <div id={bodyId} className="flex flex-col gap-gutter-sm pb-gutter-md">
        <p className={cx('text-[15px] leading-[1.6] text-text-2', !open && 'line-clamp-2')}>{term.definition}</p>
        {open && related.length > 0 && (
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="cap pr-1 text-muted">İlgili</span>
            {related.map((r) => (
              <button key={r.id} type="button" onClick={() => onJump(r.id)}
                className="press inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[14px] text-on-surface hover:border-accent">
                {r.term}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
