// Günlük formunda "Kahvelerimden seç": seçilen kahveyi forma uygular. Saf, test edilir.
import type { Bean } from '../../content/types';
import type { EntryForm } from '../journal/form';
import { flavorTagsForNotes } from './defaults';

/** Günlükteki serbest metin "Çekirdek / kavurucu" alanına yazılan hali. */
export function beanLabel(b: Pick<Bean, 'name' | 'roaster'>): string {
  return (b.roaster ? `${b.name} · ${b.roaster}` : b.name).slice(0, 80);
}

/**
 * Çekirdek alanı + bölge doldurulur. Tat kaydırıcılarına henüz dokunulmadıysa tat bölümü
 * kahvenin profiliyle açılır; notalardan eşleşen aroma etiketleri seçili hale gelir (mevcutlar korunur).
 */
export function applyBeanToEntryForm(f: EntryForm, b: Bean): EntryForm {
  const next: EntryForm = { ...f, bean: beanLabel(b), regionId: b.regionId ?? '' };
  if (!f.tasteOn) {
    next.tasteOn = true;
    next.taste = { ...b.profile };
  }
  const extra = flavorTagsForNotes(b.notes).filter((t) => !f.tags.includes(t));
  if (extra.length) next.tags = [...f.tags, ...extra];
  return next;
}
