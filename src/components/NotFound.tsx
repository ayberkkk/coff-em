import { ButtonLink } from './ui';
import { SpotArt } from '../art/SpotArt';

export function NotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md text-center">
      <SpotArt name="not-found" className="art-plate w-52 rounded-lg p-gutter-xs " />
      <span className="font-display text-display-lg-mobile text-primary">Bu fincan boş çıktı</span>
      <p className="text-body-md text-on-surface-variant">Aradığın sayfa yok, ama kahve hâlâ sıcak.</p>
      <ButtonLink to="/">Ana sayfaya dön</ButtonLink>
    </section>
  );
}
