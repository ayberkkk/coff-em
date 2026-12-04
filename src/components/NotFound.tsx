import { ButtonLink } from './ui';
import { KeyPhoto } from './Photo';

export function NotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md text-center">
      <KeyPhoto k="spot:not-found" alt="" ratio="4/5" className="frame tilt-l w-48 rounded-lg" />
      <span className="font-display text-display-lg-mobile text-primary">Bu fincan boş çıktı</span>
      <p className="text-body-md text-on-surface-variant">Aradığın sayfa yok, ama kahve hâlâ sıcak.</p>
      <ButtonLink to="/">Ana sayfaya dön</ButtonLink>
    </section>
  );
}
