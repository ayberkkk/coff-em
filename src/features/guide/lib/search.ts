// Sözlük araması — Türkçe yerel ayarla büyük/küçük harf duyarsız.
import type { GlossaryTerm } from '../../../content/types';

export function normalizeTr(s: string): string {
  return s.toLocaleLowerCase('tr').normalize('NFC').trim();
}

/** Terim adında eşleşenler önce, sonra tanımda eşleşenler (sıra korunur). Boş sorgu → hepsi. */
export function searchGlossary(terms: GlossaryTerm[], query: string): GlossaryTerm[] {
  const q = normalizeTr(query);
  if (!q) return terms;
  const inTerm: GlossaryTerm[] = [];
  const inDef: GlossaryTerm[] = [];
  for (const t of terms) {
    if (normalizeTr(t.term).includes(q)) inTerm.push(t);
    else if (normalizeTr(t.definition).includes(q)) inDef.push(t);
  }
  return [...inTerm, ...inDef];
}
